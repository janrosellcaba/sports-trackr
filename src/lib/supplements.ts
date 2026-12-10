import { isDateKey } from "@/lib/calculations";
import { parseDecimal } from "@/lib/numbers";
import { trimNumber } from "@/lib/units";

export const AMOUNT_KINDS = ["grams", "ml", "size", "text"] as const;
export type AmountKind = (typeof AMOUNT_KINDS)[number];

export const COFFEE_SIZES = ["Espresso", "Small", "Medium", "Large"] as const;
export type CoffeeSize = (typeof COFFEE_SIZES)[number];

/** Built-in starter tiles seeded into each user's catalog (no freeform "Custom"). */
export const DEFAULT_SUPPLEMENT_SEEDS = [
  {
    key: "protein",
    name: "Protein shake",
    amountKind: "grams" as const,
    defaultDose: "24",
  },
  {
    key: "creatine",
    name: "Creatine",
    amountKind: "grams" as const,
    defaultDose: "5",
  },
  {
    key: "energy",
    name: "Energy drink",
    amountKind: "ml" as const,
    defaultDose: "250",
  },
  {
    key: "electrolytes",
    name: "Electrolytes",
    amountKind: "ml" as const,
    defaultDose: "500",
  },
  {
    key: "coffee",
    name: "Coffee",
    amountKind: "size" as const,
    defaultDose: "Medium",
  },
  {
    key: "fishoil",
    name: "Fish oil",
    amountKind: "text" as const,
    defaultDose: "2 caps",
  },
  {
    key: "multivitamin",
    name: "Multivitamin",
    amountKind: "text" as const,
    defaultDose: "1 tablet",
  },
] as const;

/** @deprecated Prefer DEFAULT_SUPPLEMENT_SEEDS / catalog rows. Kept for intake type ids. */
export const SUPPLEMENT_IDS = [
  ...DEFAULT_SUPPLEMENT_SEEDS.map((item) => item.key),
  "custom",
] as const;
export type SupplementId = (typeof SUPPLEMENT_IDS)[number];

export type SupplementDefinition = {
  id: string;
  name: string;
  amountKind: AmountKind;
  placeholder?: string;
};

export const SUPPLEMENTS: SupplementDefinition[] = [
  ...DEFAULT_SUPPLEMENT_SEEDS.map((item) => ({
    id: item.key,
    name: item.name,
    amountKind: item.amountKind,
    placeholder: item.defaultDose,
  })),
  {
    id: "custom",
    name: "Custom",
    amountKind: "text",
    placeholder: "dose / note",
  },
];

export function isAmountKind(value: unknown): value is AmountKind {
  return (
    typeof value === "string" &&
    (AMOUNT_KINDS as readonly string[]).includes(value)
  );
}

export function isSupplementId(value: unknown): value is SupplementId {
  return (
    typeof value === "string" &&
    (SUPPLEMENT_IDS as readonly string[]).includes(value)
  );
}

export function supplementDefinition(id: string): SupplementDefinition | null {
  return SUPPLEMENTS.find((item) => item.id === id) ?? null;
}

export function supplementFromName(name: string): SupplementDefinition | null {
  const key = name.trim().toLowerCase();
  if (key === "custom") return null;
  return SUPPLEMENTS.find((item) => item.name.toLowerCase() === key) ?? null;
}

export function definitionFromCatalog(item: {
  id: string;
  name: string;
  amountKind: string;
  defaultDose: string;
}): SupplementDefinition {
  return {
    id: item.id,
    name: item.name,
    amountKind: isAmountKind(item.amountKind) ? item.amountKind : "text",
    placeholder: item.defaultDose || undefined,
  };
}

export function matchSupplementDefinition(
  name: string,
  catalog: Array<{
    id: string;
    name: string;
    amountKind: string;
    defaultDose: string;
  }> = [],
): SupplementDefinition | null {
  const key = name.trim().toLowerCase();
  const fromCatalog = catalog.find((item) => item.name.toLowerCase() === key);
  if (fromCatalog) return definitionFromCatalog(fromCatalog);
  return supplementFromName(name);
}

export function amountKindLabel(kind: AmountKind): string {
  switch (kind) {
    case "grams":
      return "Grams";
    case "ml":
      return "Millilitres";
    case "size":
      return "Coffee size";
    case "text":
      return "Free text";
  }
}

export function isCoffeeSize(value: unknown): value is CoffeeSize {
  return (
    typeof value === "string" &&
    (COFFEE_SIZES as readonly string[]).includes(value)
  );
}

function parsePositiveAmount(raw: string, label: string): number {
  const numeric = parseDecimal(raw);
  if (numeric == null || numeric <= 0) {
    throw new Error(`${label} is required.`);
  }
  return numeric;
}

function stripUnit(raw: string, unit: RegExp): string {
  return raw.trim().replace(unit, "").trim();
}

export function formatProteinDose(grams: number): string {
  return `${trimNumber(grams)}g`;
}

export function formatEnergyDose(ml: number): string {
  if (!Number.isInteger(ml)) {
    throw new Error("Amount (ml) must be a whole number.");
  }
  return `${ml}ml`;
}

export function parseSupplementAmount(
  amountKind: AmountKind,
  amountRaw: string,
  label = "Dose",
): string {
  const amount = amountRaw.trim();

  if (amountKind === "grams") {
    const grams = parsePositiveAmount(
      stripUnit(amount, /\s*(g|grams?)\s*$/i),
      `${label} (g)`,
    );
    return formatProteinDose(grams);
  }
  if (amountKind === "ml") {
    const ml = parsePositiveAmount(stripUnit(amount, /\s*ml\s*$/i), "Amount (ml)");
    if (!Number.isInteger(ml)) {
      throw new Error("Amount (ml) must be a whole number.");
    }
    return formatEnergyDose(ml);
  }
  if (amountKind === "size") {
    const size = COFFEE_SIZES.find(
      (item) => item.toLowerCase() === amount.toLowerCase(),
    );
    if (!size) throw new Error("Pick a coffee size.");
    return size;
  }
  if (!amount) throw new Error("Dose is required.");
  if (amount.length > 40) throw new Error("Dose must be 40 characters or fewer.");
  return amount;
}

export function amountFromDose(amountKind: AmountKind | SupplementId, dose: string): string {
  const trimmed = dose.trim();
  const kind: AmountKind = isAmountKind(amountKind)
    ? amountKind
    : (supplementDefinition(amountKind)?.amountKind ?? "text");
  if (kind === "grams") {
    return stripUnit(trimmed, /\s*(g|grams?)\s*$/i);
  }
  if (kind === "ml") {
    return stripUnit(trimmed, /\s*ml\s*$/i);
  }
  if (kind === "size") {
    const size = COFFEE_SIZES.find(
      (item) => item.toLowerCase() === trimmed.toLowerCase(),
    );
    return size ?? "";
  }
  return trimmed;
}

export type ParsedSupplementIntake = {
  name: string;
  dose: string;
  date: string;
};

export function parseSupplementIntakeInput(input: {
  type?: string;
  name?: string;
  amountKind?: string;
  amount: string;
  date: string;
  customName?: string;
}): ParsedSupplementIntake {
  if (!isDateKey(input.date)) throw new Error("Invalid date.");

  let name = (input.name ?? "").trim();
  let amountKind: AmountKind | null = isAmountKind(input.amountKind)
    ? input.amountKind
    : null;

  if (input.type) {
    const definition = supplementDefinition(input.type);
    if (!definition) throw new Error("Pick a supplement.");
    amountKind = definition.amountKind;
    name = definition.name;
    if (definition.id === "custom") {
      const custom = (input.customName ?? "").trim();
      if (custom.length < 2) throw new Error("Name your custom supplement.");
      if (custom.length > 40) throw new Error("Name must be 40 characters or fewer.");
      name = custom;
    }
  }

  if (!name) throw new Error("Pick a supplement.");
  if (name.length < 2) throw new Error("Name must be at least 2 characters.");
  if (name.length > 40) throw new Error("Name must be 40 characters or fewer.");
  if (!amountKind) throw new Error("Pick a dose type.");

  return {
    name,
    dose: parseSupplementAmount(amountKind, input.amount, name),
    date: input.date,
  };
}

export function validateSupplementCatalogName(name: string): string | null {
  const trimmed = name.trim();
  if (trimmed.length < 2) return "Name must be at least 2 characters.";
  if (trimmed.length > 40) return "Name must be 40 characters or fewer.";
  return null;
}

export function parseSupplementCatalogInput(input: {
  name: string;
  defaultDose?: string;
  amountKind?: string;
}): {
  name: string;
  defaultDose: string;
  amountKind: AmountKind;
} {
  const nameError = validateSupplementCatalogName(input.name);
  if (nameError) throw new Error(nameError);
  const amountKind = isAmountKind(input.amountKind) ? input.amountKind : "text";
  const defaultDose = (input.defaultDose ?? "").trim();
  if (defaultDose.length > 40) {
    throw new Error("Default dose must be 40 characters or fewer.");
  }
  if (amountKind === "size" && defaultDose && !isCoffeeSize(defaultDose)) {
    throw new Error("Pick a coffee size for the default.");
  }
  return {
    name: input.name.trim(),
    defaultDose,
    amountKind,
  };
}
