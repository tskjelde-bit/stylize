import { SCHEMA_VERSION, type WardrobeData } from './types';

/**
 * Structural validator — is `x` shaped like WardrobeData?
 * Deep per-plagg validation is deferred to the domain layer (Phase 3 form).
 */
export function isWardrobeData(x: unknown): x is WardrobeData {
  return (
    typeof x === 'object' &&
    x !== null &&
    'schemaVersion' in x &&
    typeof (x as { schemaVersion: unknown }).schemaVersion === 'number' &&
    'plagg' in x &&
    Array.isArray((x as { plagg: unknown }).plagg)
  );
}

/**
 * Migration chain. Empty for v1 by design — adding a key here when SCHEMA_VERSION
 * bumps is the ENTIRE ceremony required to preserve user data across versions.
 * Missing migration for a version present in user data → data is reset (logged).
 */
const migrations: Record<number, (data: WardrobeData) => WardrobeData> = {
  // v1 is the origin. When SCHEMA_VERSION becomes 2, add:
  //   1: (data) => ({ ...data, schemaVersion: 2, plagg: data.plagg.map(addNewField) }),
};

/**
 * Apply migrations in order from data.schemaVersion up to SCHEMA_VERSION.
 * On future-version data OR missing migration step, reset to empty wardrobe.
 */
export function runMigrations(data: WardrobeData): WardrobeData {
  if (data.schemaVersion > SCHEMA_VERSION) {
    console.warn(
      `[klesmodell] Garderobe-data er fra fremtidig versjon (${data.schemaVersion} > ${SCHEMA_VERSION}). Tilbakestiller til tom.`,
    );
    return { schemaVersion: SCHEMA_VERSION, plagg: [] };
  }
  let current = data;
  while (current.schemaVersion < SCHEMA_VERSION) {
    const step = migrations[current.schemaVersion];
    if (!step) {
      console.warn(
        `[klesmodell] Mangler migrering fra v${current.schemaVersion}. Tilbakestiller til tom.`,
      );
      return { schemaVersion: SCHEMA_VERSION, plagg: [] };
    }
    current = step(current);
  }
  return current;
}
