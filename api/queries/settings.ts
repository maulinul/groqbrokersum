import { getDb } from "./connection";
import { settings } from "@db/schema";
import { eq } from "drizzle-orm";

export async function getSetting(key: string) {
  const db = getDb();
  const result = await db
    .select()
    .from(settings)
    .where(eq(settings.key, key))
    .limit(1);

  return result[0] || null;
}

export async function setSetting(key: string, value: string) {
  const db = getDb();
  const existing = await getSetting(key);

  if (existing) {
    await db
      .update(settings)
      .set({ value, updatedAt: new Date() })
      .where(eq(settings.key, key));
  } else {
    await db.insert(settings).values({ key, value });
  }

  return { key, value };
}

export async function deleteSetting(key: string) {
  const db = getDb();
  await db.delete(settings).where(eq(settings.key, key));
  return { success: true };
}
