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
    ? 'CoreBalance vs Ghostfolio | Comparativa Completa'
    : 'CoreBalance vs Ghostfolio | Complete Comparison'
  );
  const metaDesc = $derived(isEs
    ? 'Comparativa honesta de CoreBalance frente a Ghostfolio. Analizamos instalación, privacidad, rebalanceo por aportación, métricas de rendimiento y fiscalidad española.'
    : 'Honest comparison between CoreBalance and Ghostfolio. We analyze installation, privacy, contribution-based rebalancing, performance metrics, and Spanish tax awareness.'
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
            "name": "vs Ghostfolio",
            "item": canonical
          }
        ]
      },
      {
        "@type": "Article",
        "headline": metaTitle,
        "description": metaDesc,
        "image": `${SITE_URL}${pageOgImage('vs-ghostfolio', lang)}`,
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
        ? 'La calculadora local-first sin instalación, pensada para el inversor español'
        : 'The zero-install, local-first calculator built for the Spanish investor',
      texto: isEs
        ? 'Se abre en el navegador: sin servidor propio, sin Docker y sin registro. Tus datos viven en el IndexedDB de tu navegador, importa CSV de brokers españoles y su especialidad es el rebalanceo por aportación, con cuentas remuneradas y conciencia fiscal española (traspasos).'
        : 'It opens in your browser: no server of your own, no Docker, no signup. Your data lives in your browser\'s IndexedDB, it imports CSV files from Spanish brokers, and its specialty is contribution-based rebalancing, with interest-bearing accounts and Spanish tax awareness (fund transfers).'
    },
    {
      nombre: 'Ghostfolio',
      lema: isEs
        ? 'El gestor de patrimonio open source para self-hosting'
        : 'The open-source wealth manager built for self-hosting',
      texto: isEs
        ? 'Un gestor de patrimonio de código abierto (licencia AGPL) pensado para desplegarlo tú mismo con Docker, con una opción cloud de pago. Muy fuerte en métricas de rendimiento (TWR/ROAI), gestión multi-cuenta y visión de tu patrimonio completo. Si quieres self-hosting con métricas avanzadas, es excelente.'
        : 'An open-source wealth manager (AGPL license) designed to be self-hosted with Docker, with a paid cloud option. Very strong in performance metrics (TWR/ROAI), multi-account management, and a complete net worth overview. If you want self-hosting with advanced metrics, it is excellent.'
    }
  ]);

  const tabla = $derived({
    titulo: isEs ? 'Tabla Comparativa Directa' : 'Direct Comparison Table',
    rival: 'Ghostfolio',
    filas: [
      [
        isEs ? 'Instalación' : 'Installation',
        isEs ? 'Ninguna: se abre en el navegador' : 'None: it opens in your browser',
        isEs ? 'Self-hosting con Docker (o cloud de pago)' : 'Self-hosting with Docker (or paid cloud)'
      ],
      [
        isEs ? 'Precio' : 'Price',
        isEs ? 'Gratuito y sin anuncios' : 'Free and ad-free',
        isEs
          ? 'Gratuito auto-alojado (AGPL); suscripción en la nube'
          : 'Free self-hosted (AGPL); cloud subscription'
      ],
      [
        isEs ? 'Privacidad de datos' : 'Data Privacy',
        isEs
          ? 'Local-first: los datos viven en tu navegador, sin registro'
          : 'Local-first: data lives in your browser, no signup',
        isEs
          ? 'En tu servidor (si lo auto-alojas) o en su nube'
          : 'On your server (if self-hosted) or in their cloud'
      ],
      [
        isEs ? 'Cálculo de Rebalanceo' : 'Rebalancing Calculation',
        isEs
          ? 'Especialidad: rebalanceo por aportación, al céntimo'
          : 'Its specialty: contribution-based rebalancing, to the cent',
        isEs
          ? 'Muestra desvíos vs asignación, sin calcular la aportación'
          : 'Shows allocation drift, without calculating the contribution'
      ],
      [
        isEs ? 'Métricas de Rendimiento' : 'Performance Metrics',
        isEs ? 'Básicas (valor, coste medio, desvíos)' : 'Basic (value, average cost, drift)',
        isEs
          ? 'Avanzadas: TWR, ROAI, benchmark contra índices, multi-cuenta'
          : 'Advanced: TWR, ROAI, index benchmarking, multi-account'
      ],
      [
        isEs ? 'Idioma' : 'Language',
        isEs ? 'Español nativo (e inglés)' : 'Native Spanish (and English)',
        isEs
          ? 'Inglés como idioma principal; traducciones parciales'
          : 'English-first; partial translations'
      ],
      [
        isEs ? 'Brokers Españoles' : 'Spanish Brokers',
        isEs
          ? 'Importadores de MyInvestor, DEGIRO, Trading 212 e IBKR'
          : 'Importers for MyInvestor, DEGIRO, Trading 212, and IBKR',
        isEs
          ? 'CSV genérico; sin soporte específico para MyInvestor'
          : 'Generic CSV; no MyInvestor-specific support'
      ],
      [
        isEs ? 'Fiscalidad Española' : 'Spanish Taxation',
        isEs
          ? 'Pensado para traspasos de fondos y compra sin venta'
          : 'Built around fund transfers and buy-only rebalancing',
        isEs
          ? 'Sin concepto de traspaso fiscal español'
          : 'No concept of the Spanish tax-free fund transfer'
      ]
    ]
  });

  const caso = $derived({
    titulo: isEs ? 'Diferencia en el Flujo de Trabajo' : 'Difference in the Workflow',
    texto: isEs
      ? 'Comparamos lo que cuesta empezar a usar cada herramienta y calcular la aportación del mes.'
      : 'We compare what it takes to get started with each tool and calculate this month\'s contribution.',
    lados: [
      {
        nombre: 'Ghostfolio',
        pasos: [
          isEs
            ? 'Desplegar el contenedor Docker con su base de datos PostgreSQL y Redis (o pagar la nube).'
            : 'Deploy the Docker container with its PostgreSQL database and Redis (or pay for the cloud).',
          isEs
            ? 'Mantener el servidor: actualizaciones, copias de seguridad y acceso remoto.'
            : 'Maintain the server: updates, backups, and remote access.',
          isEs
            ? 'Importar el histórico de transacciones y mapear los activos.'
            : 'Import your transaction history and map the assets.',
          isEs
            ? 'Revisar los desvíos de asignación y calcular a mano cuánto aportar a cada activo.'
            : 'Review the allocation drift and manually calculate how much to contribute to each asset.'
        ],
        resultado: isEs
            ? 'Requiere perfil técnico y tiempo de mantenimiento.'
            : 'Requires a technical profile and maintenance time.'
      },
      {
        nombre: 'CoreBalance',
        pasos: [
          isEs
            ? 'Abrir CoreBalance en el navegador (móvil o PC). Sin instalar nada.'
            : 'Open CoreBalance in your browser (mobile or PC). Nothing to install.',
          isEs
            ? 'Introducir tus posiciones (o importar el CSV de tu broker).'
            : 'Enter your positions (or import your broker\'s CSV).',
          isEs
            ? 'Escribir la aportación del mes y obtener las compras exactas por activo.'
            : 'Type this month\'s contribution and get the exact purchases per asset.',
          isEs
            ? 'Copiar las operaciones y realizarlas en tu banco o broker.'
            : 'Copy the operations and perform them in your bank or broker.'
        ],
        resultado: isEs
            ? 'Tiempo total: dos minutos, sin servidor que mantener.'
            : 'Total time: two minutes, with no server to maintain.'
      }
    ]
  });

  const elecciones = $derived([
    {
      titulo: isEs ? 'Elige CoreBalance si buscas:' : 'Choose CoreBalance if you want:',
      razones: [
        [
          isEs ? 'Cero instalación:' : 'Zero installation:',
          isEs
            ? 'Abres una web y calculas tu aportación en dos minutos, sin Docker, sin servidor propio y sin registro.'
            : 'Open a web page and calculate your contribution in two minutes, without Docker, without your own server, and without signing up.'
        ],
        [
          isEs ? 'Enfoque español:' : 'Spanish focus:',
          isEs
            ? 'Español nativo, importadores de MyInvestor además de DEGIRO/Trading 212/IBKR, cuentas remuneradas con interés devengado y rebalanceo pensado para traspasos.'
            : 'Native Spanish, MyInvestor importers alongside DEGIRO/Trading 212/IBKR, interest-bearing accounts with accrued interest, and rebalancing built around fund transfers.'
        ],
        [
          isEs ? 'Rebalanceo por aportación:' : 'Contribution-based rebalancing:',
          isEs
            ? 'Su especialidad: te dice exactamente cuánto comprar de cada activo con tu ahorro del mes, sin vender ni aflorar plusvalías.'
            : 'Its specialty: it tells you exactly how much of each asset to buy with this month\'s savings, without selling or realizing capital gains.'
        ]
      ]
    },
    {
      titulo: isEs ? 'Elige Ghostfolio si buscas:' : 'Choose Ghostfolio if you want:',
      razones: [
        [
          isEs ? 'Métricas de rendimiento avanzadas:' : 'Advanced performance metrics:',
          isEs
            ? 'TWR, ROAI y comparativa contra un índice de referencia, algo que CoreBalance no ofrece.'
            : 'TWR, ROAI, and benchmarking against a reference index, something CoreBalance does not offer.'
        ],
        [
          isEs ? 'Visión de patrimonio completa:' : 'Complete net worth overview:',
          isEs
            ? 'Multi-cuenta real: agrupa varios brokers, cuentas y hasta criptomonedas en un único panel de patrimonio.'
            : 'Real multi-account support: it groups several brokers, accounts, and even crypto into a single net worth dashboard.'
        ],
        [
          isEs ? 'Self-hosting con control total:' : 'Self-hosting with full control:',
          isEs
            ? 'Si disfrutas manteniendo tu propio servidor con Docker y quieres una plataforma open source (AGPL) bajo tu control, Ghostfolio es excelente.'
            : 'If you enjoy maintaining your own server with Docker and want an open-source (AGPL) platform under your control, Ghostfolio is excellent.'
        ]
      ]
    }
  ]);

  const preguntas = $derived([
    [
      isEs
        ? '¿Necesito saber usar Docker para alguna de las dos?'
        : 'Do I need to know Docker for either of them?',
      isEs
        ? 'Solo para Ghostfolio auto-alojado: tendrás que desplegar y mantener su contenedor Docker (o pagar su versión cloud). CoreBalance no requiere ninguna instalación: se abre en el navegador y los datos se guardan localmente en tu dispositivo.'
        : 'Only for self-hosted Ghostfolio: you will need to deploy and maintain its Docker container (or pay for its cloud version). CoreBalance requires no installation at all: it opens in your browser and your data is stored locally on your device.'
    ],
    [
      isEs ? '¿Puedo usar ambas herramientas a la vez?' : 'Can I use both tools at the same time?',
      isEs
        ? 'Sí, se complementan bien. Puedes usar Ghostfolio como panel de patrimonio global con sus métricas TWR y benchmark, y CoreBalance para el momento clave del mes: calcular al céntimo cómo repartir tu aportación entre fondos sin vender nada.'
        : 'Yes, they complement each other well. You can use Ghostfolio as your global wealth dashboard with its TWR metrics and benchmarking, and CoreBalance for the key moment of the month: calculating to the cent how to split your contribution between funds without selling anything.'
    ]
  ]);

  const cierre = $derived({
    titulo: isEs
      ? '¿Listo para rebalancear tu cartera de forma sencilla?'
      : 'Ready to rebalance your portfolio easily?',
    texto: isEs
      ? 'Prueba CoreBalance de forma totalmente gratuita. Sin cuentas, sin servidores que mantener, y 100% privado en tu navegador.'
      : 'Try CoreBalance 100% free. No accounts, no servers to maintain, and 100% private in your browser.',
    boton: isEs ? 'Probar Calculadora Gratis' : 'Try Calculator Free'
  });
</script>

<SeoHead
  title={metaTitle}
  description={metaDesc}
  path={page.url.pathname}
  {lang}
  image={pageOgImage('vs-ghostfolio', lang)}
  ogType="article"
  jsonLd={schemaData}
/>

<MarcoComparativa
  titulo="CoreBalance vs Ghostfolio"
  entradilla={isEs
    ? '¿Quieres montar tu propio servidor de gestión patrimonial con métricas avanzadas o prefieres abrir una web y calcular tu aportación mensual en dos minutos?'
    : 'Do you want to run your own wealth management server with advanced metrics, or would you rather open a web page and calculate your monthly contribution in two minutes?'}
  miga="vs Ghostfolio"
  {intros}
  {tabla}
  {caso}
  {elecciones}
  {preguntas}
  {cierre}
  lectura={data.relatedReading}
/>
