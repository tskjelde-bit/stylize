<script lang="ts">
  import { wardrobeStore } from '$lib/state';
  import type { Kategori } from '$lib/domain/outfit';
  import { nb } from '$lib/i18n';
  import CategoryFilter from './CategoryFilter.svelte';
  import WardrobeGrid from './WardrobeGrid.svelte';
  import EmptyState from './EmptyState.svelte';
  import Button from '$lib/ui/primitives/Button.svelte';
  import PlaggForm from './PlaggForm.svelte';

  // formMode drives the mutation surface. Plan 03-03 renders PlaggForm as an
  // absolutely-positioned overlay anchored to .wardrobe-view (NOT native <dialog>,
  // which uses position: fixed and escapes the transformed device frame — Pattern 7).
  type FormMode = 'closed' | 'add' | { edit: string };
  let selectedKategori = $state<Kategori | 'alle'>('alle');
  let formMode = $state<FormMode>('closed');

  // Reactive read path: store.plagg changes OR selectedKategori changes -> re-derive.
  const visiblePlagg = $derived(
    selectedKategori === 'alle'
      ? wardrobeStore.plagg
      : wardrobeStore.plagg.filter((p) => p.kategori === selectedKategori)
  );

  // isEmpty is gated on unfiltered length — a category filter with no matches is NOT
  // the onboarding empty state (different UX per GARD-07 semantics).
  const isEmpty = $derived(wardrobeStore.plagg.length === 0);

  function openAdd(): void {
    formMode = 'add';
  }
  function openEdit(id: string): void {
    formMode = { edit: id };
  }
  function closeForm(): void {
    formMode = 'closed';
  }
</script>

<div class="wardrobe-view">
  {#if isEmpty}
    <EmptyState onAdd={openAdd} />
  {:else}
    <div class="view">
      <div class="toolbar">
        <CategoryFilter bind:selected={selectedKategori} />
        <Button variant="primary" onclick={openAdd}>
          {nb.garderobe.addPlagg}
        </Button>
      </div>
      <WardrobeGrid plagg={visiblePlagg} onEdit={openEdit} />
    </div>
  {/if}

  {#if formMode !== 'closed'}
    <PlaggForm
      mode={formMode === 'add' ? 'add' : 'edit'}
      plaggId={typeof formMode === 'object' ? formMode.edit : undefined}
      onClose={closeForm}
    />
  {/if}
</div>

<style>
  .wardrobe-view {
    /* position: relative so PlaggForm's position: absolute backdrop anchors here
       (not to the <html> viewport). Keeps the modal inside .app-viewport on desktop
       AND inside the fullscreen .screen on mobile.
       flex: 1 so we claim remaining vertical space in .app-viewport — without this
       the wrapper is only as tall as its content and the modal backdrop clips. */
    position: relative;
    width: 100%;
    flex: 1;
    min-height: 0;
    display: flex;
    flex-direction: column;
  }
  .view {
    flex: 1;
  }
  .view {
    display: flex;
    flex-direction: column;
    gap: 16px;
    padding: 16px;
  }
  .toolbar {
    display: flex;
    /* Stacked: Norwegian chip labels + bone CTA overflow 361px inner width side-by-side.
       Editorial layout accepts vertical rhythm over horizontal cram. */
    flex-direction: column;
    gap: 12px;
    padding-bottom: 16px;
    border-bottom: 1px solid var(--color-hairline);
  }
</style>
