import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { PATIENT_FIELDS, isAvailable, parseCsv, toPatientRecord } from "../src/data.js";

const csvText = readFileSync(
  join(dirname(fileURLToPath(import.meta.url)), "..", "zr-search-export.csv"),
  "utf8",
);

test("atdod tikai pacienta laukus", () => {
  const record = toPatientRecord({
    med_name: "Abilify",
    med_name_short: "Abilify",
    med_name_orig: "Abilify",
    substance: "Aripiprazolum",
    med_form: "Tablete",
    med_dosage: "15 mg",
    price_min: "86.25 ",
    price_max: "86.25 ",
    stock_status: "1",
    med_status: "1",
    mah_status: "1",
    info_url: "https://dati.zva.gov.lv/zalu-registrs/info/EU/1/04/276/012",
    atc_code: "N05AX12",
    reg_number: "EU/1/04/276/012",
    mah: "Otsuka Pharmaceutical Netherlands B.V., Nīderlande",
    med_nvd_kzs: "KZS-L1",
    ordination: "Pr.",
  });

  assert.deepEqual(Object.keys(record), [...PATIENT_FIELDS]);
  for (const forbidden of ["atc_code", "reg_number", "mah", "med_nvd_kzs", "ordination"]) {
    assert.equal(Object.hasOwn(record, forbidden), false);
  }
});

test("sadala vielas, cenu un tukšu saiti", () => {
  const [record] = parseCsv(
    [
      "substance;price_min;price_max;info_url",
      '"Abacavirum;Lamivudinum";"42.81 ";42.81;',
    ].join("\n"),
  );

  assert.deepEqual(record.substances, ["Abacavirum", "Lamivudinum"]);
  assert.equal(record.price_min, 42.81);
  assert.equal(record.price_max, 42.81);
  assert.equal(record.info_url, "");
});

test("reālajā failā nav tukšu saišu un pieejamo ir 1515", () => {
  const records = parseCsv(csvText);
  const available = records.filter(isAvailable);
  const sandozLine = csvText.split(/\r?\n/).find((line) => line.startsWith("21-0091;"));
  const stridesLine = csvText.split(/\r?\n/).find((line) => line.startsWith("22-0205;"));
  const sandoz = records.find((record) => record.med_name_short === "Abiraterone Sandoz");
  const strides = records.find((record) => record.med_name_short === "Alfacalcidol Strides Pharma");

  assert.equal(records.length, 1827);
  assert.equal(records.filter((record) => record.info_url === "").length, 0);
  assert.equal(available.length, 1515);
  assert.match(sandozLine, /Abiraterone Sandoz/);
  assert.equal(sandoz.stock_status, "0");
  assert.equal(isAvailable(sandoz), false);
  assert.match(stridesLine, /Alfacalcidol Strides Pharma/);
  assert.equal(strides.mah_status, "2");
  assert.equal(isAvailable(strides), true);
  assert.equal(available.some((record) => record.mah_status !== "1"), true);
});
