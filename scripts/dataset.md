# fineprint: an unsponsored VPN comparison

Every VPN provider on [fineprint](https://fineprint.peng.ly), graded on the same privacy criteria, with a source for every claim. Nobody pays to be in it.

Site: [fineprint.peng.ly](https://fineprint.peng.ly) - source: [GitHub](https://github.com/NotAFlightRisk/fineprint)

## Files

| File                    | One row is                                | Columns                                                                                                                                                                                                                                                                              |
| ----------------------- | ----------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `providers.csv`         | a VPN provider, with its headline answers | `id`, `name`, `url` (its page on the site), `website`, `hq` (country code), `checked` (when it was last checked), the six headline checks (`logs`, `audited`, `anonymous`, `open`, `ram`, `trackers`), `red_flags`, `serious_flags`, `monthly_price`, `currency`                     |
| `provider_criteria.csv` | one provider's answer to one criterion    | `provider`, `criterion`, `value` (as stored, with lists and records as JSON), `answer` (as the site words it), `grade`, `evidence`, `note`, `sources` (links, space separated)                                                                                                       |
| `criteria.csv`          | a criterion, and how it's graded          | `id`, `category`, `label`, `question`, `type`, `unit`, `options` (each answer and what it means), `good`, `ok` and `bad` (the rule for each grade), `serious` (a bad grade here is a serious red flag), `extra` (a detail only some providers publish, so a missing one isn't a gap) |

Grades are `good`, `ok` or `bad`, `info` for things that are only there for reference, `na` when it doesn't apply, and empty when nobody knows yet. `monthly_price` is the cheapest price per month, which often means paying for a longer plan up front. The [methodology](https://fineprint.peng.ly/methodology) has the rule behind every one, and the [API](https://fineprint.peng.ly/api) has the same data as JSON.

## Updates

There's a fresh copy with every release of the site.

## Licence and citing

The data's [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), so you can use it for anything, commercial included, as long as you credit fineprint with a link to [fineprint.peng.ly](https://fineprint.peng.ly), link to the licence, and say if you changed anything. The code that builds it is MIT.

To cite it, use the details in [CITATION.cff](https://github.com/NotAFlightRisk/fineprint/blob/main/CITATION.cff).
