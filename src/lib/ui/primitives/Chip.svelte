<script lang="ts">
  import type { Snippet } from 'svelte';

  let {
    active = false,
    onclick,
    as = 'button',
    children,
  }: {
    active?: boolean;
    onclick?: (e: MouseEvent) => void;
    as?: 'button' | 'span';
    children: Snippet;
  } = $props();
</script>

{#if as === 'button'}
  <button
    type="button"
    class="chip"
    class:active
    {onclick}
  >
    {@render children()}
  </button>
{:else}
  <span class="chip" class:active>
    {@render children()}
  </span>
{/if}

<style>
  .chip {
    /* UI-07 — editorial proportions stay exactly as approved in Phase 3;
       the tap target grows via an invisible ::before pseudo below. */
    position: relative;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    font-family: var(--font-body);
    font-size: 11px;
    font-weight: 500;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    padding: 6px 12px;
    border-radius: 9999px;
    border: 1px solid var(--color-hairline);
    background: transparent;
    color: var(--color-text-dim);
    cursor: pointer;
    transition: border-color 120ms ease;
  }
  /* Invisible hit-area expansion: inflates the clickable zone ~18px vertically
     (chip is ~27px tall; -9px on each side yields ≥44px). Preserves editorial
     proportions (Research Open Q3). */
  button.chip::before {
    content: '';
    position: absolute;
    inset: -9px;
    z-index: 0;
  }
  .chip > :global(*) {
    position: relative;
    z-index: 1;
  }
  span.chip {
    cursor: default;
  }
  .active {
    background: var(--color-bone);
    color: var(--color-ink);
    border-color: var(--color-bone);
  }
  @media (hover: hover) {
    button.chip:hover:not(.active) {
      border-color: var(--color-text-dim);
    }
  }
</style>
