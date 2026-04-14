<script lang="ts">
  /**
   * Top-level Antrekk tab content.
   *
   * Composition:
   *   - ColorWheel at the top (bound to the selected outfit)
   *   - Vertical list of OutfitCards (tap to select → wheel animates)
   *   - Per-kategori MissingCategoryHint branch when wardrobe lacks a required
   *     category (overdel/underdel/sko) but has at least one plagg
   *   - Generic Norwegian onboarding copy when the wardrobe is completely empty
   *
   * Reads global stores directly (no props). Selection state (`selectedIdx`)
   * is local — AntrekkView is the only consumer, so lifting it would be
   * ceremony without benefit.
   *
   * Pitfalls guarded:
   *   - Pitfall 5: {#each} keyed by composite plagg-id (not index) — the list
   *     is re-sorted any time scores change.
   *   - Pitfall 9: per-kategori branch is distinct from the
   *     fully-empty branch; order matters in the template.
   *   - Phase 3 single-scroll-context contract: `.view` is the ONLY scroller
   *     inside `.app-viewport`; children use flex/gap, not fixed vh units.
   */
  import { suggestedOutfits, wardrobeStore } from '$lib/state';
  import { missingCategories } from './format';
  import ColorWheel from './ColorWheel.svelte';
  import OutfitCard from './OutfitCard.svelte';
  import MissingCategoryHint from './MissingCategoryHint.svelte';
  import { nb } from '$lib/i18n';

  let selectedIdx = $state<number>(0);

  const outfits = $derived(suggestedOutfits.current);
  const missing = $derived(missingCategories(wardrobeStore.plagg));
  const selectedOutfit = $derived(outfits[selectedIdx] ?? null);
  const isCompletelyEmpty = $derived(wardrobeStore.plagg.length === 0);

  // If the outfit list shrinks past the current index (plagg deleted), clamp
  // back to 0 so the wheel stays in sync (Pitfall 5 companion).
  $effect(() => {
    if (outfits.length > 0 && selectedIdx >= outfits.length) {
      selectedIdx = 0;
    }
  });
</script>

<section class="view">
  {#if outfits.length > 0 && selectedOutfit}
    <div class="wheel-frame">
      <ColorWheel outfit={selectedOutfit} />
    </div>
    <ul class="list" role="list">
      {#each outfits as outfit, i (outfit.plagg[0]!.id + outfit.plagg[1]!.id + outfit.plagg[2]!.id)}
        <li>
          <OutfitCard
            {outfit}
            active={i === selectedIdx}
            onclick={() => (selectedIdx = i)}
          />
        </li>
      {/each}
    </ul>
  {:else if isCompletelyEmpty}
    <div class="empty">
      <h2 class="empty-title">{nb.garderobe.emptyTitle}</h2>
      <p class="empty-hint">{nb.garderobe.emptyHint}</p>
    </div>
  {:else}
    <div class="missing">
      {#each missing as kategori (kategori)}
        <MissingCategoryHint {kategori} />
      {/each}
    </div>
  {/if}
</section>

<style>
  .view {
    display: flex;
    flex-direction: column;
    gap: 16px;
    padding: 16px 0 40px;
    flex: 1;
    /* Single scroll context inside .app-viewport (Phase 3 invariant). */
    overflow-y: auto;
  }
  .wheel-frame {
    display: flex;
    justify-content: center;
    padding: 16px 16px 8px;
  }
  .list {
    list-style: none;
    padding: 0;
    margin: 0;
    display: flex;
    flex-direction: column;
  }
  .empty,
  .missing {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 12px;
    padding: 48px 24px;
    flex: 1;
    justify-content: center;
    text-align: center;
  }
  .empty-title {
    font-family: var(--font-display);
    font-size: 24px;
    font-weight: 600;
    font-variation-settings: 'opsz' 48;
    margin: 0;
    color: var(--color-text);
  }
  .empty-hint {
    font-family: var(--font-body);
    font-size: 15px;
    color: var(--color-text-dim);
    margin: 0;
    max-width: 32ch;
  }
</style>
