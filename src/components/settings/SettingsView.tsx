"use client";

import { useState, useTransition, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ChevronLeft,
  ChevronRight,
  Download,
  Bike,
  Dumbbell,
  Grid3x3,
  LifeBuoy,
  LogOut,
  Map,
  Palette,
  Pill,
  User,
  UserRound,
} from "lucide-react";
import { logout } from "@/app/actions/auth";
import { deleteAccount, type AccountSession } from "@/app/actions/account";
import { exportMyData } from "@/app/actions/analytics";
import {
  importMyData,
  previewImportMyData,
  type ImportSummary,
} from "@/app/actions/import";
import { AppearanceView } from "@/components/settings/AppearanceView";
import { AccountSecurity } from "@/components/settings/AccountSecurity";
import { AdminPanel } from "@/components/settings/AdminPanel";
import {
  ExerciseCatalogView,
  MuscleCatalogView,
} from "@/components/settings/CatalogViews";
import { LanguageSwitcher } from "@/components/settings/LanguageSwitcher";
import { SportCatalogView } from "@/components/settings/SportCatalogView";
import { SupplementCatalogView } from "@/components/settings/SupplementCatalogView";
import { ProfileView } from "@/components/settings/ProfileView";
import { SupportView } from "@/components/settings/SupportView";
import { confirmsUsername, isAdminUser } from "@/lib/auth-logic";
import { buildExportCsv } from "@/lib/export-data";
import type { SettingsSection } from "@/lib/settings";
import { CARD_CLS, INPUT_CLS, LABEL_CLS, PAGE_TITLE, PRIMARY_BTN } from "@/lib/ui";
import { onboardingCopy } from "@/lib/onboarding";
import { useTour } from "@/components/onboarding/TourProvider";
import type { AuthUser } from "@/lib/auth";
import type {
  CustomExercisePayload,
  CustomSupplementPayload,
  MusclePayload,
  SportCatalogPayload,
} from "@/types/trackr";

export type { SettingsSection } from "@/lib/settings";
export { SETTINGS_SECTIONS } from "@/lib/settings";

type SettingsPage = {
  id: Exclude<SettingsSection, "menu">;
  label: string;
  hint: string;
  icon: typeof Dumbbell;
};

const PAGES: SettingsPage[] = [
  {
    id: "muscles",
    label: "Muscles",
    hint: "Gym tiles",
    icon: Grid3x3,
  },
  {
    id: "sports",
    label: "Sports",
    hint: "Distance, rhythm, effort",
    icon: Bike,
  },
  {
    id: "exercises",
    label: "Exercises",
    hint: "Lift catalog",
    icon: Dumbbell,
  },
  {
    id: "supplements",
    label: "Supplements",
    hint: "Home tiles · dose type",
    icon: Pill,
  },
  {
    id: "profile",
    label: "Profile",
    hint: "Height, sex, goal · for the AI coach",
    icon: UserRound,
  },
  {
    id: "appearance",
    label: "Appearance",
    hint: "Look",
    icon: Palette,
  },
  {
    id: "data",
    label: "Data",
    hint: "Export · import",
    icon: Download,
  },
  {
    id: "account",
    label: "Account",
    hint: "Security",
    icon: User,
  },
  {
    id: "support",
    label: "Support",
    hint: "Help, bug, idea",
    icon: LifeBuoy,
  },
];

const GROUPS: { label: string; ids: SettingsPage["id"][] }[] = [
  { label: "Catalog", ids: ["muscles", "sports", "exercises", "supplements"] },
  { label: "You", ids: ["profile", "appearance"] },
  { label: "App", ids: ["data", "account", "support"] },
];

const PAGE_BY_ID = Object.fromEntries(PAGES.map((page) => [page.id, page])) as Record<
  SettingsPage["id"],
  SettingsPage
>;

export function SettingsView({
  user,
  section,
  muscles,
  customExercises,
  sportCatalog = [],
  supplementCatalog = [],
  sessions = [],
}: {
  user: AuthUser;
  section: SettingsSection;
  muscles: MusclePayload[];
  customExercises: CustomExercisePayload[];
  sportCatalog?: SportCatalogPayload[];
  supplementCatalog?: CustomSupplementPayload[];
  sessions?: AccountSession[];
}) {
  if (section !== "menu") {
    return (
      <div className="space-y-6">
        <Link
          href="/settings"
          className="inline-flex min-h-11 items-center gap-1 rounded-lg px-1 text-sm font-bold text-muted transition-colors duration-150 hover:bg-chip hover:text-ink"
        >
          <ChevronLeft className="h-4 w-4" />
          Settings
        </Link>

        {section === "muscles" ? (
          <SectionIntro title="Muscles">
            <MuscleCatalogView initial={muscles} />
          </SectionIntro>
        ) : null}

        {section === "sports" ? (
          <SectionIntro title="Sports">
            <SportCatalogView initial={sportCatalog} />
          </SectionIntro>
        ) : null}

        {section === "exercises" ? (
          <SectionIntro title="Exercises">
            <ExerciseCatalogView initial={customExercises} muscles={muscles} />
          </SectionIntro>
        ) : null}

        {section === "supplements" ? (
          <SectionIntro title="Supplements">
            <SupplementCatalogView initial={supplementCatalog} />
          </SectionIntro>
        ) : null}

        {section === "profile" ? (
          <SectionIntro title="Profile">
            <ProfileView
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
          </SectionIntro>
        ) : null}

        {section === "appearance" ? (
          <SectionIntro title="Appearance">
            <AppearanceView locale={user.locale} />
          </SectionIntro>
        ) : null}

        {section === "data" ? (
          <SectionIntro title="Data">
            <ExportSection />
            <ImportSection />
          </SectionIntro>
        ) : null}

        {section === "support" ? (
          <SectionIntro title="Support">
            <SupportView />
          </SectionIntro>
        ) : null}

        {section === "account" ? (
          <SectionIntro title="Account">
            <section className={`${CARD_CLS} p-4`}>
              <p className="font-display text-lg font-bold text-ink">{user.username}</p>
            </section>
            <AccountSecurity sessions={sessions} />
            <LogoutButton />
            <DangerZone user={user} />
          </SectionIntro>
        ) : null}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className={PAGE_TITLE}>Settings</h1>
        <p className="mt-1 text-sm text-muted">Catalog, look, language, and account.</p>
      </div>

      <LanguageSwitcher locale={user.locale} />

      {GROUPS.map((group) => (
        <SettingsGroup key={group.label} label={group.label}>
          {group.ids.map((id, index) => {
            const item = PAGE_BY_ID[id];
            return (
              <SettingsLink
                key={item.id}
                href={`/settings/${item.id}`}
                icon={item.icon}
                label={item.label}
                hint={item.hint}
                bordered={index > 0}
              />
            );
          })}
        </SettingsGroup>
      ))}

      <SettingsGroup label="Session">
        <TourReplay locale={user.locale} bordered={false} />
        {isAdminUser(user.username, user.role) ? (
          <AdminPanel currentUserId={user.id} asRow />
        ) : null}
        <LogoutButton bordered />
      </SettingsGroup>
    </div>
  );
}

function SettingsGroup({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <section className="space-y-2">
      <p className={`${LABEL_CLS} px-1`}>{label}</p>
      <div className={`${CARD_CLS} overflow-hidden`}>{children}</div>
    </section>
  );
}

function SettingsLink({
  href,
  icon: Icon,
  label,
  hint,
  bordered,
}: {
  href: string;
  icon: typeof Dumbbell;
  label: string;
  hint: string;
  bordered: boolean;
}) {
  return (
    <Link
      href={href}
      className={`flex min-h-14 w-full items-center gap-3 px-4 py-3 text-left transition-colors duration-150 hover:bg-chip/40 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand/20 ${
        bordered ? "border-t border-line" : ""
      }`}
    >
      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-chip text-ink">
        <Icon className="h-5 w-5" aria-hidden="true" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-base font-bold text-ink">{label}</span>
        <span className="block text-xs text-muted">{hint}</span>
      </span>
      <ChevronRight className="h-4 w-4 shrink-0 text-muted" />
    </Link>
  );
}

function TourReplay({
  locale,
  bordered,
}: {
  locale: string;
  bordered: boolean;
}) {
  const { openTour } = useTour();
  const copy = onboardingCopy(locale);
  return (
    <button
      type="button"
      onClick={openTour}
      className={`flex min-h-14 w-full items-center gap-3 px-4 py-3 text-left transition-colors duration-150 hover:bg-chip/40 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand/20 ${
        bordered ? "border-t border-line" : ""
      }`}
    >
      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-chip text-ink">
        <Map className="h-5 w-5" aria-hidden="true" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-base font-bold text-ink">{copy.replay}</span>
        <span className="block text-xs text-muted">{copy.replayHint}</span>
      </span>
      <ChevronRight className="h-4 w-4 shrink-0 text-muted" />
    </button>
  );
}

function LogoutButton({ bordered = false }: { bordered?: boolean }) {
  return (
    <form action={logout}>
      <button
        type="submit"
        className={`flex min-h-14 w-full items-center gap-3 px-4 py-3 text-left text-danger transition-colors duration-150 hover:bg-danger-soft focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-danger/20 ${
          bordered
            ? "border-t border-line"
            : `${CARD_CLS} py-4 hover:bg-danger-soft`
        }`}
      >
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-danger-soft">
          <LogOut className="h-5 w-5" aria-hidden="true" />
        </span>
        <span className="flex-1 text-base font-bold">Log out</span>
      </button>
    </form>
  );
}

function SectionIntro({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <div className="space-y-3">
      <h1 className={PAGE_TITLE}>{title}</h1>
      {children}
    </div>
  );
}

function ExportSection() {
  const [pending, setPending] = useState<"json" | "csv" | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [, startTransition] = useTransition();

  function download(filename: string, contents: string, type: string) {
    const blob = new Blob([contents], { type });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }

  function handleExport(format: "json" | "csv") {
    setError(null);
    setMessage(null);
    setPending(format);
    startTransition(async () => {
      try {
        const data = await exportMyData();
        const stamp = new Date().toISOString().slice(0, 10);
        if (format === "json") {
          download(
            `trackr-export-${stamp}.json`,
            JSON.stringify(data, null, 2),
            "application/json",
          );
        } else {
          download(
            `trackr-export-${stamp}.csv`,
            buildExportCsv(data),
            "text/csv;charset=utf-8",
          );
        }
        setMessage(`${format.toUpperCase()} downloaded.`);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Export failed.");
      } finally {
        setPending(null);
      }
    });
  }

  return (
    <section className={`${CARD_CLS} space-y-3 p-4`}>
      <p className={LABEL_CLS}>Export</p>
      <button
        type="button"
        disabled={pending != null}
        onClick={() => handleExport("json")}
        className={`${PRIMARY_BTN} w-full bg-brand py-3 text-base hover:bg-brand-dark`}
      >
        {pending === "json" ? "Exporting…" : "Export JSON"}
      </button>
      <button
        type="button"
        disabled={pending != null}
        onClick={() => handleExport("csv")}
        className="w-full rounded-2xl border border-line bg-chip py-3 text-base font-bold text-ink transition-colors duration-150 hover:bg-chip-hover disabled:opacity-60"
      >
        {pending === "csv" ? "Exporting…" : "Export CSV"}
      </button>
      {message ? (
        <p role="status" className="text-sm font-medium text-ink">
          {message}
        </p>
      ) : null}
      {error ? (
        <p role="alert" className="text-sm font-medium text-danger">
          {error}
        </p>
      ) : null}
    </section>
  );
}

function describeImport(summary: ImportSummary): string[] {
  return [
    summary.gymDaysMerged ? `${summary.gymDaysMerged} gym days` : null,
    summary.hitsUpserted ? `${summary.hitsUpserted} muscle hits` : null,
    summary.sportsAdded ? `${summary.sportsAdded} new sports sessions` : null,
    summary.supplementsAdded ? `${summary.supplementsAdded} new supplement logs` : null,
    summary.weightsUpserted ? `${summary.weightsUpserted} weigh-ins` : null,
    summary.exercisesUpserted ? `${summary.exercisesUpserted} exercises` : null,
    summary.musclesCreated ? `${summary.musclesCreated} new muscles` : null,
  ].filter((part): part is string => part != null);
}

function describeSkipped(summary: ImportSummary): string | null {
  const parts = [
    summary.sportsSkipped ? `${summary.sportsSkipped} sports sessions` : null,
    summary.supplementsSkipped ? `${summary.supplementsSkipped} supplement logs` : null,
  ].filter(Boolean);
  return parts.length > 0 ? `Already here, skipped: ${parts.join(", ")}.` : null;
}

type ImportPreview = { raw: string; fileName: string; summary: ImportSummary };

function ImportSection() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [preview, setPreview] = useState<ImportPreview | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  function handleFile(file: File | undefined) {
    if (!file) return;
    setError(null);
    setMessage(null);
    setPreview(null);
    startTransition(async () => {
      try {
        const raw = await file.text();
        const result = await previewImportMyData(raw);
        if ("error" in result) {
          setError(result.error);
          return;
        }
        setPreview({ raw, fileName: file.name, summary: result.summary });
      } catch (err) {
        setError(err instanceof Error ? err.message : "Could not read that file.");
      }
    });
  }

  function handleConfirm() {
    if (!preview) return;
    const { raw } = preview;
    setError(null);
    setMessage(null);
    startTransition(async () => {
      try {
        const result = await importMyData(raw);
        if ("error" in result) {
          setError(result.error);
          return;
        }
        const parts = describeImport(result.summary);
        setMessage(
          parts.length === 0
            ? "Nothing new to merge."
            : `Imported ${parts.join(", ")}.`,
        );
        setPreview(null);
        router.refresh();
      } catch (err) {
        setError(err instanceof Error ? err.message : "Import failed.");
      }
    });
  }

  const previewParts = preview ? describeImport(preview.summary) : [];
  const skipped = preview ? describeSkipped(preview.summary) : null;

  return (
    <section className={`${CARD_CLS} space-y-3 p-4`}>
      <p className={LABEL_CLS}>Import JSON</p>
      <label className="block">
        <span className="sr-only">Choose JSON export</span>
        <input
          type="file"
          accept="application/json,.json"
          disabled={pending}
          className="block w-full text-sm text-ink file:mr-3 file:rounded-xl file:border-0 file:bg-chip file:px-4 file:py-2 file:text-sm file:font-bold file:text-ink"
          onChange={(event) => {
            const file = event.target.files?.[0];
            handleFile(file);
            event.target.value = "";
          }}
        />
      </label>
      {pending ? (
        <p className="text-sm text-muted">{preview ? "Importing…" : "Checking file…"}</p>
      ) : null}
      {preview && !pending ? (
        <div className="space-y-3 rounded-2xl border border-line bg-chip/40 p-3">
          <p className="text-sm font-bold text-ink">Preview · {preview.fileName}</p>
          {previewParts.length > 0 ? (
            <p className="text-sm text-ink">This will merge {previewParts.join(", ")}.</p>
          ) : (
            <p className="text-sm text-ink">Nothing new to merge.</p>
          )}
          {skipped ? <p className="text-xs text-muted">{skipped}</p> : null}
          <p className="text-xs text-muted">
            Nothing has changed yet. Existing data is kept; matching days are merged.
          </p>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setPreview(null)}
              className="rounded-2xl border border-line bg-chip py-3 text-base font-bold text-ink transition-colors duration-150 hover:bg-chip-hover"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleConfirm}
              className={`${PRIMARY_BTN} bg-brand py-3 text-base hover:bg-brand-dark`}
            >
              Apply import
            </button>
          </div>
        </div>
      ) : null}
      {message ? (
        <p role="status" className="text-sm font-medium text-ink">
          {message}
        </p>
      ) : null}
      {error ? (
        <p role="alert" className="text-sm font-medium text-danger">
          {error}
        </p>
      ) : null}
    </section>
  );
}

function DangerZone({ user }: { user: AuthUser }) {
  const [confirmName, setConfirmName] = useState("");
  const [dangerError, setDangerError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  return (
    <section className={`${CARD_CLS} space-y-3 border-danger/30 p-4`}>
      <p className={LABEL_CLS}>Delete account</p>
      <p className="text-sm text-muted">
        Type <span className="font-mono text-ink">{user.username}</span> to delete
        everything.
      </p>
      <label className="block">
        <span className="mb-1 block text-sm font-semibold text-ink">
          Type your username
        </span>
        <input
          value={confirmName}
          onChange={(event) => setConfirmName(event.target.value)}
          placeholder={user.username}
          className={INPUT_CLS}
        />
      </label>
      {dangerError ? (
        <p role="alert" className="text-sm font-medium text-danger">
          {dangerError}
        </p>
      ) : null}
      <button
        type="button"
        disabled={isPending || !confirmsUsername(user.username, confirmName)}
        onClick={() => {
          startTransition(async () => {
            const result = await deleteAccount(confirmName);
            if (result?.error) setDangerError(result.error);
          });
        }}
        className="w-full rounded-2xl border border-danger/30 bg-danger-soft py-3 text-base font-bold text-danger transition-colors duration-150 hover:brightness-110 disabled:opacity-50"
      >
        {isPending ? "Deleting…" : "Delete account"}
      </button>
    </section>
  );
}
