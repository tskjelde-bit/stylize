<script lang="ts">
  /**
   * Three-column plagg row: coloured dot + navn + kategori caption.
   *
   * Tuple order is [top, bot, sho] — matches the Outfit.plagg contract from
   * the generator. 1px hairline on each dot guarantees near-black plagg
   * remain visible on the off-black background (Pitfall 16).
   */
  import type { Plagg } from '$lib/domain/outfit';
  import { nb } from '$lib/i18n';
  import { hslToCss } from './format';

  interface Props {
    plagg: [Plagg, Plagg, Plagg];
  }
  let { plagg }: Props = $props();
</script>

<div class="row">
  {#each plagg as p (p.id)}
    <div class="col">
      <div class="dot" style:background-color={hslToCss(p.hsl)} aria-hidden="true"></div>
      <p class="name">{p.navn}</p>
      <p class="kategori">{nb.kategorier[p.kategori]}</p>
    </div>
  {/each}
</div>

<style>
  .row {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 12px;
  }
  .col {
    display: flex;
    flex-direction: column;
    align-items: center;
    text-align: center;
  }
  .dot {
    width: 56px;
    aspect-ratio: 1;
    border-radius: 9999px;
    /* Hairline keeps near-black plagg visible on off-black background — Pitfall 16 */
    border: 1px solid var(--color-hairline);
  }
  .name {
    font-family: var(--font-body);
    font-size: 13px;
    margin: 8px 0 0;
    color: var(--color-text);
    line-height: 1.3;
  }
  .kategori {
    font-family: var(--font-body);
    font-size: 10px;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: var(--color-text-dim);
    margin: 2px 0 0;
  }
</style>
