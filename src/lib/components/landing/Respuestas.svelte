<script lang="ts">
	import { LL } from '$lib/i18n/i18n-svelte';
	import { page } from '$app/state';
	import medidas from '$lib/data/capturas-portada.json';
	import type { Locales } from '$lib/i18n/i18n-types';

	/**
	 * Lo que contesta la app, con capturas de la app.
	 *
	 * ⚠️ Son fotos de verdad: las hace `scripts/capturar-portada.mjs` sobre el build, con una
	 * cartera de ejemplo. La portada enseñaba una interfaz dibujada a mano que no existía. Si
	 * cambia el aspecto de uno de esos paneles, se vuelve a pasar el guion.
	 */
	const lang = $derived((page.data.locale ?? 'es') as Locales);

	const respuestas = $derived([
		{
			clave: 'que-hago' as const,
			titulo: $LL.features.que_hago_title(),
			texto: $LL.features.que_hago_desc(),
			alt: $LL.features.que_hago_alt()
		},
		{
			clave: 'donde' as const,
			titulo: $LL.features.donde_title(),
			texto: $LL.features.donde_desc(),
			alt: $LL.features.donde_alt()
		},
		{
			clave: 'rumbo' as const,
			titulo: $LL.features.rumbo_title(),
			texto: $LL.features.rumbo_desc(),
			alt: $LL.features.rumbo_alt()
		}
	]);

	const ademas = $derived([
		[$LL.features.item_broker_title(), $LL.features.item_broker_desc()],
		[$LL.features.item_ledger_title(), $LL.features.item_ledger_desc()],
		[$LL.features.item_crisis_title(), $LL.features.item_crisis_desc()],
		[$LL.features.item_projections_title(), $LL.features.item_projections_desc()],
		[$LL.features.item_cash_title(), $LL.features.item_cash_desc()],
		[$LL.features.item_currency_title(), $LL.features.item_currency_desc()]
	]);
</script>

<section id="features" class="respuestas">
	<h2>{$LL.features.title()}</h2>

	<ul class="colgadas">
		{#each respuestas as r (r.clave)}
			<li>
				<h3>{r.titulo}</h3>
				<p>{r.texto}</p>
				{#each ['claro', 'oscuro'] as const as tema (tema)}
					{@const m = medidas[`${r.clave}-${lang}-${tema}`]}
					<img
						class={tema}
						src="/portada/{r.clave}-{lang}-{tema}.webp"
						alt={r.alt}
						width={m.ancho}
						height={m.alto}
						loading="lazy"
						decoding="async"
					/>
				{/each}
			</li>
		{/each}
	</ul>

	<h3 class="ademas-titulo">{$LL.features.ademas()}</h3>
	<dl>
		{#each ademas as [termino, texto] (termino)}
			<div>
				<dt>{termino}</dt>
				<dd>{texto}</dd>
			</div>
		{/each}
	</dl>
</section>

<style>
	.respuestas {
		max-width: 1320px;
		margin: 0 auto;
		padding: 5rem 1.5rem;
	}

	h2 {
		max-width: 16ch;
		margin: 0 0 3rem;
	}

	ul {
		list-style: none;
		margin: 0;
		padding: 0;
	}

	.colgadas {
		display: grid;
		gap: 4rem;
	}

	h3 {
		margin: 0 0 0.6rem;
		font-family: var(--fuente-titular);
		font-stretch: 75%;
		font-size: var(--titulo-m);
		font-weight: 700;
		line-height: 1.1;
		letter-spacing: -0.01em;
		color: var(--text-primary);
	}

	li p {
		margin: 0 0 1.5rem;
		line-height: 1.55;
		color: var(--text-secondary);
	}

	img {
		display: block;
		width: 100%;
		max-width: 400px;
		height: auto;
		border: 1px solid var(--border-strong);
		border-radius: var(--radio-l);
	}

	/* Las dos están en la página y se descarga solo la que se ve. */
	img.claro,
	:global([data-theme='light']) img.oscuro {
		display: none;
	}

	:global([data-theme='light']) img.claro {
		display: block;
	}

	.ademas-titulo {
		margin: 5rem 0 0;
		padding-bottom: 1rem;
		border-bottom: 2px solid var(--text-primary);
	}

	dl {
		margin: 0;
	}

	dl div {
		padding: 1rem 0;
		border-bottom: 1px solid var(--border-subtle);
	}

	dt {
		margin-bottom: 0.2rem;
		font-weight: 700;
		color: var(--text-primary);
	}

	dd {
		margin: 0;
		line-height: 1.55;
		color: var(--text-secondary);
	}

	@media (min-width: 1024px) {
		.respuestas {
			padding: 7rem 2.5rem;
		}

		.colgadas {
			grid-template-columns: repeat(3, minmax(0, 1fr));
			gap: 3rem;
			align-items: start;
			border-top: 3px solid var(--text-primary);
		}

		/* Cuelgan de la misma barra, cada una de su hilo y a su altura. */
		.colgadas li {
			position: relative;
			padding-top: 3rem;
		}

		.colgadas li:nth-child(2) {
			padding-top: 8rem;
		}

		.colgadas li:nth-child(3) {
			padding-top: 5rem;
		}

		.colgadas li::before {
			content: '';
			position: absolute;
			top: 0;
			left: 1.5rem;
			width: 1.2px;
			height: var(--hilo, 2.2rem);
			background: var(--text-primary);
		}

		.colgadas li:nth-child(2)::before {
			--hilo: 7.2rem;
		}

		.colgadas li:nth-child(3)::before {
			--hilo: 4.2rem;
		}

		dl {
			display: grid;
			grid-template-columns: repeat(2, minmax(0, 1fr));
			column-gap: 3rem;
		}
	}
</style>
