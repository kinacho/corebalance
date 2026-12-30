<script lang="ts">
  import TextoLegal from '$lib/components/publico/TextoLegal.svelte';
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

<TextoLegal titulo={$LL.privacy.title()} fecha={$LL.privacy.updated({ date: lastUpdateDate })}>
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
</TextoLegal>
