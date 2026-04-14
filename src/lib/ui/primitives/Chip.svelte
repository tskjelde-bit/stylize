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
