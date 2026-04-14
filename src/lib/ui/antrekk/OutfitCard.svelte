<script lang="ts">
  /**
   * Composed outfit card — the full ANTR-04 unit.
   *
   * Spine order (locked): Fraunces score → 60-30-10 ProportionBar → PlaggDotRow
   * → HarmonyBreakdown. Whole card is the tap target (UI-07) via <button>; no
   * nested interactive elements.
   *
   * Stateless: `active` + `onclick` are props. Selection state lives in
   * AntrekkView (Plan 04-03).
   */
  import type { Outfit, Plagg } from '$lib/domain/outfit';
  import { formatScore } from './format';
  import ProportionBar from './ProportionBar.svelte';
  import PlaggDotRow from './PlaggDotRow.svelte';
  import HarmonyBreakdown from './HarmonyBreakdown.svelte';

  interface Props {
    outfit: Outfit;
    active: boolean;
    onclick: () => void;
  }
  let { outfit, active, onclick }: Props = $props();

  // Outfit.plagg is guaranteed 3 entries (generator contract, Phase 1 SC-3).
  // Cast satisfies noUncheckedIndexedAccess without runtime overhead.
  const top = $derived(outfit.plagg[0] as Plagg);
  const bot = $derived(outfit.plagg[1] as Plagg);
  const sho = $derived(outfit.plagg[2] as Plagg);
</script>

<button
  type="button"
  class="card"
  class:active
  {onclick}
  aria-pressed={active}
>
  <p class="score">{formatScore(outfit.score)}</p>
  <ProportionBar overdel={top} underdel={bot} sko={sho} />
  <PlaggDotRow plagg={[top, bot, sho]} />
  <HarmonyBreakdown {outfit} />
</button>

<style>
  .card {
    display: flex;
    flex-direction: column;
    gap: 14px;
    padding: 20px 16px;
    background: transparent;
    border: none;
    text-align: left;
    width: 100%;
    font: inherit;
    color: var(--color-text);
    cursor: pointer;
    border-top: 1px solid var(--color-hairline);
    /* UI-07 — whole card is the interactive target */
    min-height: 44px;
  }
  .card.active {
    outline: 1px solid var(--color-bone);
    outline-offset: -1px;
  }
  .score {
    font-family: var(--font-display);
    font-size: 72px;
    font-weight: 700;
    font-variation-settings: 'opsz' 144;
    line-height: 1;
    margin: 0;
    letter-spacing: -0.02em;
    color: var(--color-text);
    /* Stable digit widths across tied scores */
    font-variant-numeric: tabular-nums;
  }
  @media (hover: hover) {
    .card:not(.active):hover {
      background: rgba(255, 255, 255, 0.02);
    }
  }
</style>
