<script lang="ts">
	import type { Snippet } from 'svelte';

	/**
	 * Lo que contesta una calculadora: la superficie invertida, una por página. La comparten las
	 * páginas de herramienta y las calculadoras que van dentro de una lección.
	 */
	let {
		etiqueta = '',
		valor = '',
		children
	}: {
		etiqueta?: string;
		/** Ya formateado. Sin él solo se enseña lo que venga dentro. */
		valor?: string;
		children?: Snippet;
	} = $props();
</script>

<div class="respuesta">
	{#if etiqueta}<p class="rotulo">{etiqueta}</p>{/if}
	{#if valor}<p class="grande">{valor}</p>{/if}
	{@render children?.()}
</div>

<style>
	.respuesta {
		padding: 1.5rem;
		border-radius: var(--radio-l);
		background: var(--papel);
		color: var(--tinta);
	}

	.respuesta :global(p) {
		max-width: 42rem;
		margin: 0;
		font-size: var(--texto-base);
		line-height: 1.55;
		color: var(--tinta-suave);
	}

	.respuesta :global(strong),
	.respuesta :global(.veredicto) {
		color: var(--tinta);
	}

	.respuesta :global(.veredicto) {
		margin-top: 1rem;
		padding-top: 1rem;
		border-top: 2px solid var(--tinta);
	}

	.respuesta .grande {
		margin: 0.4rem 0 0.75rem;
		font-family: var(--fuente-titular);
		font-stretch: 75%;
		font-size: clamp(2.5rem, 7vw, 4rem);
		font-weight: 700;
		font-variant-numeric: tabular-nums;
		line-height: 1;
		letter-spacing: -0.02em;
		color: var(--tinta);
	}
</style>
