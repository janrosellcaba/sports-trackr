import { parseAppLocale, type AppLocale } from "@/lib/locale";

const WEEKDAYS: Record<AppLocale, readonly string[]> = {
  en: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
  es: ["dom", "lun", "mar", "mié", "jue", "vie", "sáb"],
  ca: ["dg", "dl", "dt", "dc", "dj", "dv", "ds"],
};

const MONTHS: Record<AppLocale, readonly string[]> = {
  en: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
  es: ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"],
  ca: ["gen", "feb", "mar", "abr", "mai", "jun", "jul", "ago", "set", "oct", "nov", "des"],
};

const MONTHS_LONG: Record<AppLocale, readonly string[]> = {
  en: [
    "January",
    "February",
    "March",
    "April",
    "May",
    "June",
    "July",
    "August",
    "September",
    "October",
    "November",
    "December",
  ],
  es: [
    "enero",
    "febrero",
    "marzo",
    "abril",
    "mayo",
    "junio",
    "julio",
    "agosto",
    "septiembre",
    "octubre",
    "noviembre",
    "diciembre",
  ],
  ca: [
    "gener",
    "febrer",
    "març",
    "abril",
    "maig",
    "juny",
    "juliol",
    "agost",
    "setembre",
    "octubre",
    "novembre",
    "desembre",
  ],
};

export function weekdayShort(dayIndex: number, locale: unknown = "en"): string {
  return WEEKDAYS[parseAppLocale(locale)][dayIndex] ?? WEEKDAYS.en[dayIndex];
}

export function monthShort(monthIndex: number, locale: unknown = "en"): string {
  return MONTHS[parseAppLocale(locale)][monthIndex] ?? MONTHS.en[monthIndex];
}

export function monthLong(monthIndex: number, locale: unknown = "en"): string {
  return (
    MONTHS_LONG[parseAppLocale(locale)][monthIndex] ?? MONTHS_LONG.en[monthIndex]
  );
}
