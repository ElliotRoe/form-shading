<script lang="ts">
  import { asset, resolve } from "$app/paths";

  const link =
    "text-[13px] text-ink-soft no-underline hover:text-accent hover:underline underline-offset-4";
</script>

<footer class="flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5">
  <a
    href="https://teacher.dev"
    target="_blank"
    rel="noopener noreferrer"
    class="inline-flex items-center gap-2 {link}"
  >
    <img src={asset("/edtechathon-logo.svg")} alt="" width="24" height="24" />
    Built by teacher.dev
  </a>
  <a href={resolve("/about")} class={link}>about</a>
  <a href={resolve("/privacy")} class={link}>privacy</a>
</footer>
