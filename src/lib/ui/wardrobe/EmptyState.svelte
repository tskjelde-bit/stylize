<script lang="ts">
  import { nb } from '$lib/i18n';
  import Button from '$lib/ui/primitives/Button.svelte';

  interface Props {
    onAdd: () => void;
  }
  let { onAdd }: Props = $props();
</script>

<section class="empty">
  <h2 class="title">{nb.garderobe.emptyTitle}</h2>
  <p class="hint">{nb.garderobe.emptyHint}</p>
  <Button variant="primary" onclick={onAdd}>{nb.garderobe.addPlagg}</Button>
</section>

<style>
  .empty {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 16px;
    flex: 1;
    padding: 32px 16px;
    text-align: center;
  }
  .title {
    font-family: var(--font-display);
    font-size: 24px;
    font-weight: 600;
    font-variation-settings: 'opsz' 96;
    color: var(--color-text);
    margin: 0;
    letter-spacing: -0.01em;
  }
  .hint {
    font-family: var(--font-body);
    font-size: 15px;
    font-weight: 400;
    color: var(--color-text-dim);
    margin: 0;
    max-width: 28ch;
    line-height: 1.4;
  }
</style>
