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
    ? 'CoreBalance vs Excel y Google Sheets | Comparativa Completa' 
    : 'CoreBalance vs Excel & Google Sheets | Complete Comparison'
  );
  const metaDesc = $derived(isEs 
    ? 'Comparativa detallada entre CoreBalance y las hojas de cálculo (Excel, Google Sheets) para el rebalanceo de carteras. Analizamos usabilidad, mantenimiento y privacidad.' 
    : 'Detailed comparison between CoreBalance and spreadsheets (Excel, Google Sheets) for portfolio rebalancing. We analyze usability, maintenance, and privacy.'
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
            "name": "vs Excel",
            "item": canonical
          }
        ]
      },
      {
        "@type": "Article",
        "headline": metaTitle,
        "description": metaDesc,
        "image": `${SITE_URL}${pageOgImage('vs-excel', lang)}`,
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
        ? 'La solución dedicada y local-first sin mantenimiento'
        : 'The dedicated, maintenance-free local-first solution',
      texto: isEs
        ? 'Una calculadora web optimizada que funciona en local. Sin registrarte, introduces tus porcentajes objetivo e importes mensuales y calcula la distribución óptima en segundos. Diseñada especialmente para pantallas móviles y ordenadores.'
        : 'An optimized web calculator that works locally. Without registration, enter your target percentages and monthly amounts, and it calculates the optimal distribution in seconds. Specifically designed for mobile screens and desktops.'
    },
    {
      nombre: 'Excel / Sheets',
      lema: isEs
        ? 'La hoja en blanco clásica y altamente configurable'
        : 'The classic, highly configurable blank sheet',
      texto: isEs
        ? 'Perfecta para quienes aman el control manual total y desean diseñar simulaciones personalizadas a largo plazo. Requiere programar fórmulas, lidiar con errores de cotizaciones en tiempo real y tolerar la fricción en pantallas táctiles.'
        : 'Perfect for those who love total manual control and want to design custom long-term simulations. Requires programming formulas, dealing with real-time quote errors, and tolerating friction on touchscreens.'
    }
  ]);

  const tabla = $derived({
    titulo: isEs ? 'Comparativa de Características' : 'Feature Comparison',
    rival: 'Excel / Google Sheets',
    filas: [
      [
        isEs ? 'Tiempo de Configuración' : 'Setup Time',
        isEs ? 'Segundos (sin registrarse)' : 'Seconds (no signup)',
        isEs ? 'Horas (creando fórmulas y celdas)' : 'Hours (creating formulas & cells)'
      ],
      [
        isEs ? 'Mantenimiento de Fórmulas' : 'Formula Maintenance',
        isEs ? 'Nulo (se encarga el sistema)' : 'None (handled by system)',
        isEs
          ? 'Constante (APIs que fallan, errores de formato)'
          : 'Constant (failing APIs, formatting errors)'
      ],
      [
        isEs ? 'Privacidad en la nube' : 'Cloud Privacy',
        isEs
          ? '100% privado (datos locales en tu navegador, sin servidor)'
          : '100% private (local data in your browser, no server)',
        isEs
          ? 'Media-Baja (datos guardados en servidores de Google/Microsoft)'
          : 'Medium-Low (stored on Google/Microsoft servers)'
      ],
      [
        isEs ? 'Uso en teléfonos móviles' : 'Mobile Usability',
        isEs ? 'Perfecto (diseño adaptado nativamente)' : 'Perfect (natively adapted design)',
        isEs
          ? 'Poco práctico (fricción al editar celdas pequeñas)'
          : 'Impractical (friction editing small cells)'
      ],
      [
        isEs ? 'Cálculo de aportaciones' : 'Contribution Calculation',
        isEs ? 'Automático al céntimo' : 'Automatic to the cent',
        isEs ? 'Requiere programar fórmulas lógicas complejas' : 'Requires programming complex logic'
      ],
      [
        isEs ? 'Coste' : 'Cost',
        isEs ? 'Gratuito y sin publicidad' : 'Free and ad-free',
        isEs ? 'Gratuito (Google) o licencia Office (Excel)' : 'Free (Google) or Office License (Excel)'
      ]
    ]
  });

  const caso = $derived({
    titulo: isEs ? 'Caso de Uso Real: El Rebalanceo Mensual' : 'Real-World Case Study: Monthly Rebalancing',
    texto: isEs
      ? 'Comparamos la experiencia real de un inversor indexado que aporta 500 € mensuales a su cartera de 4 fondos.'
      : 'We compare the actual experience of an index investor contributing €500 monthly to a 4-fund portfolio.',
    lados: [
      {
        nombre: isEs ? 'Con Hojas de Cálculo (Excel / Sheets)' : 'With Spreadsheets (Excel / Sheets)',
        pasos: [
          isEs
            ? 'Abrir archivo e iniciar sesión en Google/Microsoft.'
            : 'Open file and log into Google/Microsoft.',
          isEs
            ? 'Esperar a que carguen las cotizaciones (a veces fallan y dan error #N/A).'
            : 'Wait for quotes to load (sometimes fails with #N/A error).',
          isEs
            ? 'Revisar manualmente que ninguna celda o fila se haya desconfigurado.'
            : 'Manually check that no cell or row has lost its format.',
          isEs
            ? 'Calcular a mano con fórmulas la compra de activos.'
            : 'Manually calculate asset purchases using formulas.'
        ],
        resultado: isEs ? 'Tiempo estimado: 10-15 minutos.' : 'Estimated time: 10-15 minutes.'
      },
      {
        nombre: isEs ? 'Con CoreBalance' : 'With CoreBalance',
        pasos: [
          isEs
            ? 'Abrir la web o app en tu móvil (carga inmediata en 1 segundo).'
            : 'Open the web or app on your mobile (instant 1-second load).',
          isEs
            ? 'Los precios se actualizan solos al instante y de forma fiable.'
            : 'Prices update automatically and reliably.',
          isEs ? 'Introducir el importe del mes (ej: 500 €).' : 'Enter the month\'s amount (e.g., €500).',
          isEs
            ? 'Ver el cálculo preciso de aportaciones y copiarlo a tu comercializadora.'
            : 'See the exact contribution calculations and copy them to your broker.'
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
          isEs ? 'Rapidez y comodidad:' : 'Speed and convenience:',
          isEs
            ? 'Olvídate de programar o arrastrar celdas. La aplicación calcula todo por ti de forma automática.'
            : 'Forget about programming or dragging cells. The app calculates everything for you automatically.'
        ],
        [
          isEs ? 'Seguridad fiscal y operativa:' : 'Tax and operational safety:',
          isEs
            ? 'Evita errores aritméticos humanos que puedan desbalancear tu cartera de forma involuntaria.'
            : 'Avoid human arithmetic errors that could unintentionally unbalance your portfolio.'
        ],
        [
          isEs ? 'Sincronización local offline:' : 'Local offline sync:',
          isEs
            ? 'Puedes usarla en cualquier sitio sin preocuparte de si tu plantilla sincroniza correctamente en la nube.'
            : 'You can use it anywhere without worrying about whether your template syncs correctly to the cloud.'
        ],
        [
          isEs
            ? 'Libro de transacciones con precio medio automático:'
            : 'Transaction ledger with automatic average cost:',
          isEs
            ? 'Registra compras, ventas, dividendos y traspasos, y calcula el precio medio de cada activo sin fórmulas.'
            : 'Records buys, sells, dividends, and transfers, and calculates each asset\'s average cost with no formulas.'
        ]
      ]
    },
    {
      titulo: isEs ? 'Elige Hojas de Cálculo si buscas:' : 'Choose Spreadsheets if you want:',
      razones: [
        [
          isEs ? 'Personalización a medida:' : 'Custom personalization:',
          isEs
            ? 'Añadir columnas con ratios personalizados, gráficos de tarta a medida y tablas de amortización.'
            : 'Add columns with custom ratios, tailored pie charts, and amortization tables.'
        ],
        [
          isEs ? 'Simulación histórica compleja:' : 'Complex historical simulation:',
          isEs
            ? 'Proyecciones de interés compuesto a 40 años con variaciones aleatorias (Método de Montecarlo).'
            : '40-year compound interest projections with random variations (Monte Carlo method).'
        ]
      ]
    }
  ]);

  const preguntas = $derived([
    [
      isEs
        ? '¿Puedo importar mis datos desde Excel a CoreBalance?'
        : 'Can I import my data from Excel to CoreBalance?',
      isEs
        ? 'Sí. Puedes guardar tu hoja de cálculo como un archivo CSV e importarlo directamente en la pestaña de Importar de CoreBalance para no tener que meter los activos a mano.'
        : 'Yes. You can save your spreadsheet as a CSV file and import it directly into the Import tab in CoreBalance so you do not have to enter assets manually.'
    ],
    [
      isEs
        ? '¿Es CoreBalance seguro si mis datos se guardan en el navegador?'
        : 'Is CoreBalance secure if my data is saved in the browser?',
      isEs
        ? 'Totalmente. Al usar IndexedDB en local, tus datos financieros no se envían a ningún servidor de terceros, garantizando una privacidad que Google Sheets o Microsoft Excel 365 en la nube no pueden asegurar por completo.'
        : 'Absolutely. By using IndexedDB locally, your financial data is not sent to any third-party servers, guaranteeing privacy that Google Sheets or Microsoft Excel 365 in the cloud cannot fully assure.'
    ]
  ]);

  const cierre = $derived({
    titulo: isEs ? 'Simplifica tu rebalanceo mensual hoy mismo' : 'Simplify your monthly rebalancing today',
    texto: isEs
      ? 'Prueba la calculadora de CoreBalance de forma 100% gratuita y privada. Tus datos financieros nunca saldrán de tu dispositivo.'
      : 'Try the CoreBalance calculator 100% free and privately. Your financial data will never leave your device.',
    boton: isEs ? 'Probar CoreBalance Gratis' : 'Try CoreBalance Free'
  });
</script>

<SeoHead
  title={metaTitle}
  description={metaDesc}
  path={page.url.pathname}
  {lang}
  image={pageOgImage('vs-excel', lang)}
  ogType="article"
  jsonLd={schemaData}
/>

<MarcoComparativa
  titulo="CoreBalance vs Excel&nbsp;/ Google Sheets"
  entradilla={isEs
    ? '¿Prefieres lidiar con fórmulas rotas, APIs inestables y zoom de pantalla en tu móvil o rebalancear tu cartera de fondos en 5 segundos con total privacidad?'
    : 'Do you prefer dealing with broken formulas, unstable APIs, and screen zooming on your mobile, or rebalancing your fund portfolio in 5 seconds with total privacy?'}
  miga="vs Excel & Sheets"
  {intros}
  {tabla}
  {caso}
  {elecciones}
  {preguntas}
  {cierre}
  lectura={data.relatedReading}
/>
