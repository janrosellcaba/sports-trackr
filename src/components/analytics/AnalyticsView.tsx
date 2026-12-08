"use client";

import { useCallback, useState } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { AnalyticsCopyMenu } from "@/components/analytics/AnalyticsCopyMenu";
import { BestLifts } from "@/components/analytics/BestLifts";
import { KpiGrid } from "@/components/analytics/KpiGrid";
import { RecoveryOverview } from "@/components/analytics/RecoveryOverview";
import { TopMuscles } from "@/components/analytics/TopMuscles";
import { WeekdayPattern } from "@/components/analytics/WeekdayPattern";
import { WeekGrid } from "@/components/analytics/WeekGrid";
import { MonthNavigator } from "@/components/analytics/MonthNavigator";
import { NoticeToast, type Notice } from "@/components/ui/NoticeToast";
import { useUnits } from "@/components/units/UnitsProvider";
import { ANALYTICS_ALL_CHART_DAYS } from "@/lib/analytics";
import { buildAnalyticsAiBrief } from "@/lib/analyticsAiBrief";
import { copyText } from "@/lib/clipboard";
import { getTodayLocalDateISO } from "@/lib/calculations";
import { replyLanguageName } from "@/lib/locale";
import { EMPTY_PROFILE, profilePromptLines, type Profile } from "@/lib/profile";
import { trainerPayload } from "@/lib/trainerPayload";
import { PAGE_TITLE, SEGMENT_TRACK, blurOnPointerUp, segmentItemClass } from "@/lib/ui";
import type { MuscleRecoveryRow } from "@/lib/recovery";
import type { AnalyticsPeriod, AnalyticsSummary, NotebookExercise } from "@/types/trackr";

const ActivityChart = dynamic(
  () => import("@/components/analytics/ActivityChart").then((mod) => mod.ActivityChart),
  { ssr: false, loading: () => <ChartSkeleton label="Activity" /> },
);

const ExerciseProgressionChart = dynamic(
  () =>
    import("@/components/analytics/ExerciseProgressionChart").then(
      (mod) => mod.ExerciseProgressionChart,
    ),
  { ssr: false, loading: () => <ChartSkeleton label="Progression" /> },
);

const WeightChart = dynamic(
  () => import("@/components/analytics/WeightChart").then((mod) => mod.WeightChart),
  { ssr: false, loading: () => <ChartSkeleton label="Body weight" /> },
);

const ShapeChart = dynamic(
  () => import("@/components/analytics/ShapeChart").then((mod) => mod.ShapeChart),
  { ssr: false, loading: () => <ChartSkeleton label="Shape" /> },
);

type PeriodTab = {
  key: string;
  label: string;
  href: string;
  active: (period: AnalyticsPeriod, month: string | null) => boolean;
};

const PERIODS: PeriodTab[] = [
  { key: "7", label: "7d", href: "/analytics?period=7", active: (p, m) => !m && p === 7 },
  { key: "30", label: "30d", href: "/analytics", active: (p, m) => !m && p === 30 },
  { key: "90", label: "90d", href: "/analytics?period=90", active: (p, m) => !m && p === 90 },
  { key: "all", label: "All", href: "/analytics?period=0", active: (p, m) => !m && p === 0 },
];

export function AnalyticsView({
  summary,
  exercises,
  recovery,
  period,
  month = null,
  months = [],
  locale = "en",
  profile = EMPTY_PROFILE,
  today,
}: {
  summary: AnalyticsSummary;
  exercises: NotebookExercise[];
  recovery: MuscleRecoveryRow[];
  period: AnalyticsPeriod;
  month?: string | null;
  months?: { key: string; label: string }[];
  locale?: string;
  profile?: Profile;
  today?: string;
}) {
  const { massUnit, distanceUnit } = useUnits();
  const [notice, setNotice] = useState<Notice | null>(null);
  const language = replyLanguageName(locale);
  const latestWeightKg = summary.weights.at(-1)?.weightKg ?? null;
  const payload = trainerPayload(summary, exercises, massUnit, distanceUnit, {
    language,
    profileLines: profilePromptLines(
      profile,
      today ?? getTodayLocalDateISO(),
      latestWeightKg,
    ),
  });
  const dismissNotice = useCallback(() => setNotice(null), []);

  function flash(text: string) {
    setNotice({ id: Date.now(), text });
  }

  async function handleCopyJson() {
    try {
      await copyText(JSON.stringify(payload, null, 2));
      flash("JSON copied.");
    } catch {
      flash("Could not copy");
    }
  }

  async function handleCopyAi() {
    try {
      await copyText(buildAnalyticsAiBrief(payload, { language }));
      flash("AI brief copied — paste it into a chat.");
    } catch {
      flash("Could not copy");
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <h1 className={PAGE_TITLE}>Analytics</h1>
        <AnalyticsCopyMenu onCopyJson={handleCopyJson} onCopyAi={handleCopyAi} />
      </div>
      <div className="space-y-3">
        <div className={`${SEGMENT_TRACK} grid-cols-5 sm:w-96`}>
          {PERIODS.slice(0, 3).map((item) => {
            const active = item.active(period, month);
            return (
              <Link
                key={item.key}
                href={item.href}
                aria-current={active ? "page" : undefined}
                onPointerUp={blurOnPointerUp}
                className={segmentItemClass(active)}
              >
                {item.label}
              </Link>
            );
          })}
          <Link
            href={`/analytics?month=${months[0]?.key ?? ""}`}
            aria-current={month ? "page" : undefined}
            onPointerUp={blurOnPointerUp}
            className={segmentItemClass(Boolean(month))}
          >
            Month
          </Link>
          {PERIODS.slice(3).map((item) => {
            const active = item.active(period, month);
            return (
              <Link
                key={item.key}
                href={item.href}
                aria-current={active ? "page" : undefined}
                onPointerUp={blurOnPointerUp}
                className={segmentItemClass(active)}
              >
                {item.label}
              </Link>
            );
          })}
        </div>
        {month ? <MonthNavigator month={month} months={months} /> : null}
        {!month && period === 0 ? (
          <p className="text-xs text-muted">
            Charts use the last {ANALYTICS_ALL_CHART_DAYS} days.
          </p>
        ) : null}
      </div>

      <div className="space-y-6">
        <KpiGrid summary={summary} />
        <div className="grid gap-6 lg:grid-cols-2">
          <ActivityChart data={summary.daily} chartLabel={summary.chartLabel} />
          <TopMuscles items={summary.topMuscles} />
        </div>
        <div className="grid gap-6 lg:grid-cols-2">
          <BestLifts exercises={exercises} />
          <ExerciseProgressionChart exercises={exercises} />
        </div>
        <div className="grid gap-6 lg:grid-cols-2">
          <WeightChart points={summary.weights} />
          <WeekGrid
            key={`${summary.days}-${summary.daily[0]?.date ?? "empty"}`}
            data={summary.daily}
          />
        </div>
        <WeekdayPattern data={summary.daily} />
        <ShapeChart points={summary.shape} />
        <RecoveryOverview rows={recovery} />
      </div>
      <NoticeToast notice={notice} onDismissed={dismissNotice} />
    </div>
  );
}

function ChartSkeleton({ label }: { label: string }) {
  return (
    <section className="card-lux h-56 rounded-[1.35rem] p-4">
      <p className="text-[11px] font-semibold tracking-[0.18em] text-muted uppercase">
        {label}
      </p>
    </section>
  );
}
