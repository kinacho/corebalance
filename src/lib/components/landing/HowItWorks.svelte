<script lang="ts">
	import { LL } from '$lib/i18n/i18n-svelte';
	import { page } from '$app/state';
	import { absoluteUrl } from '$lib/i18n/routing';
	import type { Locales } from '$lib/i18n/i18n-types';

	/**
	 * Cómo se usa, contado una vez. Eran tres secciones (tres pasos, cuatro pasos y tres
	 * tarjetas) diciendo lo mismo con palabras distintas.
	 */
	const lang = $derived((page.data.locale ?? 'es') as Locales);

	const pasos = $derived([
		{ titulo: $LL.how_it_works.step1_title(), texto: $LL.how_it_works.step1_desc() },
		{ titulo: $LL.how_it_works.step2_title(), texto: $LL.how_it_works.step2_desc() },
		{ titulo: $LL.how_it_works.step3_title(), texto: $LL.how_it_works.step3_desc() }
	]);

	const esquema = $derived(
		JSON.stringify({
			'@context': 'https://schema.org',
			'@type': 'HowTo',
			name: $LL.how_it_works.title(),
			description: $LL.how_it_works.subtitle(),
			totalTime: 'PT5M',
			inLanguage: lang,
			step: pasos.map((paso, i) => ({
				'@type': 'HowToStep',
				position: i + 1,
				name: paso.titulo,
				text: paso.texto,
				url: `${absoluteUrl(page.url.pathname)}#how-it-works`
			}))
		})
	);
</script>

<svelte:head>
	{@html `<script type="application/ld+json">${esquema}</script>`}
</svelte:head>

<section id="how-it-works" class="pasos">
	<div class="cabeza">
		<h2>{$LL.how_it_works.title()}</h2>
		<p>{$LL.how_it_works.subtitle()}</p>
	</div>

	<ol>
		{#each pasos as paso, i (i)}
			<li>
				<span class="numero" aria-hidden="true">{i + 1}</span>
				<div>
					<h3>{paso.titulo}</h3>
					<p>{paso.texto}</p>
				</div>
			</li>
		{/each}
	</ol>

	<p class="nota">{$LL.how_it_works.nota()}</p>
</section>

<style>
	.pasos {
		max-width: 1320px;
		margin: 0 auto;
		padding: 5rem 1.5rem;
	}

	h2 {
		margin: 0 0 1rem;
	}

	p {
		margin: 0;
		line-height: 1.6;
		color: var(--text-secondary);
	}

	.cabeza p {
		max-width: 34rem;
		font-size: var(--texto-l);
	}

	ol {
		list-style: none;
		margin: 2.5rem 0 0;
		padding: 0;
	}

	li {
		display: grid;
		grid-template-columns: 3.5rem minmax(0, 1fr);
		padding: 1.5rem 0;
		border-top: 2px solid var(--text-primary);
	}

	.numero {
		font-family: var(--fuente-titular);
		font-stretch: 75%;
		font-size: var(--titulo-l);
		font-weight: 700;
		line-height: 0.9;
		color: var(--text-primary);
	}

	h3 {
		margin: 0 0 0.4rem;
		font-size: var(--texto-l);
		font-weight: 700;
		color: var(--text-primary);
	}

	.nota {
		padding-top: 1.5rem;
		border-top: 2px solid var(--text-primary);
	}

	@media (min-width: 1024px) {
		.pasos {
			display: grid;
			grid-template-columns: minmax(0, 1fr) minmax(0, 1.2fr);
			column-gap: 4rem;
			padding: 7rem 2.5rem;
		}

		ol {
			margin: 0;
		}

		.nota {
			grid-column: 2;
		}
	}
</style>
