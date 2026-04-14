<script lang="ts">
  /**
   * Three-row harmony breakdown: ● ● Rule · Score, one per plagg-pair.
   *
   * Trusts the `outfit.pairHits` contract order [top-bot, top-sho, bot-sho]
   * — do NOT re-derive pair order from kategori. Integer pair scores via
   * formatPairScore so tabular-nums renders stable digit widths.
   */
  import type { HarmonyHit } from '$lib/domain/color/types';
  import type { Outfit, Plagg } from '$lib/domain/outfit';
  import { formatPairScore, hslToCss, ruleLabel } from './format';

  interface Props {
    outfit: Outfit;
  }
  let { outfit }: Props = $props();

  // Outfit contract guarantees exactly 3 plagg and 3 pairHits
  // (Plan 01-04 generator + Phase 1 success criterion 3). The cast makes that
  // contract readable to svelte-check's noUncheckedIndexedAccess strictness
  // without adding runtime asserts on a hot render path.
  interface Row {
    hit: HarmonyHit;
    a: Plagg;
    b: Plagg;
  }
  const rows = $derived<readonly [Row, Row, Row]>([
    { hit: outfit.pairHits[0] as HarmonyHit, a: outfit.plagg[0] as Plagg, b: outfit.plagg[1] as Plagg },
    { hit: outfit.pairHits[1] as HarmonyHit, a: outfit.plagg[0] as Plagg, b: outfit.plagg[2] as Plagg },
    { hit: outfit.pairHits[2] as HarmonyHit, a: outfit.plagg[1] as Plagg, b: outfit.plagg[2] as Plagg },
  ]);
</script>

<ul class="breakdown">
  {#each rows as row, i (i)}
    <li class="row">
      <span class="pair-dot" style:background={hslToCss(row.a.hsl)} aria-hidden="true"></span>
      <span class="pair-dot" style:background={hslToCss(row.b.hsl)} aria-hidden="true"></span>
      <span class="rule">{ruleLabel(row.hit.rule)}</span>
      <span class="sep" aria-hidden="true">·</span>
      <span class="score">{formatPairScore(row.hit.score)}</span>
    </li>
  {/each}
</ul>

<style>
  .breakdown {
    list-style: none;
    padding: 0;
    margin: 0;
    display: flex;
    flex-direction: column;
    gap: 4px;
  }
  .row {
    display: flex;
    align-items: center;
    gap: 6px;
    font-family: var(--font-body);
    font-size: 13px;
    color: var(--color-text-dim);
  }
  .pair-dot {
    width: 10px;
    height: 10px;
    border-radius: 50%;
    border: 1px solid var(--color-hairline);
    display: inline-block;
    flex-shrink: 0;
  }
  .rule {
    color: var(--color-text);
  }
  .sep {
    color: var(--color-text-quiet);
  }
  .score {
    font-variant-numeric: tabular-nums;
    color: var(--color-text);
  }
</style>
