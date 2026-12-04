import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { parseCsv } from "../src/data.js";
import { search } from "../src/query.js";

const records = parseCsv(
  readFileSync(join(dirname(fileURLToPath(import.meta.url)), "..", "zr-search-export.csv"), "utf8"),
);
const all = { includeUnavailable: true };

test("meklē nosaukumā un vielā, nevis ATĶ vai ražotājā", () => {
  const abilify = search(records, "Abilify", all);
  const lamivudin = search(records, "Lamivudin", all);

  assert.equal(abilify.length, 1);
  assert.match(abilify[0].med_name, /Abilify/);
  assert.equal(lamivudin.length, 11);
  assert.equal(lamivudin.every((record) => record.substances.some((item) => item.includes("Lamivudinum"))), true);
  assert.deepEqual(search(records, "J05AR02", all), []);
  assert.deepEqual(search(records, "Takeda", all), []);
});

test("vienādo reģistru un latviešu diakritiskās zīmes", () => {
  const folded = search(records, "zales", all).map((record) => record.med_name);
  const upper = search(records, "ZĀLES", all).map((record) => record.med_name);
  const exact = search(records, "zāles", all).map((record) => record.med_name);
  const plain = search(records, "apvalkotas", all).map((record) => record.med_name);
  const marked = search(records, "apvalkotās", all).map((record) => record.med_name);

  assert.deepEqual(folded, upper);
  assert.deepEqual(upper, exact);
  assert.deepEqual(plain, marked);
  assert.equal(plain.length > 0, true);
});

test("prasa visus vārdus", () => {
  const found = search(records, "abacavir tabletes", all);
  assert.equal(found.length > 0, true);
  assert.equal(
    found.every(
      (record) =>
        record.substances.some((item) => item.toLocaleLowerCase("lv").includes("abacavir")) &&
        record.med_name.toLocaleLowerCase("lv").includes("tabletes"),
    ),
    true,
  );
  assert.deepEqual(search(records, "abacavir ibuprofēns", all), []);
});

test("tukšs vaicājums atlasa pieejamās un kārto pēc nosaukuma", () => {
  const available = search(records, "");
  const withUnavailable = search(records, "", all);
  const names = available.map((record) => record.med_name);

  assert.equal(available.length, 1515);
  assert.equal(names[0], "Abacavir/Lamivudine Accord 600 mg/300 mg apvalkotās tabletes");
  assert.equal(names.at(-1), "Zykalor 15 mg tabletes");
  assert.equal(available.some((record) => record.med_name_short === "Abiraterone Sandoz"), false);
  assert.equal(withUnavailable.some((record) => record.med_name_short === "Abiraterone Sandoz"), true);
  assert.deepEqual(names, [...names].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0)));
});
