<script lang="ts">
  import { page } from '$app/state';
  import MarcoHerramienta from '$lib/components/publico/MarcoHerramienta.svelte';
  import type { Locales } from '$lib/i18n/i18n-types';

  // El idioma sale de la URL (lo resuelve el layout del grupo), no del store
  // global: así el HTML prerenderizado de /en/... sale de verdad en inglés.
  let { data }: { data: { relatedReading: import('$lib/seo/related-reading').ReadingItem[] } } = $props();
  const lang = $derived((page.data.locale ?? 'es') as Locales);

  const metaTitle = $derived(lang === 'en'
    ? 'Average Purchase Price Calculator | CoreBalance'
    : 'Calculadora de Precio Medio de Compra | CoreBalance'
  );
  const metaDesc = $derived(lang === 'en'
    ? 'Free tool to calculate the weighted average purchase price of your stocks, ETFs or funds — buys, sells, dividends and fees included — with live unrealized P&L.'
    : 'Calcula gratis el precio medio ponderado de tus acciones, ETFs o fondos con compras, ventas y dividendos, comisiones incluidas, y consulta tu P&L latente.'
  );

  const t = $derived(lang === 'en' ? {
    miga: 'Average Price Calculator',
    title: 'Average Purchase Price Calculator',
    subtitle: 'Add your buys, sells and dividends and see live your weighted average cost, total cost basis and unrealized P&L — the same ledger accounting CoreBalance uses.',
    panelTitle: '1. Your Transactions',
    addRow: 'Add Row',
    labelType: 'Type',
    typeBuy: 'Buy',
    typeSell: 'Sell',
    typeDividend: 'Dividend',
    labelShares: 'Shares',
    labelPrice: 'Price / Share (€)',
    labelFees: 'Fees (€)',
    deleteLabel: 'Remove row',
    orderHint: 'Rows are processed top to bottom (chronological order).',
    divHint: 'For a dividend row: shares × price = gross amount received; use the fees field for withholding tax.',
    oversellWarning: 'One sell exceeds the shares held at that point — it is capped at the available amount.',
    resultsTitle: '2. Your Position',
    labelTotalShares: 'Total shares',
    labelTotalCost: 'Total cost basis',
    avgResultTitle: 'Average Purchase Price',
    avgResultDesc: 'Weighted average cost per share, fees included and net dividends deducted.',
    pnlTitle: '3. Unrealized P&L (optional)',
    labelCurrentPrice: 'Current price per share (€)',
    rowMarketValue: 'Market value:',
    rowPnlAbs: 'Unrealized gain / loss:',
    rowPnlPct: 'Return on cost:',
    pnlPlaceholder: 'Enter a current price to see your unrealized P&L.',
    sections: [
      {
        heading: 'What is the average purchase price and why does it matter?',
        paragraphs: [
          'Your average purchase price is the weighted average of everything you paid for a position — total cost invested (fees included) divided by the shares you hold. It is the reference that tells you whether a position sits at a gain or a loss, and it only moves when new money enters or leaves the cost basis.',
          'Because it is weighted, a large buy moves it a lot and a small buy barely moves it. That is why averaging down with small contributions lowers your average price much more slowly than most investors expect.'
        ]
      },
      {
        heading: 'Why does selling NOT change your average price?',
        paragraphs: [
          'Because when you sell, you remove shares at exactly their average cost: the total cost basis shrinks in the same proportion as the shares, so the ratio between the two — the average price — stays identical for what remains.',
          'It is a very common mistake to think that selling your "expensive" shares lowers the average price of the rest. What a sale changes is your realized gain or loss; the cost of the shares still in the portfolio is untouched. This calculator applies exactly that rule: a sell reduces the total cost proportionally and leaves the average price of the remainder as it was.'
        ]
      },
      {
        heading: 'Why CoreBalance deducts dividends from the cost basis',
        paragraphs: [
          'CoreBalance follows a conservative accounting approach: each net dividend received is subtracted from the total cost of the position, so your average price gradually drops. The idea is that a dividend is capital you have already recovered — your money at risk is smaller.',
          'Other tools count dividends as separate profit instead: the average price never changes and dividends are added on top of the return. Both approaches are valid and end up measuring the same total performance; they simply show it in a different place. Just make sure you do not mix the two, or you will double-count your dividends.'
        ]
      },
      {
        heading: 'FIFO or average cost: which method does the Spanish tax agency apply?',
        paragraphs: [
          'For sales of stocks and ETFs in Spain, Hacienda applies FIFO (first in, first out): the shares you bought first are considered the first ones sold, regardless of your average price. The taxable gain of a sale is therefore computed against the cost of your oldest shares, not against the weighted average shown here.',
          'This calculator uses the weighted average cost method because it is the most useful metric for tracking a portfolio day to day. It is informational only — not tax advice and not a substitute for the FIFO computation your tax return requires. For your filing, rely on your broker\'s tax report or a professional advisor.'
        ]
      }
    ],
    ctaTitle: 'Put your transaction ledger on autopilot',
    ctaDesc: 'In CoreBalance the transaction ledger does all of this automatically — average price, cost basis and P&L updated with every buy, sell or dividend — and you can import your broker\'s CSV in seconds. Free, local and 100% private.',
    ctaBtn: 'Open the dashboard'
  } : {
    miga: 'Calculadora Precio Medio',
    title: 'Calculadora de precio medio de compra',
    subtitle: 'Añade tus compras, ventas y dividendos y ve en vivo tu precio medio ponderado, tu coste total y tu P&L latente — con la misma contabilidad de libro que usa CoreBalance.',
    panelTitle: '1. Tus Transacciones',
    addRow: 'Añadir Fila',
    labelType: 'Tipo',
    typeBuy: 'Compra',
    typeSell: 'Venta',
    typeDividend: 'Dividendo',
    labelShares: 'Participaciones',
    labelPrice: 'Precio / Part. (€)',
    labelFees: 'Comisiones (€)',
    deleteLabel: 'Eliminar fila',
    orderHint: 'Las filas se procesan de arriba abajo (orden cronológico).',
    divHint: 'En una fila de dividendo: participaciones × precio = importe bruto cobrado; usa el campo de comisiones para la retención.',
    oversellWarning: 'Una venta supera las participaciones que tienes en ese momento — se ajusta al máximo disponible.',
    resultsTitle: '2. Tu Posición',
    labelTotalShares: 'Participaciones totales',
    labelTotalCost: 'Coste total',
    avgResultTitle: 'Precio Medio de Compra',
    avgResultDesc: 'Coste medio ponderado por participación, con comisiones incluidas y dividendos netos descontados.',
    pnlTitle: '3. P&L latente (opcional)',
    labelCurrentPrice: 'Precio actual por participación (€)',
    rowMarketValue: 'Valor de mercado:',
    rowPnlAbs: 'Ganancia / pérdida latente:',
    rowPnlPct: 'Rentabilidad sobre coste:',
    pnlPlaceholder: 'Introduce un precio actual para ver tu P&L latente.',
    sections: [
      {
        heading: '¿Qué es el precio medio de compra y por qué importa?',
        paragraphs: [
          'Tu precio medio de compra es la media ponderada de todo lo que has pagado por una posición: el coste total invertido (comisiones incluidas) dividido entre las participaciones que tienes. Es la referencia que te dice si una posición está en beneficio o en pérdida, y solo se mueve cuando entra o sale dinero del coste base.',
          'Al ser ponderado, una compra grande lo mueve mucho y una compra pequeña apenas lo mueve. Por eso promediar a la baja con aportaciones pequeñas baja tu precio medio mucho más despacio de lo que la mayoría espera.'
        ]
      },
      {
        heading: '¿Por qué una venta NO cambia tu precio medio?',
        paragraphs: [
          'Porque al vender retiras participaciones exactamente a su coste medio: el coste total se reduce en la misma proporción que las participaciones, así que el cociente entre ambos — el precio medio — queda idéntico para lo que conservas.',
          'Es un error muy común pensar que vender las participaciones "caras" baja el precio medio del resto. Lo que cambia una venta es tu plusvalía o minusvalía realizada; el coste de lo que sigue en cartera no se toca. Esta calculadora aplica exactamente esa regla: una venta reduce el coste total de forma proporcional y deja intacto el precio medio de lo que queda.'
        ]
      },
      {
        heading: 'Por qué CoreBalance resta los dividendos del coste base',
        paragraphs: [
          'CoreBalance sigue una contabilidad conservadora: cada dividendo neto cobrado se resta del coste total de la posición, así que tu precio medio va bajando poco a poco. La idea es que un dividendo es capital que ya has recuperado — tu dinero en riesgo es menor.',
          'Otras herramientas, en cambio, cuentan los dividendos como beneficio aparte: el precio medio no cambia nunca y los dividendos se suman por encima de la rentabilidad. Ambos enfoques son válidos y acaban midiendo el mismo rendimiento total; simplemente lo reflejan en sitios distintos. Eso sí: no mezcles los dos criterios o contarás tus dividendos dos veces.'
        ]
      },
      {
        heading: '¿FIFO o coste medio: qué método aplica Hacienda?',
        paragraphs: [
          'En las ventas de acciones y ETFs en España, Hacienda aplica FIFO (first in, first out): las participaciones que compraste primero se consideran las primeras vendidas, con independencia de tu precio medio. La ganancia que tributa en una venta se calcula, por tanto, contra el coste de tus participaciones más antiguas, no contra la media ponderada que ves aquí.',
          'Esta calculadora usa el método de coste medio ponderado porque es la métrica más útil para seguir tu cartera en el día a día. Es puramente informativa: no es asesoramiento fiscal ni sustituye el cálculo FIFO que exige tu declaración. Para Hacienda, apóyate en el informe fiscal de tu bróker o en un asesor profesional.'
        ]
      }
    ],
    ctaTitle: 'Pon tu libro de transacciones en piloto automático',
    ctaDesc: 'En CoreBalance el libro de transacciones hace todo esto automáticamente — precio medio, coste base y P&L actualizados con cada compra, venta o dividendo — y puedes importar el CSV de tu bróker en segundos. Gratis, local y 100% privado.',
    ctaBtn: 'Abrir el dashboard'
  });

  type TxType = 'buy' | 'sell' | 'dividend';
  interface TxRow { type: TxType; shares: number; price: number; fees: number; }

  // Dos filas de ejemplo editables
  let rows = $state<TxRow[]>([
    { type: 'buy', shares: 10, price: 85.5, fees: 2 },
    { type: 'buy', shares: 5, price: 92, fees: 2 }
  ]);

  let currentPrice = $state<number | null>(null);

  // Misma contabilidad que `ledgerHoldings` en el dashboard (reimplementada aquí
  // a propósito: nada del dashboard puede importarse en rutas públicas):
  // - Compra: coste = participaciones × precio + comisiones; media ponderada.
  // - Venta: reduce el coste total proporcionalmente y NO toca el precio medio.
  // - Dividendo: el importe neto se resta del coste base y el precio medio baja.
  let position = $derived.by(() => {
    let shares = 0;
    let totalCost = 0;
    let avgCost = 0;
    let oversell = false;

    for (const r of rows) {
      const qty = r.shares || 0;
      const price = r.price || 0;
      const fees = r.fees || 0;

      if (r.type === 'buy') {
        if (qty > 0) {
          totalCost += qty * price + fees;
          shares += qty;
          avgCost = shares > 0 ? totalCost / shares : 0;
        }
      } else if (r.type === 'sell') {
        if (qty > shares) oversell = true;
        if (shares > 0) {
          const ratio = Math.min(1, qty / shares);
          totalCost -= totalCost * ratio;
          shares = Math.max(0, shares - qty);
          // El precio medio de lo que queda no cambia.
        }
      } else if (r.type === 'dividend') {
        const divAmount = qty * price - fees;
        totalCost -= divAmount;
        avgCost = shares > 0 ? totalCost / shares : 0;
      }
    }

    return { shares, totalCost, avgCost, oversell };
  });

  let pnl = $derived.by(() => {
    if (currentPrice === null || !(currentPrice > 0) || position.shares <= 0) return null;
    const marketValue = position.shares * currentPrice;
    const abs = marketValue - position.totalCost;
    const pct = position.totalCost > 0 ? (abs / position.totalCost) * 100 : null;
    return { marketValue, abs, pct };
  });

  function addRow() {
    rows.push({ type: 'buy', shares: 0, price: 0, fees: 0 });
  }

  function removeRow(index: number) {
    rows = rows.filter((_, i) => i !== index);
  }

  const numLocale = $derived(lang === 'es' ? 'es-ES' : 'en-US');
  const fmtMoney = $derived((v: number) =>
    v.toLocaleString(numLocale, { minimumFractionDigits: 2, maximumFractionDigits: 2 }));
  const fmtPrice = $derived((v: number) =>
    v.toLocaleString(numLocale, { minimumFractionDigits: 2, maximumFractionDigits: 4 }));
  const fmtShares = $derived((v: number) =>
    v.toLocaleString(numLocale, { maximumFractionDigits: 4 }));
</script>

<MarcoHerramienta
  {lang}
  og="precio-medio"
  {metaTitle}
  {metaDesc}
  miga={t.miga}
  titulo={t.title}
  entradilla={t.subtitle}
  secciones={t.sections}
  esquemaPreguntas
  cierre={{ titulo: t.ctaTitle, texto: t.ctaDesc, boton: t.ctaBtn }}
  lecturas={data.relatedReading}
>
  <div class="calculadora">
    <section class="panel">
      <div class="panel-cabeza">
        <h2>{t.panelTitle}</h2>
        <button class="anadir" onclick={addRow}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true">
          <path d="M12 5v14M5 12h14" />
        </svg>
          {t.addRow}
        </button>
      </div>

      {#each rows as row, index}
        <div class="fila">
          <div class="casilla">
            <label for="tx-type-{index}">{t.labelType}</label>
            <select id="tx-type-{index}" bind:value={row.type}>
              <option value="buy">{t.typeBuy}</option>
              <option value="sell">{t.typeSell}</option>
              <option value="dividend">{t.typeDividend}</option>
            </select>
          </div>
          <div class="casilla">
            <label for="tx-shares-{index}">{t.labelShares}</label>
            <input id="tx-shares-{index}" type="number" bind:value={row.shares} min="0" step="any" />
          </div>
          <div class="casilla precio">
            <label for="tx-price-{index}">{t.labelPrice}</label>
            <input id="tx-price-{index}" type="number" bind:value={row.price} min="0" step="any" />
          </div>
          <div class="casilla">
            <label for="tx-fees-{index}">{t.labelFees}</label>
            <input id="tx-fees-{index}" type="number" bind:value={row.fees} min="0" step="any" />
          </div>
          <button class="quitar" aria-label={t.deleteLabel} onclick={() => removeRow(index)}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
              <path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
            </svg>
          </button>
        </div>
      {/each}

      {#if position.oversell}
        <p class="aviso">{t.oversellWarning}</p>
      {/if}

      <p class="pista">{t.orderHint}</p>
      <p class="pista">{t.divHint}</p>
    </section>

    <section class="resultado">
      <h2>{t.avgResultTitle}</h2>
      <p class="grande">{fmtPrice(position.avgCost)} €</p>
      <p class="suave">{t.avgResultDesc}</p>

      <div class="parte">
        <h2>{t.resultsTitle}</h2>
        <div class="desglose">
          <div>
            <span>{t.labelTotalShares}</span>
            <span>{fmtShares(position.shares)}</span>
          </div>
          <div>
            <span>{t.labelTotalCost}</span>
            <span>{fmtMoney(position.totalCost)} €</span>
          </div>
        </div>
      </div>
    </section>

    <section class="panel">
      <h2>{t.pnlTitle}</h2>
      <div class="casilla actual">
        <label for="current-price">{t.labelCurrentPrice}</label>
        <input id="current-price" type="number" bind:value={currentPrice} min="0" step="any" />
      </div>
      {#if pnl}
        <div class="desglose">
          <div>
            <span>{t.rowMarketValue}</span>
            <span>{fmtMoney(pnl.marketValue)} €</span>
          </div>
          <div>
            <span>{t.rowPnlAbs}</span>
            <span class={pnl.abs >= 0 ? 'sube' : 'baja'}>{pnl.abs >= 0 ? '+' : ''}{fmtMoney(pnl.abs)} €</span>
          </div>
          {#if pnl.pct !== null}
            <div>
              <span>{t.rowPnlPct}</span>
              <span class={pnl.pct >= 0 ? 'sube' : 'baja'}>
                {pnl.pct >= 0 ? '+' : ''}{pnl.pct.toLocaleString(numLocale, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%
              </span>
            </div>
          {/if}
        </div>
      {:else}
        <p class="pista">{t.pnlPlaceholder}</p>
      {/if}
    </section>
  </div>
</MarcoHerramienta>

<style>
  .fila {
    grid-template-columns: 1fr 1fr 2.9rem;
  }

  .precio {
    grid-column: 1;
  }

  .actual {
    max-width: 18rem;
    margin-bottom: 1rem;
  }

  .sube {
    color: var(--state-positive);
  }

  .baja {
    color: var(--state-negative);
  }

  @media (min-width: 640px) {
    .fila {
      grid-template-columns: repeat(4, minmax(0, 1fr)) 2.9rem;
    }

    .precio {
      grid-column: auto;
    }
  }
</style>
