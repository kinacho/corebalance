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

	<ul class="lista">
		{#each data.cursos as c}
			<li>
				<a href={`/cursos/${c.slug}`}>
					<span class="nivel">{c.nivel}</span>
					<h2>{c.titulo}</h2>
					<p>{c.gancho}</p>
					<span class="ir">Ver el curso →</span>
				</a>
			</li>
		{/each}
	</ul>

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
		max-width: 900px;
		margin: 0 auto;
		padding: 5.5rem 1.25rem 4rem;
	}
	/* La misma placa que la portada de la lección: es lo que hace que el índice, la
	   ficha y la lección se sientan del mismo sitio. Ver `--surface-quiet`. */
	header {
		margin: 0 0 3rem;
		padding: 2.5rem 1.75rem 2.25rem;
		border: 1px solid var(--border-subtle);
		border-radius: var(--radio-l);
		background: var(--surface-quiet);
	}
	.eyebrow {
		margin: 0 0 0.8rem;
		font-size: var(--text-micro);
		font-weight: 700;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		color: var(--accent-green-ink);
	}
	h1 {
		margin: 0 0 1rem;
		font-size: clamp(2rem, 5.5vw, 3rem);
		line-height: 1.1;
		color: var(--text-primary);
	}
	.intro {
		/* El margen inferior lo lleva ahora la placa. */
		margin: 0;
		max-width: 60ch;
		font-size: var(--texto-base);
		line-height: 1.65;
		color: var(--text-muted);
	}
	.lista {
		list-style: none;
		margin: 0 0 3rem;
		padding: 0;
		display: grid;
		gap: 1rem;
	}
	/* Nivel objeto; ver `Cifra` y `.vecina` de la lección. */
	.lista a {
		display: block;
		padding: 1.5rem;
		border: 1px solid var(--border-subtle);
		border-radius: var(--radio-l);
		background: var(--bg-card);
		box-shadow: var(--card-shadow);
		text-decoration: none;
		color: var(--text-primary);
		transition:
			border-color 0.18s ease,
			background 0.18s ease;
	}
	.lista a:hover {
		border-color: var(--border-strong);
		background: var(--bg-card-hover);
	}
	/* Sello y no una línea de texto más: es lo único que distingue una tarjeta de otra
	   antes de leer el título, y el color de identidad por curso no cabía (ver
	   `.claude/rules/cursos.md`, sección Color). */
	.nivel {
		display: inline-block;
		padding: 0.25rem 0.6rem;
		border: 1px solid var(--border-subtle);
		border-radius: var(--radio-full);
		background: var(--bg-card-hover);
		font-size: var(--text-micro);
		font-weight: 800;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		color: var(--text-secondary);
	}
	.lista h2 {
		margin: 0.5rem 0 0.6rem;
		font-size: var(--texto-xl);
		line-height: 1.25;
	}
	.lista p {
		margin: 0 0 1rem;
		color: var(--text-muted);
		line-height: 1.6;
	}
	.ir {
		font-size: var(--texto-m);
		font-weight: 700;
		color: var(--accent-blue-ink);
	}
	.gratis {
		padding: 1.25rem 1.4rem;
		border: 1px dashed var(--border-subtle);
		border-radius: var(--radio-m);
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
	}
	.gratis p {
		margin: 0;
	}
</style>
