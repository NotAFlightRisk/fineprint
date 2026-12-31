import type { Summary } from '#lib/summary.ts';

export const sorts = { flags: 'Fewest red flags', price: 'Cheapest', name: 'A to Z' };
export type Sort = keyof typeof sorts;
export const sortColumn: Record<Sort, string> = {
  flags: 'flags',
  price: 'pricing.best',
  name: 'name'
};

export const minComplete = 75;

export interface Filters {
  q: string;
  must: string[];
  sort: Sort;
  incomplete: boolean;
}

export const sortBy: Record<Sort, (a: Summary, b: Summary) => number> = {
  flags: (a, b) => a.flags.length - b.flags.length || a.serious - b.serious,
  price: (a, b) => (a.usd ?? Infinity) - (b.usd ?? Infinity) || 0,
  name: (a, b) => a.name.localeCompare(b.name)
};

export const passes = (summary: Summary, must: string[]) =>
  must.every((id) => summary.checks.some((check) => check.id === id && check.grade === 'good'));

const flat = (text: string) => text.toLowerCase().replace(/[^a-z\d]/g, '');
// leaves off "vpn" too, even when it's only half typed
const bare = (text: string) => flat(text.replace(/vpn|vp?$/gi, ''));

/** So "ProtonVPN" finds Proton VPN, and "Surfshark VPN" finds Surfshark */
export function matchesName(name: string, typed: string) {
  const short = bare(typed);
  return (
    name.toLowerCase().includes(typed.trim().toLowerCase()) ||
    flat(name) === flat(typed) ||
    (short.length > 2 && bare(name).includes(short))
  );
}

export function applyFilters(summaries: Summary[], { q, must, sort, incomplete }: Filters) {
  return summaries
    .filter(
      (summary) =>
        matchesName(summary.name, q) &&
        passes(summary, must) &&
        (incomplete || q.trim() !== '' || summary.complete >= minComplete)
    )
    .toSorted((a, b) => sortBy[sort](a, b) || sortBy.name(a, b));
}
