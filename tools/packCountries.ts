import type { AllCountryFields } from "../types/core";
import { CELL_DELIMITER } from "../src/utils/columnFormat";

const packCells = (cells: (string | number)[]): string => {
  const unsafeCell = cells.find((cell) =>
    String(cell).includes(CELL_DELIMITER),
  );

  if (unsafeCell !== undefined) {
    throw new Error(
      `"${unsafeCell}" contains "${CELL_DELIMITER}", which is reserved for separating cells.`,
    );
  }

  return cells.join(CELL_DELIMITER);
};

/**
 * Packs all country data into a TypeScript module with one string export for each column.
 * Row N of every column is the same country. Decoded by src/utils/decodeCountries.ts.
 *
 * Keeping columns apart means a function only pulls in the ones it reads, and storing each value once
 * means no two functions ever ship their own copy of the same data.
 *
 * Left out because they are computed from other columns: tld, flag_emoji, gendered_demonym.
 */
export const packCountries = (countries: AllCountryFields[]): string => {
  /** Most countries share one value between these fields, so only store the differences. */
  const packUnlessSame = (
    field: keyof AllCountryFields,
    fallback: keyof AllCountryFields,
  ) =>
    packCells(
      countries.map((c) =>
        c[field] === c[fallback] ? "" : (c[field] as string),
      ),
    );

  const continents = [...new Set(countries.map((c) => c.continent))];

  const columns = {
    ALPHA_2: packCells(countries.map((c) => c.alpha_2)),
    ALPHA_3: packCells(countries.map((c) => c.alpha_3)),
    NUM_CODE: packCells(countries.map((c) => c.num_code)),
    ENGLISH_CLEAN: packCells(countries.map((c) => c.english_clean)),
    // Blank when it is the same as english_clean.
    FORMAL_ORDER: packUnlessSame("formal_order", "english_clean"),
    COMMON_REFERENCE: packUnlessSame("common_reference", "english_clean"),
    DEMONYM_MALE: packCells(countries.map((c) => c.demonym_male)),
    // Blank when it is the same as demonym_male.
    DEMONYM_FEMALE: packUnlessSame("demonym_female", "demonym_male"),
    OFFICIAL_LANGUAGES: packCells(
      countries.map((c) => c.official_languages.join()),
    ),
    // Only lists the alpha_2 of countries where this is true.
    LANG_DEFACTO: packCells(
      countries.filter((c) => c.lang_defacto).map((c) => c.alpha_2),
    ),
    CALLING_CODE: packCells(countries.map((c) => c.calling_code.join())),
    CONTINENT_NAMES: packCells(continents),
    // One digit for each country: its position in CONTINENT_NAMES.
    CONTINENT: countries.map((c) => continents.indexOf(c.continent)).join(""),
  };

  // The explicit `string` type stops tsc from copying all of the data into the .d.ts as a literal type.
  const exports = Object.entries(columns).map(
    ([name, packed]) =>
      `export const ${name}: string = ${JSON.stringify(packed)};`,
  );

  return [
    "// Generated from raw_data/master-data-record.csv by `bun run extract-data`. Do not edit by hand.\n" +
      "// See tools/packCountries.ts for the format.",
    ...exports,
  ]
    .join("\n\n")
    .concat("\n");
};
