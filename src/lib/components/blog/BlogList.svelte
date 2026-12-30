<script lang="ts">
  import LandingNavBar from '$lib/components/landing/LandingNavBar.svelte';
  import LandingFooter from '$lib/components/landing/LandingFooter.svelte';
  import CabeceraPagina from '$lib/components/publico/CabeceraPagina.svelte';
  import type { Post, Tool } from '$lib/blog';
  import { goto } from '$app/navigation';
  import { localeLink, localizePath } from '$lib/i18n/routing';

  let { posts = [], lang = 'es', tools = [] }: {
    posts: Post[];
    lang: 'es' | 'en';
    tools: Tool[];
  } = $props();

  // Diccionario simple de traducciones internas
  const t = $derived(lang === 'en' ? {
    title: 'CoreBalance Blog',
    subtitle: 'Guides, analysis, and tips on passive investing, index funds, and portfolio rebalancing.',
    noPosts: 'No articles published yet.',
    backToHome: 'Back to home',
    breadcrumb: 'Home',
    toolsSection: 'Interactive Tools',
    toolsSubtitle: 'Free calculators and resources to help you manage your portfolio.',
    readTime: (min: number) => `${min} min read`
  } : {
    title: 'Blog de CoreBalance',
    subtitle: 'Guías, análisis y consejos sobre inversión pasiva, fondos indexados y rebalanceo de carteras.',
    noPosts: 'No hay artículos publicados todavía.',
    backToHome: 'Volver al inicio',
    breadcrumb: 'Inicio',
    toolsSection: 'Herramientas Interactivas',
    toolsSubtitle: 'Calculadoras y recursos gratuitos para gestionar tu cartera mejor.',
    readTime: (min: number) => `${min} min de lectura`
  });

  const homePath = $derived(localizePath('/', lang));

  function formatPostDate(dateStr: string) {
    const options: Intl.DateTimeFormatOptions = { year: 'numeric', month: 'long', day: 'numeric' };
    return new Date(dateStr).toLocaleDateString(lang === 'es' ? 'es-ES' : 'en-US', options);
  }
</script>

<div class="blog-page">
  <LandingNavBar onStart={() => goto(homePath)} />

  <main class="blog-container">
    <CabeceraPagina
      titulo={t.title}
      entradilla={t.subtitle}
      migas={[{ texto: t.breadcrumb, href: homePath }, { texto: 'Blog' }]}
    />

    {#if tools.length > 0}
      <section class="tools">
        <div>
          <h2>{t.toolsSection}</h2>
          <p>{t.toolsSubtitle}</p>
        </div>
        {#each tools as tool (tool.url)}
          <a href={localeLink(tool.url, lang)}>
            <h3>{tool.title[lang]} →</h3>
            <p>{tool.description[lang]}</p>
          </a>
        {/each}
      </section>
    {/if}

    {#if posts.length === 0}
      <p class="no-posts">{t.noPosts}</p>
      <a class="pub-boton-borde se-invierte" href={homePath}>{t.backToHome}</a>
    {:else}
      <ol class="posts">
        {#each posts as post (post.slug)}
          <li>
            <a href={`/blog/${post.slug}`}>
              <span class="post-meta">
                <time datetime={post.publishDate}>{formatPostDate(post.publishDate)}</time>
                <span>{t.readTime(post.readingMinutes ?? 3)}</span>
              </span>
              <span class="post-texto">
                <h2>{post.title}</h2>
                <span class="post-description">{post.description}</span>
                <span class="post-tags">{post.tags.join(', ')}</span>
              </span>
            </a>
          </li>
        {/each}
      </ol>
    {/if}
  </main>

  <LandingFooter />
</div>

<style>
  .blog-page {
    display: flex;
    flex-direction: column;
    min-height: 100vh;
    background: var(--bg-primary);
    color: var(--text-primary);
  }

  .blog-container {
    flex-grow: 1;
    width: 100%;
    max-width: 1320px;
    margin: 0 auto;
    padding: 7.5rem 1.5rem 5rem;
  }

  .tools {
    display: grid;
    gap: 1.25rem;
    margin-bottom: 3rem;
    padding: 1.25rem 0;
    border-top: 1px solid var(--border-subtle);
  }

  .tools h2,
  .tools h3 {
    margin: 0 0 0.25rem;
    font-size: var(--texto-base);
    font-weight: 700;
    line-height: 1.4;
    color: var(--text-primary);
  }

  .tools p {
    margin: 0;
    font-size: var(--texto-m);
    line-height: 1.55;
    color: var(--text-secondary);
  }

  .tools a {
    text-decoration: none;
  }

  .tools a:hover h3,
  .posts a:hover h2 {
    text-decoration-color: currentColor;
  }

  .tools h3,
  .posts h2 {
    text-decoration: underline transparent;
    text-underline-offset: 0.2em;
  }

  .no-posts {
    margin: 0 0 1.5rem;
    color: var(--text-secondary);
  }

  .posts {
    list-style: none;
    margin: 0;
    padding: 0;
  }

  .posts a {
    display: grid;
    gap: 0.6rem;
    padding: 1.25rem 0 1.75rem;
    border-top: 2px solid var(--text-primary);
    text-decoration: none;
  }

  .posts li:first-child a {
    border-top-width: 3px;
  }

  .post-meta {
    display: flex;
    flex-wrap: wrap;
    gap: 0 1rem;
    font-size: var(--texto-m);
    line-height: 1.6;
    color: var(--text-muted);
  }

  .post-texto {
    display: block;
    max-width: 46rem;
  }

  .posts h2 {
    margin: 0 0 0.6rem;
    font-family: var(--fuente-titular);
    font-stretch: 75%;
    font-size: var(--titulo-s);
    font-weight: 700;
    line-height: 1.08;
    letter-spacing: -0.01em;
    text-wrap: balance;
    color: var(--text-primary);
  }

  .posts li:first-child h2 {
    font-size: clamp(2.1rem, 4.4vw, 3.4rem);
    line-height: 1;
    letter-spacing: -0.02em;
  }

  .post-description {
    display: block;
    line-height: 1.6;
    color: var(--text-secondary);
  }

  .posts li:first-child .post-description {
    font-size: var(--texto-l);
  }

  .post-tags {
    display: block;
    margin-top: 0.6rem;
    font-size: var(--texto-m);
    color: var(--text-muted);
  }

  @media (min-width: 1024px) {
    .blog-container {
      padding: 9rem 2.5rem 7rem;
    }

    .tools {
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 3rem;
      margin-bottom: 4rem;
    }

    .posts a {
      grid-template-columns: minmax(0, 1fr) minmax(0, 46rem);
      gap: 4rem;
      padding: 1.5rem 0 2.25rem;
    }

    .posts li:first-child a {
      padding-bottom: 3.5rem;
    }

    .post-meta {
      flex-direction: column;
    }
  }
</style>
