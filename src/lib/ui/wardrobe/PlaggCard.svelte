<script lang="ts">
  import type { Plagg } from '$lib/domain/outfit';
  import { nb } from '$lib/i18n';

  interface Props {
    plagg: Plagg;
    onEdit: (id: string) => void;
  }
  let { plagg, onEdit }: Props = $props();

  // Modern CSS hsl() syntax (space-separated, no commas) — handles full H in [0,360),
  // including seam values. Render-time only; the math already happened upstream.
  const hslCss = $derived(`hsl(${plagg.hsl.h} ${plagg.hsl.s}% ${plagg.hsl.l}%)`);
</script>

<button
  type="button"
  class="card"
  onclick={() => onEdit(plagg.id)}
  aria-label={`${nb.garderobe.editPlagg}: ${plagg.navn}`}
>
  <div class="dot" style:background-color={hslCss} aria-hidden="true"></div>
  <p class="name">{plagg.navn}</p>
  <p class="kategori">{nb.kategorier[plagg.kategori]}</p>
</button>

<style>
  .card {
    display: grid;
    grid-template-rows: 1fr auto auto;
    gap: 10px;
    padding: 14px;
    background: transparent;
    border: none;
    text-align: left;
    cursor: pointer;
    width: 100%;
    font: inherit;
    color: var(--color-text);
  }
  .dot {
    aspect-ratio: 1;
    width: 100%;
    border-radius: 9999px;
    /* 1px hairline so near-black plagg do not vanish into off-black background — Pitfall 16 */
    border: 1px solid var(--color-hairline);
  }
  .name {
    font-family: var(--font-body);
    font-size: 14px;
    font-weight: 500;
    margin: 0;
    line-height: 1.3;
    /* Truncate long Norwegian names to 2 lines to keep grid rhythm — Pitfall 14 */
    display: -webkit-box;
    -webkit-line-clamp: 2;
    line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }
  .kategori {
    font-family: var(--font-body);
    font-size: 11px;
    font-weight: 500;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: var(--color-text-dim);
    margin: 0;
  }
  @media (hover: hover) {
    .card:hover .dot {
      border-color: var(--color-text-quiet);
    }
  }
</style>
