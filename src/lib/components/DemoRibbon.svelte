<script lang="ts">
  import { portfolio } from '$lib/stores/portfolio.svelte';
  import { goto } from '$app/navigation';
  import { LL } from '$lib/i18n/i18n-svelte';

  /**
   * La cinta y la cabecera se pegan las dos arriba, así que la cinta tapaba el logo y los
   * botones en cuanto se bajaba un poco. Lo pegajoso de debajo se coloca a partir de aquí.
   *
   * ⚠️ Al salir de la demo la cinta se va y su alto medido se queda: sin mirar `isDemo`, la cabecera
   * seguía descolgada y cortaba la primera tarjeta hasta recargar.
   */
  let alto = $state(0);
  $effect(() => {
    document.documentElement.style.setProperty('--alto-cinta', `${portfolio.isDemo ? alto : 0}px`);
    return () => document.documentElement.style.removeProperty('--alto-cinta');
  });
</script>

{#if portfolio.isDemo}
  <div class="demo-ribbon" bind:offsetHeight={alto}>
    <div class="demo-content">
      <span class="demo-badge">{$LL.demo_ribbon.badge()}</span>
      <p>{@html $LL.demo_ribbon.text({ bold: `<strong>${$LL.demo_ribbon.text_bold()}</strong>` })}</p>
      <!-- `id` para el tutorial: en demo, el último paso señala aquí en vez de al botón
           de gestionar cartera, que `Header.svelte` esconde precisamente en demo. -->
      <button id="tour-demo-exit" class="exit-demo-btn" onclick={() => (portfolio as any).exitDemo()}>
        {$LL.demo_ribbon.exit_btn()}
      </button>
    </div>
  </div>
{/if}

<style>
  .demo-ribbon {
    position: sticky;
    top: 0;
    z-index: 2000;
    padding: 0.5rem 1rem;
    background: var(--bloque-azul);
    color: var(--bloque-tinta);
  }

  .demo-content {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 1rem;
    max-width: 1140px;
    margin: 0 auto;
  }

  .demo-badge {
    font-size: var(--texto-m);
    font-weight: 800;
  }

  p {
    flex: 1;
    margin: 0;
    font-size: var(--texto-m);
  }

  .exit-demo-btn {
    padding: 0.35rem 1rem;
    border: none;
    border-radius: var(--radio-full);
    background: var(--bloque-tinta);
    color: var(--bloque-negro);
    font-size: var(--texto-s);
    font-weight: 700;
    cursor: pointer;
  }

  .exit-demo-btn:hover {
    background: var(--bloque-negro);
    color: var(--bloque-tinta);
  }

  @media (max-width: 640px) {
    p { display: none; }
  }
</style>
