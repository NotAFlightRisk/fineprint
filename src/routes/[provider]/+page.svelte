<script lang="ts">
  import Changes from '#lib/components/Changes.svelte';
  import Checklist from '#lib/components/Checklist.svelte';
  import Cite from '#lib/components/Cite.svelte';
  import Flag from '#lib/components/Flag.svelte';
  import GradeMark from '#lib/components/GradeMark.svelte';
  import Records from '#lib/components/Records.svelte';
  import Seo from '#lib/components/Seo.svelte';
  import { labelsOf } from '#lib/data/changes.ts';
  import type { Category, Criterion, Item } from '#lib/data/types.ts';
  import { formatDate, formatValue, newestFirst, showEntry } from '#lib/format.ts';
  import { evidenceMeanings } from '#lib/marks.ts';
  import { absolute, editUrl, historyUrl, site } from '#lib/site.ts';
  import { byId, redFlags, redFlagsOf, summarise, verdict } from '#lib/summary.ts';
  import { tip } from '#lib/tip.ts';

  let { data } = $props();
  const { provider, categories, changes } = $derived(data);

  const criteria = $derived(byId(categories));
  const labels = $derived(labelsOf(categories));
  const summary = $derived(summarise(provider, criteria));
  const flags = $derived(redFlagsOf(provider, criteria));
  const { website, hq, where, checks } = $derived(summary);

  // extras only show once someone's filled them in, tucked under the rest
  const core = (category: Category) => category.criteria.filter((criterion) => !criterion.extra);
  const extras = (category: Category) =>
    category.criteria.filter((criterion) => criterion.extra && provider.criteria[criterion.id]);

  // a criterion's own sources, then its records' in the order they're shown
  const sourcesOf = (id: string) => {
    const entry = provider.criteria[id];
    const items =
      criteria.get(id)?.type === 'records' && Array.isArray(entry?.value)
        ? newestFirst(entry.value as Item[])
        : [];
    return [...(entry?.sources ?? []), ...items.flatMap((item) => item.source ?? [])];
  };

  const cited = $derived.by(() => {
    const order = new Map<string, number>();
    for (const category of categories)
      for (const { id } of [...core(category), ...extras(category)])
        for (const ref of sourcesOf(id)) if (!order.has(ref)) order.set(ref, order.size + 1);
    for (const ref of Object.keys(provider.refs))
      if (!order.has(ref)) order.set(ref, order.size + 1);
    return order;
  });

  const backs = (ref: string) =>
    Object.keys(provider.criteria)
      .filter((id) => sourcesOf(id).includes(ref))
      .map((id) => criteria.get(id)!.label);

  // "Windscribe VPN", but never "Mullvad VPN VPN"
  const product = $derived(/vpn/i.test(provider.name) ? provider.name : `${provider.name} VPN`);

  const company = $derived({
    '@type': 'Organization',
    '@id': absolute(`/${provider.id}#provider`),
    name: provider.name,
    legalName: provider.criteria['identity.legal_entity']?.value ?? undefined,
    url: website,
    foundingDate: provider.criteria['identity.founded']?.value?.toString(),
    address: { '@type': 'PostalAddress', addressCountry: hq }
  });
</script>

{#snippet row(criterion: Criterion)}
  {@const entry = provider.criteria[criterion.id]}
  <div class="row" id={criterion.id}>
    <dt>
      <button type="button" class="noted" {@attach tip(criterion.description)}>
        {criterion.label}
      </button>
    </dt>
    <dd>
      <p class="value" class:graded={entry?.grade !== 'info'}>
        {#if entry?.grade !== 'info'}<GradeMark grade={entry?.grade} />{/if}
        <span class="text">
          {#if criterion.type === 'country' && typeof entry?.value === 'string'}
            <Flag code={entry.value} />
          {/if}
          {#if criterion.type === 'url' && typeof entry?.value === 'string'}
            <a class="url" href={entry.value} target="_blank" rel="noopener external">
              {showEntry(criterion, entry)}
            </a>
          {:else}
            <span class:unknown={!entry || entry.value === null}>
              {showEntry(criterion, entry)}
            </span>
          {/if}
          {#if entry?.evidence}<button
              type="button"
              class="tag noted"
              {@attach tip(evidenceMeanings[entry.evidence])}
            >
              {entry.evidence}
            </button>{/if}
          {#each entry?.sources ?? [] as ref (ref)}
            <Cite {ref} number={cited.get(ref)} title={provider.refs[ref].title} />
          {/each}
        </span>
      </p>
      {#if entry?.note}<p class="note">{entry.note}</p>{/if}
      {#if criterion.type === 'records' && Array.isArray(entry?.value) && entry.value.length}
        <Records {criterion} items={entry.value as Item[]} refs={provider.refs} {cited} />
      {/if}
    </dd>
  </div>
{/snippet}

<Seo
  title="{product} review: logs, audits and red flags"
  description="{verdict(summary)} Logging, audits, payment and pricing, every claim sourced."
  path="/{provider.id}"
  crumb={provider.name}
  modified={provider.checked}
  about={company}
/>

<article>
  <header class="head">
    <div class="name">
      <h1><img src="/icons/{provider.icon}" alt="" width="64" height="64" />{provider.name}</h1>
      <p class="meta">
        <a href={website} target="_blank" rel="noopener external">
          {formatValue(criteria.get('identity.website')!, website)}
        </a>
        {#each where as part, index (part)}
          <span aria-hidden="true">·</span>
          <span>
            {#if index === 0}<Flag code={hq} />{/if}{part}
          </span>
        {/each}
      </p>
    </div>
    <p class="checked" class:stale={provider.stale}>
      Checked
      <time datetime={provider.checked}>{formatDate(provider.checked)}</time>{#if provider.stale}
        <span>, so some of this may be out of date</span>
      {/if}
    </p>
  </header>

  <nav class="strip" aria-label="Categories">
    {#each categories as category (category.id)}
      <a href="#{category.id}">
        <span>{category.label}</span>
        <span class="marks" aria-hidden="true">
          {#each core(category) as { id } (id)}
            <i data-grade={provider.criteria[id]?.grade ?? 'unknown'}></i>
          {/each}
        </span>
      </a>
    {/each}
  </nav>

  <section class="section summary" aria-labelledby="summary">
    <div class="lead">
      <h2 id="summary">Summary</h2>
      <p>{verdict(summary)}</p>
      <p><a href="/methodology">How grading works</a></p>
    </div>
    <div class="facts">
      <div class="checks">
        <h3>Privacy checks</h3>
        <Checklist {checks} />
      </div>
      <div class="flags">
        <h3 class:none={!flags.length} data-grade={summary.serious ? 'bad' : 'ok'}>
          {redFlags(flags.length)}
        </h3>
        {#if flags.length}
          <ul>
            {#each flags as flag, index (index)}
              <li>
                <GradeMark grade="bad" />
                <span>
                  <a href="#{flag.id}">{flag.label}</a>:
                  {#if flag.detail}<button type="button" class="noted" {@attach tip(flag.detail)}>
                      {flag.value}
                    </button>{:else}{flag.value}{/if}
                  {#if flag.serious}<span class="tag serious">Serious</span>{/if}
                </span>
              </li>
            {/each}
          </ul>
        {:else}
          <p>Nothing graded red. Have a read below anyway, the details matter.</p>
        {/if}
      </div>
    </div>
  </section>

  {#each categories as category (category.id)}
    {@const more = extras(category)}
    <section class="section" id={category.id} aria-labelledby="{category.id}-title">
      <div class="lead">
        <h2 id="{category.id}-title">{category.label}</h2>
        <p>{category.description}</p>
      </div>
      <div>
        <dl>
          {#each core(category) as criterion (criterion.id)}
            {@render row(criterion)}
          {/each}
        </dl>
        {#if more.length}
          <details class="more">
            <summary>
              <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M6 3.5 10.5 8 6 12.5" /></svg>
              More details
            </summary>
            <dl>
              {#each more as criterion (criterion.id)}
                {@render row(criterion)}
              {/each}
            </dl>
          </details>
        {/if}
      </div>
    </section>
  {/each}

  <section class="section" aria-labelledby="sources">
    <div class="lead">
      <h2 id="sources">Sources</h2>
      <p>Everything above, and where it came from.</p>
    </div>
    <ol class="refs">
      {#each cited as [ref, number] (ref)}
        <li id="ref-{ref}">
          <span class="number">{number}</span>
          <div>
            <a href={provider.refs[ref].url} target="_blank" rel="noopener external">
              {provider.refs[ref].title}
            </a>
            <p>{provider.refs[ref].url.replace(/^https:\/\//, '')}</p>
            {#if backs(ref).length}<p>Backs {backs(ref).join(', ')}</p>{/if}
          </div>
        </li>
      {/each}
    </ol>
  </section>

  {#if changes.length}
    <section class="section" id="changelog" aria-labelledby="changelog-title">
      <div class="lead">
        <h2 id="changelog-title">Changelog</h2>
        <p>What's changed on this page and when, with the pull request behind each change.</p>
        <p><a href="/changelog">Every provider's changes</a></p>
      </div>
      <Changes entries={changes} {labels} />
    </section>
  {/if}

  <section class="section" aria-labelledby="contribute">
    <div class="lead">
      <h2 id="contribute">Spotted something?</h2>
      <p>Everything on this page comes from one public file, so anyone can fix it on GitHub.</p>
    </div>
    <p class="actions">
      <a href={editUrl(provider.id)} target="_blank" rel="noopener external">Suggest an edit</a>
      <a href={historyUrl(provider.id)} target="_blank" rel="noopener external">History</a>
      <a
        href="{site.repo}/issues/new?template=correction.yml&title={encodeURIComponent(
          `${provider.name}: `
        )}"
        target="_blank"
        rel="noopener external"
      >
        Report a mistake
      </a>
    </p>
  </section>
</article>

<style>
  article {
    --strip: 5rem;
  }

  .head {
    display: grid;
    grid-template-columns: 1fr auto;
    align-items: end;
    gap: var(--space-4) var(--space-5);
    padding-bottom: var(--space-5);

    & h1 {
      display: flex;
      align-items: center;
      gap: 0.2em;
    }

    & img {
      width: 0.85em;
      height: 0.85em;
    }

    & .meta {
      display: flex;
      flex-wrap: wrap;
      align-items: baseline;
      gap: 0 var(--space-2);
      margin-top: var(--space-3);
      color: var(--text-muted);

      & > * {
        white-space: nowrap;
      }
    }

    @media (max-width: 40rem) {
      grid-template-columns: 1fr;
    }
  }

  .checked {
    font-size: var(--text-sm);
    color: var(--text-muted);

    &.stale {
      color: var(--ok);
      font-weight: 600;
    }
  }

  .strip {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(6.5rem, 1fr));
    border-top: var(--rule-heavy) solid var(--rule);
    border-bottom: var(--rule-thin) solid var(--rule);
    background: var(--surface);

    @media (min-width: 56rem) {
      position: sticky;
      top: 0;
      z-index: 2;
      grid-template-columns: none;
      grid-auto-flow: column;
      grid-auto-columns: minmax(max-content, 1fr);
      column-gap: var(--space-4);
      overflow-x: auto;
      scrollbar-width: thin;
      scrollbar-color: var(--rule-faint) transparent;
      white-space: nowrap;
    }

    & a {
      display: grid;
      gap: var(--space-2);
      padding: var(--space-3) var(--space-3) var(--space-3) 0;
      font-size: var(--text-sm);
      font-weight: 600;
      text-decoration: none;

      &:hover span:first-child {
        text-decoration: underline;
      }
    }
  }

  .marks {
    display: flex;
    gap: 2px;

    & i {
      width: 0.5rem;
      height: 0.5rem;
      background: var(--grade, transparent);
      box-shadow: inset 0 0 0 var(--rule-thin) var(--grade, var(--text-muted));
    }

    /* only grades get a colour */
    & [data-grade='info'] {
      --grade: var(--rule-faint);
    }
  }

  .section {
    scroll-margin-top: var(--space-4);

    @media (min-width: 56rem) {
      scroll-margin-top: var(--strip);
    }
  }

  .summary {
    gap: var(--space-5);
    padding-block: var(--space-6);
    border-top: 0;
  }

  .facts {
    display: grid;
    grid-template-columns: minmax(9rem, 2fr) 5fr;
    gap: var(--space-5) var(--space-4);

    @media (max-width: 40rem) {
      grid-template-columns: 1fr;
    }
  }

  .checks,
  .flags {
    display: grid;
    align-content: start;
    gap: var(--space-3);

    & h3 {
      font-size: var(--text-md);
    }
  }

  .flags {
    & h3 {
      color: var(--grade);

      &.none {
        color: var(--text-muted);
      }
    }

    & ul {
      display: grid;
      gap: var(--space-2);
      margin: 0;
      padding: 0;
      list-style: none;
    }

    & li {
      display: flex;
      align-items: baseline;
      gap: var(--space-2);
    }

    & p {
      color: var(--text-muted);
    }
  }

  dl {
    margin: 0;
  }

  .more {
    & summary {
      display: flex;
      align-items: center;
      gap: var(--space-2);
      padding-block: var(--space-3);
      border-bottom: var(--rule-thin) solid var(--rule-faint);
      font-weight: 600;
      color: var(--text-muted);
      list-style: none;
      cursor: pointer;

      &::-webkit-details-marker {
        display: none;
      }

      &:hover {
        color: var(--text);
      }
    }

    & svg {
      width: 0.875rem;
      height: 0.875rem;
      fill: none;
      stroke: currentColor;
      stroke-width: 2;
      transition: rotate var(--quick) var(--ease);
    }

    &[open] svg {
      rotate: 90deg;
    }
  }

  .row {
    display: grid;
    grid-template-columns: minmax(9rem, 2fr) 5fr;
    gap: var(--space-1) var(--space-4);
    padding-block: var(--space-3);
    border-bottom: var(--rule-thin) solid var(--rule-faint);
    scroll-margin-top: var(--space-6);

    @media (min-width: 56rem) {
      scroll-margin-top: calc(var(--strip) + var(--space-4));
    }

    &:target {
      background: var(--surface-sunken);
    }

    @media (max-width: 40rem) {
      grid-template-columns: 1fr;
    }
  }

  dt {
    font-weight: 600;
  }

  dd {
    display: grid;
    gap: var(--space-2);
    margin: 0;
  }

  /* a mark gets its own column, so a value that wraps stays clear of it */
  .value {
    display: grid;
    align-items: baseline;
    gap: var(--space-2);

    &.graded {
      grid-template-columns: var(--mark) 1fr;
    }
  }

  .text {
    & .tag,
    & :global(.cite) {
      margin-left: var(--space-1);
    }
  }

  .unknown {
    color: var(--text-muted);
  }

  .url {
    overflow-wrap: anywhere;
  }

  .note {
    max-width: 55ch;
    font-size: var(--text-sm);
    color: var(--text-muted);
  }

  .refs {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(min(24rem, 100%), 1fr));
    gap: var(--space-4) var(--space-5);
    margin: 0;
    padding: 0;
    list-style: none;

    & li {
      display: grid;
      grid-template-columns: 2rem 1fr;
      gap: var(--space-3);
      scroll-margin-top: var(--space-6);

      @media (min-width: 56rem) {
        scroll-margin-top: calc(var(--strip) + var(--space-4));
      }

      &:target {
        background: var(--surface-sunken);
      }
    }

    & .number {
      font-weight: 600;
    }

    & a {
      font-weight: 600;
    }

    & p {
      font-size: var(--text-sm);
      color: var(--text-muted);
      overflow-wrap: anywhere;
    }
  }

  .actions {
    display: flex;
    flex-wrap: wrap;
    align-content: start;
    gap: var(--space-3);

    & a {
      padding: var(--space-2) var(--space-4);
      border: var(--rule-thin) solid var(--rule);
      font-weight: 600;
      text-decoration: none;

      &:first-child {
        background: var(--text);
        color: var(--surface);
      }

      &:hover {
        text-decoration: underline;
      }
    }
  }
</style>
