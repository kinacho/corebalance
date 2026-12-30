<script lang="ts">
	import { locale } from '$lib/i18n/i18n-svelte';
	import type { Locales } from '$lib/i18n/i18n-types';
	import { page } from '$app/state';
	import { switchLocale } from '$lib/i18n/i18n-custom';
	import { isBilingualRoute, localizePath, stripLocale } from '$lib/i18n/routing';

	const LOCALES: { code: Locales; label: string }[] = [
		{ code: 'es', label: 'ES' },
		{ code: 'en', label: 'EN' }
	];

	/**
	 * El selector tiene que hacer tres cosas distintas según dónde esté:
	 *
	 * 1. **Páginas con gemelo explícito** (los posts del blog): cada idioma es un
	 *    artículo distinto en su propia URL, así que la ruta la da la propia página
	 *    en `langAlternates`. Antes aquí sólo se cambiaba el store, y como el post
	 *    toma su idioma del frontmatter el resultado era que el selector parecía no
	 *    hacer nada.
	 * 2. **Rutas bilingües** (landing, /blog, comparativas, herramientas, legales):
	 *    misma página con prefijo de idioma, se calcula el path.
	 * 3. **Resto** (dashboard): no hay URL por idioma, se cambia en sitio con
	 *    cookie + store.
	 *
	 * En 1 y 2 es un enlace real, para que el usuario cambie de URL y el crawler
	 * descubra la variante siguiéndolo.
	 *
	 * Y lleva `data-sveltekit-reload` a propósito: cambiar de idioma reemplaza el
	 * 100% del texto de la página, así que la navegación SPA no aporta nada y sí
	 * abre la ventana en la que media interfaz está traducida y la otra mitad no.
	 * Con una carga de documento completa el HTML destino llega ya prerenderizado
	 * en su idioma desde la CDN: es más rápido que la ruta SPA (sin chunk de
	 * diccionario, sin loads, sin re-render) y quedarse a medias es imposible.
	 */
	const alternates = $derived(
		(page.data.langAlternates ?? null) as Record<string, string | null> | null
	);
	const basePath = $derived(stripLocale(page.url.pathname));
	const isRouted = $derived(Boolean(alternates) || isBilingualRoute(page.url.pathname));

	/**
	 * El idioma marcado como activo sale de la página, no del store: en un post el
	 * idioma correcto es el del artículo, aunque la preferencia guardada sea otra.
	 */
	const activeLocale = $derived(((page.data.locale as Locales | undefined) ?? $locale) as Locales);

	function hrefFor(code: Locales): string {
		if (alternates) {
			// Si el gemelo no existe, el índice del blog en ese idioma es el destino
			// menos malo: nunca un enlace roto.
			return alternates[code] ?? localizePath('/blog', code);
		}
		return localizePath(basePath, code);
	}

	async function handleChange(newLocale: Locales) {
		await switchLocale(newLocale);
	}

	const cls = (code: Locales) =>
		`flex items-center justify-center select-none no-underline lang-opcion ${
			activeLocale === code ? 'es-activa' : ''
		}`;
</script>

<div
	class="inline-flex items-center gap-0.5 lang-caja"
>
	{#each LOCALES as { code, label }}
		{#if isRouted}
			<a
				class={cls(code)}
				href={hrefFor(code)}
				hreflang={code}
				data-sveltekit-reload
				aria-current={activeLocale === code ? 'true' : undefined}
				aria-label={code === 'es' ? 'Ver esta página en español' : 'View this page in English'}
			>
				<span>{label}</span>
			</a>
		{:else}
			<button
				class={cls(code)}
				onclick={() => handleChange(code)}
				aria-label={code === 'es' ? 'Cambiar idioma a español' : 'Switch language to English'}
			>
				<span>{label}</span>
			</button>
		{/if}
	{/each}
</div>

<style>
	.lang-caja {
		padding: 3px;
		border: 1px solid var(--border-strong);
		border-radius: var(--radio-full);
	}

	:global(.lang-opcion) {
		padding: 0.25rem 0.65rem;
		border-radius: var(--radio-full);
		font-size: var(--texto-s);
		font-weight: 700;
		color: var(--text-muted);
		background: none;
		cursor: pointer;
	}

	:global(.lang-opcion:hover) {
		color: var(--text-primary);
	}

	:global(.lang-opcion.es-activa) {
		background: var(--text-primary);
		color: var(--bg-primary);
	}
</style>
