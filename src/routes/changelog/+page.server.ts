import { labelsOf } from '#lib/data/changes.ts';
import { changelog, data } from '#lib/server/data.ts';

export const load = () => {
  const { categories } = data();
  return {
    entries: changelog(),
    labels: labelsOf(categories),
    topics: categories.map(({ id, label }) => ({ id, label }))
  };
};
