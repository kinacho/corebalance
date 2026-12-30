<script lang="ts">
	import Icono from './Icono.svelte';
	import { ui } from '$lib/stores/ui.svelte';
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
			<button class="close-btn" onclick={() => ui.removeToast(toast.id)}>✕</button>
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
		gap: 0.5rem;
		z-index: 9999;
		pointer-events: none;
	}

	.toast {
		pointer-events: auto;
		display: flex;
		align-items: center;
		gap: 0.75rem;
		padding: 0.75rem 1rem;
		border-radius: var(--radio-m);
		background: var(--bg-overlay);
		border: 1px solid var(--border-subtle);
		color: var(--text-primary);
		font-size: var(--texto-m);
		font-weight: 600;
		box-shadow: 0 10px 25px rgba(0, 0, 0, 0.5);
		min-width: 250px;
		max-width: 90vw;
	}

	.toast.success {
		border-color: rgba(16, 185, 129, 0.3);
		background: linear-gradient(rgba(16, 185, 129, 0.15), rgba(16, 185, 129, 0.15)), var(--bg-overlay);
	}

	.toast.error {
		border-color: rgba(239, 68, 68, 0.3);
		background: linear-gradient(rgba(239, 68, 68, 0.15), rgba(239, 68, 68, 0.15)), var(--bg-overlay);
	}

	.icon {
		font-size: var(--texto-base);
	}

	.message {
		flex: 1;
	}

	.close-btn {
		background: none;
		border: none;
		color: var(--text-faint);
		cursor: pointer;
		font-size: var(--texto-s);
		padding: 0.2rem;
		border-radius: var(--radio-s);
	}

	.close-btn:hover {
		background: var(--bg-card-hover);
		color: var(--text-primary);
	}
</style>
