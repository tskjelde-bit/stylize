// @vitest-environment jsdom

import { describe, it, expect, afterEach } from 'vitest';
import { mount, unmount, flushSync } from 'svelte';
import CategoryFilter from './CategoryFilter.svelte';
import type { Kategori } from '$lib/domain/outfit';

type Selected = Kategori | 'alle';

/**
 * Svelte 5 $bindable tests need a REACTIVE parent-state cell. A plain `let`
 * variable in the test closure is not reactive, so the chip's `class:active`
 * never re-evaluates when the child writes back through the setter. Wrapping
 * the state in a $state rune (via this .svelte.test.ts file extension) gives
 * the getter a reactive source that Svelte can subscribe to.
 */
function mountFilter(initial: Selected) {
  let selected = $state<Selected>(initial);
  const component = mount(CategoryFilter, {
    target: document.body,
    props: {
      get selected() {
        return selected;
      },
      set selected(v: Selected) {
        selected = v;
      },
    },
  });
  return {
    component,
    get selected() {
      return selected;
    },
  };
}

function getChipByLabel(label: string): HTMLElement | null {
  const chips = Array.from(document.querySelectorAll('.chip')) as HTMLElement[];
  return chips.find((c) => c.textContent?.trim() === label) ?? null;
}

describe('CategoryFilter', () => {
  let current: ReturnType<typeof mountFilter> | null = null;

  afterEach(() => {
    if (current) {
      unmount(current.component);
      current = null;
    }
    document.body.innerHTML = '';
  });

  it('renders 6 chips: ALLE + 5 kategorier', () => {
    current = mountFilter('alle');
    const chips = document.querySelectorAll('.chip');
    expect(chips.length).toBe(6);
    expect(getChipByLabel('ALLE')).not.toBeNull();
    expect(getChipByLabel('OVERDEL')).not.toBeNull();
    expect(getChipByLabel('UNDERDEL')).not.toBeNull();
    expect(getChipByLabel('SKO')).not.toBeNull();
    expect(getChipByLabel('YTTERPLAGG')).not.toBeNull();
    expect(getChipByLabel('TILBEHØR')).not.toBeNull();
  });

  it('marks ALLE active by default when selected="alle"', () => {
    current = mountFilter('alle');
    expect(getChipByLabel('ALLE')?.classList.contains('active')).toBe(true);
    expect(getChipByLabel('OVERDEL')?.classList.contains('active')).toBe(false);
  });

  it('clicking OVERDEL selects overdel and deselects ALLE', () => {
    current = mountFilter('alle');
    getChipByLabel('OVERDEL')!.click();
    flushSync();
    expect(current.selected).toBe('overdel');
    expect(getChipByLabel('OVERDEL')?.classList.contains('active')).toBe(true);
    expect(getChipByLabel('ALLE')?.classList.contains('active')).toBe(false);
  });

  it('clicking the active chip returns selected to alle (toggle-to-alle)', () => {
    current = mountFilter('overdel');
    getChipByLabel('OVERDEL')!.click();
    flushSync();
    expect(current.selected).toBe('alle');
    expect(getChipByLabel('ALLE')?.classList.contains('active')).toBe(true);
    expect(getChipByLabel('OVERDEL')?.classList.contains('active')).toBe(false);
  });

  it('switching between kategorier updates selection without passing through alle', () => {
    current = mountFilter('alle');
    getChipByLabel('OVERDEL')!.click();
    flushSync();
    expect(current.selected).toBe('overdel');
    getChipByLabel('SKO')!.click();
    flushSync();
    expect(current.selected).toBe('sko');
    expect(getChipByLabel('SKO')?.classList.contains('active')).toBe(true);
    expect(getChipByLabel('OVERDEL')?.classList.contains('active')).toBe(false);
  });
});
