<script lang="ts">
  import { useMode, modeHsl, modeRgb, converter, parse, formatHex } from 'culori/fn';
  import type { HSL } from '$lib/domain/color/types';
  import { nb } from '$lib/i18n';

  // Register culori modes — required before converter() / parse() calls (Phase 1 pattern).
  useMode(modeHsl);
  useMode(modeRgb);

  const toHsl = converter('hsl');

  interface Props {
    value?: HSL;
  }
  let { value = $bindable<HSL>({ h: 220, s: 60, l: 50 }) }: Props = $props();

  let planeEl: HTMLDivElement;
  let hexDraft = $state(hslToHex(value));

  // Sync hexDraft FROM value when parent resets (edit-mode init, external change).
  // Compare before writing to avoid triggering a redundant reactive cycle.
  $effect(() => {
    const currentHex = hslToHex(value);
    if (currentHex.toLowerCase() !== hexDraft.toLowerCase()) {
      hexDraft = currentHex;
    }
  });

  function hslToHex(hsl: HSL): string {
    try {
      const hex = formatHex({ mode: 'hsl', h: hsl.h, s: hsl.s / 100, l: hsl.l / 100 });
      return hex ?? '#000000';
    } catch {
      return '#000000';
    }
  }

  function hexToHsl(hex: string): HSL | null {
    try {
      const parsed = parse(hex);
      if (!parsed) return null;
      const h = toHsl(parsed);
      if (!h) return null;
      return {
        h: Math.round((h.h ?? 0) * 10) / 10,
        s: Math.round((h.s ?? 0) * 1000) / 10,
        l: Math.round((h.l ?? 0) * 1000) / 10,
      };
    } catch {
      return null;
    }
  }

  // --- Pointer handling on the 2D plane ---
  function handlePlanePointer(e: PointerEvent): void {
    const rect = planeEl.getBoundingClientRect();
    const x = Math.max(0, Math.min(rect.width, e.clientX - rect.left));
    const y = Math.max(0, Math.min(rect.height, e.clientY - rect.top));
    value = {
      h: (x / rect.width) * 360,
      s: value.s, // saturation unchanged by plane
      l: 100 - (y / rect.height) * 100,
    };
  }

  function onPlaneDown(e: PointerEvent): void {
    e.preventDefault();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    handlePlanePointer(e);
  }

  function onPlaneMove(e: PointerEvent): void {
    const el = e.currentTarget as HTMLElement;
    if (el.hasPointerCapture?.(e.pointerId)) {
      handlePlanePointer(e);
    }
  }

  function onPlaneUp(e: PointerEvent): void {
    const el = e.currentTarget as HTMLElement;
    if (el.hasPointerCapture?.(e.pointerId)) {
      el.releasePointerCapture(e.pointerId);
    }
  }

  // --- Keyboard a11y on plane (RESEARCH Open Q4) ---
  function onPlaneKey(e: KeyboardEvent): void {
    const step = e.shiftKey ? 10 : 1;
    let changed = true;
    const next: HSL = { h: value.h, s: value.s, l: value.l };
    switch (e.key) {
      case 'ArrowLeft':
        next.h = Math.max(0, next.h - step);
        break;
      case 'ArrowRight':
        next.h = Math.min(360, next.h + step);
        break;
      case 'ArrowUp':
        next.l = Math.min(100, next.l + step);
        break;
      case 'ArrowDown':
        next.l = Math.max(0, next.l - step);
        break;
      case 'Home':
        next.h = 0;
        break;
      case 'End':
        next.h = 360;
        break;
      default:
        changed = false;
    }
    if (changed) {
      e.preventDefault();
      value = next;
    }
  }

  // --- Hex input handler ---
  function onHexInput(e: Event): void {
    const input = e.currentTarget as HTMLInputElement;
    hexDraft = input.value;
    const hsl = hexToHsl(hexDraft);
    if (hsl) value = hsl;
    // If invalid, leave value unchanged — live swatch stays on last valid HSL.
  }

  // CSS-syntax HSL string for gradients / swatch
  const liveHslCss = $derived(`hsl(${value.h} ${value.s}% ${value.l}%)`);
  const satTrackStart = $derived(`hsl(${value.h} 0% ${value.l}%)`);
  const satTrackEnd = $derived(`hsl(${value.h} 100% ${value.l}%)`);
</script>

<div class="picker">
  <div
    class="plane"
    bind:this={planeEl}
    onpointerdown={onPlaneDown}
    onpointermove={onPlaneMove}
    onpointerup={onPlaneUp}
    onpointercancel={onPlaneUp}
    onkeydown={onPlaneKey}
    role="slider"
    aria-label={nb.picker.planeAriaLabel}
    aria-valuemin={0}
    aria-valuemax={360}
    aria-valuenow={Math.round(value.h)}
    tabindex="0"
  >
    <div
      class="cursor"
      style:left="{(value.h / 360) * 100}%"
      style:top="{100 - value.l}%"
    ></div>
  </div>

  <div class="sat-row">
    <span class="label">{nb.picker.saturation}</span>
    <input
      type="range"
      min="0"
      max="100"
      step="1"
      bind:value={value.s}
      class="sat-slider"
      style:--sat-start={satTrackStart}
      style:--sat-end={satTrackEnd}
      aria-label={nb.picker.saturation}
    />
  </div>

  <div class="swatch-row">
    <div class="swatch" style:background-color={liveHslCss} aria-hidden="true"></div>
    <label class="hex-label">
      <span class="label">{nb.picker.hex}</span>
      <input
        type="text"
        class="hex"
        bind:value={hexDraft}
        oninput={onHexInput}
        pattern={'#?[0-9a-fA-F]{6}'}
        maxlength="7"
        inputmode="text"
        autocapitalize="none"
        autocomplete="off"
        spellcheck="false"
        aria-label={nb.picker.hex}
      />
    </label>
  </div>
</div>

<style>
  .picker {
    display: flex;
    flex-direction: column;
    gap: 14px;
    width: 100%;
  }
  .plane {
    position: relative;
    width: 100%;
    aspect-ratio: 1.4;
    border-radius: 8px;
    border: 1px solid var(--color-hairline);
    /* Stack: vertical black overlay → vertical white overlay → horizontal hue rainbow.
       top-left = white, top-right = pure hue, bottom = black. */
    background:
      linear-gradient(to bottom, rgba(0, 0, 0, 0) 0%, rgba(0, 0, 0, 1) 100%),
      linear-gradient(to top, rgba(0, 0, 0, 0) 50%, rgba(255, 255, 255, 1) 100%),
      linear-gradient(
        to right,
        hsl(0 100% 50%),
        hsl(60 100% 50%),
        hsl(120 100% 50%),
        hsl(180 100% 50%),
        hsl(240 100% 50%),
        hsl(300 100% 50%),
        hsl(360 100% 50%)
      );
    /* CRITICAL — Pitfall 18; prevents iOS Safari from stealing vertical drag to scroll page. */
    touch-action: none;
    cursor: crosshair;
    outline: none;
    /* Prevent iOS long-press selection / callout during drag */
    -webkit-user-select: none;
    user-select: none;
    -webkit-touch-callout: none;
  }
  .plane:focus-visible {
    outline: 2px solid var(--color-bone);
    outline-offset: 2px;
  }
  .cursor {
    position: absolute;
    width: 16px;
    height: 16px;
    border-radius: 50%;
    border: 2px solid white;
    box-shadow: 0 0 0 1px rgba(0, 0, 0, 0.5);
    transform: translate(-50%, -50%);
    pointer-events: none;
  }
  .sat-row,
  .swatch-row {
    display: flex;
    align-items: center;
    gap: 12px;
  }
  .label {
    font-family: var(--font-body);
    font-size: 11px;
    font-weight: 500;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: var(--color-text-dim);
    width: 72px;
    flex-shrink: 0;
  }
  .sat-slider {
    flex: 1;
    height: 28px;
    -webkit-appearance: none;
    appearance: none;
    border-radius: 14px;
    background: linear-gradient(to right, var(--sat-start), var(--sat-end));
    border: 1px solid var(--color-hairline);
    /* Pitfall 18 — same reasoning as plane */
    touch-action: none;
    outline: none;
    padding: 0;
    margin: 0;
  }
  .sat-slider:focus-visible {
    border-color: var(--color-bone);
  }
  .sat-slider::-webkit-slider-thumb {
    -webkit-appearance: none;
    appearance: none;
    width: 20px;
    height: 20px;
    border-radius: 50%;
    background: var(--color-bone);
    border: 2px solid white;
    box-shadow: 0 0 0 1px rgba(0, 0, 0, 0.5);
    cursor: pointer;
  }
  .sat-slider::-moz-range-thumb {
    width: 20px;
    height: 20px;
    border-radius: 50%;
    background: var(--color-bone);
    border: 2px solid white;
    cursor: pointer;
  }
  .swatch {
    /* Sized to the PlaggCard hero dot (~140px in the 2-col 393px grid) so users see
       exactly the committed colour at true scale before saving — Pitfall 10. */
    width: 140px;
    height: 140px;
    border-radius: 9999px;
    border: 1px solid var(--color-hairline);
    flex-shrink: 0;
  }
  .hex-label {
    display: flex;
    align-items: center;
    gap: 12px;
    flex: 1;
    min-width: 0;
  }
  .hex {
    flex: 1;
    min-width: 0;
    font-family: var(--font-body);
    font-size: 14px;
    font-variant-numeric: tabular-nums;
    padding: 10px 12px;
    background: transparent;
    color: var(--color-text);
    border: 1px solid var(--color-hairline);
    border-radius: 4px;
    outline: none;
  }
  .hex:focus-visible {
    border-color: var(--color-bone);
  }
</style>
