<script lang="ts">
	import type { Snippet } from 'svelte';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import LandingNavBar from '$lib/components/landing/LandingNavBar.svelte';
	import LandingFooter from '$lib/components/landing/LandingFooter.svelte';
	import RelatedReading from '$lib/components/blog/RelatedReading.svelte';
	import CabeceraPagina from '$lib/components/publico/CabeceraPagina.svelte';
	import Cierre from '$lib/components/publico/Cierre.svelte';
	import SeoHead from '$lib/components/seo/SeoHead.svelte';
	import { pageOgImage, type OgPageKey } from '$lib/seo/og';
	import { link } from '$lib/i18n/link';
	import { absoluteUrl, localizePath } from '$lib/i18n/routing';
	import type { Locales } from '$lib/i18n/i18n-types';
	import type { ReadingItem } from '$lib/seo/related-reading';

	/**
	 * Todo lo que rodea a una calculadora pública, y el aspecto de sus piezas: `calculadora`,
	 * `panel`, `casilla`, `fila`, `resultado`… se usan como clases desde cada página.
	 */
	let {
		lang,
		og,
		metaTitle,
		metaDesc,
		miga,
		titulo,
		entradilla,
		secciones = [],
		esquemaPreguntas = false,
		cierre,
		lecturas,
		children
	}: {
		lang: Locales;
		/** Clave de la imagen social en `pageOgImage`. */
		og: OgPageKey;
		metaTitle: string;
		metaDesc: string;
		miga: string;
		titulo: string;
		entradilla: string;
		secciones?: {
			heading: string;
			paragraphs: string[];
			puntos?: { strong: string; text: string }[];
			nota?: string;
		}[];
		/** Declara `FAQPage` con las secciones cuyo título es una pregunta. */
		esquemaPreguntas?: boolean;
		cierre: { titulo: string; texto?: string; boton: string; nota?: string };
		lecturas: ReadingItem[];
		children: Snippet;
	} = $props();

	const es = $derived(lang === 'es');
	const inicio = $derived(es ? 'Inicio' : 'Home');
	const indice = $derived(es ? 'Herramientas' : 'Tools');

	const otras = $derived(
		[
			['/herramientas/calculadora-ter', es ? 'Calculadora de TER' : 'TER Calculator'],
			['/herramientas/checklist-rebalanceo', es ? 'Checklist de rebalanceo' : 'Rebalancing Checklist'],
			['/herramientas/simulador-crisis', es ? 'Simulador de crisis' : 'Crash Simulator'],
			[
				'/herramientas/calculadora-precio-medio',
				es ? 'Calculadora de precio medio' : 'Average Price Calculator'
			]
		].filter(([ruta]) => !page.url.pathname.includes(ruta))
	);

	const rastro = $derived({
		'@context': 'https://schema.org',
		'@type': 'BreadcrumbList',
		itemListElement: [
			{ nombre: inicio, ruta: localizePath('/', lang) },
			{ nombre: indice, ruta: localizePath('/herramientas', lang) },
			{ nombre: miga, ruta: page.url.pathname }
		].map(({ nombre, ruta }, i) => ({
			'@type': 'ListItem',
			position: i + 1,
			name: nombre,
			item: absoluteUrl(ruta)
		}))
	});

	const preguntas = $derived({
		'@context': 'https://schema.org',
		'@type': 'FAQPage',
		mainEntity: secciones
			.filter((s) => s.heading.endsWith('?'))
			.map((s) => ({
				'@type': 'Question',
				name: s.heading,
				acceptedAnswer: { '@type': 'Answer', text: s.paragraphs[0] }
			}))
	});
</script>

<SeoHead
	title={metaTitle}
	description={metaDesc}
	path={page.url.pathname}
	{lang}
	image={pageOgImage(og, lang)}
	jsonLd={esquemaPreguntas ? [rastro, preguntas] : rastro}
/>

<div class="herramienta">
	<LandingNavBar onStart={() => goto($link('/'))} />

	<main>
		<CabeceraPagina
			{titulo}
			{entradilla}
			migas={[
				{ texto: inicio, href: $link('/') },
				{ texto: indice, href: $link('/herramientas') },
				{ texto: miga }
			]}
		/>

		{@render children()}

		<div class="debajo" class:con-secciones={secciones.length}>
			{#if secciones.length}
				<div class="secciones">
					{#each secciones as s (s.heading)}
						<section>
							<h2>{s.heading}</h2>
							{#each s.paragraphs as parrafo (parrafo)}
								<p>{parrafo}</p>
							{/each}
							{#if s.puntos}
								<ul>
									{#each s.puntos as punto (punto.strong)}
										<li><strong>{punto.strong}</strong> {punto.text}</li>
									{/each}
								</ul>
							{/if}
							{#if s.nota}<p>{s.nota}</p>{/if}
						</section>
					{/each}
				</div>
			{/if}

			<aside>
				<h2>{es ? 'Otras herramientas' : 'Other tools'}</h2>
				<ul>
					{#each otras as [ruta, nombre] (ruta)}
						<li><a href={$link(ruta)}>{nombre}</a></li>
					{/each}
				</ul>
			</aside>
		</div>
	</main>

	<RelatedReading items={lecturas} {lang} />

	<Cierre {...cierre} href="/dashboard" />
	<LandingFooter />
</div>

<style>
	.herramienta {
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

	/* ---- La calculadora ---- */

	.herramienta :global(.calculadora) {
		display: grid;
		gap: 3rem;
	}

	.herramienta :global(.panel) {
		min-width: 0;
		padding-top: 1.25rem;
		border-top: 3px solid var(--text-primary);
	}

	.herramienta :global(:where(.panel, .resultado) h2),
	aside h2 {
		margin: 0;
		font-family: var(--fuente-titular);
		font-stretch: 75%;
		font-size: var(--titulo-s);
		font-weight: 700;
		line-height: 1.1;
		letter-spacing: -0.01em;
	}

	.herramienta :global(.panel > h2) {
		margin-bottom: 1.5rem;
	}

	.herramienta :global(.panel-cabeza) {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 0.75rem;
		margin-bottom: 1.25rem;
	}

	.herramienta :global(.anadir) {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		padding: 0.6rem 1.1rem;
		border: 1px solid var(--border-strong);
		border-radius: var(--radio-full);
		background: none;
		color: var(--text-primary);
		font-size: var(--texto-m);
		font-weight: 700;
		cursor: pointer;
	}

	.herramienta :global(.anadir:hover) {
		background: var(--bg-card-hover);
	}

	.herramienta :global(.casillas) {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(min(100%, 11rem), 1fr));
		gap: 1.25rem;
	}

	.herramienta :global(.casilla) {
		display: flex;
		flex-direction: column;
		justify-content: flex-end;
		gap: 0.4rem;
		min-width: 0;
	}

	.herramienta :global(.casilla label) {
		font-size: var(--texto-m);
		font-weight: 600;
		color: var(--text-secondary);
	}

	.herramienta :global(.casilla :is(input:not([type='range']), select)) {
		width: 100%;
		min-height: 2.9rem;
		padding: 0.6rem 0.85rem;
		border: 1px solid var(--border-strong);
		border-radius: var(--radio-m);
		background: var(--bg-card);
		color: var(--text-primary);
		font-size: var(--texto-base);
	}

	.herramienta :global(.fila) {
		display: grid;
		align-items: end;
		gap: 0.75rem;
		padding: 1.1rem 0;
		border-top: 1px solid var(--border-subtle);
	}

	.herramienta :global(.quitar) {
		display: grid;
		place-items: center;
		width: 2.9rem;
		height: 2.9rem;
		border: 1px solid var(--border-subtle);
		border-radius: var(--radio-m);
		background: none;
		color: var(--text-muted);
		cursor: pointer;
	}

	.herramienta :global(.quitar:hover) {
		border-color: var(--state-negative);
		color: var(--state-negative);
	}

	.herramienta :global(.aviso) {
		margin: 0.5rem 0 1rem;
		padding: 0.9rem 1.1rem;
		border: 1px solid var(--tint-warn-line);
		border-radius: var(--radio-m);
		background: var(--tint-warn);
		color: var(--accent-orange-ink);
		font-size: var(--texto-m);
		font-weight: 600;
	}

	.herramienta :global(.pista) {
		margin: 0.5rem 0 0;
		font-size: var(--texto-m);
		line-height: 1.5;
		color: var(--text-muted);
	}

	.herramienta :global(.desglose > div) {
		display: flex;
		align-items: baseline;
		justify-content: space-between;
		gap: 1.25rem;
		padding: 0.75rem 0;
		border-top: 1px solid var(--border-subtle);
		font-size: var(--texto-base);
		line-height: 1.4;
	}

	.herramienta :global(.desglose > div > :last-child) {
		font-weight: 700;
		font-variant-numeric: tabular-nums;
		text-align: right;
		white-space: nowrap;
	}

	/* La respuesta: una sola superficie invertida por página. */
	.herramienta :global(.resultado) {
		min-width: 0;
		padding: 1.75rem 1.5rem;
		border-radius: var(--radio-l);
		background: var(--papel);
		color: var(--tinta);
	}

	.herramienta :global(.resultado p) {
		margin: 0;
		line-height: 1.5;
	}

	.herramienta :global(.resultado .suave) {
		background: var(--papel);
		color: var(--tinta-suave);
	}

	.herramienta :global(.resultado .grande) {
		margin: 0.5rem 0 0.75rem;
		font-family: var(--fuente-titular);
		font-stretch: 75%;
		font-size: clamp(3.4rem, 7vw, 5.5rem);
		font-weight: 700;
		line-height: 0.95;
		letter-spacing: -0.02em;
		font-variant-numeric: tabular-nums;
		overflow-wrap: anywhere;
	}

	.herramienta :global(.resultado .parte) {
		margin-top: 1.75rem;
		padding-top: 1.25rem;
		border-top: 2px solid var(--tinta);
	}

	.herramienta :global(.resultado .desglose) {
		margin-top: 1rem;
	}

	.herramienta :global(.resultado .desglose > div) {
		border-color: var(--tinta-suave);
	}

	/* ---- Lo que va debajo ---- */

	.debajo {
		display: grid;
		gap: 3.5rem;
		margin-top: 5rem;
	}

	.secciones section {
		padding: 1.4rem 0 1.75rem;
		border-top: 2px solid var(--text-primary);
	}

	.secciones h2 {
		margin: 0 0 0.6rem;
		font-size: var(--texto-l);
		font-weight: 700;
		line-height: 1.35;
	}

	.secciones :is(p, li) {
		max-width: 42rem;
		line-height: 1.65;
		color: var(--text-secondary);
	}

	.secciones p {
		margin: 0 0 0.9rem;
	}

	.secciones p:last-child {
		margin-bottom: 0;
	}

	.secciones ul {
		display: grid;
		gap: 0.6rem;
		margin: 0 0 0.9rem;
		padding-left: 1.1rem;
		list-style: disc;
	}

	strong {
		color: var(--text-primary);
	}

	aside h2 {
		padding: 1.4rem 0 1rem;
		border-top: 2px solid var(--text-primary);
	}

	aside ul {
		margin: 0;
		padding: 0;
		list-style: none;
		border-bottom: 1px solid var(--border-subtle);
	}

	aside a {
		display: block;
		padding: 0.9rem 0;
		border-top: 1px solid var(--border-subtle);
		color: var(--text-primary);
		font-weight: 700;
		text-decoration: none;
	}

	aside a:hover {
		text-decoration: underline;
		text-underline-offset: 0.25em;
	}

	@media (min-width: 1024px) {
		main {
			padding: 9rem 2.5rem 7rem;
		}

		/* La segunda fila se queda con lo que sobre: si no, una respuesta alta separa los paneles. */
		.herramienta :global(.calculadora) {
			grid-template-columns: minmax(0, 1.3fr) minmax(0, 1fr);
			grid-template-rows: auto 1fr;
			column-gap: 4rem;
			align-items: start;
		}

		.herramienta :global(.calculadora > .panel) {
			grid-column: 1;
		}

		.herramienta :global(.calculadora > .resultado) {
			grid-column: 2;
			grid-row: 1 / span 2;
		}

		.herramienta :global(.resultado) {
			padding: 2.25rem;
		}

		.debajo {
			margin-top: 7rem;
		}

		.con-secciones {
			grid-template-columns: minmax(0, 1fr) minmax(0, 46rem);
			gap: 4rem;
			align-items: start;
		}

		.con-secciones .secciones {
			grid-area: 1 / 2;
		}

		.con-secciones aside {
			position: sticky;
			top: 7rem;
			grid-area: 1 / 1;
		}
	}
</style>
