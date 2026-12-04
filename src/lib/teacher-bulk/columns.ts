// Single source of truth for the bulk-teacher spreadsheet.
export interface BulkColumn {
  key: string;
  header: string;
  required: boolean;
  example: string;
  enumOptions?: string[];
}

export const TEACHER_ROLE_OPTIONS = [
  "teacher",
  "principal",
  "admin",
  "coordinator",
  "viceprincipal",
  "accountant",
  "librarian",
  "director",
  "manager",
];

export const BULK_TEACHER_COLUMNS: BulkColumn[] = [
  { key: "fullname", header: "Full Name", required: true, example: "Hari Sharma" },
  { key: "phone", header: "Phone", required: true, example: "9800000001" },
  { key: "role", header: "Role", required: true, example: "teacher", enumOptions: TEACHER_ROLE_OPTIONS },
  { key: "departmentName", header: "Department", required: false, example: "Mathematics" },
  { key: "email", header: "Email", required: false, example: "hari@example.com" },
  { key: "address", header: "Address", required: false, example: "Kathmandu" },
  { key: "username", header: "Username (optional)", required: false, example: "" },
  { key: "password", header: "Password (optional)", required: false, example: "" },
  { key: "biometricId", header: "Biometric ID", required: false, example: "" },
  { key: "isActive", header: "Is Active (Y/N)", required: false, example: "Y" },
];

/** Map a normalised header back to its column key (tolerant of case/spacing). */
export const headerToKey = (() => {
  const norm = (value: string) => value.trim().toLowerCase().replace(/[^a-z0-9]+/g, "");
  const map = new Map<string, string>();
  for (const col of BULK_TEACHER_COLUMNS) {
    map.set(norm(col.header), col.key);
    map.set(norm(col.key), col.key);
  }
  // alias for legacy header naming
  map.set(norm("department"), "departmentName");
  map.set(norm("department name"), "departmentName");
  return (header: string) => map.get(norm(header));
})();
