<script lang="ts">
  /**
   * 1px rule line in hairline color — used between sections per CONTEXT.md.
   * Optional `margin` prop for spacing hints.
   */
  let { margin = '' }: { margin?: string } = $props();
</script>

<div class="hairline" style:margin={margin || undefined}></div>

<style>
  .hairline {
    height: 1px;
    width: 100%;
    background: var(--color-hairline);
  }
</style>
