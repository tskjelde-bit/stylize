<script lang="ts">
  import type { Snippet } from 'svelte';

  /**
   * Thin layout anchor for feature surfaces (WardrobeView, future AntrekkView).
   * Kept separate from DeviceFrame so alternate shells can reuse it. Sets
   * width:100% / min-height:100% only — no viewport-unit sizing here
   * (Pitfall 12 — viewport units inside the frame cause double-scroll bugs).
   */
  let { children }: { children: Snippet } = $props();
</script>

<div class="viewport">
  {@render children()}
</div>

<style>
  .viewport {
    width: 100%;
    min-height: 100%;
    padding: 0;
  }
</style>
