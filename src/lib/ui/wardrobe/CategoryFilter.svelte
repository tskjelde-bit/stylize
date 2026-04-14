<script lang="ts">
  import type { Kategori } from '$lib/domain/outfit';
  import { nb } from '$lib/i18n';
  import Chip from '$lib/ui/primitives/Chip.svelte';

  type Selected = Kategori | 'alle';
  let { selected = $bindable<Selected>('alle') }: { selected?: Selected } = $props();

  const kategoriKeys: Kategori[] = ['overdel', 'underdel', 'sko', 'ytterplagg', 'tilbehor'];

  function select(value: Selected): void {
    // Single-select with toggle-to-alle: clicking the active chip returns to 'alle' (RESEARCH Pattern 6)
    selected = selected === value ? 'alle' : value;
  }
</script>

<nav class="filter" aria-label="Kategori-filter">
  <Chip active={selected === 'alle'} onclick={() => select('alle')}>
    {nb.filter.alle}
  </Chip>
  {#each kategoriKeys as k (k)}
    <Chip active={selected === k} onclick={() => select(k)}>
      {nb.kategorier[k]}
    </Chip>
  {/each}
</nav>

<style>
  .filter {
    display: flex;
    /* flex-wrap (not overflow-x) because Norwegian strings (YTTERPLAGG + TILBEHØR + 6 chips)
       do not fit a single row at 361px inner-content width. Wrapping is editorial;
       horizontal-scroll shelves are SaaS — Pitfall 14 + Pattern 6 discipline. */
    flex-wrap: wrap;
    gap: 8px;
    width: 100%;
  }
</style>
