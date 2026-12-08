"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Languages } from "lucide-react";
import { saveOnboardingLocale } from "@/app/actions/onboarding";
import { LOCALE_LABELS, LOCALES, parseAppLocale, type AppLocale } from "@/lib/locale";
import { CARD_CLS, LABEL_CLS, chipClass } from "@/lib/ui";

export function LanguageSwitcher({
  locale,
  compact = false,
}: {
  locale: string;
  compact?: boolean;
}) {
  const router = useRouter();
  const [lang, setLang] = useState<AppLocale>(parseAppLocale(locale));
  const [seen, setSeen] = useState(locale);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  if (locale !== seen) {
    setSeen(locale);
    setLang(parseAppLocale(locale));
  }

  function pick(next: AppLocale) {
    if (next === lang) return;
    setLang(next);
    setError(null);
    startTransition(async () => {
      try {
        await saveOnboardingLocale(next);
        router.refresh();
      } catch (err) {
        setLang(parseAppLocale(locale));
        setError(err instanceof Error ? err.message : "Could not save language.");
      }
    });
  }

  const chips = (
    <div
      className="grid grid-cols-3 gap-2"
      role="group"
      aria-label="Language"
      aria-busy={pending || undefined}
    >
      {LOCALES.map((item) => (
        <button
          key={item}
          type="button"
          aria-pressed={lang === item}
          disabled={pending}
          className={`${chipClass(lang === item)} w-full py-3`}
          onClick={() => pick(item)}
        >
          {LOCALE_LABELS[item]}
        </button>
      ))}
    </div>
  );

  if (compact) {
    return (
      <div className="space-y-3">
        {chips}
        {error ? (
          <p role="alert" className="text-sm font-medium text-danger">
            {error}
          </p>
        ) : null}
      </div>
    );
  }

  return (
    <section className={`${CARD_CLS} overflow-hidden`}>
      <div className="flex items-start gap-3 p-4 pb-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand/15 text-brand-text">
          <Languages className="h-5 w-5" aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <p className={LABEL_CLS}>Language</p>
          <p className="mt-1 text-sm text-muted">
            Tour copy, dates, and the names of new starter muscles, sports, and exercises use this. Names you already have stay as they are.
          </p>
        </div>
      </div>
      <div className="border-t border-line px-4 py-3">{chips}</div>
      {error ? (
        <p role="alert" className="border-t border-line px-4 py-3 text-sm font-medium text-danger">
          {error}
        </p>
      ) : null}
    </section>
  );
}
