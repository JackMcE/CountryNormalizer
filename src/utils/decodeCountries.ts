import {
  ALPHA_2,
  ALPHA_3,
  CALLING_CODE,
  COMMON_REFERENCE,
  CONTINENT,
  CONTINENT_NAMES,
  DEMONYM_FEMALE,
  DEMONYM_MALE,
  ENGLISH_CLEAN,
  FORMAL_ORDER,
  LANG_DEFACTO,
  NUM_CODE,
  OFFICIAL_LANGUAGES,
} from "../../data/columns.js";
import type {
  AllCountryFields,
  ContactCountryFields,
  ContinentTrimmedFields,
} from "../../types/core.js";
import { CELL_DELIMITER } from "./columnFormat.js";
import { toFlagEmoji, toTld } from "./derivedFields.js";

type CellReader = (row: number) => string;

const readColumn = (packed: string): CellReader => {
  const cells = packed.split(CELL_DELIMITER);

  return (row) => cells[row] ?? "";
};

const readList = (cell: string): string[] => (cell ? cell.split(",") : []);

export const decodeAlpha2s = (): string[] => ALPHA_2.split(CELL_DELIMITER);

/** Returns the continent of a country by its row, e.g. "North America". */
export const readContinents = (): CellReader => {
  const nameAt = readColumn(CONTINENT_NAMES);

  return (row) => nameAt(Number(CONTINENT[row]));
};

/** Builds the contact fields of every country, in row order. */
export const decodeContactFields = (): ContactCountryFields[] => {
  const callingCodeAt = readColumn(CALLING_CODE);
  const languagesAt = readColumn(OFFICIAL_LANGUAGES);

  return decodeAlpha2s().map((alpha2, row) => ({
    tld: toTld(alpha2),
    flag_emoji: toFlagEmoji(alpha2),
    calling_code: readList(callingCodeAt(row)),
    official_languages: readList(languagesAt(row)),
    lang_defacto: LANG_DEFACTO.includes(alpha2),
  }));
};

/** Builds the unique identifier and display fields of every country, in row order. */
export const decodeTrimmedFields = (): ContinentTrimmedFields[] => {
  const alpha3At = readColumn(ALPHA_3);
  const numCodeAt = readColumn(NUM_CODE);
  const englishCleanAt = readColumn(ENGLISH_CLEAN);
  const formalOrderAt = readColumn(FORMAL_ORDER);

  return decodeAlpha2s().map((alpha2, row) => ({
    english_clean: englishCleanAt(row),
    formal_order: formalOrderAt(row) || englishCleanAt(row),
    alpha_2: alpha2,
    alpha_3: alpha3At(row),
    num_code: Number(numCodeAt(row)),
    tld: toTld(alpha2),
    flag_emoji: toFlagEmoji(alpha2),
  }));
};

let allCountries: AllCountryFields[] | undefined;

/**
 * Returns every field of every country.
 * Built on first use and then shared, so the same country is always the same object.
 */
export const loadAllCountries = (): AllCountryFields[] => {
  if (allCountries) return allCountries;

  const contactFields = decodeContactFields();
  const commonReferenceAt = readColumn(COMMON_REFERENCE);
  const demonymMaleAt = readColumn(DEMONYM_MALE);
  const demonymFemaleAt = readColumn(DEMONYM_FEMALE);
  const continentAt = readContinents();

  allCountries = decodeTrimmedFields().map((trimmed, row) => {
    const contact = contactFields[row] as ContactCountryFields;
    const demonymMale = demonymMaleAt(row);
    const demonymFemale = demonymFemaleAt(row) || demonymMale;

    return {
      common_reference: commonReferenceAt(row) || trimmed.english_clean,
      english_clean: trimmed.english_clean,
      formal_order: trimmed.formal_order,
      alpha_2: trimmed.alpha_2,
      alpha_3: trimmed.alpha_3,
      num_code: trimmed.num_code,
      demonym_male: demonymMale,
      demonym_female: demonymFemale,
      gendered_demonym: demonymMale !== demonymFemale,
      official_languages: contact.official_languages,
      lang_defacto: contact.lang_defacto,
      tld: trimmed.tld,
      flag_emoji: trimmed.flag_emoji,
      calling_code: contact.calling_code,
      continent: continentAt(row),
    };
  });

  return allCountries;
};
