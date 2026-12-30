<script lang="ts">
  import { LL } from '$lib/i18n/i18n-svelte';
  import { page } from '$app/state';
  import MarcoHerramienta from '$lib/components/publico/MarcoHerramienta.svelte';
  import type { Locales } from '$lib/i18n/i18n-types';

  // El idioma sale de la URL (lo resuelve el layout del grupo), no del store
  // global: así el HTML prerenderizado de /en/... sale de verdad en inglés.
  let { data }: { data: { relatedReading: import('$lib/seo/related-reading').ReadingItem[] } } = $props();
  const lang = $derived((page.data.locale ?? 'es') as Locales);

  const metaTitle = $derived(lang === 'en'
    ? 'Is It Time to Rebalance Your Portfolio? | CoreBalance'
    : 'Checklist: ¿Es hora de rebalancear tu cartera? | CoreBalance'
  );
  const metaDesc = $derived(lang === 'en'
    ? "Discover if it's time to adjust your funds or ETFs with our interactive portfolio rebalancing quiz."
    : 'Descubre si ha llegado el momento de ajustar tus fondos o ETFs con nuestro cuestionario interactivo de rebalanceo de cartera.'
  );

  const t = $derived(lang === 'en' ? {
    miga: 'Rebalancing Checklist',
    title: 'Is It Time to Rebalance?',
    subtitle: 'Answer these 4 quick questions and get a personalized recommendation on the health of your asset allocation.',
    stepIndicator: (n: number) => `Question ${n} of 4`,
    back: 'Back',
    tipLabel: 'Key tip:',
    goToCalc: 'Open the portfolio manager',
    restart: 'Restart Quiz',
    steps: [
      {
        title: '1. How long has it been since your last rebalance?',
        desc: 'Time helps avoid overtrading due to temporary market impulses.',
        options: [
          { label: 'Less than 6 months', value: 'less_6' },
          { label: 'Between 6 and 12 months', value: 'between_6_12' },
          { label: 'More than 12 months or never done it', value: 'more_12' }
        ]
      },
      {
        title: '2. What is the observed drift in your main assets?',
        desc: 'Compare your current percentages against your target asset allocation.',
        options: [
          { label: 'Low drift (less than 3%)', value: 'drift_low' },
          { label: 'Moderate drift (between 3% and 5%)', value: 'drift_medium' },
          { label: 'High drift (more than 5%)', value: 'drift_high' }
        ]
      },
      {
        title: '3. Are you planning to make new contributions soon?',
        desc: 'Cash flow is the most efficient method to balance small and medium-sized portfolios.',
        options: [
          { label: 'Yes, I contribute monthly or periodically', value: 'aport_yes' },
          { label: 'No, all my capital is already fully invested', value: 'aport_no' }
        ]
      },
      {
        title: '4. What type of assets make up your portfolio?',
        desc: 'The investment vehicle determines the tax implications and transaction costs of adjustments.',
        options: [
          { label: 'Traditional index funds (transferable in Spain)', value: 'type_funds' },
          { label: 'ETFs or individual listed stocks', value: 'type_etfs' }
        ]
      }
    ],
    verdicts: {
      by_time: {
        title: 'Rebalancing recommended: over a year without reviewing',
        desc: 'Your drift is small, but more than 12 months have passed since your last rebalance (or you have never done one). The calendar rule for passive investors is to review your allocation at least once a year: check your real weights and steer your next contributions towards whatever has fallen behind, without selling anything.',
        tip: 'Set a fixed annual date (e.g. every January) and let CoreBalance calculate the exact contribution that brings you back to your target allocation.'
      },
      no_rebalance: {
        title: 'Rebalancing is not necessary',
        desc: 'Your portfolio is very stable. Current deviations are insignificant and trading them would only generate unnecessary costs. Keep contributing normally and check again in a few months.',
        tip: 'Keeping your hands still when there are no deviations is one of the virtues of the best passive investors.'
      },
      by_contribution: {
        title: 'Rebalancing recommended via contribution',
        desc: 'Your portfolio has a slight drift, but by making periodic monthly purchases you can easily fix it. Direct all your available savings towards the underweighted funds.',
        tip: 'Use CoreBalance to calculate the exact contribution and balance your portfolio without selling any asset or paying taxes.'
      },
      by_transfer: {
        title: 'Rebalancing recommended via fund transfer (Tax-free)',
        desc: 'Your assets have drifted noticeably from your original plan. Using index funds in Spain, we recommend ordering a partial transfer from the overweighted fund to the underweighted one. This move is free and not subject to capital gains tax.',
        tip: 'Check in CoreBalance the exact amount in euros to transfer to return to your original asset allocation to the cent.'
      },
      by_sell_buy: {
        title: 'Rebalancing recommended via sell/buy (Watch fees)',
        desc: 'Your drift is significant and your capital is in ETFs. Without the fund transfer rule, you\'ll need to sell part of your winning ETFs (paying taxes on realized gains) to buy the lagging ETFs.',
        tip: 'Group your trades into a single session to minimize the impact of your broker\'s buy/sell commissions.'
      }
    }
  } : {
    miga: 'Checklist de Rebalanceo',
    title: '¿Es hora de rebalancear?',
    subtitle: 'Responde a estas 4 preguntas rápidas y obtén una recomendación personalizada sobre la salud de tu asignación de activos.',
    stepIndicator: (n: number) => `Pregunta ${n} de 4`,
    back: 'Atrás',
    tipLabel: 'Consejo clave:',
    goToCalc: 'Abrir la calculadora de cartera',
    restart: 'Reiniciar Cuestionario',
    steps: [
      {
        title: '1. ¿Cuánto tiempo ha pasado desde tu último rebalanceo?',
        desc: 'El tiempo ayuda a evitar que operes en exceso por impulsos temporales del mercado.',
        options: [
          { label: 'Menos de 6 meses', value: 'less_6' },
          { label: 'Entre 6 y 12 meses', value: 'between_6_12' },
          { label: 'Más de 12 meses o nunca lo he hecho', value: 'more_12' }
        ]
      },
      {
        title: '2. ¿Cuál es la desviación observada en tus activos principales?',
        desc: 'Compara tus porcentajes actuales frente a tu asset allocation objetivo.',
        options: [
          { label: 'Desviación baja (menos del 3%)', value: 'drift_low' },
          { label: 'Desviación moderada (entre 3% y 5%)', value: 'drift_medium' },
          { label: 'Desviación alta (más del 5%)', value: 'drift_high' }
        ]
      },
      {
        title: '3. ¿Planeas realizar nuevas aportaciones de dinero en breve?',
        desc: 'El flujo de ahorro es el método más eficiente para equilibrar carteras pequeñas y medianas.',
        options: [
          { label: 'Sí, aporto de forma mensual o periódica', value: 'aport_yes' },
          { label: 'No, todo mi capital ya está invertido por completo', value: 'aport_no' }
        ]
      },
      {
        title: '4. ¿Qué tipo de activos componen principalmente tu cartera?',
        desc: 'El vehículo de inversión determina la fiscalidad y los costes operacionales de los ajustes.',
        options: [
          { label: 'Fondos indexados tradicionales (traspasables en España)', value: 'type_funds' },
          { label: 'ETFs o acciones individuales cotizadas', value: 'type_etfs' }
        ]
      }
    ],
    verdicts: {
      by_time: {
        title: 'Rebalanceo recomendado: más de un año sin revisar',
        desc: 'Tu desviación es pequeña, pero han pasado más de 12 meses desde tu último rebalanceo (o nunca lo has hecho). La regla de calendario del inversor pasivo es revisar la asignación al menos una vez al año: comprueba tus pesos reales y dirige tus próximas aportaciones hacia lo que se haya quedado rezagado, sin vender nada.',
        tip: 'Fija una fecha anual (por ejemplo cada enero) y deja que CoreBalance calcule la aportación exacta que te devuelve a tu asignación objetivo.'
      },
      no_rebalance: {
        title: 'No es necesario rebalancear',
        desc: 'Tu cartera está muy estable. Las desviaciones actuales son insignificantes y operarlas solo te generaría costes innecesarios. Sigue aportando con normalidad y vuelve a chequear en unos meses.',
        tip: 'Mantener las manos quietas cuando no hay desvíos es una de las virtudes de los mejores inversores pasivos.'
      },
      by_contribution: {
        title: 'Rebalanceo recomendado por aportación',
        desc: 'Tu cartera tiene un ligero desvío, pero al realizar compras mensuales periódicas puedes solucionarlo fácilmente. Dirige tu ahorro disponible íntegramente hacia los fondos que se han quedado infraponderados.',
        tip: 'Usa CoreBalance para calcular la aportación exacta y equilibrar tu cartera sin vender ningún activo ni pagar impuestos.'
      },
      by_transfer: {
        title: 'Rebalanceo recomendado por traspaso (Exento Fiscal)',
        desc: 'Tus activos se han desviado notablemente de tu plan original. Al utilizar fondos indexados en España, te recomendamos ordenar un traspaso parcial desde el fondo sobreponderado hacia el infraponderado. Este movimiento es gratuito y no tributa ante Hacienda.',
        tip: 'Consulta en CoreBalance el importe exacto en euros a traspasar para volver a tu asset allocation original al céntimo.'
      },
      by_sell_buy: {
        title: 'Rebalanceo recomendado por venta/compra (Vigila comisiones)',
        desc: 'Tu desvío es significativo y tu capital está en ETFs. Al no disfrutar de la regla del traspaso, deberás vender una parte de tus ETFs ganadores (pagando impuestos por las plusvalías realizadas) para comprar los ETFs rezagados.',
        tip: 'Agrupa tus operaciones en una única sesión para minimizar el impacto de las comisiones de compraventa de tu bróker.'
      }
    }
  });

  // Estado del cuestionario
  let currentStep = $state(0);
  let timeAnswer = $state<string | null>(null);
  let driftAnswer = $state<string | null>(null);
  let aportationAnswer = $state<string | null>(null);
  let assetTypeAnswer = $state<string | null>(null);

  // Cálculo del veredicto dinámico
  let verdict = $derived.by(() => {
    if (currentStep < 4) return null;

    if (driftAnswer === 'drift_low') {
      // Regla de calendario: aunque la deriva sea baja, más de 12 meses sin
      // revisar merece al menos un rebalanceo por aportación.
      return timeAnswer === 'more_12' ? t.verdicts.by_time : t.verdicts.no_rebalance;
    }
    if (driftAnswer === 'drift_medium' && aportationAnswer === 'aport_yes') return t.verdicts.by_contribution;
    if (assetTypeAnswer === 'type_funds') return t.verdicts.by_transfer;
    return t.verdicts.by_sell_buy;
  });

  function selectOption(value: string) {
    if (currentStep === 0) timeAnswer = value;
    else if (currentStep === 1) driftAnswer = value;
    else if (currentStep === 2) aportationAnswer = value;
    else if (currentStep === 3) assetTypeAnswer = value;
    currentStep += 1;
  }

  function goBack() {
    if (currentStep > 0) currentStep -= 1;
  }

  function restart() {
    currentStep = 0;
    timeAnswer = null;
    driftAnswer = null;
    aportationAnswer = null;
    assetTypeAnswer = null;
  }
</script>

<MarcoHerramienta
  {lang}
  og="checklist"
  {metaTitle}
  {metaDesc}
  miga={t.miga}
  titulo={t.title}
  entradilla={t.subtitle}
  cierre={{ titulo: $LL.cta.title(), boton: t.goToCalc, nota: $LL.landing.cta_note() }}
  lecturas={data.relatedReading}
>
  {#if currentStep < 4}
    <div class="cuestionario">
      <div class="progreso"><div style="width: {(currentStep / 4) * 100}%"></div></div>

      <div>
        <p class="paso">{t.stepIndicator(currentStep + 1)}</p>
        <h2>{t.steps[currentStep].title}</h2>
        <p class="porque">{t.steps[currentStep].desc}</p>
      </div>

      <div class="opciones">
        {#each t.steps[currentStep].options as option}
          <button onclick={() => selectOption(option.value)}>{option.label}</button>
        {/each}
        {#if currentStep > 0}
          <button class="atras" onclick={goBack}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true">
              <path d="M19 12H5M12 19l-7-7 7-7" />
            </svg>
            {t.back}
          </button>
        {/if}
      </div>
    </div>
  {:else if verdict}
    <div class="resultado">
      <h2 class="veredicto">{verdict.title}</h2>
      <p class="detalle">{verdict.desc}</p>

      <div class="parte">
        <h3>{t.tipLabel}</h3>
        <p>{verdict.tip}</p>
      </div>

      <div class="acciones">
        <a class="se-invierte" href="/dashboard">{t.goToCalc}</a>
        <button class="se-invierte" onclick={restart}>{t.restart}</button>
      </div>
    </div>
  {/if}
</MarcoHerramienta>

<style>
  .cuestionario {
    display: grid;
    gap: 2rem;
  }

  .progreso {
    height: 4px;
    background: var(--track);
  }

  .progreso div {
    height: 100%;
    background: var(--text-primary);
    transition: width 0.3s;
  }

  p {
    margin: 0;
  }

  .paso {
    font-weight: 700;
    color: var(--text-muted);
  }

  .cuestionario h2,
  .resultado .veredicto {
    margin: 0.5rem 0 0.9rem;
    font-family: var(--fuente-titular);
    font-stretch: 75%;
    font-size: clamp(1.9rem, 3.2vw, 2.7rem);
    font-weight: 700;
    line-height: 1.04;
    letter-spacing: -0.02em;
    text-wrap: balance;
  }

  .porque {
    line-height: 1.6;
    color: var(--text-secondary);
  }

  .opciones {
    display: grid;
    gap: 0.75rem;
    align-content: start;
  }

  .opciones button {
    padding: 1.15rem 1.25rem;
    border: 1px solid var(--border-strong);
    border-radius: var(--radio-m);
    background: var(--bg-card);
    color: var(--text-primary);
    font-weight: 600;
    text-align: left;
    cursor: pointer;
  }

  .opciones button:hover {
    border-color: var(--text-primary);
    background: var(--bg-card-hover);
  }

  .opciones .atras {
    display: flex;
    align-items: center;
    justify-self: start;
    gap: 0.5rem;
    padding: 0.75rem 0;
    border: 0;
    background: none;
    color: var(--text-muted);
  }

  .opciones .atras:hover {
    background: none;
    color: var(--text-primary);
  }

  .resultado :is(p, .veredicto) {
    max-width: 46rem;
  }

  .detalle {
    font-size: var(--texto-l);
  }

  h3 {
    margin: 0 0 0.3rem;
    font-weight: 700;
  }

  .acciones {
    display: flex;
    flex-wrap: wrap;
    gap: 0.75rem;
    margin-top: 2rem;
  }

  .acciones > * {
    padding: 0.9rem 1.6rem;
    border: 2px solid var(--tinta);
    border-radius: var(--radio-full);
    font-weight: 700;
    line-height: 1.2;
    text-decoration: none;
    cursor: pointer;
  }

  .acciones a {
    background: var(--tinta);
    color: var(--papel);
  }

  .acciones a:hover {
    border-color: var(--accent-blue);
    background: var(--accent-blue);
    color: var(--text-on-accent);
  }

  .acciones button {
    background: none;
    color: var(--tinta);
  }

  .acciones button:hover {
    text-decoration: underline;
    text-underline-offset: 0.25em;
  }

  @media (min-width: 1024px) {
    .cuestionario {
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 2.5rem 4rem;
      min-height: 21rem;
      align-content: start;
    }

    .progreso {
      grid-column: 1 / -1;
    }
  }
</style>
