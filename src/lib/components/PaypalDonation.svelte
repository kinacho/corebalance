<script lang="ts">
	import { LL } from '$lib/i18n/i18n-svelte';
	let { username = "kinacho" } = $props();
	
	const amounts = [5, 10, 20];
</script>

<div class="donation-container">
	<span class="donation-label">{$LL.donation.title()}</span>
	<div class="donation-options">
		{#each amounts as amount}
			<a
				href="https://paypal.me/{username}/{amount}EUR"
				target="_blank"
				rel="noopener noreferrer"
				class="amount-chip"
				title={$LL.donation.tooltip_amount({ amount })}
			>
				{amount}€
			</a>
		{/each}

		<a
			href="https://paypal.me/{username}"
			target="_blank"
			rel="noopener noreferrer"
			class="paypal-btn"
			title={$LL.donation.tooltip_other()}
		>
			{$LL.donation.btn_other()}
		</a>
	</div>
</div>

<style>
	.donation-container {
		display: flex;
		flex-direction: column;
		gap: 0.75rem;
	}

	.donation-label {
		font-size: var(--texto-m);
		font-weight: 700;
		color: var(--text-primary);
	}

	.donation-options {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
	}

	.amount-chip,
	.paypal-btn {
		padding: 0.5rem 1rem;
		border: 1px solid var(--border-strong);
		border-radius: var(--radio-full);
		color: var(--text-primary);
		font-size: var(--texto-m);
		font-weight: 700;
		text-decoration: none;
	}

	.amount-chip:hover,
	.paypal-btn:hover {
		background: var(--bg-card-hover);
	}
</style>
