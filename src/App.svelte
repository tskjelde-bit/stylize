<script lang="ts">
  import DeviceFrame from '$lib/ui/DeviceFrame.svelte';
  import Header from '$lib/ui/Header.svelte';
  import WardrobeView from '$lib/ui/wardrobe/WardrobeView.svelte';
  import AntrekkView from '$lib/ui/antrekk/AntrekkView.svelte';

  type Tab = 'garderobe' | 'antrekk';
  let activeTab = $state<Tab>('garderobe');
</script>

<DeviceFrame>
  <Header bind:active={activeTab} />
  {#if activeTab === 'garderobe'}
    <WardrobeView />
  {:else}
    <AntrekkView />
  {/if}
</DeviceFrame>
