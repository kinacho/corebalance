<script lang="ts">
	import type { Snippet } from 'svelte';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import LandingNavBar from '$lib/components/landing/LandingNavBar.svelte';
	import LandingFooter from '$lib/components/landing/LandingFooter.svelte';
	import RelatedReading from '$lib/components/blog/RelatedReading.svelte';
	import CabeceraPagina from '$lib/components/publico/CabeceraPagina.svelte';
	import Cierre from '$lib/components/publico/Cierre.svelte';
	import { link } from '$lib/i18n/link';
	import type { Locales } from '$lib/i18n/i18n-types';
	import type { ReadingItem } from '$lib/seo/related-reading';

	/** Una comparativa entera. Cada página pone los textos; aquí está cómo se pintan. */
	let {
		titulo,
		entradilla,
		miga,
		intros,
		tabla,
		caso,
		elecciones,
		preguntas,
		cierre,
		lectura = [],
		children
	}: {
		titulo: string;
		entradilla: string;
		miga: string;
		intros: { nombre: string; lema: string; texto: string }[];
		/** Cada fila: característica, CoreBalance, la otra. */
		tabla: { titulo: string; rival: string; filas: string[][] };
		/** `resultado` es lo que se saca de los pasos, y por eso no lleva número. */
		caso: {
			titulo: string;
			texto: string;
			lados?: { nombre: string; pasos: string[]; resultado: string }[];
		};
		elecciones: { titulo: string; razones: string[][] }[];
		preguntas: string[][];
		cierre: { titulo: string; texto: string; boton: string };
		lectura?: ReadingItem[];
		/** El caso, si no se cuenta en dos listas de pasos. */
		children?: Snippet;
	} = $props();

	const lang = $derived((page.data.locale ?? 'es') as Locales);
	const isEs = $derived(lang === 'es');

	const otras = $derived(
		[
			['portfolio-performance', 'CoreBalance vs Portfolio Performance'],
			[
				'excel',
				isEs ? 'CoreBalance vs Excel y Google Sheets' : 'CoreBalance vs Excel & Google Sheets'
			],
			['indexa-capital', 'CoreBalance vs Indexa Capital'],
			['justetf', 'CoreBalance vs JustETF'],
			['ghostfolio', 'CoreBalance vs Ghostfolio']
		]
			.map(([clave, nombre]) => ({ ruta: `/comparativas/corebalance-vs-${clave}`, nombre }))
			.filter(({ ruta }) => !page.url.pathname.endsWith(ruta))
	);
</script>

<div class="comparativa">
	<LandingNavBar onStart={() => goto($link('/'))} />

	<main>
		<CabeceraPagina
			{titulo}
			{entradilla}
			migas={[
				{ texto: isEs ? 'Inicio' : 'Home', href: $link('/') },
				{ texto: isEs ? 'Comparativas' : 'Comparisons', href: $link('/comparativas') },
				{ texto: miga }
			]}
		/>

		<div class="dos">
			{#each intros as { nombre, lema, texto } (nombre)}
				<section class="lado">
					<h2 class="nombre">{nombre}</h2>
					<p class="lema">{lema}</p>
					<p>{texto}</p>
				</section>
			{/each}
		</div>

		<section>
			<h2 class="pub-seccion">{tabla.titulo}</h2>
			<div class="tabla">
				<table>
					<thead>
						<tr>
							<th>{isEs ? 'Característica' : 'Feature'}</th>
							<th class="nuestra">CoreBalance</th>
							<th>{tabla.rival}</th>
						</tr>
					</thead>
					<tbody>
						{#each tabla.filas as [que, nuestra, suya] (que)}
							<tr>
								<td class="que">{que}</td>
								<td class="nuestra">{nuestra}</td>
								<td>{suya}</td>
							</tr>
						{/each}
					</tbody>
				</table>
			</div>
		</section>

		<section>
			<h2 class="pub-seccion">{caso.titulo}</h2>
			<p class="pub-entradilla">{caso.texto}</p>
			{#if caso.lados}
				<div class="dos">
					{#each caso.lados as { nombre, pasos, resultado } (nombre)}
						<div class="lado">
							<h3 class="nombre">{nombre}</h3>
							<ol>
								{#each pasos as paso, i (paso)}
									<li><span class="numero" aria-hidden="true">{i + 1}</span>{paso}</li>
								{/each}
							</ol>
							<p class="resultado">{resultado}</p>
						</div>
					{/each}
				</div>
			{/if}
			{@render children?.()}
		</section>

		<section>
			<h2 class="pub-seccion">{isEs ? 'Pros y Contras: ¿Cuál te conviene más?' : 'Pros & Cons: Which suits you best?'}</h2>
			<div class="dos">
				{#each elecciones as { titulo, razones } (titulo)}
					<div class="lado">
						<h3 class="nombre">{titulo}</h3>
						<ul>
							{#each razones as [razon, porque] (razon)}
								<li><strong>{razon}</strong> {porque}</li>
							{/each}
						</ul>
					</div>
				{/each}
			</div>
		</section>

		<section class="apaisada">
			<h2 class="pub-seccion">{isEs ? 'Preguntas Frecuentes' : 'Frequently Asked Questions'}</h2>
			<div>
				{#each preguntas as [pregunta, respuesta] (pregunta)}
					<div class="pregunta">
						<h3>{pregunta}</h3>
						<p>{respuesta}</p>
					</div>
				{/each}
			</div>
		</section>

		<section class="apaisada" aria-labelledby="other-comparisons-title">
			<h2 class="pub-seccion" id="other-comparisons-title">{isEs ? 'Otras comparativas' : 'Other comparisons'}</h2>
			<ul class="otras">
				{#each otras as { ruta, nombre } (ruta)}
					<li><a href={$link(ruta)}>{nombre}</a></li>
				{/each}
			</ul>
		</section>
	</main>

	<RelatedReading items={lectura} {lang} />

	<Cierre titulo={cierre.titulo} texto={cierre.texto} boton={cierre.boton} href={$link('/')} />

	<LandingFooter />
</div>

<style>
	.comparativa {
		min-height: 100vh;
		background: var(--bg-primary);
		color: var(--text-primary);
	}

	main {
		max-width: 1320px;
		margin: 0 auto;
		padding: 7.5rem 1.5rem 5rem;
	}

	main > section {
		margin-top: 5rem;
	}

	p,
	li {
		line-height: 1.6;
		color: var(--text-secondary);
	}

	p {
		max-width: 42rem;
		margin: 0;
	}

	ul,
	ol {
		list-style: none;
		margin: 0;
		padding: 0;
	}

	section > .pub-seccion {
		max-width: 22ch;
		margin-bottom: 1.5rem;
	}

	.dos {
		display: grid;
		gap: 3rem;
	}

	section > .dos {
		margin-top: 2.5rem;
	}

	.lado {
		padding-top: 1.25rem;
		border-top: 3px solid var(--text-primary);
	}

	.nombre {
		margin: 0 0 1rem;
		font-family: var(--fuente-titular);
		font-stretch: 75%;
		font-size: var(--titulo-s);
		font-weight: 700;
		line-height: 1.1;
		letter-spacing: -0.02em;
		color: var(--text-primary);
	}

	.lema {
		margin-bottom: 0.75rem;
		font-size: var(--texto-l);
		font-weight: 700;
		line-height: 1.4;
		color: var(--text-primary);
	}

	.lado li {
		padding: 1rem 0;
		border-top: 1px solid var(--border-subtle);
	}

	.lado strong {
		color: var(--text-primary);
	}

	ol li {
		display: grid;
		grid-template-columns: 2.5rem minmax(0, 1fr);
	}

	.numero {
		font-family: var(--fuente-titular);
		font-stretch: 75%;
		font-size: var(--titulo-s);
		font-weight: 700;
		line-height: 1;
		color: var(--text-primary);
	}

	.resultado {
		max-width: none;
		padding: 1rem 0;
		border-top: 2px solid var(--text-primary);
		font-weight: 700;
		color: var(--text-primary);
	}

	/* Global: una página puede traer otra tabla en `children`. */
	.comparativa :global {
		.tabla {
			overflow-x: auto;
			margin-top: 2.5rem;
			border-top: 3px solid var(--text-primary);
		}

		table {
			width: 100%;
			border-collapse: collapse;
		}

		th,
		td {
			padding: 1.1rem 1.25rem;
			border-bottom: 1px solid var(--border-subtle);
			text-align: left;
			vertical-align: top;
			line-height: 1.5;
			color: var(--text-secondary);
		}

		:is(th, td):first-child {
			padding-left: 0;
		}

		th {
			font-size: var(--texto-m);
			font-weight: 700;
			color: var(--text-primary);
		}

		.que {
			position: sticky;
			left: 0;
			z-index: 1;
			width: 24%;
			background: var(--bg-primary);
			font-weight: 700;
			color: var(--text-primary);
		}

		.nuestra {
			width: 38%;
			background: var(--papel);
			font-weight: 700;
			color: var(--tinta);
		}
	}

	/* Las dos herramientas a la vez también en un teléfono: si hay que desplazar, no se compara. */
	@media (max-width: 640px) {
		.comparativa :global(:is(th, td)) {
			padding: 0.9rem 0.5rem;
			font-size: var(--texto-m);
		}

		.comparativa :global(td) {
			hyphens: auto;
			overflow-wrap: anywhere;
		}

		.comparativa :global(th) {
			font-size: var(--texto-s);
		}

		.comparativa :global(.que) {
			width: 30%;
		}

		.comparativa :global(.nuestra) {
			width: 35%;
		}
	}

	.pregunta {
		padding: 1.5rem 0;
		border-top: 2px solid var(--text-primary);
	}

	.pregunta h3 {
		margin: 0 0 0.6rem;
		font-size: var(--texto-l);
		font-weight: 700;
		line-height: 1.35;
		color: var(--text-primary);
	}

	.otras li {
		border-top: 2px solid var(--text-primary);
	}

	.otras a {
		display: block;
		padding: 1.1rem 0;
		font-size: var(--texto-l);
		font-weight: 700;
		color: var(--text-primary);
		text-decoration: underline transparent;
		text-underline-offset: 0.25em;
	}

	.otras a:hover {
		text-decoration-color: currentColor;
	}

	@media (min-width: 1024px) {
		main {
			padding: 9rem 2.5rem 7rem;
		}

		main > section {
			margin-top: 7rem;
		}

		.dos {
			grid-template-columns: 1fr 1fr;
			gap: 4rem;
		}

		.apaisada {
			display: grid;
			grid-template-columns: minmax(0, 1fr) minmax(0, 46rem);
			gap: 4rem;
			align-items: start;
		}
	}
</style>
