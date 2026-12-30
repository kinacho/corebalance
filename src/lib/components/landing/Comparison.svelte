<script lang="ts">
  import { LL } from '$lib/i18n/i18n-svelte';
  import { link } from '$lib/i18n/link';

  const comparison = $derived([
    {
      feature: $LL.comparison.item_prices_title(),
      excel: $LL.comparison.item_prices_excel(),
      others: $LL.comparison.item_prices_others(),
      corebalance: $LL.comparison.item_prices_core()
    },
    {
      feature: $LL.comparison.item_calc_title(),
      excel: $LL.comparison.item_calc_excel(),
      others: $LL.comparison.item_calc_others(),
      corebalance: $LL.comparison.item_calc_core()
    },
    {
      feature: $LL.comparison.item_privacy_title(),
      excel: $LL.comparison.item_privacy_excel(),
      others: $LL.comparison.item_privacy_others(),
      corebalance: $LL.comparison.item_privacy_core()
    },
    {
      feature: $LL.comparison.item_ledger_title(),
      excel: $LL.comparison.item_ledger_excel(),
      others: $LL.comparison.item_ledger_others(),
      corebalance: $LL.comparison.item_ledger_core()
    },
    {
      feature: $LL.comparison.item_currency_title(),
      excel: $LL.comparison.item_currency_excel(),
      others: $LL.comparison.item_currency_others(),
      corebalance: $LL.comparison.item_currency_core()
    }
  ]);

  const comparisonLinks = [
    { href: '/comparativas/corebalance-vs-portfolio-performance', label: 'vs Portfolio Performance' },
    { href: '/comparativas/corebalance-vs-excel', label: 'vs Excel / Sheets' },
    { href: '/comparativas/corebalance-vs-indexa-capital', label: 'vs Indexa Capital' },
    { href: '/comparativas/corebalance-vs-justetf', label: 'vs JustETF' },
    { href: '/comparativas/corebalance-vs-ghostfolio', label: 'vs Ghostfolio' }
  ];
</script>

<section class="comparison">
  <div class="container">
    <div class="section-header">
      <h2>{$LL.comparison.title()}</h2>
      <p>{$LL.comparison.subtitle()}</p>
    </div>

    <div class="table-container">
      <table>
        <thead>
          <tr>
            <th>{$LL.comparison.col_feature()}</th>
            <th class="active-col">CoreBalance</th>
            <th>{$LL.comparison.col_excel()}</th>
            <th>{$LL.comparison.col_others()}</th>
          </tr>
        </thead>
        <tbody>
          {#each comparison as item}
            <tr>
              <td class="feature-name">{item.feature}</td>
              <td class="active-col">{item.corebalance}</td>
              <td>{item.excel}</td>
              <td>{item.others}</td>
            </tr>
          {/each}
        </tbody>
      </table>
    </div>

    <p class="comparison-links">
      <span class="links-label">{$LL.comparison.see_full()}</span>
      {#each comparisonLinks as cl, i}
        <a href={$link(cl.href)}>{cl.label}</a>{#if i < comparisonLinks.length - 1}<span class="links-sep" aria-hidden="true"> · </span>{/if}
      {/each}
    </p>
  </div>
</section>

<style>
  .comparison {
    max-width: 1320px;
    margin: 0 auto;
    padding: 5rem 1.5rem;
  }

  .section-header p {
    max-width: 42rem;
    margin: 0 0 2.5rem;
    font-size: var(--texto-l);
    line-height: 1.6;
    color: var(--text-secondary);
  }

  h2 {
    max-width: 18ch;
    margin: 0 0 1rem;
  }

  .table-container {
    overflow-x: auto;
    border-top: 3px solid var(--text-primary);
  }

  table {
    width: 100%;
    min-width: 560px;
    border-collapse: collapse;
  }

  th, td {
    padding: 1.1rem 1rem 1.1rem 0;
    text-align: left;
    border-bottom: 1px solid var(--border-subtle);
    color: var(--text-secondary);
  }

  th {
    font-size: var(--texto-m);
    font-weight: 700;
    color: var(--text-primary);
  }

  .feature-name {
    position: sticky;
    left: 0;
    z-index: 1;
    background: var(--bg-primary);
    font-weight: 700;
    color: var(--text-primary);
  }

  .active-col {
    padding-inline: 1.25rem;
    background: var(--papel);
    color: var(--tinta);
    font-weight: 700;
  }

  .active-col + th,
  .active-col + td {
    padding-left: 1.25rem;
  }

  .comparison-links {
    margin-top: 1.5rem;
    font-size: var(--texto-m);
    line-height: 1.8;
    color: var(--text-muted);
  }

  @media (min-width: 1024px) {
    .comparison {
      padding: 7rem 2.5rem;
    }
  }

  .links-label {
    margin-right: 0.5rem;
  }

  .comparison-links a {
    color: var(--accent-blue-ink);
    text-decoration: none;
    white-space: nowrap;
    transition: color 0.2s ease;
  }

  .comparison-links a:hover {
    color: var(--accent-blue-ink);
    text-decoration: underline;
  }

  .links-sep {
    margin: 0 0.35rem;
  }

  /**
   * ⚠️ En móvil esta fila de enlaces **se salía de la pantalla y quedaba
   * recortada**, no desplazada: medido a 390 px, un enlace ocupaba de 328 a 442 y
   * el separador siguiente empezaba en 448, o sea fuera. Los enlaces llevan
   * `white-space: nowrap` a propósito —«vs Portfolio Performance» partido en dos
   * líneas se lee peor—, y con el párrafo centrado eso deja al último sin sitio
   * donde caer. Como lista que envuelve de verdad, cada enlace ocupa su línea si
   * hace falta; los separadores sobran ahí, que era su única función.
   */
  @media (max-width: 640px) {
    .comparison-links {
      display: flex;
      flex-wrap: wrap;
      gap: 0.15rem 0.75rem;
    }

    .links-label {
      margin-right: 0;
      width: 100%;
    }

    .links-sep {
      display: none;
    }

    /* Con el ancho mínimo, dos de las cuatro columnas quedaban fuera sin que nada lo dijera. */
    table {
      min-width: 0;
    }

    tr {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      border-bottom: 1px solid var(--border-subtle);
    }

    th,
    td {
      padding: 0.75rem 0.6rem;
      border-bottom: 0;
      font-size: var(--texto-s);
      line-height: 1.45;
      hyphens: auto;
      overflow-wrap: anywhere;
    }

    .active-col,
    .active-col + th,
    .active-col + td {
      padding-inline: 0.6rem;
    }

    th:first-child {
      display: none;
    }

    .feature-name {
      grid-column: 1 / -1;
      position: static;
      padding: 1rem 0 0.4rem;
      font-size: var(--texto-m);
    }

    /* Y con sitio para el dedo: 18 px de alto no es un objetivo de toque. */
    .comparison-links a {
      padding: 0.35rem 0;
    }
  }
</style>

