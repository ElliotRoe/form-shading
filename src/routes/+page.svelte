<script lang="ts">
  import { onMount } from "svelte";
  import ControlPanel from "$lib/components/ControlPanel.svelte";
  import DrawingStage from "$lib/components/DrawingStage.svelte";
  import HelpButton from "$lib/components/HelpButton.svelte";
  import {
    restoreSettings,
    saveSettings,
    settings,
  } from "$lib/state/settings.svelte";
  import { view } from "$lib/state/ui.svelte";

  onMount(restoreSettings);

  $effect(() => {
    void JSON.stringify(settings);
    saveSettings();
  });
</script>

<svelte:head>
  <title>Shading Forms</title>
</svelte:head>

<div class="flex min-h-dvh flex-col lg:h-dvh">
  <header
    class="flex items-center gap-3 border-b border-rule bg-panel px-4 py-2.5"
  >
    <h1 class="text-lg font-bold">Shading Forms</h1>
    <p class="hidden text-sm text-ink-soft sm:block">
      Move the light and watch where the shadows fall.
    </p>
    {#if !view.controlsHidden}
      <HelpButton placement="header" />
    {/if}
  </header>

  <main class="flex min-h-0 flex-1 flex-col lg:flex-row">
    <div
      class={view.controlsHidden
        ? "min-h-[340px] flex-1 lg:min-h-0"
        : "h-[62dvh] min-h-[340px] lg:h-auto lg:min-h-0 lg:flex-1"}
    >
      <DrawingStage />
    </div>
    <aside
      class="border-t border-rule bg-panel px-5 py-4 lg:flex lg:w-88 lg:flex-col lg:overflow-y-auto lg:border-t-0 lg:border-l"
      aria-label="Drawing settings"
      hidden={view.controlsHidden}
    >
      <ControlPanel />
    </aside>
  </main>
</div>
