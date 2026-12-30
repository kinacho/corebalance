<script lang="ts">
  import LandingNavBar from '$lib/components/landing/LandingNavBar.svelte';
  import LandingFooter from '$lib/components/landing/LandingFooter.svelte';
  import CabeceraPagina from '$lib/components/publico/CabeceraPagina.svelte';
  import { goto } from '$app/navigation';
  import { page } from '$app/state';
  import SeoHead from '$lib/components/seo/SeoHead.svelte';
  import { pageOgImage } from '$lib/seo/og';
  import { link } from '$lib/i18n/link';
  import { alternates, SITE_URL, localizePath, absoluteUrl } from '$lib/i18n/routing';
  import type { Locales } from '$lib/i18n/i18n-types';

  const lang = $derived((page.data.locale ?? 'es') as Locales);
  let isEs = $derived(lang === 'es');
  const canonical = $derived(alternates(page.url.pathname, lang).canonical);

  const metaTitle = $derived(
    isEs
      ? 'CoreBalance frente a otras herramientas de cartera | Comparativas'
      : 'CoreBalance versus other portfolio tools | Comparisons'
  );
  const metaDesc = $derived(
    isEs
      ? 'CoreBalance frente a Excel, Indexa Capital, Portfolio Performance, JustETF y Ghostfolio: qué hace mejor cada uno y cuándo no somos la opción.'
      : 'CoreBalance versus Excel, Indexa Capital, Portfolio Performance, JustETF and Ghostfolio: what each does better, and when we are not the choice.'
  );

  const comparisons = $derived([
    {
      path: '/comparativas/corebalance-vs-excel',
      rival: isEs ? 'Excel / Google Sheets' : 'Excel / Google Sheets',
      kind: isEs ? 'Hoja de cálculo' : 'Spreadsheet',
      body: isEs
        ? 'La hoja de cálculo gana en flexibilidad absoluta: puedes modelar cualquier cosa. Pierde en que hay que mantenerla, las fórmulas de precios se rompen cuando cambia la fuente de datos y un error de referencia no avisa.'
        : 'A spreadsheet wins on sheer flexibility: you can model anything. It loses because you have to maintain it, price formulas break when the data source changes, and a bad cell reference never warns you.',
      verdict: isEs ? 'Elige Excel si quieres control total del modelo' : 'Pick Excel if you want total control of the model'
    },
    {
      path: '/comparativas/corebalance-vs-indexa-capital',
      rival: 'Indexa Capital',
      kind: isEs ? 'Robo-advisor' : 'Robo-advisor',
      body: isEs
        ? 'Un robo-advisor gestiona el dinero por ti y rebalancea solo, a cambio de una comisión anual sobre el patrimonio. CoreBalance no gestiona nada: calcula y tú ejecutas en tu bróker, así que no hay comisión de gestión, pero tampoco piloto automático.'
        : 'A robo-advisor manages the money for you and rebalances on its own, in exchange for an annual fee on assets. CoreBalance manages nothing: it calculates and you execute at your broker, so there is no management fee — but no autopilot either.',
      verdict: isEs ? 'Elige Indexa si prefieres delegar y no tocar nada' : 'Pick Indexa if you would rather delegate and not touch anything'
    },
    {
      path: '/comparativas/corebalance-vs-portfolio-performance',
      rival: 'Portfolio Performance',
      kind: isEs ? 'App de escritorio' : 'Desktop app',
      body: isEs
        ? 'Es probablemente el analizador de carteras más potente que existe gratis, con TIR real, contabilidad por divisas y unos informes que ninguna web iguala. El precio es la curva de aprendizaje y que vive en un escritorio, no en el móvil.'
        : 'Probably the most powerful free portfolio analyser out there, with true money-weighted returns, multi-currency accounting and reporting no web app matches. The price is the learning curve, and that it lives on a desktop rather than your phone.',
      verdict: isEs ? 'Elige Portfolio Performance si quieres análisis profundo' : 'Pick Portfolio Performance if you want deep analysis'
    },
    {
      path: '/comparativas/corebalance-vs-justetf',
      rival: 'JustETF',
      kind: isEs ? 'Buscador de ETFs' : 'ETF screener',
      body: isEs
        ? 'JustETF es el mejor sitio de Europa para encontrar un ETF: filtros por réplica, domicilio, tamaño y coste. Su seguimiento de carteras es secundario y la parte buena está tras un plan de pago.'
        : 'JustETF is the best place in Europe to find an ETF: filters by replication method, domicile, size and cost. Its portfolio tracking is secondary, and the good part sits behind a paid plan.',
      verdict: isEs ? 'Elige JustETF para escoger los fondos; vuelve aquí para repartir la aportación' : 'Use JustETF to choose the funds; come back here to split the contribution'
    },
    {
      path: '/comparativas/corebalance-vs-ghostfolio',
      rival: 'Ghostfolio',
      kind: isEs ? 'Código abierto autoalojable' : 'Self-hosted open source',
      body: isEs
        ? 'Ghostfolio es el planteamiento más cercano al nuestro en filosofía: código abierto y privacidad primero. La diferencia es operativa: Ghostfolio se autoaloja, con su servidor y su base de datos, y CoreBalance no necesita instalar nada.'
        : 'Ghostfolio is the closest thing to us in philosophy: open source and privacy first. The difference is operational: Ghostfolio is self-hosted, with your own server and database, while CoreBalance needs nothing installed.',
      verdict: isEs ? 'Elige Ghostfolio si quieres tus datos en tu propio servidor' : 'Pick Ghostfolio if you want your data on your own server'
    }
  ]);

  const schemaData = $derived({
    '@context': 'https://schema.org',
    '@graph': [
      // Igual que en `/herramientas`: la miga se fue, y su marcado con ella. Describir un
      // rastro de navegación que no está en la página es marcar contenido invisible.
      {
        '@type': 'CollectionPage',
        name: metaTitle,
        description: metaDesc,
        url: canonical,
        inLanguage: lang,
        isPartOf: { '@type': 'WebSite', name: 'CoreBalance', url: SITE_URL },
        mainEntity: {
          '@type': 'ItemList',
          numberOfItems: comparisons.length,
          itemListElement: comparisons.map((item, i) => ({
            '@type': 'ListItem',
            position: i + 1,
            name: `CoreBalance vs ${item.rival}`,
            description: item.verdict,
            url: absoluteUrl(localizePath(item.path, lang))
          }))
        }
      }
    ]
  });
</script>

<SeoHead
  title={metaTitle}
  description={metaDesc}
  path={page.url.pathname}
  {lang}
  image={pageOgImage('comparativas', lang)}
  jsonLd={schemaData}
/>

<div class="hub-page">
  <LandingNavBar onStart={() => goto($link('/'))} />

  <main>
    <CabeceraPagina
      titulo={isEs ? 'CoreBalance frente a las alternativas' : 'CoreBalance versus the alternatives'}
      entradilla={isEs
        ? 'Casi ninguna de estas herramientas compite de verdad con las otras: una hoja de cálculo, un robo-advisor, un analizador de escritorio, un buscador de ETFs y un proyecto autoalojable resuelven problemas distintos que se parecen desde fuera.'
        : 'Almost none of these tools truly competes with the others: a spreadsheet, a robo-advisor, a desktop analyser, an ETF screener and a self-hosted project solve different problems that look alike from the outside.'}
    >
      <p>
        {isEs
          ? 'Estas cinco comparativas dicen dónde encaja CoreBalance y, sobre todo, cuándo no es la opción correcta. Una comparativa en la que el autor siempre gana no sirve para decidir.'
          : 'These five comparisons say where CoreBalance fits and, above all, when it is not the right choice. A comparison where the author always wins is useless for making a decision.'}
      </p>
    </CabeceraPagina>

    <ul>
      {#each comparisons as item (item.path)}
        <li>
          <a href={$link(item.path)}>
            <div>
              <h2>CoreBalance vs {item.rival}</h2>
              <p class="tipo">{item.kind}</p>
            </div>
            <div>
              <p class="veredicto">{item.verdict}</p>
              <p>{item.body}</p>
              <span class="leer">{isEs ? 'Leer la comparativa →' : 'Read the comparison →'}</span>
            </div>
          </a>
        </li>
      {/each}
    </ul>

    <section>
      <h2 class="pub-seccion">{isEs ? 'Cómo están hechas estas comparativas' : 'How these comparisons are built'}</h2>
      <div>
        <p>
          {isEs
            ? 'Cada una compara por dimensiones concretas —coste, privacidad, esfuerzo de mantenimiento, fiscalidad española, plataforma— y no por una puntuación global, porque una nota única esconde justo lo que importa: que la herramienta que gana para un inversor pierde para otro. Cuando la alternativa hace algo mejor, lo dice.'
            : 'Each one compares along concrete dimensions — cost, privacy, maintenance effort, Spanish taxation, platform — rather than an overall score, because a single grade hides exactly what matters: the tool that wins for one investor loses for another. Where the alternative does something better, it says so.'}
        </p>
        <a class="pub-boton se-invierte" href={$link('/')}>{isEs ? 'Probar CoreBalance gratis' : 'Try CoreBalance free'}</a>
      </div>
    </section>
  </main>

  <LandingFooter />
</div>

<style>
  .hub-page {
    min-height: 100vh;
    background: var(--bg-primary);
    color: var(--text-primary);
  }

  main {
    max-width: 1320px;
    margin: 0 auto;
    padding: 7.5rem 1.5rem 5rem;
  }

  p {
    max-width: 42rem;
    margin: 0;
    line-height: 1.6;
    color: var(--text-secondary);
  }

  ul {
    list-style: none;
    margin: 0;
    padding: 0;
  }

  li a {
    display: grid;
    gap: 1.25rem;
    padding: 1.75rem 0 2.25rem;
    border-top: 2px solid var(--text-primary);
    color: var(--text-primary);
    text-decoration: none;
  }

  h2:not(.pub-seccion),
  .veredicto {
    font-family: var(--fuente-titular);
    font-stretch: 75%;
    font-weight: 700;
    letter-spacing: -0.02em;
    color: var(--text-primary);
  }

  h2:not(.pub-seccion) {
    margin: 0 0 0.5rem;
    font-size: var(--titulo-m);
    line-height: 1.02;
  }

  .tipo {
    color: var(--text-muted);
  }

  .veredicto {
    margin-bottom: 0.75rem;
    font-size: var(--titulo-s);
    line-height: 1.15;
  }

  .leer {
    display: inline-block;
    margin-top: 1rem;
    font-weight: 700;
    text-decoration: underline transparent;
    text-underline-offset: 0.25em;
  }

  a:hover .leer {
    text-decoration-color: currentColor;
  }

  section {
    display: grid;
    gap: 1.5rem;
    padding-top: 1.75rem;
    border-top: 3px solid var(--text-primary);
  }

  section p {
    margin-bottom: 1.75rem;
  }

  @media (min-width: 1024px) {
    main {
      padding: 9rem 2.5rem 7rem;
    }

    li a,
    section {
      grid-template-columns: minmax(0, 1fr) minmax(0, 1.2fr);
      gap: 4rem;
    }

    h2:not(.pub-seccion) {
      font-size: var(--titulo-l);
    }

    section {
      margin-top: 5rem;
    }
  }
</style>
