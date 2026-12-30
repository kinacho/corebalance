<script lang="ts">
  import TextoLegal from '$lib/components/publico/TextoLegal.svelte';
  import { LL } from '$lib/i18n/i18n-svelte';

  // Fija: es cuándo cambió el texto, no cuándo se compiló. Súbela al editarlo.
  const lastUpdateDate = new Date(2026, 11, 29);
</script>

<svelte:head>
  <title>{$LL.cookies.title()} — CoreBalance</title>
  <meta name="description" content={$LL.cookies.seo_desc()} />
  <meta name="robots" content="noindex" />
</svelte:head>

<TextoLegal titulo={$LL.cookies.title()} fecha={$LL.cookies.updated({ date: lastUpdateDate })}>
  <section>
    <h2>{$LL.cookies.sections.s1_title()}</h2>
    <p>{$LL.cookies.sections.s1_content()}</p>
  </section>

  <section>
    <h2>{$LL.cookies.sections.s2_title()}</h2>
    <p>{@html $LL.cookies.sections.s2_content()}</p>

    <h3>{$LL.cookies.sections.s2_subtitle()}</h3>
    <p>{$LL.cookies.sections.s2_content2()}</p>
    <div class="table-container">
      <table>
        <thead>
          <tr>
            {#each Object.values($LL.cookies.sections.s2_table_headers) as headerFn}
              <th>{headerFn()}</th>
            {/each}
          </tr>
        </thead>
        <tbody>
          {#each Object.values($LL.cookies.sections.s2_table_data) as row}
            <tr>
              <td>{row.name()}</td>
              <td>{row.origin()}</td>
              <td>{row.purpose()}</td>
              <td>{row.duration()}</td>
            </tr>
          {/each}
        </tbody>
      </table>
    </div>
  </section>

  <section>
    <h2>{$LL.cookies.sections.s3_title()}</h2>
    <p>{@html $LL.cookies.sections.s3_content()}</p>
    <p>{@html $LL.cookies.sections.s3_content2()}</p>
  </section>

  <section>
    <h2>{$LL.cookies.sections.s4_title()}</h2>
    <p>{$LL.cookies.sections.s4_content()}</p>
    <ul>
      <li><a href="https://support.google.com/chrome/answer/95647?hl=es" target="_blank" rel="noopener noreferrer">{$LL.cookies.sections.s4_list['0']()}</a></li>
      <li><a href="https://support.microsoft.com/es-es/microsoft-edge/eliminar-las-cookies-en-microsoft-edge-63491102-8316-6551-34a1-5360f35352c2" target="_blank" rel="noopener noreferrer">{$LL.cookies.sections.s4_list['1']()}</a></li>
      <li><a href="https://support.mozilla.org/es/kb/habilitar-y-deshabilitar-cookies-sitios-web-rastrear-preferencias" target="_blank" rel="noopener noreferrer">{$LL.cookies.sections.s4_list['2']()}</a></li>
      <li><a href="https://support.apple.com/es-es/guide/safari/sfri11471/mac" target="_blank" rel="noopener noreferrer">{$LL.cookies.sections.s4_list['3']()}</a></li>
    </ul>
    <p><em>{$LL.cookies.sections.s4_note()}</em></p>
  </section>

  <section>
    <h2>{$LL.cookies.sections.s5_title()}</h2>
    <p>{$LL.cookies.sections.s5_content()}</p>
  </section>
</TextoLegal>

<style>
  .table-container {
    margin: 0.5rem 0 0;
    overflow-x: auto;
  }

  table {
    width: 100%;
    min-width: 34rem;
    border-collapse: collapse;
    font-size: var(--texto-m);
  }

  th,
  td {
    padding: 0.75rem 1.25rem 0.75rem 0;
    text-align: left;
    vertical-align: top;
  }

  th {
    border-bottom: 2px solid var(--text-primary);
    color: var(--text-primary);
    font-weight: 700;
  }

  td {
    border-bottom: 1px solid var(--border-subtle);
  }
</style>
