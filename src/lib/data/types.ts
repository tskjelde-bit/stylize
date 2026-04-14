import type { Plagg } from '$lib/domain/outfit';

export const SCHEMA_VERSION = 1 as const;

/**
 * Persisted wardrobe envelope.
 * schemaVersion is typed as `number` (not literal 1) so migration code
 * can compare runtime version numbers without casts.
 */
export interface WardrobeData {
  schemaVersion: number;
  plagg: Plagg[];
}

/**
 * Tagged result for every storage operation. UI-ready norsk `reason` on failure.
 * NEVER throw out of the storage module — always return ok:false.
 */
export type StorageResult<T = void> =
  | { ok: true; value: T }
  | { ok: false; reason: string };
