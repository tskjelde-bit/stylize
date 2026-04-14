<script lang="ts">
  /**
   * 60-30-10 proportional bar (ANTR-05).
   *
   * Renders three sharp-edged segments coloured by each plagg's raw HSL.
   * Order is LOCKED: underdel (60) → overdel (30) → sko (10). No gaps,
   * no border-radius. Decorative only — `aria-hidden` so screen readers
   * rely on the PlaggDotRow + HarmonyBreakdown for semantics.
   */
  import type { Plagg } from '$lib/domain/outfit';
  import { hslToCss } from './format';

  interface Props {
    overdel: Plagg;
    underdel: Plagg;
    sko: Plagg;
  }
  let { overdel, underdel, sko }: Props = $props();
</script>

<div class="bar" aria-hidden="true">
  <span class="segment" style:flex="60" style:background={hslToCss(underdel.hsl)}></span>
  <span class="segment" style:flex="30" style:background={hslToCss(overdel.hsl)}></span>
  <span class="segment" style:flex="10" style:background={hslToCss(sko.hsl)}></span>
</div>

<style>
  .bar {
    display: flex;
    width: 100%;
    height: 10px;
  }
  .segment {
    display: block;
    height: 100%;
  }
</style>
