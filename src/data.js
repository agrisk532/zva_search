export const STATUS_URL = "https://dati.zva.gov.lv/zalu-registrs/export/zr-prd-status.json";
export const PRODUCTS_URL = "https://dati.zva.gov.lv/zalu-registrs/export/HumanProducts.json";

export const PATIENT_FIELDS = Object.freeze([
  "med_name",
  "med_name_short",
  "med_name_orig",
  "substances",
  "med_form",
  "med_dosage",
  "price_min",
  "price_max",
  "stock_status",
  "med_status",
  "mah_status",
  "info_url",
]);

function text(value) {
  return value == null ? "" : String(value);
}

function substancesOf(value) {
  return text(value)
    .split(/[;,]/)
    .map((part) => part.trim())
    .filter(Boolean);
}

function priceOf(value) {
  const number = Number(text(value).trim().replace(",", "."));
  return Number.isFinite(number) && text(value).trim() !== "" ? number : null;
}

function dosageOf(product) {
  const dose = text(product.strength_lv).trim();
  const pack = text(product.product_strength).trim();
  if (pack && pack !== dose) return dose ? `${dose} · ${pack}` : pack;
  return dose;
}

export function isAvailable(record) {
  return record.stock_status === "1" && record.med_status === "1";
}

export function toPatientRecord(product, status = {}) {
  const price = priceOf(product?.product_price_with_vat_eur);
  const authorisation = text(product?.authorisation_no).trim();
  return {
    med_name: text(product?.medicine_name).trim(),
    med_name_short: text(product?.short_name).trim(),
    med_name_orig: text(product?.original_name).trim(),
    substances: substancesOf(product?.active_substance),
    med_form: text(product?.pharmaceutical_form_lv).trim(),
    med_dosage: dosageOf(product ?? {}),
    price_min: price,
    price_max: price,
    stock_status: text(status.stock_status).trim(),
    med_status: text(product?.status).trim(),
    mah_status: text(status.mah_status).trim(),
    info_url: authorisation ? `https://dati.zva.gov.lv/zalu-registrs/info/${authorisation}` : "",
  };
}

export function joinRegistry(products, statuses) {
  const byId = new Map();
  for (const status of statuses ?? []) {
    if (status?.product_id) byId.set(status.product_id, status);
  }
  return (products ?? []).map((product) => toPatientRecord(product, byId.get(product.product_id)));
}

export function parseMedicines(value) {
  if (!Array.isArray(value)) throw new Error("Zāļu saraksts nav masīvs.");
  return value.map((row) => {
    const source = row ?? {};
    const record = {};
    for (const field of PATIENT_FIELDS) {
      if (field === "substances") {
        record.substances = Array.isArray(source.substances) ? source.substances.map((item) => text(item).trim()).filter(Boolean) : [];
      } else if (field === "price_min" || field === "price_max") {
        record[field] = priceOf(source[field]);
      } else {
        record[field] = text(source[field]).trim();
      }
    }
    return record;
  });
}
