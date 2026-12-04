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
    .split(";")
    .map((part) => part.trim())
    .filter(Boolean);
}

function priceOf(value) {
  const number = Number(text(value).trim().replace(",", "."));
  return Number.isFinite(number) ? number : null;
}

export function isAvailable(record) {
  return record.stock_status === "1" && record.med_status === "1";
}

export function toPatientRecord(raw) {
  const source = raw ?? {};
  return {
    med_name: text(source.med_name).trim(),
    med_name_short: text(source.med_name_short).trim(),
    med_name_orig: text(source.med_name_orig).trim(),
    substances: substancesOf(source.substance),
    med_form: text(source.med_form).trim(),
    med_dosage: text(source.med_dosage).trim(),
    price_min: priceOf(source.price_min),
    price_max: priceOf(source.price_max),
    stock_status: text(source.stock_status).trim(),
    med_status: text(source.med_status).trim(),
    mah_status: text(source.mah_status).trim(),
    info_url: text(source.info_url).trim(),
  };
}

function parseSemicolon(text) {
  const source = text.replace(/^\uFEFF/, "");
  const rows = [];
  let row = [];
  let cell = "";
  let inQuotes = false;

  for (let i = 0; i < source.length; i += 1) {
    const char = source[i];
    if (inQuotes) {
      if (char === '"') {
        if (source[i + 1] === '"') {
          cell += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        cell += char;
      }
      continue;
    }
    if (char === '"') {
      inQuotes = true;
    } else if (char === ";") {
      row.push(cell);
      cell = "";
    } else if (char === "\n") {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else if (char !== "\r") {
      cell += char;
    }
  }

  if (cell.length > 0 || row.length > 0) {
    row.push(cell);
    rows.push(row);
  }

  return rows.filter((item) => item.some((value) => value !== ""));
}

export function parseCsv(text) {
  const [header, ...body] = parseSemicolon(text);
  if (!header) return [];
  return body.map((cells) => {
    const raw = {};
    header.forEach((name, index) => {
      raw[name] = cells[index] ?? "";
    });
    return toPatientRecord(raw);
  });
}
