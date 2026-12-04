// Response shape every bulk-upload validate endpoint returns, shared by the
// generic <BulkUploadDialog />. `Extra` carries feature-specific data the
// dialog doesn't otherwise know about (e.g. Library's missing category
// names) without the shared shell needing to know what it means.

export interface BulkUploadRowResult {
  rowNumber: number;
  valid: boolean;
  errors: Array<{ field: string; message: string }>;
  preview: Record<string, string | null>;
}

export interface BulkUploadValidation<Extra = undefined> {
  rows: BulkUploadRowResult[];
  summary: { total: number; valid: number; invalid: number };
  extra?: Extra;
}
