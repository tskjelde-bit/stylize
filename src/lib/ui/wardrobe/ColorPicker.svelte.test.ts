// @vitest-environment jsdom

import { describe, it, expect, afterEach } from 'vitest';
import { mount, unmount, flushSync } from 'svelte';
import ColorPicker from './ColorPicker.svelte';
import type { HSL } from '$lib/domain/color/types';

/**
 * $bindable props require a reactive parent-state cell. Using $state (available
 * because this is a .svelte.test.ts file) gives Svelte a reactive source so the
 * component's internal reads of `value` re-fire after the child writes back.
 */
function mountPicker(initial: HSL) {
  let value = $state<HSL>({ ...initial });
  const component = mount(ColorPicker, {
    target: document.body,
    props: {
      get value() {
        return value;
      },
      set value(v: HSL) {
        value = v;
      },
    },
  });
  return {
    component,
    get value() {
      return value;
    },
  };
}

describe('ColorPicker', () => {
  let current: ReturnType<typeof mountPicker> | null = null;

  afterEach(() => {
    if (current) {
      unmount(current.component);
      current = null;
    }
    document.body.innerHTML = '';
  });

  it('renders plane, saturation slider, hex input, and live swatch', () => {
    current = mountPicker({ h: 220, s: 60, l: 50 });
    expect(document.querySelector('.plane')).not.toBeNull();
    expect(document.querySelector('.sat-slider')).not.toBeNull();
    expect(document.querySelector('.hex')).not.toBeNull();
    expect(document.querySelector('.swatch')).not.toBeNull();
  });

  it('plane has tabindex and role="slider" for keyboard a11y', () => {
    current = mountPicker({ h: 220, s: 60, l: 50 });
    const plane = document.querySelector('.plane') as HTMLElement;
    expect(plane.getAttribute('tabindex')).toBe('0');
    expect(plane.getAttribute('role')).toBe('slider');
  });

  it('typing a valid 6-digit hex (#ff0000) updates value to matching HSL (red)', () => {
    current = mountPicker({ h: 0, s: 0, l: 0 });
    const hexInput = document.querySelector('.hex') as HTMLInputElement;
    hexInput.value = '#ff0000';
    hexInput.dispatchEvent(new Event('input', { bubbles: true }));
    flushSync();
    // Pure red in HSL: h≈0, s=100, l=50
    expect(current.value.h).toBeCloseTo(0, 0);
    expect(current.value.s).toBeCloseTo(100, 0);
    expect(current.value.l).toBeCloseTo(50, 0);
  });

  it('typing an invalid hex (#zzz) does not crash or mutate value', () => {
    const initial: HSL = { h: 220, s: 60, l: 50 };
    current = mountPicker(initial);
    const hexInput = document.querySelector('.hex') as HTMLInputElement;
    hexInput.value = '#zzz';
    hexInput.dispatchEvent(new Event('input', { bubbles: true }));
    flushSync();
    // value must be unchanged — invalid hex preserves last valid HSL
    expect(current.value).toEqual(initial);
  });

  it('arrow keys adjust H and L on focused plane (±1 by default, ±10 with Shift)', () => {
    current = mountPicker({ h: 180, s: 50, l: 50 });
    const plane = document.querySelector('.plane') as HTMLElement;
    plane.focus();

    plane.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    flushSync();
    expect(current.value.h).toBe(181);

    plane.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true }));
    flushSync();
    expect(current.value.l).toBe(51);

    plane.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'ArrowLeft', shiftKey: true, bubbles: true }),
    );
    flushSync();
    expect(current.value.h).toBe(171); // -10 step with shift
  });

  it('Home/End snap hue to 0/360 respectively', () => {
    current = mountPicker({ h: 180, s: 50, l: 50 });
    const plane = document.querySelector('.plane') as HTMLElement;
    plane.focus();

    plane.dispatchEvent(new KeyboardEvent('keydown', { key: 'Home', bubbles: true }));
    flushSync();
    expect(current.value.h).toBe(0);

    plane.dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true }));
    flushSync();
    expect(current.value.h).toBe(360);
  });
});
