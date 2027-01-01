import { findCountryByUnique } from "./src/findCountryByUnqiue.js";
import { findAllMatchedCountries } from "./src/findAllMatchedCountries.js";

import { getContactFieldsByAlpha2 } from "./src/getCountryContactData.js";
import { getCountriesByContinent } from "./src/getCountriesByContinent.js";
import { getAllCountries } from "./src/getAllCountries.js";

import { ContinentNames } from "./types/core.js";
import type {
  AllCountryFields,
  ContactCountryFields,
  ContinentTrimmedFields,
} from "./types/core.js";

export {
  findCountryByUnique,
  findAllMatchedCountries,
  getContactFieldsByAlpha2,
  getCountriesByContinent,
  getAllCountries,
  ContinentNames,
};

export type { AllCountryFields, ContactCountryFields, ContinentTrimmedFields };
