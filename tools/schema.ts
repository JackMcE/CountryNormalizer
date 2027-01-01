import { z } from "zod";

import type { AllCountryFields } from "../types/core";
import { toFlagEmoji, toTld } from "../src/utils/derivedFields";

const CONTINENTS = [
  "Africa",
  "Antarctica",
  "Asia",
  "Europe",
  "North America",
  "Oceania",
  "South America",
] as const;

/** Fields the package promises are unique to a single country. */
const UNIQUE_FIELDS = [
  "common_reference",
  "english_clean",
  "formal_order",
  "alpha_2",
  "alpha_3",
  "num_code",
] as const;

/** Google Sheets exports checkboxes as "TRUE" / "FALSE". Anything else is a mistake in the sheet. */
const sheetBoolean = z.stringbool({ truthy: ["true"], falsy: ["false"] });

/** findCountryByUnique() refuses strings outside of 2-75 characters, so a name outside that range could never be found. */
const countryName = z.string().min(2).max(75);

/**
 * A single row of the master CSV, which arrives as all strings.
 * Validates every cell, then casts it to the type used by the package.
 */
const countryRowSchema = z
  .strictObject({
    common_reference: countryName.regex(
      /^[A-Za-z .,'()-]+$/,
      "Must be typeable on a standard keyboard: no accents or special characters",
    ),
    english_clean: countryName,
    formal_order: countryName,
    alpha_2: z.string().regex(/^[A-Z]{2}$/, "Must be two uppercase letters"),
    alpha_3: z.string().regex(/^[A-Z]{3}$/, "Must be three uppercase letters"),
    num_code: z
      .string()
      .regex(/^[1-9]\d{0,2}$/, "Must be a number from 1 to 999")
      .transform(Number),
    demonym_male: z.string().min(1),
    demonym_female: z.string().min(1),
    gendered_demonym: sheetBoolean,
    official_languages: z
      .string()
      .transform((cell) => (cell === "" ? [] : cell.split(";")))
      .pipe(
        z.array(
          z
            .string()
            .regex(
              /^[a-z]{2}$/,
              "Must be two-letter ISO 639-1 codes separated by semicolons",
            ),
        ),
      ),
    lang_defacto: sheetBoolean,
    tld: z.string(),
    flag_emoji: z.string(),
    calling_code: z
      .string()
      .transform((cell) => (cell === "FALSE" ? [] : cell.split(",")))
      .pipe(
        z.array(
          z
            .string()
            .regex(
              /^\d{1,3}(-\d{3})?$/,
              'Must be codes like "44" or "1-268" separated by commas, or FALSE for none',
            ),
        ),
      ),
    continent: z.enum(CONTINENTS),
  })
  .superRefine((country, ctx) => {
    const reject = (field: keyof AllCountryFields, message: string) =>
      ctx.addIssue({ code: "custom", path: [field], message });

    // These three fields are not shipped. The package computes them from other columns,
    // so a row that breaks the rule would silently return the wrong value.
    const tld = toTld(country.alpha_2);
    const flag = toFlagEmoji(country.alpha_2);
    const isGendered = country.demonym_male !== country.demonym_female;

    if (country.tld !== tld) {
      reject(
        "tld",
        `Expected "${tld}" but got "${country.tld}". TLDs are derived from alpha_2, so an exception has to be added to toTld() first`,
      );
    }

    if (country.flag_emoji !== flag) {
      reject("flag_emoji", `Expected ${flag} but got "${country.flag_emoji}"`);
    }

    if (country.gendered_demonym !== isGendered) {
      reject(
        "gendered_demonym",
        `Expected ${isGendered} because the demonyms are "${country.demonym_male}" and "${country.demonym_female}"`,
      );
    }

    if (country.official_languages.length === 0 && country.alpha_2 !== "AQ") {
      reject("official_languages", "Only Antarctica may leave this blank");
    }
  })
  .transform((country) =>
    // Antarctica has no official language. It gets a de facto language of English.
    country.alpha_2 === "AQ"
      ? { ...country, official_languages: ["en"], lang_defacto: true }
      : country,
  );

const countriesSchema = z
  .array(countryRowSchema)
  .min(1, "The CSV has no country rows")
  .superRefine((countries, ctx) => {
    for (const field of UNIQUE_FIELDS) {
      const firstSeen = new Map<string, string>();

      countries.forEach((country, index) => {
        const value = String(country[field]).toLowerCase();
        const existing = firstSeen.get(value);

        if (existing === undefined) {
          firstSeen.set(value, country.alpha_2);
          return;
        }

        ctx.addIssue({
          code: "custom",
          path: [index, field],
          message: `Must be unique, but "${country[field]}" is already used by ${existing}`,
        });
      });
    }
  });

/** Points an issue at the spreadsheet row it came from. Row 1 is the header, so the first country is row 2. */
const describeIssue = (issue: z.core.$ZodIssue, rows: unknown[]): string => {
  const [index, field] = issue.path;

  if (typeof index !== "number") return issue.message;

  const row = rows[index] as Partial<Record<string, string>>;
  const column = field === undefined ? "" : ` ${String(field)}:`;

  return `Row ${index + 2} (${row.alpha_2 || "no alpha_2"})${column} ${issue.message}`;
};

/**
 * Validates every row of the master CSV and casts it into usable country data.
 *
 * @param rows - Rows as parsed from the CSV, where every cell is still a string.
 * @throws If anything is invalid, with every problem listed by spreadsheet row and column.
 */
export const parseCountryRows = (rows: unknown[]): AllCountryFields[] => {
  const result = countriesSchema.safeParse(rows);

  if (!result.success) {
    const problems = result.error.issues.map(
      (issue) => `  - ${describeIssue(issue, rows)}`,
    );

    throw new Error(
      `Found ${problems.length} problem(s) in the country data:\n${problems.join("\n")}`,
    );
  }

  return result.data;
};
