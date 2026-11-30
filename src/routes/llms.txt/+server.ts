import { data, stats } from '#lib/server/data.ts';
import { absolute, site } from '#lib/site.ts';
import { byId, summarise, verdict } from '#lib/summary.ts';

export const prerender = true;

// A plain summary for AI assistants and answer engines, following https://llmstxt.org
export const GET = () => {
  const { categories, providers } = data();
  const criteria = byId(categories);
  const counts = stats();
  const link = (title: string, path: string, note: string) =>
    `- [${title}](${absolute(path)}): ${note}`;

  const lines = [
    `# ${site.name}`,
    '',
    `> ${site.description}`,
    '',
    `${counts.providers} VPN providers graded on ${counts.criteria} privacy criteria with the same published rules, backed by ${counts.sources} sources. Nobody pays to be listed and there are no affiliate links. Grades are good, ok or bad, "Unknown" means the provider doesn't say, and "Not checked" means nobody has looked yet. Data last checked ${counts.updated}.`,
    '',
    '## Providers',
    '',
    ...providers.map((provider) => {
      const summary = summarise(provider, criteria);
      // serious flags come first, so the first few get marked
      const named = summary.flags.map((flag, i) =>
        i < summary.serious ? `${flag} (serious)` : flag
      );
      const flags = named.length ? ` Red flags: ${named.join('; ')}.` : '';
      const price = summary.price ? ` From ${summary.price}.` : '';
      return link(provider.name, `/${provider.id}`, `${verdict(summary)}${flags}${price}`);
    }),
    '',
    '## Data',
    '',
    link('Every provider', '/api/providers.json', 'all values, grades, notes and sources, as JSON'),
    link('Criteria', '/api/criteria.json', 'what is measured and the grading rules, as JSON'),
    link('API spec', '/api/openapi.json', 'OpenAPI, including one provider at a time'),
    link('How grading works', '/methodology', 'every criterion and the rule behind each grade'),
    '',
    '## Optional',
    '',
    `- [Source and data on GitHub](${site.repo}): the data's CC BY 4.0 and the code's MIT, and anyone can suggest a correction`,
    `- [The data as CSV](${site.huggingface}): on Hugging Face, and on Zenodo with a DOI to cite (${site.doi})`,
    link('How to contribute', '/contributing', 'fixing a value, adding a source or a new provider'),
    ''
  ];
  return new Response(lines.join('\n'), {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' }
  });
};
