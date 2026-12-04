import assert from "node:assert/strict";
import test from "node:test";
import { formatPrice, renderResults } from "../src/render.js";

const base = {
  med_name: "Abilify",
  med_name_short: "Abilify",
  med_name_orig: "Abilify",
  substances: ["Aripiprazolum"],
  med_form: "Tablete",
  med_dosage: "15 mg",
  price_min: 42.81,
  price_max: 42.81,
  stock_status: "1",
  med_status: "1",
  mah_status: "1",
  info_url: "https://dati.zva.gov.lv/zalu-registrs/info/EU/1/04/276/012",
};

test("tabula rāda CSV laukus un neved uz ZVA", () => {
  const html = renderResults([base]);
  for (const heading of ["Nosaukums", "Viela", "Forma", "Deva", "Cena", "Sīkāk"]) {
    assert.equal(html.includes(heading), true);
  }
  assert.match(html, /Abilify/);
  assert.match(html, /Aripiprazolum/);
  assert.match(html, /Īsais nosaukums/);
  assert.match(html, /Oriģinālais nosaukums/);
  assert.equal(html.includes("<a "), false);
  assert.equal(html.includes("zva.gov.lv"), false);

  const withoutUrl = renderResults([{ ...base, info_url: "" }]);
  assert.match(withoutUrl, /<summary>Sīkāk<\/summary>/);
  assert.equal(withoutUrl.includes("zva.gov.lv"), false);
});

test("vienādu cenu rāda vienu reizi, atšķirīgu kā intervālu", () => {
  const same = formatPrice(base);
  assert.equal(same.split("42.81").length - 1, 1);
  assert.match(same, /eiro/);

  const range = formatPrice({ ...base, med_name: "Agen", price_min: 2.62, price_max: 4.7 });
  assert.match(range, /2\.62/);
  assert.match(range, /4\.7/);
});

test("skaits, tukšais stāvoklis un piezīmes", () => {
  const empty = renderResults([]);
  assert.match(empty, /Šajā kompensējamo zāļu sarakstā nav atbilstības/);
  assert.match(empty, /Pārbaudiet rakstību/);
  assert.match(empty, /Cena ir reģistra cena, nevis pacienta līdzmaksājums pēc kompensācijas/);
  assert.equal(empty.includes("<td"), false);

  const one = renderResults([base]);
  assert.match(one, /<p class="count">Atrasts: 1<\/p>/);
  assert.equal(one.includes("Tirdzniecības statuss nav parastais."), false);

  const trade = renderResults([{ ...base, mah_status: "2" }]);
  assert.match(trade, /Tirdzniecības statuss nav parastais\./);

  const unavailable = renderResults([{ ...base, stock_status: "0" }]);
  assert.match(unavailable, /Nav pieejams/);
});
