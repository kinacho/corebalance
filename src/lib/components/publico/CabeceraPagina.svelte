<script lang="ts">
	import type { Snippet } from 'svelte';

	/**
	 * La cabecera de todas las páginas interiores: dónde estás, el titular y una frase.
	 * Los cursos no la usan; sus titulares van a su manera.
	 */
	let {
		titulo,
		entradilla = '',
		migas = [],
		children
	}: {
		titulo: string;
		entradilla?: string;
		/** La última es la página en la que estás y va sin `href`. */
		migas?: { texto: string; href?: string }[];
		/** Lo que vaya debajo de la entradilla: fecha, autor, botones. */
		children?: Snippet;
	} = $props();
</script>

<svelte:head>
	<!-- La letra del titular es lo primero que se ve: sin esto llega tarde y todo salta. -->
	<link
		rel="preload"
		href="/fonts/instrument-sans-latin-wdth-normal.woff2"
		as="font"
		type="font/woff2"
		crossorigin="anonymous"
	/>
</svelte:head>

<header class="cabecera-pagina">
	{#if migas.length}
		<nav class="migas" aria-label="Breadcrumb">
			{#each migas as { texto, href }, i (i)}
				{#if href}
					<a {href}>{texto}</a>
					<span class="barra" aria-hidden="true">/</span>
				{:else}
					<span class="aqui" aria-current="page">{texto}</span>
				{/if}
			{/each}
		</nav>
	{/if}
	<h1 class="pub-titular">{titulo}</h1>
	{#if entradilla}
		<p class="pub-entradilla">{entradilla}</p>
	{/if}
	{@render children?.()}
</header>

<style>
	.cabecera-pagina {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 1.25rem;
		margin-bottom: 3rem;
	}

	h1 {
		max-width: 20ch;
	}

	.migas {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
		max-width: 100%;
		font-size: var(--texto-m);
		color: var(--text-muted);
	}

	a {
		padding: 0.2rem 0;
		color: var(--text-muted);
		text-decoration: none;
	}

	a:hover {
		color: var(--text-primary);
		text-decoration: underline;
		text-underline-offset: 0.25em;
	}

	.barra {
		padding: 0.2rem 0;
	}

	.aqui {
		padding: 0.2rem 0;
		color: var(--text-primary);
	}

	/* La última miga repite el titular de debajo, y en un teléfono ocupaba tres renglones. */
	@media (max-width: 640px) {
		.barra:has(+ .aqui),
		.aqui {
			display: none;
		}
	}

	@media (min-width: 1024px) {
		.cabecera-pagina {
			margin-bottom: 4rem;
		}
	}
</style>
