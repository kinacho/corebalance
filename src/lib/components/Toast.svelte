<script lang="ts">
	import Icono from './Icono.svelte';
	import { ui } from '$lib/stores/ui.svelte';
	import { LL } from '$lib/i18n/i18n-svelte';
	import { fly, fade } from 'svelte/transition';
</script>

<div class="toast-container">
	{#each ui.toasts as toast (toast.id)}
		<div
			class="toast {toast.type}"
			in:fly={{ y: 50, duration: 300 }}
			out:fade={{ duration: 200 }}
			role="alert"
		>
			{#if toast.type === 'success'}
				<span class="icon"><Icono nombre="hecho" /></span>
			{:else if toast.type === 'error'}
				<span class="icon"><Icono nombre="aviso" /></span>
			{/if}
			<span class="message">{toast.message}</span>
			<button class="close-btn" onclick={() => ui.removeToast(toast.id)} aria-label={$LL.common.close()}>
				<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg>
			</button>
		</div>
	{/each}
</div>

<style>
	.toast-container {
		position: fixed;
		bottom: 2rem;
		left: 50%;
		transform: translateX(-50%);
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 0.5rem;
		width: max-content;
		max-width: 90vw;
		z-index: 9999;
		pointer-events: none;
	}

	.toast {
		pointer-events: auto;
		display: flex;
		align-items: center;
		gap: 0.75rem;
		min-width: 250px;
		max-width: 32rem;
		padding: 0.6rem 0.6rem 0.6rem 1rem;
		border: 1px solid var(--border-strong);
		border-radius: var(--radio-m);
		background: var(--bg-overlay);
		box-shadow: var(--card-shadow);
		font-size: var(--texto-m);
		font-weight: 600;
		line-height: 1.4;
		color: var(--text-primary);
	}

	.icon {
		display: flex;
		font-size: var(--texto-l);
	}

	.success .icon {
		color: var(--state-positive);
	}

	.error .icon {
		color: var(--state-negative);
	}

	.message {
		flex: 1;
	}

	.close-btn {
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
		width: 32px;
		height: 32px;
		border: none;
		border-radius: var(--radio-m);
		background: none;
		color: var(--text-muted);
		cursor: pointer;
	}

	.close-btn:hover {
		background: var(--bg-card-hover);
		color: var(--text-primary);
	}
</style>
