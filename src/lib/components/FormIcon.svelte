<script lang="ts">
  import type { Form } from "$lib/domain/settings";
  let { form }: { form: Form } = $props();
</script>

<svg
  viewBox="0 0 32 32"
  class="size-6"
  fill="none"
  stroke="currentColor"
  stroke-width="1.6"
  stroke-linejoin="round"
  aria-hidden="true"
>
  {#if form === "sphere"}
    <circle cx="16" cy="16" r="11" />
    <ellipse cx="16" cy="16" rx="11" ry="4" opacity="0.5" />
  {:else if form === "cube"}
    <path d="M6 10l10-5 10 5v12l-10 5-10-5z" />
    <path d="M6 10l10 5 10-5M16 15v12" />
  {:else if form === "cylinder"}
    <ellipse cx="16" cy="8" rx="9" ry="3.5" />
    <path d="M7 8v16c0 2 4 3.5 9 3.5s9-1.5 9-3.5V8" />
  {:else}
    <path d="M16 4L6.5 24M16 4l9.5 20" />
    <ellipse cx="16" cy="24" rx="9.5" ry="3.5" />
  {/if}
</svg>
