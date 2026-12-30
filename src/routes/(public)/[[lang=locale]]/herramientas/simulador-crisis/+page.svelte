<script lang="ts">
  import { mesesHastaRecuperar } from '$lib/crisis';
  import { page } from '$app/state';
  import MarcoHerramienta from '$lib/components/publico/MarcoHerramienta.svelte';
  import type { Locales } from '$lib/i18n/i18n-types';

  // El idioma sale de la URL (lo resuelve el layout del grupo), no del store
  // global: así el HTML prerenderizado de /en/... sale de verdad en inglés.
  let { data }: { data: { relatedReading: import('$lib/seo/related-reading').ReadingItem[] } } = $props();
  const lang = $derived((page.data.locale ?? 'es') as Locales);

  const metaTitle = $derived(lang === 'en'
    ? 'Stock Market Crash Simulator | CoreBalance'
    : 'Simulador de Crisis Bursátil | CoreBalance'
  );
  const metaDesc = $derived(lang === 'en'
    ? 'Simulate how a crash like 2000, 2008 or 2020 would hit your portfolio, and how many months it would take to recover — with and without contributions.'
    : 'Simula gratis cuánto caería tu cartera en una crisis como la de 2000, 2008 o 2020 y estima cuántos meses tardarías en recuperarte, con y sin aportaciones mensuales.'
  );

  const t = $derived(lang === 'en' ? {
    miga: 'Crash Simulator',
    title: 'Stock Market Crash Simulator',
    subtitle: 'See what a historic crash would do to your portfolio today — and how long recovery would take if you keep contributing versus doing nothing.',
    panelTitle: '1. Your Scenario',
    labelCapital: 'Current Capital (€)',
    labelMonthly: 'Monthly Contribution (€)',
    labelReturn: 'Est. Annual Return (%)',
    labelDrop: 'Market Drop (%)',
    scenariosTitle: 'Historic scenarios',
    customLabel: 'Or set a custom drop',
    scenarios: [
      { name: 'DotCom (2000)', drop: 49, desc: 'The tech bubble deflated slowly: the fall stretched over more than two years instead of arriving as a single shock.' },
      { name: 'Lehman (2008)', drop: 56, desc: 'The global financial crisis. The deepest drawdown of the modern era for a diversified equity portfolio.' },
      { name: 'COVID-19 (2020)', drop: 34, desc: 'The fastest crash in history: roughly a third of the market\'s value gone in a few weeks.' }
    ],
    resultTitle: 'Value After the Drop',
    resultDesc: (loss: string) => `Unrealized loss: −${loss} €`,
    recoveryTitle: '2. Estimated Recovery',
    recoveryNote: (capital: string) => `Recovery means getting back to your initial ${capital} €. Monthly compounding at your expected return.`,
    rowNoDca: 'Without contributions:',
    rowWithDca: (dca: string) => `Contributing ${dca} €/month:`,
    rowSaved: 'Time saved by contributing:',
    months: (m: number) => `${m} ${m === 1 ? 'month' : 'months'}`,
    approxYears: (y: string) => `≈ ${y} yrs`,
    never: 'Never',
    overCentury: 'Over 100 years',
    eduTitle: 'Why simulate a crash before living through one',
    eduP1: 'The point of this simulator is not to predict the next crisis or to time the market — nobody can do that reliably. It is behavioral preparation: investors who have already seen, in cold numbers, what a −50% does to their portfolio are far less likely to panic-sell when it happens for real. Deciding today, calmly, what you will do when your portfolio is deep in the red is one of the cheapest insurances a passive investor can buy.',
    eduP2: 'If the number you see after the drop makes you feel sick, that is useful information: your asset allocation may be more aggressive than your real risk tolerance, and it is much better to fix that now than in the middle of a crash.',
    historyTitle: 'What markets actually did in 2000, 2008 and 2020',
    historyP: 'These are rough, approximate figures for global/US equities — the exact numbers depend on the index, the currency and whether you count dividends:',
    historyItems: [
      { strong: 'DotCom (2000):', text: 'a drop of roughly half the market\'s value, unfolding over about two to three years. Getting back to the previous peak took several more years — one of the longest recoveries on record.' },
      { strong: 'Lehman (2008):', text: 'a peak-to-trough fall of over half in around a year and a half. Recovery took on the order of four to six years, faster for investors who kept buying on the way down.' },
      { strong: 'COVID-19 (2020):', text: 'about a third of the market\'s value lost in a few weeks — and recovered within months, the fastest round trip in modern history.' }
    ],
    historyNote: 'The pattern behind all three, approximately: the deeper and slower the fall, the longer the recovery — but broad, diversified indices have always recovered eventually, while many individual companies never did.',
    q1Title: 'Should I sell if the market drops 40%?',
    q1P: 'The evidence from passive investing says no: selling after a crash converts a temporary paper loss into a permanent real one, and historically the market\'s strongest days tend to cluster right after its worst ones — missing them destroys long-term returns. The boring, evidence-backed plan is to hold your positions, keep your monthly contributions running, and rebalance back to your target allocation. This is general education about how broad indices have behaved historically, not financial advice or a personalized recommendation.',
    q2Title: 'Does it make sense to keep contributing during a crash?',
    q2P: 'Mathematically, yes — and the simulator above shows it. Contributions made during a drawdown buy at depressed prices, so every euro invested then buys more shares. That is exactly why the "with contributions" recovery is months or years shorter than the "without" one. The hard part is not the math but the behavior: automating your monthly contribution is the simplest way to make sure you actually do it when headlines are terrifying.',
    q3Title: 'How long does the stock market take to recover from a crash?',
    q3P: 'There is no fixed answer: historically it has ranged from a few months (2020) to several years (2000, 2008), and those figures are approximate and index-dependent. What you can control is the variables in this simulator — your contribution rate and your allocation. A portfolio you keep feeding recovers on your schedule, not only on the market\'s.',
    ctaTitle: 'Ready to prepare your portfolio before the next crash?',
    ctaDesc: 'Use CoreBalance\'s free calculator to set your target allocation and rebalance with new contributions — locally and 100% privately.',
    ctaBtn: 'Go to calculator'
  } : {
    miga: 'Simulador de Crisis',
    title: 'Simulador de crisis bursátil',
    subtitle: 'Comprueba qué le haría a tu cartera un crash histórico hoy — y cuánto tardarías en recuperarte si sigues aportando frente a no hacer nada.',
    panelTitle: '1. Tu Escenario',
    labelCapital: 'Capital Actual (€)',
    labelMonthly: 'Aportación Mensual (€)',
    labelReturn: 'Rentabilidad Anual Est. (%)',
    labelDrop: 'Caída del Mercado (%)',
    scenariosTitle: 'Escenarios históricos',
    customLabel: 'O ajusta una caída personalizada',
    scenarios: [
      { name: 'DotCom (2000)', drop: 49, desc: 'La burbuja tecnológica se desinfló despacio: la caída se prolongó más de dos años en lugar de llegar como un shock único.' },
      { name: 'Lehman (2008)', drop: 56, desc: 'La crisis financiera global. El drawdown más profundo de la era moderna para una cartera de acciones diversificada.' },
      { name: 'COVID-19 (2020)', drop: 34, desc: 'El crash más rápido de la historia: aproximadamente un tercio del valor del mercado desapareció en unas semanas.' }
    ],
    resultTitle: 'Valor Tras la Caída',
    resultDesc: (loss: string) => `Pérdida latente: −${loss} €`,
    recoveryTitle: '2. Recuperación estimada',
    recoveryNote: (capital: string) => `Recuperarse significa volver a tus ${capital} € iniciales. Capitalización mensual a tu rentabilidad esperada.`,
    rowNoDca: 'Sin aportaciones:',
    rowWithDca: (dca: string) => `Aportando ${dca} €/mes:`,
    rowSaved: 'Tiempo ahorrado por aportar:',
    months: (m: number) => `${m} ${m === 1 ? 'mes' : 'meses'}`,
    approxYears: (y: string) => `≈ ${y} años`,
    never: 'Nunca',
    overCentury: 'Más de 100 años',
    eduTitle: 'Por qué simular una crisis antes de vivirla',
    eduP1: 'El objetivo de este simulador no es predecir la próxima crisis ni hacer market timing — nadie puede hacerlo de forma fiable. Es preparación conductual: el inversor que ya ha visto, en números fríos, lo que un −50% le hace a su cartera tiene muchas menos papeletas de vender presa del pánico cuando ocurra de verdad. Decidir hoy, con calma, qué harás cuando tu cartera esté en rojo profundo es uno de los seguros más baratos que puede comprar un inversor pasivo.',
    eduP2: 'Si la cifra que ves tras la caída te revuelve el estómago, esa es información útil: tu asignación de activos puede ser más agresiva que tu tolerancia real al riesgo, y es mucho mejor corregirlo ahora que en mitad de un crash.',
    historyTitle: 'Qué hicieron realmente los mercados en 2000, 2008 y 2020',
    historyP: 'Estas cifras son aproximadas y orientativas para renta variable global/estadounidense — los números exactos dependen del índice, la divisa y de si cuentas dividendos:',
    historyItems: [
      { strong: 'DotCom (2000):', text: 'una caída de aproximadamente la mitad del valor del mercado, desarrollada durante unos dos o tres años. Volver al máximo anterior llevó varios años más — una de las recuperaciones más largas registradas.' },
      { strong: 'Lehman (2008):', text: 'una caída de máximo a mínimo de más de la mitad en alrededor de año y medio. La recuperación llevó del orden de cuatro a seis años, más rápida para quien siguió comprando durante la bajada.' },
      { strong: 'COVID-19 (2020):', text: 'alrededor de un tercio del valor del mercado perdido en unas semanas — y recuperado en cuestión de meses, la ida y vuelta más rápida de la historia moderna.' }
    ],
    historyNote: 'El patrón que hay detrás de las tres, aproximadamente: cuanto más profunda y lenta la caída, más larga la recuperación — pero los índices amplios y diversificados siempre han acabado recuperándose, mientras que muchas empresas individuales nunca lo hicieron.',
    q1Title: '¿Debería vender si la bolsa cae un 40%?',
    q1P: 'La evidencia de la inversión pasiva dice que no: vender tras un crash convierte una pérdida temporal sobre el papel en una pérdida real y permanente, e históricamente los mejores días de bolsa tienden a concentrarse justo después de los peores — perdérselos destroza la rentabilidad a largo plazo. El plan aburrido y respaldado por la evidencia es mantener las posiciones, seguir con las aportaciones mensuales y rebalancear hacia tu asignación objetivo. Esto es divulgación sobre cómo se han comportado históricamente los índices amplios, no asesoramiento financiero ni una recomendación personalizada.',
    q2Title: '¿Tiene sentido seguir aportando durante una caída?',
    q2P: 'Matemáticamente, sí — y el simulador de arriba lo demuestra. Las aportaciones hechas durante un drawdown compran a precios deprimidos, así que cada euro invertido entonces compra más participaciones. Justo por eso la recuperación "con aportaciones" es meses o años más corta que la de "sin aportaciones". Lo difícil no son las matemáticas sino la conducta: automatizar la aportación mensual es la forma más sencilla de asegurarte de que la haces cuando los titulares dan miedo.',
    q3Title: '¿Cuánto tarda la bolsa en recuperarse de un crash?',
    q3P: 'No hay una respuesta fija: históricamente ha oscilado entre unos meses (2020) y varios años (2000, 2008), y esas cifras son aproximadas y dependen del índice. Lo que sí controlas son las variables de este simulador — tu ritmo de aportación y tu asignación. Una cartera que sigues alimentando se recupera a tu ritmo, no solo al del mercado.',
    ctaTitle: '¿Listo para preparar tu cartera antes del próximo crash?',
    ctaDesc: 'Usa la calculadora gratuita de CoreBalance para fijar tu asignación objetivo y rebalancear con nuevas aportaciones — de forma local y 100% privada.',
    ctaBtn: 'Ir a la calculadora'
  });

  const secciones = $derived([
    { heading: t.eduTitle, paragraphs: [t.eduP1, t.eduP2] },
    { heading: t.historyTitle, paragraphs: [t.historyP], puntos: t.historyItems, nota: t.historyNote },
    { heading: t.q1Title, paragraphs: [t.q1P] },
    { heading: t.q2Title, paragraphs: [t.q2P] },
    { heading: t.q3Title, paragraphs: [t.q3P] }
  ]);

  // --- Estado del simulador (standalone: sin store del dashboard) ---
  let initialCapital = $state(10000);
  let dropPercent = $state(40);
  let monthlyDca = $state(300);
  let annualReturn = $state(7);

  const capitalAfterDrop = $derived((initialCapital || 0) * (1 - dropPercent / 100));
  const lossAmount = $derived((initialCapital || 0) - capitalAfterDrop);

  const stats = $derived.by(() => {
    const supuesto = {
      capital: Math.max(0, initialCapital || 0),
      caida: dropPercent,
      aportacion: Math.max(0, monthlyDca || 0),
      rentabilidad: annualReturn || 0,
    };
    const monthsNoDca = mesesHastaRecuperar({ ...supuesto, aportacion: 0 });
    const monthsWithDca = mesesHastaRecuperar(supuesto);
    const timeSaved = monthsNoDca === null || monthsWithDca === null ? null : monthsNoDca - monthsWithDca;
    return { monthsNoDca, monthsWithDca, timeSaved };
  });

  const numLocale = $derived(lang === 'es' ? 'es-ES' : 'en-US');

  function fmt(n: number): string {
    return Math.round(n).toLocaleString(numLocale);
  }

  function fmtRecovery(months: number | null): string {
    if (months === null) return t.never;
    if (months > 1200) return t.overCentury;
    // Por debajo de año y medio el paréntesis no ayuda, y salía «≈ 1 años».
    if (months < 18) return t.months(months);
    const years = Number((months / 12).toFixed(1)).toLocaleString(numLocale);
    return `${t.months(months)} (${t.approxYears(years)})`;
  }
</script>

<MarcoHerramienta
  {lang}
  og="crisis"
  {metaTitle}
  {metaDesc}
  miga={t.miga}
  titulo={t.title}
  entradilla={t.subtitle}
  {secciones}
  cierre={{ titulo: t.ctaTitle, texto: t.ctaDesc, boton: t.ctaBtn }}
  lecturas={data.relatedReading}
>
  <div class="calculadora">
    <section class="panel">
      <h2>{t.panelTitle}</h2>
      <div class="casillas">
        <div class="casilla">
          <label for="initial-capital">{t.labelCapital}</label>
          <input id="initial-capital" type="number" bind:value={initialCapital} min="0" step="500" />
        </div>
        <div class="casilla">
          <label for="monthly-dca">{t.labelMonthly}</label>
          <input id="monthly-dca" type="number" bind:value={monthlyDca} min="0" step="50" />
        </div>
        <div class="casilla">
          <label for="annual-return">{t.labelReturn}</label>
          <input id="annual-return" type="number" bind:value={annualReturn} min="0" max="20" step="0.5" />
        </div>
      </div>

      <p class="rotulo">{t.scenariosTitle}</p>
      <div class="escenarios">
        {#each t.scenarios as scenario}
          <button class="se-invierte" aria-pressed={dropPercent === scenario.drop} onclick={() => (dropPercent = scenario.drop)}>
            {scenario.name} (−{scenario.drop}%)
          </button>
        {/each}
      </div>

      {#each t.scenarios as scenario}
        {#if dropPercent === scenario.drop}
          <p class="pista"><strong>{scenario.name}</strong> {scenario.desc}</p>
        {/if}
      {/each}

      <div class="casilla caida">
        <div>
          <label for="drop-range">{t.customLabel}</label>
          <span>−{dropPercent}%</span>
        </div>
        <input id="drop-range" type="range" min="10" max="70" step="1" bind:value={dropPercent} />
      </div>
    </section>

    <section class="resultado">
      <h2>{t.resultTitle}</h2>
      <p class="grande">{fmt(capitalAfterDrop)} €</p>
      <p><strong>{t.resultDesc(fmt(lossAmount))}</strong></p>

      <div class="parte">
        <h2>{t.recoveryTitle}</h2>
        <div class="desglose recovery-breakdown">
          <div>
            <span>{t.rowNoDca}</span>
            <span>{fmtRecovery(stats.monthsNoDca)}</span>
          </div>
          <div>
            <span>{t.rowWithDca(fmt(monthlyDca || 0))}</span>
            <span class="value-recovery">{fmtRecovery(stats.monthsWithDca)}</span>
          </div>
          <div>
            <span>{t.rowSaved}</span>
            <span class="value-recovery">{stats.timeSaved === null ? '—' : t.months(stats.timeSaved)}</span>
          </div>
        </div>
        <p class="suave nota">{t.recoveryNote(fmt(initialCapital || 0))}</p>
      </div>
    </section>
  </div>
</MarcoHerramienta>

<style>
  .rotulo {
    margin: 2rem 0 0.75rem;
    font-size: var(--texto-m);
    font-weight: 600;
    color: var(--text-secondary);
  }

  .escenarios {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
  }

  .escenarios button {
    padding: 0.7rem 1.1rem;
    border: 1px solid var(--border-strong);
    border-radius: var(--radio-m);
    background: none;
    color: var(--text-primary);
    font-size: var(--texto-m);
    font-weight: 700;
    cursor: pointer;
  }

  .escenarios button:hover {
    background: var(--bg-card-hover);
  }

  .escenarios button[aria-pressed='true'] {
    border-color: var(--text-primary);
    background: var(--text-primary);
    color: var(--bg-primary);
  }

  .pista strong {
    color: var(--text-primary);
  }

  .caida {
    gap: 0.75rem;
    margin-top: 2rem;
  }

  .caida div {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
  }

  .caida span {
    font-size: var(--texto-l);
    font-weight: 700;
    font-variant-numeric: tabular-nums;
  }

  input[type='range'] {
    width: 100%;
    height: 1.5rem;
    accent-color: var(--accent-blue);
    touch-action: pan-y pinch-zoom;
  }

  .nota {
    padding-top: 0.9rem;
    border-top: 1px solid var(--tinta-suave);
    font-size: var(--texto-m);
  }
</style>
