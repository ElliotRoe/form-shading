<script lang="ts">
  // The toolbar floating over the bottom of the drawing: the Form picker,
  // then the Rotate tool, Light labels and Compare view toggles.
  import { FORM_NAMES, FORMS } from "$lib/domain/settings";
  import { settings } from "$lib/state/settings.svelte";
  import FormIcon from "./FormIcon.svelte";

  // Each input lies invisibly over its whole button, so it's what a click
  // or tap lands on.
  const input = "absolute inset-0 size-full cursor-pointer opacity-0";
  const item =
    "relative flex h-12 min-w-12 flex-col items-center justify-center gap-0.5 rounded-xl px-2 text-center text-[11px] leading-none font-semibold text-ink-soft transition-colors hover:bg-paper hover:text-ink has-[:checked]:bg-accent has-[:checked]:text-white has-[:checked]:shadow-sm has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-flag has-[:disabled]:opacity-40 has-[:disabled]:hover:bg-transparent @min-[40rem]:min-w-16 @max-[40rem]:h-14 @max-[40rem]:px-1.5 @max-[24rem]:h-12";
  // The label under each icon: on one line where there's room, wrapped onto
  // two in a narrower drawing, and only for screen readers in the narrowest.
  const name =
    "whitespace-nowrap @max-[40rem]:max-w-12 @max-[40rem]:leading-tight @max-[40rem]:whitespace-normal @max-[24rem]:sr-only";
</script>

<div
  class="pointer-events-auto flex items-center gap-1 rounded-2xl border border-rule bg-panel/95 p-1.5 shadow-lg backdrop-blur"
  role="toolbar"
  aria-label="Drawing tools"
>
  <div class="flex gap-1" role="radiogroup" aria-label="Form">
    {#each FORMS as form (form)}
      <label class={item}>
        <input
          class={input}
          type="radio"
          name="form"
          value={form}
          bind:group={settings.form}
        />
        <FormIcon {form} />
        <span class={name}>{FORM_NAMES[form]}</span>
      </label>
    {/each}
  </div>

  <div class="mx-1 h-9 w-px bg-rule" aria-hidden="true"></div>

  <label class={item} title="Drag the drawing to turn the view">
    <input type="checkbox" class={input} bind:checked={settings.rotate} />
    <svg
      viewBox="0 0 24 24"
      class="size-5"
      fill="none"
      stroke="currentColor"
      stroke-width="1.8"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      <ellipse cx="12" cy="12" rx="9" ry="4" />
      <path d="M12 3v18" opacity="0.5" />
      <path d="M17.5 6.6l2.6.9-.7 2.6" />
    </svg>
    <span class={name}>Rotate tool</span>
  </label>

  <label class={item}>
    <input
      type="checkbox"
      class={input}
      bind:checked={settings.lightLabels}
      disabled={settings.compare}
    />
    <svg
      viewBox="0 0 24 24"
      class="size-5"
      fill="none"
      stroke="currentColor"
      stroke-width="1.8"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      <circle cx="7" cy="15" r="4" />
      <path d="M10 12.5l4-4" />
      <rect x="13" y="4" width="8" height="5" rx="2.5" />
    </svg>
    <span class={name}>Light labels</span>
  </label>

  <label class={item}>
    <input type="checkbox" class={input} bind:checked={settings.compare} />
    <svg
      viewBox="0 0 24 24"
      class="size-5"
      fill="none"
      stroke="currentColor"
      stroke-width="1.8"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      <rect x="3.5" y="3.5" width="7" height="7" rx="1.5" />
      <rect x="13.5" y="3.5" width="7" height="7" rx="1.5" />
      <rect x="3.5" y="13.5" width="7" height="7" rx="1.5" />
      <rect x="13.5" y="13.5" width="7" height="7" rx="1.5" />
    </svg>
    <span class={name}>Compare view</span>
  </label>
</div>
