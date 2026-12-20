<script lang="ts">
  import DocPage from "$lib/components/DocPage.svelte";
  import { APP_NAME, SUPPORT_EMAIL } from "$lib/site";

  const link = "font-semibold text-accent underline-offset-4 hover:underline";
</script>

<svelte:head>
  <title>Privacy · {APP_NAME}</title>
</svelte:head>

<DocPage
  title="Privacy"
  lede="What {APP_NAME} knows about you: almost nothing."
>
  <div class="space-y-4 leading-relaxed text-ink-soft">
    <p>
      {APP_NAME} does not collect personal information from teachers or students.
      We use Cloudflare Web Analytics to anonymously count the number of visits, which
      helps us understand how {APP_NAME} is being used in classrooms. Cloudflare Web
      Analytics is cookieless, does not fingerprint visitors, and does not track users
      across other sites; see Cloudflare's
      <a
        href="https://www.cloudflare.com/privacypolicy/"
        target="_blank"
        rel="noopener noreferrer"
        class={link}>privacy policy</a
      > for details. We do not share, sell, or otherwise transfer any visitor data
      to third parties.
    </p>
    <p>
      Your settings stay on your own computer. The form, shading technique and
      light you last picked are stored by your browser on your device so the
      drawing comes back the way you left it, and they never leave it.
    </p>
    <p>
      Questions or concerns? Email
      <a href="mailto:{SUPPORT_EMAIL}" class={link}>{SUPPORT_EMAIL}</a>.
    </p>
  </div>
</DocPage>
