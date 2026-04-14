<script lang="ts">
  import { wardrobeStore } from '$lib/state';
  import type { Kategori } from '$lib/domain/outfit';
  import { nb } from '$lib/i18n';
  import CategoryFilter from './CategoryFilter.svelte';
  import WardrobeGrid from './WardrobeGrid.svelte';
  import EmptyState from './EmptyState.svelte';
  import Button from '$lib/ui/primitives/Button.svelte';

  // formMode state lives here (not App.svelte) because Plan 03-03 wires PlaggForm
  // as a sibling of WardrobeGrid inside this view. Plumbed but not yet rendered.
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
</script>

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

<!--
  formMode is plumbed here for Plan 03-03, which will render PlaggForm gated by
  `{#if formMode !== 'closed'}` and wire save/cancel/delete back to wardrobeStore.
  The empty block below reactively reads formMode so Svelte/TS/ESLint recognise it
  as "used" without rendering anything, letting Plan 03-03 replace this stub cleanly.
-->
{#if formMode !== 'closed'}{/if}

<style>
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
