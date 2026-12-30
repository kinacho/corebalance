<script lang="ts">
	import type { Snippet } from 'svelte';
	import Movil from '$lib/components/Movil.svelte';

	/**
	 * El final de una página pública, el mismo bloque con el que acaba la portada. Va de lado a
	 * lado, así que se pone fuera de la columna de contenido y justo antes del pie.
	 */
	let {
		titulo,
		texto = '',
		boton,
		href,
		nota = '',
		children
	}: {
		titulo: string;
		texto?: string;
		boton?: string;
		href?: string;
		/** Letra pequeña debajo de los botones. */
		nota?: string;
		/** Botones propios, con las clases `principal` y `ejemplo`, si no basta con un enlace. */
		children?: Snippet;
	} = $props();

	/** El móvil de la portada, ya en equilibrio. */
	const piezas = [
		{ clave: 'a', nombre: '', cifra: '', peso: 70, objetivo: 70, color: 'var(--bloque-tinta)' },
		{ clave: 'b', nombre: '', cifra: '', peso: 20, objetivo: 20, color: 'var(--bloque-negro)' },
		{ clave: 'c', nombre: '', cifra: '', peso: 10, objetivo: 10, color: 'var(--bloque-tinta)' }
	];
</script>

<section class="cierre">
	<div class="dentro">
		<div>
			<h2>{titulo}</h2>
			{#if texto}<p class="texto">{texto}</p>{/if}
			<div class="botones">
				{#if children}
					{@render children()}
				{:else if boton && href}
					<a class="principal se-invierte" {href}>{boton}</a>
				{/if}
			</div>
			{#if nota}<p class="nota">{nota}</p>{/if}
		</div>
		<div class="colgado"><Movil {piezas} conNombres={false} /></div>
	</div>
</section>

<style>
	.cierre {
		overflow: hidden;
		background: var(--bloque-rojo);
		color: var(--bloque-tinta);
	}

	.dentro {
		display: grid;
		gap: 3rem;
		max-width: 1320px;
		margin: 0 auto;
		padding: 5rem 1.5rem 3rem;
	}

	/* Con la clase delante: la portada tiñe todos sus `h2` y aquí manda la tinta del bloque. */
	.cierre h2 {
		margin: 0;
		font-family: var(--fuente-titular);
		font-stretch: 75%;
		font-size: clamp(2.2rem, 4.6vw, 3.9rem);
		font-weight: 700;
		line-height: 0.98;
		letter-spacing: -0.02em;
		text-wrap: balance;
		color: var(--bloque-tinta);
	}

	.texto {
		max-width: 36rem;
		margin: 1.25rem 0 0;
		font-size: var(--texto-l);
		line-height: 1.55;
		color: var(--bloque-tinta);
	}

	.botones {
		display: flex;
		flex-wrap: wrap;
		gap: 0.75rem;
		margin-top: 2rem;
	}

	.botones :global(:is(a, button)) {
		padding: 1rem 1.75rem;
		border: 2px solid var(--bloque-tinta);
		border-radius: var(--radio-full);
		font-size: var(--texto-base);
		font-weight: 700;
		text-decoration: none;
		cursor: pointer;
	}

	.botones :global(.principal) {
		background: var(--bloque-tinta);
		color: var(--bloque-negro);
	}

	.botones :global(.principal:hover) {
		border-color: var(--bloque-negro);
		background: var(--bloque-negro);
		color: var(--bloque-tinta);
	}

	.botones :global(.ejemplo) {
		background: none;
		color: var(--bloque-tinta);
	}

	.botones :global(.ejemplo:hover) {
		border-color: var(--bloque-negro);
		background: var(--bloque-negro);
	}

	.nota {
		margin: 1rem 0 0;
		font-size: var(--texto-m);
		color: var(--bloque-tinta);
	}

	.colgado {
		--movil-tinta: var(--bloque-tinta);
		max-width: 420px;
	}

	/* En un teléfono el hilo cruzaría los botones. */
	@media (max-width: 1023px) {
		.colgado {
			border-top: 2px solid var(--bloque-tinta);
			overflow-y: clip;
		}
	}

	@media (min-width: 1024px) {
		.dentro {
			grid-template-columns: minmax(0, 1.3fr) minmax(0, 1fr);
			align-items: center;
			padding: 4rem 2.5rem 2rem;
		}
	}
</style>
