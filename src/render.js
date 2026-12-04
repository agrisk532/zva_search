const PRICE_NOTE =
  "Cena ir reģistra cena, nevis pacienta līdzmaksājums pēc kompensācijas.";
const EMPTY_MESSAGE = "Šajā zāļu reģistrā nav atbilstības. Pārbaudiet rakstību.";
const TRADE_NOTE = "Tirdzniecības statuss nav parastais.";
const UNAVAILABLE_NOTE = "Nav pieejams";

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function formatAmount(value) {
  return String(value);
}

export function formatPrice(record) {
  if (record.price_min == null && record.price_max == null) return "—";
  if (record.price_min == null) return `${formatAmount(record.price_max)} eiro`;
  if (record.price_max == null || record.price_min === record.price_max) {
    return `${formatAmount(record.price_min)} eiro`;
  }
  return `${formatAmount(record.price_min)}–${formatAmount(record.price_max)} eiro`;
}

function nameCell(record) {
  const notes = [];
  if (record.mah_status !== "1") notes.push(`<span class="trade-note">${TRADE_NOTE}</span>`);
  if (record.stock_status !== "1" || record.med_status !== "1") {
    notes.push(`<span class="unavailable">${UNAVAILABLE_NOTE}</span>`);
  }
  return `${escapeHtml(record.med_name)}${notes.join(" ")}`;
}

function statusText(code, active, inactive) {
  return code === "1" ? active : inactive;
}

function detailList(record) {
  const items = [
    ["Īsais nosaukums", record.med_name_short],
    ["Oriģinālais nosaukums", record.med_name_orig],
    ["Viela", record.substances.join(", ")],
    ["Forma", record.med_form],
    ["Deva", record.med_dosage],
    ["Cena", formatPrice(record)],
    ["Noliktavā", statusText(record.stock_status, "Ir", "Nav")],
    ["Reģistrācija", statusText(record.med_status, "Aktīva", "Nav aktīva")],
    ["Tirdzniecība", statusText(record.mah_status, "Parasta", "Nav parasta")],
  ];
  const rows = items
    .map(([label, value]) => `<dt>${escapeHtml(label)}</dt><dd>${escapeHtml(value)}</dd>`)
    .join("");
  return `<details><summary>Sīkāk</summary><dl>${rows}</dl></details>`;
}

function cell(label, content) {
  return `<td data-label="${label}">${content}</td>`;
}

function rowHtml(record) {
  return `<tr>${cell("Nosaukums", nameCell(record))}${cell("Viela", escapeHtml(record.substances.join(", ")))}${cell("Forma", escapeHtml(record.med_form))}${cell("Deva", escapeHtml(record.med_dosage))}${cell("Cena", escapeHtml(formatPrice(record)))}${cell("Sīkāk", detailList(record))}</tr>`;
}

export function renderResults(records) {
  const note = `<p class="price-note">${PRICE_NOTE}</p>`;
  if (records.length === 0) {
    return `${note}<p class="empty">${EMPTY_MESSAGE}</p>`;
  }
  const head = ["Nosaukums", "Viela", "Forma", "Deva", "Cena", "Sīkāk"]
    .map((label) => `<th>${label}</th>`)
    .join("");
  return `<p class="count">Atrasts: ${records.length}</p>${note}<table><thead><tr>${head}</tr></thead><tbody>${records.map(rowHtml).join("")}</tbody></table>`;
}
