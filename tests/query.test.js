import assert from "node:assert/strict";
import test from "node:test";
import { joinRegistry } from "../src/data.js";
import { search } from "../src/query.js";

const records = joinRegistry(
  [
    {
      product_id: "a",
      medicine_name: "Abilify 15 mg tabletes",
      short_name: "Abilify",
      original_name: "Abilify",
      active_substance: "Aripiprazolum",
      pharmaceutical_form_lv: "Tablete",
      strength_lv: "15 mg",
      product_price_with_vat_eur: "10",
      status: "1",
      authorisation_no: "1",
    },
    {
      product_id: "b",
      medicine_name: "Abacavir/Lamivudine Accord 600 mg/300 mg apvalkotās tabletes",
      short_name: "Abacavir/Lamivudine Accord",
      original_name: "Abacavir/Lamivudine Accord",
      active_substance: "Abacavirum;Lamivudinum",
      pharmaceutical_form_lv: "Apvalkotā tablete",
      strength_lv: "600 mg/300 mg",
      product_price_with_vat_eur: "42.81",
      status: "1",
      authorisation_no: "2",
    },
    {
      product_id: "c",
      medicine_name: "Zāles paraugs",
      short_name: "Zāles",
      original_name: "Zales",
      active_substance: "Exemplum",
      pharmaceutical_form_lv: "Tablete",
      strength_lv: "1 mg",
      product_price_with_vat_eur: "1",
      status: "1",
      authorisation_no: "3",
    },
    {
      product_id: "d",
      medicine_name: "Abiraterone Sandoz",
      short_name: "Abiraterone Sandoz",
      original_name: "Abiraterone Sandoz",
      active_substance: "Abirateronum",
      pharmaceutical_form_lv: "Tablete",
      strength_lv: "500 mg",
      product_price_with_vat_eur: "5",
      status: "1",
      authorisation_no: "4",
    },
    {
      product_id: "e",
      medicine_name: "Zykalor 15 mg tabletes",
      short_name: "Zykalor",
      original_name: "Zykalor",
      active_substance: "Zopiclonum",
      pharmaceutical_form_lv: "Tablete",
      strength_lv: "15 mg",
      product_price_with_vat_eur: "3",
      status: "1",
      authorisation_no: "5",
    },
  ],
  [
    { product_id: "a", stock_status: "1", mah_status: "1" },
    { product_id: "b", stock_status: "1", mah_status: "1" },
    { product_id: "c", stock_status: "1", mah_status: "1" },
    { product_id: "d", stock_status: "0", mah_status: "0" },
    { product_id: "e", stock_status: "1", mah_status: "1" },
  ],
);
const all = { includeUnavailable: true };

test("meklē nosaukumā un vielā, nevis ATĶ vai ražotājā", () => {
  const abilify = search(records, "Abilify", all);
  const lamivudin = search(records, "Lamivudin", all);

  assert.equal(abilify.length, 1);
  assert.match(abilify[0].med_name, /Abilify/);
  assert.equal(lamivudin.length, 1);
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

  assert.deepEqual(folded, ["Zāles paraugs"]);
  assert.deepEqual(folded, upper);
  assert.deepEqual(upper, exact);
  assert.deepEqual(plain, marked);
  assert.equal(plain.length, 1);
});

test("prasa visus vārdus", () => {
  const found = search(records, "abacavir tabletes", all);
  assert.equal(found.length, 1);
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

  assert.deepEqual(names, [
    "Abacavir/Lamivudine Accord 600 mg/300 mg apvalkotās tabletes",
    "Abilify 15 mg tabletes",
    "Zykalor 15 mg tabletes",
    "Zāles paraugs",
  ]);
  assert.equal(available.some((record) => record.med_name_short === "Abiraterone Sandoz"), false);
  assert.equal(withUnavailable.some((record) => record.med_name_short === "Abiraterone Sandoz"), true);
  assert.deepEqual(names, [...names].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0)));
});
