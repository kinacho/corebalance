<script lang="ts">
	import type { ReadingItem } from '$lib/seo/related-reading';
	import type { Locales } from '$lib/i18n/i18n-types';

	/**
	 * Bloque de lectura relacionada: al final de las comparativas, las herramientas y los
	 * artículos, que le ponen su propio título.
	 *
	 * Enlaza hacia los artículos, que es la dirección que faltaba: estas páginas son
	 * las que concentran autoridad y no repartían nada hacia el blog.
	 */
	let {
		items = [],
		lang = 'es',
		titulo,
		subtitulo
	}: { items?: ReadingItem[]; lang?: Locales; titulo?: string; subtitulo?: string } = $props();

	const isEs = $derived(lang === 'es');
	const t = $derived(
		isEs
			? { title: 'Para profundizar', subtitle: 'Guías del blog sobre lo que acabas de leer' }
			: { title: 'Go deeper', subtitle: 'Blog guides on what you have just read' }
	);

	const readTime = (min?: number) =>
		isEs ? `${min ?? 3} min de lectura` : `${min ?? 3} min read`;
</script>

{#if items.length > 0}
	<section class="related-reading" aria-labelledby="related-reading-heading">
		<div>
			<h2 id="related-reading-heading" class="pub-seccion">{titulo ?? t.title}</h2>
			<p class="subtitle">{subtitulo ?? t.subtitle}</p>
		</div>
		<ul class="related-grid">
			{#each items as item (item.slug)}
				<li>
					<a href={`/blog/${item.slug}`}>
						<h3>{item.title}</h3>
						<span class="item-desc">{item.description}</span>
						<span class="item-meta">{readTime(item.readingMinutes)}</span>
					</a>
				</li>
			{/each}
		</ul>
	</section>
{/if}

<style>
	.related-reading {
		display: grid;
		gap: 2rem;
		width: 100%;
		max-width: 1320px;
		margin: 0 auto;
		padding: 0 1.5rem 5rem;
	}

	.subtitle {
		margin: 0.75rem 0 0;
		color: var(--text-muted);
	}

	ul {
		list-style: none;
		margin: 0;
		padding: 0;
	}

	a {
		display: block;
		padding: 1.25rem 0 1.5rem;
		border-top: 2px solid var(--text-primary);
		text-decoration: none;
	}

	h3 {
		margin: 0 0 0.4rem;
		font-family: var(--fuente-titular);
		font-stretch: 75%;
		font-size: var(--titulo-s);
		font-weight: 700;
		line-height: 1.1;
		letter-spacing: -0.01em;
		color: var(--text-primary);
		text-decoration: underline transparent;
		text-underline-offset: 0.2em;
	}

	a:hover h3 {
		text-decoration-color: currentColor;
	}

	.item-desc {
		display: block;
		max-width: 42rem;
		line-height: 1.55;
		color: var(--text-secondary);
	}

	.item-meta {
		display: block;
		margin-top: 0.5rem;
		font-size: var(--texto-m);
		color: var(--text-muted);
	}

	@media (min-width: 1024px) {
		.related-reading {
			grid-template-columns: minmax(0, 1fr) minmax(0, 46rem);
			gap: 4rem;
			padding: 0 2.5rem 7rem;
		}
	}
</style>
