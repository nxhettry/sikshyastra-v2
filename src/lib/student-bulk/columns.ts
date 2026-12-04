// Single source of truth for the bulk-student spreadsheet. Both the template
// generator and the uploaded-file parser read this list, so the column headers
// and their mapping to backend row keys can never drift apart.
//
// `key` matches the field names expected by the backend bulk endpoints
// (see backend `bulkStudentRowSchema`).

export interface BulkColumn {
  key: string;
  header: string;
  required: boolean;
  example: string;
  /** Accepted human labels for enum columns (shown on the Reference sheet). */
  enumOptions?: string[];
}

export const GENDER_OPTIONS = ["male", "female", "other"];

export const CASTE_OPTIONS = [
  "Dalit",
  "Janajati",
  "Brahmin / Chhetri",
  "Madhesi",
  "Muslim",
  "Other",
];

export const DISABILITY_OPTIONS = [
  "None",
  "Physical",
  "Visual",
  "Hearing",
  "Intellectual",
  "Multiple",
];

export const SCHOLARSHIP_OPTIONS = [
  "None",
  "Dalit",
  "Female",
  "Marginalized",
  "Martyr's Child",
  "Merit Based",
];

export const BULK_STUDENT_COLUMNS: BulkColumn[] = [
  { key: "fullname", header: "Full Name", required: true, example: "Sita Sharma" },
  { key: "phone", header: "Phone", required: true, example: "9800000001" },
  { key: "academicYear", header: "Academic Year", required: true, example: "2082" },
  { key: "className", header: "Class", required: true, example: "Grade 1" },
  { key: "sectionName", header: "Section", required: false, example: "A" },
  { key: "batchName", header: "Batch", required: true, example: "2082 Intake" },
  { key: "email", header: "Email", required: false, example: "sita@example.com" },
  { key: "rollNumber", header: "Roll Number", required: false, example: "12" },
  { key: "admissionNumber", header: "Admission Number", required: false, example: "" },
  { key: "dateOfBirth", header: "Date of Birth (YYYY-MM-DD)", required: false, example: "2015-04-12" },
  { key: "gender", header: "Gender", required: false, example: "female", enumOptions: GENDER_OPTIONS },
  { key: "bloodGroup", header: "Blood Group", required: false, example: "A+" },
  { key: "nationality", header: "Nationality", required: false, example: "Nepali" },
  { key: "religion", header: "Religion", required: false, example: "Hindu" },
  { key: "casteEthnicity", header: "Caste / Ethnicity", required: false, example: "Brahmin / Chhetri", enumOptions: CASTE_OPTIONS },
  { key: "motherTongue", header: "Mother Tongue", required: false, example: "Nepali" },
  { key: "disabilityType", header: "Disability Type", required: false, example: "None", enumOptions: DISABILITY_OPTIONS },
  { key: "scholarshipType", header: "Scholarship Type", required: false, example: "None", enumOptions: SCHOLARSHIP_OPTIONS },
  { key: "province", header: "Province", required: false, example: "Bagmati" },
  { key: "district", header: "District", required: false, example: "Kathmandu" },
  { key: "municipality", header: "Municipality", required: false, example: "Kathmandu" },
  { key: "wardNumber", header: "Ward Number", required: false, example: "5" },
  { key: "identificationNumber", header: "Identification Number", required: false, example: "" },
  { key: "previousSchool", header: "Previous School", required: false, example: "" },
  { key: "address", header: "Address", required: false, example: "Baneshwor" },
  { key: "emergencyContactName", header: "Emergency Contact Name", required: false, example: "Ram Sharma" },
  { key: "emergencyContactPhone", header: "Emergency Contact Phone", required: false, example: "9811111111" },
  { key: "emergencyContactRelation", header: "Emergency Contact Relation", required: false, example: "Father" },
  { key: "medicalNotes", header: "Medical Notes", required: false, example: "" },
  { key: "notes", header: "Notes", required: false, example: "" },
  { key: "username", header: "Username (optional)", required: false, example: "" },
  { key: "password", header: "Password (optional)", required: false, example: "" },
];

export type BulkUploadMode = "pending_admission" | "direct_admission";

/** Extra columns only shown/required for the "Direct Admission / Existing Students" mode. */
export const DIRECT_ADMISSION_COLUMNS: BulkColumn[] = [
  {
    key: "admissionDate",
    header: "Admission Date (YYYY-MM-DD, today or earlier — optional)",
    required: false,
    example: "",
  },
  {
    key: "outstandingBalance",
    header: "Current Outstanding Balance (optional)",
    required: false,
    example: "",
  },
];

/** Returns the column list for a given import mode — used by both the template builder and parser. */
export const getBulkColumns = (mode: BulkUploadMode): BulkColumn[] =>
  mode === "direct_admission"
    ? [...BULK_STUDENT_COLUMNS, ...DIRECT_ADMISSION_COLUMNS]
    : BULK_STUDENT_COLUMNS;

const normalizeHeader = (value: string) => value.trim().toLowerCase().replace(/[^a-z0-9]+/g, "");

const buildHeaderToKey = (columns: BulkColumn[]) => {
  const map = new Map<string, string>();
  for (const col of columns) {
    map.set(normalizeHeader(col.header), col.key);
    map.set(normalizeHeader(col.key), col.key);
  }
  return (header: string) => map.get(normalizeHeader(header));
};

/** Map a normalised header back to its column key (tolerant of case/spacing). Pending-admission mode only. */
export const headerToKey = buildHeaderToKey(BULK_STUDENT_COLUMNS);

/** Mode-aware header lookup — includes the direct-admission-only columns when relevant. */
export const getHeaderToKey = (mode: BulkUploadMode) => buildHeaderToKey(getBulkColumns(mode));
