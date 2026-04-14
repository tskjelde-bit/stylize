<script lang="ts">
  import DeviceFrame from '$lib/ui/DeviceFrame.svelte';
  import Header from '$lib/ui/Header.svelte';
  import WardrobeView from '$lib/ui/wardrobe/WardrobeView.svelte';
  import { nb } from '$lib/i18n';

  type Tab = 'garderobe' | 'antrekk';
  let activeTab = $state<Tab>('garderobe');
</script>

<DeviceFrame>
  <Header bind:active={activeTab} />
  {#if activeTab === 'garderobe'}
    <WardrobeView />
  {:else}
    <div class="antrekk-placeholder">
      <p>{nb.antrekk.placeholder}</p>
    </div>
  {/if}
</DeviceFrame>

<style>
  .antrekk-placeholder {
    display: grid;
    place-items: center;
    min-height: 60%;
    padding: 16px;
  }
  .antrekk-placeholder p {
    font-family: var(--font-display);
    font-size: 18px;
    color: var(--color-text-quiet);
    font-style: italic;
    font-variation-settings: 'opsz' 24;
    margin: 0;
  }
</style>
