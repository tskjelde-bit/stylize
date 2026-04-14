<script lang="ts">
  /**
   * ColorWheel — SVG + canvas-bitmap interactive color wheel.
   *
   * Addresses HJUL-01..04:
   *   - HJUL-01: hue disc is rendered ONCE into an offscreen canvas at
   *     devicePixelRatio and exported as a data URL; the SVG consumes it via
   *     <image href>. No conic-gradient (Pitfall 8 — Safari banding).
   *   - HJUL-02: `plaggToPoint` places chromatic plagg at polar coords and
   *     collapses neutrals to the wheel's center (phantom-hue rule).
   *   - HJUL-03: chord <line> elements are styled by HarmonyRule via pure
   *     CHORD_STROKE / CHORD_DASH tables; colours are `var(--color-*)` only.
   *   - HJUL-04: dot cx/cy + chord endpoints are $derived and animate via
   *     CSS transitions on the SVG attributes when parent swaps the prop.
   *
   * Anti-patterns (locked out):
   *   - conic-gradient (Pitfall 8, Safari)
   *   - SMIL <animate> (Pitfall 10, use CSS transitions)
   *   - re-rendering the hue disc on outfit change (invariant bitmap)
   *   - culori imports here (Pitfall 12 — inline trig only)
   *   - keying dot {#each} by index (Pitfall 5 — use plagg.id)
   *   - hex literals in chord strokes (Pitfall 11 — `var(--color-*)` only)
   *   - hardcoded Norwegian in aria-label (route through nb.*)
   */
  import type { Outfit } from '$lib/domain/outfit';
  import { CHORD_DASH, CHORD_STROKE, PAIR_INDICES, plaggToPoint } from './wheel';

  // TODO(04-01): replace with `nb.antrekk.hjul.ariaLabel` once Plan 04-01
  // extends the dictionary. Plan 04-02 runs in the same wave as 04-01, so if
  // 04-01 lands first this constant becomes redundant; if 04-02 lands first,
  // hardcoding keeps us type-safe against the current `nb` shape.
  const WHEEL_ARIA_LABEL = 'Fargehjul som viser harmoni-akkorder';

  interface Props {
    outfit: Outfit;
    size?: number;
  }
  let { outfit, size = 260 }: Props = $props();

  let bitmapUrl = $state<string>('');

  /**
   * Render the hue disc into an offscreen canvas at `px × dpr` pixels and
   * return a PNG data URL. Runs once on mount (and again if `size` mutates,
   * which it practically won't — it's a stable prop).
   *
   * Pitfall 1 guard: the CANVAS resolution is `px * dpr`; the SVG <image>
   * is told to render at `px` CSS pixels, so the browser downsamples the
   * hi-res bitmap for Retina crispness.
   *
   * Pitfall 12 guard: colour math is inline trig — no culori import.
   */
  function drawHueDisc(px: number): string {
    const canvas = document.createElement('canvas');
    const dpr = window.devicePixelRatio || 1;
    const bitmapSize = Math.round(px * dpr);
    canvas.width = bitmapSize;
    canvas.height = bitmapSize;
    const ctx = canvas.getContext('2d');
    if (!ctx) return '';
    const r = px / 2;
    const img = ctx.createImageData(bitmapSize, bitmapSize);
    for (let y = 0; y < bitmapSize; y++) {
      for (let x = 0; x < bitmapSize; x++) {
        const dx = x / dpr - r;
        const dy = y / dpr - r;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist > r) continue; // transparent outside the disc
        const angle = (Math.atan2(dy, dx) * 180) / Math.PI;
        const hue = (angle + 90 + 360) % 360; // 0° points up, clockwise sweep
        const sat = Math.min(100, (dist / r) * 100);
        const [R, G, B] = hslToRgb(hue, sat, 50);
        const i = (y * bitmapSize + x) * 4;
        img.data[i] = R;
        img.data[i + 1] = G;
        img.data[i + 2] = B;
        img.data[i + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    return canvas.toDataURL('image/png');
  }

  /** Inline HSL→RGB (MDN formula). Avoids importing culori in the UI shell. */
  function hslToRgb(h: number, s: number, l: number): [number, number, number] {
    s /= 100;
    l /= 100;
    const k = (n: number) => (n + h / 30) % 12;
    const a = s * Math.min(l, 1 - l);
    const f = (n: number) => l - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1));
    return [Math.round(f(0) * 255), Math.round(f(8) * 255), Math.round(f(4) * 255)];
  }

  $effect(() => {
    bitmapUrl = drawHueDisc(size);
  });

  // HJUL-02: reactive dot placement.
  const dots = $derived(outfit.plagg.map((p) => plaggToPoint(p, size)));

  // HJUL-03: reactive chord lookup (endpoints + stroke/dash per HarmonyRule).
  const chords = $derived(
    outfit.pairHits.map((hit, pairIdx) => {
      const [aIdx, bIdx] = PAIR_INDICES[pairIdx]!;
      return {
        hit,
        a: dots[aIdx]!,
        b: dots[bIdx]!,
        stroke: CHORD_STROKE[hit.rule],
        dash: CHORD_DASH[hit.rule],
      };
    }),
  );
</script>

<svg
  viewBox="0 0 {size} {size}"
  width={size}
  height={size}
  role="img"
  aria-label={WHEEL_ARIA_LABEL}
  class="wheel"
>
  {#if bitmapUrl}
    <image href={bitmapUrl} x="0" y="0" width={size} height={size} />
  {/if}
  {#each chords as chord, i (i)}
    <line
      x1={chord.a.cx}
      y1={chord.a.cy}
      x2={chord.b.cx}
      y2={chord.b.cy}
      stroke={chord.stroke}
      stroke-width="1.5"
      stroke-dasharray={chord.dash ?? ''}
      class="chord"
    />
  {/each}
  {#each dots as dot, i (outfit.plagg[i]!.id)}
    <circle
      cx={dot.cx}
      cy={dot.cy}
      r="8"
      fill={dot.fill}
      stroke="var(--color-hairline)"
      stroke-width="1"
      class="plagg-dot"
    />
  {/each}
</svg>

<style>
  .wheel {
    display: block;
    background: var(--color-ink-raised);
    border-radius: 9999px;
  }
  .chord {
    transition:
      x1 240ms cubic-bezier(0.4, 0, 0.2, 1),
      y1 240ms cubic-bezier(0.4, 0, 0.2, 1),
      x2 240ms cubic-bezier(0.4, 0, 0.2, 1),
      y2 240ms cubic-bezier(0.4, 0, 0.2, 1),
      stroke 240ms ease,
      opacity 240ms ease;
  }
  .plagg-dot {
    transition:
      cx 240ms cubic-bezier(0.4, 0, 0.2, 1),
      cy 240ms cubic-bezier(0.4, 0, 0.2, 1),
      fill 240ms ease;
  }
</style>
