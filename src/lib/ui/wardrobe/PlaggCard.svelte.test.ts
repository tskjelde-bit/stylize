// @vitest-environment jsdom

import { describe, it, expect, afterEach } from 'vitest';
import { mount, unmount, flushSync } from 'svelte';
import PlaggCard from './PlaggCard.svelte';
import type { Plagg } from '$lib/domain/outfit';

const samplePlagg: Plagg = {
  id: 'test-1',
  navn: 'Marineblå ullskjorte',
  kategori: 'overdel',
  hsl: { h: 220, s: 60, l: 25 },
  createdAt: 1700000000,
};

describe('PlaggCard', () => {
  let component: ReturnType<typeof mount> | null = null;

  afterEach(() => {
    if (component) {
      unmount(component);
      component = null;
    }
    document.body.innerHTML = '';
  });

  it('renders plagg navn', () => {
    component = mount(PlaggCard, {
      target: document.body,
      props: { plagg: samplePlagg, onEdit: () => {} },
    });
    expect(document.body.textContent).toContain('Marineblå ullskjorte');
  });

  it('renders kategori label in uppercase (OVERDEL not overdel)', () => {
    component = mount(PlaggCard, {
      target: document.body,
      props: { plagg: samplePlagg, onEdit: () => {} },
    });
    expect(document.body.textContent).toContain('OVERDEL');
    // Ensure the lowercase raw key is not leaked into visible text.
    expect(document.body.textContent).not.toMatch(/(?:^|\s)overdel(?!\w)/);
  });

  it('renders color dot whose background-color is driven by plagg.hsl', () => {
    component = mount(PlaggCard, {
      target: document.body,
      props: { plagg: samplePlagg, onEdit: () => {} },
    });
    const dot = document.querySelector('.dot') as HTMLElement | null;
    expect(dot).not.toBeNull();
    // jsdom normalises the inline style attribute to the rgb() equivalent when reading
    // back; hsl(220 60% 25%) ≈ rgb(26, 51, 102). We assert on the rendered colour so
    // this test survives the jsdom serialisation without coupling to hsl/rgb syntax.
    const style = dot!.getAttribute('style') ?? '';
    const hasHsl = /hsl\(\s*220/i.test(style);
    const hasRgb = /rgb\(\s*26\s*,\s*51\s*,\s*102/i.test(style);
    expect(hasHsl || hasRgb).toBe(true);
    // Also verify it isn't empty / default — a missing binding would leave style="".
    expect(style.length).toBeGreaterThan(0);
  });

  it('changing plagg.hsl would produce a different background-color', () => {
    // Sanity: mount two different colours and confirm they render differently.
    // Prevents a regression where the dot falls back to a default colour.
    component = mount(PlaggCard, {
      target: document.body,
      props: {
        plagg: { ...samplePlagg, hsl: { h: 0, s: 100, l: 50 } }, // pure red
        onEdit: () => {},
      },
    });
    const style = (document.querySelector('.dot') as HTMLElement).getAttribute('style') ?? '';
    // Red: rgb(255, 0, 0) OR hsl(0 100% 50%) — either is acceptable
    const isRed = /rgb\(\s*255\s*,\s*0\s*,\s*0/i.test(style) || /hsl\(\s*0\s+100%\s+50%/i.test(style);
    expect(isRed).toBe(true);
  });

  it('fires onEdit with plagg.id when clicked', () => {
    let editedId: string | null = null;
    component = mount(PlaggCard, {
      target: document.body,
      props: {
        plagg: samplePlagg,
        onEdit: (id: string) => {
          editedId = id;
        },
      },
    });
    (document.querySelector('.card') as HTMLElement).click();
    flushSync();
    expect(editedId).toBe('test-1');
  });

  it('renders card as a button element (keyboard + a11y)', () => {
    component = mount(PlaggCard, {
      target: document.body,
      props: { plagg: samplePlagg, onEdit: () => {} },
    });
    const card = document.querySelector('.card');
    expect(card?.tagName.toLowerCase()).toBe('button');
  });
});
