import { prisma } from "@/lib/prisma";

/** Delete expired session rows. Auth already ignores them on read. */
export async function purgeExpiredSessions(now = new Date()): Promise<number> {
  const result = await prisma.session.deleteMany({
    where: { expiresAt: { lt: now } },
  });
  return result.count;
}
