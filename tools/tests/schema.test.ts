import csv from "csvtojson";
import path from "path";

import allCountriesData from "../../data/complete.json";
import { packCountries } from "../packCountries";
import { parseCountryRows } from "../schema";

const MASTER_CSV = path.join(
  import.meta.dir,
  "../../raw_data/master-data-record.csv",
);

const canada = {
  common_reference: "Canada",
  english_clean: "Canada",
  formal_order: "Canada",
  alpha_2: "CA",
  alpha_3: "CAN",
  num_code: "124",
  demonym_male: "Canadian",
  demonym_female: "Canadian",
  gendered_demonym: "FALSE",
  official_languages: "en;fr",
  lang_defacto: "FALSE",
  tld: ".ca",
  flag_emoji: "🇨🇦",
  calling_code: "1",
  continent: "North America",
};

const antarctica = {
  ...canada,
  common_reference: "Antarctica",
  english_clean: "Antarctica",
  formal_order: "Antarctica",
  alpha_2: "AQ",
  alpha_3: "ATA",
  num_code: "10",
  official_languages: "",
  tld: ".aq",
  flag_emoji: "🇦🇶",
  continent: "Antarctica",
};

describe("Master CSV", () => {
  test("Is valid, and data/complete.json was regenerated from it", async () => {
    const countries = parseCountryRows(await csv().fromFile(MASTER_CSV));

    expect(JSON.stringify(countries)).toBe(JSON.stringify(allCountriesData));
  });
});

describe("Cell casting", () => {
  test("Turns spreadsheet strings into numbers, booleans, and lists", () => {
    expect(parseCountryRows([canada])[0]).toEqual({
      ...canada,
      num_code: 124,
      gendered_demonym: false,
      official_languages: ["en", "fr"],
      lang_defacto: false,
      calling_code: ["1"],
    });
  });

  test("FALSE means a country has no calling codes", () => {
    const [country] = parseCountryRows([{ ...canada, calling_code: "FALSE" }]);

    expect(country?.calling_code).toEqual([]);
  });

  test("Antarctica gets a de facto language of English", () => {
    const [country] = parseCountryRows([antarctica]);

    expect(country?.official_languages).toEqual(["en"]);
    expect(country?.lang_defacto).toBe(true);
  });
});

describe("Invalid rows are rejected", () => {
  const invalidCells: [keyof typeof canada, string][] = [
    ["common_reference", "Cañada"],
    ["english_clean", ""],
    ["formal_order", "x".repeat(76)],
    ["alpha_2", "ca"],
    ["alpha_3", "CANA"],
    ["num_code", "12a"],
    ["num_code", "0"],
    ["demonym_male", ""],
    ["gendered_demonym", "TRUE"],
    ["gendered_demonym", "no"],
    ["official_languages", ""],
    ["official_languages", "en,fr"],
    ["official_languages", "en;"],
    ["official_languages", "en;nso"],
    ["lang_defacto", ""],
    ["tld", ".uk"],
    ["tld", "ca"],
    ["flag_emoji", "🇺🇸"],
    ["calling_code", "+1"],
    ["calling_code", ""],
    ["continent", "north america"],
  ];

  for (const [field, value] of invalidCells) {
    test(`${field} of "${value.slice(0, 20)}"`, () => {
      expect(() => parseCountryRows([{ ...canada, [field]: value }])).toThrow(
        `${field}:`,
      );
    });
  }

  test("A missing column", () => {
    const { tld, ...withoutTld } = canada;

    expect(() => parseCountryRows([withoutTld])).toThrow("Row 2 (CA) tld:");
  });

  test("An unknown column", () => {
    expect(() => parseCountryRows([{ ...canada, capital: "Ottawa" }])).toThrow(
      "capital",
    );
  });

  test("A file with no rows", () => {
    expect(() => parseCountryRows([])).toThrow("no country rows");
  });

  test("Two countries sharing a unique value", () => {
    expect(() =>
      parseCountryRows([canada, { ...antarctica, num_code: "124" }]),
    ).toThrow('Row 3 (AQ) num_code: Must be unique, but "124"');
  });

  test("Every problem is listed at once, by spreadsheet row", () => {
    const rows = [
      { ...canada, num_code: "abc" },
      { ...antarctica, continent: "The South Pole", alpha_2: "" },
    ];

    expect(() => parseCountryRows(rows)).toThrow(
      /3 problem[^]*Row 2 \(CA\) num_code[^]*Row 3 \(no alpha_2\) alpha_2[^]*continent/,
    );
  });
});

describe("Packing", () => {
  test("data/columns.ts was regenerated from the current data", async () => {
    const committed = await Bun.file(
      path.join(import.meta.dir, "../../data/columns.ts"),
    ).text();

    // Prettier moves long strings onto their own line after the file is generated.
    const withoutWrapping = (code: string) => code.replace(/=\s+"/g, '= "');

    expect(withoutWrapping(committed)).toBe(
      withoutWrapping(packCountries(allCountriesData)),
    );
  });

  test("Refuses a value that contains the cell delimiter", () => {
    const [country] = parseCountryRows([
      { ...canada, english_clean: "Can|ada" },
    ]);

    expect(() => packCountries([country!])).toThrow('"Can|ada" contains "|"');
  });
});
