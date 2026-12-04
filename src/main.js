import { parseCsv } from "./data.js";
import { search } from "./query.js";
import { renderResults } from "./render.js";

export const LOAD_ERROR = "Zāļu sarakstu neizdevās ielādēt. Mēģiniet vēlreiz.";

export async function loadMedicines(fetchCsv) {
  const response = await fetchCsv();
  if (!response.ok) throw new Error(LOAD_ERROR);
  return parseCsv(await response.text());
}

export function startApp(doc, fetchCsv) {
  const queryInput = doc.querySelector("#query");
  const unavailable = doc.querySelector("#unavailable");
  const results = doc.querySelector("#results");
  let records = [];
  let ready = false;

  function show() {
    if (!ready) return;
    results.innerHTML = renderResults(
      search(records, queryInput.value, { includeUnavailable: unavailable.checked }),
    );
  }

  queryInput.addEventListener("input", show);
  unavailable.addEventListener("change", show);

  loadMedicines(fetchCsv)
    .then((loaded) => {
      records = loaded;
      ready = true;
      queryInput.disabled = false;
      show();
    })
    .catch(() => {
      results.textContent = LOAD_ERROR;
    });
}

if (typeof document !== "undefined") {
  startApp(document, () => fetch("zr-search-export.csv"));
}
