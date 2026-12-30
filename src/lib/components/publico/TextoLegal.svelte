<script lang="ts">
	import type { Snippet } from 'svelte';
	import { page } from '$app/state';
	import { link } from '$lib/i18n/link';
	import LandingNavBar from '$lib/components/landing/LandingNavBar.svelte';
	import LandingFooter from '$lib/components/landing/LandingFooter.svelte';
	import CabeceraPagina from './CabeceraPagina.svelte';

	/** Cookies, privacidad y términos: el rótulo de cada apartado a un lado y su texto al otro. */
	let { titulo, fecha, children }: { titulo: string; fecha: string; children: Snippet } = $props();

	const inicio = $derived(((page.data.locale as string) ?? 'es') === 'es' ? 'Inicio' : 'Home');
</script>

<div class="legal-page">
	<LandingNavBar onStart={() => (window.location.href = '/')} />

	<main>
		<CabeceraPagina {titulo} migas={[{ texto: inicio, href: $link('/') }, { texto: titulo }]}>
			<p class="fecha">{fecha}</p>
		</CabeceraPagina>
		<div class="texto">{@render children()}</div>
	</main>

	<LandingFooter />
</div>

<style>
	.legal-page {
		min-height: 100vh;
		background: var(--bg-primary);
		color: var(--text-primary);
	}

	main {
		max-width: 1320px;
		margin: 0 auto;
		padding: 7.5rem 1.5rem 5rem;
	}

	.fecha {
		margin: 0;
		font-size: var(--texto-m);
		color: var(--text-muted);
	}

	.texto {
		line-height: 1.65;
		color: var(--text-secondary);
	}

	.texto > :global(section) {
		padding: 1.25rem 0 2.5rem;
		border-top: 2px solid var(--text-primary);
	}

	.texto :global(h2) {
		margin: 0 0 1rem;
		font-family: var(--fuente-titular);
		font-stretch: 75%;
		font-size: var(--titulo-s);
		font-weight: 700;
		line-height: 1.1;
		letter-spacing: -0.02em;
		text-wrap: balance;
		color: var(--text-primary);
	}

	.texto :global(h3) {
		margin: 1.5rem 0 0.75rem;
		font-size: var(--texto-l);
		font-weight: 700;
		color: var(--text-primary);
	}

	.texto :global(p) {
		margin: 0 0 1rem;
	}

	.texto :global(:is(p, ul):last-child) {
		margin-bottom: 0;
	}

	.texto :global(ul) {
		margin: 0 0 1rem;
		padding-left: 1.25rem;
		list-style: disc;
	}

	.texto :global(li) {
		margin-bottom: 0.5rem;
		padding-left: 0.25rem;
	}

	.texto :global(li::marker) {
		color: var(--text-muted);
	}

	.texto :global(strong) {
		color: var(--text-primary);
	}

	.texto :global(a),
	.texto :global(.contact-link) {
		min-height: 0;
		padding: 0;
		border: none;
		background: none;
		font: inherit;
		color: var(--accent-blue-ink);
		text-decoration: underline;
		text-underline-offset: 0.2em;
		cursor: pointer;
	}

	.texto :global(.contact-link) {
		font-weight: 700;
	}

	.texto :global(:is(a, .contact-link):hover) {
		text-decoration-thickness: 2px;
	}

	@media (min-width: 1024px) {
		main {
			padding: 9rem 2.5rem 7rem;
		}

		.texto > :global(section) {
			display: grid;
			grid-template-columns: minmax(0, 1fr) minmax(0, 46rem);
			column-gap: 3rem;
			padding-bottom: 3.5rem;
		}

		.texto > :global(section > *) {
			grid-column: 2;
		}

		/* Ocupa todas las filas de su lado: si no, un rótulo de dos líneas separaría el texto. */
		.texto > :global(section > h2) {
			grid-column: 1;
			grid-row: 1 / span 12;
		}
	}
</style>
