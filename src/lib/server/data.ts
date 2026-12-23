import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { dataset } from '#lib/data/build.ts';
import type { Changelog, Dataset, Provider } from '#lib/data/types.ts';

let cached: Dataset | undefined;
export const data = () => (cached ??= dataset());

let log: Changelog | undefined;
export const changelog = () =>
  (log ??= JSON.parse(readFileSync(resolve('.github/changelog.json'), 'utf8')) as Changelog)
    .entries;

/** When a provider was last checked or changed, whichever's later */
export const modified = ({ id, checked }: Provider) => {
  const changed = changelog().find((entry) => entry.id === id)?.date ?? '';
  return changed > checked ? changed : checked;
};

export const flagFile = (code: string) =>
  resolve(`node_modules/flag-icons/flags/4x3/${code.toLowerCase()}.svg`);

export function stats() {
  const { categories, providers } = data();
  return {
    providers: providers.length,
    criteria: categories.flatMap((category) => category.criteria).length,
    sources: providers.reduce((total, provider) => total + Object.keys(provider.refs).length, 0),
    updated: providers.map(modified).sort().at(-1)!
  };
}
