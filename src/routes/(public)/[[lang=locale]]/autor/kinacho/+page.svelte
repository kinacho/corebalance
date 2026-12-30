<script lang="ts">
	import LandingNavBar from '$lib/components/landing/LandingNavBar.svelte';
	import LandingFooter from '$lib/components/landing/LandingFooter.svelte';
	import CabeceraPagina from '$lib/components/publico/CabeceraPagina.svelte';
	import SeoHead from '$lib/components/seo/SeoHead.svelte';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { link } from '$lib/i18n/link';
	import { absoluteUrl, localizePath, SITE_URL } from '$lib/i18n/routing';
	import { AUTHOR, GITHUB_REPO } from '$lib/seo/author';
	import { pageOgImage } from '$lib/seo/og';
	import type { Locales } from '$lib/i18n/i18n-types';
	import type { RelatedPost } from '$lib/blog';

	interface Props {
		data: { posts: RelatedPost[]; lang: Locales };
	}

	let { data }: Props = $props();

	const lang = $derived(data.lang);
	const isEs = $derived(lang === 'es');

	const t = $derived(
		isEs
			? {
					title: AUTHOR.headline.es,
					postsTitle: 'Artículos publicados',
					postsSubtitle: (n: number) => `${n} artículos en español sobre inversión indexada`,
					github: 'Perfil de GitHub',
					project: 'Código de CoreBalance',
					disclaimerTitle: 'Aviso',
					disclaimer:
						'CoreBalance es una herramienta de cálculo. Ni la aplicación ni los artículos de este blog constituyen asesoramiento financiero ni una recomendación de compra o venta de ningún producto.',
					readTime: (min: number) => `${min} min de lectura`,
					topics: 'Sobre lo que escribo'
				}
			: {
					title: AUTHOR.headline.en,
					postsTitle: 'Published articles',
					postsSubtitle: (n: number) => `${n} articles in English on index investing`,
					github: 'GitHub profile',
					project: 'CoreBalance source code',
					disclaimerTitle: 'Disclaimer',
					disclaimer:
						'CoreBalance is a calculation tool. Neither the app nor the articles on this blog are financial advice or a recommendation to buy or sell any product.',
					readTime: (min: number) => `${min} min read`,
					topics: 'What I write about'
				}
	);

	const metaTitle = $derived(
		isEs
			? `${AUTHOR.displayName} — autor en CoreBalance`
			: `${AUTHOR.displayName} — author at CoreBalance`
	);
	const metaDesc = $derived(AUTHOR.metaDescription[lang]);

	const bio = $derived(AUTHOR.bio[lang]);

	function formatDate(dateStr: string) {
		return new Date(dateStr).toLocaleDateString(isEs ? 'es-ES' : 'en-US', {
			year: 'numeric',
			month: 'long',
			day: 'numeric'
		});
	}

	const schema = $derived({
		'@context': 'https://schema.org',
		'@graph': [
			{
				'@type': 'ProfilePage',
				'@id': `${absoluteUrl(page.url.pathname)}#profile`,
				url: absoluteUrl(page.url.pathname),
				inLanguage: lang,
				name: metaTitle,
				mainEntity: { '@id': `${SITE_URL}${AUTHOR.path}#person` }
			},
			{
				'@type': 'Person',
				'@id': `${SITE_URL}${AUTHOR.path}#person`,
				name: AUTHOR.name,
				alternateName: AUTHOR.displayName,
				url: absoluteUrl(localizePath(AUTHOR.path, lang)),
				jobTitle: AUTHOR.jobTitle[lang],
				description: bio.join(' '),
				knowsAbout: AUTHOR.knowsAbout,
				sameAs: [AUTHOR.github, GITHUB_REPO],
				worksFor: { '@id': `${SITE_URL}/#org` }
			}
		]
	});
</script>

<SeoHead
	title={metaTitle}
	description={metaDesc}
	path={page.url.pathname}
	{lang}
	image={pageOgImage('autor', lang)}
	jsonLd={schema}
/>

<div class="author-page">
	<LandingNavBar onStart={() => goto($link('/'))} />

	<main class="author-container">
		<CabeceraPagina
			titulo={t.title}
			entradilla={AUTHOR.jobTitle[lang]}
			migas={[
				{ texto: isEs ? 'Inicio' : 'Home', href: $link('/') },
				{ texto: 'Blog', href: $link('/blog') },
				{ texto: AUTHOR.displayName }
			]}
		/>

		<section>
			<ul class="author-links">
				<li>
					<a href={AUTHOR.github} target="_blank" rel="me noopener noreferrer">{t.github}</a>
				</li>
				<li><a href={GITHUB_REPO} target="_blank" rel="noopener noreferrer">{t.project}</a></li>
			</ul>
			<div class="bio">
				{#each bio as paragraph}
					<p>{paragraph}</p>
				{/each}
			</div>
		</section>

		<section>
			<h2 class="pub-seccion">{t.topics}</h2>
			<ul>
				{#each isEs ? AUTHOR.temas : AUTHOR.knowsAbout as topic}
					<li class="tema">{topic}</li>
				{/each}
			</ul>
		</section>

		<section>
			<h2 class="pub-seccion">{t.disclaimerTitle}</h2>
			<p>{t.disclaimer}</p>
		</section>

		{#if data.posts.length > 0}
			<section>
				<div>
					<h2 class="pub-seccion">{t.postsTitle}</h2>
					<p class="posts-subtitle">{t.postsSubtitle(data.posts.length)}</p>
				</div>
				<ul>
					{#each data.posts as post (post.slug)}
						<li>
							<a class="post" href={`/blog/${post.slug}`}>
								<span class="post-title">{post.title}</span>
								<span class="post-meta">
									<time datetime={post.publishDate}>{formatDate(post.publishDate)}</time>
									· {t.readTime(post.readingMinutes ?? 3)}
								</span>
							</a>
						</li>
					{/each}
				</ul>
			</section>
		{/if}
	</main>

	<LandingFooter />
</div>

<style>
	.author-page {
		display: flex;
		flex-direction: column;
		min-height: 100vh;
		background: var(--bg-primary);
		color: var(--text-primary);
	}

	.author-container {
		flex-grow: 1;
		width: 100%;
		max-width: 1320px;
		margin: 0 auto;
		padding: 7.5rem 1.5rem 5rem;
	}

	section {
		display: grid;
		gap: 1.5rem;
		align-items: start;
		padding: 1.5rem 0 3rem;
		border-top: 3px solid var(--text-primary);
	}

	section p {
		margin: 0;
		line-height: 1.65;
		color: var(--text-secondary);
	}

	.bio {
		display: grid;
		gap: 1.25rem;
	}

	.bio p {
		font-size: var(--texto-l);
	}

	ul {
		list-style: none;
		margin: 0;
		padding: 0;
	}

	li {
		border-bottom: 1px solid var(--border-subtle);
	}

	.tema {
		padding: 0.7rem 0;
	}

	li:first-child > a,
	.tema:first-child {
		padding-top: 0;
	}

	a {
		display: block;
		padding: 0.9rem 0;
		font-weight: 700;
		color: var(--text-primary);
		text-decoration: underline;
		text-underline-offset: 0.25em;
	}

	a:hover {
		color: var(--accent-blue-ink);
	}

	.post {
		text-decoration: none;
	}

	.post:hover .post-title {
		text-decoration: underline;
	}

	.post-title,
	.post-meta {
		display: block;
		line-height: 1.4;
	}

	.post-meta {
		margin-top: 0.2rem;
		font-size: var(--texto-m);
		font-weight: 400;
		color: var(--text-muted);
	}

	section .posts-subtitle {
		margin-top: 0.75rem;
		color: var(--text-muted);
	}

	@media (min-width: 1024px) {
		.author-container {
			padding: 9rem 2.5rem 7rem;
		}

		section {
			grid-template-columns: minmax(0, 1fr) minmax(0, 46rem);
			gap: 4rem;
			padding-bottom: 5rem;
		}
	}
</style>
