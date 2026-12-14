import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { parse, stringify } from 'yaml';
import type { Item, Price, Value } from '#lib/data/types.ts';
import { showEntry } from '#lib/format.ts';
import { data } from '#lib/server/data.ts';
import { absolute } from '#lib/site.ts';
import { byId, describeRule, summarise } from '#lib/summary.ts';

type Row = Record<string, unknown>;

const OUT = 'dataset';
const levels = ['good', 'ok', 'bad'] as const;
const sizes = [
  [1e3, 'n<1K'],
  [1e4, '1K<n<10K'],
  [1e5, '10K<n<100K'],
  [1e6, '100K<n<1M']
] as const;

const { categories, providers } = data();
const criteria = byId(categories);

const raw = (value: Value) =>
  value !== null && typeof value === 'object' ? JSON.stringify(value) : value;

const cell = (value: unknown) => {
  const text = String(value ?? '');
  return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
};

const csv = (rows: Row[]) =>
  [Object.keys(rows[0]), ...rows.map(Object.values)]
    .map((cells) => cells.map(cell).join(',') + '\n')
    .join('');

const tables: Record<string, Row[]> = {
  providers: providers.map((provider) => {
    const summary = summarise(provider, criteria);
    const price = provider.criteria['pricing.best']?.value as Price | null | undefined;
    return {
      id: provider.id,
      name: provider.name,
      url: absolute(`/${provider.id}`),
      website: summary.website,
      hq: summary.hq,
      checked: provider.checked,
      ...Object.fromEntries(summary.checks.map(({ id, grade }) => [id, grade])),
      red_flags: summary.flags.length,
      serious_flags: summary.serious,
      monthly_price: price?.amount,
      currency: price?.currency
    };
  }),
  provider_criteria: providers.flatMap((provider) =>
    Object.entries(provider.criteria).map(([id, entry]) => {
      const criterion = criteria.get(id)!;
      const url = (ref: string) => provider.refs[ref].url;
      const items = criterion.type === 'records' ? ((entry.value ?? []) as Item[]) : [];
      const cited = items.map((item) =>
        item.source ? { ...item, source: url(item.source) } : item
      );
      return {
        provider: provider.id,
        criterion: id,
        value: raw(items.length ? cited : entry.value),
        answer: showEntry(criterion, entry),
        grade: entry.grade,
        evidence: entry.evidence,
        note: entry.note,
        sources: [...new Set([...entry.sources, ...items.flatMap((item) => item.source ?? [])])]
          .map(url)
          .join(' ')
      };
    })
  ),
  criteria: categories.flatMap((category) =>
    category.criteria.map((criterion) => ({
      id: criterion.id,
      category: category.label,
      label: criterion.label,
      question: criterion.description,
      type: criterion.type,
      unit: criterion.unit,
      options: Object.entries(criterion.options ?? {})
        .map(([option, label]) => `${option}: ${label}`)
        .join('; '),
      ...Object.fromEntries(
        levels.map((level) => [
          level,
          [criterion.rules?.[level] ?? []]
            .flat()
            .map((match) => describeRule(criterion, match))
            .join(' or ')
        ])
      ),
      serious: !!criterion.serious,
      extra: !!criterion.extra
    }))
  )
};

const cff = parse(readFileSync('CITATION.cff', 'utf8'));
const most = Math.max(...Object.values(tables).map((rows) => rows.length));
const header = stringify({
  license: cff.license.toLowerCase(),
  pretty_name: cff.title,
  language: ['en'],
  tags: cff.keywords,
  size_categories: [sizes.find(([max]) => most < max)![1]],
  configs: Object.keys(tables).map((name, index) => ({
    config_name: name,
    data_files: `${name}.csv`,
    ...(index === 0 ? { default: true } : {})
  }))
});

rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT);
for (const [name, rows] of Object.entries(tables)) writeFileSync(`${OUT}/${name}.csv`, csv(rows));
writeFileSync(
  `${OUT}/README.md`,
  `---\n${header}---\n\n${readFileSync('scripts/dataset.md', 'utf8')}`
);
console.log(
  Object.entries(tables)
    .map(([name, rows]) => `${name}.csv: ${rows.length} rows`)
    .join('\n')
);
