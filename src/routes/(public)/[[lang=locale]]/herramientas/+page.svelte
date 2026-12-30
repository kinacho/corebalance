<script lang="ts">
  import LandingNavBar from '$lib/components/landing/LandingNavBar.svelte';
  import LandingFooter from '$lib/components/landing/LandingFooter.svelte';
  import CabeceraPagina from '$lib/components/publico/CabeceraPagina.svelte';
  import Cierre from '$lib/components/publico/Cierre.svelte';
  import { goto } from '$app/navigation';
  import { page } from '$app/state';
  import SeoHead from '$lib/components/seo/SeoHead.svelte';
  import { pageOgImage } from '$lib/seo/og';
  import { link } from '$lib/i18n/link';
  import { alternates, SITE_URL, localeLink, absoluteUrl } from '$lib/i18n/routing';
  import type { Locales } from '$lib/i18n/i18n-types';

  const lang = $derived((page.data.locale ?? 'es') as Locales);
  let isEs = $derived(lang === 'es');
  const canonical = $derived(alternates(page.url.pathname, lang).canonical);

  const metaTitle = $derived(
    isEs
      ? 'Herramientas gratis para el inversor indexado | CoreBalance'
      : 'Free tools for index investors | CoreBalance'
  );
  const metaDesc = $derived(
    isEs
      ? 'Calculadoras gratis y sin registro para inversión indexada: TER de tu cartera, si toca rebalancear, cuánto caerías en una crisis, tu precio medio y dos de fiscalidad española.'
      : 'Free, no-sign-up calculators for index investing: your portfolio TER, whether it is time to rebalance, crash recovery and your average price.'
  );

  /**
   * Las herramientas, en el orden en que le sirven a alguien que empieza.
   *
   * ⚠️ **Sin numerales en la prosa de esta página, y es deliberado.** Decía «cuatro
   * calculadoras» en seis sitios —esta descripción, la entradilla, el lead de los pasos y
   * dos respuestas del FAQ, más el título de la card social en `og-pages.mjs`—, y con dos
   * herramientas solo en español el recuento ya no es el mismo en los dos idiomas. Un
   * número escrito a mano en seis sitios es la misma trampa que el número de versión en
   * cinco: al añadir la séptima nada se pondría rojo al olvidar una.
   *
   * `soloEs` marca las que no tienen variante inglesa. Su porqué está en el propio
   * componente de cada una: la escala del ahorro que aplican es española, y un `/en/` de
   * eso sería una página fina sobre una ley que no aplica a quien la lee — el mismo tipo
   * de página que Search Console reportó como *soft 404* en agosto.
   */
  const tools = $derived([
    {
      path: '/herramientas/calculadora-ter',
      badge: isEs ? 'Costes' : 'Costs',
      name: isEs ? 'Calculadora de TER' : 'TER Calculator',
      question: isEs ? '¿Cuánto me cuestan mis fondos de verdad?' : 'What do my funds really cost me?',
      body: isEs
        ? 'Calcula el TER medio ponderado de tu cartera y proyecta a 40 años cuántos euros se llevan las comisiones. Sirve para decidir entre dos fondos que se diferencian en un 0,10% aparentemente inocente.'
        : 'Works out the weighted average TER of your portfolio and projects, over 40 years, how many euros fees take away. Useful for choosing between two funds separated by a seemingly innocent 0.10%.'
    },
    {
      path: '/herramientas/checklist-rebalanceo',
      badge: isEs ? 'Decisión' : 'Decision',
      name: isEs ? '¿Toca rebalancear?' : 'Is it time to rebalance?',
      question: isEs ? '¿Muevo ficha ahora o espero?' : 'Do I act now or wait?',
      body: isEs
        ? 'Cuatro preguntas —desviación, tiempo desde el último ajuste, coste fiscal y comisiones— y un veredicto. Pensada para el momento en que ves la cartera torcida y no sabes si el arreglo cuesta más que el problema.'
        : 'Four questions — drift, time since your last adjustment, tax cost and fees — and a verdict. Built for the moment you see your portfolio skewed and cannot tell whether the fix costs more than the problem.'
    },
    {
      path: '/herramientas/simulador-crisis',
      badge: isEs ? 'Riesgo' : 'Risk',
      name: isEs ? 'Simulador de crisis' : 'Crash simulator',
      question: isEs ? '¿Cuánto aguantaría yo una caída así?' : 'Could I actually sit through a drop like that?',
      body: isEs
        ? 'Aplica caídas históricas reales sobre tu capital —la burbuja de 2000 (−49%), Lehman en 2008 (−56%), el COVID de 2020 (−34%)— y estima cuánto tardarías en recuperarte, con y sin aportaciones. Es una herramienta de comportamiento, no de predicción.'
        : 'Applies real historical crashes to your capital — the 2000 bubble (−49%), Lehman in 2008 (−56%), COVID in 2020 (−34%) — and estimates how long recovery would take, with and without contributions. It is a behavioural tool, not a forecast.'
    },
    {
      path: '/herramientas/calculadora-precio-medio',
      badge: isEs ? 'Contabilidad' : 'Accounting',
      name: isEs ? 'Calculadora de precio medio' : 'Average price calculator',
      question: isEs ? '¿A qué precio tengo esto realmente?' : 'What did I really pay for this?',
      body: isEs
        ? 'Precio medio ponderado de compra a partir de tus operaciones, contando ventas, dividendos y comisiones. Para quien lleva años aportando a plazos y ya perdió la cuenta de su coste real.'
        : 'Weighted average purchase price from your own transactions, counting sells, dividends and fees. For anyone who has been contributing for years and lost track of their real cost basis.'
    },
    {
      path: '/herramientas/acumulacion-vs-distribucion',
      soloEs: true,
      badge: 'Dividendos',
      name: 'Acumulación vs distribución',
      question: '¿Cuánto me cuesta cobrar los dividendos?',
      body:
        'Compara un fondo de acumulación con uno de distribución sobre tu horizonte, aplicando la escala del ahorro española a cada dividendo cobrado. Sirve para ver en euros lo que cuesta esa comodidad.'
    },
    {
      path: '/herramientas/cuando-puedo-recomprar',
      soloEs: true,
      badge: 'Pérdidas',
      name: '¿Cuándo puedo recomprar?',
      question: 'Vendí con pérdidas. ¿Cuánto tengo que esperar?',
      body:
        'La regla de antiaplicación del IRPF con la fecha exacta a partir de la cual puedes recomprar: dos meses para ETFs y acciones, doce para participaciones de fondos. Recomprar antes no pierde la pérdida, la aplaza.'
    }
  ]);

  /**
   * Las que se muestran en el idioma que se está sirviendo.
   *
   * En inglés se caen las dos españolas: la alternativa era una tarjeta en español dentro
   * de una página `/en/` —que además puede disparar `checkSpanishLeak` de `seo:audit`— o
   * traducir el texto de una calculadora que lleva a una página en español. Ninguna de las
   * dos es mejor que no mostrarla.
   */
  const visibles = $derived(tools.filter((tool) => isEs || !tool.soloEs));

  /**
   * El recorrido que las encadena, y la razón de que exista esta sección no es
   * decorativa: **este índice era la página con menos contenido propio del sitio** —2.026
   * caracteres en `<main>`, de los cuales buena parte son el menú y el pie que se repiten en
   * las 70 URLs— y Search Console reportaba `/en/herramientas` como «soft 404», es decir un
   * 200 sin contenido suficiente que se niega a indexar. Un índice de tarjetas no le dice a
   * un buscador nada que no diga cualquier otro índice.
   *
   * El orden no es el del menú: es el que le sirve a alguien que empieza, de lo que se puede
   * decidir con datos ciertos (el coste) a lo que sólo se sabe mirando hacia atrás (el coste
   * real de lo que ya compraste).
   */
  const steps = $derived([
    {
      n: 1,
      title: isEs ? 'Primero el coste, que es el único dato seguro' : 'Cost first — the only certain number',
      body: isEs
        ? 'La rentabilidad futura de un índice no la sabe nadie; su comisión está escrita. Es la única variable de tu cartera que puedes fijar hoy y que se cumplirá los próximos cuarenta años, así que es por donde conviene empezar. Un 0,10 % de diferencia sobre 100.000 € no son 100 € al año: son 100 € el primer año y el interés compuesto de todos los que faltan.'
        : 'Nobody knows an index\'s future return; its fee is written down. It is the only variable in your portfolio you can fix today and that will hold for the next forty years, so it is where to start. A 0.10% difference on €100,000 is not €100 a year: it is €100 the first year, plus the compounding of every year after that.'
    },
    {
      n: 2,
      title: isEs ? 'Después, si de verdad toca mover algo' : 'Then, whether anything actually needs moving',
      body: isEs
        ? 'Ver la cartera torcida no es motivo suficiente para tocarla. Un rebalanceo tiene tres costes —comisiones, horquilla y peaje fiscal si obliga a vender— y hay desviaciones que cuestan menos aguantarlas que arreglarlas. La decisión depende de cuánto te has desviado, de cuánto tiempo llevas así y de si puedes corregirlo aportando en vez de vendiendo.'
        : 'Seeing your portfolio skewed is not reason enough to touch it. Rebalancing has three costs — fees, spread, and a tax toll if it forces a sale — and some drifts are cheaper to live with than to fix. The decision depends on how far you have drifted, how long you have been there, and whether you can correct it by contributing rather than selling.'
    },
    {
      n: 3,
      title: isEs ? 'La caída, antes de que llegue' : 'The crash, before it arrives',
      body: isEs
        ? 'La pregunta de una crisis no es cuánto cae el índice, es si tú te quedas. Un −56 % como el de 2008 en abstracto no dice nada; sobre tu capital, con tu cifra, con los meses que tardaría en recuperarse, sí. Se usa en frío, cuando no está pasando: durante la caída ya no es una simulación, es una decisión.'
        : 'The question in a crisis is not how far the index falls, it is whether you stay. A −56% like 2008 means nothing in the abstract; against your capital, with your number, with the months recovery would take, it does. Use it cold, when nothing is happening: during the fall it is no longer a simulation, it is a decision.'
    },
    {
      n: 4,
      title: isEs ? 'Y al final, qué tienes realmente' : 'And finally, what you actually hold',
      body: isEs
        ? 'Después de años aportando a plazos, con alguna venta y algún dividendo por medio, casi nadie sabe a qué precio tiene lo que tiene. Y sin ese número no hay forma de saber si vas ganando ni de calcular lo que deberías a Hacienda el día que vendas. Es contabilidad, no opinión.'
        : 'After years of instalments, with the odd sale and dividend in between, almost nobody knows what price they actually paid. Without that number there is no way to tell whether you are up, or to work out what you would owe the tax office the day you sell. It is accounting, not opinion.'
    }
  ]);

  /**
   * Preguntas reales, no relleno: las que decide alguien antes de abrir una
   * calculadora ajena. Deliberadamente **no repiten** lo que ya dicen las tarjetas ni la
   * nota de «por qué gratis», porque duplicar texto dentro de la misma página no añade
   * contenido, sólo longitud.
   */
  const faqs = $derived([
    {
      q: isEs ? '¿Sirven si mi cartera no es una 80/20?' : 'Do they work if my portfolio is not an 80/20?',
      a: isEs
        ? 'Sí. Los pesos los pones tú: pueden ser dos fondos o nueve, con los porcentajes que hayas decidido. Ninguna asume una distribución concreta ni te propone otra.'
        : 'Yes. You set the weights: two funds or nine, with whatever percentages you decided. None of them assumes a particular allocation or suggests a different one.'
    },
    {
      q: isEs ? '¿Valen para fondos indexados y para ETF?' : 'Do they cover index funds and ETFs?',
      a: isEs
        ? 'Para los dos, con una diferencia que importa en España: entre fondos de inversión se puede traspasar sin tributar, y un ETF que replica el mismo índice no. Eso cambia el coste de un rebalanceo, y es la razón de que la pregunta fiscal esté dentro del checklist.'
        : 'Both, with one difference that matters in Spain: you can transfer between mutual funds without triggering tax, while an ETF tracking the same index cannot. That changes what a rebalance costs, which is why the tax question sits inside the checklist.'
    },
    {
      q: isEs ? '¿Qué datos tengo que tener a mano?' : 'What figures do I need to hand?',
      a: isEs
        ? 'Poco: el valor actual de cada posición y su TER para la de costes, tus objetivos para el checklist, y tus compras con fecha e importe para el precio medio. Nada de contraseñas ni de conectar el bróker.'
        : 'Not much: the current value of each holding and its TER for the cost one, your targets for the checklist, and your purchases with dates and amounts for the average price. No passwords, no connecting your broker.'
    },
    {
      q: isEs ? '¿Esto sustituye a un asesor?' : 'Does this replace an adviser?',
      a: isEs
        ? 'No, y ninguna de ellas te dice qué comprar. Calculan consecuencias de decisiones que ya has tomado —lo que cuesta una comisión, lo que costaría un rebalanceo, lo que aguantarías en una caída— para que decidas con el número delante en vez de con una intuición.'
        : 'No, and none of them tells you what to buy. They compute the consequences of decisions you have already made — what a fee costs, what a rebalance would cost, what you could sit through in a crash — so you decide with the number in front of you instead of on a hunch.'
    }
  ]);

  const schemaData = $derived({
    '@context': 'https://schema.org',
    '@graph': [
      /**
       * `FAQPage` sobre las preguntas que la página muestra de verdad. Se declara aquí, en
       * el `@graph` que ya existía, y no como un segundo bloque de JSON-LD: dos bloques
       * compiten por describir la misma URL. Y sólo se declara porque las preguntas están
       * visibles en el HTML — marcar una FAQ que el usuario no puede leer es justo lo que
       * las guías de datos estructurados prohíben.
       */
      {
        '@type': 'FAQPage',
        mainEntity: faqs.map((faq) => ({
          '@type': 'Question',
          name: faq.q,
          acceptedAnswer: { '@type': 'Answer', text: faq.a }
        }))
      },
      // ⚠️ Aquí había un `BreadcrumbList`, y se fue con la miga de pan que lo respaldaba:
      // marcar un rastro de navegación que no está en la página es describir contenido
      // invisible, que es justo lo que retira un resultado enriquecido. En una página de
      // primer nivel el rastro era además «Inicio / Herramientas», que no dice nada que el
      // `h1` no diga ya.
      {
        '@type': 'CollectionPage',
        name: metaTitle,
        description: metaDesc,
        url: canonical,
        inLanguage: lang,
        isPartOf: { '@type': 'WebSite', name: 'CoreBalance', url: SITE_URL },
        /**
         * ⚠️ **`localeLink`, no `localizePath`, y la diferencia es un 404 silencioso.**
         * `localizePath` prefija `/en` sin comprobar nada, así que en la versión inglesa
         * este `ItemList` emitía `…/en/herramientas/cuando-puedo-recomprar`, una URL que no
         * existe. `localeLink` sí comprueba `isBilingualRoute` y devuelve el path intacto
         * cuando la ruta no tiene variante de idioma — que es exactamente lo que ya hacía
         * bien el `href` de las tarjetas, y por eso el defecto era asimétrico.
         *
         * Y no lo cazaba ningún guarda: `checkLinks` de `seo-audit.mjs` solo mira los
         * `href` del HTML, no las URL dentro de un bloque JSON-LD, y `checkJsonLd` valida
         * que parsee y que estén los campos obligatorios, no que las `url` resuelvan.
         *
         * Se listan las `visibles`, no las `tools`: marcar en inglés dos elementos que la
         * página inglesa no muestra es describir contenido invisible.
         */
        mainEntity: {
          '@type': 'ItemList',
          numberOfItems: visibles.length,
          itemListElement: visibles.map((tool, i) => ({
            '@type': 'ListItem',
            position: i + 1,
            name: tool.name,
            description: tool.question,
            url: absoluteUrl(localeLink(tool.path, lang))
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
  image={pageOgImage('herramientas', lang)}
  jsonLd={schemaData}
/>

<div class="indice">
  <LandingNavBar onStart={() => goto($link('/'))} />

  <main>
    <CabeceraPagina
      titulo={isEs ? 'Herramientas gratis para el inversor indexado' : 'Free tools for index investors'}
      entradilla={isEs
          ? 'Invertir en indexados es sencillo de explicar y difícil de sostener. Lo que se lleva la rentabilidad a largo plazo casi nunca es la elección del índice: son las comisiones que no miraste, el peaje fiscal de un rebalanceo mal cronometrado y la venta en el peor mes de una caída.'
          : 'Index investing is simple to explain and hard to sustain. What eats long-term returns is almost never the choice of index: it is the fees you never checked, the tax toll of a badly timed rebalance, and selling in the worst month of a drawdown.'}
    >
      <p class="pub-entradilla">
        {isEs
          ? 'Estas herramientas atacan cada una de esas decisiones y responden a una sola pregunta. Son gratuitas, no piden registro y calculan en tu navegador: ningún dato que escribas sale de tu dispositivo.'
          : 'These tools take on one of those decisions each, and answer a single question. They are free, ask for no sign-up, and run in your browser: nothing you type leaves your device.'}
      </p>
    </CabeceraPagina>

    <ul class="herramientas">
      {#each visibles as tool (tool.path)}
        <li>
          <a href={$link(tool.path)}>
            <span class="tema">{tool.badge}</span>
            <h2>{tool.name}</h2>
            <p class="pregunta">{tool.question}</p>
            <p>{tool.body}</p>
            <span class="abrir">{isEs ? 'Abrir herramienta →' : 'Open tool →'}</span>
          </a>
        </li>
      {/each}
    </ul>

    <section class="orden">
      <div>
        <h2 class="pub-seccion">{isEs ? 'En qué orden usarlas' : 'What order to use them in'}</h2>
        <p class="pub-entradilla">
          {isEs
          ? 'No hace falta usarlas todas, ni en este orden. Pero si estás montando la cartera ahora, éste es el recorrido que evita el error más caro de cada etapa.'
          : 'You do not need them all, nor in this order. But if you are building the portfolio now, this is the path that avoids the most expensive mistake at each stage.'}
        </p>
      </div>
      <ol>
        {#each steps as step (step.n)}
          <li>
            <span class="numero" aria-hidden="true">{step.n}</span>
            <div>
              <h3>{step.title}</h3>
              <p>{step.body}</p>
            </div>
          </li>
        {/each}
      </ol>
    </section>

    <section class="preguntas">
      <h2 class="pub-seccion">{isEs ? 'Preguntas frecuentes' : 'Frequently asked questions'}</h2>
      <dl>
        {#each faqs as faq (faq.q)}
          <div>
            <dt>{faq.q}</dt>
            <dd>{faq.a}</dd>
          </div>
        {/each}
      </dl>
    </section>
  </main>

  <Cierre
    titulo={isEs ? '¿Por qué gratis y sin registro?' : 'Why free and with no sign-up?'}
    texto={isEs
          ? 'Porque una calculadora que te pide el correo antes de darte un número no es una calculadora, es un formulario. Ninguna de estas herramientas guarda lo que escribes ni lo envía a un servidor, y no hay versión de pago detrás. Si quieres llevar el seguimiento completo de tu cartera —con tu libro de operaciones, precios en vivo y el reparto exacto de cada aportación— eso es la app, y también es gratis.'
          : 'Because a calculator that asks for your email before giving you a number is not a calculator, it is a form. None of these tools store what you type or send it to a server, and there is no paid tier behind them. If you want full portfolio tracking — your transaction ledger, live prices and the exact split of every contribution — that is the app, and it is free too.'}
    boton={isEs ? 'Ver la calculadora de rebalanceo' : 'See the rebalancing calculator'}
    href="/dashboard"
  />
  <LandingFooter />
</div>

<style>
  .indice {
    min-height: 100vh;
    overflow-x: clip;
    background: var(--bg-primary);
    color: var(--text-primary);
  }

  main {
    max-width: 1320px;
    margin: 0 auto;
    padding: 7.5rem 1.5rem 5rem;
  }

  ul,
  ol,
  dl {
    margin: 0;
    padding: 0;
    list-style: none;
  }

  p,
  dd {
    margin: 0;
    line-height: 1.6;
    color: var(--text-secondary);
  }

  .herramientas a {
    display: block;
    height: 100%;
    padding: 1.4rem 0 2.25rem;
    border-top: 2px solid var(--text-primary);
    color: var(--text-primary);
    text-decoration: none;
  }

  .tema {
    font-size: var(--texto-m);
    color: var(--text-muted);
  }

  .herramientas h2 {
    margin: 0.2rem 0 0.6rem;
    font-family: var(--fuente-titular);
    font-stretch: 75%;
    font-size: var(--titulo-m);
    font-weight: 700;
    line-height: 1.05;
    letter-spacing: -0.01em;
  }

  .herramientas .pregunta {
    margin-bottom: 0.4rem;
    font-weight: 700;
    color: var(--text-primary);
  }

  .abrir {
    display: inline-block;
    margin-top: 0.9rem;
    font-weight: 700;
    text-decoration: underline transparent;
    text-underline-offset: 0.25em;
  }

  a:hover .abrir {
    text-decoration-color: currentColor;
  }

  .orden,
  .preguntas {
    display: grid;
    gap: 2.5rem;
    margin-top: 5rem;
  }

  .orden .pub-entradilla {
    margin-top: 1rem;
  }

  ol li {
    display: grid;
    grid-template-columns: 3.5rem minmax(0, 1fr);
    padding: 1.5rem 0;
    border-top: 2px solid var(--text-primary);
  }

  .numero {
    font-family: var(--fuente-titular);
    font-stretch: 75%;
    font-size: var(--titulo-l);
    font-weight: 700;
    line-height: 0.9;
  }

  h3,
  dt {
    margin: 0 0 0.4rem;
    font-size: var(--texto-l);
    font-weight: 700;
  }

  dl div {
    padding: 1.4rem 0;
    border-top: 2px solid var(--text-primary);
  }

  dd {
    max-width: 42rem;
  }

  @media (min-width: 1024px) {
    main {
      padding: 9rem 2.5rem 7rem;
    }

    .herramientas {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      column-gap: 4rem;
    }

    .orden,
    .preguntas {
      grid-template-columns: minmax(0, 1fr) minmax(0, 1.2fr);
      gap: 4rem;
      margin-top: 7rem;
    }
  }
</style>
