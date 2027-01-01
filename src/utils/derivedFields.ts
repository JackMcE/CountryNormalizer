/** Distance from an uppercase ASCII letter to its Unicode regional indicator symbol ("A" to "🇦"). */
const REGIONAL_INDICATOR_OFFSET = 0x1f1e6 - 65;

/**
 * Builds a country's top-level domain. Every TLD in the data set is a period followed by the alpha-2 code.
 *
 * @example
 * toTld("US"); // ".us"
 */
export const toTld = (alpha2: string): string => `.${alpha2.toLowerCase()}`;

/**
 * Builds a country's flag emoji. Unicode defines these as the alpha-2 code spelled in regional indicator symbols.
 *
 * @example
 * toFlagEmoji("US"); // "🇺🇸"
 */
export const toFlagEmoji = (alpha2: string): string =>
  String.fromCodePoint(
    ...Array.from(
      alpha2,
      (letter) => letter.charCodeAt(0) + REGIONAL_INDICATOR_OFFSET,
    ),
  );
