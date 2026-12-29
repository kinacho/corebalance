<script lang="ts">
  import LandingNavBar from '$lib/components/landing/LandingNavBar.svelte';
  import LandingFooter from '$lib/components/landing/LandingFooter.svelte';
  import RelatedReading from '$lib/components/blog/RelatedReading.svelte';
  import { goto } from '$app/navigation';
  import { page } from '$app/stores';
  import SeoHead from '$lib/components/seo/SeoHead.svelte';
  import { pageOgImage } from '$lib/seo/og';
  import { link } from '$lib/i18n/link';
  import { alternates, SITE_URL, localizePath, absoluteUrl } from '$lib/i18n/routing';
  import type { Locales } from '$lib/i18n/i18n-types';
  let { data }: { data: { relatedReading: import('$lib/seo/related-reading').ReadingItem[] } } = $props();

  const lang = $derived(($page.data.locale ?? 'es') as Locales);
  let isEs = $derived(lang === 'es');
  const canonical = $derived(alternates($page.url.pathname, lang).canonical);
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
</script>

<SeoHead
  title={metaTitle}
  description={metaDesc}
  path={$page.url.pathname}
  {lang}
  image={pageOgImage('vs-indexa-capital', lang)}
  ogType="article"
  jsonLd={schemaData}
/>

<div class="compare-page">
  <div class="background-mesh"></div>

  <LandingNavBar onStart={() => goto($link('/'))} />

  <main class="compare-container">
    <!-- Breadcrumb visual -->
    <nav class="breadcrumb" aria-label="Breadcrumb">
      <a href={$link('/')}>{isEs ? 'Inicio' : 'Home'}</a>
      <span class="separator">/</span>
      <a href={$link('/comparativas')}>{isEs ? 'Comparativas' : 'Comparisons'}</a>
      <span class="separator">/</span>
      <span class="current">vs Indexa Capital</span>
    </nav>

    <header class="compare-header">
      <span class="category-badge">{isEs ? 'Comparativa de Herramientas' : 'Tool Comparison'}</span>
      <h1 class="gradient-text">CoreBalance vs <br class="mobile-break">Indexa Capital</h1>
      <p class="subtitle">
        {isEs 
          ? '¿Delegación automática a cambio de comisiones adicionales o gestión independiente de tus propios fondos de forma gratuita y 100% privada?' 
          : 'Automatic delegation in exchange for additional fees or independent management of your own funds for free and 100% privately?'}
      </p>
    </header>

    <!-- Sección de Introducción Rápida -->
    <section class="intro-section">
      <div class="intro-grid">
        <div class="intro-card corebalance-intro">
          <h3>CoreBalance</h3>
          <p class="tagline">{isEs ? 'Control total e independencia sin comisiones de intermediación' : 'Total control and independence without intermediary fees'}</p>
          <p class="description">
            {isEs 
              ? 'Una calculadora web gratuita e interactiva diseñada para inversores independientes (DIY). Te permite rebalancear carteras propias en cualquier banco o bróker, optimizando aportaciones y manteniendo tu absoluta privacidad local.' 
              : 'A free and interactive web calculator designed for DIY investors. It allows you to rebalance your own portfolios at any bank or broker, optimizing contributions and maintaining absolute local privacy.'}
          </p>
        </div>
        <div class="intro-card indexa-intro">
          <h3>Indexa Capital</h3>
          <p class="tagline">{isEs ? 'El gestor automatizado (Robo-advisor) líder en España' : 'The leading automated manager (Robo-advisor) in Spain'}</p>
          <p class="description">
            {isEs 
              ? 'Un servicio financiero regulado que delega la gestión completa de tu cartera. Seleccionan tus fondos indexados, realizan compras y rebalancean de forma automática a cambio de cobrar una comisión de gestión adicional sobre tu capital.' 
              : 'A regulated financial service that delegates the full management of your portfolio. They select your index funds, make purchases, and rebalance automatically in exchange for an additional management fee on your capital.'}
          </p>
        </div>
      </div>
    </section>

    <!-- Tabla Comparativa -->
    <section class="table-section">
      <h2>{isEs ? 'Comparativa de Costes y Flexibilidad' : 'Cost & Flexibility Comparison'}</h2>
      <div class="table-wrapper">
        <table>
          <thead>
            <tr>
              <th>{isEs ? 'Característica' : 'Feature'}</th>
              <th class="highlight-col">CoreBalance</th>
              <th>Indexa Capital</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td class="feature-title">{isEs ? 'Gestión y Rebalanceo' : 'Management & Rebalancing'}</td>
              <td class="highlight-col">{isEs ? 'Manual guiado (tú ejecutas las órdenes)' : 'Guided manual (you execute orders)'}</td>
              <td>{isEs ? '100% Automático (delegado en su plataforma)' : '100% Automatic (delegated to their platform)'}</td>
            </tr>
            <tr>
              <td class="feature-title">{isEs ? 'Comisión de Gestión Adicional' : 'Additional Management Fee'}</td>
              <td class="highlight-col"><strong>{isEs ? '0% (Completamente gratuito)' : '0% (Completely free)'}</strong></td>
              <td>{isEs ? '0,38 % anual entre 10.000 y 100.000 € (0,52 % con menos de 2.000 €; baja con más capital), más alrededor de un 0,10 % de custodia' : '0.38% a year between €10,000 and €100,000 (0.52% below €2,000; lower for larger balances), plus about 0.10% for custody'}</td>
            </tr>
            <tr>
              <td class="feature-title">{isEs ? 'Flexibilidad de Fondos' : 'Fund Flexibility'}</td>
              <td class="highlight-col">{isEs ? 'Total (puedes elegir cualquier fondo o ETF)' : 'Total (you choose any fund or ETF)'}</td>
              <td>{isEs ? 'Limitada (perfiles cerrados con fondos preelegidos)' : 'Limited (closed profiles with pre-selected funds)'}</td>
            </tr>
            <tr>
              <td class="feature-title">{isEs ? 'Custodia y Banco Origen' : 'Custody & Broker Choice'}</td>
              <td class="highlight-col">{isEs ? 'Cualquiera (MyInvestor, DeGiro, R4, etc.)' : 'Any (MyInvestor, DeGiro, R4, etc.)'}</td>
              <td>{isEs ? 'Restringida (Banco Inversis o Cecabank)' : 'Restricted (Inversis Bank or Cecabank)'}</td>
            </tr>
            <tr>
              <td class="feature-title">{isEs ? 'Privacidad y Registro' : 'Privacy & Registration'}</td>
              <td class="highlight-col">{isEs ? 'Sin registro (datos locales en tu navegador)' : 'No registration (local browser data)'}</td>
              <td>{isEs ? 'Requerido (KYC completo, DNI y datos fiscales)' : 'Required (full KYC, ID, and tax data)'}</td>
            </tr>
            <tr>
              <td class="feature-title">{isEs ? 'Capital Mínimo' : 'Minimum Capital'}</td>
              <td class="highlight-col">{isEs ? 'Desde 0 €' : 'From 0 €'}</td>
              <td>{isEs ? 'Desde 1.000 € en carteras de fondos' : 'From €1,000 for fund portfolios'}</td>
            </tr>
            <tr>
              <td class="feature-title">{isEs ? 'Visión completa de tu patrimonio' : 'Complete view of your wealth'}</td>
              <td class="highlight-col">{isEs ? 'Fondos + acciones + cuentas remuneradas y depósitos, aunque estén en varios brokers y divisas' : 'Funds + stocks + interest-bearing accounts and deposits, even across several brokers and currencies'}</td>
              <td>{isEs ? 'Solo la cartera que custodia' : 'Only the portfolio it custodies'}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <!-- Caso de estudio / Cost comparison study -->
    <section class="case-study-section">
      <h2>{isEs ? 'El Impacto a Largo Plazo de las Comisiones' : 'The Long-Term Impact of Fees'}</h2>
      <p class="section-desc">
        {isEs 
          ? 'Lo que pagarías a Indexa Capital en 10 años por gestión y custodia si tu capital no cambiara, con sus tarifas de diciembre de 2026 (IVA incluido). Con CoreBalance suponemos que compras los fondos en un banco que no cobra custodia.'
          : 'What you would pay Indexa Capital over 10 years for management and custody if your balance stayed the same, at its December 2026 rates (VAT included). For CoreBalance we assume you buy the funds at a bank that charges no custody.'}
      </p>
      <div class="table-wrapper">
        <table>
          <thead>
            <tr>
              <th>{isEs ? 'Capital Invertido' : 'Invested Capital'}</th>
              <th>{isEs ? 'Coste Anual (Indexa Capital)' : 'Annual Fee (Indexa Capital)'}</th>
              <th>{isEs ? 'Comisiones en 10 años (Indexa Capital)' : 'Fees in 10 Years (Indexa Capital)'}</th>
              <th class="highlight-col">{isEs ? 'Coste en CoreBalance' : 'Cost in CoreBalance'}</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>10.000 €</td>
              <td>~48 €</td>
              <td>~480 €</td>
              <td class="highlight-col"><strong>0 €</strong></td>
            </tr>
            <tr>
              <td>50.000 €</td>
              <td>~240 €</td>
              <td>~2.400 €</td>
              <td class="highlight-col"><strong>0 €</strong></td>
            </tr>
            <tr>
              <td>100.000 €</td>
              <td>~450 €</td>
              <td>~4.500 €</td>
              <td class="highlight-col"><strong>0 €</strong></td>
            </tr>
          </tbody>
        </table>
      </div>
      <p class="note" style="margin-top: 1rem; font-size: 0.9rem; color: var(--text-muted); text-align: center;">
        * {isEs ? 'Nota: la simulación no incluye el coste de los fondos (TER), que se paga en los dos casos: en Indexa es de media un 0,096 % anual y en tu cartera depende de los que elijas. Fuente: ' : 'Note: the simulation leaves out the cost of the funds (TER), which you pay either way: it averages 0.096% a year at Indexa, and in your own portfolio it depends on the ones you pick. Source: '}<a href="https://support.indexacapital.com/es/esp/comisiones-indexa" target="_blank" rel="noopener noreferrer">{isEs ? 'tarifas de Indexa Capital' : 'Indexa Capital rates (in Spanish)'}</a>.
        {isEs ? 'Puedes estimar cuánto te cuesta el TER de tus fondos con nuestra ' : 'You can estimate what your funds\' TER costs you with our '}<a href={$link('/herramientas/calculadora-ter')}>{isEs ? 'calculadora de TER' : 'TER calculator'}</a>.
      </p>
    </section>

    <!-- Detalle de Pros y Contras -->
    <section class="details-section">
      <h2>{isEs ? 'Pros y Contras: ¿Cuál te conviene más?' : 'Pros & Cons: Which suits you best?'}</h2>
      <div class="details-grid">
        <div class="details-card">
          <h3 class="pros-title">{isEs ? 'Elige CoreBalance si buscas:' : 'Choose CoreBalance if you want:'}</h3>
          <ul>
            <li>
              <svg class="check-icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
                <path fill-rule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clip-rule="evenodd" />
              </svg>
              <span><strong>{isEs ? 'Ahorro en comisiones:' : 'Fee savings:'}</strong> {isEs ? 'Al gestionar tú mismo la cartera en bancos sin comisiones de custodia (ej. MyInvestor), ahorras la comisión del gestor automatizado.' : 'By managing the portfolio yourself in custody-free banks (e.g. MyInvestor), you save the robo-advisor fee.'}</span>
            </li>
            <li>
              <svg class="check-icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
                <path fill-rule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clip-rule="evenodd" />
              </svg>
              <span><strong>{isEs ? 'Libertad de activos:' : 'Asset freedom:'}</strong> {isEs ? 'Puedes combinar fondos indexados de Vanguard, Fidelity o Amundi e incorporar ETFs a tu gusto.' : 'You can combine Vanguard, Fidelity, or Amundi index funds and add ETFs to your liking.'}</span>
            </li>
            <li>
              <svg class="check-icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
                <path fill-rule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clip-rule="evenodd" />
              </svg>
              <span><strong>{isEs ? 'Privacidad absoluta:' : 'Absolute privacy:'}</strong> {isEs ? 'Ideal si prefieres no compartir tus saldos financieros ni tu DNI en internet.' : 'Ideal if you prefer not to share your financial balances or ID card over the internet.'}</span>
            </li>
          </ul>
        </div>
        <div class="details-card">
          <h3 class="cons-title">{isEs ? 'Elige Indexa Capital si buscas:' : 'Choose Indexa Capital if you want:'}</h3>
          <ul>
            <li>
              <svg class="check-icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
                <path fill-rule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clip-rule="evenodd" />
              </svg>
              <span><strong>{isEs ? 'Comodidad total (Manos libres):' : 'Total convenience (Hands-free):'}</strong> {isEs ? 'Solo transfieres dinero de tu cuenta bancaria y ellos se encargan de comprar y rebalancear automáticamente sin que intervengas.' : 'Just transfer money from your bank account and they handle buying and rebalancing automatically without your intervention.'}</span>
            </li>
            <li>
              <svg class="check-icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
                <path fill-rule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clip-rule="evenodd" />
              </svg>
              <span><strong>{isEs ? 'Gestión de planes de pensiones:' : 'Pension plan management:'}</strong> {isEs ? 'Automatización no solo en fondos, sino también en planes de pensiones indexados.' : 'Automation not only in index funds, but also in index pension plans.'}</span>
            </li>
            <li>
              <svg class="check-icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
                <path fill-rule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clip-rule="evenodd" />
              </svg>
              <span><strong>{isEs ? 'Perfilado de riesgo inicial:' : 'Initial risk profiling:'}</strong> {isEs ? 'Test automatizado que decide tu cartera óptima si no sabes cómo elegir tu asignación de activos.' : 'An automated test that decides your optimal portfolio if you do not know how to choose your asset allocation.'}</span>
            </li>
          </ul>
        </div>
      </div>
    </section>

    <!-- Sección de Preguntas Frecuentes (FAQ) -->
    <section class="faq-section">
      <h2>{isEs ? 'Preguntas Frecuentes' : 'Frequently Asked Questions'}</h2>
      <div class="faq-grid">
        <div class="faq-item">
          <h4>{isEs ? '¿Es fácil replicar la cartera de Indexa Capital?' : 'Is it easy to replicate Indexa Capital\'s portfolio?'}</h4>
          <p>{isEs 
            ? 'Sí. Indexa Capital publica la composición de sus carteras en su web. Puedes configurarla idénticamente en CoreBalance y comprar esos fondos en MyInvestor o cualquier comercializadora para ahorrarte la comisión de gestión.' 
            : 'Yes. Indexa Capital publishes their portfolio allocations. You can replicate them identically in CoreBalance and buy those funds through MyInvestor or any other broker to save the management fee.'}</p>
        </div>
        <div class="faq-item">
          <h4>{isEs ? '¿Vale la pena gestionar la cartera a mano?' : 'Is it worth managing the portfolio manually?'}</h4>
          <p>{isEs 
            ? 'Si aportas de forma periódica una vez al mes, realizar las compras te llevará menos de 5 minutos utilizando los cálculos de CoreBalance. Para la mayoría de los inversores, ahorrar miles de euros a largo plazo compensa este pequeño esfuerzo mensual.' 
            : 'If you invest monthly, making the purchases takes less than 5 minutes using CoreBalance calculations. For most investors, saving thousands of euros over the long term outweighs this small monthly effort.'}</p>
        </div>
      </div>
    </section>

    <!-- Conclusión y CTA -->
    <section class="conclusion-cta">
      <div class="cta-inner">
        <h2>{isEs ? 'Toma las riendas de tu inversión de forma privada' : 'Take control of your investments privately'}</h2>
        <p>{isEs 
          ? 'Utiliza CoreBalance gratis para calcular tus rebalanceos y mantén todo tu capital invertido sin pagar comisiones de gestión.' 
          : 'Use CoreBalance for free to calculate your rebalancing and keep all your capital invested without paying management fees.'}</p>
        <button class="btn-primary" onclick={() => goto($link('/'))}>{isEs ? 'Probar CoreBalance Gratis' : 'Try CoreBalance Free'}</button>
      </div>
    </section>

    <!-- Otras comparativas -->
    <section class="other-comparisons" aria-labelledby="other-comparisons-title">
      <h2 id="other-comparisons-title">{isEs ? 'Otras comparativas' : 'Other comparisons'}</h2>
      <ul>
        <li><a href={$link('/comparativas/corebalance-vs-portfolio-performance')}>CoreBalance vs Portfolio Performance</a></li>
        <li><a href={$link('/comparativas/corebalance-vs-excel')}>{isEs ? 'CoreBalance vs Excel y Google Sheets' : 'CoreBalance vs Excel & Google Sheets'}</a></li>
        <li><a href={$link('/comparativas/corebalance-vs-justetf')}>CoreBalance vs JustETF</a></li>
        <li><a href={$link('/comparativas/corebalance-vs-ghostfolio')}>CoreBalance vs Ghostfolio</a></li>
      </ul>
    </section>
  </main>

  <RelatedReading items={data.relatedReading} {lang} />

  <LandingFooter />
</div>

<style>
  .compare-page {
    background: var(--bg-primary);
    color: var(--text-primary);
    min-height: 100vh;
    position: relative;
    overflow-x: hidden;
  }

  .compare-container {
    max-width: 1000px;
    margin: 0 auto;
    padding: 140px 1.5rem 80px;
  }

  .breadcrumb {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    font-size: 0.85rem;
    color: var(--text-muted);
    margin-bottom: 2rem;
    justify-content: center;
  }

  .breadcrumb a {
    color: var(--accent-blue-ink);
    text-decoration: none;
    font-weight: 500;
  }

  .breadcrumb a:hover {
    text-decoration: underline;
  }

  .breadcrumb .separator {
    color: var(--text-faint);
  }

  .breadcrumb .current {
    color: var(--text-secondary);
  }

  .compare-header {
    text-align: center;
    margin-bottom: 4rem;
  }

  .category-badge {
    font-size: 0.8rem;
    font-weight: 700;
    text-transform: uppercase;
    color: var(--accent-blue-ink);
    background: rgba(59, 130, 246, 0.1);
    padding: 0.35rem 0.85rem;
    border-radius: 9999px;
    letter-spacing: 0.05em;
    display: inline-block;
    margin-bottom: 1.5rem;
  }

  .gradient-text {
    font-size: 3.2rem;
    font-weight: 800;
    line-height: 1.15;
    margin-bottom: 1.5rem;
    letter-spacing: -0.03em;
    background: linear-gradient(135deg, var(--text-primary) 40%, var(--accent-violet-ink) 100%);
    -webkit-background-clip: text;
    background-clip: text;
    -webkit-text-fill-color: transparent;
  }

  @media (max-width: 768px) {
    .gradient-text {
      font-size: 2.25rem;
    }
    .mobile-break {
      display: none;
    }
  }

  .subtitle {
    color: var(--text-muted);
    font-size: 1.2rem;
    max-width: 700px;
    margin: 0 auto;
    line-height: 1.6;
  }

  .intro-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 2rem;
    margin-bottom: 4rem;
  }

  @media (max-width: 768px) {
    .intro-grid {
      grid-template-columns: 1fr;
      gap: 1.5rem;
    }
  }

  .intro-card {
    background: var(--bg-card);
    border: 1px solid var(--border-subtle);
    border-radius: 24px;
    padding: 2.5rem;
    backdrop-filter: blur(12px);
    -webkit-backdrop-filter: blur(12px);
  }

  .corebalance-intro {
    background: linear-gradient(135deg, rgba(59, 130, 246, 0.06) 0%, rgba(139, 92, 246, 0.03) 100%);
    border-color: rgba(59, 130, 246, 0.15);
  }

  .intro-card h3 {
    font-size: 1.6rem;
    font-weight: 800;
    margin-top: 0;
    margin-bottom: 0.5rem;
  }

  .tagline {
    color: var(--accent-blue-ink);
    font-weight: 600;
    font-size: 0.95rem;
    margin-bottom: 1.5rem;
  }

  .corebalance-intro .tagline {
    color: var(--accent-blue-ink);
  }

  .description {
    font-size: 1rem;
    line-height: 1.6;
    color: var(--text-secondary);
    margin: 0;
  }

  /* Tabla styling */
  .table-section {
    margin-bottom: 5rem;
  }

  .table-section h2 {
    font-size: 2rem;
    font-weight: 800;
    margin-bottom: 2rem;
    text-align: center;
  }

  .table-wrapper {
    overflow-x: auto;
    border: 1px solid var(--border-subtle);
    border-radius: 20px;
    background: rgba(255, 255, 255, 0.01);
  }

  table {
    width: 100%;
    border-collapse: collapse;
    text-align: left;
    min-width: 600px;
  }

  th, td {
    padding: 1.25rem 1.5rem;
    border-bottom: 1px solid var(--border-subtle);
    font-size: 1rem;
  }

  th {
    background: var(--bg-card);
    font-weight: 700;
    color: var(--text-primary);
  }

  .highlight-col {
    background: rgba(59, 130, 246, 0.04);
    font-weight: 600;
    color: var(--text-primary);
  }

  tr:last-child td {
    border-bottom: none;
  }

  .feature-title {
    font-weight: 600;
    color: var(--text-primary);
  }

  /* Caso de estudio */
  .case-study-section {
    margin-bottom: 5rem;
  }

  .case-study-section h2 {
    font-size: 2rem;
    font-weight: 800;
    margin-bottom: 0.5rem;
    text-align: center;
  }

  .section-desc {
    color: var(--text-muted);
    text-align: center;
    margin-bottom: 2.5rem;
    font-size: 1.1rem;
  }

  /* Pros y contras cards */
  .details-section {
    margin-bottom: 5rem;
  }

  .details-section h2 {
    font-size: 2rem;
    font-weight: 800;
    margin-bottom: 2.5rem;
    text-align: center;
  }

  .details-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 2rem;
  }

  @media (max-width: 768px) {
    .details-grid {
      grid-template-columns: 1fr;
      gap: 1.5rem;
    }
  }

  .details-card {
    background: var(--bg-card);
    border: 1px solid var(--border-subtle);
    border-radius: 20px;
    padding: 2.5rem;
  }

  .pros-title {
    color: var(--state-positive);
    font-size: 1.3rem;
    font-weight: 700;
    margin-top: 0;
    margin-bottom: 1.5rem;
  }

  .cons-title {
    color: var(--state-negative);
    font-size: 1.3rem;
    font-weight: 700;
    margin-top: 0;
    margin-bottom: 1.5rem;
  }

  .details-card ul {
    list-style: none;
    padding: 0;
    margin: 0;
  }

  .details-card li {
    display: flex;
    align-items: flex-start;
    gap: 0.75rem;
    margin-bottom: 1.25rem;
    line-height: 1.6;
    color: var(--text-secondary);
    font-size: 0.95rem;
  }

  .check-icon {
    width: 20px;
    height: 20px;
    flex-shrink: 0;
    margin-top: 2px;
    color: var(--accent-blue-ink);
  }

  /* FAQ section */
  .faq-section {
    margin-bottom: 5rem;
  }

  .faq-section h2 {
    font-size: 2rem;
    font-weight: 800;
    margin-bottom: 2.5rem;
    text-align: center;
  }

  .faq-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 2.5rem;
  }

  @media (max-width: 768px) {
    .faq-grid {
      grid-template-columns: 1fr;
      gap: 1.5rem;
    }
  }

  .faq-item h4 {
    font-size: 1.15rem;
    font-weight: 700;
    margin-top: 0;
    margin-bottom: 0.75rem;
    color: var(--text-primary);
  }

  .faq-item p {
    color: var(--text-secondary);
    line-height: 1.6;
    margin: 0;
  }

  /* CTA final */
  .conclusion-cta {
    background: linear-gradient(135deg, rgba(139, 92, 246, 0.1) 0%, rgba(59, 130, 246, 0.05) 100%);
    border: 1px solid rgba(139, 92, 246, 0.2);
    border-radius: 24px;
    padding: 3.5rem 2rem;
    text-align: center;
    position: relative;
    overflow: hidden;
  }

  .cta-inner {
    position: relative;
    z-index: 2;
    max-width: 600px;
    margin: 0 auto;
  }

  .conclusion-cta h2 {
    font-size: 2rem;
    font-weight: 800;
    margin-top: 0;
    margin-bottom: 1rem;
    letter-spacing: -0.02em;
  }

  .conclusion-cta p {
    color: var(--text-secondary);
    line-height: 1.6;
    margin-bottom: 2rem;
    font-size: 1.05rem;
  }

  .btn-primary {
    background: var(--accent-blue);
    color: var(--text-on-accent);
    border: none;
    padding: 0.85rem 2rem;
    border-radius: 12px;
    font-weight: 700;
    font-size: 1rem;
    cursor: pointer;
    box-shadow: 0 4px 15px rgba(59, 130, 246, 0.2);
    transition: all 0.2s ease;
  }

  .btn-primary:hover {
    filter: brightness(1.1);
    transform: translateY(-1px);
    box-shadow: 0 6px 20px rgba(59, 130, 246, 0.35);
  }

  .btn-primary:active {
    transform: scale(0.98);
  }
  /* Enlace contextual de la nota de costes */
  .note a {
    color: var(--accent-blue-ink);
    font-weight: 600;
    text-decoration: none;
  }

  .note a:hover {
    text-decoration: underline;
  }

  /* Otras comparativas */
  .other-comparisons {
    margin-top: 3rem;
  }

  .other-comparisons h2 {
    font-size: 1.4rem;
    font-weight: 800;
    letter-spacing: -0.02em;
    margin: 0 0 1.25rem;
  }

  .other-comparisons ul {
    list-style: none;
    padding: 0;
    margin: 0;
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
    gap: 1rem;
  }

  .other-comparisons a {
    display: block;
    padding: 1rem 1.25rem;
    border-radius: 16px;
    border: 1px solid var(--border-subtle);
    background: var(--bg-card);
    color: var(--text-primary);
    font-weight: 600;
    font-size: 0.95rem;
    text-decoration: none;
    transition: all 0.25s cubic-bezier(0.4, 0, 0.2, 1);
  }

  .other-comparisons a:hover {
    transform: translateY(-3px);
    border-color: rgba(59, 130, 246, 0.28);
    background: var(--bg-card);
  }
</style>
