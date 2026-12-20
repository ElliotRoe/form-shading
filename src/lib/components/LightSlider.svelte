<script lang="ts">
  import {
    hideLightPaths,
    showLightPaths,
    type LightPath,
  } from "$lib/state/ui.svelte";

  let {
    label,
    term = "",
    value = $bindable(),
    min,
    max,
    step = 1,
    unit = "",
    format = (v: number) => `${Math.round(v)}`,
    path,
  }: {
    label: string;
    /** The technical name teachers may know, shown small. */
    term?: string;
    value: number;
    min: number;
    max: number;
    step?: number;
    unit?: string;
    format?: (v: number) => string;
    /**
     * The Light path this slider moves the Light along, drawn in the scene
     * while the slider is hovered, focused from the keyboard or dragged.
     */
    path?: LightPath;
  } = $props();

  const id = $props.id();

  function show(why: string) {
    if (path) showLightPaths(`${id}-${why}`, [path]);
  }
  function hide(why: string) {
    if (path) hideLightPaths(`${id}-${why}`);
  }

  function startDrag() {
    show("drag");
    addEventListener("pointerup", () => hide("drag"), { once: true });
    addEventListener("pointercancel", () => hide("drag"), { once: true });
  }

  function onFocus(e: FocusEvent) {
    if ((e.currentTarget as HTMLElement).matches(":focus-visible"))
      show("focus");
  }
</script>

<div
  class={[
    "grid grid-cols-[6.75rem_minmax(0,1fr)_3.25rem] items-center gap-x-2 rounded-lg px-1.5 py-1",
    path && "hover:bg-paper",
  ]}
  role="group"
  aria-label={label}
  onpointerenter={() => show("hover")}
  onpointerleave={() => hide("hover")}
>
  <label for={id} class="flex items-center gap-1.5 text-sm font-semibold">
    {#if path}
      <svg
        viewBox="0 0 24 24"
        class="size-5 shrink-0 text-accent"
        fill="none"
        stroke="currentColor"
        stroke-width="1.8"
        stroke-linecap="round"
        stroke-linejoin="round"
        aria-hidden="true"
      >
        {#if path === "around"}
          <ellipse cx="12" cy="14" rx="9" ry="4" />
          <path d="M12 14V4" opacity="0.45" />
          <path d="M18.6 8.6l2 1.8-2.5 1" />
        {:else if path === "height"}
          <path d="M4 20h16" opacity="0.45" />
          <path d="M18 20A14 14 0 0 0 4 6" />
          <path d="M6.6 4.2L4 6l1.6 2.7" />
        {:else}
          <circle cx="5" cy="19" r="2.2" />
          <path d="M7 17L19 5" />
          <path d="M14 5h5v5" />
        {/if}
      </svg>
    {:else}
      <svg
        viewBox="0 0 24 24"
        class="size-5 shrink-0 text-accent"
        fill="none"
        stroke="currentColor"
        stroke-width="1.8"
        stroke-linecap="round"
        aria-hidden="true"
      >
        <circle cx="12" cy="12" r="4" />
        <path
          d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M5.6 18.4 7 17M17 7l1.4-1.4"
        />
      </svg>
    {/if}
    <span class="flex flex-col leading-tight">
      {label}
      {#if term}
        <span class="text-[11px] font-normal text-ink-soft italic">{term}</span>
      {/if}
    </span>
  </label>
  <input
    {id}
    class="w-full accent-accent"
    type="range"
    {min}
    {max}
    {step}
    bind:value
    onpointerdown={startDrag}
    onfocus={onFocus}
    onkeydown={() => show("focus")}
    onblur={() => hide("focus")}
  />
  <output for={id} class="text-right text-sm text-ink-soft tabular-nums">
    {format(value)}{unit}
  </output>
</div>
