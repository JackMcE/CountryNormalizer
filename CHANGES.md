# Changes

All notable changes to this package, newest first. Versions follow [semantic versioning](https://semver.org/).

Tracking starts with 0.4.0. For anything older, see the [commit history](https://github.com/JackMcE/CountryNormalizer/commits/main).

## 0.4.1

Corrections to the country data. No functions or types changed.

### Country names

- United Kingdom: fixed a typo in `common_reference`, so searching `United Kingdom` now works.
- Russia, Syria, Vietnam, and Brunei: `common_reference` now uses the everyday name. The ISO names, such as `Russian Federation`, still work.
- Democratic Republic of the Congo: `common_reference` is now `DR Congo`. The full name still works.
- Nauru: renamed to `Naoero` in `english_clean` and `Republic of Naoero` in `formal_order`, following its official name change in 2026. `Nauru` is still the `common_reference`.
- Iran: `formal_order` is now `Islamic Republic of Iran`.

### Calling codes

- Åland Islands: `385` to `358`.
- British Virgin Islands: `284` to `1-284`.
- Pitcairn: `870` to `64`.
- Western Sahara: added `212`, which it shares with Morocco.

### Continents

- Svalbard and Jan Mayen: moved from Antarctica to Europe.

### Languages

- Hong Kong and Macao: added Chinese (`zh`).
- New Zealand: added English (`en`), which became an official language in 2026.
- Botswana: added Tswana (`tn`).
- Eritrea: added Afar (`aa`) and Arabic (`ar`), and set `lang_defacto` to `true`.
- South Africa: removed Northern Ndebele (`nd`), which is not one of its official languages.

### Demonyms

- Fixed spellings for Cape Verde (`Cape Verdean`), Djibouti (`Djiboutian`), Hong Kong (`Hongkonger`), Kyrgyzstan (`Kyrgyz`), the Maldives (`Maldivian`), and Tajikistan (`Tajik`).
- Hong Kong: `gendered_demonym` is now `false`. It was only `true` because of the misspelling.
- Nauru: now `dei-Naoero`, the official demonym.
- Searches match the new values only, so `Nauruan` or `Kirghiz` no longer find a country.

### Documentation

- Documented that `official_languages` only uses two-letter ISO 639-1 codes, and which official languages that leaves out. The CSV validation now enforces this.
- Added language notes for Malawi, Peru, and Eritrea.
- Corrected the example responses in the README.

## 0.4.0

The package is now about 92% smaller. Every function keeps the same signature and returns the same data as 0.3.0.

### Package size

- Cut `index.js` from 194.8 kB to 16.3 kB (26.8 kB to 7.6 kB gzipped).
- Country data now ships as one packed string per column. Each function only pulls in the columns it reads, and no data is duplicated between functions.
- `tld`, `flag_emoji`, and `gendered_demonym` are now computed from other fields instead of being stored.
- Minified the published build and marked the package as free of side effects so bundlers can drop what you don't use.
- Installing the package no longer installs TypeScript (about 23 MB). It was listed as a peer dependency by mistake.

### Fixes

- `ContinentNames` can now be used as a value, so `getCountriesByContinent(ContinentNames.Asia)` works as documented. It was previously exported as a type only.
- Types now resolve in TypeScript projects that use `"module": "nodenext"` or `"node16"`.

### Compatibility

- Node 22 / ECMAScript 2024 is now the minimum supported version, declared in `engines`.
- If your project relied on this package to install TypeScript, add `typescript` to your own dev dependencies.

### Internal

- The CSV build step now validates with [Zod](https://zod.dev) instead of hand-written checks. It covers the format of every cell, uniqueness of every unique field, and the rules behind each computed field. All problems are reported at once by spreadsheet row and column.
- `bun run extract-data` now writes `data/columns.ts` (shipped) and `data/complete.json` (for review and tests). Removed `contactFields.json` and `countriesByContinent.json`, which are no longer needed.
- Added tests that every function returns exactly what is in `complete.json` for every country, and that the generated files are in sync with the CSV.
