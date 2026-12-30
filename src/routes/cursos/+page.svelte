<script lang="ts">
	import LandingNavBar from '$lib/components/landing/LandingNavBar.svelte';
	import LandingFooter from '$lib/components/landing/LandingFooter.svelte';
	import SeoHead from '$lib/components/seo/SeoHead.svelte';
	import { absoluteUrl } from '$lib/i18n/routing';
	import { pageOgImage } from '$lib/seo/og';
	import { PROMESA_GRATIS } from '$lib/cursos';

	let { data } = $props();

	const jsonLd = $derived({
		'@context': 'https://schema.org',
		'@type': 'ItemList',
		name: 'Cursos gratuitos de inversión indexada',
		itemListElement: data.cursos.map((c: { slug: string; titulo: string }, i: number) => ({
			'@type': 'ListItem',
			position: i + 1,
			name: c.titulo,
			url: absoluteUrl(`/cursos/${c.slug}`)
		}))
	});
</script>

<SeoHead
	title="Cursos gratis de inversión indexada | CoreBalance"
	description="Cursos gratuitos de inversión en fondos indexados y ETFs para el inversor español. Sin registro, sin correo y sin nada que venderte después."
	path="/cursos"
	lang="es"
	bilingual={false}
	image={pageOgImage('cursos', 'es')}
	{jsonLd}
/>

<LandingNavBar />

<main class="cursos">
	<header>
		<p class="eyebrow">Cursos · gratis</p>
		<h1>Aprende a invertir en indexados sin que nadie te venda nada</h1>
		<p class="intro">
			Cada lección termina con un ejercicio en la herramienta, no con un resumen. Al acabar tienes
			una cartera montada, no unos apuntes.
		</p>
	</header>

	<ol class="lista">
		{#each data.cursos as c, i (c.slug)}
			<li>
				<a href={`/cursos/${c.slug}`}>
					<span class="num" aria-hidden="true">{i + 1}</span>
					<div>
						<span class="nivel">{c.nivel}</span>
						<h2>{c.titulo}</h2>
						<p>{c.gancho}</p>
					</div>
				</a>
			</li>
		{/each}
	</ol>

	<aside class="gratis">
		<h2>{PROMESA_GRATIS.titulo}</h2>
		<ul>
			{#each PROMESA_GRATIS.puntos as punto}
				<li>{punto}</li>
			{/each}
		</ul>
		<p>{PROMESA_GRATIS.pie}</p>
	</aside>
</main>

<LandingFooter />

<style>
	.cursos {
		display: grid;
		gap: 3rem;
		max-width: 1320px;
		margin: 0 auto;
		padding: 7.5rem 1.5rem 5rem;
	}
	h1 {
		margin: 0 0 1rem;
		font-size: clamp(2rem, 5.5vw, 3rem);
		line-height: 1.1;
		color: var(--text-primary);
	}
	.eyebrow {
		margin: 0 0 0.8rem;
		font-size: var(--texto-m);
		color: var(--text-muted);
	}
	.intro {
		margin: 0;
		max-width: 60ch;
		font-size: var(--texto-l);
		line-height: 1.6;
		color: var(--text-secondary);
	}
	.lista {
		list-style: none;
		margin: 0;
		padding: 0;
	}
	.lista a {
		display: grid;
		grid-template-columns: 3.5rem minmax(0, 1fr);
		padding: 1.4rem 0;
		border-top: 2px solid var(--text-primary);
		color: var(--text-primary);
		text-decoration: none;
	}
	.num {
		font-size: var(--titulo-l);
		line-height: 1;
		font-variant-numeric: tabular-nums;
	}
	.nivel {
		font-size: var(--texto-m);
		color: var(--text-muted);
	}
	.lista h2 {
		margin: 0.2rem 0 0.5rem;
		font-size: var(--texto-xl);
		line-height: 1.25;
		text-decoration: underline transparent 1px;
		text-underline-offset: 0.2em;
	}
	.lista a:hover h2 {
		text-decoration-color: currentColor;
	}
	.lista p {
		margin: 0;
		color: var(--text-muted);
		line-height: 1.6;
	}
	.gratis {
		padding-top: 1rem;
		border-top: 1px solid var(--border-subtle);
		color: var(--text-muted);
		font-size: var(--texto-m);
	}
	.gratis h2 {
		margin: 0 0 0.6rem;
		font-size: var(--texto-m);
		color: var(--text-primary);
	}
	.gratis ul {
		margin: 0 0 0.7rem;
		padding-left: 1.1rem;
		line-height: 1.7;
		list-style: disc;
	}
	.gratis p {
		margin: 0;
	}

	@media (min-width: 1024px) {
		.cursos {
			grid-template-columns: minmax(0, 1fr) minmax(0, 1.2fr);
			grid-template-rows: auto 1fr;
			column-gap: 4rem;
			align-items: start;
			padding: 9rem 2.5rem 7rem;
		}
		.lista {
			grid-column: 2;
			grid-row: 1 / span 2;
		}
	}
</style>
