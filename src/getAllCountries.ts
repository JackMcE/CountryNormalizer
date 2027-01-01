import type { AllCountryFields } from "../types/core.js";
import { loadAllCountries } from "./utils/decodeCountries.js";

/**
 * Dumps all countries and their data fields to a massive array of objects.
 * This may be helpful for understanding the data shapes, visualizing all the data, or shaping information in ways the package functions/APIs do not support natively.
 *
 * @returns {AllCountryFields[]}
 */
export const getAllCountries = (): AllCountryFields[] => {
  return loadAllCountries();
};
