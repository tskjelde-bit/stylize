import type { Plagg } from '$lib/domain/outfit';
import { loadWardrobe, saveWardrobe, SCHEMA_VERSION } from '$lib/data';

const DEBOUNCE_MS = 300;

export interface WardrobeStore {
  readonly plagg: Plagg[];
  readonly lastError: string | null;
  initialize(): void;
  addPlagg(input: Omit<Plagg, 'id' | 'createdAt'>): void;
  updatePlagg(id: string, patch: Partial<Omit<Plagg, 'id' | 'createdAt'>>): void;
  deletePlagg(id: string): void;
  /** Test-only: forces the debounce timer to fire immediately. Exposed for flushSync-incompatible timer logic. */
  _flushPendingSave(): void;
  /** Test-only: resets state and hydration flag to simulate a fresh module load. */
  _resetForTest(): void;
}

function createWardrobeStore(): WardrobeStore {
  const state = $state<{ plagg: Plagg[]; lastError: string | null }>({
    plagg: [],
    lastError: null,
  });

  let saveTimer: ReturnType<typeof setTimeout> | null = null;
  let hydrated = false;

  function runSave(current: Plagg[]): void {
    const result = saveWardrobe({ schemaVersion: SCHEMA_VERSION, plagg: current });
    if (!result.ok) {
      state.lastError = result.reason;
    } else if (state.lastError !== null) {
      // Clear stale error on successful save
      state.lastError = null;
    }
  }

  function scheduleSave(): void {
    if (!hydrated) return;
    if (saveTimer !== null) clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      saveTimer = null;
      runSave(state.plagg);
    }, DEBOUNCE_MS);
  }

  // Module-scope $effect inside $effect.root — preserves the reactive plagg-change
  // contract for any future non-CRUD mutations. Primary CRUD path calls scheduleSave
  // directly (below) because module-scope $effect.root does not reliably fire through
  // Vitest's flushSync in node-env tests; direct calls give us deterministic coverage.
  $effect.root(() => {
    $effect(() => {
      // Track plagg via dependency read
      const _ = state.plagg;
      void _;
      scheduleSave();
    });
  });

  return {
    get plagg() {
      return state.plagg;
    },
    get lastError() {
      return state.lastError;
    },

    initialize() {
      const result = loadWardrobe();
      if (result.ok) {
        state.plagg = result.value.plagg;
        state.lastError = null;
      } else {
        state.plagg = [];
        state.lastError = result.reason;
      }
      hydrated = true;
      // TODO(UXV2-06): add window.addEventListener('storage', ...) for cross-tab sync
    },

    addPlagg(input) {
      const plagg: Plagg = {
        ...input,
        id: crypto.randomUUID(),
        createdAt: Date.now(),
      };
      state.plagg = [...state.plagg, plagg];
      scheduleSave();
    },

    updatePlagg(id, patch) {
      state.plagg = state.plagg.map((p) => (p.id === id ? { ...p, ...patch } : p));
      scheduleSave();
    },

    deletePlagg(id) {
      state.plagg = state.plagg.filter((p) => p.id !== id);
      scheduleSave();
    },

    _flushPendingSave() {
      if (saveTimer !== null) {
        clearTimeout(saveTimer);
        saveTimer = null;
        runSave(state.plagg);
      }
    },

    _resetForTest() {
      if (saveTimer !== null) {
        clearTimeout(saveTimer);
        saveTimer = null;
      }
      state.plagg = [];
      state.lastError = null;
      hydrated = false;
    },
  };
}

export const wardrobeStore: WardrobeStore = createWardrobeStore();
