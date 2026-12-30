<script lang="ts">
	import { page } from '$app/state';
	import LandingNavBar from '$lib/components/landing/LandingNavBar.svelte';
	import Movil from '$lib/components/Movil.svelte';
	import LandingFooter from '$lib/components/landing/LandingFooter.svelte';

	let isEs = $derived(page.data.locale === 'es');

	/** El móvil de la portada con casi todo colgado de un lado. */
	const piezas = [
		{ clave: 'a', nombre: '', cifra: '', peso: 88, objetivo: 34, color: 'var(--movil-1)' },
		{ clave: 'b', nombre: '', cifra: '', peso: 8, objetivo: 33, color: 'var(--movil-2)' },
		{ clave: 'c', nombre: '', cifra: '', peso: 4, objetivo: 33, color: 'var(--movil-3)' }
	];
</script>

<svelte:head>
	<title>{page.status === 404 ? (isEs ? 'Página no encontrada' : 'Page not found') : (isEs ? 'Error' : 'Error')} — CoreBalance</title>
	<link
		rel="preload"
		href="/fonts/instrument-sans-latin-wdth-normal.woff2"
		as="font"
		type="font/woff2"
		crossorigin="anonymous"
	/>
	<!--
		El status ya es autoritativo para un 404, así que esto es cinturón y tirantes:
		cubre los errores que se sirven con otro código y sigue la doctrina que el
		proyecto ya aplicó a `/dashboard` (cabecera en `hooks.server.ts`) y a
		`static/offline.html` — declarar `noindex` y **dejar rastrear**, porque una URL
		bloqueada en `robots.txt` nunca se rastrea y por tanto su estado no cambia nunca.
		El canonical autorreferencial que esta página emitía lo quita `+layout.svelte`.
	-->
	<meta name="robots" content="noindex, follow" />
</svelte:head>

<div class="error-page">
	<LandingNavBar onStart={() => window.location.href = '/'} />

	<main class="error-content">
		<div>
			<div class="error-badge">{page.status}</div>
			{#if page.status === 404}
				<h1 class="pub-seccion">{isEs ? 'Página no encontrada' : 'Page not found'}</h1>
				<p class="pub-entradilla">{isEs ? 'Lo sentimos, la página que buscas no existe o ha sido movida.' : 'Sorry, the page you are looking for does not exist or has been moved.'}</p>
			{:else}
				<h1 class="pub-seccion">{isEs ? 'Ha ocurrido un error' : 'An error occurred'}</h1>
				<p class="pub-entradilla">{page.error?.message || (isEs ? 'Ha ocurrido un error inesperado.' : 'An unexpected error occurred.')}</p>
			{/if}

			<a href="/" class="pub-boton se-invierte">{isEs ? 'Volver al inicio' : 'Back to home'}</a>
		</div>
		<div class="colgado"><Movil {piezas} conNombres={false} saludar /></div>
	</main>

	<LandingFooter />
</div>

<style>
	.error-page {
		display: flex;
		flex-direction: column;
		min-height: 100vh;
		background: var(--bg-primary);
		color: var(--text-primary);
	}

	.error-content {
		display: grid;
		flex: 1;
		gap: 3rem;
		width: 100%;
		max-width: 1320px;
		margin: 0 auto;
		padding: 7.5rem 1.5rem 4rem;
		/* El hilo del móvil sube sin fin: se corta en el borde de la página. */
		overflow-y: clip;
	}

	.error-badge {
		margin-left: -0.04em;
		font-family: var(--fuente-titular);
		font-stretch: 75%;
		font-size: clamp(9rem, 25vw, 21rem);
		font-weight: 700;
		line-height: 0.8;
		letter-spacing: -0.04em;
		font-variant-numeric: normal;
	}

	h1 {
		margin-top: 2.5rem;
	}

	p {
		margin: 0.75rem 0 2rem;
	}

	/* En un teléfono el hilo cruzaría el texto. */
	@media (max-width: 1023px) {
		.colgado {
			max-width: 420px;
			border-top: 2px solid var(--text-primary);
			overflow-y: clip;
		}
	}

	@media (min-width: 1024px) {
		.error-content {
			grid-template-columns: minmax(0, 1.2fr) minmax(0, 1fr);
			align-items: center;
			margin-top: 76px;
			padding: 3rem 2.5rem;
		}
	}
</style>
