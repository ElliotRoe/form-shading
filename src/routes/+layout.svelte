<script lang="ts">
  import "../app.css";
  import HelpButton from "$lib/components/HelpButton.svelte";

  let { children } = $props();
</script>

{@render children()}
<HelpButton placement="corner" />
