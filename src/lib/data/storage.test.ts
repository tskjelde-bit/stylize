// Default node env — we stub localStorage via vi.stubGlobal.
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { SCHEMA_VERSION, type WardrobeData, type StorageResult } from './types';
import { runMigrations, isWardrobeData } from './migrations';

function installMemoryStorage(opts?: { quota?: number; readThrows?: boolean }) {
  const map = new Map<string, string>();
  const quota = opts?.quota ?? Infinity;
  let used = 0;
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => {
      if (opts?.readThrows) throw new DOMException('read failed', 'SecurityError');
      return map.get(k) ?? null;
    },
    setItem: (k: string, v: string) => {
      const prev = map.get(k)?.length ?? 0;
      const next = v.length;
      if (used - prev + next > quota) {
        throw new DOMException('quota', 'QuotaExceededError');
      }
      map.set(k, v);
      used = used - prev + next;
    },
    removeItem: (k: string) => {
      const prev = map.get(k)?.length ?? 0;
      map.delete(k);
      used -= prev;
    },
    clear: () => {
      map.clear();
      used = 0;
    },
    get length() {
      return map.size;
    },
    key: (i: number) => Array.from(map.keys())[i] ?? null,
  });
  return map;
}

// Keep helper alive for Task 2 extensions; current Task 1 suite doesn't stub storage.
void installMemoryStorage;

beforeEach(() => {
  vi.unstubAllGlobals();
});

describe('PERS-01: SCHEMA_VERSION exists and is 1', () => {
  it('is the literal 1', () => {
    expect(SCHEMA_VERSION).toBe(1);
  });
});

describe('isWardrobeData (structural validator)', () => {
  it('accepts a valid envelope', () => {
    const ok: WardrobeData = { schemaVersion: 1, plagg: [] };
    expect(isWardrobeData(ok)).toBe(true);
  });
  it('rejects null / primitive / missing keys', () => {
    expect(isWardrobeData(null)).toBe(false);
    expect(isWardrobeData(42)).toBe(false);
    expect(isWardrobeData({ schemaVersion: 1 })).toBe(false);
    expect(isWardrobeData({ plagg: [] })).toBe(false);
    expect(isWardrobeData({ schemaVersion: '1', plagg: [] })).toBe(false);
    expect(isWardrobeData({ schemaVersion: 1, plagg: 'not-an-array' })).toBe(false);
  });
});

describe('runMigrations (v1 identity)', () => {
  it('returns input unchanged at SCHEMA_VERSION=1', () => {
    const input: WardrobeData = { schemaVersion: 1, plagg: [] };
    const out = runMigrations(input);
    expect(out).toEqual(input);
  });
  it('rejects future-version data by returning empty WardrobeData', () => {
    const input = { schemaVersion: 99, plagg: [] } as WardrobeData;
    const out = runMigrations(input);
    expect(out).toEqual({ schemaVersion: SCHEMA_VERSION, plagg: [] });
  });
});

describe('StorageResult type is a discriminated union', () => {
  it('narrows on .ok', () => {
    const r: StorageResult<number> = { ok: true, value: 7 };
    if (r.ok) {
      expect(r.value).toBe(7);
    } else {
      expect.fail('should be ok');
    }
  });
});
