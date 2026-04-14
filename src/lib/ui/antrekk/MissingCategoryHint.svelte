<script lang="ts">
  /**
   * Per-kategori Norwegian hint for the empty-wardrobe branch (ANTR-07).
   *
   * Consumed by AntrekkView in Plan 04-03 — one instance per entry returned
   * by `missingCategories(wardrobe)`. Strings locked to `nb.antrekk.emptyForCategory`.
   */
  import { nb } from '$lib/i18n';

  interface Props {
    kategori: 'overdel' | 'underdel' | 'sko';
  }
  let { kategori }: Props = $props();
</script>

<p class="hint">{nb.antrekk.emptyForCategory[kategori]}</p>

<style>
  .hint {
    font-family: var(--font-body);
    font-size: 15px;
    color: var(--color-text-dim);
    margin: 0;
    max-width: 32ch;
  }
</style>
