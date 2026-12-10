"use server";

import { requireUser } from "@/app/actions/auth";
import { listCustomSupplementsForUser } from "@/app/actions/catalog";
import { isDateKey } from "@/lib/calculations";
import { getRequestToday } from "@/lib/request-today";
import { prisma } from "@/lib/prisma";
import { revalidateApp } from "@/lib/revalidate";
import { ensureSupplementsCatalog } from "@/lib/seed-catalog";
import {
  isAmountKind,
  parseSupplementIntakeInput,
} from "@/lib/supplements";
import {
  listSupplementsForDate,
  listSupplementsForUser,
  serializeSupplement,
} from "@/lib/db/activity";
import type { SupplementPayload } from "@/types/trackr";

async function resolveIntakeFields(input: {
  catalogId?: string;
  type?: string;
  name?: string;
  amountKind?: string;
  amount: string;
  date: string;
  userId: string;
}) {
  if (input.catalogId) {
    await ensureSupplementsCatalog(input.userId);
    const row = await prisma.customSupplement.findFirst({
      where: { id: input.catalogId, userId: input.userId },
    });
    if (!row) throw new Error("Supplement not found.");
    return parseSupplementIntakeInput({
      name: row.name,
      amountKind: isAmountKind(row.amountKind) ? row.amountKind : "text",
      amount: input.amount,
      date: input.date,
    });
  }
  return parseSupplementIntakeInput({
    type: input.type,
    name: input.name,
    amountKind: input.amountKind,
    amount: input.amount,
    date: input.date,
  });
}

export async function logSupplement(input: {
  catalogId?: string;
  type?: string;
  name?: string;
  amountKind?: string;
  amount: string;
  date?: string;
}): Promise<SupplementPayload> {
  const user = await requireUser();
  const date = input.date ?? (await getRequestToday());
  const parsed = await resolveIntakeFields({
    catalogId: input.catalogId,
    type: input.type,
    name: input.name,
    amountKind: input.amountKind,
    amount: input.amount,
    date,
    userId: user.id,
  });

  const intake = await prisma.supplementIntake.create({
    data: {
      userId: user.id,
      name: parsed.name,
      dose: parsed.dose,
      date: parsed.date,
    },
  });

  revalidateApp();
  return serializeSupplement(intake);
}

export async function listSupplements(): Promise<SupplementPayload[]> {
  const user = await requireUser();
  const rows = await listSupplementsForUser(user.id);
  return rows.map(serializeSupplement);
}

export async function getSupplementsForDate(
  date?: string,
): Promise<SupplementPayload[]> {
  const user = await requireUser();
  const resolved = date ?? (await getRequestToday());
  if (!isDateKey(resolved)) throw new Error("Invalid date.");
  const rows = await listSupplementsForDate(user.id, resolved);
  return rows.map(serializeSupplement);
}

export async function updateSupplement(input: {
  id: string;
  catalogId?: string;
  type?: string;
  name?: string;
  amountKind?: string;
  amount: string;
  date?: string;
}): Promise<SupplementPayload> {
  const user = await requireUser();
  const date = input.date ?? (await getRequestToday());
  const parsed = await resolveIntakeFields({
    catalogId: input.catalogId,
    type: input.type,
    name: input.name,
    amountKind: input.amountKind,
    amount: input.amount,
    date,
    userId: user.id,
  });

  const existing = await prisma.supplementIntake.findFirst({
    where: { id: input.id, userId: user.id },
    select: { id: true },
  });
  if (!existing) throw new Error("Supplement entry not found.");

  const row = await prisma.supplementIntake.update({
    where: { id: input.id },
    data: { name: parsed.name, dose: parsed.dose, date: parsed.date },
  });

  revalidateApp();
  return serializeSupplement(row);
}

export async function deleteSupplement(id: string): Promise<void> {
  const user = await requireUser();
  const result = await prisma.supplementIntake.deleteMany({
    where: { id, userId: user.id },
  });
  if (result.count === 0) throw new Error("Supplement entry not found.");
  revalidateApp();
}

export async function getSupplementCatalog() {
  const user = await requireUser();
  return listCustomSupplementsForUser(user.id);
}
