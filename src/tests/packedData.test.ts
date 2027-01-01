/*
  The package ships data/columns.ts, which is a packed version of data/complete.json.
  These check that every function unpacks it back into exactly the same data, for every country.
*/
import { groupBy, pick, snakeCase } from "lodash";

import allCountriesData from "../../data/complete.json";
import { findAllMatchedCountries } from "../findAllMatchedCountries";
import { findCountryByUnique } from "../findCountryByUnqiue";
import { getAllCountries } from "../getAllCountries";
import { getCountriesByContinent } from "../getCountriesByContinent";
import { getContactFieldsByAlpha2 } from "../getCountryContactData";
import { ContinentNames } from "../../types/core";

// Comparing as JSON also catches fields coming back in a different order, which toEqual() ignores.
const asJson = (value: unknown) => JSON.stringify(value);

describe("Packed data matches complete.json", () => {
  test("getAllCountries() returns every field of every country", () => {
    expect(asJson(getAllCountries())).toBe(asJson(allCountriesData));
  });

  test("getContactFieldsByAlpha2() returns the contact fields of every country", () => {
    for (const country of allCountriesData) {
      expect(asJson(getContactFieldsByAlpha2(country.alpha_2))).toBe(
        asJson(
          pick(country, [
            "tld",
            "flag_emoji",
            "calling_code",
            "official_languages",
            "lang_defacto",
          ]),
        ),
      );
    }
  });

  test("getCountriesByContinent() returns the trimmed fields of every country", () => {
    const expected = groupBy(allCountriesData, (c) => snakeCase(c.continent));

    expect(Object.keys(expected).sort()).toEqual(
      Object.values(ContinentNames).sort(),
    );

    for (const continent of Object.values(ContinentNames)) {
      expect(asJson(getCountriesByContinent(continent))).toBe(
        asJson(
          expected[continent]?.map((country) =>
            pick(country, [
              "english_clean",
              "formal_order",
              "alpha_2",
              "alpha_3",
              "num_code",
              "tld",
              "flag_emoji",
            ]),
          ),
        ),
      );
    }
  });
});

describe("Repeat calls share the same objects", () => {
  test("Lookups return the same object that getAllCountries() lists", () => {
    const canada = findCountryByUnique("CA");

    expect(getAllCountries().find((c) => c.alpha_2 === "CA")).toBe(canada!);
    expect(findAllMatchedCountries("CAN")[0]).toBe(canada!);
  });

  test("Continents and contact fields are only built once", () => {
    expect(getCountriesByContinent(ContinentNames.Asia)).toBe(
      getCountriesByContinent(ContinentNames.Asia),
    );
    expect(getContactFieldsByAlpha2("CA")).toBe(
      getContactFieldsByAlpha2("ca")!,
    );
  });
});

describe("TLD lookups", () => {
  test("Every country can be found by its TLD in any casing", () => {
    for (const { tld, alpha_2 } of allCountriesData) {
      expect(findCountryByUnique(tld)?.alpha_2).toBe(alpha_2);
      expect(findCountryByUnique(tld.toUpperCase())?.alpha_2).toBe(alpha_2);
      expect(findAllMatchedCountries(tld).map((c) => c.alpha_2)).toEqual([
        alpha_2,
      ]);
    }
  });

  test("TLDs that do not belong to a country return nothing", () => {
    for (const tld of [".zz", ".com", ".c", "."]) {
      expect(findAllMatchedCountries(tld)).toEqual([]);
    }
  });
});
