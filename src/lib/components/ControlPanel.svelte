<script lang="ts">
  import {
    DISPLAY_MODE_NAMES,
    DISPLAY_MODES,
    LIGHT_LIMITS,
    LIGHT_PRESET_NAMES,
    LIGHT_PRESETS,
    MARK_SIZE_NAMES,
    MARK_SIZES,
    matchingPreset,
    STROKE_DIRECTION_NAMES,
    STROKE_DIRECTIONS,
    TECHNIQUE_NAMES,
    TECHNIQUES,
  } from "$lib/domain/settings";
  import { applyPreset, settings } from "$lib/state/settings.svelte";
  import { thumbnails } from "$lib/state/ui.svelte";
  import LightSlider from "./LightSlider.svelte";
  import OptionRows from "./OptionRows.svelte";
  import Segmented from "./Segmented.svelte";
  import SiteCredit from "./SiteCredit.svelte";

  const usesStrokes = $derived(
    settings.compare ||
      settings.technique === "hatching" ||
      settings.technique === "cross-hatching",
  );
  const preset = $derived(matchingPreset(settings.light));
</script>

<div class="flex flex-col gap-(--panel-gap) lg:shrink-0 lg:grow">
  <OptionRows
    label="Shading technique"
    options={TECHNIQUES}
    names={TECHNIQUE_NAMES}
    images={thumbnails.techniques}
    bind:value={settings.technique}
    disabled={settings.compare}
    hint={settings.compare ? "Compare view shows all four." : ""}
  />

  <OptionRows
    label="Stroke direction"
    options={STROKE_DIRECTIONS}
    names={STROKE_DIRECTION_NAMES}
    images={thumbnails.strokes}
    bind:value={settings.strokeDirection}
    layout="rows"
    disabled={!usesStrokes}
    hint={usesStrokes ? "" : "Only Hatching and Cross-hatching use strokes."}
  />

  <Segmented
    label="Display mode"
    options={DISPLAY_MODES}
    names={DISPLAY_MODE_NAMES}
    bind:value={settings.displayMode}
    inline
  />

  <Segmented
    label="Mark size"
    options={MARK_SIZES}
    names={MARK_SIZE_NAMES}
    bind:value={settings.markSize}
    inline
  />

  <section
    class="-mx-1 flex flex-col gap-(--panel-label-gap) rounded-xl border border-rule bg-paper/50 p-(--panel-card-pad)"
    aria-labelledby="light-heading"
  >
    <h2
      id="light-heading"
      class="flex items-center gap-2 text-base font-bold text-ink"
    >
      <svg viewBox="0 0 24 24" class="size-6" aria-hidden="true">
        <path
          d="M12 3a6.5 6.5 0 0 0-4 11.6c.8.6 1.2 1.4 1.2 2.3v.6h5.6v-.6c0-.9.4-1.7 1.2-2.3A6.5 6.5 0 0 0 12 3Z"
          fill="#facc15"
          stroke="#854d0e"
          stroke-width="1.4"
        />
        <path
          d="M9.6 20h4.8M10.3 22h3.4"
          stroke="#854d0e"
          stroke-width="1.5"
          stroke-linecap="round"
        />
      </svg>
      Light
    </h2>
    <div
      class="grid grid-cols-3 gap-1 rounded-lg bg-panel p-1 ring-1 ring-rule"
      role="group"
      aria-label="Light presets"
    >
      {#each LIGHT_PRESETS as p (p)}
        <button
          type="button"
          class="rounded-md px-2 py-1.5 text-sm font-semibold text-ink-soft transition-colors hover:bg-paper hover:text-ink aria-pressed:bg-accent aria-pressed:text-white aria-pressed:shadow-sm"
          aria-pressed={preset === p}
          onclick={() => applyPreset(p)}
        >
          {LIGHT_PRESET_NAMES[p]}
        </button>
      {/each}
    </div>
    <div class="flex flex-col gap-(--panel-row-gap)">
      <LightSlider
        label="Around"
        term="azimuth"
        unit="°"
        path="around"
        bind:value={settings.light.around}
        min={LIGHT_LIMITS.around.min}
        max={359}
      />
      <LightSlider
        label="Height"
        term="elevation"
        unit="°"
        path="height"
        bind:value={settings.light.height}
        min={LIGHT_LIMITS.height.min}
        max={LIGHT_LIMITS.height.max}
      />
      <LightSlider
        label="Distance"
        path="distance"
        bind:value={settings.light.distance}
        min={LIGHT_LIMITS.distance.min}
        max={LIGHT_LIMITS.distance.max}
        step={0.5}
        format={(v) =>
          v <= 4.5
            ? "Near"
            : v >= 9.5
              ? "Far"
              : v === 6
                ? "Normal"
                : v.toFixed(1)}
      />
      <LightSlider
        label="Brightness"
        unit="%"
        bind:value={settings.light.brightness}
        min={LIGHT_LIMITS.brightness.min}
        max={LIGHT_LIMITS.brightness.max}
      />
    </div>
  </section>

  <div class="mt-auto border-t border-rule pt-3">
    <SiteCredit />
  </div>
</div>
