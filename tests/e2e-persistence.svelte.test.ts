// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { flushSync } from 'svelte';
import { wardrobeStore, suggestedOutfits } from '$lib/state';
import { KEY_MAIN, KEY_PENDING, SCHEMA_VERSION } from '$lib/data';

let storageMap: Map<string, string>;

function installMemoryStorage(seed?: Record<string, string>, quota = Infinity) {
  storageMap = new Map(seed ? Object.entries(seed) : []);
  let used = 0;
  for (const v of storageMap.values()) used += v.length;
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => storageMap.get(k) ?? null,
    setItem: (k: string, v: string) => {
      const prev = storageMap.get(k)?.length ?? 0;
      if (used - prev + v.length > quota) {
        throw new DOMException('quota', 'QuotaExceededError');
      }
      storageMap.set(k, v);
      used = used - prev + v.length;
    },
    removeItem: (k: string) => {
      const prev = storageMap.get(k)?.length ?? 0;
      storageMap.delete(k);
      used -= prev;
    },
    clear: () => {
      storageMap.clear();
      used = 0;
    },
    get length() {
      return storageMap.size;
    },
    key: (i: number) => Array.from(storageMap.keys())[i] ?? null,
  });
}

beforeEach(() => {
  installMemoryStorage();
  vi.useFakeTimers();
  wardrobeStore._resetForTest();
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('E2E PERS-01..05: full load → action → save → reload cycle', () => {
  it('round-trips a complete 3-plagg wardrobe across a simulated page reload', () => {
    // === Session 1: empty boot, add 3 plagg, let debounce flush ===
    wardrobeStore.initialize(); // empty storage → plagg=[], lastError=null
    expect(wardrobeStore.plagg).toEqual([]);
    expect(wardrobeStore.lastError).toBeNull();

    wardrobeStore.addPlagg({ navn: 'Hvit skjorte', kategori: 'overdel', hsl: { h: 0, s: 0, l: 96 } });
    wardrobeStore.addPlagg({ navn: 'Sort chinos', kategori: 'underdel', hsl: { h: 0, s: 0, l: 8 } });
    wardrobeStore.addPlagg({ navn: 'Hvite sneakers', kategori: 'sko', hsl: { h: 0, s: 0, l: 95 } });
    flushSync();

    // Capture session-1 state for cross-session comparison
    const session1Snapshot = wardrobeStore.plagg.map((p) => ({ ...p }));
    expect(session1Snapshot.length).toBe(3);

    // Debounce fires — persistence happens now
    vi.advanceTimersByTime(300);

    // Assert raw envelope in localStorage matches what was added
    const raw = storageMap.get(KEY_MAIN);
    expect(raw).toBeDefined();
    const envelope = JSON.parse(raw!);
    expect(envelope.schemaVersion).toBe(SCHEMA_VERSION);
    expect(envelope.plagg).toEqual(session1Snapshot);

    // PERS-04: after successful save, :pending is cleaned up
    expect(storageMap.get(KEY_PENDING)).toBeUndefined();

    // PERS-05: envelope has no outfit / score fields
    expect(Object.keys(envelope).sort()).toEqual(['plagg', 'schemaVersion']);

    // === Session 2: "page reload" — initialize() again from same storage ===
    // (Same storageMap is retained; wardrobeStore is a module singleton so we just re-init.)
    wardrobeStore._resetForTest();
    wardrobeStore.initialize();

    // Plagg are restored byte-for-byte: id, navn, kategori, hsl, createdAt all match
    expect(wardrobeStore.plagg).toEqual(session1Snapshot);
    expect(wardrobeStore.lastError).toBeNull();

    // suggestedOutfits re-derives against the rehydrated plagg and produces ≥1 outfit
    // (all three plagg are neutral, so at least one noytral outfit ranks)
    expect(suggestedOutfits.current.length).toBeGreaterThan(0);
    expect(suggestedOutfits.current[0]!.plagg.length).toBe(3);
  });

  it('PERS-03 + PERS-04: recovers from crash-mid-write (only :pending, no :main)', () => {
    // Seed storage so that ONLY :pending exists — simulates a crash after setItem(:pending)
    // but before setItem(:main).
    const priorData = {
      schemaVersion: SCHEMA_VERSION,
      plagg: [
        {
          id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
          navn: 'Partial skjorte',
          kategori: 'overdel' as const,
          hsl: { h: 200, s: 40, l: 50 },
          createdAt: 1700000000000,
        },
      ],
    };
    installMemoryStorage({ [KEY_PENDING]: JSON.stringify(priorData) });
    wardrobeStore._resetForTest();

    wardrobeStore.initialize();
    // loadWardrobe promotes :pending because :main is absent
    expect(wardrobeStore.plagg.length).toBe(1);
    expect(wardrobeStore.plagg[0]!.navn).toBe('Partial skjorte');
    expect(wardrobeStore.lastError).toBeNull();
  });

  it('PERS-02: quota failure does not crash the cycle; user edits survive in memory', () => {
    installMemoryStorage({}, /* quota */ 0); // Safari private mode
    wardrobeStore._resetForTest();
    wardrobeStore.initialize(); // empty → succeeds (no write required)
    expect(wardrobeStore.lastError).toBeNull();

    wardrobeStore.addPlagg({ navn: 'Beige cargo', kategori: 'underdel', hsl: { h: 35, s: 20, l: 70 } });
    flushSync();
    vi.advanceTimersByTime(300);

    // Save failed with quota error — lastError carries the norsk string
    expect(wardrobeStore.lastError).toMatch(/Garderoben er full/i);
    // In-memory state retained — user's add is not lost
    expect(wardrobeStore.plagg.length).toBe(1);
    // Nothing written to storage (quota=0)
    expect(storageMap.get(KEY_MAIN)).toBeUndefined();
  });

  it('PERS-03: corrupt JSON in storage at boot → recovers to empty, app continues', () => {
    installMemoryStorage({ [KEY_MAIN]: '{this is not valid json' });
    wardrobeStore._resetForTest();

    wardrobeStore.initialize();
    expect(wardrobeStore.plagg).toEqual([]);
    expect(wardrobeStore.lastError).toBeNull(); // PERS-03 is a TRANSPARENT recovery — no error surfaced to user

    // Corrupt backup key created by the data layer
    const backupKeys = Array.from(storageMap.keys()).filter((k) =>
      k.startsWith('klesmodell:wardrobe:corrupt:'),
    );
    expect(backupKeys.length).toBe(1);

    // User can still add plagg on top of the recovered empty wardrobe
    wardrobeStore.addPlagg({ navn: 'Recovery plagg', kategori: 'overdel', hsl: { h: 0, s: 0, l: 50 } });
    flushSync();
    vi.advanceTimersByTime(300);
    expect(wardrobeStore.plagg.length).toBe(1);
    expect(storageMap.get(KEY_MAIN)).toBeDefined();
  });
});
