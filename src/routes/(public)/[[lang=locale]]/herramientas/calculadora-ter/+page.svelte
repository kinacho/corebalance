<script lang="ts">
  import { page } from '$app/state';
  import MarcoHerramienta from '$lib/components/publico/MarcoHerramienta.svelte';
  import type { Locales } from '$lib/i18n/i18n-types';

  // El idioma sale de la URL (lo resuelve el layout del grupo), no del store
  // global: así el HTML prerenderizado de /en/... sale de verdad en inglés.
  let { data }: { data: { relatedReading: import('$lib/seo/related-reading').ReadingItem[] } } = $props();
  const lang = $derived((page.data.locale ?? 'es') as Locales);

  const metaTitle = $derived(lang === 'en'
    ? 'Portfolio TER Calculator | CoreBalance'
    : 'Calculadora de TER de Cartera Indexada | CoreBalance'
  );
  const metaDesc = $derived(lang === 'en'
    ? 'Free tool to calculate the total weighted TER (real cost) of your index fund or ETF portfolio and simulate your long-term fee savings.'
    : 'Calcula gratis el TER total ponderado (coste real) de tu cartera de fondos indexados o ETFs y simula tu ahorro en comisiones a largo plazo.'
  );


  const t = $derived(lang === 'en' ? {
    miga: 'TER Calculator',
    title: 'Total Expense Ratio Calculator',
    subtitle: 'Calculate the real cost of your portfolio (weighted average TER) and project the thousands of euros you\'ll save by avoiding actively managed funds.',
    panelTitle: '1. Your Funds / ETFs',
    addAsset: 'Add Asset',
    labelName: 'Fund / ETF Name',
    labelWeight: 'Weight (%)',
    labelTER: 'TER (%)',
    validationWarning: (w: number) => `Weights must add up to exactly 100% (current: ${w}%)`,
    terResultTitle: 'Weighted Average TER',
    terResultDesc: 'This is the average annual fee of your portfolio.',
    simTitle: '2. Fee Simulation',
    labelCapital: 'Initial Capital (€)',
    labelMonthly: 'Monthly Savings (€)',
    labelReturn: 'Est. Annual Return (%)',
    labelYears: 'Investment Years',
    labelActiveTer: 'Active fund TER (%)',
    savingsTitle: 'Projected fee savings',
    rowPassive: (ter: string) => `Final Capital (Index funds TER: ${ter}):`,
    rowActive: (ter: string) => `Final Capital (Active fund TER: ${ter}):`,
    rowFees: 'Fees paid to the commercial bank:',
    faqs: [
      {
        heading: 'What is a fund\'s TER?',
        paragraphs: [
          'The TER (Total Expense Ratio) is a fund\'s total annual fee expressed as a percentage of its assets. You never pay it separately: it is deducted daily from the fund\'s net asset value, so the return you see already has it subtracted. A 1.5% TER means the fund quietly takes 1.5% of your money every year, whether it beats the market or not.'
        ]
      },
      {
        heading: 'What is the difference between TER and the management fee?',
        paragraphs: [
          'The management fee is only one component of the TER — what the fund manager charges for running the fund. The TER adds on top the custody fee, administration costs and other ongoing expenses, so it reflects the real total cost you bear each year far better than the management fee alone.'
        ]
      },
      {
        heading: 'What is a reasonable TER for an index fund?',
        paragraphs: [
          'The reference index funds available in Europe usually sit well below 0.5% per year, and the most competitive ones below 0.2%. Actively managed funds sold by traditional banks, by contrast, often exceed 1.5% — a difference that, compounded over decades, can cost tens of thousands of euros, as the simulator above shows.'
        ]
      }
    ],
    ctaTitle: 'Ready to optimize your portfolio to the cent?',
    ctaDesc: 'Once you\'ve calculated your fund costs, use CoreBalance\'s free calculator to rebalance your weights locally and 100% privately.',
    ctaBtn: 'Open the portfolio manager',
    deleteLabel: 'Remove fund',
    fundPlaceholder: 'e.g. Vanguard MSCI World'
  } : {
    miga: 'Calculadora TER',
    title: 'Calculadora de TER total',
    subtitle: 'Calcula el coste real de tu cartera (TER medio ponderado) y proyecta los miles de euros que ahorrarás al evitar fondos gestionados activos.',
    panelTitle: '1. Tus Fondos / ETFs',
    addAsset: 'Añadir Activo',
    labelName: 'Nombre del Fondo / ETF',
    labelWeight: 'Peso (%)',
    labelTER: 'TER (%)',
    validationWarning: (w: number) => `Los porcentajes deben sumar exactamente 100% (actual: ${w}%)`,
    terResultTitle: 'TER Medio Ponderado',
    terResultDesc: 'Este es el coste medio anual de las comisiones de tu cartera.',
    simTitle: '2. Simulación de comisiones',
    labelCapital: 'Capital Inicial (€)',
    labelMonthly: 'Ahorro Mensual (€)',
    labelReturn: 'Rentabilidad Est. (%)',
    labelYears: 'Años de Inversión',
    labelActiveTer: 'TER fondo activo (%)',
    savingsTitle: 'Ahorro proyectado en comisiones',
    rowPassive: (ter: string) => `Capital Final (Con indexados TER: ${ter}):`,
    rowActive: (ter: string) => `Capital Final (Con fondo activo TER: ${ter}):`,
    rowFees: 'Comisiones pagadas al banco comercial:',
    faqs: [
      {
        heading: '¿Qué es el TER de un fondo?',
        paragraphs: [
          'El TER (Total Expense Ratio) es la comisión anual total de un fondo expresada como porcentaje de su patrimonio. Nunca lo pagas aparte: se descuenta a diario del valor liquidativo, así que la rentabilidad que ves ya lo lleva restado. Un TER del 1,5% significa que el fondo se queda silenciosamente con un 1,5% de tu dinero cada año, bata o no al mercado.'
        ]
      },
      {
        heading: '¿Qué diferencia hay entre TER y comisión de gestión?',
        paragraphs: [
          'La comisión de gestión es solo una parte del TER: lo que cobra la gestora por administrar el fondo. El TER añade además la comisión de depósito, los gastos de administración y otros gastos corrientes, por lo que refleja mucho mejor el coste total real que soportas cada año que la comisión de gestión por sí sola.'
        ]
      },
      {
        heading: '¿Qué TER es razonable para un fondo indexado?',
        paragraphs: [
          'Los fondos indexados de referencia disponibles en Europa suelen situarse muy por debajo del 0,5% anual, y los más competitivos por debajo del 0,2%. En cambio, los fondos activos de la banca tradicional superan a menudo el 1,5% — una diferencia que, capitalizada durante décadas, puede costar decenas de miles de euros, como muestra el simulador de arriba.'
        ]
      }
    ],
    ctaTitle: '¿Listo para optimizar tu cartera al céntimo?',
    ctaDesc: 'Una vez calculado el coste de tus fondos, usa la calculadora de CoreBalance gratis para rebalancear tus pesos de forma local y 100% privada.',
    ctaBtn: 'Abrir la calculadora de cartera',
    deleteLabel: 'Eliminar fondo',
    fundPlaceholder: 'Ej. Vanguard MSCI World'
  });

  // Lista de fondos iniciales por defecto
  let funds = $state([
    { name: 'MSCI World Fund', weight: 80, ter: 0.12 },
    { name: 'Emerging Markets Fund', weight: 20, ter: 0.23 }
  ]);

  // Variables de la simulación
  let initialCapital = $state(10000);
  let monthlyAportation = $state(300);
  let annualReturn = $state(7);
  let years = $state(30);
  let activeTer = $state(1.80); // TER medio de fondos activos en España

  // Cálculos reactivos de la cartera
  let totalWeight = $derived(funds.reduce((acc, f) => acc + (f.weight || 0), 0));
  
  let weightedTer = $derived.by(() => {
    if (totalWeight === 0) return 0;
    const sum = funds.reduce((acc, f) => acc + ((f.weight || 0) * (f.ter || 0)), 0);
    return Number((sum / totalWeight).toFixed(3));
  });

  // Simulación a largo plazo (Fórmula de interés compuesto con aportaciones)
  let simulationResult = $derived.by(() => {
    const monthlyRate = annualReturn / 100 / 12;
    const months = years * 12;
    
    const passiveTerRate = (weightedTer / 100) / 12;
    const activeTerRate = (activeTer / 100) / 12;

    let valPassive = initialCapital;
    let totalPassiveFees = 0;
    for (let i = 0; i < months; i++) {
      const fees = valPassive * passiveTerRate;
      totalPassiveFees += fees;
      valPassive = (valPassive - fees) * (1 + monthlyRate) + monthlyAportation;
    }

    let valActive = initialCapital;
    let totalActiveFees = 0;
    for (let i = 0; i < months; i++) {
      const fees = valActive * activeTerRate;
      totalActiveFees += fees;
      valActive = (valActive - fees) * (1 + monthlyRate) + monthlyAportation;
    }

    const savings = valPassive - valActive;

    return {
      finalPassive: Math.round(valPassive),
      finalActive: Math.round(valActive),
      feesPassive: Math.round(totalPassiveFees),
      feesActive: Math.round(totalActiveFees),
      savings: Math.round(savings)
    };
  });

  function addFund() {
    funds.push({ name: `Fund #${funds.length + 1}`, weight: 0, ter: 0.15 });
  }

  function removeFund(index: number) {
    funds = funds.filter((_, i) => i !== index);
  }

  const numLocale = $derived(lang === 'es' ? 'es-ES' : 'en-US');
  const porciento = (n: number) =>
    (n / 100).toLocaleString(numLocale, { style: 'percent', maximumFractionDigits: 3 });
</script>

<MarcoHerramienta
  {lang}
  og="ter"
  {metaTitle}
  {metaDesc}
  miga={t.miga}
  titulo={t.title}
  entradilla={t.subtitle}
  secciones={t.faqs}
  esquemaPreguntas
  cierre={{ titulo: t.ctaTitle, texto: t.ctaDesc, boton: t.ctaBtn }}
  lecturas={data.relatedReading}
>
  <div class="calculadora">
    <section class="panel">
      <div class="panel-cabeza">
        <h2>{t.panelTitle}</h2>
        <button class="anadir" onclick={addFund}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true">
          <path d="M12 5v14M5 12h14" />
        </svg>
          {t.addAsset}
        </button>
      </div>

      {#each funds as fund, index}
        <div class="fila">
          <div class="casilla nombre">
            <label for="fund-name-{index}">{t.labelName}</label>
            <input id="fund-name-{index}" type="text" bind:value={fund.name} placeholder={t.fundPlaceholder} />
          </div>
          <div class="casilla">
            <label for="fund-weight-{index}">{t.labelWeight}</label>
            <input id="fund-weight-{index}" type="number" bind:value={fund.weight} min="0" max="100" />
          </div>
          <div class="casilla">
            <label for="fund-ter-{index}">{t.labelTER}</label>
            <input id="fund-ter-{index}" type="number" bind:value={fund.ter} step="0.01" min="0" max="5" />
          </div>
          <button class="quitar" aria-label={t.deleteLabel} onclick={() => removeFund(index)}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
              <path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
            </svg>
          </button>
        </div>
      {/each}

      {#if totalWeight !== 100}
        <p class="aviso">{t.validationWarning(totalWeight)}</p>
      {/if}
    </section>

    <section class="panel">
      <h2>{t.simTitle}</h2>
      <div class="casillas">
        <div class="casilla">
          <label for="initial-capital">{t.labelCapital}</label>
          <input id="initial-capital" type="number" bind:value={initialCapital} />
        </div>
        <div class="casilla">
          <label for="monthly-contribution">{t.labelMonthly}</label>
          <input id="monthly-contribution" type="number" bind:value={monthlyAportation} />
        </div>
        <div class="casilla">
          <label for="annual-return">{t.labelReturn}</label>
          <input id="annual-return" type="number" bind:value={annualReturn} />
        </div>
        <div class="casilla">
          <label for="simulation-years">{t.labelYears}</label>
          <input id="simulation-years" type="number" bind:value={years} />
        </div>
        <div class="casilla">
          <label for="active-ter">{t.labelActiveTer}</label>
          <input id="active-ter" type="number" bind:value={activeTer} min="0" max="5" step="0.05" />
        </div>
      </div>
    </section>

    <section class="resultado">
      <h2>{t.terResultTitle}</h2>
      <p class="grande">{porciento(weightedTer)}</p>
      <p class="suave">{t.terResultDesc}</p>

      <div class="parte">
        <h2>{t.savingsTitle}</h2>
        <p class="ahorro">+{simulationResult.savings.toLocaleString(numLocale)} €</p>
        <div class="desglose">
          <div>
            <span>{t.rowPassive(porciento(weightedTer))}</span>
            <span>{simulationResult.finalPassive.toLocaleString(numLocale)} €</span>
          </div>
          <div>
            <span>{t.rowActive(porciento(activeTer))}</span>
            <span>{simulationResult.finalActive.toLocaleString(numLocale)} €</span>
          </div>
          <div>
            <span>{t.rowFees}</span>
            <span>{simulationResult.feesActive.toLocaleString(numLocale)} €</span>
          </div>
        </div>
      </div>
    </section>
  </div>
</MarcoHerramienta>

<style>
  .fila {
    grid-template-columns: 1fr 1fr auto;
  }

  .nombre {
    grid-column: 1 / -1;
  }

  .ahorro {
    margin-top: 0.4rem;
    font-family: var(--fuente-titular);
    font-stretch: 75%;
    font-size: var(--titulo-l);
    font-weight: 700;
    line-height: 1;
    font-variant-numeric: tabular-nums;
  }

  @media (min-width: 640px) {
    .fila {
      grid-template-columns: minmax(0, 1fr) 6rem 6rem auto;
    }

    .nombre {
      grid-column: auto;
    }
  }
</style>
