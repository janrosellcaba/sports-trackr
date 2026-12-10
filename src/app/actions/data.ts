"use server";

import { requireUser } from "@/app/actions/auth";
import {
  listCustomExercisesForUser,
  listCustomSupplementsForUser,
  listMusclesForUser,
} from "@/app/actions/catalog";
import { loadHomeGlance } from "@/lib/db/home-glance";
import {
  ensureSportsCatalog,
  ensureSupplementsCatalog,
  seedUserCatalog,
} from "@/lib/seed-catalog";
import { addDaysISO, isDateKey } from "@/lib/calculations";
import {
  LOG_INITIAL_LOOKBACK_DAYS,
  LOG_OLDER_CHUNK_DAYS,
} from "@/lib/lookback";
import { getRequestToday, resolveRequestedDate } from "@/lib/request-today";
import {
  findGymSessionByDate,
  listGymSessionsForUser,
  listLatestHitsBeforeDate,
  serializeGymSession,
} from "@/lib/db/gym";
import {
  listSportCatalog,
  listSportsForDate,
  listSportsForUser,
  listSupplementsForDate,
  listSupplementsForUser,
  serializeSport,
  serializeSupplement,
} from "@/lib/db/activity";
import {
  findBodyWeightForDate,
  listBodyWeightsForUser,
  serializeBodyWeight,
} from "@/lib/db/weight";
import { daysBetween } from "@/lib/recovery";
import type { WeekDayCell } from "@/lib/analytics";
import type {
  BodyWeightPayload,
  CustomExercisePayload,
  CustomSupplementPayload,
  GymSessionPayload,
  MusclePayload,
  MuscleRecoveryPayload,
  SportCatalogPayload,
  SportSessionPayload,
  SupplementPayload,
} from "@/types/trackr";

export type HomeDayState = {
  today: string;
  date: string;
  gym: GymSessionPayload | null;
  sports: SportSessionPayload[];
  weight: BodyWeightPayload | null;
  supplements: SupplementPayload[];
  recovery: MuscleRecoveryPayload[];
  muscles: MusclePayload[];
  customExercises: CustomExercisePayload[];
  sportCatalog: SportCatalogPayload[];
  supplementCatalog: CustomSupplementPayload[];
  shape: { score: number; weekChange: number | null } | null;
  week: WeekDayCell[];
};

export type LogState = {
  today: string;
  /** Inclusive lower bound of the loaded window. */
  since: string;
  /** True when older rows may still exist before `since`. */
  hasOlder: boolean;
  gymSessions: GymSessionPayload[];
  sports: SportSessionPayload[];
  supplements: SupplementPayload[];
  bodyWeights: BodyWeightPayload[];
  muscles: MusclePayload[];
  sportCatalog: SportCatalogPayload[];
  supplementCatalog: CustomSupplementPayload[];
};

export type CatalogState = {
  muscles: MusclePayload[];
  customExercises: CustomExercisePayload[];
  sportCatalog: SportCatalogPayload[];
  supplementCatalog: CustomSupplementPayload[];
};

export async function getHomeDayState(
  dateParam?: string,
): Promise<HomeDayState> {
  const user = await requireUser();
  await seedUserCatalog(user.id);
  await ensureSportsCatalog(user.id);
  await ensureSupplementsCatalog(user.id);
  const today = await getRequestToday();
  const date = resolveRequestedDate(dateParam, today);
  const [
    gymRow,
    sportsRows,
    weightRow,
    supplementRows,
    latestHits,
    muscles,
    customExercises,
    sportCatalog,
    supplementCatalog,
    glance,
  ] = await Promise.all([
    findGymSessionByDate(user.id, date),
    listSportsForDate(user.id, date),
    findBodyWeightForDate(user.id, date),
    listSupplementsForDate(user.id, date),
    listLatestHitsBeforeDate(user.id, date),
    listMusclesForUser(user.id),
    listCustomExercisesForUser(user.id),
    listSportCatalog(user.id),
    listCustomSupplementsForUser(user.id),
    loadHomeGlance(user.id, date, today),
  ]);

  return {
    today,
    date,
    gym: gymRow ? serializeGymSession(gymRow) : null,
    sports: sportsRows.map(serializeSport),
    weight: weightRow ? serializeBodyWeight(weightRow) : null,
    supplements: supplementRows.map(serializeSupplement),
    recovery: latestHits.map((hit) => ({
      ...hit,
      daysAgo: daysBetween(hit.lastDate, date),
    })),
    muscles,
    customExercises,
    sportCatalog,
    supplementCatalog,
    shape: glance.shape,
    week: glance.week,
  };
}

async function logRangeHasOlder(
  userId: string,
  before: string,
): Promise<boolean> {
  const [gym, sport, supp, weight] = await Promise.all([
    listGymSessionsForUser(userId, { until: addDaysISO(before, -1), take: 1 }),
    listSportsForUser(userId, { until: addDaysISO(before, -1), take: 1 }),
    listSupplementsForUser(userId, { until: addDaysISO(before, -1), take: 1 }),
    listBodyWeightsForUser(userId, { until: addDaysISO(before, -1) }),
  ]);
  return (
    gym.length > 0 ||
    sport.length > 0 ||
    supp.length > 0 ||
    weight.some((row) => row.date < before)
  );
}

export async function getLogState(): Promise<LogState> {
  const user = await requireUser();
  await seedUserCatalog(user.id);
  await ensureSportsCatalog(user.id);
  await ensureSupplementsCatalog(user.id);
  const today = await getRequestToday();
  const since = addDaysISO(today, -LOG_INITIAL_LOOKBACK_DAYS);
  const range = { since, until: today };
  const [
    gymRows,
    sportsRows,
    supplementRows,
    weightRows,
    muscles,
    sportCatalog,
    supplementCatalog,
    hasOlder,
  ] = await Promise.all([
    listGymSessionsForUser(user.id, range),
    listSportsForUser(user.id, range),
    listSupplementsForUser(user.id, range),
    listBodyWeightsForUser(user.id, range),
    listMusclesForUser(user.id),
    listSportCatalog(user.id),
    listCustomSupplementsForUser(user.id),
    logRangeHasOlder(user.id, since),
  ]);
  return {
    today,
    since,
    hasOlder,
    gymSessions: gymRows.map(serializeGymSession),
    sports: sportsRows.map(serializeSport),
    supplements: supplementRows.map(serializeSupplement),
    bodyWeights: weightRows.map(serializeBodyWeight),
    muscles,
    sportCatalog,
    supplementCatalog,
  };
}

/** Load the next older chunk before the current Log window. */
export async function getLogStateOlder(before: string): Promise<LogState> {
  const user = await requireUser();
  if (!isDateKey(before)) throw new Error("Invalid date.");
  const until = addDaysISO(before, -1);
  const since = addDaysISO(until, -LOG_OLDER_CHUNK_DAYS);
  const range = { since, until };
  const [
    gymRows,
    sportsRows,
    supplementRows,
    weightRows,
    muscles,
    sportCatalog,
    supplementCatalog,
    hasOlder,
  ] = await Promise.all([
    listGymSessionsForUser(user.id, range),
    listSportsForUser(user.id, range),
    listSupplementsForUser(user.id, range),
    listBodyWeightsForUser(user.id, range),
    listMusclesForUser(user.id),
    listSportCatalog(user.id),
    listCustomSupplementsForUser(user.id),
    logRangeHasOlder(user.id, since),
  ]);
  const today = await getRequestToday();
  return {
    today,
    since,
    hasOlder,
    gymSessions: gymRows.map(serializeGymSession),
    sports: sportsRows.map(serializeSport),
    supplements: supplementRows.map(serializeSupplement),
    bodyWeights: weightRows.map(serializeBodyWeight),
    muscles,
    sportCatalog,
    supplementCatalog,
  };
}

export async function getCatalogState(): Promise<CatalogState> {
  const user = await requireUser();
  await seedUserCatalog(user.id);
  await ensureSportsCatalog(user.id);
  await ensureSupplementsCatalog(user.id);
  const [muscles, customExercises, sportCatalog, supplementCatalog] =
    await Promise.all([
      listMusclesForUser(user.id),
      listCustomExercisesForUser(user.id),
      listSportCatalog(user.id),
      listCustomSupplementsForUser(user.id),
    ]);
  return { muscles, customExercises, sportCatalog, supplementCatalog };
}
