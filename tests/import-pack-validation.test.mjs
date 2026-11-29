import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { validateImportPack } from "../lib/import-pack-validation.js";

const fixtureText = await readFile(new URL("./fixtures/synthetic-import-pack.json", import.meta.url), "utf8");
const fixture = JSON.parse(fixtureText);

test("accepts a valid synthetic package without retaining source values", () => {
  const result = validateImportPack(fixture);
  assert.equal(result.valid, true);
  assert.equal(result.totalRows, 5);
  assert.equal(result.containsSensitiveData, true);
  assert.deepEqual(result.datasets.map((item) => item.name), ["campaigns", "customers", "transactions"]);
  assert.equal(JSON.stringify(result).includes("Synthetic Customer One"), false);
  assert.equal(JSON.stringify(result).includes("SYNTHETIC-CONTACT-001"), false);
});

test("detects duplicate customer keys without exposing the duplicate value", () => {
  const duplicatePack = {
    version: 1,
    datasets: {
      customers: [
        { phone_normalized: "SYNTHETIC-CONTACT-001" },
        { phone_normalized: "SYNTHETIC-CONTACT-001" }
      ]
    }
  };
  const result = validateImportPack(duplicatePack);
  assert.equal(result.valid, true);
  assert.equal(result.datasets[0].duplicateKeys, 1);
  assert.match(result.warnings[0], /1 kunci unik duplikat/);
  assert.equal(result.warnings.some((warning) => warning.includes("SYNTHETIC-CONTACT-001")), false);
});

test("rejects unknown dataset names", () => {
  const result = validateImportPack({ version: 1, datasets: { private_notes: [] } });
  assert.equal(result.valid, false);
  assert.match(result.errors[0], /Dataset tidak dikenal/);
});

test("rejects non-array datasets and non-object rows", () => {
  const result = validateImportPack({
    version: 1,
    datasets: {
      customers: "not-an-array",
      transactions: [null, "not-an-object"]
    }
  });
  assert.equal(result.valid, false);
  assert.ok(result.errors.some((error) => error.includes("harus berupa array")));
  assert.ok(result.errors.some((error) => error.includes("harus berupa objek")));
});

test("rejects unsupported versions and malformed data-quality notes", () => {
  const result = validateImportPack({ version: 2, datasets: {}, data_quality_notes: "invalid" });
  assert.equal(result.valid, false);
  assert.ok(result.errors.some((error) => error.includes("Versi paket")));
  assert.ok(result.errors.some((error) => error.includes("data_quality_notes")));
});
