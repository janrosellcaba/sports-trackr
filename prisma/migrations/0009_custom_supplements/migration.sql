-- Restore per-user supplement catalog (dropped in 0004) with dose typing.
ALTER TABLE "User" ADD COLUMN "supplementsSeeded" BOOLEAN NOT NULL DEFAULT false;

CREATE TABLE "CustomSupplement" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "nameKey" TEXT NOT NULL,
    "defaultDose" TEXT NOT NULL DEFAULT '',
    "amountKind" TEXT NOT NULL DEFAULT 'text',
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "CustomSupplement_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX "CustomSupplement_userId_idx" ON "CustomSupplement"("userId");
CREATE UNIQUE INDEX "CustomSupplement_userId_nameKey_key" ON "CustomSupplement"("userId", "nameKey");
