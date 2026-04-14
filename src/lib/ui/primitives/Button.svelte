<script lang="ts">
  import type { Snippet } from 'svelte';

  type Variant = 'primary' | 'ghost' | 'danger';

  let {
    variant = 'primary',
    type = 'button',
    onclick,
    disabled = false,
    children,
  }: {
    variant?: Variant;
    type?: 'button' | 'submit';
    onclick?: (e: MouseEvent) => void;
    disabled?: boolean;
    children: Snippet;
  } = $props();
</script>

<button
  {type}
  {onclick}
  {disabled}
  class="btn btn-{variant}"
>
  {@render children()}
</button>

<style>
  .btn {
    font-family: var(--font-body);
    font-size: 14px;
    font-weight: 500;
    padding: 10px 18px;
    border-radius: 4px;
    border: none;
    cursor: pointer;
    letter-spacing: 0.02em;
    transition:
      opacity 120ms ease,
      border-color 120ms ease;
  }
  .btn-primary {
    background: var(--color-bone);
    color: var(--color-ink);
  }
  .btn-ghost {
    background: transparent;
    color: var(--color-text-dim);
    border: 1px solid var(--color-hairline);
  }
  .btn-danger {
    background: transparent;
    color: var(--color-text-quiet);
    border: none;
    text-decoration: underline;
    text-underline-offset: 4px;
    padding: 10px 0;
  }
  .btn:disabled {
    opacity: 0.4;
    cursor: not-allowed;
  }
  @media (hover: hover) {
    .btn-primary:hover:not(:disabled) {
      opacity: 0.9;
    }
    .btn-ghost:hover:not(:disabled) {
      border-color: var(--color-text-dim);
    }
    .btn-danger:hover:not(:disabled) {
      color: var(--color-text-dim);
    }
  }
</style>
