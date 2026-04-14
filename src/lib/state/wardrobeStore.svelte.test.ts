// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { flushSync } from 'svelte';
import { wardrobeStore } from './wardrobeStore.svelte';
import { suggestedOutfits } from './selectors.svelte';
import { generateOutfits, type Plagg } from '$lib/domain/outfit';
import { KEY_MAIN } from '$lib/data';

let storageMap: Map<string, string>;
let quotaLimit: number;

function installMemoryStorage(opts?: { quota?: number }) {
  storageMap = new Map();
  quotaLimit = opts?.quota ?? Infinity;
  let used = 0;
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => storageMap.get(k) ?? null,
    setItem: (k: string, v: string) => {
      const prev = storageMap.get(k)?.length ?? 0;
      const next = v.length;
      if (used - prev + next > quotaLimit) {
        throw new DOMException('quota', 'QuotaExceededError');
      }
      storageMap.set(k, v);
      used = used - prev + next;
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
  // Reset store state + hydration flag. Because wardrobeStore is a module singleton,
  // we clear internal state and then re-initialize with empty storage to mirror a
  // fresh boot — this prevents residual plagg / hydrated=true from leaking between tests.
  wardrobeStore._resetForTest();
  wardrobeStore.initialize();
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('wardrobeStore — shape and initial state', () => {
  it('exposes plagg as empty array and lastError null after initialize on empty storage', () => {
    expect(wardrobeStore.plagg).toEqual([]);
    expect(wardrobeStore.lastError).toBeNull();
  });
});

describe('addPlagg', () => {
  it('assigns id via crypto.randomUUID and createdAt via Date.now', () => {
    const before = Date.now();
    wardrobeStore.addPlagg({ navn: 'Hvit skjorte', kategori: 'overdel', hsl: { h: 0, s: 0, l: 96 } });
    flushSync();
    expect(wardrobeStore.plagg.length).toBe(1);
    const p = wardrobeStore.plagg[0]!;
    expect(p.id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i);
    expect(p.createdAt).toBeGreaterThanOrEqual(before);
    expect(p.navn).toBe('Hvit skjorte');
  });

  it('produces a NEW plagg[] reference on each add (immutable update)', () => {
    const ref1 = wardrobeStore.plagg;
    wardrobeStore.addPlagg({ navn: 'A', kategori: 'overdel', hsl: { h: 0, s: 0, l: 50 } });
    flushSync();
    expect(wardrobeStore.plagg).not.toBe(ref1);
  });

  it('generates unique ids for multiple additions', () => {
    wardrobeStore.addPlagg({ navn: 'A', kategori: 'overdel', hsl: { h: 0, s: 0, l: 50 } });
    wardrobeStore.addPlagg({ navn: 'B', kategori: 'underdel', hsl: { h: 0, s: 0, l: 50 } });
    flushSync();
    const ids = wardrobeStore.plagg.map((p) => p.id);
    expect(new Set(ids).size).toBe(2);
  });
});

describe('updatePlagg', () => {
  it('patches only the targeted plagg; preserves id + createdAt', () => {
    wardrobeStore.addPlagg({ navn: 'A', kategori: 'overdel', hsl: { h: 0, s: 0, l: 50 } });
    flushSync();
    const before = wardrobeStore.plagg[0]!;
    wardrobeStore.updatePlagg(before.id, { navn: 'A2', hsl: { h: 180, s: 50, l: 50 } });
    flushSync();
    const after = wardrobeStore.plagg[0]!;
    expect(after.id).toBe(before.id);
    expect(after.createdAt).toBe(before.createdAt);
    expect(after.navn).toBe('A2');
    expect(after.hsl).toEqual({ h: 180, s: 50, l: 50 });
  });

  it('is a no-op for unknown id', () => {
    wardrobeStore.addPlagg({ navn: 'A', kategori: 'overdel', hsl: { h: 0, s: 0, l: 50 } });
    flushSync();
    const snap = wardrobeStore.plagg.slice();
    wardrobeStore.updatePlagg('nonexistent-id', { navn: 'X' });
    flushSync();
    expect(wardrobeStore.plagg).toEqual(snap);
  });
});

describe('deletePlagg', () => {
  it('removes the targeted plagg', () => {
    wardrobeStore.addPlagg({ navn: 'A', kategori: 'overdel', hsl: { h: 0, s: 0, l: 50 } });
    wardrobeStore.addPlagg({ navn: 'B', kategori: 'underdel', hsl: { h: 0, s: 0, l: 50 } });
    flushSync();
    const idA = wardrobeStore.plagg[0]!.id;
    wardrobeStore.deletePlagg(idA);
    flushSync();
    expect(wardrobeStore.plagg.length).toBe(1);
    expect(wardrobeStore.plagg[0]!.navn).toBe('B');
  });

  it('is a no-op for unknown id (idempotent)', () => {
    wardrobeStore.addPlagg({ navn: 'A', kategori: 'overdel', hsl: { h: 0, s: 0, l: 50 } });
    flushSync();
    wardrobeStore.deletePlagg('nope');
    flushSync();
    expect(wardrobeStore.plagg.length).toBe(1);
  });
});

describe('debounced save via $effect', () => {
  it('does NOT save synchronously on mutation', () => {
    wardrobeStore.addPlagg({ navn: 'A', kategori: 'overdel', hsl: { h: 0, s: 0, l: 50 } });
    flushSync();
    // Effect scheduled, timer not yet elapsed
    expect(storageMap.get(KEY_MAIN)).toBeUndefined();
  });

  it('saves after 300ms debounce', () => {
    wardrobeStore.addPlagg({ navn: 'A', kategori: 'overdel', hsl: { h: 0, s: 0, l: 50 } });
    flushSync();
    vi.advanceTimersByTime(300);
    const raw = storageMap.get(KEY_MAIN);
    expect(raw).toBeDefined();
    const parsed = JSON.parse(raw!);
    expect(parsed.plagg.length).toBe(1);
  });

  it('coalesces rapid edits into a single save', () => {
    wardrobeStore.addPlagg({ navn: 'A', kategori: 'overdel', hsl: { h: 0, s: 0, l: 50 } });
    flushSync();
    vi.advanceTimersByTime(100);
    wardrobeStore.addPlagg({ navn: 'B', kategori: 'underdel', hsl: { h: 0, s: 0, l: 50 } });
    flushSync();
    vi.advanceTimersByTime(100);
    wardrobeStore.addPlagg({ navn: 'C', kategori: 'sko', hsl: { h: 0, s: 0, l: 50 } });
    flushSync();
    // Still under 300ms since last edit — no save yet
    expect(storageMap.get(KEY_MAIN)).toBeUndefined();
    vi.advanceTimersByTime(300);
    const raw = storageMap.get(KEY_MAIN);
    expect(raw).toBeDefined();
    const parsed = JSON.parse(raw!);
    expect(parsed.plagg.length).toBe(3); // all three arrived in one write
  });

  it('PERS-05: persisted envelope has NO outfit/score keys', () => {
    wardrobeStore.addPlagg({ navn: 'A', kategori: 'overdel', hsl: { h: 0, s: 0, l: 50 } });
    flushSync();
    vi.advanceTimersByTime(300);
    const parsed = JSON.parse(storageMap.get(KEY_MAIN)!);
    expect(Object.keys(parsed).sort()).toEqual(['plagg', 'schemaVersion']);
    expect(parsed).not.toHaveProperty('outfits');
    expect(parsed).not.toHaveProperty('suggestedOutfits');
  });
});

describe('initialize — hydrated flag prevents pre-init save-of-empty', () => {
  it('does not persist [] on fresh module boot before initialize() is called', () => {
    // Re-create scenario: fresh storage, reset store (simulate pre-initialize state),
    // then verify that no save fires even if timers advance.
    installMemoryStorage();
    wardrobeStore._resetForTest();
    // Do NOT call initialize(). Advance timers — nothing should hit storage.
    vi.advanceTimersByTime(1000);
    expect(storageMap.get(KEY_MAIN)).toBeUndefined();
  });
});

describe('initialize from populated storage', () => {
  it('seeds state.plagg from prior-session save', () => {
    installMemoryStorage();
    wardrobeStore._resetForTest();
    const prior = {
      schemaVersion: 1,
      plagg: [
        {
          id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
          navn: 'Prior plagg',
          kategori: 'overdel' as const,
          hsl: { h: 0, s: 0, l: 50 },
          createdAt: 1700000000000,
        },
      ],
    };
    storageMap.set(KEY_MAIN, JSON.stringify(prior));
    wardrobeStore.initialize();
    expect(wardrobeStore.plagg.length).toBe(1);
    expect(wardrobeStore.plagg[0]!.navn).toBe('Prior plagg');
    expect(wardrobeStore.lastError).toBeNull();
  });

  it('surfaces load errors via lastError when storage read fails', () => {
    wardrobeStore._resetForTest();
    // Install a localStorage whose getItem throws
    vi.stubGlobal('localStorage', {
      getItem: () => {
        throw new DOMException('read fail', 'SecurityError');
      },
      setItem: () => {},
      removeItem: () => {},
      clear: () => {},
      get length() {
        return 0;
      },
      key: () => null,
    });
    wardrobeStore.initialize();
    expect(wardrobeStore.plagg).toEqual([]);
    expect(wardrobeStore.lastError).toMatch(/Kunne ikke lese/i);
  });
});

describe('save error surfacing', () => {
  it('sets lastError on quota exceeded', () => {
    installMemoryStorage({ quota: 0 });
    wardrobeStore._resetForTest();
    wardrobeStore.initialize(); // no-op on empty storage
    wardrobeStore.addPlagg({ navn: 'A', kategori: 'overdel', hsl: { h: 0, s: 0, l: 50 } });
    flushSync();
    vi.advanceTimersByTime(300);
    expect(wardrobeStore.lastError).toMatch(/Garderoben er full/i);
    // In-memory state is NOT rolled back — user's edit persists for the session.
    expect(wardrobeStore.plagg.length).toBe(1);
  });

  it('clears lastError on a later successful save', () => {
    installMemoryStorage({ quota: 0 });
    wardrobeStore._resetForTest();
    wardrobeStore.initialize();
    wardrobeStore.addPlagg({ navn: 'A', kategori: 'overdel', hsl: { h: 0, s: 0, l: 50 } });
    flushSync();
    vi.advanceTimersByTime(300);
    expect(wardrobeStore.lastError).not.toBeNull();
    // Restore ample quota (fresh storage map — simulating free-up)
    installMemoryStorage({ quota: Infinity });
    wardrobeStore.addPlagg({ navn: 'B', kategori: 'underdel', hsl: { h: 0, s: 0, l: 50 } });
    flushSync();
    vi.advanceTimersByTime(300);
    expect(wardrobeStore.lastError).toBeNull();
  });
});

describe('suggestedOutfits — $derived wrapping generateOutfits', () => {
  it('returns [] for empty wardrobe (matches generator contract)', () => {
    expect(suggestedOutfits.current).toEqual([]);
  });

  it('returns [] when wardrobe has no shoes (generator empty-category guard)', () => {
    wardrobeStore.addPlagg({ navn: 'Top', kategori: 'overdel', hsl: { h: 0, s: 0, l: 50 } });
    wardrobeStore.addPlagg({ navn: 'Bot', kategori: 'underdel', hsl: { h: 0, s: 0, l: 50 } });
    flushSync();
    expect(suggestedOutfits.current).toEqual([]);
  });

  it('re-derives when a plagg is added', () => {
    expect(suggestedOutfits.current.length).toBe(0);
    wardrobeStore.addPlagg({ navn: 'Top', kategori: 'overdel', hsl: { h: 0, s: 0, l: 96 } });
    wardrobeStore.addPlagg({ navn: 'Bot', kategori: 'underdel', hsl: { h: 0, s: 0, l: 8 } });
    wardrobeStore.addPlagg({ navn: 'Sko', kategori: 'sko', hsl: { h: 0, s: 0, l: 95 } });
    flushSync();
    expect(suggestedOutfits.current.length).toBeGreaterThan(0);
    // Must match what generateOutfits would produce on the same wardrobe
    const direct = generateOutfits(wardrobeStore.plagg as Plagg[]);
    expect(suggestedOutfits.current).toEqual(direct);
  });

  it('re-derives when a plagg is updated', () => {
    wardrobeStore.addPlagg({ navn: 'Top', kategori: 'overdel', hsl: { h: 0, s: 0, l: 50 } });
    wardrobeStore.addPlagg({ navn: 'Bot', kategori: 'underdel', hsl: { h: 0, s: 0, l: 50 } });
    wardrobeStore.addPlagg({ navn: 'Sko', kategori: 'sko', hsl: { h: 0, s: 0, l: 50 } });
    flushSync();
    const botId = wardrobeStore.plagg.find((p) => p.kategori === 'underdel')!.id;
    wardrobeStore.updatePlagg(botId, { hsl: { h: 180, s: 80, l: 50 } });
    flushSync();
    // The bot plagg inside the top outfit must carry the new hsl
    const topOutfit = suggestedOutfits.current[0];
    expect(topOutfit).toBeDefined();
    const botInOutfit = topOutfit!.plagg.find((p) => p.kategori === 'underdel');
    expect(botInOutfit?.hsl).toEqual({ h: 180, s: 80, l: 50 });
  });

  it('re-derives when a plagg is deleted', () => {
    wardrobeStore.addPlagg({ navn: 'Top', kategori: 'overdel', hsl: { h: 0, s: 0, l: 50 } });
    wardrobeStore.addPlagg({ navn: 'Bot', kategori: 'underdel', hsl: { h: 0, s: 0, l: 50 } });
    wardrobeStore.addPlagg({ navn: 'Sko1', kategori: 'sko', hsl: { h: 0, s: 0, l: 50 } });
    wardrobeStore.addPlagg({ navn: 'Sko2', kategori: 'sko', hsl: { h: 100, s: 50, l: 50 } });
    flushSync();
    const sko1Id = wardrobeStore.plagg.find((p) => p.navn === 'Sko1')!.id;
    wardrobeStore.deletePlagg(sko1Id);
    flushSync();
    // Only Sko2 remains — every outfit's shoe must be Sko2 now
    expect(suggestedOutfits.current.length).toBeGreaterThan(0);
    for (const outfit of suggestedOutfits.current) {
      const shoe = outfit.plagg.find((p) => p.kategori === 'sko');
      expect(shoe?.navn).toBe('Sko2');
    }
  });

  it('returns no more than 12 outfits (inherits MAX_OUTFITS from generator)', () => {
    // Create 5 tops × 5 bots × 2 shoes = 25 candidate pairs, capped at 12
    for (let i = 0; i < 5; i++) {
      wardrobeStore.addPlagg({ navn: `T${i}`, kategori: 'overdel', hsl: { h: i * 60, s: 50, l: 50 } });
      wardrobeStore.addPlagg({ navn: `B${i}`, kategori: 'underdel', hsl: { h: i * 60 + 30, s: 50, l: 50 } });
    }
    wardrobeStore.addPlagg({ navn: 'S1', kategori: 'sko', hsl: { h: 0, s: 0, l: 20 } });
    wardrobeStore.addPlagg({ navn: 'S2', kategori: 'sko', hsl: { h: 0, s: 0, l: 95 } });
    flushSync();
    expect(suggestedOutfits.current.length).toBeLessThanOrEqual(12);
  });
});
