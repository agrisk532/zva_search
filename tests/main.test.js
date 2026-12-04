import assert from "node:assert/strict";
import test from "node:test";
import { LOAD_ERROR, LOAD_OK, startApp } from "../src/main.js";

function element() {
  return { disabled: true, checked: false, value: "", textContent: "", innerHTML: "", className: "", addEventListener() {} };
}

function documentWith(parts) {
  return { querySelector(selector) { return parts[selector]; } };
}

test("augšā raksta, ka lejupielāde izdevās", async () => {
  const downloadStatus = element();
  const query = element();
  startApp(documentWith({
    "#download-status": downloadStatus,
    "#query": query,
    "#unavailable": element(),
    "#results": element(),
  }), async () => ({ ok: true, json: async () => [] }));

  await new Promise((resolve) => setTimeout(resolve, 0));
  assert.equal(downloadStatus.textContent, LOAD_OK);
  assert.equal(downloadStatus.className, "download-status ok");
  assert.equal(query.disabled, false);
});

test("augšā raksta, ka lejupielāde neizdevās", async () => {
  const downloadStatus = element();
  const results = element();
  startApp(documentWith({
    "#download-status": downloadStatus,
    "#query": element(),
    "#unavailable": element(),
    "#results": results,
  }), async () => ({ ok: false }));

  await new Promise((resolve) => setTimeout(resolve, 0));
  assert.equal(downloadStatus.textContent, LOAD_ERROR);
  assert.equal(downloadStatus.className, "download-status bad");
  assert.equal(results.textContent, "");
});
