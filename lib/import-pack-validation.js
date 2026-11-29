const DATASET_NAMES = [
  "campaigns",
  "customers",
  "memberships",
  "leads",
  "transactions",
  "content_metrics",
  "promotions",
  "marketing_cost_records",
  "baseline_metrics"
];

const UNIQUE_FIELDS = {
  campaigns: ["campaign_code"],
  customers: ["phone_normalized"],
  memberships: ["member_code"],
  leads: ["source_record_id"],
  transactions: ["source_record_id"],
  promotions: ["source_record_id"],
  marketing_cost_records: ["source_record_id"]
};

const SENSITIVE_DATASETS = new Set([
  "customers",
  "memberships",
  "leads",
  "transactions"
]);

function isRecord(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function normalizedPart(value) {
  if (value === null || value === undefined) return "";
  return String(value).trim();
}

function uniqueKeyFor(dataset, row) {
  if (dataset === "content_metrics") {
    const parts = ["platform", "account_name", "external_id"].map((field) => normalizedPart(row[field]));
    return parts.every(Boolean) ? parts.join("|") : "";
  }

  if (dataset === "baseline_metrics") {
    const parts = ["metric_code", "period_start", "period_end", "source_file"].map((field) => normalizedPart(row[field]));
    return parts.every(Boolean) ? parts.join("|") : "";
  }

  const fields = UNIQUE_FIELDS[dataset];
  if (!fields) return null;
  return normalizedPart(row[fields[0]]);
}

/**
 * Validates only the package structure and duplicate-key indicators.
 * It never sends, stores, or returns source row values.
 *
 * @param {unknown} value
 */
export function validateImportPack(value) {
  const errors = [];
  const warnings = [];
  const datasets = [];
  const maxRowsPerPack = 50000;

  if (!isRecord(value)) {
    return {
      valid: false,
      errors: ["Isi file harus berupa objek JSON."],
      warnings,
      datasets,
      totalRows: 0,
      dataQualityNotesCount: 0,
      containsSensitiveData: false
    };
  }

  if (value.version !== 1) errors.push("Versi paket tidak didukung; gunakan versi 1.");
  if (!isRecord(value.datasets)) {
    errors.push("Properti datasets harus berupa objek.");
    return {
      valid: false,
      errors,
      warnings,
      datasets,
      totalRows: 0,
      dataQualityNotesCount: 0,
      containsSensitiveData: false
    };
  }

  for (const name of Object.keys(value.datasets)) {
    if (!DATASET_NAMES.includes(name)) errors.push(`Dataset tidak dikenal: ${name}.`);
  }

  let totalRows = 0;
  let containsSensitiveData = false;

  for (const name of DATASET_NAMES) {
    if (!(name in value.datasets)) continue;
    const rows = value.datasets[name];

    if (!Array.isArray(rows)) {
      errors.push(`Dataset ${name} harus berupa array.`);
      continue;
    }

    totalRows += rows.length;
    if (SENSITIVE_DATASETS.has(name) && rows.length > 0) containsSensitiveData = true;

    let invalidRows = 0;
    let missingKeys = 0;
    let duplicateKeys = 0;
    const seen = new Set();

    rows.forEach((row, index) => {
      if (!isRecord(row)) {
        invalidRows += 1;
        if (invalidRows <= 5) errors.push(`Dataset ${name}, baris ${index + 1}: setiap baris harus berupa objek.`);
        return;
      }

      const key = uniqueKeyFor(name, row);
      if (key === null) return;
      if (!key) {
        missingKeys += 1;
        return;
      }
      if (seen.has(key)) duplicateKeys += 1;
      else seen.add(key);
    });

    if (invalidRows > 5) errors.push(`Dataset ${name}: terdapat ${invalidRows} baris dengan struktur tidak valid.`);
    if (missingKeys > 0) warnings.push(`Dataset ${name}: ${missingKeys} baris tidak memiliki kunci unik yang dapat diperiksa.`);
    if (duplicateKeys > 0) warnings.push(`Dataset ${name}: ditemukan ${duplicateKeys} kunci unik duplikat.`);

    datasets.push({ name, rows: rows.length, missingKeys, duplicateKeys, invalidRows });
  }

  if (totalRows > maxRowsPerPack) {
    errors.push(`Paket berisi ${totalRows.toLocaleString("id-ID")} baris; batas validasi lokal adalah ${maxRowsPerPack.toLocaleString("id-ID")} baris.`);
  }

  const notes = value.data_quality_notes;
  if (notes !== undefined && !Array.isArray(notes)) {
    errors.push("data_quality_notes harus berupa array jika disediakan.");
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
    datasets,
    totalRows,
    dataQualityNotesCount: Array.isArray(notes) ? notes.length : 0,
    containsSensitiveData
  };
}
