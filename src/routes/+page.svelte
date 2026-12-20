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
    <HelpButton placement="header" />
  </header>

  <main class="flex min-h-0 flex-1 flex-col lg:flex-row">
    <div class="h-[62dvh] min-h-[340px] lg:h-auto lg:min-h-0 lg:flex-1">
      <DrawingStage />
    </div>
    <aside
      class="border-t border-rule bg-panel p-4 lg:w-88 lg:overflow-y-auto lg:border-t-0 lg:border-l"
      aria-label="Drawing settings"
    >
      <ControlPanel />
    </aside>
  </main>
</div>
