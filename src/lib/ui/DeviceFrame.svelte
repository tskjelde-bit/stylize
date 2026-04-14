<script lang="ts">
  import type { Snippet } from 'svelte';
  import StatusBar from './StatusBar.svelte';

  /**
   * iPhone 15 Pro device frame. On desktop (≥641px) the app lives inside a
   * realistic titanium-bezel frame with Dynamic Island + status bar chrome
   * and a single inside-frame scroll context. On mobile (≤640px) the frame
   * collapses — the real phone provides its own chrome.
   */
  let { children }: { children: Snippet } = $props();
</script>

<div class="frame">
  <div class="bezel">
    <div class="screen">
      <div class="dynamic-island"></div>
      <div class="status-bar-slot">
        <StatusBar />
      </div>
      <div class="app-viewport">
        {@render children()}
      </div>
    </div>
  </div>
</div>

<style>
  /* Mobile default: fullscreen app, no frame chrome */
  .frame {
    display: block;
  }
  .bezel {
    width: 100vw;
    height: 100svh;
    border-radius: 0;
    padding: 0;
    background: var(--color-ink);
    box-shadow: none;
  }
  .screen {
    position: relative;
    width: 100vw;
    height: 100svh;
    border-radius: 0;
    background: var(--color-ink);
    overflow: hidden;
  }
  .dynamic-island,
  .status-bar-slot {
    display: none;
  }
  .app-viewport {
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    padding-top: env(safe-area-inset-top);
    padding-bottom: env(safe-area-inset-bottom);
    overflow-y: auto;
    overflow-x: hidden;
    /* Flex column so children (Header + active view) can share the screen height —
       WardrobeView claims remaining space via flex:1 so its modal backdrop fills screen. */
    display: flex;
    flex-direction: column;
  }

  /* Desktop: show the iPhone 15 Pro frame */
  @media (min-width: 641px) {
    .frame {
      display: grid;
      place-items: center;
      width: 100vw;
      height: 100svh;
      background: var(--color-ink);
      overflow: hidden;
      /* Fit the 868px-tall frame into any viewport by scaling proportionally.
         Leaves 48px breathing room so shadows aren't clipped. */
      --frame-fit-scale: min(
        1,
        calc((100svh - 48px) / (var(--frame-screen-h) + 2 * var(--frame-bezel)))
      );
    }
    .bezel {
      width: calc(var(--frame-screen-w) + 2 * var(--frame-bezel));
      height: calc(var(--frame-screen-h) + 2 * var(--frame-bezel));
      padding: var(--frame-bezel);
      border-radius: var(--frame-outer-radius);
      transform: scale(var(--frame-fit-scale));
      transform-origin: center center;
      /* Subtle titanium finish — highlight across 135° axis */
      background: linear-gradient(
        135deg,
        #2a2a2e 0%,
        #1a1a1d 50%,
        #2a2a2e 100%
      );
      /* Two-layer ambient lift (Pitfall 3: soft ambient, not one aggressive shadow) */
      box-shadow:
        0 40px 80px -20px rgba(0, 0, 0, 0.6),
        0 12px 24px -8px rgba(0, 0, 0, 0.45);
      box-sizing: content-box;
    }
    .screen {
      position: relative;
      width: var(--frame-screen-w);
      height: var(--frame-screen-h);
      border-radius: var(--frame-inner-radius);
      background: var(--color-ink);
      overflow: hidden;
    }
    .dynamic-island {
      display: block;
      position: absolute;
      top: var(--frame-island-top);
      left: 50%;
      transform: translateX(-50%);
      width: var(--frame-island-w);
      height: var(--frame-island-h);
      border-radius: calc(var(--frame-island-h) / 2);
      background: #000;
      z-index: 3;
    }
    .status-bar-slot {
      display: block;
      position: absolute;
      top: 0;
      left: 0;
      right: 0;
      height: var(--frame-statusbar-h);
      z-index: 2;
      pointer-events: none;
    }
    .app-viewport {
      position: absolute;
      top: var(--frame-statusbar-h);
      left: 0;
      right: 0;
      bottom: 0;
      padding-top: 0;
      padding-bottom: 0;
      overflow-y: auto;
      overflow-x: hidden;
      display: flex;
      flex-direction: column;
    }
  }
</style>
