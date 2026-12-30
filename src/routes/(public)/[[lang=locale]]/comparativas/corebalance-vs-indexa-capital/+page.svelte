<script lang="ts">
  import MarcoComparativa from '$lib/components/publico/MarcoComparativa.svelte';
  import { page } from '$app/state';
  import SeoHead from '$lib/components/seo/SeoHead.svelte';
  import { pageOgImage } from '$lib/seo/og';
  import { link } from '$lib/i18n/link';
  import { alternates, SITE_URL, localizePath, absoluteUrl } from '$lib/i18n/routing';
  import type { Locales } from '$lib/i18n/i18n-types';
  let { data }: { data: { relatedReading: import('$lib/seo/related-reading').ReadingItem[] } } = $props();

  const lang = $derived((page.data.locale ?? 'es') as Locales);
  let isEs = $derived(lang === 'es');
  const canonical = $derived(alternates(page.url.pathname, lang).canonical);
  const homeUrl = $derived(absoluteUrl(localizePath('/', lang)));

  // Metadatos
  const metaTitle = $derived(isEs 
    ? 'CoreBalance vs Indexa Capital | Comparativa Completa' 
    : 'CoreBalance vs Indexa Capital | Complete Comparison'
  );
  const metaDesc = $derived(isEs 
    ? 'Comparativa detallada entre CoreBalance y el robo-advisor Indexa Capital. Analizamos comisiones, flexibilidad, control y privacidad de tus inversiones.' 
    : 'Detailed comparison between CoreBalance and the robo-advisor Indexa Capital. We analyze commissions, flexibility, control, and privacy of your investments.'
  );

  // Esquema JSON-LD
  const schemaData = $derived({
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        "itemListElement": [
          {
            "@type": "ListItem",
            "position": 1,
            "name": isEs ? "Inicio" : "Home",
            "item": homeUrl
          },
          {
            "@type": "ListItem",
            "position": 2,
            "name": isEs ? "Comparativas" : "Comparisons",
            "item": absoluteUrl(localizePath('/comparativas', lang))
          },
          {
            "@type": "ListItem",
            "position": 3,
            "name": "vs Indexa Capital",
            "item": canonical
          }
        ]
      },
      {
        "@type": "Article",
        "headline": metaTitle,
        "description": metaDesc,
        "image": `${SITE_URL}${pageOgImage('vs-indexa-capital', lang)}`,
        "inLanguage": lang,
        "author": {
          "@type": "Organization",
          "name": "CoreBalance"
        },
        "publisher": {
          "@type": "Organization",
          "name": "CoreBalance",
          "logo": {
            "@type": "ImageObject",
            "url": `${SITE_URL}/logo.png`
          }
        },
        "mainEntityOfPage": canonical
      }
    ]
  });

  const intros = $derived([
    {
      nombre: 'CoreBalance',
      lema: isEs
        ? 'Control total e independencia sin comisiones de intermediación'
        : 'Total control and independence without intermediary fees',
      texto: isEs
        ? 'Una calculadora web gratuita e interactiva diseñada para inversores independientes (DIY). Te permite rebalancear carteras propias en cualquier banco o bróker, optimizando aportaciones y manteniendo tu absoluta privacidad local.'
        : 'A free and interactive web calculator designed for DIY investors. It allows you to rebalance your own portfolios at any bank or broker, optimizing contributions and maintaining absolute local privacy.'
    },
    {
      nombre: 'Indexa Capital',
      lema: isEs
        ? 'El gestor automatizado (Robo-advisor) líder en España'
        : 'The leading automated manager (Robo-advisor) in Spain',
      texto: isEs
        ? 'Un servicio financiero regulado que delega la gestión completa de tu cartera. Seleccionan tus fondos indexados, realizan compras y rebalancean de forma automática a cambio de cobrar una comisión de gestión adicional sobre tu capital.'
        : 'A regulated financial service that delegates the full management of your portfolio. They select your index funds, make purchases, and rebalance automatically in exchange for an additional management fee on your capital.'
    }
  ]);

  const tabla = $derived({
    titulo: isEs ? 'Comparativa de Costes y Flexibilidad' : 'Cost & Flexibility Comparison',
    rival: 'Indexa Capital',
    filas: [
      [
        isEs ? 'Gestión y Rebalanceo' : 'Management & Rebalancing',
        isEs ? 'Manual guiado (tú ejecutas las órdenes)' : 'Guided manual (you execute orders)',
        isEs
          ? '100% Automático (delegado en su plataforma)'
          : '100% Automatic (delegated to their platform)'
      ],
      [
        isEs ? 'Comisión de Gestión Adicional' : 'Additional Management Fee',
        isEs ? '0% (Completamente gratuito)' : '0% (Completely free)',
        isEs
          ? '0,38 % anual entre 10.000 y 100.000 € (0,52 % con menos de 2.000 €; baja con más capital), más alrededor de un 0,10 % de custodia'
          : '0.38% a year between €10,000 and €100,000 (0.52% below €2,000; lower for larger balances), plus about 0.10% for custody'
      ],
      [
        isEs ? 'Flexibilidad de Fondos' : 'Fund Flexibility',
        isEs ? 'Total (puedes elegir cualquier fondo o ETF)' : 'Total (you choose any fund or ETF)',
        isEs
          ? 'Limitada (perfiles cerrados con fondos preelegidos)'
          : 'Limited (closed profiles with pre-selected funds)'
      ],
      [
        isEs ? 'Custodia y Banco Origen' : 'Custody & Broker Choice',
        isEs ? 'Cualquiera (MyInvestor, DeGiro, R4, etc.)' : 'Any (MyInvestor, DeGiro, R4, etc.)',
        isEs ? 'Restringida (Banco Inversis o Cecabank)' : 'Restricted (Inversis Bank or Cecabank)'
      ],
      [
        isEs ? 'Privacidad y Registro' : 'Privacy & Registration',
        isEs ? 'Sin registro (datos locales en tu navegador)' : 'No registration (local browser data)',
        isEs ? 'Requerido (KYC completo, DNI y datos fiscales)' : 'Required (full KYC, ID, and tax data)'
      ],
      [
        isEs ? 'Capital Mínimo' : 'Minimum Capital',
        isEs ? 'Desde 0 €' : 'From 0 €',
        isEs ? 'Desde 1.000 € en carteras de fondos' : 'From €1,000 for fund portfolios'
      ],
      [
        isEs ? 'Visión completa de tu patrimonio' : 'Complete view of your wealth',
        isEs
          ? 'Fondos + acciones + cuentas remuneradas y depósitos, aunque estén en varios brokers y divisas'
          : 'Funds + stocks + interest-bearing accounts and deposits, even across several brokers and currencies',
        isEs ? 'Solo la cartera que custodia' : 'Only the portfolio it custodies'
      ]
    ]
  });

  const caso = $derived({
    titulo: isEs ? 'El Impacto a Largo Plazo de las Comisiones' : 'The Long-Term Impact of Fees',
    texto: isEs
      ? 'Lo que pagarías a Indexa Capital en 10 años por gestión y custodia si tu capital no cambiara, con sus tarifas de diciembre de 2026 (IVA incluido). Con CoreBalance suponemos que compras los fondos en un banco que no cobra custodia.'
      : 'What you would pay Indexa Capital over 10 years for management and custody if your balance stayed the same, at its December 2026 rates (VAT included). For CoreBalance we assume you buy the funds at a bank that charges no custody.'
  });

  const costes = [
    ['10.000 €', '~48 €', '~480 €'],
    ['50.000 €', '~240 €', '~2.400 €'],
    ['100.000 €', '~450 €', '~4.500 €']
  ];

  const elecciones = $derived([
    {
      titulo: isEs ? 'Elige CoreBalance si buscas:' : 'Choose CoreBalance if you want:',
      razones: [
        [
          isEs ? 'Ahorro en comisiones:' : 'Fee savings:',
          isEs
            ? 'Al gestionar tú mismo la cartera en bancos sin comisiones de custodia (ej. MyInvestor), ahorras la comisión del gestor automatizado.'
            : 'By managing the portfolio yourself in custody-free banks (e.g. MyInvestor), you save the robo-advisor fee.'
        ],
        [
          isEs ? 'Libertad de activos:' : 'Asset freedom:',
          isEs
            ? 'Puedes combinar fondos indexados de Vanguard, Fidelity o Amundi e incorporar ETFs a tu gusto.'
            : 'You can combine Vanguard, Fidelity, or Amundi index funds and add ETFs to your liking.'
        ],
        [
          isEs ? 'Privacidad absoluta:' : 'Absolute privacy:',
          isEs
            ? 'Ideal si prefieres no compartir tus saldos financieros ni tu DNI en internet.'
            : 'Ideal if you prefer not to share your financial balances or ID card over the internet.'
        ]
      ]
    },
    {
      titulo: isEs ? 'Elige Indexa Capital si buscas:' : 'Choose Indexa Capital if you want:',
      razones: [
        [
          isEs ? 'Comodidad total (Manos libres):' : 'Total convenience (Hands-free):',
          isEs
            ? 'Solo transfieres dinero de tu cuenta bancaria y ellos se encargan de comprar y rebalancear automáticamente sin que intervengas.'
            : 'Just transfer money from your bank account and they handle buying and rebalancing automatically without your intervention.'
        ],
        [
          isEs ? 'Gestión de planes de pensiones:' : 'Pension plan management:',
          isEs
            ? 'Automatización no solo en fondos, sino también en planes de pensiones indexados.'
            : 'Automation not only in index funds, but also in index pension plans.'
        ],
        [
          isEs ? 'Perfilado de riesgo inicial:' : 'Initial risk profiling:',
          isEs
            ? 'Test automatizado que decide tu cartera óptima si no sabes cómo elegir tu asignación de activos.'
            : 'An automated test that decides your optimal portfolio if you do not know how to choose your asset allocation.'
        ]
      ]
    }
  ]);

  const preguntas = $derived([
    [
      isEs
        ? '¿Es fácil replicar la cartera de Indexa Capital?'
        : 'Is it easy to replicate Indexa Capital\'s portfolio?',
      isEs
        ? 'Sí. Indexa Capital publica la composición de sus carteras en su web. Puedes configurarla idénticamente en CoreBalance y comprar esos fondos en MyInvestor o cualquier comercializadora para ahorrarte la comisión de gestión.'
        : 'Yes. Indexa Capital publishes their portfolio allocations. You can replicate them identically in CoreBalance and buy those funds through MyInvestor or any other broker to save the management fee.'
    ],
    [
      isEs
        ? '¿Vale la pena gestionar la cartera a mano?'
        : 'Is it worth managing the portfolio manually?',
      isEs
        ? 'Si aportas de forma periódica una vez al mes, realizar las compras te llevará menos de 5 minutos utilizando los cálculos de CoreBalance. Para la mayoría de los inversores, ahorrar miles de euros a largo plazo compensa este pequeño esfuerzo mensual.'
        : 'If you invest monthly, making the purchases takes less than 5 minutes using CoreBalance calculations. For most investors, saving thousands of euros over the long term outweighs this small monthly effort.'
    ]
  ]);

  const cierre = $derived({
    titulo: isEs
      ? 'Toma las riendas de tu inversión de forma privada'
      : 'Take control of your investments privately',
    texto: isEs
      ? 'Utiliza CoreBalance gratis para calcular tus rebalanceos y mantén todo tu capital invertido sin pagar comisiones de gestión.'
      : 'Use CoreBalance for free to calculate your rebalancing and keep all your capital invested without paying management fees.',
    boton: isEs ? 'Probar CoreBalance Gratis' : 'Try CoreBalance Free'
  });
</script>

<SeoHead
  title={metaTitle}
  description={metaDesc}
  path={page.url.pathname}
  {lang}
  image={pageOgImage('vs-indexa-capital', lang)}
  ogType="article"
  jsonLd={schemaData}
/>

<MarcoComparativa
  titulo="CoreBalance vs Indexa Capital"
  entradilla={isEs
    ? '¿Delegación automática a cambio de comisiones adicionales o gestión independiente de tus propios fondos de forma gratuita y 100% privada?'
    : 'Automatic delegation in exchange for additional fees or independent management of your own funds for free and 100% privately?'}
  miga="vs Indexa Capital"
  {intros}
  {tabla}
  {caso}
  {elecciones}
  {preguntas}
  {cierre}
  lectura={data.relatedReading}
>
  <div class="tabla">
    <table>
      <thead>
        <tr>
          <th>{isEs ? 'Capital Invertido' : 'Invested Capital'}</th>
          <th>{isEs ? 'Coste Anual (Indexa Capital)' : 'Annual Fee (Indexa Capital)'}</th>
          <th>{isEs ? 'Comisiones en 10 años (Indexa Capital)' : 'Fees in 10 Years (Indexa Capital)'}</th>
          <th>{isEs ? 'Coste en CoreBalance' : 'Cost in CoreBalance'}</th>
        </tr>
      </thead>
      <tbody>
        {#each costes as [capital, anual, decada] (capital)}
          <tr>
            <td>{capital}</td>
            <td>{anual}</td>
            <td>{decada}</td>
            <td class="gratis">0 €</td>
          </tr>
        {/each}
      </tbody>
    </table>
  </div>
  <p class="nota">
    * {isEs ? 'Nota: la simulación no incluye el coste de los fondos (TER), que se paga en los dos casos: en Indexa es de media un 0,096 % anual y en tu cartera depende de los que elijas. Fuente: ' : 'Note: the simulation leaves out the cost of the funds (TER), which you pay either way: it averages 0.096% a year at Indexa, and in your own portfolio it depends on the ones you pick. Source: '}<a href="https://support.indexacapital.com/es/esp/comisiones-indexa" target="_blank" rel="noopener noreferrer">{isEs ? 'tarifas de Indexa Capital' : 'Indexa Capital rates (in Spanish)'}</a>.
    {isEs ? 'Puedes estimar cuánto te cuesta el TER de tus fondos con nuestra ' : 'You can estimate what your funds\' TER costs you with our '}<a href={$link('/herramientas/calculadora-ter')}>{isEs ? 'calculadora de TER' : 'TER calculator'}</a>.
  </p>
</MarcoComparativa>

<style>
  td {
    white-space: nowrap;
  }

  .gratis {
    font-weight: 700;
    color: var(--text-primary);
  }

  .nota {
    max-width: 42rem;
    margin: 1.25rem 0 0;
    font-size: var(--texto-m);
    line-height: 1.6;
    color: var(--text-muted);
  }

  .nota a {
    color: var(--accent-blue-ink);
    text-underline-offset: 0.2em;
  }
</style>
