import { defaultExerciseSeeds } from "@/lib/catalog";
import { LOCALES, parseAppLocale } from "@/lib/locale";
import { nameKey } from "@/lib/names";
import { prisma } from "@/lib/prisma";
import { SPORTS, encodeSportFields } from "@/lib/sports";
import { DEFAULT_SUPPLEMENT_SEEDS } from "@/lib/supplements";
import {
  STARTER_EXERCISE_KEYS,
  STARTER_MUSCLE_KEYS,
  starterExercises,
  starterMuscles,
  type StarterExerciseKey,
  type StarterMuscleKey,
} from "@/lib/starter-catalog";

export async function ensureDefaultMuscles(
  userId: string,
  locale: unknown = "en",
): Promise<Array<{ id: string; name: string; nameKey: string; sortOrder: number }>> {
  const existing = await prisma.muscle.findMany({
    where: { userId },
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    select: { id: true, name: true, nameKey: true, sortOrder: true },
  });
  if (existing.length > 0) return existing;

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { catalogSeeded: true },
  });
  if (user?.catalogSeeded) return existing;

  const muscles = starterMuscles(locale);
  await prisma.muscle.createMany({
    data: muscles.map((item, index) => ({
      userId,
      name: item.name,
      nameKey: item.key,
      sortOrder: index,
    })),
  });

  return prisma.muscle.findMany({
    where: { userId },
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    select: { id: true, name: true, nameKey: true, sortOrder: true },
  });
}

export async function ensureSportsCatalog(userId: string): Promise<void> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { sportsSeeded: true },
  });
  if (!user || user.sportsSeeded) return;

  const existing = await prisma.sport.findMany({
    where: { userId },
    select: { nameKey: true },
  });
  const keys = new Set(existing.map((item) => item.nameKey));
  const missing = SPORTS.filter((item) => !keys.has(item.id));
  if (missing.length > 0) {
    await prisma.sport.createMany({
      data: missing.map((item) => ({
        userId,
        name: item.label,
        nameKey: item.id,
        fields: encodeSportFields(item.fields),
        sortOrder: SPORTS.findIndex((sport) => sport.id === item.id),
      })),
    });
  }
  await prisma.user.update({
    where: { id: userId },
    data: { sportsSeeded: true },
  });
}

export async function ensureSupplementsCatalog(userId: string): Promise<void> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { supplementsSeeded: true },
  });
  if (!user || user.supplementsSeeded) return;

  const existing = await prisma.customSupplement.findMany({
    where: { userId },
    select: { nameKey: true },
  });
  const keys = new Set(existing.map((item) => item.nameKey));
  const missing = DEFAULT_SUPPLEMENT_SEEDS.filter((item) => !keys.has(item.key));
  if (missing.length > 0) {
    await prisma.customSupplement.createMany({
      data: missing.map((item) => ({
        userId,
        name: item.name,
        nameKey: item.key,
        defaultDose: item.defaultDose,
        amountKind: item.amountKind,
        sortOrder: DEFAULT_SUPPLEMENT_SEEDS.findIndex((seed) => seed.key === item.key),
      })),
    });
  }
  await prisma.user.update({
    where: { id: userId },
    data: { supplementsSeeded: true },
  });
}

export async function seedUserCatalog(userId: string): Promise<void> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { catalogSeeded: true, locale: true, onboardingCompleted: true },
  });
  if (!user) return;
  if (user.catalogSeeded) return;
  if (!user.onboardingCompleted) return;

  await seedStarterCatalog(userId, user.locale);
}

export async function seedStarterCatalog(userId: string, locale: unknown): Promise<void> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { catalogSeeded: true },
  });
  if (!user || user.catalogSeeded) return;

  const lang = parseAppLocale(locale);
  const muscles = await ensureDefaultMuscles(userId, lang);
  const muscleIdByKey = new Map(muscles.map((item) => [item.nameKey, item.id]));

  const exercises = await prisma.customExercise.findMany({
    where: { userId },
    select: { nameKey: true },
  });
  const existingExercises = new Set(exercises.map((item) => item.nameKey));

  const exerciseCreates = defaultExerciseSeeds(lang)
    .filter((item) => !existingExercises.has(nameKey(item.name)))
    .map((item) => ({
      userId,
      name: item.name,
      nameKey: nameKey(item.name),
      muscleId: muscleIdByKey.get(item.muscleKey) ?? null,
      dualWeights: item.dualWeights,
    }));

  await prisma.$transaction([
    ...(exerciseCreates.length > 0
      ? [prisma.customExercise.createMany({ data: exerciseCreates })]
      : []),
    prisma.user.update({
      where: { id: userId },
      data: { catalogSeeded: true, locale: lang },
    }),
  ]);
}

function starterMuscleKeyFromStored(nameKeyValue: string): StarterMuscleKey | null {
  return (STARTER_MUSCLE_KEYS as readonly string[]).includes(nameKeyValue)
    ? (nameKeyValue as StarterMuscleKey)
    : null;
}

function starterExerciseKeyFromStored(nameKeyValue: string): StarterExerciseKey | null {
  for (const locale of LOCALES) {
    for (const exercise of starterExercises(locale)) {
      if (nameKey(exercise.name) === nameKeyValue) return exercise.key;
    }
  }
  return (STARTER_EXERCISE_KEYS as readonly string[]).includes(nameKeyValue)
    ? (nameKeyValue as StarterExerciseKey)
    : null;
}

/** Rename starter muscles/lifts to the new locale without touching custom rows. */
export async function relabelStarterCatalog(
  userId: string,
  locale: unknown,
): Promise<void> {
  const lang = parseAppLocale(locale);
  const muscles = starterMuscles(lang);
  const muscleNameByKey = new Map(muscles.map((item) => [item.key, item.name]));
  const exerciseNameByKey = new Map(
    starterExercises(lang).map((item) => [item.key, item.name]),
  );

  const existingMuscles = await prisma.muscle.findMany({
    where: { userId },
    select: { id: true, name: true, nameKey: true },
  });
  for (const muscle of existingMuscles) {
    const key = starterMuscleKeyFromStored(muscle.nameKey);
    if (!key) continue;
    const nextName = muscleNameByKey.get(key);
    if (!nextName || nextName === muscle.name) continue;
    await prisma.$transaction([
      prisma.muscle.update({
        where: { id: muscle.id },
        data: { name: nextName },
      }),
      prisma.muscleHit.updateMany({
        where: { muscleId: muscle.id },
        data: { muscleName: nextName },
      }),
    ]);
  }

  const existingExercises = await prisma.customExercise.findMany({
    where: { userId },
    select: { id: true, name: true, nameKey: true },
  });
  for (const exercise of existingExercises) {
    const key = starterExerciseKeyFromStored(exercise.nameKey);
    if (!key) continue;
    const nextName = exerciseNameByKey.get(key);
    if (!nextName || nextName === exercise.name) continue;
    await prisma.customExercise.update({
      where: { id: exercise.id },
      data: { name: nextName, nameKey: nameKey(nextName) },
    });
  }
}
