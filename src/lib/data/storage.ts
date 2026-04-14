import { SCHEMA_VERSION, type StorageResult, type WardrobeData } from './types';
import { isWardrobeData, runMigrations } from './migrations';

export const KEY_MAIN = 'klesmodell:wardrobe';
export const KEY_PENDING = 'klesmodell:wardrobe:pending';
const KEY_CORRUPT_PREFIX = 'klesmodell:wardrobe:corrupt:';

/**
 * Load the wardrobe envelope.
 * Priority: KEY_MAIN → KEY_PENDING (crash-mid-write recovery) → empty wardrobe.
 * Corrupt / structurally-invalid JSON is backed up and load returns empty (ok:true).
 * getItem throwing (very rare) returns ok:false.
 */
export function loadWardrobe(): StorageResult<WardrobeData> {
  let raw: string | null;
  let sourceKey: string;
  try {
    const main = localStorage.getItem(KEY_MAIN);
    if (main !== null) {
      raw = main;
      sourceKey = KEY_MAIN;
    } else {
      const pending = localStorage.getItem(KEY_PENDING);
      raw = pending;
      sourceKey = KEY_PENDING;
    }
  } catch {
    return { ok: false, reason: 'Kunne ikke lese fra lagring.' };
  }

  if (raw === null) {
    return { ok: true, value: { schemaVersion: SCHEMA_VERSION, plagg: [] } };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    backupCorrupt(sourceKey, raw);
    return { ok: true, value: { schemaVersion: SCHEMA_VERSION, plagg: [] } };
  }

  if (!isWardrobeData(parsed)) {
    backupCorrupt(sourceKey, raw);
    return { ok: true, value: { schemaVersion: SCHEMA_VERSION, plagg: [] } };
  }

  return { ok: true, value: runMigrations(parsed) };
}

/**
 * Persist the wardrobe envelope atomically.
 * Sequence: write to :pending → readback-verify → write to :main → delete :pending.
 * If any step throws, KEY_MAIN is untouched (it either still holds valid prior data or nothing).
 */
export function saveWardrobe(data: WardrobeData): StorageResult {
  let serialized: string;
  try {
    serialized = JSON.stringify(data);
  } catch {
    return { ok: false, reason: 'Kunne ikke serialisere garderobe-data.' };
  }

  try {
    localStorage.setItem(KEY_PENDING, serialized);
  } catch (err) {
    return toStorageError(err);
  }

  let readback: string | null;
  try {
    readback = localStorage.getItem(KEY_PENDING);
  } catch {
    return { ok: false, reason: 'Kunne ikke verifisere lagring.' };
  }
  if (readback !== serialized) {
    return { ok: false, reason: 'Kunne ikke verifisere lagring.' };
  }

  try {
    localStorage.setItem(KEY_MAIN, serialized);
  } catch (err) {
    return toStorageError(err);
  }

  try {
    localStorage.removeItem(KEY_PENDING);
  } catch {
    // Leaving :pending around is recoverable on next load — not a save failure.
  }

  return { ok: true, value: undefined };
}

/** Back up corrupt blob to a timestamped key. Failure to back up is silent (already degraded). */
function backupCorrupt(sourceKey: string, raw: string): void {
  try {
    localStorage.setItem(`${KEY_CORRUPT_PREFIX}${Date.now()}`, raw);
  } catch {
    // No-op: storage is broken; we've already decided to recover to empty state.
  }
  // Void `sourceKey` for now — future: could copy cleanup removal here too.
  void sourceKey;
}

/** Map a thrown error to a localized StorageResult failure. */
function toStorageError(err: unknown): StorageResult<never> {
  if (err instanceof DOMException) {
    const isQuota =
      err.name === 'QuotaExceededError' ||
      (err as DOMException & { code?: number }).code === 22;
    if (isQuota) {
      return {
        ok: false,
        reason: 'Garderoben er full — slett noen plagg eller tøm lagret data.',
      };
    }
  }
  return { ok: false, reason: 'Uventet feil ved lagring.' };
}
