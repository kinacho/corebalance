<script lang="ts">
  import TextoLegal from '$lib/components/publico/TextoLegal.svelte';
  import { LL } from '$lib/i18n/i18n-svelte';
  import { ui } from '$lib/stores/ui.svelte';

  // Fija: es cuándo cambió el texto, no cuándo se compiló. Súbela al editarlo.
  const lastUpdateDate = new Date(2026, 5, 3);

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
  <title>{$LL.terms.title()} — CoreBalance</title>
  <meta name="description" content={$LL.terms.seo_desc()} />
  <meta name="robots" content="noindex" />
</svelte:head>

<TextoLegal titulo={$LL.terms.title()} fecha={$LL.terms.updated({ date: lastUpdateDate })}>
  <section>
    <h2>{$LL.terms.sections.s1_title()}</h2>
    <p>{$LL.terms.sections.s1_content()}</p>
  </section>

  <section>
    <h2>{$LL.terms.sections.s2_title()}</h2>
    <div class="disclaimer">
      <p><strong>{$LL.terms.sections.s2_disclaimer_title()}</strong> {$LL.terms.sections.s2_disclaimer_content()}</p>
      <p>{$LL.terms.sections.s2_content()}</p>
      <p>{$LL.terms.sections.s2_content2()}</p>
    </div>
  </section>

  <section>
    <h2>{$LL.terms.sections.s3_title()}</h2>
    <p>{$LL.terms.sections.s3_content()}</p>
    <ul>
      {#each Object.values($LL.terms.sections.s3_list) as itemFn}
        <li>{itemFn()}</li>
      {/each}
    </ul>
  </section>

  <section>
    <h2>{$LL.terms.sections.s4_title()}</h2>
    <p>{$LL.terms.sections.s4_content()}</p>
  </section>

  <section>
    <h2>{$LL.terms.sections.s5_title()}</h2>
    <p>{$LL.terms.sections.s5_content()}</p>
  </section>

  <section>
    <h2>{$LL.terms.sections.s6_title()}</h2>
    <p>{$LL.terms.sections.s6_content()}</p>
  </section>

  <section>
    <h2>{$LL.terms.sections.s7_title()}</h2>
    <p>{@html $LL.terms.sections.s7_content()}</p>
  </section>

  <section>
    <h2>{$LL.terms.sections.s8_title()}</h2>
    <!-- svelte-ignore a11y_click_events_have_key_events -->
    <!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
    <p onclick={handleContactClick}>{@html $LL.terms.sections.s8_content({ contactLink: contactLinkBtn })}</p>
  </section>
</TextoLegal>

<style>
  .disclaimer {
    padding-left: 1.25rem;
    border-left: 3px solid var(--state-negative);
  }

  .disclaimer p:first-child strong {
    color: var(--state-negative);
  }
</style>
