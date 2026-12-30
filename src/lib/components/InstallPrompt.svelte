<script lang="ts">
	import { ui } from '$lib/stores/ui.svelte';
	import { fly } from 'svelte/transition';
	import { LL } from '$lib/i18n/i18n-svelte';

	let showPrompt = $state(false);

	// Usamos un effect para monitorear el prompt
	$effect(() => {
		const isDismissed = localStorage.getItem('install_prompt_dismissed');
		if (ui.deferredPrompt !== null && !isDismissed) {
			showPrompt = true;
		} else {
			showPrompt = false;
		}
	});

	function dismiss() {
		showPrompt = false;
		localStorage.setItem('install_prompt_dismissed', 'true');
	}

	async function installApp() {
		if (ui.deferredPrompt) {
			const promptEvent = ui.deferredPrompt;
			ui.deferredPrompt = null;
			await promptEvent.prompt();
			const { outcome } = await promptEvent.userChoice;
			if (outcome === 'accepted') {
				localStorage.setItem('install_prompt_dismissed', 'true');
			}
			showPrompt = false;
		}
	}
</script>

{#if showPrompt}
	<div class="install-popup" transition:fly={{ y: 20, duration: 400 }}>
		<div class="cabeza">
			<h3>{$LL.db.pwa_install_title()}</h3>
			<button class="cerrar" onclick={dismiss} aria-label={$LL.common.close()}>
				<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg>
			</button>
		</div>
		<p>{$LL.db.pwa_install_desc()}</p>
		<div class="botones">
			<button class="principal" onclick={installApp}>{$LL.db.pwa_install_btn()}</button>
			<button class="secundario" onclick={dismiss}>{$LL.db.pwa_install_later()}</button>
		</div>
	</div>
{/if}

<style>
	.install-popup {
		position: fixed;
		bottom: 1rem;
		right: 1rem;
		z-index: 50;
		width: min(20rem, calc(100vw - 2rem));
		padding: 1.25rem;
		border: 1px solid var(--border-strong);
		border-radius: var(--radio-l);
		background: var(--bg-overlay);
		box-shadow: var(--card-shadow);
	}

	.cabeza {
		display: flex;
		align-items: flex-start;
		justify-content: space-between;
		gap: 0.75rem;
	}

	h3 {
		margin: 0;
		font-size: var(--texto-base);
		font-weight: 700;
		line-height: 1.35;
		color: var(--text-primary);
	}

	p {
		margin: 0.35rem 0 1.1rem;
		font-size: var(--texto-m);
		line-height: 1.5;
		color: var(--text-muted);
	}

	.cerrar {
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
		width: 32px;
		height: 32px;
		margin: -0.35rem -0.35rem 0 0;
		border: none;
		border-radius: var(--radio-m);
		background: none;
		color: var(--text-muted);
		cursor: pointer;
	}

	.cerrar:hover {
		background: var(--bg-card-hover);
		color: var(--text-primary);
	}

	.botones {
		display: flex;
		gap: 0.5rem;
	}

	.botones button {
		flex: 1;
		padding: 0.6rem 1rem;
		border: 1px solid var(--accent-blue);
		border-radius: var(--radio-full);
		font-size: var(--texto-m);
		font-weight: 700;
		cursor: pointer;
	}

	.principal {
		background: var(--accent-blue);
		color: var(--text-on-accent);
	}

	.botones .secundario {
		border-color: var(--border-strong);
		background: none;
		color: var(--text-primary);
	}

	.secundario:hover {
		background: var(--bg-card-hover);
	}
</style>
