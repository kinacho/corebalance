<script lang="ts">
	import Logo from './Logo.svelte';
	import { fade } from 'svelte/transition';
	import { onMount } from 'svelte';

	interface Props {
		loading?: boolean;
		title?: string;
		subtitle?: string;
	}

	let { loading = true, title = 'CoreBalance', subtitle = 'Portfolio Dashboard' }: Props = $props();
	
	let show = $state(true);
	let progress = $derived(loading ? 70 : 100);

	$effect(() => {
		if (show && typeof document !== 'undefined') {
			// Bloquear scroll del body para evitar "tambaleos" o desplazamientos de fondo
			const originalOverflow = document.body.style.overflow;
			document.body.style.overflow = 'hidden';
			
			return () => {
				document.body.style.overflow = originalOverflow;
			};
		}
	});

	$effect(() => {
		if (!loading) {
			setTimeout(() => {
				show = false;
			}, 400);
		}
	});
</script>

{#if show}
	<div 
		class="splash-screen" 
		transition:fade={{ duration: 600 }}
	>
		<div class="splash-content">
			<div class="logo-container">
				<Logo size={80} clase="logo-img" />
			</div>
			
			<div class="text-container">
				<h1 class="splash-title">{title}</h1>
				<p class="splash-subtitle">{subtitle}</p>
			</div>

			<div class="loading-container">
				<div class="loading-track">
					<div class="loading-bar" style="width: {progress}%"></div>
				</div>
				<span class="loading-text">{loading ? 'Sincronizando mercados...' : 'Listo'}</span>
			</div>
		</div>

		<div class="splash-footer">
			<p>&copy; {new Date().getFullYear()} CoreBalance Pro</p>
		</div>
	</div>
{/if}

<style>
	.splash-screen {
		position: fixed;
		top: 0;
		left: 0;
		width: 100%;
		/* Usar dvh (Dynamic Viewport Height) para evitar que la barra de direcciones de móvil lo desplace */
		height: 100vh;
		height: 100dvh;
		z-index: 9999;
		background: var(--bg-primary);
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		overflow: hidden;
		/* Evitar cualquier interacción táctil que pueda disparar scroll o gestos del navegador */
		touch-action: none;
		overscroll-behavior: none;
	}


	.splash-content {
		position: relative;
		z-index: 10;
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 2.5rem;
		width: 100%;
		max-width: 320px;
		padding: 2rem;
	}

	.logo-container {
		position: relative;
		width: 100px;
		height: 100px;
		display: flex;
		align-items: center;
		justify-content: center;
	}

	.logo-container :global(.logo-img) {
		width: 80px;
		height: 80px;
		object-fit: contain;
	}

	.text-container {
		text-align: center;
	}

	.splash-title {
		font-size: var(--titulo-l);
		font-weight: 800;
		margin: 0;
		letter-spacing: -0.04em;
		color: var(--text-primary);
	}

	.splash-subtitle {
		font-size: var(--texto-base);
		font-weight: 500;
		color: var(--text-muted);
		margin: 0.5rem 0 0 0;
	}

	.loading-container {
		width: 100%;
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 0.75rem;
	}

	.loading-track {
		width: 100%;
		height: 4px;
		background: var(--track);
		border-radius: var(--radio-full);
		overflow: hidden;
	}

	.loading-bar {
		height: 100%;
		background: var(--accent-blue);
		transition: width 0.4s cubic-bezier(0.4, 0, 0.2, 1);
	}

	.loading-text {
		font-size: var(--texto-m);
		color: var(--text-muted);
	}

	.splash-footer {
		position: absolute;
		bottom: 3rem;
		text-align: center;
	}

	.splash-footer p {
		font-size: var(--texto-xs);
		color: var(--text-faint);
	}
</style>
