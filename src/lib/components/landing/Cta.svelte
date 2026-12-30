<script lang="ts">
  import { portfolio } from '$lib/stores/portfolio.svelte';
  import { goto } from '$app/navigation';
  import { LL } from '$lib/i18n/i18n-svelte';
  let { onStart = () => {} } = $props();

  function startDemo() {
    portfolio.loadDemoData();
    goto('/dashboard');
  }
</script>

<section class="cta-section">
  <div class="container">
    <div class="cta-card">
      <h2>{$LL.cta.title()} <span class="text-gradient">{$LL.cta.title_gradient()}</span></h2>
      <p>{$LL.cta.subtitle()}</p>
      <div class="cta-actions">
        <button class="btn-primary btn-lg" onclick={() => onStart()} aria-label={$LL.nav.aria_start_free()}>
          {$LL.landing.cta_primary()}
        </button>
        <button class="btn-demo-cta" onclick={() => startDemo()}>
          {$LL.landing.cta_demo()}
        </button>
        <span class="no-credit">{$LL.cta.no_credit()}</span>
      </div>
    </div>
  </div>
</section>

<style>
  .cta-section {
    padding: 100px 1.5rem;
  }

  .container {
    max-width: 1000px;
    margin: 0 auto;
  }

  .cta-card {
    background: rgba(59, 130, 246, 0.1);
    border: 1px solid rgba(59, 130, 246, 0.2);
    padding: 4rem 2rem;
    border-radius: var(--radio-l);
    text-align: center;
    position: relative;
    overflow: hidden;
  }

  h2 {
    font-size: clamp(2rem, 5vw, 3rem);
    font-weight: 800;
    margin-bottom: 1.5rem;
    color: var(--text-primary);
    position: relative;
    z-index: 1;
    letter-spacing: -0.02em;
  }

  .text-gradient {
    color: var(--accent-blue-ink);
  }

  p {
    color: var(--text-secondary);
    font-size: var(--texto-l);
    margin-bottom: 3rem;
    position: relative;
    z-index: 1;
  }

  .cta-actions {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 1rem;
    position: relative;
    z-index: 1;
  }

  .btn-lg {
    padding: 1.25rem 3rem;
    font-size: var(--texto-l);
  }

  .btn-primary {
    background: var(--accent-blue);
    color: var(--text-on-accent);
    border: none;
    border-radius: var(--radio-l);
    font-weight: 700;
    cursor: pointer;
    transition: all 0.2s ease;
  }

  .btn-primary:hover {
    box-shadow: 0 12px 32px rgba(59, 130, 246, 0.4);
  }

  .btn-demo-cta {
    background: rgba(139, 92, 246, 0.1);
    color: var(--accent-violet-ink);
    border: 1px solid rgba(139, 92, 246, 0.3);
    padding: 0.8rem 2rem;
    border-radius: var(--radio-m);
    font-weight: 700;
    font-size: var(--texto-base);
    cursor: pointer;
    transition: all 0.2s ease;
  }

  .btn-demo-cta:hover {
    background: rgba(139, 92, 246, 0.2);
    color: var(--accent-violet-ink);
    border-color: rgba(139, 92, 246, 0.5);
    box-shadow: 0 8px 20px rgba(139, 92, 246, 0.2);
  }

  .no-credit {
    font-size: var(--texto-m);
    color: var(--text-faint);
  }
</style>
