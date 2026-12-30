<script lang="ts">
	import LandingNavBar from '$lib/components/landing/LandingNavBar.svelte';
	import LandingFooter from '$lib/components/landing/LandingFooter.svelte';
	import SeoHead from '$lib/components/seo/SeoHead.svelte';
	import { absoluteUrl } from '$lib/i18n/routing';
	import { cursoOgImage } from '$lib/seo/og';
	import { PROMESA_GRATIS } from '$lib/cursos';

	let { data } = $props();
	const c = $derived(data.curso);
	const minutos = $derived(data.lecciones.reduce((n: number, l: { minutos: number }) => n + l.minutos, 0));

	const jsonLd = $derived({
		'@context': 'https://schema.org',
		'@type': 'Course',
		name: c.titulo,
		description: c.descripcion,
		url: absoluteUrl(`/cursos/${c.slug}`),
		inLanguage: 'es',
		isAccessibleForFree: true,
		provider: { '@type': 'Organization', name: 'CoreBalance', url: absoluteUrl('/') },
		hasCourseInstance: {
			'@type': 'CourseInstance',
			courseMode: 'online',
			courseWorkload: `PT${minutos}M`
		},
		offers: { '@type': 'Offer', price: 0, priceCurrency: 'EUR', category: 'Free' },
		syllabusSections: data.lecciones.map((l: { titulo: string; orden: number }) => ({
			'@type': 'Syllabus',
			name: l.titulo,
			position: l.orden
		}))
	});
</script>

<SeoHead
	title={`${c.titulo} · curso gratis`}
	description={c.descripcion}
	path={`/cursos/${c.slug}`}
	lang="es"
	bilingual={false}
	image={cursoOgImage(c.slug)}
	{jsonLd}
/>

<LandingNavBar />

<main class="curso">
	<div class="presenta">
		<nav class="miga" aria-label="Ruta"><a href="/cursos">Cursos</a></nav>

		<header>
			<p class="nivel">{c.nivel} · {data.lecciones.length} lecciones · {minutos} min · gratis</p>
			<h1>{c.titulo}</h1>
			<p class="gancho">{c.gancho}</p>
			<p class="para-quien">{c.paraQuien}</p>
		</header>

		<a class="pub-boton se-invierte" href={`/cursos/${c.slug}/${data.lecciones[0]?.slug}`}>
			Empezar por la lección 1
		</a>

		<section class="llevas">
			<h2>Al terminar te llevas</h2>
			<ul>
				{#each c.teLlevas as item}
					<li>{item}</li>
				{/each}
			</ul>
		</section>
	</div>

	<section class="temario">
		<h2>Las {data.lecciones.length} lecciones</h2>
		<ol>
			{#each data.lecciones as l (l.slug)}
				<li>
					<a href={`/cursos/${c.slug}/${l.slug}`}>
						<span class="n">{l.orden}</span>
						<span class="cuerpo">
							<span class="t">{l.titulo}</span>
							<span class="g">{l.gancho}</span>
							<span class="m">{l.minutos} min</span>
						</span>
					</a>
				</li>
			{/each}
		</ol>
	</section>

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
	.curso {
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
	/* El relleno vertical es el objetivo de toque: sin él el enlace mide 12 px de alto. */
	.miga a {
		display: inline-block;
		padding: 0.75rem 0;
		font-size: var(--texto-m);
		color: var(--text-muted);
		text-decoration: none;
	}
	.miga a:hover {
		color: var(--text-primary);
		text-decoration: underline;
		text-underline-offset: 0.25em;
	}
	.nivel {
		margin: 0.5rem 0 0.8rem;
		font-size: var(--texto-m);
		color: var(--text-muted);
	}
	.gancho {
		margin: 0 0 0.6rem;
		font-size: var(--texto-l);
		line-height: 1.55;
		color: var(--text-primary);
	}
	.para-quien {
		margin: 0 0 1.75rem;
		color: var(--text-muted);
	}
	section h2 {
		font-size: var(--texto-base);
		text-transform: uppercase;
		letter-spacing: 0.06em;
		color: var(--text-muted);
		margin: 0 0 1rem;
	}
	.llevas {
		margin-top: 3rem;
	}
	.llevas ul {
		margin: 0;
		padding-left: 1.15rem;
		line-height: 1.6;
		list-style: disc;
		color: var(--text-primary);
	}
	.llevas li + li {
		margin-top: 0.4rem;
	}
	.temario ol {
		list-style: none;
		margin: 0;
		padding: 0;
	}
	.temario a {
		display: grid;
		grid-template-columns: 3.5rem minmax(0, 1fr);
		padding: 1.4rem 0;
		border-top: 2px solid var(--text-primary);
		color: var(--text-primary);
		text-decoration: none;
	}
	.n {
		font-size: var(--titulo-l);
		line-height: 1;
		font-variant-numeric: tabular-nums;
	}
	.cuerpo {
		display: flex;
		flex-direction: column;
		gap: 0.25rem;
	}
	.t {
		font-size: var(--texto-l);
		font-weight: 700;
		line-height: 1.3;
		text-decoration: underline transparent 1px;
		text-underline-offset: 0.2em;
	}
	.temario a:hover .t {
		text-decoration-color: currentColor;
	}
	.g {
		color: var(--text-muted);
		line-height: 1.55;
	}
	.m {
		font-size: var(--texto-m);
		color: var(--text-muted);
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
		.curso {
			grid-template-columns: minmax(0, 1fr) minmax(0, 1.2fr);
			grid-template-rows: auto 1fr;
			column-gap: 4rem;
			align-items: start;
			padding: 9rem 2.5rem 7rem;
		}
		.temario {
			grid-column: 2;
			grid-row: 1 / span 2;
		}
	}
</style>
