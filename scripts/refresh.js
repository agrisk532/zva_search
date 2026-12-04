import { mkdir, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { PRODUCTS_URL, STATUS_URL, joinRegistry } from "../src/data.js";

const target = join(dirname(fileURLToPath(import.meta.url)), "..", "data", "medicines.json");

async function load(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${url} atbildēja ar ${response.status}`);
  return response.json();
}

const [statuses, products] = await Promise.all([load(STATUS_URL), load(PRODUCTS_URL)]);
const records = joinRegistry(products, statuses);
await mkdir(dirname(target), { recursive: true });
await writeFile(target, JSON.stringify(records));
console.log(`${records.length} rindas no ${STATUS_URL}`);
