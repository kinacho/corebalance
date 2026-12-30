<script lang="ts">
	import { getCursos, getLecciones, PROMESA_GRATIS } from '$lib/cursos';

	/**
	 * Los cursos, ofrecidos desde la landing.
	 *
	 * ⚠️ La lista sale de `getCursos()` y no de un array copiado aquí. Un bloque de
	 * marketing con los títulos escritos a mano es un bloque que se queda viejo el día que
	 * se renombre un curso, y nadie lo nota porque sigue enlazando bien.
	 *
	 * Solo se pinta en español: los cursos existen solo en ese idioma a propósito, y
	 * ofrecer desde `/en` algo que lleva a páginas en español es peor que no ofrecerlo.
	 * Quien decide es el componente padre, que es el que conoce el idioma de la página.
	 */
	const cursos = getCursos();
	// Contado, no escrito: el día que se añada un curso este número tiene que moverse solo.
	const lecciones = cursos.reduce((n, c) => n + getLecciones(c.slug).length, 0);
	const porCurso = (slug: string) => getLecciones(slug).length;
</script>

<section id="cursos" class="cursos-section" aria-labelledby="cursos-heading">
	<div class="wrap">
		<div class="cabeza">
			<h2 id="cursos-heading">Aprende a invertir en indexados sin que nadie te venda nada</h2>
			<p class="intro">
				{cursos.length} cursos, {lecciones} lecciones y un ejercicio en la herramienta al final de cada
				una. Al acabar tienes una cartera montada, no unos apuntes.
			</p>
			<p class="gratis">
				<strong>{PROMESA_GRATIS.titulo}:</strong>
				{PROMESA_GRATIS.puntos.join(' ')}
			</p>
			<a class="todos" href="/cursos">Ver todos los cursos →</a>
		</div>

		<ol>
			{#each cursos as c, i (c.slug)}
				<li>
					<a href={`/cursos/${c.slug}`}>
						<span class="num">{i + 1}</span>
						<span class="texto">
							<span class="nivel">{c.nivel} · {porCurso(c.slug)} lecciones</span>
							<h3>{c.titulo}</h3>
							<span class="gancho">{c.gancho}</span>
						</span>
					</a>
				</li>
			{/each}
		</ol>
	</div>
</section>

<style>
	/*
	 * Un bloque de color de lado a lado, con su propia tinta en los dos temas. Es lo único de la
	 * portada que no habla de la app, y así se ve sin leerlo.
	 */
	.cursos-section {
		background: var(--bloque-azul);
		color: var(--bloque-tinta);
		/* La barra es fija: sin esto, al saltar a `#cursos` el título queda debajo de ella. */
		scroll-margin-top: 4.5rem;
	}

	.wrap {
		display: grid;
		gap: 2.5rem;
		max-width: 1320px;
		margin: 0 auto;
		padding: 5rem 1.5rem;
	}

	.cursos-section h2 {
		margin: 0 0 1.25rem;
		color: var(--bloque-tinta);
	}

	.intro {
		margin: 0 0 1.25rem;
		font-size: var(--texto-l);
		line-height: 1.6;
	}

	.gratis {
		margin: 0 0 1.5rem;
		font-size: var(--texto-m);
		line-height: 1.6;
	}

	.todos {
		display: inline-block;
		padding: 0.6rem 0;
		color: var(--bloque-tinta);
		font-weight: 700;
		text-underline-offset: 0.25em;
	}

	ol {
		list-style: none;
		margin: 0;
		padding: 0;
	}

	li a {
		display: grid;
		grid-template-columns: 3.5rem minmax(0, 1fr);
		padding: 1.4rem 0;
		border-top: 2px solid var(--bloque-tinta);
		color: var(--bloque-tinta);
		text-decoration: none;
	}

	.num {
		font-family: var(--fuente-titular);
		font-stretch: 75%;
		font-size: var(--titulo-l);
		font-weight: 700;
		line-height: 0.9;
	}

	.texto {
		display: block;
	}

	.nivel {
		font-size: var(--texto-m);
	}

	h3 {
		margin: 0.15rem 0 0.35rem;
		font-family: var(--fuente-titular);
		font-stretch: 75%;
		font-size: var(--titulo-s);
		font-weight: 700;
		line-height: 1.1;
		text-decoration: underline transparent;
		text-underline-offset: 0.2em;
	}

	li a:hover h3 {
		text-decoration-color: currentColor;
	}

	.gancho {
		line-height: 1.55;
	}

	@media (min-width: 1024px) {
		.wrap {
			grid-template-columns: minmax(0, 1fr) minmax(0, 1.2fr);
			gap: 4rem;
			align-items: start;
			padding: 7rem 2.5rem;
		}

		.cabeza {
			position: sticky;
			top: 7rem;
		}
	}
</style>
