<script lang="ts" generics="T extends string">
  // A grid of choices where exactly one is chosen (a radio group), each with
  // a close-up swatch: tiles with the name under the swatch, or rows with it
  // beside.
  let {
    label,
    options,
    names,
    images,
    value = $bindable(),
    disabled = false,
    hint = "",
    layout = "tiles",
  }: {
    label: string;
    options: readonly T[];
    names: Record<T, string>;
    /** Swatch for each option, as an image URL; a blank tile until drawn. */
    images: Partial<Record<T, string>>;
    value: T;
    disabled?: boolean;
    hint?: string;
    layout?: "tiles" | "rows";
  } = $props();

  const id = $props.id();
</script>

<fieldset class="min-w-0" {disabled}>
  <legend
    class="mb-(--panel-label-gap) text-xs font-semibold tracking-wide text-ink-soft uppercase"
  >
    {label}
  </legend>
  <div
    class="grid gap-1.5"
    style:grid-template-columns={`repeat(${options.length}, minmax(0, 1fr))`}
    class:opacity-50={disabled}
  >
    {#each options as option (option)}
      <label
        class={[
          "flex items-center rounded-lg border border-rule bg-panel p-1 font-medium transition-colors hover:bg-paper has-[:checked]:border-accent has-[:checked]:bg-accent-soft has-[:checked]:text-accent has-[:checked]:ring-1 has-[:checked]:ring-accent has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-flag has-[:disabled]:hover:bg-panel",
          layout === "tiles"
            ? "flex-col gap-1 text-center text-xs leading-tight"
            : "gap-2.5 pr-2 text-sm",
        ]}
      >
        <input
          class="sr-only"
          type="radio"
          name={id}
          value={option}
          bind:group={value}
          {disabled}
        />
        <span
          class="size-15 shrink-0 overflow-hidden rounded-md bg-paper ring-1 ring-rule [@media(max-height:740px)]:size-12"
        >
          {#if images[option]}
            <img
              src={images[option]}
              alt=""
              width="60"
              height="60"
              class="size-full"
            />
          {/if}
        </span>
        <span class={layout === "tiles" ? "pb-0.5" : ""}>{names[option]}</span>
      </label>
    {/each}
  </div>
  {#if hint}
    <p class="mt-1 text-xs text-ink-soft">{hint}</p>
  {/if}
</fieldset>
