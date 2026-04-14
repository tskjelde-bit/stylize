<script lang="ts">
  import type { Plagg } from '$lib/domain/outfit';
  import PlaggCard from './PlaggCard.svelte';

  interface Props {
    plagg: Plagg[];
    onEdit: (id: string) => void;
  }
  let { plagg, onEdit }: Props = $props();
</script>

<div class="grid" role="list">
  {#each plagg as p (p.id)}
    <div role="listitem">
      <PlaggCard plagg={p} {onEdit} />
    </div>
  {/each}
</div>

<style>
  .grid {
    display: grid;
    /* 2 cols at 393px inner width — RESEARCH Open Q5 recommendation.
       Single-width editorial discipline: no responsive breakpoint inside the frame. */
    grid-template-columns: repeat(2, 1fr);
    gap: 12px;
    width: 100%;
  }
</style>
