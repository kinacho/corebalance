<script lang="ts">
  import LandingNavBar from '$lib/components/landing/LandingNavBar.svelte';
  import LandingFooter from '$lib/components/landing/LandingFooter.svelte';
  import { LL } from '$lib/i18n/i18n-svelte';
  import { ui } from '$lib/stores/ui.svelte';

  // Fija: es cuándo cambió el texto, no cuándo se compiló. Súbela al editarlo.
  const lastUpdateDate = new Date(2026, 11, 29);

  function openContact() {
    ui.supportType = 'contact';
    ui.showSupportModal = true;
  }

  const contactLinkBtn = $derived(`<button class="contact-link" data-action="contact">${$LL.common.contact_form()}</button>`);

  function handleContactClick(e: MouseEvent) {
    if ((e.target as HTMLElement).dataset?.action === 'contact') openContact();
  }
</script>

<svelte:head>
  <title>{$LL.privacy.title()} — CoreBalance</title>
  <meta name="description" content={$LL.privacy.seo_desc()} />
  <meta name="robots" content="noindex" />
</svelte:head>

<div class="legal-page">
  <LandingNavBar onStart={() => window.location.href = '/'} />

  <main class="legal-content">
    <div class="container">
      <h1>{$LL.privacy.title()}</h1>
      <p class="update-date">{$LL.privacy.updated({ date: lastUpdateDate })}</p>

      <section>
        <h2>{$LL.privacy.sections.s1_title()}</h2>
        <!-- svelte-ignore a11y_click_events_have_key_events -->
        <!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
        <p onclick={handleContactClick}>{@html $LL.privacy.sections.s1_content({ contactLink: contactLinkBtn })}</p>
      </section>

      <section>
        <h2>{$LL.privacy.sections.s2_title()}</h2>
        <p>{$LL.privacy.sections.s2_content()}</p>
        <ul>
          {#each Object.values($LL.privacy.sections.s2_list) as itemFn}
            <li>{@html itemFn()}</li>
          {/each}
        </ul>
      </section>

      <section>
        <h2>{$LL.privacy.sections.s3_title()}</h2>
        <p>{$LL.privacy.sections.s3_content()}</p>
        <ul>
          {#each Object.values($LL.privacy.sections.s3_list) as itemFn}
            <li>{itemFn()}</li>
          {/each}
        </ul>
      </section>

      <section>
        <h2>{$LL.privacy.sections.s4_title()}</h2>
        <p>{@html $LL.privacy.sections.s4_content()}</p>
      </section>

      <section>
        <h2>{$LL.privacy.sections.s5_title()}</h2>
        <p>{$LL.privacy.sections.s5_content()}</p>
        <ul>
          {#each Object.values($LL.privacy.sections.s5_list) as itemFn}
            <li>{@html itemFn()}</li>
          {/each}
        </ul>
      </section>

      <section>
        <h2>{$LL.privacy.sections.s6_title()}</h2>
        <p>{$LL.privacy.sections.s6_content()}</p>
      </section>

      <section>
        <h2>{$LL.privacy.sections.s7_title()}</h2>
        <p>{$LL.privacy.sections.s7_content()}</p>
        <ul>
          {#each Object.values($LL.privacy.sections.s7_list) as itemFn}
            <li>{@html itemFn()}</li>
          {/each}
        </ul>
        <!-- svelte-ignore a11y_click_events_have_key_events -->
        <!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
        <p onclick={handleContactClick}>{@html $LL.privacy.sections.s7_contact({ contactLink: contactLinkBtn })}</p>
      </section>

      <section>
        <h2>{$LL.privacy.sections.s8_title()}</h2>
        <p>{$LL.privacy.sections.s8_content()}</p>
      </section>
    </div>
  </main>

  <LandingFooter />
</div>

<style>
  .legal-page {
    background: var(--bg-primary);
    color: var(--text-primary);
    min-height: 100vh;
  }

  .legal-content {
    padding: 120px 1.5rem 80px;
    line-height: 1.6;
  }

  .container {
    max-width: 800px;
    margin: 0 auto;
  }

  h1 {
    font-size: var(--titulo-l);
    font-weight: 800;
    margin-bottom: 0.5rem;
    letter-spacing: -0.02em;
  }

  .update-date {
    color: var(--text-muted);
    font-size: var(--texto-m);
    margin-bottom: 3rem;
  }

  section {
    margin-bottom: 2.5rem;
  }

  h2 {
    font-size: var(--titulo-s);
    font-weight: 700;
    margin-bottom: 1rem;
    color: var(--accent-blue-ink);
  }

  p {
    color: var(--text-secondary);
    margin-bottom: 1rem;
  }

  ul {
    padding-left: 1.5rem;
    margin-bottom: 1rem;
    color: var(--text-secondary);
  }

  li {
    margin-bottom: 0.5rem;
  }

  :global(strong) {
    color: var(--text-primary);
  }

  :global(.contact-link) {
    background: none;
    border: none;
    color: var(--accent-blue-ink);
    text-decoration: underline;
    font: inherit;
    cursor: pointer;
    padding: 0;
    font-weight: 700;
  }

  :global(.contact-link:hover) {
    color: var(--accent-blue-ink);
  }
</style>
