<script lang="ts">
  import MarcoComparativa from '$lib/components/publico/MarcoComparativa.svelte';
  import { page } from '$app/state';
  import SeoHead from '$lib/components/seo/SeoHead.svelte';
  import { pageOgImage } from '$lib/seo/og';
  import { alternates, SITE_URL, localizePath, absoluteUrl } from '$lib/i18n/routing';
  import type { Locales } from '$lib/i18n/i18n-types';
  let { data }: { data: { relatedReading: import('$lib/seo/related-reading').ReadingItem[] } } = $props();

  const lang = $derived((page.data.locale ?? 'es') as Locales);
  let isEs = $derived(lang === 'es');
  const canonical = $derived(alternates(page.url.pathname, lang).canonical);
  const homeUrl = $derived(absoluteUrl(localizePath('/', lang)));

  // Metadatos
  const metaTitle = $derived(isEs
    ? 'CoreBalance vs JustETF | Comparativa Honesta'
    : 'CoreBalance vs JustETF | Honest Comparison'
  );
  const metaDesc = $derived(isEs
    ? 'Comparativa honesta de CoreBalance frente a JustETF. Buscador de ETFs vs herramienta de rebalanceo: precio, privacidad, importación CSV y fiscalidad española.'
    : 'Honest comparison between CoreBalance and JustETF. ETF screener vs rebalancing tool: pricing, privacy, CSV importing, and Spanish tax awareness.'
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
            "name": "vs JustETF",
            "item": canonical
          }
        ]
      },
      {
        "@type": "Article",
        "headline": metaTitle,
        "description": metaDesc,
        "image": `${SITE_URL}${pageOgImage('vs-justetf', lang)}`,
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
        ? 'La herramienta gratuita de gestión y rebalanceo de tu cartera'
        : 'The free tool to manage and rebalance your portfolio',
      texto: isEs
        ? 'CoreBalance no es un buscador de ETFs: no tiene screener ni base de datos de fondos. Es la herramienta para la cartera que ya tienes: calcula el rebalanceo por aportación gratis, importa CSV de tu broker, lleva tu libro de transacciones con precio medio y funciona local-first sin registro.'
        : 'CoreBalance is not an ETF finder: it has no screener or fund database. It is the tool for the portfolio you already own: it calculates contribution-based rebalancing for free, imports your broker CSVs, keeps a transaction ledger with average cost, and runs local-first with no signup.'
    },
    {
      nombre: 'JustETF',
      lema: isEs
        ? 'El mejor buscador y comparador de ETFs UCITS de Europa'
        : 'The best UCITS ETF screener and comparison site in Europe',
      texto: isEs
        ? 'JustETF es la referencia europea para descubrir ETFs UCITS: un screener potentísimo con fichas detalladas, comparador de fondos y datos de mercado. Su planificador de cartera con rebalanceo y lista de órdenes forma parte de JustETF Premium, que es de pago.'
        : 'JustETF is the European reference for discovering UCITS ETFs: a powerful screener with detailed fund profiles, a fund comparison tool, and market data. Its portfolio planner with rebalancing and order lists is part of JustETF Premium, which is paid.'
    }
  ]);

  const tabla = $derived({
    titulo: isEs ? 'Tabla Comparativa Directa' : 'Direct Comparison Table',
    rival: 'JustETF',
    filas: [
      [
        isEs ? 'Precio' : 'Price',
        isEs ? 'Gratuito y sin anuncios' : 'Free and ad-free',
        isEs
          ? 'Buscador gratuito; planificador y rebalanceo en Premium (de pago)'
          : 'Free screener; planner and rebalancing in Premium (paid)'
      ],
      [
        isEs ? 'Cálculo de Rebalanceo' : 'Rebalancing Calculation',
        isEs
          ? 'Gratis, por aportación y sin vender (evita aflorar plusvalías)'
          : 'Free, contribution-based and buy-only (avoids realizing gains)',
        isEs ? 'Incluido en Premium, con lista de órdenes' : 'Included in Premium, with order list'
      ],
      [
        isEs ? 'Buscador / Screener de ETFs' : 'ETF Finder / Screener',
        isEs ? 'No disponible (no es su función)' : 'Not available (not its job)',
        isEs
          ? 'Excelente: el mejor de Europa para ETFs UCITS'
          : 'Excellent: the best in Europe for UCITS ETFs'
      ],
      [
        isEs ? 'Privacidad de datos' : 'Data Privacy',
        isEs
          ? 'Local-first: tu cartera vive en tu navegador'
          : 'Local-first: your portfolio lives in your browser',
        isEs ? 'Tu cartera se guarda en sus servidores' : 'Your portfolio is stored on their servers'
      ],
      [
        isEs ? 'Registro' : 'Signup',
        isEs
          ? 'No requerido (cuenta opcional para sincronizar)'
          : 'Not required (optional account for sync)',
        isEs ? 'Requerido para guardar carteras' : 'Required to save portfolios'
      ],
      [
        isEs ? 'Importación CSV de brokers' : 'Broker CSV Importing',
        isEs
          ? 'Multi-broker: MyInvestor, DEGIRO, Trading 212, IBKR'
          : 'Multi-broker: MyInvestor, DEGIRO, Trading 212, IBKR',
        isEs
          ? 'Orientado a introducir operaciones en su planificador'
          : 'Oriented to entering transactions in its planner'
      ],
      [
        isEs ? 'Fiscalidad Española' : 'Spanish Taxation',
        isEs
          ? 'Consciente: distingue traspasos exentos de fondos vs venta de ETFs'
          : 'Aware: distinguishes tax-exempt fund transfers vs selling ETFs',
        isEs
          ? 'Enfoque generalista europeo, sin lógica fiscal española'
          : 'Pan-European approach, no Spanish tax logic'
      ],
      [
        isEs ? 'Idioma' : 'Language',
        isEs ? 'Español e inglés' : 'Spanish and English',
        isEs
          ? 'Varios idiomas europeos, incluido español'
          : 'Several European languages, including Spanish'
      ]
    ]
  });

  const caso = $derived({
    titulo: isEs ? 'Dos Trabajos Distintos, un Mismo Flujo' : 'Two Different Jobs, One Workflow',
    texto: isEs
      ? 'No compiten en lo mismo: JustETF brilla antes de comprar; CoreBalance, después.'
      : 'They do not compete at the same thing: JustETF shines before you buy; CoreBalance, after.',
    lados: [
      {
        nombre: isEs ? 'Antes de comprar: JustETF' : 'Before buying: JustETF',
        pasos: [
          isEs
            ? 'Filtrar en el screener por índice, TER, réplica y domicilio.'
            : 'Filter the screener by index, TER, replication, and domicile.',
          isEs
            ? 'Leer la ficha del ETF: composición, tamaño y política de distribución.'
            : 'Read the ETF profile: holdings, size, and distribution policy.',
          isEs ? 'Comparar varios candidatos lado a lado.' : 'Compare several candidates side by side.',
          isEs ? 'Decidir qué ETF encaja en tu estrategia.' : 'Decide which ETF fits your strategy.'
        ],
        resultado: isEs ? 'Resultado: sabes QUÉ comprar.' : 'Result: you know WHAT to buy.'
      },
      {
        nombre: isEs ? 'Después de comprar: CoreBalance' : 'After buying: CoreBalance',
        pasos: [
          isEs
            ? 'Importar el CSV de tu broker o introducir tus posiciones.'
            : 'Import your broker CSV or enter your positions.',
          isEs
            ? 'Ver desviaciones frente a tu asignación objetivo en tiempo real.'
            : 'See deviations from your target allocation in real time.',
          isEs
            ? 'Escribir la aportación del mes y obtener cuánto comprar de cada activo.'
            : 'Type this month\'s contribution and get how much to buy of each asset.',
          isEs ? 'Ejecutar las órdenes en tu broker.' : 'Execute the orders at your broker.'
        ],
        resultado: isEs ? 'Resultado: sabes CUÁNTO comprar, gratis.' : 'Result: you know HOW MUCH to buy, for free.'
      }
    ]
  });

  const elecciones = $derived([
    {
      titulo: isEs ? 'Elige CoreBalance si buscas:' : 'Choose CoreBalance if you want:',
      razones: [
        [
          isEs ? 'Rebalanceo gratis por aportación:' : 'Free contribution-based rebalancing:',
          isEs
            ? 'Calcula al céntimo cuánto destinar a cada activo sin vender nada y sin pagar suscripciones.'
            : 'Calculates to the cent how much to allocate to each asset without selling anything and without paying subscriptions.'
        ],
        [
          isEs ? 'Gestión completa de la cartera:' : 'Full portfolio management:',
          isEs
            ? 'Libro de transacciones con precio medio, dividendos, cuentas remuneradas con interés y multi-divisa, con importación CSV de MyInvestor, DEGIRO, Trading 212 e IBKR.'
            : 'Transaction ledger with average cost, dividends, interest-bearing cash accounts, and multi-currency support, with CSV importing from MyInvestor, DEGIRO, Trading 212, and IBKR.'
        ],
        [
          isEs ? 'Privacidad y fiscalidad española:' : 'Privacy and Spanish tax awareness:',
          isEs
            ? 'Local-first sin registro obligatorio, y consciente de que los traspasos entre fondos indexados están exentos mientras que vender ETFs tributa.'
            : 'Local-first with no mandatory signup, and aware that transfers between index funds are tax-exempt in Spain while selling ETFs is taxable.'
        ]
      ]
    },
    {
      titulo: isEs ? 'Elige JustETF si buscas:' : 'Choose JustETF if you want:',
      razones: [
        [
          isEs ? 'Descubrir el ETF adecuado:' : 'Discovering the right ETF:',
          isEs
            ? 'El screener de ETFs UCITS más completo de Europa, con filtros por índice, coste, réplica y domicilio. Aquí no hay debate: es el mejor.'
            : 'The most complete UCITS ETF screener in Europe, with filters by index, cost, replication, and domicile. No debate here: it is the best.'
        ],
        [
          isEs ? 'Fichas y comparador de fondos:' : 'Fund profiles and comparison:',
          isEs
            ? 'Información detallada de cada ETF y comparación lado a lado antes de decidir en qué invertir.'
            : 'Detailed information on each ETF and side-by-side comparison before deciding what to invest in.'
        ],
        [
          isEs ? 'Todo en un ecosistema:' : 'Everything in one ecosystem:',
          isEs
            ? 'Si no te importa pagar Premium ni guardar tu cartera en sus servidores, su planificador integra búsqueda, seguimiento y rebalanceo en un solo sitio.'
            : 'If you do not mind paying for Premium or storing your portfolio on their servers, its planner integrates search, tracking, and rebalancing in one place.'
        ]
      ]
    }
  ]);

  const preguntas = $derived([
    [
      isEs ? '¿CoreBalance sustituye a JustETF?' : 'Does CoreBalance replace JustETF?',
      isEs
        ? 'No, son complementarias. JustETF es un buscador y comparador de ETFs: te ayuda a decidir qué comprar. CoreBalance no tiene screener ni base de datos de fondos: es la herramienta para gestionar y rebalancear la cartera una vez que ya la tienes. El flujo natural es descubrir el ETF en JustETF y gestionarlo en CoreBalance.'
        : 'No, they are complementary. JustETF is an ETF screener and comparison site: it helps you decide what to buy. CoreBalance has no screener or fund database: it is the tool to manage and rebalance your portfolio once you own it. The natural workflow is discovering the ETF on JustETF and managing it in CoreBalance.'
    ],
    [
      isEs
        ? '¿Necesito JustETF Premium para rebalancear mi cartera?'
        : 'Do I need JustETF Premium to rebalance my portfolio?',
      isEs
        ? 'En JustETF, sí: su planificador de cartera con rebalanceo y lista de órdenes forma parte de la suscripción Premium, que es de pago. En CoreBalance el cálculo de rebalanceo por aportación es gratuito, sin registro y con tus datos guardados localmente en tu navegador.'
        : 'On JustETF, yes: its portfolio planner with rebalancing and order lists is part of the Premium subscription, which is paid. In CoreBalance, contribution-based rebalancing is free, requires no signup, and keeps your data stored locally in your browser.'
    ]
  ]);

  const cierre = $derived({
    titulo: isEs
      ? '¿Ya sabes qué ETFs quieres? Rebalancéalos gratis'
      : 'Already know which ETFs you want? Rebalance them for free',
    texto: isEs
      ? 'Descubre y compara el ETF en JustETF; gestiona y rebalancea tu cartera en CoreBalance. Sin cuentas, sin registros, y 100% privado en tu navegador.'
      : 'Discover and compare the ETF on JustETF; manage and rebalance your portfolio in CoreBalance. No accounts, no signups, and 100% private in your browser.',
    boton: isEs ? 'Probar Calculadora Gratis' : 'Try Calculator Free'
  });
</script>

<SeoHead
  title={metaTitle}
  description={metaDesc}
  path={page.url.pathname}
  {lang}
  image={pageOgImage('vs-justetf', lang)}
  ogType="article"
  jsonLd={schemaData}
/>

<MarcoComparativa
  titulo="CoreBalance vs JustETF"
  entradilla={isEs
    ? '¿Necesitas encontrar y comparar el ETF perfecto o gestionar y rebalancear la cartera que ya tienes? Son dos trabajos distintos, y cada herramienta hace bien el suyo.'
    : 'Do you need to find and compare the perfect ETF, or to manage and rebalance the portfolio you already own? They are two different jobs, and each tool does its own well.'}
  miga="vs JustETF"
  {intros}
  {tabla}
  {caso}
  {elecciones}
  {preguntas}
  {cierre}
  lectura={data.relatedReading}
/>
