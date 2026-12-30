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
    ? 'CoreBalance vs Portfolio Performance | Comparativa Completa' 
    : 'CoreBalance vs Portfolio Performance | Complete Comparison'
  );
  const metaDesc = $derived(isEs 
    ? 'Comparativa detallada de CoreBalance frente a Portfolio Performance. Analizamos usabilidad, privacidad, curva de aprendizaje y rebalanceo de carteras.' 
    : 'Detailed comparison between CoreBalance and Portfolio Performance. We analyze usability, privacy, learning curve, and portfolio rebalancing.'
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
            "name": "vs Portfolio Performance",
            "item": canonical
          }
        ]
      },
      {
        "@type": "Article",
        "headline": metaTitle,
        "description": metaDesc,
        "image": `${SITE_URL}${pageOgImage('vs-portfolio-performance', lang)}`,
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
        ? 'La alternativa moderna, local-first y enfocada en el rebalanceo'
        : 'The modern, local-first alternative focused on rebalancing',
      texto: isEs
        ? 'Una herramienta web ultrarrápida diseñada exclusivamente para inversores pasivos. Calcula tus aportaciones y traspasos al céntimo en segundos, manteniendo tus datos 100% privados en tu propio navegador.'
        : 'An ultra-fast web tool designed exclusively for passive investors. It calculates your contributions and transfers to the cent in seconds, keeping your data 100% private in your own browser.'
    },
    {
      nombre: 'Portfolio Performance',
      lema: isEs
        ? 'El gigante clásico de escritorio para analistas detallistas'
        : 'The classic desktop giant for detailed analysts',
      texto: isEs
        ? 'Un software de escritorio de código abierto sumamente potente. Ideal para registrar transacciones históricas al céntimo, calcular retornos ponderados (TWR) y analizar dividendos, a cambio de una alta complejidad.'
        : 'An extremely powerful open-source desktop software. Ideal for recording historical transactions to the cent, calculating time-weighted returns (TWR), and analyzing dividends, at the expense of high complexity.'
    }
  ]);

  const tabla = $derived({
    titulo: isEs ? 'Tabla Comparativa Directa' : 'Direct Comparison Table',
    rival: 'Portfolio Performance',
    filas: [
      [
        isEs ? 'Plataforma' : 'Platform',
        isEs ? 'Web y Móvil (Responsive)' : 'Web & Mobile (Responsive)',
        isEs ? 'Escritorio (Windows, Mac, Linux)' : 'Desktop (Windows, Mac, Linux)'
      ],
      [
        isEs ? 'Curva de Aprendizaje' : 'Learning Curve',
        isEs ? 'Nula (Segundos)' : 'None (Seconds)',
        isEs ? 'Muy alta (Horas de tutoriales)' : 'Very High (Hours of tutorials)'
      ],
      [
        isEs ? 'Privacidad de datos' : 'Data Privacy',
        isEs ? 'Excelente (Local-first en tu navegador)' : 'Excellent (Local-first in your browser)',
        isEs ? 'Excelente (Archivo local en tu disco duro)' : 'Excellent (Local file on your hard drive)'
      ],
      [
        isEs ? 'Cálculo de Rebalanceo' : 'Rebalancing Calculation',
        isEs ? 'Automático y optimizado para aportaciones' : 'Automatic and optimized for contributions',
        isEs ? 'Manual mediante reglas de desvío complejas' : 'Manual via complex deviation rules'
      ],
      [
        isEs ? 'Importación de Transacciones' : 'Transaction Importing',
        isEs
          ? 'Libro de transacciones propio (compras/ventas/dividendos) + importación CSV multi-broker con precio medio automático'
          : 'Built-in transaction ledger (buys/sells/dividends) + multi-broker CSV importing with automatic average cost',
        isEs ? 'Requerida (mediante PDFs bancarios o CSV)' : 'Required (via bank PDFs or CSV)'
      ],
      [
        isEs ? 'Multi-divisa' : 'Multi-currency',
        isEs ? 'EUR / USD / GBP con conversión automática' : 'EUR / USD / GBP with automatic conversion',
        isEs ? 'Sí, muy completa' : 'Yes, very complete'
      ],
      [
        isEs ? 'Precio' : 'Price',
        isEs ? 'Gratuito y sin anuncios' : 'Free and ad-free',
        isEs ? 'Gratuito (Código Abierto)' : 'Free (Open Source)'
      ]
    ]
  });

  const caso = $derived({
    titulo: isEs ? 'Diferencia en el Flujo de Trabajo' : 'Difference in the Workflow',
    texto: isEs
      ? 'Comparamos la experiencia del rebalanceo mensual de aportaciones.'
      : 'We compare the monthly rebalancing contribution experience.',
    lados: [
      {
        nombre: 'Portfolio Performance',
        pasos: [
          isEs
            ? 'Descargar los PDFs de las operaciones del mes de tu banco comercializador.'
            : 'Download this month\'s transaction PDFs from your retail bank.',
          isEs
            ? 'Importar los PDFs al programa y depurar fallos en la detección de nombres/ISIN.'
            : 'Import the PDFs into the software and debug name/ISIN detection failures.',
          isEs
            ? 'Crear taxonomías y reglas de rebalanceo manuales.'
            : 'Create taxonomies and manual rebalancing rules.',
          isEs
            ? 'Calcular a mano cuánto comprar para cuadrar los desvíos.'
            : 'Manually calculate how much to buy to correct deviations.'
        ],
        resultado: isEs ? 'Tiempo estimado: 15-20 minutos.' : 'Estimated time: 15-20 minutes.'
      },
      {
        nombre: 'CoreBalance',
        pasos: [
          isEs
            ? 'Abrir CoreBalance en el navegador (móvil o PC).'
            : 'Open CoreBalance in your browser (mobile or PC).',
          isEs ? 'Saldos actualizados al instante en local.' : 'Balances instantly updated locally.',
          isEs
            ? 'Escribir la aportación del mes y obtener las compras idóneas.'
            : 'Type this month\'s contribution and get the ideal purchases.',
          isEs
            ? 'Copiar las operaciones y realizarlas en tu banco.'
            : 'Copy the operations and perform them in your bank.'
        ],
        resultado: isEs ? 'Tiempo estimado: 5 segundos.' : 'Estimated time: 5 seconds.'
      }
    ]
  });

  const elecciones = $derived([
    {
      titulo: isEs ? 'Elige CoreBalance si buscas:' : 'Choose CoreBalance if you want:',
      razones: [
        [
          isEs ? 'Simplicidad operativa:' : 'Operational simplicity:',
          isEs
            ? 'Configuras tus fondos y actualizas tus saldos en menos de un minuto al mes.'
            : 'Set up your funds and update your balances in less than a minute per month.'
        ],
        [
          isEs ? 'Optimización del ahorro:' : 'Savings optimization:',
          isEs
            ? 'Introduce lo que vas a ahorrar este mes y la herramienta calcula de forma exacta cuánto destinar a cada fondo.'
            : 'Enter what you are going to save this month and the tool calculates exactly how much to allocate to each fund.'
        ],
        [
          isEs ? 'Acceso rápido multidispositivo:' : 'Fast multi-device access:',
          isEs
            ? 'Consúltalo y actualízalo desde el teléfono móvil cómodamente sin instalar software de PC.'
            : 'Check and update it from your mobile phone comfortably without installing PC software.'
        ]
      ]
    },
    {
      titulo: isEs ? 'Elige Portfolio Performance si buscas:' : 'Choose Portfolio Performance if you want:',
      razones: [
        [
          isEs ? 'Análisis histórico profundo:' : 'Deep historical analysis:',
          isEs
            ? 'Gráficas de rentabilidad ponderada en el tiempo (TWR) y comparativas contra benchmarks.'
            : 'Time-weighted return (TWR) charts and comparative benchmarking.'
        ],
        [
          isEs ? 'Fiscalidad avanzada y benchmarks:' : 'Advanced tax handling and benchmarks:',
          isEs
            ? 'Retenciones por país, TWR/MWR y comparación contra índices.'
            : 'Per-country withholding taxes, TWR/MWR, and benchmarking against indices.'
        ],
        [
          isEs ? 'Inversión activa o trading:' : 'Active investing or trading:',
          isEs
            ? 'Soporte avanzado para opciones, futuros y acciones individuales con múltiples operaciones diarias.'
            : 'Advanced support for options, futures, and individual stocks with multiple daily operations.'
        ]
      ]
    }
  ]);

  const preguntas = $derived([
    [
      isEs ? '¿Puedo usar ambas aplicaciones a la vez?' : 'Can I use both apps at the same time?',
      isEs
        ? 'Sí. Muchos inversores usan Portfolio Performance en el PC para analizar el rendimiento anual y CoreBalance en el móvil o navegador para calcular el rebalanceo mensual rápido de forma muy ágil.'
        : 'Yes. Many investors use Portfolio Performance on PC to analyze annual performance and CoreBalance on mobile or browser to calculate the quick monthly rebalancing very efficiently.'
    ],
    [
      isEs
        ? '¿Por qué elegir CoreBalance si Portfolio Performance tiene más métricas?'
        : 'Why choose CoreBalance if Portfolio Performance has more metrics?',
      isEs
        ? 'Por simplicidad y usabilidad móvil. Portfolio Performance requiere configurar cotizaciones externas complejas de Yahoo Finance o AlphaVantage que fallan recurrentemente. CoreBalance ofrece una interfaz limpia donde todo funciona a la primera.'
        : 'For simplicity and mobile usability. Portfolio Performance requires configuring complex external quotes from Yahoo Finance or AlphaVantage that recurrently fail. CoreBalance offers a clean interface where everything works out-of-the-box.'
    ]
  ]);

  const cierre = $derived({
    titulo: isEs
      ? '¿Listo para rebalancear tu cartera de forma sencilla?'
      : 'Ready to rebalance your portfolio easily?',
    texto: isEs
      ? 'Prueba CoreBalance de forma totalmente gratuita. Sin cuentas, sin registros, y 100% privado en tu navegador.'
      : 'Try CoreBalance 100% free. No accounts, no signups, and 100% private in your browser.',
    boton: isEs ? 'Probar Calculadora Gratis' : 'Try Calculator Free'
  });
</script>

<SeoHead
  title={metaTitle}
  description={metaDesc}
  path={page.url.pathname}
  {lang}
  image={pageOgImage('vs-portfolio-performance', lang)}
  ogType="article"
  jsonLd={schemaData}
/>

<MarcoComparativa
  titulo="CoreBalance vs Portfolio Performance"
  entradilla={isEs
    ? '¿Buscas un análisis exhaustivo e histórico de tu cartera o necesitas un método ágil y privado para rebalancear tus fondos indexados cada mes?'
    : 'Are you looking for an exhaustive and historical analysis of your portfolio or do you need an agile and private method to rebalance your index funds every month?'}
  miga="vs Portfolio Performance"
  {intros}
  {tabla}
  {caso}
  {elecciones}
  {preguntas}
  {cierre}
  lectura={data.relatedReading}
/>
