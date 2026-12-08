import type { Metadata } from "next";
import { requireUser } from "@/app/actions/auth";
import {
  getAnalyticsSummary,
  getMuscleRecovery,
  getNotebookExercises,
} from "@/app/actions/analytics";
import { monthOptions, parseAnalyticsMonth, parseAnalyticsPeriod } from "@/lib/analytics";
import { getRequestToday } from "@/lib/request-today";
import { AnalyticsView } from "@/components/analytics/AnalyticsView";

export const metadata: Metadata = { title: "Analytics" };

export default async function AnalyticsPage({
  searchParams,
}: {
  searchParams: Promise<{ period?: string; month?: string }>;
}) {
  const params = await searchParams;
  const period = parseAnalyticsPeriod(params.period);
  const today = await getRequestToday();
  const month = parseAnalyticsMonth(params.month, today);
  const [summary, exercises, recovery, user] = await Promise.all([
    getAnalyticsSummary(period, undefined, month),
    getNotebookExercises(),
    getMuscleRecovery(),
    requireUser(),
  ]);

  return (
    <AnalyticsView
      summary={summary}
      exercises={exercises}
      recovery={recovery}
      period={period}
      month={month}
      months={monthOptions(summary.firstActivityDate, today)}
      today={today}
      locale={user.locale}
      profile={{
        heightCm: user.heightCm,
        sex: user.sex,
        birthYear: user.birthYear,
        goal: user.goal,
        experience: user.experience,
        profileNotes: user.profileNotes,
      }}
    />
  );
}
