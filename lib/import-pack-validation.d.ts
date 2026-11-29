export type DatasetName =
  | "campaigns"
  | "customers"
  | "memberships"
  | "leads"
  | "transactions"
  | "content_metrics"
  | "promotions"
  | "marketing_cost_records"
  | "baseline_metrics";

export type DatasetValidation = {
  name: DatasetName;
  rows: number;
  missingKeys: number;
  duplicateKeys: number;
  invalidRows: number;
};

export type ImportPackValidation = {
  valid: boolean;
  errors: string[];
  warnings: string[];
  datasets: DatasetValidation[];
  totalRows: number;
  dataQualityNotesCount: number;
  containsSensitiveData: boolean;
};

export function validateImportPack(value: unknown): ImportPackValidation;
