<script lang="ts">
  import type { Snapshot } from '@sveltejs/kit';
  import Changes from '#lib/components/Changes.svelte';
  import Seo from '#lib/components/Seo.svelte';

  let { data } = $props();
  const { entries, labels, topics } = $derived(data);

  const perPage = 100;

  let q = $state('');
  let topic = $state('');
  let page = $state(1);
  let section: HTMLElement;

  const matching = $derived.by(() => {
    const name = q.trim().toLowerCase();
    return entries.flatMap((entry) => {
      if (!entry.name.toLowerCase().includes(name)) return [];
      if (!topic) return [entry];
      if (topic === 'added') return entry.added ? [entry] : [];
      const changes = entry.changes?.filter(({ key }) => key.startsWith(`${topic}.`));
      return changes?.length ? [{ ...entry, changes }] : [];
    });
  });

  const pages = $derived(Math.ceil(matching.length / perPage));
  const start = $derived((page - 1) * perPage);
  const shown = $derived(matching.slice(start, start + perPage));

  const turn = (to: number) => {
    page = to;
    section.scrollIntoView();
  };

  const clear = () => ((q = ''), (topic = ''), (page = 1));

  export const snapshot: Snapshot<{ q: string; topic: string; page: number }> = {
    capture: () => ({ q, topic, page }),
    restore: (saved) => ({ q, topic, page } = saved)
  };
</script>

<Seo
  title="Changelog: every change to the VPN data"
  description="Every change to fineprint's VPN data, newest first: what changed, when, and the pull request behind it."
  path="/changelog"
  crumb="Changelog"
  modified={entries[0]?.date}
/>

<section class="preface">
  <h1>Changelog</h1>
  <div class="prose">
    <p>
      Every change to a provider's data, newest first. Each one links to the pull request behind it,
      where you'll find the sources and the reasoning.
    </p>
  </div>
</section>

<section class="section" aria-labelledby="changes" bind:this={section}>
  <div class="lead">
    <h2 id="changes">All changes</h2>
    <p role="status">
      {#if shown.length}{start + 1} to {start + shown.length} of {matching.length}{:else}None{/if}
    </p>
    <search class="filters">
      <label>
        <span>Provider</span>
        <input
          type="search"
          placeholder="Any"
          autocomplete="off"
          spellcheck="false"
          bind:value={q}
          oninput={() => (page = 1)}
        />
      </label>
      <label>
        <span>Changed</span>
        <span class="select">
          <select bind:value={topic} onchange={() => (page = 1)}>
            <option value="">Anything</option>
            <option value="added">New providers</option>
            {#each topics as { id, label } (id)}
              <option value={id}>{label}</option>
            {/each}
          </select>
          <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 6 8 10.5 12.5 6" /></svg>
        </span>
      </label>
    </search>
  </div>
  <div class="list">
    {#if shown.length}
      <Changes entries={shown} {labels} named />
    {:else}
      <p class="empty">
        Nothing matches that.
        <button type="button" onclick={clear}>Clear filters</button>
      </p>
    {/if}
    {#if pages > 1}
      <nav class="pages" aria-label="Pages">
        <button type="button" disabled={page === 1} onclick={() => turn(page - 1)}>Newer</button>
        <label>
          Page
          <span class="select">
            <select value={page} onchange={(event) => turn(Number(event.currentTarget.value))}>
              {#each { length: pages }, index (index)}
                <option value={index + 1}>{index + 1}</option>
              {/each}
            </select>
            <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 6 8 10.5 12.5 6" /></svg>
          </span>
          of {pages}
        </label>
        <button type="button" disabled={page === pages} onclick={() => turn(page + 1)}>
          Older
        </button>
      </nav>
    {/if}
  </div>
</section>

<style>
  .lead {
    align-self: start;

    @media (min-width: 56rem) {
      position: sticky;
      top: var(--space-4);
    }
  }

  .filters {
    display: grid;
    gap: var(--space-3);
    margin-top: var(--space-3);

    & label {
      display: grid;
      gap: var(--space-1);
      font-size: var(--text-sm);

      & > span:first-child {
        color: var(--text-muted);
      }
    }

    & input,
    & select {
      width: 100%;
      padding: var(--space-1) var(--space-2);
      border: var(--rule-thin) solid var(--rule);
      border-radius: 0;
      background: var(--surface);
    }

    & input::placeholder {
      color: var(--text-muted);
      opacity: 1;
    }
  }

  .pages {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-3);
    font-size: var(--text-sm);

    & label {
      display: flex;
      align-items: center;
      gap: var(--space-2);
    }

    & button,
    & select {
      padding: var(--space-1) var(--space-2);
      border: var(--rule-thin) solid var(--rule);
      border-radius: 0;
      background: var(--surface);
    }

    & button {
      cursor: pointer;

      &:hover {
        background: var(--surface-hover);
      }

      &:disabled {
        border-color: var(--rule-faint);
        background: none;
        color: var(--text-muted);
        cursor: default;
      }
    }
  }

  .select {
    position: relative;
    display: flex;

    & select {
      appearance: none;
      padding-right: var(--space-6);
      cursor: pointer;
    }

    & svg {
      position: absolute;
      top: 50%;
      right: var(--space-2);
      width: 0.875rem;
      height: 0.875rem;
      translate: 0 -50%;
      fill: none;
      stroke: currentColor;
      stroke-width: 2;
      pointer-events: none;
    }
  }

  .list {
    display: grid;
    align-content: start;
    gap: var(--space-4);
  }

  .empty {
    font-size: var(--text-sm);
    color: var(--text-muted);
  }

  .empty button {
    padding: 0;
    border: 0;
    background: none;
    text-decoration: underline;
    text-underline-offset: 0.2em;
    cursor: pointer;
  }
</style>
