import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import {
  PATIENT_FIELDS,
  PRODUCTS_URL,
  STATUS_URL,
  isAvailable,
  joinRegistry,
  parseMedicines,
  toPatientRecord,
} from "../src/data.js";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

const product = {
  product_id: "00-0005-01",
  medicine_name: "Milgamma 50 mg/250 mikrogrami apvalkotās tabletes",
  short_name: "Milgamma",
  original_name: "Milgamma 50 mg/250 micrograms coated tablets",
  active_substance: "Benfotiaminum, Cyanocobalaminum",
  pharmaceutical_form_lv: "Apvalkotā tablete",
  strength_lv: "50 mg/250 mikrogrami",
  product_strength: "50 mg/250 µg",
  product_price_with_vat_eur: "18.29",
  status: "1",
  authorisation_no: "00-0005",
  atc_code: "A11DB",
  marketing_authorisation_holder: "Wörwag Pharma GmbH & Co.KG, Germany",
};

const status = {
  product_id: "00-0005-01",
  stock_status: "0",
  mah_status: "1",
  stock_wholesalers: "Recipe Plus",
};

test("statusa adrese ir ZVA eksports", () => {
  assert.equal(STATUS_URL, "https://dati.zva.gov.lv/zalu-registrs/export/zr-prd-status.json");
  assert.equal(PRODUCTS_URL, "https://dati.zva.gov.lv/zalu-registrs/export/HumanProducts.json");
  const main = readFileSync(join(root, "src", "main.js"), "utf8");
  assert.equal(main.includes("zr-search-export.csv"), false);
  assert.equal(main.includes("data/medicines.json"), true);
});

test("atdod tikai pacienta laukus un pievieno statusu", () => {
  const record = toPatientRecord(product, status);

  assert.deepEqual(Object.keys(record), [...PATIENT_FIELDS]);
  for (const forbidden of ["atc_code", "product_id", "marketing_authorisation_holder", "stock_wholesalers"]) {
    assert.equal(Object.hasOwn(record, forbidden), false);
  }
  assert.deepEqual(record.substances, ["Benfotiaminum", "Cyanocobalaminum"]);
  assert.equal(record.price_min, 18.29);
  assert.equal(record.price_max, 18.29);
  assert.equal(record.med_dosage, "50 mg/250 mikrogrami · 50 mg/250 µg");
  assert.equal(record.stock_status, "0");
  assert.equal(record.med_status, "1");
  assert.equal(record.mah_status, "1");
  assert.equal(record.info_url, "https://dati.zva.gov.lv/zalu-registrs/info/00-0005");
  assert.equal(isAvailable(record), false);
});

test("savieno statusu pēc produkta un tukšu cenu atstāj tukšu", () => {
  const available = {
    ...product,
    product_id: "00-0003-01",
    medicine_name: "Indometacin Sopharma 100 mg/g ziede",
    product_price_with_vat_eur: "",
    status: "1",
  };
  const records = joinRegistry(
    [product, available],
    [status, { product_id: "00-0003-01", stock_status: "1", mah_status: "2" }],
  );

  assert.equal(records[0].stock_status, "0");
  assert.equal(records[1].stock_status, "1");
  assert.equal(records[1].mah_status, "2");
  assert.equal(records[1].price_min, null);
  assert.equal(isAvailable(records[1]), true);
  assert.deepEqual(parseMedicines(records)[1].substances, records[1].substances);
});
