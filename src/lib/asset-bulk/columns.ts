import type { BulkColumn } from "@/lib/bulk-upload/columns";

// Single source of truth for the bulk-asset spreadsheet — mirrors
// src/lib/student-bulk/columns.ts. `key` matches BulkAssetRow field names.
export const BULK_ASSET_COLUMNS: BulkColumn[] = [
  { key: "tag", header: "Asset Tag", required: true, example: "AST-0001" },
  { key: "name", header: "Name", required: true, example: "Dell OptiPlex Desktop" },
  { key: "category", header: "Category", required: true, example: "Computer" },
  { key: "location", header: "Location", required: false, example: "Computer Lab" },
  { key: "serialNumber", header: "Serial Number", required: false, example: "" },
  { key: "acquisitionDate", header: "Acquisition Date (YYYY-MM-DD)", required: true, example: "2024-04-01" },
  { key: "cost", header: "Cost", required: true, example: "45000" },
  { key: "salvageValue", header: "Salvage Value", required: false, example: "0" },
  { key: "usefulLifeMonths", header: "Useful Life (Months)", required: true, example: "60" },
  { key: "assetAccountName", header: "Fixed Asset Account", required: true, example: "" },
  { key: "depreciationAccountName", header: "Depreciation Account", required: true, example: "" },
  { key: "notes", header: "Notes", required: false, example: "" },
];

export const ASSET_BULK_INSTRUCTIONS = [
  '1. Fill one asset per row on the "Assets" sheet.',
  "2. Required columns: Asset Tag, Name, Category, Acquisition Date, Cost, Useful Life, Fixed Asset Account, Depreciation Account.",
  "3. Copy Fixed Asset Account / Depreciation Account names (or codes) EXACTLY as listed below.",
  "4. These assets are registered for tracking/depreciation only — no acquisition journal entry is posted, since bulk-imported assets are assumed to be already owned.",
  "5. Leave optional cells blank if not applicable. Delete the example row before uploading.",
];
