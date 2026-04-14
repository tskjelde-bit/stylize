<script lang="ts">
  import { nb } from '$lib/i18n';

  type Tab = 'garderobe' | 'antrekk';

  let { active = $bindable<Tab>('garderobe') }: { active?: Tab } = $props();
</script>

<header class="header">
  <div class="tabs">
    <button
      type="button"
      class:active={active === 'garderobe'}
      onclick={() => (active = 'garderobe')}
    >
      {nb.app.tabs.garderobe}
    </button>
    <button
      type="button"
      class:active={active === 'antrekk'}
      onclick={() => (active = 'antrekk')}
    >
      {nb.app.tabs.antrekk}
    </button>
  </div>
  <div class="hairline"></div>
</header>

<style>
  .header {
    padding: 12px 16px 0 16px;
  }
  .tabs {
    display: flex;
    gap: 24px;
  }
  button {
    font-family: var(--font-display);
    font-size: 28px;
    font-weight: 700;
    font-variation-settings: 'opsz' 144;
    letter-spacing: -0.01em;
    background: transparent;
    border: none;
    padding: 8px 0;
    cursor: pointer;
    color: var(--color-text-quiet);
    transition: color 120ms ease;
  }
  button.active {
    color: var(--color-text);
  }
  button.active::after {
    content: '';
    display: block;
    height: 2px;
    background: var(--color-bone);
    margin-top: 6px;
  }
  .hairline {
    border-bottom: 1px solid var(--color-hairline);
    margin-top: 0;
  }
  @media (hover: hover) {
    button:hover:not(.active) {
      color: var(--color-text-dim);
    }
  }
</style>
