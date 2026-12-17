import "server-only";
import { connectDb } from "./db";
import { Settings } from "./models/Settings";

/**
 * Global options and their defaults. Reading always merges stored values over these defaults, so
 * the app works the same before anyone has opened the Settings page.
 *
 * Settings are read from MongoDB each time they are needed (one small lookup by _id), not kept in
 * memory: Vercel runs several copies of the app, and a change must apply to all of them at once.
 */
export const SETTING_DEFAULTS = {
  /** Minutes between the brochure email and the follow-up. The brief asks for 30. */
  followUpDelayMinutes: 30,
} as const;

export const SETTING_LIMITS = {
  followUpDelayMinutes: { min: 1, max: 1440 },
} as const;

export type AppSettings = { followUpDelayMinutes: number };
const ID = "global";

export async function getSettings(): Promise<AppSettings> {
  await connectDb();
  const stored = await Settings.findById(ID, { followUpDelayMinutes: 1 }).lean();
  return { followUpDelayMinutes: stored?.followUpDelayMinutes ?? SETTING_DEFAULTS.followUpDelayMinutes };
}

export type SettingsWithMeta = AppSettings & {
  updatedBy?: string;
  updatedAt?: Date;
  history: { field: string; from: unknown; to: unknown; by: string; at: Date }[];
};

export async function getSettingsWithHistory(): Promise<SettingsWithMeta> {
  await connectDb();
  const stored = await Settings.findById(ID).lean();
  return {
    followUpDelayMinutes: stored?.followUpDelayMinutes ?? SETTING_DEFAULTS.followUpDelayMinutes,
    updatedBy: stored?.updatedBy,
    updatedAt: stored?.updatedAt,
    history: [...(stored?.history ?? [])].reverse().slice(0, 10),
  };
}

/** Saves changed values and records each change. Returns how many values actually changed. */
export async function saveSettings(next: AppSettings, by: string): Promise<number> {
  const current = await getSettings();
  const now = new Date();
  const changes = (Object.keys(next) as (keyof AppSettings)[])
    .filter((key) => next[key] !== current[key])
    .map((field) => ({ field, from: current[field], to: next[field], by, at: now }));
  if (changes.length === 0) return 0;
  await Settings.updateOne(
    { _id: ID },
    { $set: { ...next, updatedBy: by, updatedAt: now }, $push: { history: { $each: changes, $slice: -50 } } },
    { upsert: true },
  );
  return changes.length;
}
