import { isAvailable } from "./data.js";

const DIACRITICS = {
  ā: "a",
  č: "c",
  ē: "e",
  ģ: "g",
  ī: "i",
  ķ: "k",
  ļ: "l",
  ņ: "n",
  š: "s",
  ū: "u",
  ž: "z",
};

export function normalize(value) {
  return [...text(value).toLocaleLowerCase("lv")]
    .map((char) => DIACRITICS[char] ?? char)
    .join("");
}

function text(value) {
  return value == null ? "" : String(value);
}

function haystack(record) {
  return [
    record.med_name,
    record.med_name_short,
    record.med_name_orig,
    ...record.substances,
  ].map(normalize);
}

export function search(records, query, { includeUnavailable = false } = {}) {
  const words = normalize(query).split(/\s+/).filter(Boolean);
  const source = includeUnavailable ? records : records.filter(isAvailable);
  const matched = words.length
    ? source.filter((record) => {
        const fields = haystack(record);
        return words.every((word) => fields.some((field) => field.includes(word)));
      })
    : source;
  return [...matched].sort((a, b) => (a.med_name < b.med_name ? -1 : a.med_name > b.med_name ? 1 : 0));
}
