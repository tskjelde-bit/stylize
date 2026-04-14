import { generateOutfits, type Outfit } from '$lib/domain/outfit';
import { wardrobeStore } from './wardrobeStore.svelte';

/**
 * Reactive outfit feed. Re-derives automatically when wardrobeStore.plagg changes.
 *
 * $derived memoizes by dependency identity. Since every wardrobeStore mutation
 * produces a NEW plagg array reference (immutable updates), $derived invalidates
 * exactly when needed — no manual cache, no stale closures.
 *
 * NOT persisted. Session-only. PERS-05 guard: this module never touches $lib/data.
 *
 * Export shape: we wrap the $derived in a getter-object because $derived cannot
 * be bare-exported (same re-assignment rule as $state). Consumers read
 * `suggestedOutfits.current` to get the live Outfit[].
 */
function createSuggestedOutfits() {
  const derived = $derived(generateOutfits(wardrobeStore.plagg));
  return {
    get current(): Outfit[] {
      return derived;
    },
  };
}

export const suggestedOutfits = createSuggestedOutfits();
