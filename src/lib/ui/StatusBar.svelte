<script lang="ts">
  /**
   * Realistic iOS status bar chrome: frozen 9:41 time (classic Apple demo
   * convention) + signal/wifi/battery SVG icons. Purely decorative inside
   * the device frame — hidden on mobile (real phone has its own).
   */
</script>

<div class="status-bar" aria-hidden="true">
  <span class="time">9:41</span>
  <div class="right">
    <!-- Signal: 4 ascending bars -->
    <svg class="icon" viewBox="0 0 18 11" width="18" height="11" role="presentation">
      <rect x="0" y="7" width="3" height="4" rx="0.5" fill="currentColor" />
      <rect x="5" y="5" width="3" height="6" rx="0.5" fill="currentColor" />
      <rect x="10" y="2" width="3" height="9" rx="0.5" fill="currentColor" />
      <rect x="15" y="0" width="3" height="11" rx="0.5" fill="currentColor" />
    </svg>
    <!-- Wifi: three stacked arcs -->
    <svg class="icon" viewBox="0 0 16 12" width="16" height="12" role="presentation">
      <path
        d="M1 4.5 Q8 -1.5 15 4.5"
        fill="none"
        stroke="currentColor"
        stroke-width="1.5"
        stroke-linecap="round"
      />
      <path
        d="M3.5 7 Q8 3 12.5 7"
        fill="none"
        stroke="currentColor"
        stroke-width="1.5"
        stroke-linecap="round"
      />
      <path
        d="M6 9.5 Q8 7.5 10 9.5"
        fill="none"
        stroke="currentColor"
        stroke-width="1.5"
        stroke-linecap="round"
      />
      <circle cx="8" cy="11" r="0.8" fill="currentColor" />
    </svg>
    <!-- Battery: body + nub + fill -->
    <svg class="icon battery" viewBox="0 0 27 12" width="27" height="12" role="presentation">
      <rect
        x="0.5"
        y="0.5"
        width="23"
        height="11"
        rx="2.5"
        ry="2.5"
        fill="none"
        stroke="currentColor"
        stroke-opacity="0.4"
        stroke-width="1"
      />
      <rect x="24" y="4" width="1.6" height="4" rx="0.5" fill="currentColor" fill-opacity="0.4" />
      <rect x="2" y="2" width="18" height="8" rx="1.5" fill="currentColor" />
    </svg>
  </div>
</div>

<style>
  .status-bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    width: 100%;
    height: 100%;
    padding: 0 28px;
    box-sizing: border-box;
    color: var(--color-text);
    font-family: var(--font-body);
    font-size: 15px;
    font-weight: 600;
    font-variant-numeric: tabular-nums;
    letter-spacing: -0.01em;
  }
  .time {
    padding-top: 14px;
  }
  .right {
    display: flex;
    align-items: center;
    gap: 6px;
    padding-top: 16px;
  }
  .icon {
    display: block;
  }
</style>
