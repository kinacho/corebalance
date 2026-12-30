<script lang="ts">
  import type { Post, RelatedPost } from '$lib/blog';
  import { postOgImage } from '$lib/blog';
  import { goto } from '$app/navigation';
  import LandingNavBar from '$lib/components/landing/LandingNavBar.svelte';
  import LandingFooter from '$lib/components/landing/LandingFooter.svelte';
  import CabeceraPagina from '$lib/components/publico/CabeceraPagina.svelte';
  import Cierre from '$lib/components/publico/Cierre.svelte';
  import RelatedReading from './RelatedReading.svelte';
  import SeoHead from '$lib/components/seo/SeoHead.svelte';
  import { AUTHOR } from '$lib/seo/author';
  import { SITE_URL, absoluteUrl, localizePath } from '$lib/i18n/routing';
  import { familiaDeCta, type CtaFamilia } from '$lib/blog-cta';

  let { post, related = [] }: { post: Post; related?: RelatedPost[] } = $props();

  /**
   * La llamada a la acción, según de qué hable el post.
   *
   * Había una sola para los 42, y le pedía rebalancear su cartera a quien llegaba
   * buscando **qué fondo comprar** — que es de dónde viene la mayor parte del tráfico
   * (~1.020 impresiones de 3.700, medido el 11-ago-2026). Alguien así no tiene cartera
   * todavía: la oferta correcta es la cartera de ejemplo, no un cálculo sobre nada.
   *
   * ⚠️ El botón sigue apuntando a la **landing**, no a `/dashboard`, y eso no es un
   * descuido: el guardián del dashboard rebota a quien no tiene sesión ni posiciones, así
   * que un enlace directo devolvería al lector a la landing dando un salto de más. Además
   * el botón de la cartera de ejemplo vive allí.
   *
   * Qué familia toca lo decide `$lib/blog-cta` a partir de las etiquetas que el post ya
   * trae; aquí solo vive el texto, que es lo propio del componente.
   */
  const CTA_COPY: Record<'es' | 'en', Record<CtaFamilia, { ctaTitle: string; ctaDesc: string; ctaBtn: string }>> = {
    es: {
      importar: {
        ctaTitle: '¿Y si dejas de pelearte con la hoja de cálculo?',
        ctaDesc:
          'Sube el CSV de tu bróker y CoreBalance reconstruye tus posiciones, su coste medio y lo que llevas ganado. Gratis, sin registro y sin que tus datos salgan del navegador.',
        ctaBtn: 'Importar mi cartera'
      },
      fiscalidad: {
        ctaTitle: '¿Cuánto te costaría rebalancear vendiendo?',
        ctaDesc:
          'CoreBalance compara las dos vías con tus números: traspasar entre fondos con diferimiento fiscal, o vender y tributar. Con FIFO, los tramos del ahorro y la regla de los dos meses.',
        ctaBtn: 'Calcular mi traspaso'
      },
      comparar: {
        ctaTitle: '¿Sabes cuánto se solapan los fondos que estás comparando?',
        ctaDesc:
          'Dos fondos distintos pueden apuntar a las mismas empresas. CoreBalance te enseña qué hay dentro de cada uno y cuánto se pisan — pruébalo con la cartera de ejemplo, sin meter nada tuyo.',
        ctaBtn: 'Ver la cartera de ejemplo'
      },
      rebalancear: {
        ctaTitle: '¿Listo para rebalancear tu cartera?',
        ctaDesc:
          'Introduce tus fondos o ETFs, define tus porcentajes objetivo y obtén los cálculos exactos al instante. Gratis, sin registro y 100% privado en tu navegador.',
        ctaBtn: 'Probar calculadora gratis'
      }
    },
    en: {
      importar: {
        ctaTitle: 'Done fighting with the spreadsheet?',
        ctaDesc:
          "Upload your broker's CSV and CoreBalance rebuilds your positions, their average cost and what you have actually gained. Free, no signup, and your data never leaves the browser.",
        ctaBtn: 'Import my portfolio'
      },
      fiscalidad: {
        ctaTitle: 'What would rebalancing by selling actually cost you?',
        ctaDesc:
          'CoreBalance compares both routes with your own numbers: transferring between funds with tax deferral, or selling and paying. With FIFO, the savings brackets and the wash-sale window.',
        ctaBtn: 'Calculate my transfer'
      },
      comparar: {
        ctaTitle: 'Do you know how much the funds you are comparing overlap?',
        ctaDesc:
          'Two different funds can point at the same companies. CoreBalance shows what is inside each one and how much they overlap — try it on the example portfolio, without entering anything of yours.',
        ctaBtn: 'See the example portfolio'
      },
      rebalancear: {
        ctaTitle: 'Ready to rebalance your portfolio?',
        ctaDesc:
          'Enter your funds or ETFs, set your target percentages, and get the exact calculation instantly. Free, no signup required, and 100% private in your browser.',
        ctaBtn: 'Try free calculator'
      }
    }
  };

  // El idioma lo manda el propio post, no el store global: un post en inglés se
  // prerenderiza en build (sin cookie → locale 'es') y antes eso hacía que el
  // HTML servido a Googlebot llevara la interfaz en español sobre texto inglés.
  const currentLang = $derived(post.lang);
  const isEs = $derived(currentLang === 'es');

  const t = $derived({
    back: isEs ? 'Volver al blog' : 'Back to blog',
    breadcrumbHome: isEs ? 'Inicio' : 'Home',
    breadcrumbBlog: 'Blog',
    ...CTA_COPY[isEs ? 'es' : 'en'][familiaDeCta(post.tags)],
    readTime: (min: number) => (isEs ? `${min} min de lectura` : `${min} min read`),
    authorPrefix: isEs ? 'Por' : 'By',
    updatedOn: isEs ? 'Actualizado el' : 'Updated on',
    relatedTitle: isEs ? 'Seguir leyendo' : 'Keep reading',
    relatedSubtitle: isEs
        ? 'Artículos relacionados con este tema'
        : 'Articles related to this topic',
    summaryTitle: isEs ? 'Resumen rápido' : 'Quick summary'
  });

  // Antes estaba cableado a "3 min"; ahora lo calcula en build el plugin remark
  // de svelte.config.js a partir del texto real del artículo.
  const readingMinutes = $derived(post.readingMinutes ?? 3);

  /** Sólo mostramos "actualizado" si de verdad es posterior a la publicación. */
  const wasUpdated = $derived(
    Boolean(post.updatedDate) && post.updatedDate !== post.publishDate
  );

  const homePath = $derived(localizePath('/', currentLang));
  const blogPath = $derived(localizePath('/blog', currentLang));
  const postUrl = $derived(absoluteUrl(`/blog/${post.slug}`));
  const ogImage = $derived(postOgImage(post));

  function formatPostDate(dateStr: string) {
    const options: Intl.DateTimeFormatOptions = { year: 'numeric', month: 'long', day: 'numeric' };
    return new Date(dateStr).toLocaleDateString(isEs ? 'es-ES' : 'en-US', options);
  }

  /**
   * FAQPage cuando el artículo tiene de verdad una sección de preguntas (dos o
   * más). Las parejas las extrae en build el plugin remark, así que el schema no
   * puede desincronizarse del texto visible, que es justo lo que Google penaliza.
   *
   * Nota: desde 2023 Google sólo muestra el rich result de FAQ a sitios
   * gubernamentales y sanitarios, así que esto ya no decora la SERP. Sigue
   * mereciendo la pena porque Bing lo usa y los buscadores generativos leen las
   * parejas pregunta/respuesta para citar la respuesta directa.
   */
  const faqSchema = $derived(
    (post.faq?.length ?? 0) >= 2
      ? {
          '@context': 'https://schema.org',
          '@type': 'FAQPage',
          'inLanguage': post.lang,
          'mainEntity': post.faq!.map((entry) => ({
            '@type': 'Question',
            'name': entry.question,
            'acceptedAnswer': { '@type': 'Answer', 'text': entry.answer }
          }))
        }
      : null
  );

  // Generamos el schema JSON-LD de Article y Breadcrumb
  const jsonLd = $derived([
    {
      '@context': 'https://schema.org',
      '@type': 'BlogPosting',
      'headline': post.title,
      'description': post.description,
      // El resumen también en el schema: es la respuesta corta que un motor
      // generativo puede citar sin tener que resumir el artículo por su cuenta.
      ...(post.summary?.length ? { 'abstract': post.summary.join(' ') } : {}),
      'image': `${SITE_URL}${ogImage}`,
      'datePublished': post.publishDate,
      'dateModified': post.updatedDate || post.publishDate,
      'inLanguage': post.lang,
      'wordCount': post.wordCount,
      'timeRequired': `PT${readingMinutes}M`,
      'author': {
        '@type': 'Person',
        '@id': `${SITE_URL}${AUTHOR.path}#person`,
        'name': post.author,
        'url': absoluteUrl(localizePath(AUTHOR.path, currentLang))
      },
      'publisher': {
        '@type': 'Organization',
        '@id': `${SITE_URL}/#org`,
        'name': 'CoreBalance',
        'logo': { '@type': 'ImageObject', 'url': `${SITE_URL}/logo.png` }
      },
      'mainEntityOfPage': { '@type': 'WebPage', '@id': postUrl }
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      'itemListElement': [
        { '@type': 'ListItem', 'position': 1, 'name': t.breadcrumbHome, 'item': absoluteUrl(homePath) },
        { '@type': 'ListItem', 'position': 2, 'name': t.breadcrumbBlog, 'item': absoluteUrl(blogPath) },
        { '@type': 'ListItem', 'position': 3, 'name': post.title, 'item': postUrl }
      ]
    },
    ...(faqSchema ? [faqSchema] : [])
  ]);

  const Content = $derived(post.content);
</script>

<!--
  ⚠️ El título va **sin** sufijo « | CoreBalance», y es un cambio medido, no estético.

  Ese sufijo costaba 14 caracteres en cada uno de los 42 posts, sobre un presupuesto de
  ~60 que Google trunca: 20 de los 27 títulos que `npm run seo:audit` marcaba como
  truncados lo estaban **solo** por él. Y no aportaba marca, porque Google ya pinta el
  dominio encima del título en el resultado — era la misma información dos veces, pagada
  con la parte del título que sí responde a la consulta.

  Medido el 11-ago-2026 en Search Console (3 meses): la consulta «corebalance» son 21
  impresiones de 3.700. No hay marca que proteger todavía; sí hay títulos que truncar.

  Las páginas que NO son del blog conservan su sufijo: ahí el título es de producto y la
  marca sí es lo que se busca.
-->
<SeoHead
  title={post.title}
  description={post.description}
  path={`/blog/${post.slug}`}
  lang={currentLang}
  image={ogImage}
  ogType="article"
  bilingual={false}
  altEs={post.slugs?.es ? absoluteUrl(`/blog/${post.slugs.es}`) : null}
  altEn={post.slugs?.en ? absoluteUrl(`/blog/${post.slugs.en}`) : null}
  jsonLd={jsonLd}
/>

<div class="blog-post-page">
  <LandingNavBar onStart={() => goto(homePath)} />

  <main>
    <article class="post-container">
      <CabeceraPagina
        titulo={post.title}
        migas={[
          { texto: t.breadcrumbHome, href: homePath },
          { texto: t.breadcrumbBlog, href: blogPath },
          { texto: post.title }
        ]}
      >
        <p class="post-meta">
          <time datetime={post.publishDate}>{formatPostDate(post.publishDate)}</time>
          <span>{t.readTime(readingMinutes)}</span>
          <span>
            {t.authorPrefix}
            <a href={localizePath(AUTHOR.path, currentLang)} rel="author">{post.author}</a>
          </span>
          {#if wasUpdated}
            <!-- Visible, no sólo en el schema: la frescura que se ve es la que
                 premian tanto Google como los buscadores generativos. -->
            <span>
              {t.updatedOn} <time datetime={post.updatedDate}>{formatPostDate(post.updatedDate)}</time>
            </span>
          {/if}
        </p>
      </CabeceraPagina>

      <div class="columnas">
        {#if post.summary?.length}
          <!-- Resumen answer-first: es el primer bloque que responde directo a la
               pregunta del artículo, que es justo lo que citan los buscadores
               generativos. -->
          <aside class="post-summary" aria-labelledby="summary-heading">
            <h2 id="summary-heading">{t.summaryTitle}</h2>
            <ul>
              {#each post.summary as point}
                <li>{point}</li>
              {/each}
            </ul>
          </aside>
        {/if}

        <div class="cuerpo">
          <!-- Cuerpo del post (Markdown renderizado) -->
          <div class="markdown-body">
            <Content />
          </div>
          <p class="post-tags">{post.tags.join(', ')}</p>
          <a href={blogPath} class="btn-back">← {t.back}</a>
        </div>
      </div>
    </article>

    <RelatedReading
      items={related}
      lang={currentLang}
      titulo={t.relatedTitle}
      subtitulo={t.relatedSubtitle}
    />

    <Cierre titulo={t.ctaTitle} texto={t.ctaDesc} boton={t.ctaBtn} href={homePath} />
  </main>

  <LandingFooter />
</div>

<style>
  .blog-post-page {
    min-height: 100vh;
    background: var(--bg-primary);
    color: var(--text-primary);
  }

  .post-container {
    max-width: 1320px;
    margin: 0 auto;
    padding: 7.5rem 1.5rem 5rem;
  }

  .post-meta {
    display: flex;
    flex-wrap: wrap;
    gap: 0.25rem 1.5rem;
    margin: 0;
    font-size: var(--texto-m);
    line-height: 1.6;
    color: var(--text-muted);
  }

  .post-meta a {
    color: var(--text-primary);
    text-decoration: underline;
    text-underline-offset: 0.25em;
  }

  .post-meta a:hover {
    color: var(--accent-blue-ink);
  }

  .columnas {
    display: grid;
    gap: 3rem;
  }

  .post-summary {
    align-self: start;
    padding-top: 1.25rem;
    border-top: 3px solid var(--text-primary);
  }

  .post-summary h2 {
    margin: 0 0 1rem;
    font-family: var(--fuente-titular);
    font-stretch: 75%;
    font-size: var(--titulo-s);
    font-weight: 700;
    line-height: 1.1;
    letter-spacing: -0.01em;
  }

  .post-summary ul {
    display: grid;
    gap: 0.75rem;
    margin: 0;
    padding-left: 1.1rem;
    list-style: disc;
  }

  .post-summary li {
    line-height: 1.55;
  }

  .cuerpo {
    min-width: 0;
    max-width: 46rem;
  }

  .post-tags {
    margin: 3rem 0 0;
    padding-top: 1rem;
    border-top: 1px solid var(--border-subtle);
    font-size: var(--texto-m);
    color: var(--text-muted);
  }

  .btn-back {
    display: inline-block;
    margin-top: 0.75rem;
    padding: 0.6rem 0;
    font-weight: 700;
    color: var(--text-primary);
    text-decoration: none;
  }

  .btn-back:hover {
    text-decoration: underline;
    text-underline-offset: 0.25em;
  }

  .markdown-body {
    font-size: var(--texto-l);
    line-height: 1.7;
    color: var(--text-secondary);
    overflow-wrap: break-word;
  }

  .markdown-body > :global(:first-child) { margin-top: 0; }
  .markdown-body :global(p) { margin-bottom: 1.5rem; }
  .markdown-body :global(strong) { color: var(--text-primary); }
  .markdown-body :global(:is(h2, h3)) { font-family: var(--fuente-titular); font-stretch: 75%; font-weight: 700; text-wrap: balance; color: var(--text-primary); }
  .markdown-body :global(h2) { margin: 4rem 0 1.25rem; font-size: clamp(1.9rem, 3.2vw, 2.5rem); line-height: 1.05; letter-spacing: -0.02em; }
  .markdown-body :global(h3) { margin: 2.5rem 0 0.75rem; font-size: var(--titulo-s); line-height: 1.1; letter-spacing: -0.01em; }
  /* Casi todos los `---` van pegados a un título, que ya abre sección él solo. */
  .markdown-body :global(hr) { margin: 3rem 0; border: 0; border-top: 1px solid var(--border-subtle); }
  .markdown-body :global(hr:has(+ :is(h2, h3))) { display: none; }
  /* El reinicio de Tailwind quita viñetas y números: los pasos de una guía salían sin numerar. */
  .markdown-body :global(ul), .markdown-body :global(ol) { padding-left: 1.5rem; margin-bottom: 1.5rem; }
  .markdown-body :global(ul) { list-style: disc; }
  .markdown-body :global(ol) { list-style: decimal; }
  .markdown-body :global(li) { margin-bottom: 0.4rem; }
  .markdown-body :global(li)::marker { color: var(--text-muted); }
  .markdown-body :global(blockquote) { margin: 2rem 0; padding-left: 1.25rem; border-left: 4px solid var(--border-strong); color: var(--text-primary); }
  .markdown-body :global(blockquote.aviso) { border-left-color: var(--accent-blue); }
  .markdown-body :global(blockquote > :last-child) { margin-bottom: 0; }
  .markdown-body :global(pre) { overflow-x: auto; margin: 2rem 0; padding: 1rem 1.25rem; border: 1px solid var(--border-strong); border-radius: var(--radio-m); font-size: var(--texto-m); line-height: 1.6; }
  /* Solo las tablas escritas en Markdown: las de los componentes traen clase y estilo propios. */
  .markdown-body :global(table:not([class])) { display: block; overflow-x: auto; border-collapse: collapse; margin: 2rem 0; font-size: var(--texto-base); line-height: 1.5; }
  .markdown-body :global(table:not([class]) :is(th, td)) { min-width: 7.5rem; padding: 0.75rem; text-align: left; vertical-align: top; border-bottom: 1px solid var(--border-subtle); }
  .markdown-body :global(table:not([class]) th) { border-bottom: 2px solid var(--text-primary); color: var(--text-primary); font-weight: 700; }
  .markdown-body :global(a) { color: var(--accent-blue-ink); text-decoration: underline; text-underline-offset: 0.2em; font-weight: 600; }

  @media (min-width: 768px) {
    .markdown-body :global(table:not([class])) { display: table; width: 100%; }
    .markdown-body :global(table:not([class]) :is(th, td)) { min-width: 0; }
  }

  @media (min-width: 1024px) {
    .post-container {
      padding: 9rem 2.5rem 7rem;
    }
  }

  @media (min-width: 1200px) {
    .columnas {
      grid-template-columns: minmax(0, 1fr) minmax(0, 46rem);
      gap: 4rem;
    }

    .post-summary {
      position: sticky;
      top: 6.5rem;
    }
  }
</style>
