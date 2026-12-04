import { parseMedicines } from "./data.js";
import { search } from "./query.js";
import { renderResults } from "./render.js";

export const MEDICINES_PATH = "data/medicines.json";
export const LOAD_PENDING = "Dati tiek lejupielādēti.";
export const LOAD_OK = "Dati ir lejupielādēti sekmīgi.";
export const LOAD_ERROR = "Datus neizdevās lejupielādēt.";

export async function loadMedicines(fetchMedicines) {
  const response = await fetchMedicines();
  if (!response.ok) throw new Error(LOAD_ERROR);
  return parseMedicines(await response.json());
}

export function startApp(doc, fetchMedicines) {
  const downloadStatus = doc.querySelector("#download-status");
  const queryInput = doc.querySelector("#query");
  const unavailable = doc.querySelector("#unavailable");
  const results = doc.querySelector("#results");
  let records = [];
  let ready = false;

  function setDownloadStatus(text, state) {
    downloadStatus.textContent = text;
    downloadStatus.className = `download-status ${state}`;
  }

  setDownloadStatus(LOAD_PENDING, "pending");

  function show() {
    if (!ready) return;
    results.innerHTML = renderResults(
      search(records, queryInput.value, { includeUnavailable: unavailable.checked }),
    );
  }

  queryInput.addEventListener("input", show);
  unavailable.addEventListener("change", show);

  loadMedicines(fetchMedicines)
    .then((loaded) => {
      records = loaded;
      ready = true;
      queryInput.disabled = false;
      setDownloadStatus(LOAD_OK, "ok");
      show();
    })
    .catch(() => {
      setDownloadStatus(LOAD_ERROR, "bad");
    });
}

if (typeof document !== "undefined") {
  startApp(document, () => fetch(MEDICINES_PATH));
}
