<script lang="ts" generics="T extends string">
  // A row of buttons where exactly one is chosen (a radio group).
  let {
    label,
    options,
    names,
    value = $bindable(),
    disabled = false,
    hint = "",
    columns = 0,
    inline = false,
  }: {
    label: string;
    options: readonly T[];
    names: Record<T, string>;
    value: T;
    disabled?: boolean;
    hint?: string;
    columns?: number;
    /** Name on the left of the buttons, not above them. */
    inline?: boolean;
  } = $props();

  const id = $props.id();
</script>

<fieldset class={["min-w-0", inline && "flex items-center gap-2"]} {disabled}>
  <legend
    class={[
      "text-xs font-semibold tracking-wide text-ink-soft uppercase",
      inline
        ? "float-left w-16 shrink-0 leading-tight"
        : "mb-(--panel-label-gap)",
    ]}
  >
    {label}
  </legend>
  <div
    class="grid flex-1 gap-1 rounded-lg bg-paper p-1"
    style:grid-template-columns={`repeat(${columns || options.length}, minmax(0, 1fr))`}
    class:opacity-50={disabled}
  >
    {#each options as option (option)}
      <label
        class="relative rounded-md px-1 py-1.5 text-center text-[13px] font-medium whitespace-nowrap transition-colors has-[:checked]:bg-panel has-[:checked]:text-accent has-[:checked]:shadow-sm has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-flag"
      >
        <input
          class="sr-only"
          type="radio"
          name={id}
          value={option}
          bind:group={value}
          {disabled}
        />
        {names[option]}
      </label>
    {/each}
  </div>
  {#if hint}
    <p class="mt-1 text-xs text-ink-soft">{hint}</p>
  {/if}
</fieldset>
