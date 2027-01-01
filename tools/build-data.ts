import csv from "csvtojson";
import fs from "fs/promises";
import path from "path";

import type { AllCountryFields } from "../types/core";
import { packCountries } from "./packCountries";
import { parseCountryRows } from "./schema";

const BASE_DIR = import.meta.dir; // resolves to /tools/

const MASTER_CSV = path.join(BASE_DIR, "../raw_data/master-data-record.csv");
const BASE_OUTPUT_PATH = path.join(BASE_DIR, "../data/");

/**
 * Pulls in the master data file in CSV form.
 * Validation and casting of spreadsheet cells is all handled by the Zod schema in ./schema.ts.
 */
const getValidatedAndFormattedRaw = async (): Promise<AllCountryFields[]> => {
  console.log(`Master CSV Path: ${MASTER_CSV}`);

  const countries = parseCountryRows(await csv().fromFile(MASTER_CSV));

  console.info(`All ${countries.length} countries validated successfully!`);

  return countries;
};

/**
 * Simply converts the master CSV data file into a usable JSON object.
 * This is for reviewing data changes and for unit tests. It is not shipped in the package.
 */
const writeCompleteDataFile = (allData: AllCountryFields[]): Promise<void> =>
  fs.writeFile(
    path.join(BASE_OUTPUT_PATH, "complete.json"),
    JSON.stringify(allData, null, 2),
    "utf-8",
  );

/**
 * Writes the data that ships in the package, with one tree-shakable export for each column.
 */
const writePackedColumns = (allData: AllCountryFields[]): Promise<void> =>
  fs.writeFile(
    path.join(BASE_OUTPUT_PATH, "columns.ts"),
    packCountries(allData),
    "utf-8",
  );

const main = async (): Promise<void> => {
  console.log("GETTING AND VALIDATING ALL COUNTRIES:");
  const allData = await getValidatedAndFormattedRaw();

  console.log("WRITING ALL COUNTRY DATA FILES...");
  await fs.mkdir(BASE_OUTPUT_PATH, { recursive: true });
  await Promise.all([
    writeCompleteDataFile(allData),
    writePackedColumns(allData),
  ]);
  console.log("Done! Wrote data to:", BASE_OUTPUT_PATH);
};

await main();
