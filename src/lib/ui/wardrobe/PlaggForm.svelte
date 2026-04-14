<script lang="ts">
  import type { Kategori, Plagg } from '$lib/domain/outfit';
  import type { HSL } from '$lib/domain/color/types';
  import { wardrobeStore } from '$lib/state';
  import { nb } from '$lib/i18n';
  import { untrack } from 'svelte';
  import ColorPicker from './ColorPicker.svelte';
  import Button from '$lib/ui/primitives/Button.svelte';
  import Chip from '$lib/ui/primitives/Chip.svelte';

  interface Props {
    mode: 'add' | 'edit';
    plaggId?: string | undefined;
    onClose: () => void;
  }
  let { mode, plaggId, onClose }: Props = $props();

  const kategoriKeys: Kategori[] = ['overdel', 'underdel', 'sko', 'ytterplagg', 'tilbehor'];

  // Snapshot the existing plagg at form-open time for edit mode.
  // `untrack` documents that we deliberately read the initial props here — the form
  // is keyed on mode/plaggId in the parent (remounted per open), so prop mutation
  // mid-life is impossible by contract. Without `untrack`, Svelte 5 warns
  // state_referenced_locally because a bare top-level read captures the initial value.
  const existingPlagg: Plagg | undefined = untrack(() =>
    mode === 'edit' && plaggId
      ? wardrobeStore.plagg.find((p) => p.id === plaggId)
      : undefined
  );

  let navn = $state(existingPlagg?.navn ?? '');
  let kategori = $state<Kategori>(existingPlagg?.kategori ?? 'overdel');
  let hsl = $state<HSL>(existingPlagg?.hsl ?? { h: 220, s: 60, l: 50 });
  let confirmingDelete = $state(false);

  const canSubmit = $derived(navn.trim().length > 0);

  function handleSubmit(e: Event): void {
    e.preventDefault();
    if (!canSubmit) return;
    if (mode === 'add') {
      wardrobeStore.addPlagg({ navn: navn.trim(), kategori, hsl });
    } else if (plaggId) {
      wardrobeStore.updatePlagg(plaggId, { navn: navn.trim(), kategori, hsl });
    }
    // If lastError is set after the action (quota exceeded etc.), keep form open
    // so user can retry or cancel. Happy path closes.
    if (!wardrobeStore.lastError) onClose();
  }

  function handleDelete(): void {
    if (!plaggId) return;
    wardrobeStore.deletePlagg(plaggId);
    onClose();
  }

  function onBackdropClick(e: MouseEvent): void {
    // Close only when clicking the backdrop itself (not when the click bubbled from the panel).
    if (e.target === e.currentTarget) onClose();
  }

  function onKeyDown(e: KeyboardEvent): void {
    if (e.key === 'Escape') {
      e.stopPropagation();
      if (confirmingDelete) {
        confirmingDelete = false;
      } else {
        onClose();
      }
    }
  }

  // Focus the first text input on mount for keyboard-first users.
  let navnInput: HTMLInputElement | undefined = $state();
  $effect(() => {
    if (navnInput) navnInput.focus();
  });
</script>

<div
  class="backdrop"
  onclick={onBackdropClick}
  onkeydown={onKeyDown}
  role="dialog"
  aria-modal="true"
  aria-labelledby="plagg-form-title"
  tabindex="-1"
>
  <div class="panel" role="document">
    <header class="panel-header">
      <h2 id="plagg-form-title" class="title">
        {mode === 'edit' ? nb.garderobe.editPlagg : nb.garderobe.addPlagg}
      </h2>
      <button
        type="button"
        class="close"
        onclick={onClose}
        aria-label={nb.plaggForm.cancel}>×</button
      >
    </header>

    <form class="form" onsubmit={handleSubmit}>
      <label class="field">
        <span class="field-label">{nb.plaggForm.navn.label}</span>
        <input
          type="text"
          class="text-input"
          bind:value={navn}
          bind:this={navnInput}
          placeholder={nb.plaggForm.navn.placeholder}
          required
          maxlength="60"
          autocapitalize="sentences"
          autocomplete="off"
        />
      </label>

      <fieldset class="field">
        <legend class="field-label">{nb.plaggForm.kategori.label}</legend>
        <div class="kategori-chips">
          {#each kategoriKeys as k (k)}
            <Chip active={kategori === k} onclick={() => (kategori = k)}>
              {nb.kategorier[k]}
            </Chip>
          {/each}
        </div>
      </fieldset>

      <section class="field">
        <span class="field-label">{nb.plaggForm.farge.label}</span>
        <ColorPicker bind:value={hsl} />
      </section>

      {#if wardrobeStore.lastError}
        <p class="error" role="alert">{wardrobeStore.lastError}</p>
      {/if}

      <footer class="form-footer">
        <div class="primary-actions">
          <Button variant="ghost" onclick={onClose}>
            {nb.plaggForm.cancel}
          </Button>
          <Button variant="primary" type="submit" disabled={!canSubmit}>
            {nb.plaggForm.save}
          </Button>
        </div>

        {#if mode === 'edit'}
          {#if !confirmingDelete}
            <Button variant="danger" onclick={() => (confirmingDelete = true)}>
              {nb.plaggForm.delete}
            </Button>
          {:else}
            <div class="confirm" role="alertdialog" aria-labelledby="confirm-title">
              <p id="confirm-title" class="confirm-title">
                {nb.plaggForm.deleteConfirmTitle}
              </p>
              <p class="confirm-body">{nb.plaggForm.deleteConfirmBody}</p>
              <div class="confirm-actions">
                <Button variant="ghost" onclick={() => (confirmingDelete = false)}>
                  {nb.plaggForm.cancel}
                </Button>
                <Button variant="primary" onclick={handleDelete}>
                  {nb.plaggForm.delete}
                </Button>
              </div>
            </div>
          {/if}
        {/if}
      </footer>
    </form>
  </div>
</div>

<style>
  .backdrop {
    /* Absolute, NOT fixed — stays INSIDE .app-viewport / device frame (Pitfall 12 / Pattern 7).
       Native <dialog> uses position: fixed which escapes transformed parents; this overlay
       is a plain <div role="dialog"> anchored to .wardrobe-view (position: relative). */
    position: absolute;
    inset: 0;
    background: rgba(14, 14, 16, 0.72);
    display: flex;
    align-items: flex-start;
    justify-content: center;
    padding: 24px 16px;
    z-index: 100;
    overflow-y: auto;
    outline: none;
  }
  .panel {
    width: 100%;
    max-width: 360px;
    background: var(--color-ink-raised);
    border: 1px solid var(--color-hairline);
    border-radius: 8px;
    padding: 20px;
    display: flex;
    flex-direction: column;
    gap: 16px;
  }
  .panel-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
  }
  .title {
    font-family: var(--font-display);
    font-size: 20px;
    font-weight: 600;
    font-variation-settings: 'opsz' 24;
    color: var(--color-text);
    margin: 0;
    letter-spacing: -0.01em;
  }
  .close {
    /* UI-07 — grow the tap target to 44×44 without growing the × glyph.
       inline-flex centring keeps the glyph visually the same size; the
       interactive region expands to meet the spec. */
    min-width: 44px;
    min-height: 44px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    background: transparent;
    border: none;
    color: var(--color-text-dim);
    font-size: 24px;
    line-height: 1;
    cursor: pointer;
    padding: 0;
  }
  .form {
    display: flex;
    flex-direction: column;
    gap: 16px;
  }
  .field {
    display: flex;
    flex-direction: column;
    gap: 8px;
    border: none;
    padding: 0;
    margin: 0;
  }
  .field-label {
    font-family: var(--font-body);
    font-size: 11px;
    font-weight: 500;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: var(--color-text-dim);
  }
  .text-input {
    font-family: var(--font-body);
    font-size: 15px;
    padding: 10px 12px;
    background: transparent;
    color: var(--color-text);
    border: 1px solid var(--color-hairline);
    border-radius: 4px;
    outline: none;
  }
  .text-input:focus-visible {
    border-color: var(--color-bone);
  }
  .kategori-chips {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }
  .error {
    font-family: var(--font-body);
    font-size: 13px;
    /* Editorial discipline: errors get the single bone accent, not a hue.
       The app has no red; a muted bone-tinted background is the alert signal. */
    color: var(--color-bone);
    background: rgba(242, 232, 218, 0.08);
    padding: 10px 12px;
    border-radius: 4px;
    margin: 0;
  }
  .form-footer {
    display: flex;
    flex-direction: column;
    gap: 12px;
    padding-top: 8px;
  }
  .primary-actions {
    display: flex;
    gap: 8px;
    justify-content: flex-end;
  }
  .confirm {
    border-top: 1px solid var(--color-hairline);
    padding-top: 12px;
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .confirm-title {
    font-family: var(--font-body);
    font-size: 14px;
    font-weight: 600;
    color: var(--color-text);
    margin: 0;
  }
  .confirm-body {
    font-family: var(--font-body);
    font-size: 13px;
    color: var(--color-text-dim);
    margin: 0;
  }
  .confirm-actions {
    display: flex;
    gap: 8px;
    justify-content: flex-end;
    margin-top: 4px;
  }
</style>
