--
-- PostgreSQL database dump
--

\restrict M7FIcY7ofFqsH3zrzGe2UFdCOimW4bqnw0XCqyTUgg1yeVUpzccewdUKAf4BodB

-- Dumped from database version 17.11
-- Dumped by pg_dump version 17.11

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

--
-- Name: AccountSubType; Type: TYPE; Schema: public; Owner: sikshyastra
--

CREATE TYPE public."AccountSubType" AS ENUM (
    'CURRENT_ASSET',
    'FIXED_ASSET',
    'BANK',
    'CASH',
    'RECEIVABLE',
    'INVENTORY',
    'PREPAID',
    'OTHER_ASSET',
    'CURRENT_LIABILITY',
    'LONG_TERM_LIABILITY',
    'PAYABLE',
    'TAX_PAYABLE',
    'OTHER_LIABILITY',
    'CAPITAL',
    'RETAINED_EARNINGS',
    'DRAWING',
    'OTHER_EQUITY',
    'SALES',
    'SERVICE_INCOME',
    'OTHER_INCOME',
    'DISCOUNT_RECEIVED',
    'COST_OF_GOODS',
    'OPERATING_EXPENSE',
    'ADMINISTRATIVE_EXPENSE',
    'FINANCIAL_EXPENSE',
    'DEPRECIATION',
    'TAX_EXPENSE',
    'OTHER_EXPENSE',
    'DISCOUNT_GIVEN',
    'TAX_RECEIVABLE'
);


ALTER TYPE public."AccountSubType" OWNER TO sikshyastra;

--
-- Name: AccountType; Type: TYPE; Schema: public; Owner: sikshyastra
--

CREATE TYPE public."AccountType" AS ENUM (
    'ASSET',
    'LIABILITY',
    'EQUITY',
    'INCOME',
    'EXPENSE'
);


ALTER TYPE public."AccountType" OWNER TO sikshyastra;

--
-- Name: AssetStatus; Type: TYPE; Schema: public; Owner: sikshyastra
--

CREATE TYPE public."AssetStatus" AS ENUM (
    'ACTIVE',
    'DISPOSED'
);


ALTER TYPE public."AssetStatus" OWNER TO sikshyastra;

--
-- Name: DiscountType; Type: TYPE; Schema: public; Owner: sikshyastra
--

CREATE TYPE public."DiscountType" AS ENUM (
    'PERCENTAGE',
    'FLAT_AMOUNT'
);


ALTER TYPE public."DiscountType" OWNER TO sikshyastra;

--
-- Name: ExpensePaymentMode; Type: TYPE; Schema: public; Owner: sikshyastra
--

CREATE TYPE public."ExpensePaymentMode" AS ENUM (
    'CASH',
    'CREDIT'
);


ALTER TYPE public."ExpensePaymentMode" OWNER TO sikshyastra;

--
-- Name: IemisCasteEthnicity; Type: TYPE; Schema: public; Owner: sikshyastra
--

CREATE TYPE public."IemisCasteEthnicity" AS ENUM (
    'DALIT',
    'JANAJATI',
    'BRAHMIN_CHHETRI',
    'MADHESI',
    'MUSLIM',
    'OTHER'
);


ALTER TYPE public."IemisCasteEthnicity" OWNER TO sikshyastra;

--
-- Name: IemisDisabilityType; Type: TYPE; Schema: public; Owner: sikshyastra
--

CREATE TYPE public."IemisDisabilityType" AS ENUM (
    'NONE',
    'PHYSICAL',
    'VISUAL',
    'HEARING',
    'INTELLECTUAL',
    'MULTIPLE'
);


ALTER TYPE public."IemisDisabilityType" OWNER TO sikshyastra;

--
-- Name: IemisScholarshipType; Type: TYPE; Schema: public; Owner: sikshyastra
--

CREATE TYPE public."IemisScholarshipType" AS ENUM (
    'NONE',
    'DALIT',
    'FEMALE',
    'MARGINALIZED',
    'MARTYR_CHILD',
    'MERIT_BASED'
);


ALTER TYPE public."IemisScholarshipType" OWNER TO sikshyastra;

--
-- Name: InventoryMovementType; Type: TYPE; Schema: public; Owner: sikshyastra
--

CREATE TYPE public."InventoryMovementType" AS ENUM (
    'RECEIPT',
    'ISSUE',
    'ADJUST'
);


ALTER TYPE public."InventoryMovementType" OWNER TO sikshyastra;

--
-- Name: LibraryBookCopyStatus; Type: TYPE; Schema: public; Owner: sikshyastra
--

CREATE TYPE public."LibraryBookCopyStatus" AS ENUM (
    'available',
    'issued',
    'lost',
    'damaged',
    'maintenance'
);


ALTER TYPE public."LibraryBookCopyStatus" OWNER TO sikshyastra;

--
-- Name: LibraryTransactionStatus; Type: TYPE; Schema: public; Owner: sikshyastra
--

CREATE TYPE public."LibraryTransactionStatus" AS ENUM (
    'issued',
    'returned',
    'overdue',
    'lost'
);


ALTER TYPE public."LibraryTransactionStatus" OWNER TO sikshyastra;

--
-- Name: PartyType; Type: TYPE; Schema: public; Owner: sikshyastra
--

CREATE TYPE public."PartyType" AS ENUM (
    'STUDENT',
    'VENDOR',
    'STAFF',
    'OTHER'
);


ALTER TYPE public."PartyType" OWNER TO sikshyastra;

--
-- Name: PurchaseBillLineType; Type: TYPE; Schema: public; Owner: sikshyastra
--

CREATE TYPE public."PurchaseBillLineType" AS ENUM (
    'INVENTORY',
    'EXPENSE'
);


ALTER TYPE public."PurchaseBillLineType" OWNER TO sikshyastra;

--
-- Name: PurchaseBillPaymentMode; Type: TYPE; Schema: public; Owner: sikshyastra
--

CREATE TYPE public."PurchaseBillPaymentMode" AS ENUM (
    'CASH',
    'CREDIT'
);


ALTER TYPE public."PurchaseBillPaymentMode" OWNER TO sikshyastra;

--
-- Name: ScholarshipStatus; Type: TYPE; Schema: public; Owner: sikshyastra
--

CREATE TYPE public."ScholarshipStatus" AS ENUM (
    'ACTIVE',
    'REVOKED',
    'EXPIRED'
);


ALTER TYPE public."ScholarshipStatus" OWNER TO sikshyastra;

--
-- Name: VendorBillType; Type: TYPE; Schema: public; Owner: sikshyastra
--

CREATE TYPE public."VendorBillType" AS ENUM (
    'PURCHASE_BILL',
    'EXPENSE_ENTRY',
    'ADVANCE'
);


ALTER TYPE public."VendorBillType" OWNER TO sikshyastra;

SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: AcademicYear; Type: TABLE; Schema: public; Owner: sikshyastra
--

CREATE TABLE public."AcademicYear" (
    id text NOT NULL,
    title text NOT NULL,
    "englishStartDate" timestamp(3) without time zone NOT NULL,
    "englishEndDate" timestamp(3) without time zone NOT NULL,
    "nepaliStartDate" jsonb NOT NULL,
    "nepaliEndDate" jsonb NOT NULL,
    status text DEFAULT 'upcoming'::text NOT NULL,
    "isDefault" boolean DEFAULT false NOT NULL,
    description text,
    "feeRules" text[] DEFAULT ARRAY[]::text[],
    "admissionStartDate" timestamp(3) without time zone,
    "admissionEndDate" timestamp(3) without time zone,
    "admissionNepaliStartDate" jsonb,
    "admissionNepaliEndDate" jsonb,
    "createdBy" text NOT NULL,
    "updatedBy" text,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL,
    "schoolId" text NOT NULL
);


ALTER TABLE public."AcademicYear" OWNER TO sikshyastra;

--
-- Name: Account; Type: TABLE; Schema: public; Owner: sikshyastra
--

CREATE TABLE public."Account" (
    id text NOT NULL,
    name text NOT NULL,
    "nameNp" text,
    code text NOT NULL,
    type public."AccountType" NOT NULL,
    "subType" public."AccountSubType",
    "parentId" text,
    description text,
    "isSystem" boolean DEFAULT false NOT NULL,
    "isActive" boolean DEFAULT true NOT NULL,
    "isBankAccount" boolean DEFAULT false NOT NULL,
    "bankName" text,
    "bankBranch" text,
    "accountNumber" text,
    "openingDebit" double precision DEFAULT 0 NOT NULL,
    "openingCredit" double precision DEFAULT 0 NOT NULL,
    "openingDate" timestamp(3) without time zone,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL,
    "schoolId" text NOT NULL
);


ALTER TABLE public."Account" OWNER TO sikshyastra;

--
-- Name: AccountingAdmission; Type: TABLE; Schema: public; Owner: sikshyastra
--

CREATE TABLE public."AccountingAdmission" (
    id text NOT NULL,
    "studentUserId" text NOT NULL,
    "classId" text NOT NULL,
    "sectionId" text,
    "batchId" text,
    "academicYear" text NOT NULL,
    "admissionNo" text NOT NULL,
    "admissionDate" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "feeRuleId" text,
    "admissionFee" double precision DEFAULT 0 NOT NULL,
    "totalCharges" double precision DEFAULT 0 NOT NULL,
    "totalDiscounts" double precision DEFAULT 0 NOT NULL,
    "totalPaid" double precision DEFAULT 0 NOT NULL,
    "currentBalance" double precision DEFAULT 0 NOT NULL,
    documents jsonb NOT NULL,
    notes text,
    status text DEFAULT 'active'::text NOT NULL,
    "createdBy" text,
    "updatedBy" text,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL,
    "schoolId" text NOT NULL
);


ALTER TABLE public."AccountingAdmission" OWNER TO sikshyastra;

--
-- Name: AccountingFeeRule; Type: TABLE; Schema: public; Owner: sikshyastra
--

CREATE TABLE public."AccountingFeeRule" (
    id text NOT NULL,
    "classId" text NOT NULL,
    "sectionId" text,
    "batchId" text,
    "academicYear" text,
    "admissionFee" double precision DEFAULT 0 NOT NULL,
    heads jsonb NOT NULL,
    "isActive" boolean DEFAULT true NOT NULL,
    "createdBy" text,
    "updatedBy" text,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL,
    "schoolId" text NOT NULL
);


ALTER TABLE public."AccountingFeeRule" OWNER TO sikshyastra;

--
-- Name: AccountingLedgerEntry; Type: TABLE; Schema: public; Owner: sikshyastra
--

CREATE TABLE public."AccountingLedgerEntry" (
    id text NOT NULL,
    "admissionId" text NOT NULL,
    "studentUserId" text NOT NULL,
    "classId" text NOT NULL,
    "sectionId" text,
    "batchId" text,
    "academicYear" text NOT NULL,
    "entryType" text NOT NULL,
    "headKey" text NOT NULL,
    description text NOT NULL,
    amount double precision NOT NULL,
    "runningBalance" double precision NOT NULL,
    "entryDate" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "receiptId" text,
    metadata jsonb,
    "createdBy" text,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL,
    period text,
    "schoolId" text NOT NULL
);


ALTER TABLE public."AccountingLedgerEntry" OWNER TO sikshyastra;

--
-- Name: AccountingPaymentAllocation; Type: TABLE; Schema: public; Owner: sikshyastra
--

CREATE TABLE public."AccountingPaymentAllocation" (
    id text NOT NULL,
    "admissionId" text NOT NULL,
    "studentUserId" text NOT NULL,
    "paymentEntryId" text NOT NULL,
    period text NOT NULL,
    amount double precision NOT NULL,
    "createdBy" text,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL,
    "schoolId" text NOT NULL
);


ALTER TABLE public."AccountingPaymentAllocation" OWNER TO sikshyastra;

--
-- Name: AccountingReceipt; Type: TABLE; Schema: public; Owner: sikshyastra
--

CREATE TABLE public."AccountingReceipt" (
    id text NOT NULL,
    "receiptNo" text NOT NULL,
    "admissionId" text NOT NULL,
    "studentUserId" text NOT NULL,
    "paymentDate" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "paymentMethod" text DEFAULT 'cash'::text NOT NULL,
    "openingBalance" double precision DEFAULT 0 NOT NULL,
    "totalCharges" double precision DEFAULT 0 NOT NULL,
    "totalDiscounts" double precision DEFAULT 0 NOT NULL,
    "totalPayable" double precision DEFAULT 0 NOT NULL,
    "amountPaid" double precision DEFAULT 0 NOT NULL,
    "closingBalance" double precision DEFAULT 0 NOT NULL,
    "lineItems" jsonb NOT NULL,
    "schoolSnapshot" jsonb NOT NULL,
    notes text,
    "createdBy" text,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL,
    "schoolId" text NOT NULL,
    "glJournalEntryIds" jsonb,
    "isVoided" boolean DEFAULT false NOT NULL,
    "voidReason" text,
    "voidedAt" timestamp(3) without time zone,
    "voidedById" text
);


ALTER TABLE public."AccountingReceipt" OWNER TO sikshyastra;

--
-- Name: AnonymousMessage; Type: TABLE; Schema: public; Owner: sikshyastra
--

CREATE TABLE public."AnonymousMessage" (
    id text NOT NULL,
    content text NOT NULL,
    "isRead" boolean DEFAULT false NOT NULL,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "senderId" text NOT NULL,
    "schoolId" text NOT NULL
);


ALTER TABLE public."AnonymousMessage" OWNER TO sikshyastra;

--
-- Name: AnonymousMessageReply; Type: TABLE; Schema: public; Owner: sikshyastra
--

CREATE TABLE public."AnonymousMessageReply" (
    id text NOT NULL,
    "messageId" text NOT NULL,
    content text NOT NULL,
    "fromStaff" boolean NOT NULL,
    "authorId" text NOT NULL,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "schoolId" text NOT NULL
);


ALTER TABLE public."AnonymousMessageReply" OWNER TO sikshyastra;

--
-- Name: Asset; Type: TABLE; Schema: public; Owner: sikshyastra
--

CREATE TABLE public."Asset" (
    id text NOT NULL,
    "schoolId" text NOT NULL,
    tag text NOT NULL,
    name text NOT NULL,
    category text NOT NULL,
    location text,
    "serialNumber" text,
    "acquisitionDate" timestamp(3) without time zone NOT NULL,
    cost double precision NOT NULL,
    "salvageValue" double precision DEFAULT 0 NOT NULL,
    "usefulLifeMonths" integer NOT NULL,
    notes text,
    "assetAccountId" text NOT NULL,
    "depreciationAccountId" text NOT NULL,
    "acquisitionJournalEntryId" text,
    status public."AssetStatus" DEFAULT 'ACTIVE'::public."AssetStatus" NOT NULL,
    "disposalDate" timestamp(3) without time zone,
    "disposalProceeds" double precision,
    "disposalJournalEntryId" text,
    "createdById" text,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL
);


ALTER TABLE public."Asset" OWNER TO sikshyastra;

--
-- Name: AssetDepreciationEntry; Type: TABLE; Schema: public; Owner: sikshyastra
--

CREATE TABLE public."AssetDepreciationEntry" (
    id text NOT NULL,
    "schoolId" text NOT NULL,
    "assetId" text NOT NULL,
    "periodEnd" timestamp(3) without time zone NOT NULL,
    amount double precision NOT NULL,
    "journalEntryId" text NOT NULL,
    "createdById" text,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


ALTER TABLE public."AssetDepreciationEntry" OWNER TO sikshyastra;

--
-- Name: AttendanceLog; Type: TABLE; Schema: public; Owner: sikshyastra
--

CREATE TABLE public."AttendanceLog" (
    id text NOT NULL,
    "userId" text NOT NULL,
    "biometricId" text NOT NULL,
    "timestamp" timestamp(3) without time zone NOT NULL,
    "deviceId" text,
    status text DEFAULT 'CheckIn'::text NOT NULL,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL,
    "schoolId" text NOT NULL
);


ALTER TABLE public."AttendanceLog" OWNER TO sikshyastra;

--
-- Name: Batch; Type: TABLE; Schema: public; Owner: sikshyastra
--

CREATE TABLE public."Batch" (
    id text NOT NULL,
    name text NOT NULL,
    "academicYearId" text NOT NULL,
    "academicYear" text NOT NULL,
    description text,
    "isActive" boolean DEFAULT true NOT NULL,
    "createdBy" text,
    "updatedBy" text,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL,
    "schoolId" text NOT NULL
);


ALTER TABLE public."Batch" OWNER TO sikshyastra;

--
-- Name: Class; Type: TABLE; Schema: public; Owner: sikshyastra
--

CREATE TABLE public."Class" (
    id text NOT NULL,
    name text NOT NULL,
    grade text NOT NULL,
    "academicYear" text NOT NULL,
    "batchId" text,
    capacity integer DEFAULT 40 NOT NULL,
    "classTeacher" text,
    description text,
    "parentClass" text,
    "isActive" boolean DEFAULT true NOT NULL,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL,
    "schoolId" text NOT NULL
);


ALTER TABLE public."Class" OWNER TO sikshyastra;

--
-- Name: Department; Type: TABLE; Schema: public; Owner: sikshyastra
--

CREATE TABLE public."Department" (
    id text NOT NULL,
    "schoolId" text NOT NULL,
    name text NOT NULL,
    code text,
    description text,
    "headUserId" text,
    "isActive" boolean DEFAULT true NOT NULL,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL
);


ALTER TABLE public."Department" OWNER TO sikshyastra;

--
-- Name: EmailLog; Type: TABLE; Schema: public; Owner: sikshyastra
--

CREATE TABLE public."EmailLog" (
    id text NOT NULL,
    "schoolId" text NOT NULL,
    "toEmail" text NOT NULL,
    subject text NOT NULL,
    category text NOT NULL,
    status text NOT NULL,
    "providerMessageId" text,
    "errorMessage" text,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


ALTER TABLE public."EmailLog" OWNER TO sikshyastra;

--
-- Name: Exam; Type: TABLE; Schema: public; Owner: sikshyastra
--

CREATE TABLE public."Exam" (
    id text NOT NULL,
    title text NOT NULL,
    "academicYear" text NOT NULL,
    "startDate" timestamp(3) without time zone NOT NULL,
    "endDate" timestamp(3) without time zone NOT NULL,
    description text,
    "classSectionIds" text[] DEFAULT ARRAY[]::text[],
    dates text[] DEFAULT ARRAY[]::text[],
    status text DEFAULT 'draft'::text NOT NULL,
    finalized boolean DEFAULT false NOT NULL,
    "finalizedAt" timestamp(3) without time zone,
    "allowEditsAfterFinalize" boolean DEFAULT true NOT NULL,
    "createdBy" text,
    "updatedBy" text,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL,
    "isCompleted" boolean DEFAULT false NOT NULL,
    "completedAt" timestamp(3) without time zone,
    "completedBy" text,
    "resultEntryEnabled" boolean DEFAULT false NOT NULL,
    "resultEntryEnabledAt" timestamp(3) without time zone,
    "resultEntryEnabledBy" text,
    "resultsPublishedAt" timestamp(3) without time zone,
    "resultsLockedAt" timestamp(3) without time zone,
    "schoolId" text NOT NULL
);


ALTER TABLE public."Exam" OWNER TO sikshyastra;

--
-- Name: ExamAuditLog; Type: TABLE; Schema: public; Owner: sikshyastra
--

CREATE TABLE public."ExamAuditLog" (
    id text NOT NULL,
    "examId" text NOT NULL,
    action text NOT NULL,
    actor text NOT NULL,
    metadata jsonb,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "schoolId" text NOT NULL
);


ALTER TABLE public."ExamAuditLog" OWNER TO sikshyastra;

--
-- Name: ExamResult; Type: TABLE; Schema: public; Owner: sikshyastra
--

CREATE TABLE public."ExamResult" (
    id text NOT NULL,
    "examId" text NOT NULL,
    "studentId" text NOT NULL,
    "classSectionId" text NOT NULL,
    "subjectId" text NOT NULL,
    "marksObtained" double precision,
    "fullMarks" double precision,
    "passMarks" double precision,
    grade text,
    remarks text,
    "isAbsent" boolean DEFAULT false NOT NULL,
    "publishedAt" timestamp(3) without time zone,
    "createdBy" text,
    "updatedBy" text,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL,
    "theoryMarks" double precision,
    "practicalMarks" double precision,
    "gradePoint" double precision,
    "attendanceStatus" text,
    "passStatus" text,
    "schoolId" text NOT NULL
);


ALTER TABLE public."ExamResult" OWNER TO sikshyastra;

--
-- Name: ExamResultAssignment; Type: TABLE; Schema: public; Owner: sikshyastra
--

CREATE TABLE public."ExamResultAssignment" (
    id text NOT NULL,
    "examId" text NOT NULL,
    "classSectionId" text NOT NULL,
    "subjectId" text NOT NULL,
    "teacherId" text NOT NULL,
    status text DEFAULT 'Draft'::text NOT NULL,
    "canEditSubmitted" boolean DEFAULT false NOT NULL,
    "submittedAt" timestamp(3) without time zone,
    "reviewedAt" timestamp(3) without time zone,
    "approvedAt" timestamp(3) without time zone,
    "publishedAt" timestamp(3) without time zone,
    "lockedAt" timestamp(3) without time zone,
    "createdBy" text,
    "updatedBy" text,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL,
    "schoolId" text NOT NULL
);


ALTER TABLE public."ExamResultAssignment" OWNER TO sikshyastra;

--
-- Name: ExamSchedule; Type: TABLE; Schema: public; Owner: sikshyastra
--

CREATE TABLE public."ExamSchedule" (
    id text NOT NULL,
    "examId" text NOT NULL,
    "classSectionId" text NOT NULL,
    "examDate" text NOT NULL,
    "subjectId" text,
    "startTime" text,
    "endTime" text,
    room text,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL,
    "schoolId" text NOT NULL
);


ALTER TABLE public."ExamSchedule" OWNER TO sikshyastra;

--
-- Name: ExamVersion; Type: TABLE; Schema: public; Owner: sikshyastra
--

CREATE TABLE public."ExamVersion" (
    id text NOT NULL,
    "examId" text NOT NULL,
    label text NOT NULL,
    status text NOT NULL,
    snapshot jsonb NOT NULL,
    "createdBy" text,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "schoolId" text NOT NULL
);


ALTER TABLE public."ExamVersion" OWNER TO sikshyastra;

--
-- Name: ExpenseEntry; Type: TABLE; Schema: public; Owner: sikshyastra
--

CREATE TABLE public."ExpenseEntry" (
    id text NOT NULL,
    "schoolId" text NOT NULL,
    "entryNumber" text NOT NULL,
    "vendorId" text,
    "entryDate" timestamp(3) without time zone NOT NULL,
    "isVatBill" boolean DEFAULT false NOT NULL,
    "vatRate" double precision DEFAULT 13 NOT NULL,
    "subTotal" double precision NOT NULL,
    "vatAmount" double precision DEFAULT 0 NOT NULL,
    "totalAmount" double precision NOT NULL,
    "paymentMode" public."ExpensePaymentMode" NOT NULL,
    "cashOrBankAccountId" text,
    "payableAccountId" text,
    "vatAccountId" text,
    memo text,
    reference text,
    "journalEntryId" text NOT NULL,
    "createdById" text,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL,
    "attachmentName" text,
    "attachmentSize" integer,
    "attachmentType" text,
    "attachmentUrl" text
);


ALTER TABLE public."ExpenseEntry" OWNER TO sikshyastra;

--
-- Name: ExpenseEntryLine; Type: TABLE; Schema: public; Owner: sikshyastra
--

CREATE TABLE public."ExpenseEntryLine" (
    id text NOT NULL,
    "schoolId" text NOT NULL,
    "expenseEntryId" text NOT NULL,
    "accountId" text NOT NULL,
    description text,
    amount double precision NOT NULL
);


ALTER TABLE public."ExpenseEntryLine" OWNER TO sikshyastra;

--
-- Name: GuardianProfile; Type: TABLE; Schema: public; Owner: sikshyastra
--

CREATE TABLE public."GuardianProfile" (
    id text NOT NULL,
    "linkedUserId" text,
    "fullName" text NOT NULL,
    phone text NOT NULL,
    email text,
    occupation text,
    address text,
    "isActive" boolean DEFAULT true NOT NULL,
    notes text,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL,
    "schoolId" text NOT NULL
);


ALTER TABLE public."GuardianProfile" OWNER TO sikshyastra;

--
-- Name: Homework; Type: TABLE; Schema: public; Owner: sikshyastra
--

CREATE TABLE public."Homework" (
    id text NOT NULL,
    "teacherId" text NOT NULL,
    "classId" text NOT NULL,
    "classLabel" text NOT NULL,
    "sectionId" text,
    "sectionLabel" text,
    "subjectId" text NOT NULL,
    title text NOT NULL,
    description text,
    "assignedDate" timestamp(3) without time zone NOT NULL,
    "dueDate" timestamp(3) without time zone,
    attachments text[] DEFAULT ARRAY[]::text[],
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL,
    "schoolId" text NOT NULL
);


ALTER TABLE public."Homework" OWNER TO sikshyastra;

--
-- Name: InventoryBatch; Type: TABLE; Schema: public; Owner: sikshyastra
--

CREATE TABLE public."InventoryBatch" (
    id text NOT NULL,
    "schoolId" text NOT NULL,
    "itemId" text NOT NULL,
    "batchNumber" text,
    "vendorId" text,
    "quantityReceived" double precision NOT NULL,
    "quantityRemaining" double precision NOT NULL,
    "unitCost" double precision NOT NULL,
    "expiryDate" timestamp(3) without time zone,
    "receivedDate" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


ALTER TABLE public."InventoryBatch" OWNER TO sikshyastra;

--
-- Name: InventoryItem; Type: TABLE; Schema: public; Owner: sikshyastra
--

CREATE TABLE public."InventoryItem" (
    id text NOT NULL,
    code text NOT NULL,
    name text NOT NULL,
    "nameNp" text,
    description text,
    "unitOfMeasure" text,
    "stockAccountId" text NOT NULL,
    "cogsAccountId" text NOT NULL,
    "salesAccountId" text NOT NULL,
    "quantityOnHand" double precision DEFAULT 0 NOT NULL,
    "averageCost" double precision DEFAULT 0 NOT NULL,
    "reorderLevel" double precision,
    "isActive" boolean DEFAULT true NOT NULL,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL,
    "schoolId" text NOT NULL
);


ALTER TABLE public."InventoryItem" OWNER TO sikshyastra;

--
-- Name: InventoryMovement; Type: TABLE; Schema: public; Owner: sikshyastra
--

CREATE TABLE public."InventoryMovement" (
    id text NOT NULL,
    "itemId" text NOT NULL,
    type public."InventoryMovementType" NOT NULL,
    quantity double precision NOT NULL,
    "unitCost" double precision NOT NULL,
    "totalValue" double precision NOT NULL,
    "journalEntryId" text,
    date timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    memo text,
    reference text,
    "createdById" text,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "schoolId" text NOT NULL,
    "batchId" text
);


ALTER TABLE public."InventoryMovement" OWNER TO sikshyastra;

--
-- Name: JournalEntry; Type: TABLE; Schema: public; Owner: sikshyastra
--

CREATE TABLE public."JournalEntry" (
    id text NOT NULL,
    "voucherNumber" text NOT NULL,
    "voucherType" text DEFAULT 'JV'::text NOT NULL,
    date timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    memo text,
    narration text,
    reference text,
    "sourceType" text,
    "sourceId" text,
    "isPosted" boolean DEFAULT true NOT NULL,
    "isReversed" boolean DEFAULT false NOT NULL,
    "reversedById" text,
    "createdById" text,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL,
    "schoolId" text NOT NULL
);


ALTER TABLE public."JournalEntry" OWNER TO sikshyastra;

--
-- Name: JournalLine; Type: TABLE; Schema: public; Owner: sikshyastra
--

CREATE TABLE public."JournalLine" (
    id text NOT NULL,
    "journalEntryId" text NOT NULL,
    "accountId" text NOT NULL,
    debit double precision DEFAULT 0 NOT NULL,
    credit double precision DEFAULT 0 NOT NULL,
    description text,
    "costCenter" text,
    "partyId" text,
    "partyLabel" text,
    "partyType" public."PartyType",
    "schoolId" text NOT NULL
);


ALTER TABLE public."JournalLine" OWNER TO sikshyastra;

--
-- Name: LibraryBook; Type: TABLE; Schema: public; Owner: sikshyastra
--

CREATE TABLE public."LibraryBook" (
    id text NOT NULL,
    title text NOT NULL,
    author text NOT NULL,
    isbn text,
    "categoryId" text NOT NULL,
    description text,
    publisher text,
    "publishedYear" integer,
    "totalPages" integer,
    language text,
    "coverImage" text,
    "totalCopies" integer DEFAULT 0 NOT NULL,
    "availableCopies" integer DEFAULT 0 NOT NULL,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL,
    "schoolId" text NOT NULL
);


ALTER TABLE public."LibraryBook" OWNER TO sikshyastra;

--
-- Name: LibraryBookCopy; Type: TABLE; Schema: public; Owner: sikshyastra
--

CREATE TABLE public."LibraryBookCopy" (
    id text NOT NULL,
    "bookId" text NOT NULL,
    barcode text NOT NULL,
    status public."LibraryBookCopyStatus" DEFAULT 'available'::public."LibraryBookCopyStatus" NOT NULL,
    condition text,
    location text,
    "shelfLocation" text,
    notes text,
    "addedAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL,
    "schoolId" text NOT NULL
);


ALTER TABLE public."LibraryBookCopy" OWNER TO sikshyastra;

--
-- Name: LibraryCategory; Type: TABLE; Schema: public; Owner: sikshyastra
--

CREATE TABLE public."LibraryCategory" (
    id text NOT NULL,
    name text NOT NULL,
    slug text NOT NULL,
    description text,
    "isActive" boolean DEFAULT true NOT NULL,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL,
    "schoolId" text NOT NULL
);


ALTER TABLE public."LibraryCategory" OWNER TO sikshyastra;

--
-- Name: LibrarySettings; Type: TABLE; Schema: public; Owner: sikshyastra
--

CREATE TABLE public."LibrarySettings" (
    id text NOT NULL,
    library jsonb NOT NULL,
    borrowing jsonb NOT NULL,
    fines jsonb NOT NULL,
    notifications jsonb NOT NULL,
    system jsonb NOT NULL,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL,
    "schoolId" text NOT NULL
);


ALTER TABLE public."LibrarySettings" OWNER TO sikshyastra;

--
-- Name: LibraryTransaction; Type: TABLE; Schema: public; Owner: sikshyastra
--

CREATE TABLE public."LibraryTransaction" (
    id text NOT NULL,
    "userId" text NOT NULL,
    "bookId" text NOT NULL,
    "copyBarcode" text NOT NULL,
    "issuedBy" text NOT NULL,
    "receivedBy" text,
    "issueDate" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "dueDate" timestamp(3) without time zone NOT NULL,
    "returnDate" timestamp(3) without time zone,
    status public."LibraryTransactionStatus" DEFAULT 'issued'::public."LibraryTransactionStatus" NOT NULL,
    "fineAmount" double precision DEFAULT 0 NOT NULL,
    "isFinePaid" boolean DEFAULT false NOT NULL,
    "finePaidDate" timestamp(3) without time zone,
    remarks text,
    "issuerNotes" text,
    "returnNotes" text,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL,
    "schoolId" text NOT NULL
);


ALTER TABLE public."LibraryTransaction" OWNER TO sikshyastra;

--
-- Name: Logbook; Type: TABLE; Schema: public; Owner: sikshyastra
--

CREATE TABLE public."Logbook" (
    id text NOT NULL,
    "teacherId" text NOT NULL,
    "scheduleId" text NOT NULL,
    "classId" text NOT NULL,
    "sectionId" text,
    "subjectId" text NOT NULL,
    "sessionDate" timestamp(3) without time zone NOT NULL,
    "startTime" text NOT NULL,
    "endTime" text NOT NULL,
    duration integer NOT NULL,
    unit text NOT NULL,
    "unitLabel" text NOT NULL,
    topic text NOT NULL,
    "topicLabel" text NOT NULL,
    methodology text NOT NULL,
    "methodologyOther" text,
    media text NOT NULL,
    "mediaOther" text,
    description text,
    "studentsPresent" integer,
    "studentsAbsent" integer,
    "roomNumber" text,
    status text DEFAULT 'Submitted'::text NOT NULL,
    "isLateEntry" boolean DEFAULT false NOT NULL,
    "submittedAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    attachments text[] DEFAULT ARRAY[]::text[],
    "homeworkAssigned" text,
    remarks text,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL,
    "schoolId" text NOT NULL
);


ALTER TABLE public."Logbook" OWNER TO sikshyastra;

--
-- Name: MonthlyBillingRun; Type: TABLE; Schema: public; Owner: sikshyastra
--

CREATE TABLE public."MonthlyBillingRun" (
    id text NOT NULL,
    "admissionId" text NOT NULL,
    "studentUserId" text NOT NULL,
    "billingMonth" text NOT NULL,
    status text NOT NULL,
    amount double precision DEFAULT 0 NOT NULL,
    "journalEntryId" text,
    "errorMessage" text,
    "runAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "createdBy" text,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL,
    "schoolId" text NOT NULL
);


ALTER TABLE public."MonthlyBillingRun" OWNER TO sikshyastra;

--
-- Name: Notice; Type: TABLE; Schema: public; Owner: sikshyastra
--

CREATE TABLE public."Notice" (
    id text NOT NULL,
    title text NOT NULL,
    content text,
    type text NOT NULL,
    priority text DEFAULT 'normal'::text NOT NULL,
    "targetAudience" text[] DEFAULT ARRAY[]::text[],
    attachments jsonb NOT NULL,
    links jsonb NOT NULL,
    "createdBy" text NOT NULL,
    "expiresAt" timestamp(3) without time zone,
    "isPinned" boolean DEFAULT false NOT NULL,
    "isActive" boolean DEFAULT true NOT NULL,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL,
    "schoolId" text NOT NULL
);


ALTER TABLE public."Notice" OWNER TO sikshyastra;

--
-- Name: PasswordResetToken; Type: TABLE; Schema: public; Owner: sikshyastra
--

CREATE TABLE public."PasswordResetToken" (
    id text NOT NULL,
    "schoolId" text NOT NULL,
    "userId" text NOT NULL,
    "tokenHash" text NOT NULL,
    "expiresAt" timestamp(3) without time zone NOT NULL,
    "usedAt" timestamp(3) without time zone,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


ALTER TABLE public."PasswordResetToken" OWNER TO sikshyastra;

--
-- Name: PayrollPeriod; Type: TABLE; Schema: public; Owner: sikshyastra
--

CREATE TABLE public."PayrollPeriod" (
    id text NOT NULL,
    "schoolId" text NOT NULL,
    "userId" text NOT NULL,
    "bsYear" integer NOT NULL,
    "bsMonth" integer NOT NULL,
    "grossSalary" double precision NOT NULL,
    tds double precision DEFAULT 0 NOT NULL,
    "employeePf" double precision DEFAULT 0 NOT NULL,
    "employeeSsf" double precision DEFAULT 0 NOT NULL,
    "employerPf" double precision DEFAULT 0 NOT NULL,
    "employerSsf" double precision DEFAULT 0 NOT NULL,
    "netPay" double precision NOT NULL,
    "accruedAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "journalEntryId" text NOT NULL,
    "createdById" text,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


ALTER TABLE public."PayrollPeriod" OWNER TO sikshyastra;

--
-- Name: PlatformAdmin; Type: TABLE; Schema: public; Owner: sikshyastra
--

CREATE TABLE public."PlatformAdmin" (
    id text NOT NULL,
    email text NOT NULL,
    "passwordHash" text NOT NULL,
    fullname text NOT NULL,
    "isActive" boolean DEFAULT true NOT NULL,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL
);


ALTER TABLE public."PlatformAdmin" OWNER TO sikshyastra;

--
-- Name: PromotionBatch; Type: TABLE; Schema: public; Owner: sikshyastra
--

CREATE TABLE public."PromotionBatch" (
    id text NOT NULL,
    "sourceClassId" text,
    "sourceSectionId" text,
    "targetClassId" text,
    "targetSectionId" text,
    "targetBatchId" text,
    "academicYear" text,
    "isGraduation" boolean DEFAULT false NOT NULL,
    "studentCount" integer NOT NULL,
    succeeded integer NOT NULL,
    failed integer NOT NULL,
    skipped integer NOT NULL,
    "rollNumberStrategy" text DEFAULT 'clear'::text NOT NULL,
    reason text,
    payload jsonb NOT NULL,
    results jsonb NOT NULL,
    "runAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "createdBy" text NOT NULL,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "schoolId" text NOT NULL
);


ALTER TABLE public."PromotionBatch" OWNER TO sikshyastra;

--
-- Name: PurchaseBill; Type: TABLE; Schema: public; Owner: sikshyastra
--

CREATE TABLE public."PurchaseBill" (
    id text NOT NULL,
    "schoolId" text NOT NULL,
    "billNumber" text NOT NULL,
    "vendorId" text NOT NULL,
    "billDate" timestamp(3) without time zone NOT NULL,
    "isVatBill" boolean DEFAULT false NOT NULL,
    "vatRate" double precision DEFAULT 13 NOT NULL,
    "subTotal" double precision NOT NULL,
    "vatAmount" double precision DEFAULT 0 NOT NULL,
    "totalAmount" double precision NOT NULL,
    "paymentMode" public."PurchaseBillPaymentMode" NOT NULL,
    "cashOrBankAccountId" text,
    "payableAccountId" text,
    "vatAccountId" text,
    memo text,
    reference text,
    "journalEntryId" text NOT NULL,
    "createdById" text,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL,
    "attachmentName" text,
    "attachmentSize" integer,
    "attachmentType" text,
    "attachmentUrl" text
);


ALTER TABLE public."PurchaseBill" OWNER TO sikshyastra;

--
-- Name: PurchaseBillLine; Type: TABLE; Schema: public; Owner: sikshyastra
--

CREATE TABLE public."PurchaseBillLine" (
    id text NOT NULL,
    "schoolId" text NOT NULL,
    "purchaseBillId" text NOT NULL,
    "lineType" public."PurchaseBillLineType" NOT NULL,
    "itemId" text,
    "accountId" text,
    description text,
    quantity double precision,
    "unitCost" double precision NOT NULL,
    amount double precision NOT NULL,
    "batchNumber" text,
    "expiryDate" timestamp(3) without time zone,
    "movementId" text
);


ALTER TABLE public."PurchaseBillLine" OWNER TO sikshyastra;

--
-- Name: RolePermission; Type: TABLE; Schema: public; Owner: sikshyastra
--

CREATE TABLE public."RolePermission" (
    id text NOT NULL,
    role text NOT NULL,
    permissions text[] DEFAULT ARRAY[]::text[],
    "appAccess" text[] DEFAULT ARRAY[]::text[],
    "updatedBy" text NOT NULL,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL,
    "schoolId" text NOT NULL
);


ALTER TABLE public."RolePermission" OWNER TO sikshyastra;

--
-- Name: Schedule; Type: TABLE; Schema: public; Owner: sikshyastra
--

CREATE TABLE public."Schedule" (
    id text NOT NULL,
    "teacherId" text NOT NULL,
    "academicYear" text,
    semester text,
    "weeklySchedule" jsonb NOT NULL,
    "assignedBy" text NOT NULL,
    "effectiveFrom" timestamp(3) without time zone NOT NULL,
    "effectiveUntil" timestamp(3) without time zone,
    "isActive" boolean DEFAULT true NOT NULL,
    notes text,
    "totalHoursPerWeek" double precision DEFAULT 0,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL,
    "schoolId" text NOT NULL
);


ALTER TABLE public."Schedule" OWNER TO sikshyastra;

--
-- Name: ScholarshipScheme; Type: TABLE; Schema: public; Owner: sikshyastra
--

CREATE TABLE public."ScholarshipScheme" (
    id text NOT NULL,
    name text NOT NULL,
    description text,
    "discountType" public."DiscountType" NOT NULL,
    "discountValue" double precision NOT NULL,
    "targetHeads" text[],
    "isActive" boolean DEFAULT true NOT NULL,
    "createdBy" text,
    "updatedBy" text,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL,
    "schoolId" text NOT NULL
);


ALTER TABLE public."ScholarshipScheme" OWNER TO sikshyastra;

--
-- Name: School; Type: TABLE; Schema: public; Owner: sikshyastra
--

CREATE TABLE public."School" (
    id text NOT NULL,
    slug text NOT NULL,
    "schoolName" text DEFAULT 'Your School Name'::text NOT NULL,
    address text DEFAULT ''::text NOT NULL,
    phone text DEFAULT ''::text NOT NULL,
    email text DEFAULT ''::text NOT NULL,
    pan text DEFAULT ''::text NOT NULL,
    "registrationNo" text DEFAULT ''::text NOT NULL,
    "logoUrl" text DEFAULT ''::text NOT NULL,
    "receiptPrefix" text DEFAULT 'RCT'::text NOT NULL,
    "receiptFooter" text DEFAULT 'Thank you for your payment.'::text NOT NULL,
    "gradingScale" jsonb,
    "isActive" boolean DEFAULT true NOT NULL,
    "updatedBy" text,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL,
    "attendanceDeviceSecretHash" text,
    "attendanceDeviceSecretSetAt" timestamp(3) without time zone,
    city text,
    country text DEFAULT 'Nepal'::text,
    currency text DEFAULT 'NPR'::text NOT NULL,
    "dateFormat" text DEFAULT 'YYYY-MM-DD'::text NOT NULL,
    "establishedYear" integer,
    language text DEFAULT 'en'::text NOT NULL,
    motto text,
    "secondaryPhone" text,
    "shortName" text,
    state text,
    "supportEmail" text,
    timezone text DEFAULT 'Asia/Kathmandu'::text NOT NULL,
    website text,
    "zipCode" text,
    "isPanNumberSetup" boolean DEFAULT false NOT NULL,
    "isRegistrationSetup" boolean DEFAULT false NOT NULL,
    "isSchoolNameSetup" boolean DEFAULT false NOT NULL
);


ALTER TABLE public."School" OWNER TO sikshyastra;

--
-- Name: SchoolFeature; Type: TABLE; Schema: public; Owner: sikshyastra
--

CREATE TABLE public."SchoolFeature" (
    id text NOT NULL,
    "schoolId" text NOT NULL,
    "featureKey" text NOT NULL,
    enabled boolean DEFAULT true NOT NULL,
    "updatedBy" text,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL
);


ALTER TABLE public."SchoolFeature" OWNER TO sikshyastra;

--
-- Name: StaffAttendance; Type: TABLE; Schema: public; Owner: sikshyastra
--

CREATE TABLE public."StaffAttendance" (
    id text NOT NULL,
    "schoolId" text NOT NULL,
    "userId" text NOT NULL,
    date date NOT NULL,
    status text NOT NULL,
    source text NOT NULL,
    "markedByUserId" text,
    "biometricCheckIn" timestamp(3) without time zone,
    "biometricCheckOut" timestamp(3) without time zone,
    note text,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL
);


ALTER TABLE public."StaffAttendance" OWNER TO sikshyastra;

--
-- Name: StaffSalaryProfile; Type: TABLE; Schema: public; Owner: sikshyastra
--

CREATE TABLE public."StaffSalaryProfile" (
    id text NOT NULL,
    "schoolId" text NOT NULL,
    "userId" text NOT NULL,
    "monthlySalary" double precision DEFAULT 0 NOT NULL,
    "monthlyTds" double precision DEFAULT 0 NOT NULL,
    "monthlyEmployeePf" double precision DEFAULT 0 NOT NULL,
    "monthlyEmployeeSsf" double precision DEFAULT 0 NOT NULL,
    "monthlyEmployerPf" double precision DEFAULT 0 NOT NULL,
    "monthlyEmployerSsf" double precision DEFAULT 0 NOT NULL,
    "isActive" boolean DEFAULT true NOT NULL,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL
);


ALTER TABLE public."StaffSalaryProfile" OWNER TO sikshyastra;

--
-- Name: StudentAttendance; Type: TABLE; Schema: public; Owner: sikshyastra
--

CREATE TABLE public."StudentAttendance" (
    id text NOT NULL,
    "schoolId" text NOT NULL,
    "userId" text NOT NULL,
    date date NOT NULL,
    status text NOT NULL,
    source text NOT NULL,
    "markedByUserId" text,
    "biometricCheckIn" timestamp(3) without time zone,
    "biometricCheckOut" timestamp(3) without time zone,
    note text,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL
);


ALTER TABLE public."StudentAttendance" OWNER TO sikshyastra;

--
-- Name: StudentBulkImportBatch; Type: TABLE; Schema: public; Owner: sikshyastra
--

CREATE TABLE public."StudentBulkImportBatch" (
    id text NOT NULL,
    "schoolId" text NOT NULL,
    mode text NOT NULL,
    "contentHash" text NOT NULL,
    status text NOT NULL,
    "totalRows" integer NOT NULL,
    succeeded integer DEFAULT 0 NOT NULL,
    failed integer DEFAULT 0 NOT NULL,
    "createdBy" text NOT NULL,
    "startedAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "completedAt" timestamp(3) without time zone
);


ALTER TABLE public."StudentBulkImportBatch" OWNER TO sikshyastra;

--
-- Name: StudentBulkImportRow; Type: TABLE; Schema: public; Owner: sikshyastra
--

CREATE TABLE public."StudentBulkImportRow" (
    id text NOT NULL,
    "schoolId" text NOT NULL,
    "batchId" text NOT NULL,
    "rowNumber" integer NOT NULL,
    status text NOT NULL,
    "studentUserId" text,
    "admissionId" text,
    "errorMessage" text,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


ALTER TABLE public."StudentBulkImportRow" OWNER TO sikshyastra;

--
-- Name: StudentDocument; Type: TABLE; Schema: public; Owner: sikshyastra
--

CREATE TABLE public."StudentDocument" (
    id text NOT NULL,
    "studentId" text NOT NULL,
    category text NOT NULL,
    name text NOT NULL,
    url text NOT NULL,
    "fileType" text,
    "fileSize" integer,
    description text,
    "uploadedBy" text,
    "uploadedAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL,
    "schoolId" text NOT NULL
);


ALTER TABLE public."StudentDocument" OWNER TO sikshyastra;

--
-- Name: StudentGuardianLink; Type: TABLE; Schema: public; Owner: sikshyastra
--

CREATE TABLE public."StudentGuardianLink" (
    id text NOT NULL,
    "studentId" text NOT NULL,
    "guardianId" text NOT NULL,
    relationship text NOT NULL,
    "isPrimary" boolean DEFAULT false NOT NULL,
    "isEmergencyContact" boolean DEFAULT false NOT NULL,
    "canPickup" boolean DEFAULT true NOT NULL,
    "livesWithStudent" boolean DEFAULT true NOT NULL,
    notes text,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL,
    "schoolId" text NOT NULL
);


ALTER TABLE public."StudentGuardianLink" OWNER TO sikshyastra;

--
-- Name: StudentOptionalSubject; Type: TABLE; Schema: public; Owner: sikshyastra
--

CREATE TABLE public."StudentOptionalSubject" (
    "studentId" text NOT NULL,
    "subjectId" text NOT NULL,
    "academicYear" text NOT NULL,
    "schoolId" text NOT NULL
);


ALTER TABLE public."StudentOptionalSubject" OWNER TO sikshyastra;

--
-- Name: StudentProfile; Type: TABLE; Schema: public; Owner: sikshyastra
--

CREATE TABLE public."StudentProfile" (
    id text NOT NULL,
    "userId" text NOT NULL,
    "admissionNumber" text,
    "rollNumber" text,
    "dateOfBirth" timestamp(3) without time zone,
    gender text,
    "bloodGroup" text,
    nationality text,
    religion text,
    house text,
    "previousSchool" text,
    "identificationNumber" text,
    "admissionDate" timestamp(3) without time zone,
    "joinedOn" timestamp(3) without time zone,
    "exitDate" timestamp(3) without time zone,
    "exitReason" text,
    "academicYear" text,
    "classId" text,
    "sectionId" text,
    "batchId" text,
    status text DEFAULT 'active'::text NOT NULL,
    "medicalNotes" text,
    allergies text[] DEFAULT ARRAY[]::text[],
    medications text[] DEFAULT ARRAY[]::text[],
    "emergencyContactName" text,
    "emergencyContactPhone" text,
    "emergencyContactRelation" text,
    notes text,
    "createdBy" text,
    "updatedBy" text,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL,
    "casteEthnicity" public."IemisCasteEthnicity" DEFAULT 'OTHER'::public."IemisCasteEthnicity" NOT NULL,
    "motherTongue" text DEFAULT 'Nepali'::text,
    "disabilityType" public."IemisDisabilityType" DEFAULT 'NONE'::public."IemisDisabilityType" NOT NULL,
    "hasEcdExperience" boolean DEFAULT false NOT NULL,
    "scholarshipType" public."IemisScholarshipType" DEFAULT 'NONE'::public."IemisScholarshipType" NOT NULL,
    province text,
    district text,
    municipality text,
    "wardNumber" integer,
    "schoolId" text NOT NULL
);


ALTER TABLE public."StudentProfile" OWNER TO sikshyastra;

--
-- Name: StudentScholarship; Type: TABLE; Schema: public; Owner: sikshyastra
--

CREATE TABLE public."StudentScholarship" (
    id text NOT NULL,
    "studentId" text NOT NULL,
    "schemeId" text NOT NULL,
    "validFrom" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "validUntil" timestamp(3) without time zone,
    status public."ScholarshipStatus" DEFAULT 'ACTIVE'::public."ScholarshipStatus" NOT NULL,
    "approvedBy" text NOT NULL,
    remarks text,
    "revokedAt" timestamp(3) without time zone,
    "revokedBy" text,
    "revokeReason" text,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL,
    "schoolId" text NOT NULL
);


ALTER TABLE public."StudentScholarship" OWNER TO sikshyastra;

--
-- Name: StudentTimelineEntry; Type: TABLE; Schema: public; Owner: sikshyastra
--

CREATE TABLE public."StudentTimelineEntry" (
    id text NOT NULL,
    "studentId" text NOT NULL,
    title text NOT NULL,
    description text,
    "entryType" text NOT NULL,
    category text NOT NULL,
    priority text DEFAULT 'normal'::text NOT NULL,
    "occurredAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "visibleToGuardian" boolean DEFAULT true NOT NULL,
    "isConfidential" boolean DEFAULT false NOT NULL,
    metadata jsonb,
    "createdBy" text,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL,
    "schoolId" text NOT NULL
);


ALTER TABLE public."StudentTimelineEntry" OWNER TO sikshyastra;

--
-- Name: Subject; Type: TABLE; Schema: public; Owner: sikshyastra
--

CREATE TABLE public."Subject" (
    id text NOT NULL,
    name text NOT NULL,
    code text NOT NULL,
    "classId" text NOT NULL,
    category text NOT NULL,
    description text,
    credits integer,
    "isCompulsory" boolean DEFAULT true NOT NULL,
    grades text[] DEFAULT ARRAY[]::text[],
    "totalHours" integer,
    "isActive" boolean DEFAULT true NOT NULL,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL,
    "schoolId" text NOT NULL
);


ALTER TABLE public."Subject" OWNER TO sikshyastra;

--
-- Name: Syllabus; Type: TABLE; Schema: public; Owner: sikshyastra
--

CREATE TABLE public."Syllabus" (
    id text NOT NULL,
    "subjectId" text NOT NULL,
    "classId" text NOT NULL,
    "courseTitle" text NOT NULL,
    units jsonb NOT NULL,
    "academicYear" text,
    "isActive" boolean DEFAULT true NOT NULL,
    "createdBy" text,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL,
    "schoolId" text NOT NULL
);


ALTER TABLE public."Syllabus" OWNER TO sikshyastra;

--
-- Name: TransportLocation; Type: TABLE; Schema: public; Owner: sikshyastra
--

CREATE TABLE public."TransportLocation" (
    id text NOT NULL,
    name text NOT NULL,
    "nameNp" text,
    district text,
    description text,
    "isActive" boolean DEFAULT true NOT NULL,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL,
    "schoolId" text NOT NULL
);


ALTER TABLE public."TransportLocation" OWNER TO sikshyastra;

--
-- Name: TransportRoute; Type: TABLE; Schema: public; Owner: sikshyastra
--

CREATE TABLE public."TransportRoute" (
    id text NOT NULL,
    name text NOT NULL,
    code text,
    "startLocationId" text NOT NULL,
    "endLocationId" text NOT NULL,
    description text,
    "distanceKm" double precision,
    "estimatedMinutes" integer,
    "isActive" boolean DEFAULT true NOT NULL,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL,
    "schoolId" text NOT NULL
);


ALTER TABLE public."TransportRoute" OWNER TO sikshyastra;

--
-- Name: TransportRouteFare; Type: TABLE; Schema: public; Owner: sikshyastra
--

CREATE TABLE public."TransportRouteFare" (
    id text NOT NULL,
    "routeId" text NOT NULL,
    "fromStopId" text NOT NULL,
    "toStopId" text NOT NULL,
    "monthlyFare" double precision NOT NULL,
    "oneWayFare" double precision,
    "twoWayFare" double precision,
    notes text,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL,
    period text DEFAULT 'monthly'::text NOT NULL,
    "schoolId" text NOT NULL
);


ALTER TABLE public."TransportRouteFare" OWNER TO sikshyastra;

--
-- Name: TransportRouteStop; Type: TABLE; Schema: public; Owner: sikshyastra
--

CREATE TABLE public."TransportRouteStop" (
    id text NOT NULL,
    "routeId" text NOT NULL,
    "locationId" text NOT NULL,
    sequence integer NOT NULL,
    "pickupTime" text,
    "dropTime" text,
    notes text,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL,
    "schoolId" text NOT NULL
);


ALTER TABLE public."TransportRouteStop" OWNER TO sikshyastra;

--
-- Name: TransportStaff; Type: TABLE; Schema: public; Owner: sikshyastra
--

CREATE TABLE public."TransportStaff" (
    id text NOT NULL,
    "userId" text,
    fullname text NOT NULL,
    phone text NOT NULL,
    role text NOT NULL,
    "licenseNumber" text,
    "licenseExpiry" timestamp(3) without time zone,
    "joinedOn" timestamp(3) without time zone,
    address text,
    "emergencyContact" text,
    notes text,
    "isActive" boolean DEFAULT true NOT NULL,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL,
    "schoolId" text NOT NULL
);


ALTER TABLE public."TransportStaff" OWNER TO sikshyastra;

--
-- Name: TransportStaffAssignment; Type: TABLE; Schema: public; Owner: sikshyastra
--

CREATE TABLE public."TransportStaffAssignment" (
    id text NOT NULL,
    "staffId" text NOT NULL,
    "vehicleId" text NOT NULL,
    role text NOT NULL,
    "assignedFrom" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "assignedTo" timestamp(3) without time zone,
    "isActive" boolean DEFAULT true NOT NULL,
    notes text,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL,
    "schoolId" text NOT NULL
);


ALTER TABLE public."TransportStaffAssignment" OWNER TO sikshyastra;

--
-- Name: TransportSubscription; Type: TABLE; Schema: public; Owner: sikshyastra
--

CREATE TABLE public."TransportSubscription" (
    id text NOT NULL,
    "studentUserId" text NOT NULL,
    "routeId" text NOT NULL,
    "pickupStopId" text NOT NULL,
    "dropStopId" text NOT NULL,
    "monthlyFare" double precision NOT NULL,
    "startDate" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "endDate" timestamp(3) without time zone,
    status text DEFAULT 'active'::text NOT NULL,
    notes text,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL,
    period text DEFAULT 'monthly'::text NOT NULL,
    "lastYearlyBilledYear" integer,
    "schoolId" text NOT NULL
);


ALTER TABLE public."TransportSubscription" OWNER TO sikshyastra;

--
-- Name: TransportVehicle; Type: TABLE; Schema: public; Owner: sikshyastra
--

CREATE TABLE public."TransportVehicle" (
    id text NOT NULL,
    "registrationNo" text NOT NULL,
    nickname text,
    "vehicleType" text NOT NULL,
    "seatCapacity" integer NOT NULL,
    manufacturer text,
    "modelName" text,
    "modelYear" integer,
    color text,
    "bluebookNumber" text,
    "insuranceProvider" text,
    "insuranceExpiry" timestamp(3) without time zone,
    "permitExpiry" timestamp(3) without time zone,
    "pollutionExpiry" timestamp(3) without time zone,
    notes text,
    "isActive" boolean DEFAULT true NOT NULL,
    "routeId" text,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL,
    "schoolId" text NOT NULL
);


ALTER TABLE public."TransportVehicle" OWNER TO sikshyastra;

--
-- Name: User; Type: TABLE; Schema: public; Owner: sikshyastra
--

CREATE TABLE public."User" (
    id text NOT NULL,
    fullname text NOT NULL,
    email text,
    phone text NOT NULL,
    username text,
    password text,
    address text,
    role text NOT NULL,
    "isActive" boolean DEFAULT true NOT NULL,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL,
    "biometricId" text,
    "schoolId" text NOT NULL,
    "departmentId" text,
    "lastPasswordResetAt" timestamp(3) without time zone
);


ALTER TABLE public."User" OWNER TO sikshyastra;

--
-- Name: Vendor; Type: TABLE; Schema: public; Owner: sikshyastra
--

CREATE TABLE public."Vendor" (
    id text NOT NULL,
    "schoolId" text NOT NULL,
    name text NOT NULL,
    "nameNp" text,
    "panVatNumber" text,
    "contactPerson" text,
    phone text,
    email text,
    address text,
    "isActive" boolean DEFAULT true NOT NULL,
    "createdById" text,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL
);


ALTER TABLE public."Vendor" OWNER TO sikshyastra;

--
-- Name: VendorPaymentAllocation; Type: TABLE; Schema: public; Owner: sikshyastra
--

CREATE TABLE public."VendorPaymentAllocation" (
    id text NOT NULL,
    "schoolId" text NOT NULL,
    "vendorId" text NOT NULL,
    "paymentEntryId" text NOT NULL,
    "billType" public."VendorBillType" NOT NULL,
    "purchaseBillId" text,
    "expenseEntryId" text,
    amount double precision NOT NULL,
    "createdById" text,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


ALTER TABLE public."VendorPaymentAllocation" OWNER TO sikshyastra;

--
-- Name: VoucherSequence; Type: TABLE; Schema: public; Owner: sikshyastra
--

CREATE TABLE public."VoucherSequence" (
    id text NOT NULL,
    "schoolId" text NOT NULL,
    prefix text NOT NULL,
    "lastNumber" integer NOT NULL,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL
);


ALTER TABLE public."VoucherSequence" OWNER TO sikshyastra;

--
-- Name: _prisma_migrations; Type: TABLE; Schema: public; Owner: sikshyastra
--

CREATE TABLE public._prisma_migrations (
    id character varying(36) NOT NULL,
    checksum character varying(64) NOT NULL,
    finished_at timestamp with time zone,
    migration_name character varying(255) NOT NULL,
    logs text,
    rolled_back_at timestamp with time zone,
    started_at timestamp with time zone DEFAULT now() NOT NULL,
    applied_steps_count integer DEFAULT 0 NOT NULL
);


ALTER TABLE public._prisma_migrations OWNER TO sikshyastra;

--
-- Data for Name: AcademicYear; Type: TABLE DATA; Schema: public; Owner: sikshyastra
--

COPY public."AcademicYear" (id, title, "englishStartDate", "englishEndDate", "nepaliStartDate", "nepaliEndDate", status, "isDefault", description, "feeRules", "admissionStartDate", "admissionEndDate", "admissionNepaliStartDate", "admissionNepaliEndDate", "createdBy", "updatedBy", "createdAt", "updatedAt", "schoolId") FROM stdin;
fb672600-c15a-4872-a07e-8b24cebea4d4	2083-2084	2026-07-17 00:00:00	2027-07-16 00:00:00	{"day": 1, "year": 2083, "month": 4, "formatted": "2083/04/01"}	{"day": 31, "year": 2084, "month": 3, "formatted": "2084/03/31"}	active	f		{}	\N	\N	\N	\N	b45207c2-7c2c-4014-b09c-a8129886eaad	\N	2026-09-15 02:20:52.715	2026-09-27 15:53:12.791	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
b18aa16f-5cbb-40fc-b425-60be9d6245ba	2082-2083	2025-07-17 00:00:00	2026-07-16 00:00:00	{"day": 1, "year": 2082, "month": 4, "formatted": "2082/04/01"}	{"day": 32, "year": 2083, "month": 3, "formatted": "2083/03/32"}	completed	f		{}	\N	\N	\N	\N	b45207c2-7c2c-4014-b09c-a8129886eaad	\N	2026-09-15 02:20:52.704	2026-09-27 15:53:12.794	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
4e76400f-ae58-4b8a-9f04-a6f9677cbb60	2081-2082	2024-07-16 00:00:00	2025-07-16 00:00:00	{"day": 1, "year": 2081, "month": 4, "formatted": "2081/04/01"}	{"day": 32, "year": 2082, "month": 3, "formatted": "2082/03/32"}	completed	f		{}	\N	\N	\N	\N	b45207c2-7c2c-4014-b09c-a8129886eaad	\N	2026-09-15 02:20:52.722	2026-09-27 15:53:12.794	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
0f6d8d99-6c97-4cc4-b485-3c130fe04645	2083-2084	2026-07-17 00:00:00	2027-07-16 00:00:00	{"day": 1, "year": 2083, "month": 4, "formatted": "2083/04/01"}	{"day": 31, "year": 2084, "month": 3, "formatted": "2084/03/31"}	active	f		{}	\N	\N	\N	\N	16a39e45-0f61-4144-ba80-0e3cb3db751e	\N	2026-09-15 02:18:47.458	2026-09-27 15:24:21.93	80665ddd-74c4-48f7-91d0-975366c42f9a
9d7b0e51-4b38-4d28-9d95-44e44d93ff03	2082-2083	2025-07-17 00:00:00	2026-07-16 00:00:00	{"day": 1, "year": 2082, "month": 4, "formatted": "2082/04/01"}	{"day": 32, "year": 2083, "month": 3, "formatted": "2083/03/32"}	completed	f		{}	\N	\N	\N	\N	16a39e45-0f61-4144-ba80-0e3cb3db751e	\N	2026-09-15 02:18:47.447	2026-09-27 15:24:21.939	80665ddd-74c4-48f7-91d0-975366c42f9a
1cae5e22-b396-4bce-b9d2-a42738a7f7fd	2081-2082	2024-07-16 00:00:00	2025-07-16 00:00:00	{"day": 1, "year": 2081, "month": 4, "formatted": "2081/04/01"}	{"day": 32, "year": 2082, "month": 3, "formatted": "2082/03/32"}	completed	f		{}	\N	\N	\N	\N	16a39e45-0f61-4144-ba80-0e3cb3db751e	\N	2026-09-15 02:18:47.464	2026-09-27 15:24:21.939	80665ddd-74c4-48f7-91d0-975366c42f9a
\.


--
-- Data for Name: Account; Type: TABLE DATA; Schema: public; Owner: sikshyastra
--

COPY public."Account" (id, name, "nameNp", code, type, "subType", "parentId", description, "isSystem", "isActive", "isBankAccount", "bankName", "bankBranch", "accountNumber", "openingDebit", "openingCredit", "openingDate", "createdAt", "updatedAt", "schoolId") FROM stdin;
de1026c7-0501-4692-8fcb-344455b21ce7	Assets	सम्पत्ति	1000	ASSET	\N	\N	\N	t	t	f	\N	\N	\N	0	0	\N	2026-09-08 11:56:40.176	2026-09-08 11:56:40.176	80665ddd-74c4-48f7-91d0-975366c42f9a
b1aedd52-54c7-443e-92d4-01fcab9cba7c	Current Assets	चालु सम्पत्ति	1100	ASSET	CURRENT_ASSET	de1026c7-0501-4692-8fcb-344455b21ce7	\N	t	t	f	\N	\N	\N	0	0	\N	2026-09-08 11:56:40.182	2026-09-08 11:56:40.182	80665ddd-74c4-48f7-91d0-975366c42f9a
c7385e02-1a1a-41bb-b903-d6e55ee18240	Cash	नगद	1110	ASSET	CASH	b1aedd52-54c7-443e-92d4-01fcab9cba7c	\N	t	t	f	\N	\N	\N	0	0	\N	2026-09-08 11:56:40.186	2026-09-08 11:56:40.186	80665ddd-74c4-48f7-91d0-975366c42f9a
4b7bb0c1-0652-4f30-8975-2c4af0ec0a4e	Cash in Hand	हातमा नगद	1111	ASSET	CASH	c7385e02-1a1a-41bb-b903-d6e55ee18240	\N	f	t	f	\N	\N	\N	0	0	\N	2026-09-08 11:56:40.192	2026-09-08 11:56:40.192	80665ddd-74c4-48f7-91d0-975366c42f9a
3b85a647-f16b-432e-8638-f2a81ff05791	Petty Cash	सानो खर्च नगद	1112	ASSET	CASH	c7385e02-1a1a-41bb-b903-d6e55ee18240	\N	f	t	f	\N	\N	\N	0	0	\N	2026-09-08 11:56:40.194	2026-09-08 11:56:40.194	80665ddd-74c4-48f7-91d0-975366c42f9a
fe67a2c3-37ca-4c50-ae19-74529c42db04	Bank Accounts	बैंक खाता	1120	ASSET	BANK	b1aedd52-54c7-443e-92d4-01fcab9cba7c	\N	t	t	f	\N	\N	\N	0	0	\N	2026-09-08 11:56:40.199	2026-09-08 11:56:40.199	80665ddd-74c4-48f7-91d0-975366c42f9a
b07636c9-0647-4626-a28f-6a5e93479cc6	Main Bank Account	मुख्य बैंक खाता	1121	ASSET	BANK	fe67a2c3-37ca-4c50-ae19-74529c42db04	\N	f	t	f	\N	\N	\N	0	0	\N	2026-09-08 11:56:40.208	2026-09-08 11:56:40.208	80665ddd-74c4-48f7-91d0-975366c42f9a
47198e92-ee9c-4d55-8d86-bb020648bef0	Accounts Receivable	प्राप्य खाता	1130	ASSET	RECEIVABLE	b1aedd52-54c7-443e-92d4-01fcab9cba7c	\N	t	t	f	\N	\N	\N	0	0	\N	2026-09-08 11:56:40.216	2026-09-08 11:56:40.216	80665ddd-74c4-48f7-91d0-975366c42f9a
bc1cea49-0e3d-44e5-8db5-2289ca217dac	Student Fees Receivable	विद्यार्थी शुल्क प्राप्य	1131	ASSET	RECEIVABLE	47198e92-ee9c-4d55-8d86-bb020648bef0	\N	t	t	f	\N	\N	\N	0	0	\N	2026-09-08 11:56:40.218	2026-09-08 11:56:40.218	80665ddd-74c4-48f7-91d0-975366c42f9a
e422ca52-3c44-4590-9252-d6add6d73e83	Staff Advances	कर्मचारी अग्रिम	1132	ASSET	RECEIVABLE	47198e92-ee9c-4d55-8d86-bb020648bef0	\N	f	t	f	\N	\N	\N	0	0	\N	2026-09-08 11:56:40.224	2026-09-08 11:56:40.224	80665ddd-74c4-48f7-91d0-975366c42f9a
119ec3ec-ab83-46cc-84bc-d241ca1dbc9f	Inventory	मौज्दात	1140	ASSET	INVENTORY	b1aedd52-54c7-443e-92d4-01fcab9cba7c	\N	t	t	f	\N	\N	\N	0	0	\N	2026-09-08 11:56:40.228	2026-09-08 11:56:40.228	80665ddd-74c4-48f7-91d0-975366c42f9a
94a1dfa1-86b4-431f-bd15-7ea0d631512c	Uniforms & Apparel — Stock	पोशाक मौज्दात	1141	ASSET	INVENTORY	119ec3ec-ab83-46cc-84bc-d241ca1dbc9f	\N	f	t	f	\N	\N	\N	0	0	\N	2026-09-08 11:56:40.232	2026-09-08 11:56:40.232	80665ddd-74c4-48f7-91d0-975366c42f9a
ed2635d8-3008-485b-83dd-0159e8d0c9d6	Books & Stationery — Stock	पुस्तक तथा स्टेशनरी मौज्दात	1142	ASSET	INVENTORY	119ec3ec-ab83-46cc-84bc-d241ca1dbc9f	\N	f	t	f	\N	\N	\N	0	0	\N	2026-09-08 11:56:40.234	2026-09-08 11:56:40.234	80665ddd-74c4-48f7-91d0-975366c42f9a
5c59463b-4321-4f03-b05b-b8593c4cbd07	Other Saleable Items — Stock	अन्य बिक्री योग्य सामान मौज्दात	1143	ASSET	INVENTORY	119ec3ec-ab83-46cc-84bc-d241ca1dbc9f	\N	f	t	f	\N	\N	\N	0	0	\N	2026-09-08 11:56:40.236	2026-09-08 11:56:40.236	80665ddd-74c4-48f7-91d0-975366c42f9a
74490aaa-3dac-4d0f-903d-3a1e1f6afdf9	Prepaid Expenses	पूर्वभुक्तानी खर्च	1150	ASSET	PREPAID	b1aedd52-54c7-443e-92d4-01fcab9cba7c	\N	f	t	f	\N	\N	\N	0	0	\N	2026-09-08 11:56:40.239	2026-09-08 11:56:40.239	80665ddd-74c4-48f7-91d0-975366c42f9a
c17ec33a-7fc6-466c-93dd-a886f8f819de	Fixed Assets	स्थिर सम्पत्ति	1200	ASSET	FIXED_ASSET	de1026c7-0501-4692-8fcb-344455b21ce7	\N	t	t	f	\N	\N	\N	0	0	\N	2026-09-08 11:56:40.242	2026-09-08 11:56:40.242	80665ddd-74c4-48f7-91d0-975366c42f9a
94eaf723-a815-407d-af27-fb0f61f7a8bc	Land	जग्गा	1210	ASSET	FIXED_ASSET	c17ec33a-7fc6-466c-93dd-a886f8f819de	\N	f	t	f	\N	\N	\N	0	0	\N	2026-09-08 11:56:40.245	2026-09-08 11:56:40.245	80665ddd-74c4-48f7-91d0-975366c42f9a
b149a7e1-32fd-42e4-9b49-b198572f5e3a	Building	भवन	1220	ASSET	FIXED_ASSET	c17ec33a-7fc6-466c-93dd-a886f8f819de	\N	f	t	f	\N	\N	\N	0	0	\N	2026-09-08 11:56:40.248	2026-09-08 11:56:40.248	80665ddd-74c4-48f7-91d0-975366c42f9a
451e1b5c-2701-462a-a92f-1877ffad4040	Furniture & Fixtures	फर्निचर तथा फिक्स्चर	1230	ASSET	FIXED_ASSET	c17ec33a-7fc6-466c-93dd-a886f8f819de	\N	f	t	f	\N	\N	\N	0	0	\N	2026-09-08 11:56:40.249	2026-09-08 11:56:40.249	80665ddd-74c4-48f7-91d0-975366c42f9a
b757fe6c-65ef-4023-876a-0aa9fd205ddf	Vehicles (School Bus)	सवारी साधन (स्कुल बस)	1240	ASSET	FIXED_ASSET	c17ec33a-7fc6-466c-93dd-a886f8f819de	\N	f	t	f	\N	\N	\N	0	0	\N	2026-09-08 11:56:40.251	2026-09-08 11:56:40.251	80665ddd-74c4-48f7-91d0-975366c42f9a
1d75f318-6925-4649-8406-ebfee75619a1	Computer & Lab Equipment	कम्प्युटर तथा प्रयोगशाला उपकरण	1250	ASSET	FIXED_ASSET	c17ec33a-7fc6-466c-93dd-a886f8f819de	\N	f	t	f	\N	\N	\N	0	0	\N	2026-09-08 11:56:40.254	2026-09-08 11:56:40.254	80665ddd-74c4-48f7-91d0-975366c42f9a
c6bce358-5cec-4bd2-af53-6400ca002d84	Library Books	पुस्तकालयका पुस्तक	1260	ASSET	FIXED_ASSET	c17ec33a-7fc6-466c-93dd-a886f8f819de	\N	f	t	f	\N	\N	\N	0	0	\N	2026-09-08 11:56:40.256	2026-09-08 11:56:40.256	80665ddd-74c4-48f7-91d0-975366c42f9a
da4dc687-f460-4a6c-babd-44ad3478b5b2	Accumulated Depreciation	संचित मूल्यह्रास	1290	ASSET	FIXED_ASSET	c17ec33a-7fc6-466c-93dd-a886f8f819de	\N	t	t	f	\N	\N	\N	0	0	\N	2026-09-08 11:56:40.26	2026-09-08 11:56:40.26	80665ddd-74c4-48f7-91d0-975366c42f9a
fa01ac69-46eb-4675-bd46-c4ab037edddb	Liabilities	दायित्व	2000	LIABILITY	\N	\N	\N	t	t	f	\N	\N	\N	0	0	\N	2026-09-08 11:56:40.266	2026-09-08 11:56:40.266	80665ddd-74c4-48f7-91d0-975366c42f9a
78418d7f-221d-46ad-ba04-9cf9164eba95	Current Liabilities	चालु दायित्व	2100	LIABILITY	CURRENT_LIABILITY	fa01ac69-46eb-4675-bd46-c4ab037edddb	\N	t	t	f	\N	\N	\N	0	0	\N	2026-09-08 11:56:40.272	2026-09-08 11:56:40.272	80665ddd-74c4-48f7-91d0-975366c42f9a
eb6c0394-e15f-4667-8db3-0afef4b263c0	Accounts Payable	भुक्तानी योग्य खाता	2110	LIABILITY	PAYABLE	78418d7f-221d-46ad-ba04-9cf9164eba95	\N	t	t	f	\N	\N	\N	0	0	\N	2026-09-08 11:56:40.279	2026-09-08 11:56:40.279	80665ddd-74c4-48f7-91d0-975366c42f9a
b303d64e-4238-4486-b71f-830478c50510	Fees Received in Advance	अग्रिम प्राप्त शुल्क	2120	LIABILITY	PAYABLE	78418d7f-221d-46ad-ba04-9cf9164eba95	\N	t	t	f	\N	\N	\N	0	0	\N	2026-09-08 11:56:40.283	2026-09-08 11:56:40.283	80665ddd-74c4-48f7-91d0-975366c42f9a
567a1187-ea55-482b-a634-8b96775e3e1c	Salary Payable	भुक्तानी योग्य तलब	2130	LIABILITY	PAYABLE	78418d7f-221d-46ad-ba04-9cf9164eba95	\N	t	t	f	\N	\N	\N	0	0	\N	2026-09-08 11:56:40.286	2026-09-08 11:56:40.286	80665ddd-74c4-48f7-91d0-975366c42f9a
6b0c207b-a44c-4205-b20b-8ad936d9bfa6	TDS Payable	भुक्तानी योग्य टिडिएस	2140	LIABILITY	TAX_PAYABLE	78418d7f-221d-46ad-ba04-9cf9164eba95	\N	t	t	f	\N	\N	\N	0	0	\N	2026-09-08 11:56:40.289	2026-09-08 11:56:40.289	80665ddd-74c4-48f7-91d0-975366c42f9a
dc11afeb-53e0-4543-bf87-a1554c0cb1a3	SSF Payable	भुक्तानी योग्य सामाजिक सुरक्षा कोष	2170	LIABILITY	PAYABLE	78418d7f-221d-46ad-ba04-9cf9164eba95	\N	t	t	f	\N	\N	\N	0	0	\N	2026-09-08 11:56:40.291	2026-09-08 11:56:40.291	80665ddd-74c4-48f7-91d0-975366c42f9a
9a8dec64-c1f1-4fd1-b671-b17f345123e3	Provident Fund Payable	भुक्तानी योग्य भविष्य निधि	2180	LIABILITY	PAYABLE	78418d7f-221d-46ad-ba04-9cf9164eba95	\N	t	t	f	\N	\N	\N	0	0	\N	2026-09-08 11:56:40.294	2026-09-08 11:56:40.294	80665ddd-74c4-48f7-91d0-975366c42f9a
5e112eb8-dfee-44f2-b331-3d815845a80f	Long Term Liabilities	दीर्घकालीन दायित्व	2200	LIABILITY	LONG_TERM_LIABILITY	fa01ac69-46eb-4675-bd46-c4ab037edddb	\N	t	t	f	\N	\N	\N	0	0	\N	2026-09-08 11:56:40.298	2026-09-08 11:56:40.298	80665ddd-74c4-48f7-91d0-975366c42f9a
38acedc1-00d2-4dc5-b4be-20651a25cd9c	Bank Loan	बैंक ऋण	2210	LIABILITY	LONG_TERM_LIABILITY	5e112eb8-dfee-44f2-b331-3d815845a80f	\N	f	t	f	\N	\N	\N	0	0	\N	2026-09-08 11:56:40.305	2026-09-08 11:56:40.305	80665ddd-74c4-48f7-91d0-975366c42f9a
32d54fec-c3b1-490c-84af-13aa9fc605bf	Equity	पूँजी	3000	EQUITY	\N	\N	\N	t	t	f	\N	\N	\N	0	0	\N	2026-09-08 11:56:40.312	2026-09-08 11:56:40.312	80665ddd-74c4-48f7-91d0-975366c42f9a
e5e1fc81-132e-468f-9e68-3c4ceae7db67	Capital	पूँजी	3100	EQUITY	CAPITAL	32d54fec-c3b1-490c-84af-13aa9fc605bf	\N	t	t	f	\N	\N	\N	0	0	\N	2026-09-08 11:56:40.316	2026-09-08 11:56:40.316	80665ddd-74c4-48f7-91d0-975366c42f9a
9a8ca602-2e9f-4270-b949-79699f1fd866	Owner's Capital	मालिकको पूँजी	3110	EQUITY	CAPITAL	e5e1fc81-132e-468f-9e68-3c4ceae7db67	\N	f	t	f	\N	\N	\N	0	0	\N	2026-09-08 11:56:40.32	2026-09-08 11:56:40.32	80665ddd-74c4-48f7-91d0-975366c42f9a
9d2b7f8d-8170-4658-bb5d-6886fd487005	Retained Earnings	संचित आम्दानी	3200	EQUITY	RETAINED_EARNINGS	32d54fec-c3b1-490c-84af-13aa9fc605bf	\N	t	t	f	\N	\N	\N	0	0	\N	2026-09-08 11:56:40.324	2026-09-08 11:56:40.324	80665ddd-74c4-48f7-91d0-975366c42f9a
8c48e990-69dd-4de6-ad17-f084e6f05fe4	Current Year Surplus/Deficit	चालु वर्ष नाफा/नोक्सान	3400	EQUITY	RETAINED_EARNINGS	32d54fec-c3b1-490c-84af-13aa9fc605bf	\N	t	t	f	\N	\N	\N	0	0	\N	2026-09-08 11:56:40.327	2026-09-08 11:56:40.327	80665ddd-74c4-48f7-91d0-975366c42f9a
ff5b27b9-b033-47d3-a477-34af99d46d4c	Income	आम्दानी	4000	INCOME	\N	\N	\N	t	t	f	\N	\N	\N	0	0	\N	2026-09-08 11:56:40.33	2026-09-08 11:56:40.33	80665ddd-74c4-48f7-91d0-975366c42f9a
2cbbe49c-b5fc-4d46-a1a3-0d33310e31de	Fee Income	शुल्क आम्दानी	4100	INCOME	SERVICE_INCOME	ff5b27b9-b033-47d3-a477-34af99d46d4c	\N	t	t	f	\N	\N	\N	0	0	\N	2026-09-08 11:56:40.333	2026-09-08 11:56:40.333	80665ddd-74c4-48f7-91d0-975366c42f9a
df1fea48-bf7d-43f0-afcd-ed5c4b293d75	Tuition Fees	ट्युशन शुल्क	4110	INCOME	SERVICE_INCOME	2cbbe49c-b5fc-4d46-a1a3-0d33310e31de	\N	t	t	f	\N	\N	\N	0	0	\N	2026-09-08 11:56:40.336	2026-09-08 11:56:40.336	80665ddd-74c4-48f7-91d0-975366c42f9a
08ba2710-d7e7-4b9a-ba4d-53943e23bd91	Admission Fees	भर्ना शुल्क	4120	INCOME	SERVICE_INCOME	2cbbe49c-b5fc-4d46-a1a3-0d33310e31de	\N	t	t	f	\N	\N	\N	0	0	\N	2026-09-08 11:56:40.338	2026-09-08 11:56:40.338	80665ddd-74c4-48f7-91d0-975366c42f9a
71b9d15a-1b38-4de6-bc3a-d188d9f0c7b5	Examination Fees	परीक्षा शुल्क	4130	INCOME	SERVICE_INCOME	2cbbe49c-b5fc-4d46-a1a3-0d33310e31de	\N	f	t	f	\N	\N	\N	0	0	\N	2026-09-08 11:56:40.343	2026-09-08 11:56:40.343	80665ddd-74c4-48f7-91d0-975366c42f9a
91042ee8-69e2-4c57-969b-04401db3b8ea	Transport Fees	यातायात शुल्क	4140	INCOME	SERVICE_INCOME	2cbbe49c-b5fc-4d46-a1a3-0d33310e31de	\N	f	t	f	\N	\N	\N	0	0	\N	2026-09-08 11:56:40.346	2026-09-08 11:56:40.346	80665ddd-74c4-48f7-91d0-975366c42f9a
978204ed-3c11-4425-af71-0c4cccbc63fa	Hostel Fees	छात्रावास शुल्क	4150	INCOME	SERVICE_INCOME	2cbbe49c-b5fc-4d46-a1a3-0d33310e31de	\N	f	t	f	\N	\N	\N	0	0	\N	2026-09-08 11:56:40.348	2026-09-08 11:56:40.348	80665ddd-74c4-48f7-91d0-975366c42f9a
26d7f6be-d9a4-4dfa-92fd-68363dccb8df	Library Fees	पुस्तकालय शुल्क	4160	INCOME	SERVICE_INCOME	2cbbe49c-b5fc-4d46-a1a3-0d33310e31de	\N	f	t	f	\N	\N	\N	0	0	\N	2026-09-08 11:56:40.354	2026-09-08 11:56:40.354	80665ddd-74c4-48f7-91d0-975366c42f9a
7a238301-15cf-42b2-90c9-a5059a32758d	Activity/Sports Fees	क्रियाकलाप शुल्क	4170	INCOME	SERVICE_INCOME	2cbbe49c-b5fc-4d46-a1a3-0d33310e31de	\N	f	t	f	\N	\N	\N	0	0	\N	2026-09-08 11:56:40.355	2026-09-08 11:56:40.355	80665ddd-74c4-48f7-91d0-975366c42f9a
851abc81-6913-42b2-a1fe-95463c050a19	ID Card / Uniform Fees	पहिचान पत्र / पोशाक शुल्क	4180	INCOME	SERVICE_INCOME	2cbbe49c-b5fc-4d46-a1a3-0d33310e31de	\N	f	t	f	\N	\N	\N	0	0	\N	2026-09-08 11:56:40.358	2026-09-08 11:56:40.358	80665ddd-74c4-48f7-91d0-975366c42f9a
7c7783cc-8c76-4944-8551-7bedc3784d2f	Library Fines Income	पुस्तकालय जरिवाना आम्दानी	4190	INCOME	SERVICE_INCOME	2cbbe49c-b5fc-4d46-a1a3-0d33310e31de	\N	f	t	f	\N	\N	\N	0	0	\N	2026-09-08 11:56:40.361	2026-09-08 11:56:40.361	80665ddd-74c4-48f7-91d0-975366c42f9a
56114f56-4975-46ad-a747-7b233ec96436	Merchandise Sales	सामान बिक्री	4200	INCOME	SALES	ff5b27b9-b033-47d3-a477-34af99d46d4c	\N	t	t	f	\N	\N	\N	0	0	\N	2026-09-08 11:56:40.366	2026-09-08 11:56:40.366	80665ddd-74c4-48f7-91d0-975366c42f9a
f0eddcf6-1bd2-4539-a43d-0b221a7ed6e2	Uniform Sales	पोशाक बिक्री	4210	INCOME	SALES	56114f56-4975-46ad-a747-7b233ec96436	\N	f	t	f	\N	\N	\N	0	0	\N	2026-09-08 11:56:40.368	2026-09-08 11:56:40.368	80665ddd-74c4-48f7-91d0-975366c42f9a
fd2390c9-142e-4154-bfa8-111e427cc2fd	Book & Stationery Sales	पुस्तक तथा स्टेशनरी बिक्री	4220	INCOME	SALES	56114f56-4975-46ad-a747-7b233ec96436	\N	f	t	f	\N	\N	\N	0	0	\N	2026-09-08 11:56:40.371	2026-09-08 11:56:40.371	80665ddd-74c4-48f7-91d0-975366c42f9a
8476263a-6466-453f-89a8-20d3f730dee7	Other Merchandise Sales	अन्य सामान बिक्री	4230	INCOME	SALES	56114f56-4975-46ad-a747-7b233ec96436	\N	f	t	f	\N	\N	\N	0	0	\N	2026-09-08 11:56:40.373	2026-09-08 11:56:40.373	80665ddd-74c4-48f7-91d0-975366c42f9a
9ae0c10a-9253-452d-b10c-b4d2ec4bde4d	Discount Received	प्राप्त छुट	4300	INCOME	DISCOUNT_RECEIVED	ff5b27b9-b033-47d3-a477-34af99d46d4c	\N	f	t	f	\N	\N	\N	0	0	\N	2026-09-08 11:56:40.375	2026-09-08 11:56:40.375	80665ddd-74c4-48f7-91d0-975366c42f9a
6b99ed0c-3d9b-44c5-be25-92045d1399db	Other Income	अन्य आम्दानी	4400	INCOME	OTHER_INCOME	ff5b27b9-b033-47d3-a477-34af99d46d4c	\N	f	t	f	\N	\N	\N	0	0	\N	2026-09-08 11:56:40.378	2026-09-08 11:56:40.378	80665ddd-74c4-48f7-91d0-975366c42f9a
0c0475e6-bc2b-4b7c-b73d-f5f0de7a9465	Interest Income	ब्याज आम्दानी	4410	INCOME	OTHER_INCOME	6b99ed0c-3d9b-44c5-be25-92045d1399db	\N	f	t	f	\N	\N	\N	0	0	\N	2026-09-08 11:56:40.38	2026-09-08 11:56:40.38	80665ddd-74c4-48f7-91d0-975366c42f9a
e177fb8b-cfd2-4b8a-8e6d-1d5798d030e5	Donations Received	प्राप्त सहायता	4420	INCOME	OTHER_INCOME	6b99ed0c-3d9b-44c5-be25-92045d1399db	\N	f	t	f	\N	\N	\N	0	0	\N	2026-09-08 11:56:40.382	2026-09-08 11:56:40.382	80665ddd-74c4-48f7-91d0-975366c42f9a
1c81bcdb-2a50-402b-9e34-e1a919ff200f	Rental Income	भाडा आम्दानी	4430	INCOME	OTHER_INCOME	6b99ed0c-3d9b-44c5-be25-92045d1399db	\N	f	t	f	\N	\N	\N	0	0	\N	2026-09-08 11:56:40.384	2026-09-08 11:56:40.384	80665ddd-74c4-48f7-91d0-975366c42f9a
1cf464bb-1a7c-419d-9077-9d964a3685fd	Tuition Discounts & Scholarships	ट्युशन छुट तथा छात्रवृत्ति	4500	INCOME	DISCOUNT_GIVEN	ff5b27b9-b033-47d3-a477-34af99d46d4c	\N	t	t	f	\N	\N	\N	0	0	\N	2026-09-08 11:56:40.386	2026-09-08 11:56:40.386	80665ddd-74c4-48f7-91d0-975366c42f9a
eb22ee55-5168-4ed0-91eb-d6daf5d2dce1	Refunds & Adjustments	फिर्ता तथा समायोजन	4600	INCOME	DISCOUNT_GIVEN	ff5b27b9-b033-47d3-a477-34af99d46d4c	\N	t	t	f	\N	\N	\N	0	0	\N	2026-09-08 11:56:40.388	2026-09-08 11:56:40.388	80665ddd-74c4-48f7-91d0-975366c42f9a
e75ad237-17e3-48ba-a133-5e11a7d230ca	Expenses	खर्च	5000	EXPENSE	\N	\N	\N	t	t	f	\N	\N	\N	0	0	\N	2026-09-08 11:56:40.391	2026-09-08 11:56:40.391	80665ddd-74c4-48f7-91d0-975366c42f9a
ed779ce3-0b6b-4a40-bca1-d7f008bd49c5	Cost of Goods Sold	बेचेको सामानको लागत	5100	EXPENSE	COST_OF_GOODS	e75ad237-17e3-48ba-a133-5e11a7d230ca	\N	t	t	f	\N	\N	\N	0	0	\N	2026-09-08 11:56:40.394	2026-09-08 11:56:40.394	80665ddd-74c4-48f7-91d0-975366c42f9a
4c7e985b-2c20-4e8f-874d-e1cd21d83ca9	Cost of Uniforms Sold	बेचेको पोशाकको लागत	5110	EXPENSE	COST_OF_GOODS	ed779ce3-0b6b-4a40-bca1-d7f008bd49c5	\N	f	t	f	\N	\N	\N	0	0	\N	2026-09-08 11:56:40.397	2026-09-08 11:56:40.397	80665ddd-74c4-48f7-91d0-975366c42f9a
bd174a90-92ea-417f-a0ca-7b2f47f78477	Cost of Books & Stationery Sold	बेचेको पुस्तक तथा स्टेशनरीको लागत	5120	EXPENSE	COST_OF_GOODS	ed779ce3-0b6b-4a40-bca1-d7f008bd49c5	\N	f	t	f	\N	\N	\N	0	0	\N	2026-09-08 11:56:40.399	2026-09-08 11:56:40.399	80665ddd-74c4-48f7-91d0-975366c42f9a
3e290265-114c-49af-9c4b-90f330dc71e6	Cost of Other Items Sold	बेचेको अन्य सामानको लागत	5130	EXPENSE	COST_OF_GOODS	ed779ce3-0b6b-4a40-bca1-d7f008bd49c5	\N	f	t	f	\N	\N	\N	0	0	\N	2026-09-08 11:56:40.401	2026-09-08 11:56:40.401	80665ddd-74c4-48f7-91d0-975366c42f9a
607ca6c4-869a-4d42-9214-d5078abe0e0f	Operating Expenses	सञ्चालन खर्च	5200	EXPENSE	OPERATING_EXPENSE	e75ad237-17e3-48ba-a133-5e11a7d230ca	\N	t	t	f	\N	\N	\N	0	0	\N	2026-09-08 11:56:40.403	2026-09-08 11:56:40.403	80665ddd-74c4-48f7-91d0-975366c42f9a
4ce00c77-3653-43ec-aa31-f4d0aeec27b7	Salaries & Wages	तलब तथा ज्याला	5210	EXPENSE	OPERATING_EXPENSE	607ca6c4-869a-4d42-9214-d5078abe0e0f	\N	t	t	f	\N	\N	\N	0	0	\N	2026-09-08 11:56:40.405	2026-09-08 11:56:40.405	80665ddd-74c4-48f7-91d0-975366c42f9a
b6116bc5-fff6-4113-80d7-9e4da8543ab7	Teacher Salary	शिक्षक तलब	5211	EXPENSE	OPERATING_EXPENSE	4ce00c77-3653-43ec-aa31-f4d0aeec27b7	\N	f	t	f	\N	\N	\N	0	0	\N	2026-09-08 11:56:40.408	2026-09-08 11:56:40.408	80665ddd-74c4-48f7-91d0-975366c42f9a
dd78ad9b-3811-4781-9d28-6ced3caba701	Non-teaching Staff Salary	अशिक्षक कर्मचारी तलब	5212	EXPENSE	OPERATING_EXPENSE	4ce00c77-3653-43ec-aa31-f4d0aeec27b7	\N	f	t	f	\N	\N	\N	0	0	\N	2026-09-08 11:56:40.41	2026-09-08 11:56:40.41	80665ddd-74c4-48f7-91d0-975366c42f9a
9015f26e-8441-4853-9cc9-c9e4f32b2ea6	Bonus & Allowances	बोनस तथा भत्ता	5213	EXPENSE	OPERATING_EXPENSE	4ce00c77-3653-43ec-aa31-f4d0aeec27b7	\N	f	t	f	\N	\N	\N	0	0	\N	2026-09-08 11:56:40.412	2026-09-08 11:56:40.412	80665ddd-74c4-48f7-91d0-975366c42f9a
6a73f2c7-e937-40bc-b423-466785a32779	SSF Contribution	सामाजिक सुरक्षा योगदान	5214	EXPENSE	OPERATING_EXPENSE	4ce00c77-3653-43ec-aa31-f4d0aeec27b7	\N	t	t	f	\N	\N	\N	0	0	\N	2026-09-08 11:56:40.414	2026-09-08 11:56:40.414	80665ddd-74c4-48f7-91d0-975366c42f9a
c20d5cf3-7662-4f0f-a17b-beb5be651ec9	Provident Fund Contribution	भविष्य निधि योगदान	5215	EXPENSE	OPERATING_EXPENSE	4ce00c77-3653-43ec-aa31-f4d0aeec27b7	\N	t	t	f	\N	\N	\N	0	0	\N	2026-09-08 11:56:40.417	2026-09-08 11:56:40.417	80665ddd-74c4-48f7-91d0-975366c42f9a
31177ad1-f097-4b93-ac7a-8d63c2ea8502	Rent Expense	भाडा खर्च	5220	EXPENSE	OPERATING_EXPENSE	607ca6c4-869a-4d42-9214-d5078abe0e0f	\N	f	t	f	\N	\N	\N	0	0	\N	2026-09-08 11:56:40.418	2026-09-08 11:56:40.418	80665ddd-74c4-48f7-91d0-975366c42f9a
6e80fa47-3f0a-43bf-b9d8-f5ee5e82dea2	Utilities	उपयोगिता	5230	EXPENSE	OPERATING_EXPENSE	607ca6c4-869a-4d42-9214-d5078abe0e0f	\N	f	t	f	\N	\N	\N	0	0	\N	2026-09-08 11:56:40.42	2026-09-08 11:56:40.42	80665ddd-74c4-48f7-91d0-975366c42f9a
fd887b94-bcfa-411a-85da-e7ca9a0a29d0	Electricity	बिजुली	5231	EXPENSE	OPERATING_EXPENSE	6e80fa47-3f0a-43bf-b9d8-f5ee5e82dea2	\N	f	t	f	\N	\N	\N	0	0	\N	2026-09-08 11:56:40.422	2026-09-08 11:56:40.422	80665ddd-74c4-48f7-91d0-975366c42f9a
fc68f79d-5505-430f-8d29-71b57d093df2	Water	पानी	5232	EXPENSE	OPERATING_EXPENSE	6e80fa47-3f0a-43bf-b9d8-f5ee5e82dea2	\N	f	t	f	\N	\N	\N	0	0	\N	2026-09-08 11:56:40.423	2026-09-08 11:56:40.423	80665ddd-74c4-48f7-91d0-975366c42f9a
ccfe4883-3431-4080-a3da-f4ee60bd727c	Internet & Phone	इन्टरनेट तथा फोन	5233	EXPENSE	OPERATING_EXPENSE	6e80fa47-3f0a-43bf-b9d8-f5ee5e82dea2	\N	f	t	f	\N	\N	\N	0	0	\N	2026-09-08 11:56:40.425	2026-09-08 11:56:40.425	80665ddd-74c4-48f7-91d0-975366c42f9a
29b6790c-1c06-48eb-93b5-b340eb0b2ba5	Office Supplies	कार्यालय सामग्री	5240	EXPENSE	OPERATING_EXPENSE	607ca6c4-869a-4d42-9214-d5078abe0e0f	\N	f	t	f	\N	\N	\N	0	0	\N	2026-09-08 11:56:40.427	2026-09-08 11:56:40.427	80665ddd-74c4-48f7-91d0-975366c42f9a
7d1679fe-045c-4cc9-8380-4910acdc267f	Repairs & Maintenance	मर्मत तथा संभार	5250	EXPENSE	OPERATING_EXPENSE	607ca6c4-869a-4d42-9214-d5078abe0e0f	\N	f	t	f	\N	\N	\N	0	0	\N	2026-09-08 11:56:40.428	2026-09-08 11:56:40.428	80665ddd-74c4-48f7-91d0-975366c42f9a
e23ee19e-12dc-4950-acec-50a63a405aef	Transportation Expenses	यातायात खर्च	5260	EXPENSE	OPERATING_EXPENSE	607ca6c4-869a-4d42-9214-d5078abe0e0f	\N	f	t	f	\N	\N	\N	0	0	\N	2026-09-08 11:56:40.43	2026-09-08 11:56:40.43	80665ddd-74c4-48f7-91d0-975366c42f9a
2769b97b-a69b-498a-bd97-d5c657b3e115	Fuel & Vehicle Maintenance	इन्धन तथा सवारी मर्मत	5270	EXPENSE	OPERATING_EXPENSE	607ca6c4-869a-4d42-9214-d5078abe0e0f	\N	f	t	f	\N	\N	\N	0	0	\N	2026-09-08 11:56:40.432	2026-09-08 11:56:40.432	80665ddd-74c4-48f7-91d0-975366c42f9a
0cd51c5c-c88d-4101-b610-81d684943860	Teaching Materials & Lab Supplies	अध्यापन सामग्री तथा प्रयोगशाला	5280	EXPENSE	OPERATING_EXPENSE	607ca6c4-869a-4d42-9214-d5078abe0e0f	\N	f	t	f	\N	\N	\N	0	0	\N	2026-09-08 11:56:40.433	2026-09-08 11:56:40.433	80665ddd-74c4-48f7-91d0-975366c42f9a
eaa70caa-2f14-442d-9207-f9f53cc99502	Library Books Purchase	पुस्तकालय पुस्तक खरिद	5285	EXPENSE	OPERATING_EXPENSE	607ca6c4-869a-4d42-9214-d5078abe0e0f	\N	f	t	f	\N	\N	\N	0	0	\N	2026-09-08 11:56:40.435	2026-09-08 11:56:40.435	80665ddd-74c4-48f7-91d0-975366c42f9a
56b63318-e8c3-4aee-975a-950dd804a1c4	Scholarships (Legacy — prefer 4500)	छात्रवृत्ति (पुरानो — ४५०० प्रयोग गर्नुहोस्)	5290	EXPENSE	OPERATING_EXPENSE	607ca6c4-869a-4d42-9214-d5078abe0e0f	\N	f	t	f	\N	\N	\N	0	0	\N	2026-09-08 11:56:40.437	2026-09-08 11:56:40.437	80665ddd-74c4-48f7-91d0-975366c42f9a
11900e49-73c9-4a0e-a783-890d36e09898	Bad Debt Expense	डुब्ने खाता खर्च	5295	EXPENSE	OPERATING_EXPENSE	607ca6c4-869a-4d42-9214-d5078abe0e0f	\N	t	t	f	\N	\N	\N	0	0	\N	2026-09-08 11:56:40.439	2026-09-08 11:56:40.439	80665ddd-74c4-48f7-91d0-975366c42f9a
9b6eaaf5-1d1a-4293-acce-6831042197b3	Administrative Expenses	प्रशासनिक खर्च	5300	EXPENSE	ADMINISTRATIVE_EXPENSE	e75ad237-17e3-48ba-a133-5e11a7d230ca	\N	t	t	f	\N	\N	\N	0	0	\N	2026-09-08 11:56:40.442	2026-09-08 11:56:40.442	80665ddd-74c4-48f7-91d0-975366c42f9a
14e2fe9c-e2b6-4c5b-a42a-4a69049d3665	Professional Fees	व्यावसायिक शुल्क	5310	EXPENSE	ADMINISTRATIVE_EXPENSE	9b6eaaf5-1d1a-4293-acce-6831042197b3	\N	f	t	f	\N	\N	\N	0	0	\N	2026-09-08 11:56:40.444	2026-09-08 11:56:40.444	80665ddd-74c4-48f7-91d0-975366c42f9a
8312d47a-262c-4e64-aa68-91373395fd66	Insurance	बीमा	5320	EXPENSE	ADMINISTRATIVE_EXPENSE	9b6eaaf5-1d1a-4293-acce-6831042197b3	\N	f	t	f	\N	\N	\N	0	0	\N	2026-09-08 11:56:40.446	2026-09-08 11:56:40.446	80665ddd-74c4-48f7-91d0-975366c42f9a
8acdc004-ffaa-44ff-8936-666ae0b3268c	License & Registration	इजाजत तथा दर्ता	5330	EXPENSE	ADMINISTRATIVE_EXPENSE	9b6eaaf5-1d1a-4293-acce-6831042197b3	\N	f	t	f	\N	\N	\N	0	0	\N	2026-09-08 11:56:40.447	2026-09-08 11:56:40.447	80665ddd-74c4-48f7-91d0-975366c42f9a
eac8dd76-1f24-409b-92cc-4aaf07bbb848	Printing & Stationery	छपाई तथा स्टेशनरी	5340	EXPENSE	ADMINISTRATIVE_EXPENSE	9b6eaaf5-1d1a-4293-acce-6831042197b3	\N	f	t	f	\N	\N	\N	0	0	\N	2026-09-08 11:56:40.449	2026-09-08 11:56:40.449	80665ddd-74c4-48f7-91d0-975366c42f9a
1c3a12c3-e585-410e-86a8-3a02eb997622	Events, Functions & Excursions	कार्यक्रम तथा शैक्षिक भ्रमण	5350	EXPENSE	ADMINISTRATIVE_EXPENSE	9b6eaaf5-1d1a-4293-acce-6831042197b3	\N	f	t	f	\N	\N	\N	0	0	\N	2026-09-08 11:56:40.451	2026-09-08 11:56:40.451	80665ddd-74c4-48f7-91d0-975366c42f9a
f708c3f8-d522-4e99-8e42-bf3f848cfc17	Miscellaneous Expense	विविध खर्च	5360	EXPENSE	ADMINISTRATIVE_EXPENSE	9b6eaaf5-1d1a-4293-acce-6831042197b3	\N	f	t	f	\N	\N	\N	0	0	\N	2026-09-08 11:56:40.452	2026-09-08 11:56:40.452	80665ddd-74c4-48f7-91d0-975366c42f9a
a35eae72-0059-4a6f-9dec-0db8e37913e9	Financial Expenses	वित्तीय खर्च	5400	EXPENSE	FINANCIAL_EXPENSE	e75ad237-17e3-48ba-a133-5e11a7d230ca	\N	t	t	f	\N	\N	\N	0	0	\N	2026-09-08 11:56:40.456	2026-09-08 11:56:40.456	80665ddd-74c4-48f7-91d0-975366c42f9a
514ac1eb-636c-4372-80f6-6726d0962032	Bank Charges	बैंक शुल्क	5410	EXPENSE	FINANCIAL_EXPENSE	a35eae72-0059-4a6f-9dec-0db8e37913e9	\N	f	t	f	\N	\N	\N	0	0	\N	2026-09-08 11:56:40.458	2026-09-08 11:56:40.458	80665ddd-74c4-48f7-91d0-975366c42f9a
76cba813-78eb-4488-a2cc-76058d11d4bb	Interest Expense	ब्याज खर्च	5420	EXPENSE	FINANCIAL_EXPENSE	a35eae72-0059-4a6f-9dec-0db8e37913e9	\N	f	t	f	\N	\N	\N	0	0	\N	2026-09-08 11:56:40.461	2026-09-08 11:56:40.461	80665ddd-74c4-48f7-91d0-975366c42f9a
fa8aae9a-e1e0-488e-9cad-22174a900694	Depreciation Expense	मूल्यह्रास खर्च	5500	EXPENSE	DEPRECIATION	e75ad237-17e3-48ba-a133-5e11a7d230ca	\N	t	t	f	\N	\N	\N	0	0	\N	2026-09-08 11:56:40.464	2026-09-08 11:56:40.464	80665ddd-74c4-48f7-91d0-975366c42f9a
7d0d4e4a-dd56-4895-809c-e8417961e972	Building Depreciation	भवन मूल्यह्रास	5510	EXPENSE	DEPRECIATION	fa8aae9a-e1e0-488e-9cad-22174a900694	\N	f	t	f	\N	\N	\N	0	0	\N	2026-09-08 11:56:40.466	2026-09-08 11:56:40.466	80665ddd-74c4-48f7-91d0-975366c42f9a
9073b1f6-45de-4585-bac4-0ce1377538a4	Vehicle Depreciation	सवारी मूल्यह्रास	5520	EXPENSE	DEPRECIATION	fa8aae9a-e1e0-488e-9cad-22174a900694	\N	f	t	f	\N	\N	\N	0	0	\N	2026-09-08 11:56:40.468	2026-09-08 11:56:40.468	80665ddd-74c4-48f7-91d0-975366c42f9a
859cea34-a182-49fe-a99f-b0fe1302549c	Equipment Depreciation	उपकरण मूल्यह्रास	5530	EXPENSE	DEPRECIATION	fa8aae9a-e1e0-488e-9cad-22174a900694	\N	f	t	f	\N	\N	\N	0	0	\N	2026-09-08 11:56:40.47	2026-09-08 11:56:40.47	80665ddd-74c4-48f7-91d0-975366c42f9a
7feefef2-e86c-4acc-b9c7-958f23781356	Furniture Depreciation	फर्निचर मूल्यह्रास	5540	EXPENSE	DEPRECIATION	fa8aae9a-e1e0-488e-9cad-22174a900694	\N	f	t	f	\N	\N	\N	0	0	\N	2026-09-08 11:56:40.471	2026-09-08 11:56:40.471	80665ddd-74c4-48f7-91d0-975366c42f9a
65a2c8a9-a3a0-4ef6-bd6e-c9929bc85747	Assets	सम्पत्ति	1000	ASSET	\N	\N	\N	t	t	f	\N	\N	\N	0	0	\N	2026-09-14 11:06:39.673	2026-09-14 11:06:39.673	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
3e6b2ddb-60a0-4819-b90a-df8e98f864f9	Current Assets	चालु सम्पत्ति	1100	ASSET	CURRENT_ASSET	65a2c8a9-a3a0-4ef6-bd6e-c9929bc85747	\N	t	t	f	\N	\N	\N	0	0	\N	2026-09-14 11:06:39.683	2026-09-14 11:06:39.683	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
b83a237e-babf-4ce8-9150-a5e042ae4e57	Cash	नगद	1110	ASSET	CASH	3e6b2ddb-60a0-4819-b90a-df8e98f864f9	\N	t	t	f	\N	\N	\N	0	0	\N	2026-09-14 11:06:39.692	2026-09-14 11:06:39.692	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
e23cc49e-6c4d-47a9-898e-7cb2469ec7d1	Cash in Hand	हातमा नगद	1111	ASSET	CASH	b83a237e-babf-4ce8-9150-a5e042ae4e57	\N	f	t	f	\N	\N	\N	0	0	\N	2026-09-14 11:06:39.702	2026-09-14 11:06:39.702	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
8f66cf5b-81e8-4626-a51d-0af44a3cd0de	Petty Cash	सानो खर्च नगद	1112	ASSET	CASH	b83a237e-babf-4ce8-9150-a5e042ae4e57	\N	f	t	f	\N	\N	\N	0	0	\N	2026-09-14 11:06:39.707	2026-09-14 11:06:39.707	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
5ecb3467-6576-42e9-9527-7e0e250355db	Bank Accounts	बैंक खाता	1120	ASSET	BANK	3e6b2ddb-60a0-4819-b90a-df8e98f864f9	\N	t	t	f	\N	\N	\N	0	0	\N	2026-09-14 11:06:39.713	2026-09-14 11:06:39.713	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
b1f9b657-5be1-47de-82b7-9d0753dacbfa	Main Bank Account	मुख्य बैंक खाता	1121	ASSET	BANK	5ecb3467-6576-42e9-9527-7e0e250355db	\N	f	t	f	\N	\N	\N	0	0	\N	2026-09-14 11:06:39.721	2026-09-14 11:06:39.721	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
10d58acb-1957-4705-8657-dd1fc3bdbc6f	Accounts Receivable	प्राप्य खाता	1130	ASSET	RECEIVABLE	3e6b2ddb-60a0-4819-b90a-df8e98f864f9	\N	t	t	f	\N	\N	\N	0	0	\N	2026-09-14 11:06:39.731	2026-09-14 11:06:39.731	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
d29dc5e9-48e8-412a-9586-f696c509d30c	Student Fees Receivable	विद्यार्थी शुल्क प्राप्य	1131	ASSET	RECEIVABLE	10d58acb-1957-4705-8657-dd1fc3bdbc6f	\N	t	t	f	\N	\N	\N	0	0	\N	2026-09-14 11:06:39.735	2026-09-14 11:06:39.735	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
4238bf9c-2c21-45d6-ab2e-2029dae56b7f	Staff Advances	कर्मचारी अग्रिम	1132	ASSET	RECEIVABLE	10d58acb-1957-4705-8657-dd1fc3bdbc6f	\N	f	t	f	\N	\N	\N	0	0	\N	2026-09-14 11:06:39.743	2026-09-14 11:06:39.743	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
17b749dd-8a63-4848-ac3d-3c4c14a7f1df	Inventory	मौज्दात	1140	ASSET	INVENTORY	3e6b2ddb-60a0-4819-b90a-df8e98f864f9	\N	t	t	f	\N	\N	\N	0	0	\N	2026-09-14 11:06:39.751	2026-09-14 11:06:39.751	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
2a654f66-d1d8-4fbd-9968-1f99b5d586ce	Uniforms & Apparel — Stock	पोशाक मौज्दात	1141	ASSET	INVENTORY	17b749dd-8a63-4848-ac3d-3c4c14a7f1df	\N	f	t	f	\N	\N	\N	0	0	\N	2026-09-14 11:06:39.755	2026-09-14 11:06:39.755	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
f443ac47-6bca-47b6-851d-62777342c5f7	Books & Stationery — Stock	पुस्तक तथा स्टेशनरी मौज्दात	1142	ASSET	INVENTORY	17b749dd-8a63-4848-ac3d-3c4c14a7f1df	\N	f	t	f	\N	\N	\N	0	0	\N	2026-09-14 11:06:39.758	2026-09-14 11:06:39.758	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
eeb840b4-66e9-4eee-88b7-e5e0619edd1f	Other Saleable Items — Stock	अन्य बिक्री योग्य सामान मौज्दात	1143	ASSET	INVENTORY	17b749dd-8a63-4848-ac3d-3c4c14a7f1df	\N	f	t	f	\N	\N	\N	0	0	\N	2026-09-14 11:06:39.761	2026-09-14 11:06:39.761	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
18b07997-ab75-4179-981f-84a32270086d	Prepaid Expenses	पूर्वभुक्तानी खर्च	1150	ASSET	PREPAID	3e6b2ddb-60a0-4819-b90a-df8e98f864f9	\N	f	t	f	\N	\N	\N	0	0	\N	2026-09-14 11:06:39.766	2026-09-14 11:06:39.766	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
7c099973-2e4f-43a6-990a-b12aeff7061c	VAT Input Tax Credit	मूल्य अभिवृद्धि कर (खरिद)	1160	ASSET	TAX_RECEIVABLE	3e6b2ddb-60a0-4819-b90a-df8e98f864f9	\N	t	t	f	\N	\N	\N	0	0	\N	2026-09-14 11:06:39.771	2026-09-14 11:06:39.771	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
790ef912-c8cd-44d9-b815-89a45059ee2f	Fixed Assets	स्थिर सम्पत्ति	1200	ASSET	FIXED_ASSET	65a2c8a9-a3a0-4ef6-bd6e-c9929bc85747	\N	t	t	f	\N	\N	\N	0	0	\N	2026-09-14 11:06:39.775	2026-09-14 11:06:39.775	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
fd99ad99-f819-4ff3-98d9-4577a06f4232	Land	जग्गा	1210	ASSET	FIXED_ASSET	790ef912-c8cd-44d9-b815-89a45059ee2f	\N	f	t	f	\N	\N	\N	0	0	\N	2026-09-14 11:06:39.78	2026-09-14 11:06:39.78	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
e871f538-04a1-4827-b34c-83fb7a21d779	Building	भवन	1220	ASSET	FIXED_ASSET	790ef912-c8cd-44d9-b815-89a45059ee2f	\N	f	t	f	\N	\N	\N	0	0	\N	2026-09-14 11:06:39.783	2026-09-14 11:06:39.783	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
45304218-0d6f-4304-8104-06ad632281d7	Furniture & Fixtures	फर्निचर तथा फिक्स्चर	1230	ASSET	FIXED_ASSET	790ef912-c8cd-44d9-b815-89a45059ee2f	\N	f	t	f	\N	\N	\N	0	0	\N	2026-09-14 11:06:39.785	2026-09-14 11:06:39.785	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
ae10718d-8b94-4d46-a848-b1e5d13bf1bf	Vehicles (School Bus)	सवारी साधन (स्कुल बस)	1240	ASSET	FIXED_ASSET	790ef912-c8cd-44d9-b815-89a45059ee2f	\N	f	t	f	\N	\N	\N	0	0	\N	2026-09-14 11:06:39.79	2026-09-14 11:06:39.79	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
d9461b13-2263-4edc-b8ec-4d6e8ba88aef	Computer & Lab Equipment	कम्प्युटर तथा प्रयोगशाला उपकरण	1250	ASSET	FIXED_ASSET	790ef912-c8cd-44d9-b815-89a45059ee2f	\N	f	t	f	\N	\N	\N	0	0	\N	2026-09-14 11:06:39.793	2026-09-14 11:06:39.793	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
40c4e564-f5eb-4ae6-a382-ef1e0321e8b6	Library Books	पुस्तकालयका पुस्तक	1260	ASSET	FIXED_ASSET	790ef912-c8cd-44d9-b815-89a45059ee2f	\N	f	t	f	\N	\N	\N	0	0	\N	2026-09-14 11:06:39.796	2026-09-14 11:06:39.796	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
17c84233-3ec1-46c1-986f-cc5a59dbe9be	Accumulated Depreciation	संचित मूल्यह्रास	1290	ASSET	FIXED_ASSET	790ef912-c8cd-44d9-b815-89a45059ee2f	\N	t	t	f	\N	\N	\N	0	0	\N	2026-09-14 11:06:39.798	2026-09-14 11:06:39.798	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
ad7e1eb6-6e7f-4094-8704-6353b0c985ed	Liabilities	दायित्व	2000	LIABILITY	\N	\N	\N	t	t	f	\N	\N	\N	0	0	\N	2026-09-14 11:06:39.801	2026-09-14 11:06:39.801	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
18854e17-ca0c-4203-aa9b-07e4ee11f82b	Current Liabilities	चालु दायित्व	2100	LIABILITY	CURRENT_LIABILITY	ad7e1eb6-6e7f-4094-8704-6353b0c985ed	\N	t	t	f	\N	\N	\N	0	0	\N	2026-09-14 11:06:39.805	2026-09-14 11:06:39.805	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
c554420c-14bd-474d-a5fc-7b7a3f019ef9	Accounts Payable	भुक्तानी योग्य खाता	2110	LIABILITY	PAYABLE	18854e17-ca0c-4203-aa9b-07e4ee11f82b	\N	t	t	f	\N	\N	\N	0	0	\N	2026-09-14 11:06:39.808	2026-09-14 11:06:39.808	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
84f0ac93-6963-4df3-878c-4abda880b49e	Fees Received in Advance	अग्रिम प्राप्त शुल्क	2120	LIABILITY	PAYABLE	18854e17-ca0c-4203-aa9b-07e4ee11f82b	\N	t	t	f	\N	\N	\N	0	0	\N	2026-09-14 11:06:39.812	2026-09-14 11:06:39.812	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
e2aaf304-bb94-450e-acd2-9f0e491e128f	Salary Payable	भुक्तानी योग्य तलब	2130	LIABILITY	PAYABLE	18854e17-ca0c-4203-aa9b-07e4ee11f82b	\N	t	t	f	\N	\N	\N	0	0	\N	2026-09-14 11:06:39.815	2026-09-14 11:06:39.815	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
6f3f67f7-66ee-42e0-a183-f65b9b9d1cb1	TDS Payable	भुक्तानी योग्य टिडिएस	2140	LIABILITY	TAX_PAYABLE	18854e17-ca0c-4203-aa9b-07e4ee11f82b	\N	t	t	f	\N	\N	\N	0	0	\N	2026-09-14 11:06:39.818	2026-09-14 11:06:39.818	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
6ead836d-0a01-4c63-b697-559bab7afd6d	SSF Payable	भुक्तानी योग्य सामाजिक सुरक्षा कोष	2170	LIABILITY	PAYABLE	18854e17-ca0c-4203-aa9b-07e4ee11f82b	\N	t	t	f	\N	\N	\N	0	0	\N	2026-09-14 11:06:39.821	2026-09-14 11:06:39.821	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
50811092-b875-4110-aa3d-ce45675eb58c	Provident Fund Payable	भुक्तानी योग्य भविष्य निधि	2180	LIABILITY	PAYABLE	18854e17-ca0c-4203-aa9b-07e4ee11f82b	\N	t	t	f	\N	\N	\N	0	0	\N	2026-09-14 11:06:39.827	2026-09-14 11:06:39.827	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
5636f0e4-ad03-40fc-bc27-0fd0701ab191	Long Term Liabilities	दीर्घकालीन दायित्व	2200	LIABILITY	LONG_TERM_LIABILITY	ad7e1eb6-6e7f-4094-8704-6353b0c985ed	\N	t	t	f	\N	\N	\N	0	0	\N	2026-09-14 11:06:39.832	2026-09-14 11:06:39.832	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
f7903657-611f-493d-bf3a-2e221bd56854	Bank Loan	बैंक ऋण	2210	LIABILITY	LONG_TERM_LIABILITY	5636f0e4-ad03-40fc-bc27-0fd0701ab191	\N	f	t	f	\N	\N	\N	0	0	\N	2026-09-14 11:06:39.838	2026-09-14 11:06:39.838	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
25491f5e-adaa-42e8-898f-0a568de4cd7a	Equity	पूँजी	3000	EQUITY	\N	\N	\N	t	t	f	\N	\N	\N	0	0	\N	2026-09-14 11:06:39.843	2026-09-14 11:06:39.843	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
a815c69c-3d79-410c-844d-2f496af76c82	Capital	पूँजी	3100	EQUITY	CAPITAL	25491f5e-adaa-42e8-898f-0a568de4cd7a	\N	t	t	f	\N	\N	\N	0	0	\N	2026-09-14 11:06:39.853	2026-09-14 11:06:39.853	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
b6e24600-cea4-4be3-a814-be2d4ff1cf30	Owner's Capital	मालिकको पूँजी	3110	EQUITY	CAPITAL	a815c69c-3d79-410c-844d-2f496af76c82	\N	f	t	f	\N	\N	\N	0	0	\N	2026-09-14 11:06:39.861	2026-09-14 11:06:39.861	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
543948c2-3755-49f3-bfd5-e1f89b655d9c	Retained Earnings	संचित आम्दानी	3200	EQUITY	RETAINED_EARNINGS	25491f5e-adaa-42e8-898f-0a568de4cd7a	\N	t	t	f	\N	\N	\N	0	0	\N	2026-09-14 11:06:39.867	2026-09-14 11:06:39.867	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
cede0a4f-e6b3-4e7a-a6ad-bbbd9dca489d	Current Year Surplus/Deficit	चालु वर्ष नाफा/नोक्सान	3400	EQUITY	RETAINED_EARNINGS	25491f5e-adaa-42e8-898f-0a568de4cd7a	\N	t	t	f	\N	\N	\N	0	0	\N	2026-09-14 11:06:39.871	2026-09-14 11:06:39.871	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
2435713f-bce8-457a-a878-ae23e4ea3e0f	Income	आम्दानी	4000	INCOME	\N	\N	\N	t	t	f	\N	\N	\N	0	0	\N	2026-09-14 11:06:39.88	2026-09-14 11:06:39.88	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
3c6ad64c-5464-49e2-a79a-81570a4a9ede	Fee Income	शुल्क आम्दानी	4100	INCOME	SERVICE_INCOME	2435713f-bce8-457a-a878-ae23e4ea3e0f	\N	t	t	f	\N	\N	\N	0	0	\N	2026-09-14 11:06:39.886	2026-09-14 11:06:39.886	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
907257cc-0ec4-47d7-b4a6-9b8eb6ad05cf	Tuition Fees	ट्युशन शुल्क	4110	INCOME	SERVICE_INCOME	3c6ad64c-5464-49e2-a79a-81570a4a9ede	\N	t	t	f	\N	\N	\N	0	0	\N	2026-09-14 11:06:39.889	2026-09-14 11:06:39.889	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
55ab6e7b-7b7c-4de2-b39a-3f985423220b	Admission Fees	भर्ना शुल्क	4120	INCOME	SERVICE_INCOME	3c6ad64c-5464-49e2-a79a-81570a4a9ede	\N	t	t	f	\N	\N	\N	0	0	\N	2026-09-14 11:06:39.891	2026-09-14 11:06:39.891	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
a1f02911-bb25-42bb-9aad-9a9d62b0b2a8	Examination Fees	परीक्षा शुल्क	4130	INCOME	SERVICE_INCOME	3c6ad64c-5464-49e2-a79a-81570a4a9ede	\N	f	t	f	\N	\N	\N	0	0	\N	2026-09-14 11:06:39.898	2026-09-14 11:06:39.898	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
db6668dc-f04f-4342-8452-6923b26f6aba	Transport Fees	यातायात शुल्क	4140	INCOME	SERVICE_INCOME	3c6ad64c-5464-49e2-a79a-81570a4a9ede	\N	f	t	f	\N	\N	\N	0	0	\N	2026-09-14 11:06:39.902	2026-09-14 11:06:39.902	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
c7e1ac7f-28cb-455d-b87d-6e207dc0da85	Hostel Fees	छात्रावास शुल्क	4150	INCOME	SERVICE_INCOME	3c6ad64c-5464-49e2-a79a-81570a4a9ede	\N	f	t	f	\N	\N	\N	0	0	\N	2026-09-14 11:06:39.906	2026-09-14 11:06:39.906	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
977e488a-4c55-41cd-8deb-8e7aef274231	Library Fees	पुस्तकालय शुल्क	4160	INCOME	SERVICE_INCOME	3c6ad64c-5464-49e2-a79a-81570a4a9ede	\N	f	t	f	\N	\N	\N	0	0	\N	2026-09-14 11:06:39.91	2026-09-14 11:06:39.91	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
b3fc786c-c72a-4fe8-8af4-e41b0bd49c61	Activity/Sports Fees	क्रियाकलाप शुल्क	4170	INCOME	SERVICE_INCOME	3c6ad64c-5464-49e2-a79a-81570a4a9ede	\N	f	t	f	\N	\N	\N	0	0	\N	2026-09-14 11:06:39.913	2026-09-14 11:06:39.913	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
1ae5fa58-94ea-43e3-a5bf-04149e56cdd9	ID Card / Uniform Fees	पहिचान पत्र / पोशाक शुल्क	4180	INCOME	SERVICE_INCOME	3c6ad64c-5464-49e2-a79a-81570a4a9ede	\N	f	t	f	\N	\N	\N	0	0	\N	2026-09-14 11:06:39.914	2026-09-14 11:06:39.914	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
818e5e2e-d8d4-46dc-a6da-32f9830f5a4f	Library Fines Income	पुस्तकालय जरिवाना आम्दानी	4190	INCOME	SERVICE_INCOME	3c6ad64c-5464-49e2-a79a-81570a4a9ede	\N	f	t	f	\N	\N	\N	0	0	\N	2026-09-14 11:06:39.916	2026-09-14 11:06:39.916	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
ce2fdd8c-2615-4e6f-84b4-f2fd022c5261	Merchandise Sales	सामान बिक्री	4200	INCOME	SALES	2435713f-bce8-457a-a878-ae23e4ea3e0f	\N	t	t	f	\N	\N	\N	0	0	\N	2026-09-14 11:06:39.921	2026-09-14 11:06:39.921	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
9818711e-317b-4abd-8be2-a6616b912544	Uniform Sales	पोशाक बिक्री	4210	INCOME	SALES	ce2fdd8c-2615-4e6f-84b4-f2fd022c5261	\N	f	t	f	\N	\N	\N	0	0	\N	2026-09-14 11:06:39.927	2026-09-14 11:06:39.927	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
d6515f4d-1da6-4530-b705-45c5ee660444	Book & Stationery Sales	पुस्तक तथा स्टेशनरी बिक्री	4220	INCOME	SALES	ce2fdd8c-2615-4e6f-84b4-f2fd022c5261	\N	f	t	f	\N	\N	\N	0	0	\N	2026-09-14 11:06:39.931	2026-09-14 11:06:39.931	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
1cffc4e4-a7b3-41cf-97fe-e9a97e76c2da	Other Merchandise Sales	अन्य सामान बिक्री	4230	INCOME	SALES	ce2fdd8c-2615-4e6f-84b4-f2fd022c5261	\N	f	t	f	\N	\N	\N	0	0	\N	2026-09-14 11:06:39.933	2026-09-14 11:06:39.933	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
627d75f4-24c0-4caa-b1da-43b331d44755	Discount Received	प्राप्त छुट	4300	INCOME	DISCOUNT_RECEIVED	2435713f-bce8-457a-a878-ae23e4ea3e0f	\N	f	t	f	\N	\N	\N	0	0	\N	2026-09-14 11:06:39.939	2026-09-14 11:06:39.939	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
ae4a79c1-d44e-4998-b3fa-d4075f89aa5f	Other Income	अन्य आम्दानी	4400	INCOME	OTHER_INCOME	2435713f-bce8-457a-a878-ae23e4ea3e0f	\N	f	t	f	\N	\N	\N	0	0	\N	2026-09-14 11:06:39.946	2026-09-14 11:06:39.946	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
58e0b4d1-389b-493c-aab5-d7905a619be6	Interest Income	ब्याज आम्दानी	4410	INCOME	OTHER_INCOME	ae4a79c1-d44e-4998-b3fa-d4075f89aa5f	\N	f	t	f	\N	\N	\N	0	0	\N	2026-09-14 11:06:39.952	2026-09-14 11:06:39.952	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
8e0aac36-cbb5-4460-8ac5-5f912d97d33d	Donations Received	प्राप्त सहायता	4420	INCOME	OTHER_INCOME	ae4a79c1-d44e-4998-b3fa-d4075f89aa5f	\N	f	t	f	\N	\N	\N	0	0	\N	2026-09-14 11:06:39.958	2026-09-14 11:06:39.958	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
e9a50e48-f6b9-4330-a353-12ab43ae9fb2	Rental Income	भाडा आम्दानी	4430	INCOME	OTHER_INCOME	ae4a79c1-d44e-4998-b3fa-d4075f89aa5f	\N	f	t	f	\N	\N	\N	0	0	\N	2026-09-14 11:06:39.963	2026-09-14 11:06:39.963	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
ec0c2a11-594d-4f89-9622-dab294512aeb	Gain on Disposal of Assets	सम्पत्ति बिक्रीबाट नाफा	4440	INCOME	OTHER_INCOME	ae4a79c1-d44e-4998-b3fa-d4075f89aa5f	\N	t	t	f	\N	\N	\N	0	0	\N	2026-09-14 11:06:39.968	2026-09-14 11:06:39.968	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
742ad93f-b50b-4c4b-a328-c47fdd834b01	Tuition Discounts & Scholarships	ट्युशन छुट तथा छात्रवृत्ति	4500	INCOME	DISCOUNT_GIVEN	2435713f-bce8-457a-a878-ae23e4ea3e0f	\N	t	t	f	\N	\N	\N	0	0	\N	2026-09-14 11:06:39.975	2026-09-14 11:06:39.975	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
3f8d2709-9b51-4b3d-bcfe-7b4efd480656	Refunds & Adjustments	फिर्ता तथा समायोजन	4600	INCOME	DISCOUNT_GIVEN	2435713f-bce8-457a-a878-ae23e4ea3e0f	\N	t	t	f	\N	\N	\N	0	0	\N	2026-09-14 11:06:39.979	2026-09-14 11:06:39.979	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
e63d3e46-0257-4001-9892-0fb0a16d064d	Expenses	खर्च	5000	EXPENSE	\N	\N	\N	t	t	f	\N	\N	\N	0	0	\N	2026-09-14 11:06:39.982	2026-09-14 11:06:39.982	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
bc627a65-4e2b-4110-8258-ab77dc75f210	Cost of Goods Sold	बेचेको सामानको लागत	5100	EXPENSE	COST_OF_GOODS	e63d3e46-0257-4001-9892-0fb0a16d064d	\N	t	t	f	\N	\N	\N	0	0	\N	2026-09-14 11:06:39.987	2026-09-14 11:06:39.987	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
7f92b927-666b-4e62-8f34-1d70d74392f9	Cost of Uniforms Sold	बेचेको पोशाकको लागत	5110	EXPENSE	COST_OF_GOODS	bc627a65-4e2b-4110-8258-ab77dc75f210	\N	f	t	f	\N	\N	\N	0	0	\N	2026-09-14 11:06:39.996	2026-09-14 11:06:39.996	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
700a9d73-f565-4db2-8cfc-c6a31b13a207	Cost of Books & Stationery Sold	बेचेको पुस्तक तथा स्टेशनरीको लागत	5120	EXPENSE	COST_OF_GOODS	bc627a65-4e2b-4110-8258-ab77dc75f210	\N	f	t	f	\N	\N	\N	0	0	\N	2026-09-14 11:06:39.998	2026-09-14 11:06:39.998	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
b7489cfb-2753-4788-a73c-a67a20226569	Cost of Other Items Sold	बेचेको अन्य सामानको लागत	5130	EXPENSE	COST_OF_GOODS	bc627a65-4e2b-4110-8258-ab77dc75f210	\N	f	t	f	\N	\N	\N	0	0	\N	2026-09-14 11:06:40.002	2026-09-14 11:06:40.002	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
0d90816b-e549-47db-9943-74f8be874cbd	Operating Expenses	सञ्चालन खर्च	5200	EXPENSE	OPERATING_EXPENSE	e63d3e46-0257-4001-9892-0fb0a16d064d	\N	t	t	f	\N	\N	\N	0	0	\N	2026-09-14 11:06:40.006	2026-09-14 11:06:40.006	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
f44ff142-6d8e-4e21-8fc3-5d792e8506be	Salaries & Wages	तलब तथा ज्याला	5210	EXPENSE	OPERATING_EXPENSE	0d90816b-e549-47db-9943-74f8be874cbd	\N	t	t	f	\N	\N	\N	0	0	\N	2026-09-14 11:06:40.013	2026-09-14 11:06:40.013	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
7fb229fa-7909-49d6-a1c3-3df123f05938	Teacher Salary	शिक्षक तलब	5211	EXPENSE	OPERATING_EXPENSE	f44ff142-6d8e-4e21-8fc3-5d792e8506be	\N	f	t	f	\N	\N	\N	0	0	\N	2026-09-14 11:06:40.022	2026-09-14 11:06:40.022	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
ae072ed8-da4d-48af-8fce-3b3424657490	Non-teaching Staff Salary	अशिक्षक कर्मचारी तलब	5212	EXPENSE	OPERATING_EXPENSE	f44ff142-6d8e-4e21-8fc3-5d792e8506be	\N	f	t	f	\N	\N	\N	0	0	\N	2026-09-14 11:06:40.024	2026-09-14 11:06:40.024	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
2bdfd0f8-82b9-47d4-9a0e-7fff4239b486	Bonus & Allowances	बोनस तथा भत्ता	5213	EXPENSE	OPERATING_EXPENSE	f44ff142-6d8e-4e21-8fc3-5d792e8506be	\N	f	t	f	\N	\N	\N	0	0	\N	2026-09-14 11:06:40.027	2026-09-14 11:06:40.027	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
75a84987-8db7-47d2-b8fc-159e44789ba9	SSF Contribution	सामाजिक सुरक्षा योगदान	5214	EXPENSE	OPERATING_EXPENSE	f44ff142-6d8e-4e21-8fc3-5d792e8506be	\N	t	t	f	\N	\N	\N	0	0	\N	2026-09-14 11:06:40.031	2026-09-14 11:06:40.031	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
7900804e-fe10-4b86-bd6e-6063dacc0066	Provident Fund Contribution	भविष्य निधि योगदान	5215	EXPENSE	OPERATING_EXPENSE	f44ff142-6d8e-4e21-8fc3-5d792e8506be	\N	t	t	f	\N	\N	\N	0	0	\N	2026-09-14 11:06:40.035	2026-09-14 11:06:40.035	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
3a47c02b-a779-4ce9-971c-08b993d3303b	Rent Expense	भाडा खर्च	5220	EXPENSE	OPERATING_EXPENSE	0d90816b-e549-47db-9943-74f8be874cbd	\N	f	t	f	\N	\N	\N	0	0	\N	2026-09-14 11:06:40.037	2026-09-14 11:06:40.037	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
3f2b84a3-bd2f-46d6-8bd1-aaf6c179dd11	Utilities	उपयोगिता	5230	EXPENSE	OPERATING_EXPENSE	0d90816b-e549-47db-9943-74f8be874cbd	\N	f	t	f	\N	\N	\N	0	0	\N	2026-09-14 11:06:40.039	2026-09-14 11:06:40.039	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
82aed4aa-5069-421c-b3e4-4b58b90be1bb	Electricity	बिजुली	5231	EXPENSE	OPERATING_EXPENSE	3f2b84a3-bd2f-46d6-8bd1-aaf6c179dd11	\N	f	t	f	\N	\N	\N	0	0	\N	2026-09-14 11:06:40.044	2026-09-14 11:06:40.044	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
fe514788-bb1f-48b5-b3a3-b456cbc8f0eb	Water	पानी	5232	EXPENSE	OPERATING_EXPENSE	3f2b84a3-bd2f-46d6-8bd1-aaf6c179dd11	\N	f	t	f	\N	\N	\N	0	0	\N	2026-09-14 11:06:40.047	2026-09-14 11:06:40.047	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
0373acfe-0cf6-4954-8076-ebf0fefa5f19	Internet & Phone	इन्टरनेट तथा फोन	5233	EXPENSE	OPERATING_EXPENSE	3f2b84a3-bd2f-46d6-8bd1-aaf6c179dd11	\N	f	t	f	\N	\N	\N	0	0	\N	2026-09-14 11:06:40.049	2026-09-14 11:06:40.049	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
0a0506d3-386a-49e4-934e-027adabd2f93	Office Supplies	कार्यालय सामग्री	5240	EXPENSE	OPERATING_EXPENSE	0d90816b-e549-47db-9943-74f8be874cbd	\N	f	t	f	\N	\N	\N	0	0	\N	2026-09-14 11:06:40.05	2026-09-14 11:06:40.05	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
d36c41ff-ea22-4247-889a-a99bfd7cffce	Repairs & Maintenance	मर्मत तथा संभार	5250	EXPENSE	OPERATING_EXPENSE	0d90816b-e549-47db-9943-74f8be874cbd	\N	f	t	f	\N	\N	\N	0	0	\N	2026-09-14 11:06:40.053	2026-09-14 11:06:40.053	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
52231dfc-2ae0-4a76-9b5f-8675e7ea9243	Transportation Expenses	यातायात खर्च	5260	EXPENSE	OPERATING_EXPENSE	0d90816b-e549-47db-9943-74f8be874cbd	\N	f	t	f	\N	\N	\N	0	0	\N	2026-09-14 11:06:40.055	2026-09-14 11:06:40.055	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
8af6d285-1eaa-4290-ac0d-cfe600ccf9c2	Fuel & Vehicle Maintenance	इन्धन तथा सवारी मर्मत	5270	EXPENSE	OPERATING_EXPENSE	0d90816b-e549-47db-9943-74f8be874cbd	\N	f	t	f	\N	\N	\N	0	0	\N	2026-09-14 11:06:40.056	2026-09-14 11:06:40.056	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
0e2410cc-53e9-478c-9b26-2cb03e4dd741	Teaching Materials & Lab Supplies	अध्यापन सामग्री तथा प्रयोगशाला	5280	EXPENSE	OPERATING_EXPENSE	0d90816b-e549-47db-9943-74f8be874cbd	\N	f	t	f	\N	\N	\N	0	0	\N	2026-09-14 11:06:40.059	2026-09-14 11:06:40.059	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
5912b59e-1cec-49ca-b1c5-ed850388f031	Library Books Purchase	पुस्तकालय पुस्तक खरिद	5285	EXPENSE	OPERATING_EXPENSE	0d90816b-e549-47db-9943-74f8be874cbd	\N	f	t	f	\N	\N	\N	0	0	\N	2026-09-14 11:06:40.062	2026-09-14 11:06:40.062	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
ed8478c1-2cbd-4e0f-ba3c-bac0e729e1a1	Scholarships (Legacy — prefer 4500)	छात्रवृत्ति (पुरानो — ४५०० प्रयोग गर्नुहोस्)	5290	EXPENSE	OPERATING_EXPENSE	0d90816b-e549-47db-9943-74f8be874cbd	\N	f	t	f	\N	\N	\N	0	0	\N	2026-09-14 11:06:40.064	2026-09-14 11:06:40.064	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
b6cb0895-a368-4307-a722-c3f62db3b01a	Bad Debt Expense	डुब्ने खाता खर्च	5295	EXPENSE	OPERATING_EXPENSE	0d90816b-e549-47db-9943-74f8be874cbd	\N	t	t	f	\N	\N	\N	0	0	\N	2026-09-14 11:06:40.066	2026-09-14 11:06:40.066	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
4f2727f7-8cad-4d1d-bbac-a3a9286535d5	Administrative Expenses	प्रशासनिक खर्च	5300	EXPENSE	ADMINISTRATIVE_EXPENSE	e63d3e46-0257-4001-9892-0fb0a16d064d	\N	t	t	f	\N	\N	\N	0	0	\N	2026-09-14 11:06:40.075	2026-09-14 11:06:40.075	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
c78f4ed9-f522-4919-84e8-22dcd756fa4a	Professional Fees	व्यावसायिक शुल्क	5310	EXPENSE	ADMINISTRATIVE_EXPENSE	4f2727f7-8cad-4d1d-bbac-a3a9286535d5	\N	f	t	f	\N	\N	\N	0	0	\N	2026-09-14 11:06:40.083	2026-09-14 11:06:40.083	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
a94be821-069e-4ead-b10c-06118d2520d2	Insurance	बीमा	5320	EXPENSE	ADMINISTRATIVE_EXPENSE	4f2727f7-8cad-4d1d-bbac-a3a9286535d5	\N	f	t	f	\N	\N	\N	0	0	\N	2026-09-14 11:06:40.091	2026-09-14 11:06:40.091	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
5c4e5cf8-071b-42bc-a6b1-4861ff2247cb	License & Registration	इजाजत तथा दर्ता	5330	EXPENSE	ADMINISTRATIVE_EXPENSE	4f2727f7-8cad-4d1d-bbac-a3a9286535d5	\N	f	t	f	\N	\N	\N	0	0	\N	2026-09-14 11:06:40.093	2026-09-14 11:06:40.093	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
f4c0b9e4-7cf5-4cc0-9d3a-3f3dc1af0907	Printing & Stationery	छपाई तथा स्टेशनरी	5340	EXPENSE	ADMINISTRATIVE_EXPENSE	4f2727f7-8cad-4d1d-bbac-a3a9286535d5	\N	f	t	f	\N	\N	\N	0	0	\N	2026-09-14 11:06:40.096	2026-09-14 11:06:40.096	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
24a90850-a36c-4a48-b5c3-adc4d1191dd0	Events, Functions & Excursions	कार्यक्रम तथा शैक्षिक भ्रमण	5350	EXPENSE	ADMINISTRATIVE_EXPENSE	4f2727f7-8cad-4d1d-bbac-a3a9286535d5	\N	f	t	f	\N	\N	\N	0	0	\N	2026-09-14 11:06:40.098	2026-09-14 11:06:40.098	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
edde7d0f-cb15-45a0-9c5c-28cf15f86a33	Miscellaneous Expense	विविध खर्च	5360	EXPENSE	ADMINISTRATIVE_EXPENSE	4f2727f7-8cad-4d1d-bbac-a3a9286535d5	\N	f	t	f	\N	\N	\N	0	0	\N	2026-09-14 11:06:40.1	2026-09-14 11:06:40.1	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
15b91e53-2627-4308-aa0c-089825854e24	Financial Expenses	वित्तीय खर्च	5400	EXPENSE	FINANCIAL_EXPENSE	e63d3e46-0257-4001-9892-0fb0a16d064d	\N	t	t	f	\N	\N	\N	0	0	\N	2026-09-14 11:06:40.103	2026-09-14 11:06:40.103	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
aa9ca410-9fb6-42c9-ad10-21d9ab59c440	Bank Charges	बैंक शुल्क	5410	EXPENSE	FINANCIAL_EXPENSE	15b91e53-2627-4308-aa0c-089825854e24	\N	f	t	f	\N	\N	\N	0	0	\N	2026-09-14 11:06:40.107	2026-09-14 11:06:40.107	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
e80b572f-a7c6-4cb8-a968-be88ffa211ac	Interest Expense	ब्याज खर्च	5420	EXPENSE	FINANCIAL_EXPENSE	15b91e53-2627-4308-aa0c-089825854e24	\N	f	t	f	\N	\N	\N	0	0	\N	2026-09-14 11:06:40.11	2026-09-14 11:06:40.11	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
1c55204e-6653-47c8-8728-99ff095edb34	Depreciation Expense	मूल्यह्रास खर्च	5500	EXPENSE	DEPRECIATION	e63d3e46-0257-4001-9892-0fb0a16d064d	\N	t	t	f	\N	\N	\N	0	0	\N	2026-09-14 11:06:40.113	2026-09-14 11:06:40.113	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
25442279-cf22-4f82-8c32-bc619449ab47	Building Depreciation	भवन मूल्यह्रास	5510	EXPENSE	DEPRECIATION	1c55204e-6653-47c8-8728-99ff095edb34	\N	f	t	f	\N	\N	\N	0	0	\N	2026-09-14 11:06:40.116	2026-09-14 11:06:40.116	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
374d9ae3-2192-4949-bced-43061ab1da3e	Vehicle Depreciation	सवारी मूल्यह्रास	5520	EXPENSE	DEPRECIATION	1c55204e-6653-47c8-8728-99ff095edb34	\N	f	t	f	\N	\N	\N	0	0	\N	2026-09-14 11:06:40.118	2026-09-14 11:06:40.118	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
54120837-06af-46d4-8e03-ce841d19da7e	Equipment Depreciation	उपकरण मूल्यह्रास	5530	EXPENSE	DEPRECIATION	1c55204e-6653-47c8-8728-99ff095edb34	\N	f	t	f	\N	\N	\N	0	0	\N	2026-09-14 11:06:40.12	2026-09-14 11:06:40.12	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
18317355-a396-449e-bd22-5f9055b28b64	Furniture Depreciation	फर्निचर मूल्यह्रास	5540	EXPENSE	DEPRECIATION	1c55204e-6653-47c8-8728-99ff095edb34	\N	f	t	f	\N	\N	\N	0	0	\N	2026-09-14 11:06:40.122	2026-09-14 11:06:40.122	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
fb389292-ac28-437e-a446-fb7041dc0730	Loss on Disposal of Assets	सम्पत्ति बिक्रीबाट नोक्सान	5550	EXPENSE	OTHER_EXPENSE	e63d3e46-0257-4001-9892-0fb0a16d064d	\N	t	t	f	\N	\N	\N	0	0	\N	2026-09-14 11:06:40.13	2026-09-14 11:06:40.13	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
\.


--
-- Data for Name: AccountingAdmission; Type: TABLE DATA; Schema: public; Owner: sikshyastra
--

COPY public."AccountingAdmission" (id, "studentUserId", "classId", "sectionId", "batchId", "academicYear", "admissionNo", "admissionDate", "feeRuleId", "admissionFee", "totalCharges", "totalDiscounts", "totalPaid", "currentBalance", documents, notes, status, "createdBy", "updatedBy", "createdAt", "updatedAt", "schoolId") FROM stdin;
a3f72759-bcde-4b16-9ba4-23b04db12c14	a79decfd-2eaf-4a49-998e-99c2095b1bc7	85aae11f-5e0f-4b5f-9faf-b3b94392ae70	\N	583e9044-5dd7-47ff-bcc0-2f29faf4dc20	2082-2083	ADM-2026-00002	2025-07-17 00:00:00	\N	0	0	0	0	0	[]	\N	active	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:18:54.54	2026-09-15 02:18:54.54	80665ddd-74c4-48f7-91d0-975366c42f9a
ee3a872e-a234-4a9b-847a-47609f0a6b57	1ae1ee06-4218-4ad9-a895-6d76a4fa729e	85aae11f-5e0f-4b5f-9faf-b3b94392ae70	\N	583e9044-5dd7-47ff-bcc0-2f29faf4dc20	2082-2083	ADM-2026-00003	2025-07-17 00:00:00	\N	0	0	0	0	0	[]	\N	active	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:18:54.695	2026-09-15 02:18:54.695	80665ddd-74c4-48f7-91d0-975366c42f9a
556b780a-7cda-443e-aa2c-414c8d600ec9	2a17f14d-f6fd-4f14-93b8-c316210070d3	85aae11f-5e0f-4b5f-9faf-b3b94392ae70	\N	583e9044-5dd7-47ff-bcc0-2f29faf4dc20	2082-2083	ADM-2026-00004	2025-07-17 00:00:00	\N	0	0	0	0	0	[]	\N	active	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:18:54.844	2026-09-15 02:18:54.844	80665ddd-74c4-48f7-91d0-975366c42f9a
6b4b20a7-185a-43ea-8557-2c70a339f026	002648cc-e533-459f-94fd-46df8eb4817e	85aae11f-5e0f-4b5f-9faf-b3b94392ae70	\N	583e9044-5dd7-47ff-bcc0-2f29faf4dc20	2082-2083	ADM-2026-00005	2025-07-17 00:00:00	\N	0	0	0	0	0	[]	\N	active	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:18:55.001	2026-09-15 02:18:55.001	80665ddd-74c4-48f7-91d0-975366c42f9a
452f0289-ebb7-4670-88de-170113b3e336	e850f768-9f3d-4c4b-a797-29d751456bea	85aae11f-5e0f-4b5f-9faf-b3b94392ae70	\N	583e9044-5dd7-47ff-bcc0-2f29faf4dc20	2082-2083	ADM-2026-00006	2025-07-17 00:00:00	\N	0	0	0	0	0	[]	\N	active	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:18:55.155	2026-09-15 02:18:55.155	80665ddd-74c4-48f7-91d0-975366c42f9a
c68910f2-7591-4d17-9120-64015fd63b37	61c69497-182d-43fe-9f2e-94fecce8c6f3	85aae11f-5e0f-4b5f-9faf-b3b94392ae70	\N	583e9044-5dd7-47ff-bcc0-2f29faf4dc20	2082-2083	ADM-2026-00007	2025-07-17 00:00:00	\N	0	0	0	0	0	[]	\N	active	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:18:55.313	2026-09-15 02:18:55.313	80665ddd-74c4-48f7-91d0-975366c42f9a
2c914013-dce1-49a6-ab8d-848475525588	3bfda32a-ab7f-41f0-8c3f-b6ac075e4ecb	85aae11f-5e0f-4b5f-9faf-b3b94392ae70	\N	583e9044-5dd7-47ff-bcc0-2f29faf4dc20	2082-2083	ADM-2026-00008	2025-07-17 00:00:00	\N	0	0	0	0	0	[]	\N	active	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:18:55.457	2026-09-15 02:18:55.457	80665ddd-74c4-48f7-91d0-975366c42f9a
f883acf6-2a93-4b2f-90ec-de861ee7083a	938e29a5-43b2-4819-9b7d-b991ea317fd3	85aae11f-5e0f-4b5f-9faf-b3b94392ae70	\N	583e9044-5dd7-47ff-bcc0-2f29faf4dc20	2082-2083	ADM-2026-00009	2025-07-17 00:00:00	\N	0	0	0	0	0	[]	\N	active	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:18:55.615	2026-09-15 02:18:55.615	80665ddd-74c4-48f7-91d0-975366c42f9a
a3883980-6169-42c0-a6c0-231855fe87c6	c771a644-18a7-4a7a-a2ef-d0d568f3695e	85aae11f-5e0f-4b5f-9faf-b3b94392ae70	\N	583e9044-5dd7-47ff-bcc0-2f29faf4dc20	2082-2083	ADM-2026-00010	2025-07-17 00:00:00	\N	0	0	0	0	0	[]	\N	active	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:18:55.779	2026-09-15 02:18:55.779	80665ddd-74c4-48f7-91d0-975366c42f9a
87f14645-867a-4e05-bec2-39d1131f9219	fd30d615-a155-4f11-9def-3fece4eaf3f1	85aae11f-5e0f-4b5f-9faf-b3b94392ae70	\N	583e9044-5dd7-47ff-bcc0-2f29faf4dc20	2082-2083	ADM-2026-00011	2025-07-17 00:00:00	\N	0	0	0	0	0	[]	\N	active	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:18:55.921	2026-09-15 02:18:55.921	80665ddd-74c4-48f7-91d0-975366c42f9a
5e3a348c-4ccf-430f-bb20-4466ad1bf0d3	3bbd6a33-4c68-47d4-a393-27f7340e4acd	85aae11f-5e0f-4b5f-9faf-b3b94392ae70	\N	583e9044-5dd7-47ff-bcc0-2f29faf4dc20	2082-2083	ADM-2026-00012	2025-07-17 00:00:00	\N	0	0	0	0	0	[]	\N	active	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:18:56.127	2026-09-15 02:18:56.127	80665ddd-74c4-48f7-91d0-975366c42f9a
118846ea-7788-4a85-be13-172361c56cbe	196ae484-6e95-43ff-98db-b19cc50714cb	85aae11f-5e0f-4b5f-9faf-b3b94392ae70	\N	583e9044-5dd7-47ff-bcc0-2f29faf4dc20	2082-2083	ADM-2026-00013	2025-07-17 00:00:00	\N	0	0	0	0	0	[]	\N	active	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:18:56.276	2026-09-15 02:18:56.276	80665ddd-74c4-48f7-91d0-975366c42f9a
2acb56d1-80a2-4c99-8aa8-50746cddd98e	a8555472-1392-4c33-864e-74856e147c07	85aae11f-5e0f-4b5f-9faf-b3b94392ae70	\N	583e9044-5dd7-47ff-bcc0-2f29faf4dc20	2082-2083	ADM-2026-00014	2025-07-17 00:00:00	\N	0	0	0	0	0	[]	\N	active	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:18:56.428	2026-09-15 02:18:56.428	80665ddd-74c4-48f7-91d0-975366c42f9a
b8d9ce67-c3d9-4b69-bb0c-70790bd0c820	df330851-5b75-48fc-a986-6a1fe6f3b064	85aae11f-5e0f-4b5f-9faf-b3b94392ae70	\N	583e9044-5dd7-47ff-bcc0-2f29faf4dc20	2082-2083	ADM-2026-00015	2025-07-17 00:00:00	\N	0	0	0	0	0	[]	\N	active	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:18:56.577	2026-09-15 02:18:56.577	80665ddd-74c4-48f7-91d0-975366c42f9a
fd6fd731-4f6b-444d-9863-fd071357d88d	b2545600-f212-403b-8929-23d76de07461	85aae11f-5e0f-4b5f-9faf-b3b94392ae70	\N	583e9044-5dd7-47ff-bcc0-2f29faf4dc20	2082-2083	ADM-2026-00016	2025-07-17 00:00:00	\N	0	0	0	0	0	[]	\N	active	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:18:56.735	2026-09-15 02:18:56.735	80665ddd-74c4-48f7-91d0-975366c42f9a
cf600501-04a6-4b38-a8e5-3b153181cf2a	3df6439e-b3fa-439a-b301-23492a018c5f	85aae11f-5e0f-4b5f-9faf-b3b94392ae70	\N	583e9044-5dd7-47ff-bcc0-2f29faf4dc20	2082-2083	ADM-2026-00017	2025-07-17 00:00:00	\N	0	0	0	0	0	[]	\N	active	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:18:56.901	2026-09-15 02:18:56.901	80665ddd-74c4-48f7-91d0-975366c42f9a
d4cb548f-cf0e-45a5-89fa-0ae542b45af0	662d275c-99e8-4616-a3bc-fe34c09a52f3	85aae11f-5e0f-4b5f-9faf-b3b94392ae70	\N	583e9044-5dd7-47ff-bcc0-2f29faf4dc20	2082-2083	ADM-2026-00018	2025-07-17 00:00:00	\N	0	0	0	0	0	[]	\N	active	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:18:57.057	2026-09-15 02:18:57.057	80665ddd-74c4-48f7-91d0-975366c42f9a
ce9f5472-a600-4538-9ace-fd1144ec6f52	652895cb-64c6-4a72-8f3a-71d8bccb75c0	85aae11f-5e0f-4b5f-9faf-b3b94392ae70	\N	583e9044-5dd7-47ff-bcc0-2f29faf4dc20	2082-2083	ADM-2026-00019	2025-07-17 00:00:00	\N	0	0	0	0	0	[]	\N	active	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:18:57.217	2026-09-15 02:18:57.217	80665ddd-74c4-48f7-91d0-975366c42f9a
9325571d-e6d9-483b-915a-606259a5061c	f7dc6a04-c802-4a43-aa3e-77a500cd8a31	85aae11f-5e0f-4b5f-9faf-b3b94392ae70	\N	583e9044-5dd7-47ff-bcc0-2f29faf4dc20	2082-2083	ADM-2026-00020	2025-07-17 00:00:00	\N	0	0	0	0	0	[]	\N	active	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:18:57.379	2026-09-15 02:18:57.379	80665ddd-74c4-48f7-91d0-975366c42f9a
4b1f1c49-66e7-453e-8636-867aacdb8aa2	814917b8-e134-4a3b-8bd8-f4e99194d431	85aae11f-5e0f-4b5f-9faf-b3b94392ae70	\N	583e9044-5dd7-47ff-bcc0-2f29faf4dc20	2082-2083	ADM-2026-00021	2025-07-17 00:00:00	\N	0	0	0	0	0	[]	\N	active	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:18:57.613	2026-09-15 02:18:57.613	80665ddd-74c4-48f7-91d0-975366c42f9a
8956cf29-c429-4689-91cd-def402e791a0	4c31cbd0-c3d1-4c5e-a1e0-e6358d251d99	85aae11f-5e0f-4b5f-9faf-b3b94392ae70	\N	583e9044-5dd7-47ff-bcc0-2f29faf4dc20	2082-2083	ADM-2026-00022	2025-07-17 00:00:00	\N	0	0	0	0	0	[]	\N	active	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:18:57.764	2026-09-15 02:18:57.764	80665ddd-74c4-48f7-91d0-975366c42f9a
ccfb673e-eec9-4361-9562-518a2528fac9	aac78af2-16cf-4848-b505-b46eda9a39f5	85aae11f-5e0f-4b5f-9faf-b3b94392ae70	\N	583e9044-5dd7-47ff-bcc0-2f29faf4dc20	2082-2083	ADM-2026-00023	2025-07-17 00:00:00	\N	0	0	0	0	0	[]	\N	active	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:18:57.931	2026-09-15 02:18:57.931	80665ddd-74c4-48f7-91d0-975366c42f9a
8a209cd6-d033-4269-94ec-230cbb62ea2c	3cf7a8f3-303c-47a6-a0b2-d68dbf7528f8	85aae11f-5e0f-4b5f-9faf-b3b94392ae70	\N	583e9044-5dd7-47ff-bcc0-2f29faf4dc20	2082-2083	ADM-2026-00024	2025-07-17 00:00:00	\N	0	0	0	0	0	[]	\N	active	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:18:58.092	2026-09-15 02:18:58.092	80665ddd-74c4-48f7-91d0-975366c42f9a
8f5c3f3c-4b65-490a-aaee-c8717fa93bb2	89847d9d-7d0a-4ace-932e-2e23305685d7	85aae11f-5e0f-4b5f-9faf-b3b94392ae70	\N	583e9044-5dd7-47ff-bcc0-2f29faf4dc20	2082-2083	ADM-2026-00025	2025-07-17 00:00:00	\N	0	0	0	0	0	[]	\N	active	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:18:58.245	2026-09-15 02:18:58.245	80665ddd-74c4-48f7-91d0-975366c42f9a
d6ac570c-9baf-4d6f-8967-fa36eba1c587	e38d2044-2021-4da5-97f7-772653a8c294	85aae11f-5e0f-4b5f-9faf-b3b94392ae70	\N	583e9044-5dd7-47ff-bcc0-2f29faf4dc20	2082-2083	ADM-2026-00026	2025-07-17 00:00:00	\N	0	0	0	0	0	[]	\N	active	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:18:58.392	2026-09-15 02:18:58.392	80665ddd-74c4-48f7-91d0-975366c42f9a
ef1d0dd0-0b33-479f-8f20-57f5b30a0ded	d33f4f24-2333-4bf4-921b-a91dc82bf8f8	85aae11f-5e0f-4b5f-9faf-b3b94392ae70	\N	583e9044-5dd7-47ff-bcc0-2f29faf4dc20	2082-2083	ADM-2026-00027	2025-07-17 00:00:00	\N	0	0	0	0	0	[]	\N	active	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:18:58.552	2026-09-15 02:18:58.552	80665ddd-74c4-48f7-91d0-975366c42f9a
10dcbdc9-1e91-4607-9d78-ed86d06aa2f3	7e453c9e-051e-44fb-bea6-dc4df96d90f6	85aae11f-5e0f-4b5f-9faf-b3b94392ae70	\N	583e9044-5dd7-47ff-bcc0-2f29faf4dc20	2082-2083	ADM-2026-00028	2025-07-17 00:00:00	\N	0	0	0	0	0	[]	\N	active	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:18:58.71	2026-09-15 02:18:58.71	80665ddd-74c4-48f7-91d0-975366c42f9a
208d70f9-4ef1-41ba-8015-8365c77e3b73	6b58784b-bede-4771-bdaa-6f8fc276280a	85aae11f-5e0f-4b5f-9faf-b3b94392ae70	\N	583e9044-5dd7-47ff-bcc0-2f29faf4dc20	2082-2083	ADM-2026-00029	2025-07-17 00:00:00	\N	0	0	0	0	0	[]	\N	active	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:18:58.856	2026-09-15 02:18:58.856	80665ddd-74c4-48f7-91d0-975366c42f9a
ad01913d-34db-4a3a-8cd5-a98fb431250b	5e497953-aa8d-476d-b055-b08f4b5cf4ef	85aae11f-5e0f-4b5f-9faf-b3b94392ae70	\N	583e9044-5dd7-47ff-bcc0-2f29faf4dc20	2082-2083	ADM-2026-00030	2025-07-17 00:00:00	\N	0	0	0	0	0	[]	\N	active	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:18:59.033	2026-09-15 02:18:59.033	80665ddd-74c4-48f7-91d0-975366c42f9a
c06e56c5-e3be-44fa-83ac-e49c053675a0	dfb57a6c-792f-4c5a-91fe-39f306ee4df3	85aae11f-5e0f-4b5f-9faf-b3b94392ae70	\N	583e9044-5dd7-47ff-bcc0-2f29faf4dc20	2082-2083	ADM-2026-00031	2025-07-17 00:00:00	\N	0	0	0	0	0	[]	\N	active	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:18:59.187	2026-09-15 02:18:59.187	80665ddd-74c4-48f7-91d0-975366c42f9a
1fc5ca37-bfde-445d-8801-6f8e1d454ca0	642e5ad2-9f52-4be9-8fec-fb0932996f77	85aae11f-5e0f-4b5f-9faf-b3b94392ae70	\N	583e9044-5dd7-47ff-bcc0-2f29faf4dc20	2082-2083	ADM-2026-00032	2025-07-17 00:00:00	\N	0	0	0	0	0	[]	\N	active	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:18:59.338	2026-09-15 02:18:59.338	80665ddd-74c4-48f7-91d0-975366c42f9a
3d7cda7b-a448-4936-ac18-155a370ea7fd	c56239df-e3b8-43ba-8ccf-99b9515246a8	85aae11f-5e0f-4b5f-9faf-b3b94392ae70	\N	583e9044-5dd7-47ff-bcc0-2f29faf4dc20	2082-2083	ADM-2026-00033	2025-07-17 00:00:00	\N	0	0	0	0	0	[]	\N	active	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:18:59.49	2026-09-15 02:18:59.49	80665ddd-74c4-48f7-91d0-975366c42f9a
02aa9946-5fe2-4197-be45-601fbb2cc586	2f016e15-10cd-4018-9391-4fa30dc29e33	85aae11f-5e0f-4b5f-9faf-b3b94392ae70	\N	583e9044-5dd7-47ff-bcc0-2f29faf4dc20	2082-2083	ADM-2026-00034	2025-07-17 00:00:00	\N	0	0	0	0	0	[]	\N	active	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:18:59.633	2026-09-15 02:18:59.633	80665ddd-74c4-48f7-91d0-975366c42f9a
89a68042-ea1f-48d0-bca3-45d26f83fdeb	c7942b13-0314-44f9-b971-118b18f08bf4	85aae11f-5e0f-4b5f-9faf-b3b94392ae70	\N	583e9044-5dd7-47ff-bcc0-2f29faf4dc20	2082-2083	ADM-2026-00035	2025-07-17 00:00:00	\N	0	0	0	0	0	[]	\N	active	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:18:59.79	2026-09-15 02:18:59.79	80665ddd-74c4-48f7-91d0-975366c42f9a
14399f11-c280-4f4e-9eec-3272f812c1b1	46039279-2298-4fa0-9009-5edcc143e9b9	85aae11f-5e0f-4b5f-9faf-b3b94392ae70	\N	583e9044-5dd7-47ff-bcc0-2f29faf4dc20	2082-2083	ADM-2026-00036	2025-07-17 00:00:00	\N	0	0	0	0	0	[]	\N	active	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:18:59.975	2026-09-15 02:18:59.975	80665ddd-74c4-48f7-91d0-975366c42f9a
a6a3da10-2f3b-490a-9968-cf4cbdce5d7c	b62fc0dc-1fa0-4984-849f-19c53c8f9890	85aae11f-5e0f-4b5f-9faf-b3b94392ae70	\N	583e9044-5dd7-47ff-bcc0-2f29faf4dc20	2082-2083	ADM-2026-00037	2025-07-17 00:00:00	\N	0	0	0	0	0	[]	\N	active	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:00.125	2026-09-15 02:19:00.125	80665ddd-74c4-48f7-91d0-975366c42f9a
e2e5e884-0a2c-4232-aa12-aa470406e92c	4794b020-ce61-48a4-8c6f-742057ef6c94	85aae11f-5e0f-4b5f-9faf-b3b94392ae70	\N	583e9044-5dd7-47ff-bcc0-2f29faf4dc20	2082-2083	ADM-2026-00038	2025-07-17 00:00:00	\N	0	0	0	0	0	[]	\N	active	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:00.29	2026-09-15 02:19:00.29	80665ddd-74c4-48f7-91d0-975366c42f9a
b44bcb83-2182-4cf2-8fb9-af41876d40cd	3278eefb-9cbc-4e53-80d6-7947a6593cbf	85aae11f-5e0f-4b5f-9faf-b3b94392ae70	\N	583e9044-5dd7-47ff-bcc0-2f29faf4dc20	2082-2083	ADM-2026-00039	2025-07-17 00:00:00	\N	0	0	0	0	0	[]	\N	active	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:00.452	2026-09-15 02:19:00.452	80665ddd-74c4-48f7-91d0-975366c42f9a
d83f955c-df10-4611-941a-6c4f0665887c	a11a61c9-9773-4971-8f53-084df10b9325	85aae11f-5e0f-4b5f-9faf-b3b94392ae70	\N	583e9044-5dd7-47ff-bcc0-2f29faf4dc20	2082-2083	ADM-2026-00040	2025-07-17 00:00:00	\N	0	0	0	0	0	[]	\N	active	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:00.613	2026-09-15 02:19:00.613	80665ddd-74c4-48f7-91d0-975366c42f9a
79645d44-4cd0-4584-8461-d462d515201b	3af96716-5e45-4740-be9e-51b5ee5db2e0	b4ae94fe-847e-4cb3-8633-4bd8c85c1a74	\N	bc12992d-51ef-4246-bd3c-8c85770dfa5b	2083-2084	ADM-2026-00041	2026-07-17 00:00:00	\N	0	0	0	0	0	[]	\N	active	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:00.773	2026-09-15 02:19:00.773	80665ddd-74c4-48f7-91d0-975366c42f9a
9f7bc83c-cb40-4874-a242-e5fbf39a78a5	a56f04a6-5b65-4254-9bef-dfea80be8f3b	b4ae94fe-847e-4cb3-8633-4bd8c85c1a74	\N	bc12992d-51ef-4246-bd3c-8c85770dfa5b	2083-2084	ADM-2026-00042	2026-07-17 00:00:00	\N	0	0	0	0	0	[]	\N	active	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:00.92	2026-09-15 02:19:00.92	80665ddd-74c4-48f7-91d0-975366c42f9a
78e22fa4-33b3-4540-8192-d3ba6a9fe642	62a84a92-0836-4870-a1e0-c6f7c2373fb9	b4ae94fe-847e-4cb3-8633-4bd8c85c1a74	\N	bc12992d-51ef-4246-bd3c-8c85770dfa5b	2083-2084	ADM-2026-00043	2026-07-17 00:00:00	\N	0	0	0	0	0	[]	\N	active	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:01.071	2026-09-15 02:19:01.071	80665ddd-74c4-48f7-91d0-975366c42f9a
3e1a79c3-1108-46cb-abcd-808351c48dc6	4a707335-eba3-4810-ab00-a3b62951dd45	b4ae94fe-847e-4cb3-8633-4bd8c85c1a74	\N	bc12992d-51ef-4246-bd3c-8c85770dfa5b	2083-2084	ADM-2026-00044	2026-07-17 00:00:00	\N	0	0	0	0	0	[]	\N	active	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:01.235	2026-09-15 02:19:01.235	80665ddd-74c4-48f7-91d0-975366c42f9a
b99fcdf0-22c9-46d7-a513-18736ff534ac	46c819df-f5e5-4582-bdc6-d42acea955be	b4ae94fe-847e-4cb3-8633-4bd8c85c1a74	\N	bc12992d-51ef-4246-bd3c-8c85770dfa5b	2083-2084	ADM-2026-00045	2026-07-17 00:00:00	\N	0	0	0	0	0	[]	\N	active	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:01.388	2026-09-15 02:19:01.388	80665ddd-74c4-48f7-91d0-975366c42f9a
0727d37e-b50c-40f6-abfc-b156e1fd526c	72a70d8e-cbc7-489d-85d8-4342d88382e2	b4ae94fe-847e-4cb3-8633-4bd8c85c1a74	\N	bc12992d-51ef-4246-bd3c-8c85770dfa5b	2083-2084	ADM-2026-00046	2026-07-17 00:00:00	\N	0	0	0	0	0	[]	\N	active	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:01.539	2026-09-15 02:19:01.539	80665ddd-74c4-48f7-91d0-975366c42f9a
7182d4f0-591d-4ed9-a7b0-5460471a6c31	ca9a1905-0940-499c-a605-402727e4d8f8	b4ae94fe-847e-4cb3-8633-4bd8c85c1a74	\N	bc12992d-51ef-4246-bd3c-8c85770dfa5b	2083-2084	ADM-2026-00047	2026-07-17 00:00:00	\N	0	0	0	0	0	[]	\N	active	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:01.699	2026-09-15 02:19:01.699	80665ddd-74c4-48f7-91d0-975366c42f9a
d6cb436e-3012-40d4-8a02-4f0c4244fd3c	24b26ebd-8e74-4230-845b-3385c0088165	b4ae94fe-847e-4cb3-8633-4bd8c85c1a74	\N	bc12992d-51ef-4246-bd3c-8c85770dfa5b	2083-2084	ADM-2026-00048	2026-07-17 00:00:00	\N	0	0	0	0	0	[]	\N	active	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:01.885	2026-09-15 02:19:01.885	80665ddd-74c4-48f7-91d0-975366c42f9a
66ccd629-ad17-4887-a98b-688421577327	aca439a7-1160-4c6d-a16f-07e7a42f3c41	b4ae94fe-847e-4cb3-8633-4bd8c85c1a74	\N	bc12992d-51ef-4246-bd3c-8c85770dfa5b	2083-2084	ADM-2026-00049	2026-07-17 00:00:00	\N	0	0	0	0	0	[]	\N	active	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:02.053	2026-09-15 02:19:02.053	80665ddd-74c4-48f7-91d0-975366c42f9a
d69c7656-6932-4a66-9599-d80823b94456	b8934bbb-2fe3-4ec0-8650-075cb7afa3bc	b4ae94fe-847e-4cb3-8633-4bd8c85c1a74	\N	bc12992d-51ef-4246-bd3c-8c85770dfa5b	2083-2084	ADM-2026-00050	2026-07-17 00:00:00	\N	0	0	0	0	0	[]	\N	active	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:02.219	2026-09-15 02:19:02.219	80665ddd-74c4-48f7-91d0-975366c42f9a
66453627-7fa5-48f3-8a42-4e74f5e86328	1cb86c03-b060-44e6-ad78-a3c1b59f6b52	b4ae94fe-847e-4cb3-8633-4bd8c85c1a74	\N	bc12992d-51ef-4246-bd3c-8c85770dfa5b	2083-2084	ADM-2026-00051	2026-07-17 00:00:00	\N	0	0	0	0	0	[]	\N	active	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:02.372	2026-09-15 02:19:02.372	80665ddd-74c4-48f7-91d0-975366c42f9a
07cfc132-a54f-4d84-8f00-0c94f009efc0	b10f34ea-f58f-466c-9828-59d458f46f8c	b4ae94fe-847e-4cb3-8633-4bd8c85c1a74	\N	bc12992d-51ef-4246-bd3c-8c85770dfa5b	2083-2084	ADM-2026-00052	2026-07-17 00:00:00	\N	0	0	0	0	0	[]	\N	active	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:02.529	2026-09-15 02:19:02.529	80665ddd-74c4-48f7-91d0-975366c42f9a
7db6f173-e780-4b6b-9574-3dae51b4d1f0	60ad8d7a-7819-441a-8397-9b290dc57631	b4ae94fe-847e-4cb3-8633-4bd8c85c1a74	\N	bc12992d-51ef-4246-bd3c-8c85770dfa5b	2083-2084	ADM-2026-00053	2026-07-17 00:00:00	\N	0	0	0	0	0	[]	\N	active	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:02.687	2026-09-15 02:19:02.687	80665ddd-74c4-48f7-91d0-975366c42f9a
db7e713b-675f-4d74-b2ff-c2e21d0fdc4c	a19d1bd7-7c19-4afc-b1d1-4a233b061e07	b4ae94fe-847e-4cb3-8633-4bd8c85c1a74	\N	bc12992d-51ef-4246-bd3c-8c85770dfa5b	2083-2084	ADM-2026-00054	2026-07-17 00:00:00	\N	0	0	0	0	0	[]	\N	active	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:02.834	2026-09-15 02:19:02.834	80665ddd-74c4-48f7-91d0-975366c42f9a
9b66cc86-bc8b-43f4-bc62-d4b684b28622	4e43e759-5f81-4be1-ac3c-4372e811cb9e	b4ae94fe-847e-4cb3-8633-4bd8c85c1a74	\N	bc12992d-51ef-4246-bd3c-8c85770dfa5b	2083-2084	ADM-2026-00055	2026-07-17 00:00:00	\N	0	0	0	0	0	[]	\N	active	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:02.988	2026-09-15 02:19:02.988	80665ddd-74c4-48f7-91d0-975366c42f9a
f58695fb-3660-43ee-8868-d53c26db5bd9	e46b74c6-95e6-4113-9378-95428902a7b4	b4ae94fe-847e-4cb3-8633-4bd8c85c1a74	\N	bc12992d-51ef-4246-bd3c-8c85770dfa5b	2083-2084	ADM-2026-00056	2026-07-17 00:00:00	\N	0	0	0	0	0	[]	\N	active	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:03.141	2026-09-15 02:19:03.141	80665ddd-74c4-48f7-91d0-975366c42f9a
02bbef39-1421-42f5-b4f2-0815662c8bd7	a75dae93-04c6-4891-918b-c0f2e8bb3ffd	b4ae94fe-847e-4cb3-8633-4bd8c85c1a74	\N	bc12992d-51ef-4246-bd3c-8c85770dfa5b	2083-2084	ADM-2026-00057	2026-07-17 00:00:00	\N	0	0	0	0	0	[]	\N	active	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:03.303	2026-09-15 02:19:03.303	80665ddd-74c4-48f7-91d0-975366c42f9a
ff995d59-0fb9-40bd-8461-feb1410e0763	5bb999c4-d663-4c55-ad3f-e86abbb033a4	b4ae94fe-847e-4cb3-8633-4bd8c85c1a74	\N	bc12992d-51ef-4246-bd3c-8c85770dfa5b	2083-2084	ADM-2026-00058	2026-07-17 00:00:00	\N	0	0	0	0	0	[]	\N	active	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:03.45	2026-09-15 02:19:03.45	80665ddd-74c4-48f7-91d0-975366c42f9a
c74167fb-91f7-4e81-9c73-78d0c82f340d	61c14687-6401-480d-9431-e574114159ff	b4ae94fe-847e-4cb3-8633-4bd8c85c1a74	\N	bc12992d-51ef-4246-bd3c-8c85770dfa5b	2083-2084	ADM-2026-00059	2026-07-17 00:00:00	\N	0	0	0	0	0	[]	\N	active	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:03.603	2026-09-15 02:19:03.603	80665ddd-74c4-48f7-91d0-975366c42f9a
3fde92c6-b20f-4422-beea-ecb707c0e203	98f4d2f3-c4b6-4962-adf2-eb62778ebef2	b4ae94fe-847e-4cb3-8633-4bd8c85c1a74	\N	bc12992d-51ef-4246-bd3c-8c85770dfa5b	2083-2084	ADM-2026-00060	2026-07-17 00:00:00	\N	0	0	0	0	0	[]	\N	active	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:03.761	2026-09-15 02:19:03.761	80665ddd-74c4-48f7-91d0-975366c42f9a
87ee6815-556f-4d83-a4f2-9252a65c7199	9af9b249-3b96-482a-ac59-a0804a714f93	b4ae94fe-847e-4cb3-8633-4bd8c85c1a74	\N	bc12992d-51ef-4246-bd3c-8c85770dfa5b	2083-2084	ADM-2026-00061	2026-07-17 00:00:00	\N	0	0	0	0	0	[]	\N	active	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:03.926	2026-09-15 02:19:03.926	80665ddd-74c4-48f7-91d0-975366c42f9a
757cdae7-28b3-4ba2-8f9a-f2b20fea8aab	87846d1c-4ac6-4cf7-96c8-b7160e51243d	b4ae94fe-847e-4cb3-8633-4bd8c85c1a74	\N	bc12992d-51ef-4246-bd3c-8c85770dfa5b	2083-2084	ADM-2026-00062	2026-07-17 00:00:00	\N	0	0	0	0	0	[]	\N	active	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:04.092	2026-09-15 02:19:04.092	80665ddd-74c4-48f7-91d0-975366c42f9a
e020dfab-2778-4d64-9ebd-9f2f71fa5225	3172e1cc-1de1-41ac-830a-5f32890ab1c7	b4ae94fe-847e-4cb3-8633-4bd8c85c1a74	\N	bc12992d-51ef-4246-bd3c-8c85770dfa5b	2083-2084	ADM-2026-00063	2026-07-17 00:00:00	\N	0	0	0	0	0	[]	\N	active	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:04.257	2026-09-15 02:19:04.257	80665ddd-74c4-48f7-91d0-975366c42f9a
2cfaf3eb-eca2-44f2-be10-90f33afaf62a	c789c326-1d64-41e3-89a7-e4d65ba9fb28	b4ae94fe-847e-4cb3-8633-4bd8c85c1a74	\N	bc12992d-51ef-4246-bd3c-8c85770dfa5b	2083-2084	ADM-2026-00064	2026-07-17 00:00:00	\N	0	0	0	0	0	[]	\N	active	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:04.411	2026-09-15 02:19:04.411	80665ddd-74c4-48f7-91d0-975366c42f9a
5cdfc67e-4fea-4feb-95e5-69fa0a63c76b	2c85bda1-2fbe-42d3-9ad4-3184eedb07cd	b4ae94fe-847e-4cb3-8633-4bd8c85c1a74	\N	bc12992d-51ef-4246-bd3c-8c85770dfa5b	2083-2084	ADM-2026-00065	2026-07-17 00:00:00	\N	0	0	0	0	0	[]	\N	active	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:04.565	2026-09-15 02:19:04.565	80665ddd-74c4-48f7-91d0-975366c42f9a
fd26b614-85f2-4d1b-b5f2-8ea8ed8419f4	2dbc26ce-2f3e-4814-9cdd-b3df1ae87405	b4ae94fe-847e-4cb3-8633-4bd8c85c1a74	\N	bc12992d-51ef-4246-bd3c-8c85770dfa5b	2083-2084	ADM-2026-00066	2026-07-17 00:00:00	\N	0	0	0	0	0	[]	\N	active	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:04.708	2026-09-15 02:19:04.708	80665ddd-74c4-48f7-91d0-975366c42f9a
cd65c446-b266-4c5f-aa98-082e68fd4fb1	231756cb-2eaa-4d02-9e48-2315c63d0e95	b4ae94fe-847e-4cb3-8633-4bd8c85c1a74	\N	bc12992d-51ef-4246-bd3c-8c85770dfa5b	2083-2084	ADM-2026-00067	2026-07-17 00:00:00	\N	0	0	0	0	0	[]	\N	active	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:04.859	2026-09-15 02:19:04.859	80665ddd-74c4-48f7-91d0-975366c42f9a
beff59d8-50d2-4415-87cd-eac6a35819d4	e9ac7df3-7be2-4fdb-a0dd-63eca447b3ec	b4ae94fe-847e-4cb3-8633-4bd8c85c1a74	\N	bc12992d-51ef-4246-bd3c-8c85770dfa5b	2083-2084	ADM-2026-00068	2026-07-17 00:00:00	\N	0	0	0	0	0	[]	\N	active	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:05.019	2026-09-15 02:19:05.019	80665ddd-74c4-48f7-91d0-975366c42f9a
b40f9d32-f7ae-4663-8f75-3954d8db872c	024b3d94-2b0c-4db2-90a6-6589d59e6af5	b4ae94fe-847e-4cb3-8633-4bd8c85c1a74	\N	bc12992d-51ef-4246-bd3c-8c85770dfa5b	2083-2084	ADM-2026-00069	2026-07-17 00:00:00	\N	0	0	0	0	0	[]	\N	active	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:05.177	2026-09-15 02:19:05.177	80665ddd-74c4-48f7-91d0-975366c42f9a
c8d7901c-001a-4f1f-977e-70b8343e3550	037273b3-e062-4117-bcde-9f603c1d5862	b4ae94fe-847e-4cb3-8633-4bd8c85c1a74	\N	bc12992d-51ef-4246-bd3c-8c85770dfa5b	2083-2084	ADM-2026-00070	2026-07-17 00:00:00	\N	0	0	0	0	0	[]	\N	active	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:05.338	2026-09-15 02:19:05.338	80665ddd-74c4-48f7-91d0-975366c42f9a
f73bfe1e-f195-4541-968d-f504db8b41a3	87e5acc1-58b1-4e8b-b856-9e644c25045e	b4ae94fe-847e-4cb3-8633-4bd8c85c1a74	\N	bc12992d-51ef-4246-bd3c-8c85770dfa5b	2083-2084	ADM-2026-00071	2026-07-17 00:00:00	\N	0	0	0	0	0	[]	\N	active	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:05.496	2026-09-15 02:19:05.496	80665ddd-74c4-48f7-91d0-975366c42f9a
e9fd81be-62ec-4221-bd00-4738a9404727	418a0109-e00c-4381-a1df-f6466c33790c	23a2108f-97e9-41d0-b37b-a068b4865da8	\N	4d37435f-17e3-4e65-9772-bf2c0e71f182	2081-2082	ADM-2026-00072	2024-07-16 00:00:00	\N	0	0	0	0	0	[]	\N	active	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:05.666	2026-09-15 02:19:05.666	80665ddd-74c4-48f7-91d0-975366c42f9a
efaca3cb-e925-4b4c-b4e2-66a843d583c2	aa1da4b8-55e1-4054-b69a-bb0fc9557cd3	23a2108f-97e9-41d0-b37b-a068b4865da8	\N	4d37435f-17e3-4e65-9772-bf2c0e71f182	2081-2082	ADM-2026-00073	2024-07-16 00:00:00	\N	0	0	0	0	0	[]	\N	active	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:05.817	2026-09-15 02:19:05.817	80665ddd-74c4-48f7-91d0-975366c42f9a
9cf98efe-c2ba-49d6-b8f8-ac6c7cc5bf4a	b1c2b4eb-0a00-42d0-b301-f169bc75af32	23a2108f-97e9-41d0-b37b-a068b4865da8	\N	4d37435f-17e3-4e65-9772-bf2c0e71f182	2081-2082	ADM-2026-00074	2024-07-16 00:00:00	\N	0	0	0	0	0	[]	\N	active	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:05.967	2026-09-15 02:19:05.967	80665ddd-74c4-48f7-91d0-975366c42f9a
32f79283-a689-478f-8b74-d06ca532f264	cc8106ed-80d3-4ecf-9ddf-f45a88c47870	23a2108f-97e9-41d0-b37b-a068b4865da8	\N	4d37435f-17e3-4e65-9772-bf2c0e71f182	2081-2082	ADM-2026-00075	2024-07-16 00:00:00	\N	0	0	0	0	0	[]	\N	active	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:06.121	2026-09-15 02:19:06.121	80665ddd-74c4-48f7-91d0-975366c42f9a
63696f39-bb16-4e4f-9200-caf707b372fa	c4a825ae-36f0-4949-90e5-84301994acc3	23a2108f-97e9-41d0-b37b-a068b4865da8	\N	4d37435f-17e3-4e65-9772-bf2c0e71f182	2081-2082	ADM-2026-00076	2024-07-16 00:00:00	\N	0	0	0	0	0	[]	\N	active	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:06.274	2026-09-15 02:19:06.274	80665ddd-74c4-48f7-91d0-975366c42f9a
3eec2fdb-c704-462d-8c04-81f919a3b63c	647ea51d-e84c-4efd-a2ce-a7eb27a8243d	23a2108f-97e9-41d0-b37b-a068b4865da8	\N	4d37435f-17e3-4e65-9772-bf2c0e71f182	2081-2082	ADM-2026-00077	2024-07-16 00:00:00	\N	0	0	0	0	0	[]	\N	active	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:06.425	2026-09-15 02:19:06.425	80665ddd-74c4-48f7-91d0-975366c42f9a
769af95e-34e2-4bd0-9b64-1d615d0a3de1	dc74dba0-f5c1-409d-a744-3d153dbc8fa9	23a2108f-97e9-41d0-b37b-a068b4865da8	\N	4d37435f-17e3-4e65-9772-bf2c0e71f182	2081-2082	ADM-2026-00078	2024-07-16 00:00:00	\N	0	0	0	0	0	[]	\N	active	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:06.573	2026-09-15 02:19:06.573	80665ddd-74c4-48f7-91d0-975366c42f9a
8972ccf7-bd37-44fe-a85b-cbdfb7fefb9d	8a24afc0-d165-4558-81c5-023a64e1bd82	23a2108f-97e9-41d0-b37b-a068b4865da8	\N	4d37435f-17e3-4e65-9772-bf2c0e71f182	2081-2082	ADM-2026-00079	2024-07-16 00:00:00	\N	0	0	0	0	0	[]	\N	active	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:06.727	2026-09-15 02:19:06.727	80665ddd-74c4-48f7-91d0-975366c42f9a
4f81527f-f502-429f-b609-bdb8224555db	180a2635-6a80-47d9-9be1-063f2cdbed9a	23a2108f-97e9-41d0-b37b-a068b4865da8	\N	4d37435f-17e3-4e65-9772-bf2c0e71f182	2081-2082	ADM-2026-00080	2024-07-16 00:00:00	\N	0	0	0	0	0	[]	\N	active	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:06.878	2026-09-15 02:19:06.878	80665ddd-74c4-48f7-91d0-975366c42f9a
62d9e5f1-11ea-4317-8b6d-9736c562000d	452d75a3-7dfe-4320-879c-a9f59b29d985	23a2108f-97e9-41d0-b37b-a068b4865da8	\N	4d37435f-17e3-4e65-9772-bf2c0e71f182	2081-2082	ADM-2026-00081	2024-07-16 00:00:00	\N	0	0	0	0	0	[]	\N	active	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:07.022	2026-09-15 02:19:07.022	80665ddd-74c4-48f7-91d0-975366c42f9a
950044f8-ceba-4b46-99d1-fa99cdc57214	338c65ee-6285-4d9b-bbdb-5de35b3caa9f	23a2108f-97e9-41d0-b37b-a068b4865da8	\N	4d37435f-17e3-4e65-9772-bf2c0e71f182	2081-2082	ADM-2026-00082	2024-07-16 00:00:00	\N	0	0	0	0	0	[]	\N	active	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:07.181	2026-09-15 02:19:07.181	80665ddd-74c4-48f7-91d0-975366c42f9a
ea812798-446b-4f12-aefc-ce025b8a57d6	ef35896b-50d7-4972-a1c4-8d64add79979	23a2108f-97e9-41d0-b37b-a068b4865da8	\N	4d37435f-17e3-4e65-9772-bf2c0e71f182	2081-2082	ADM-2026-00083	2024-07-16 00:00:00	\N	0	0	0	0	0	[]	\N	active	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:07.326	2026-09-15 02:19:07.326	80665ddd-74c4-48f7-91d0-975366c42f9a
84337b49-422c-4e08-a9bb-cc6d6f9af13c	c1d01796-1f10-4efb-ae27-2f6681429643	23a2108f-97e9-41d0-b37b-a068b4865da8	\N	4d37435f-17e3-4e65-9772-bf2c0e71f182	2081-2082	ADM-2026-00084	2024-07-16 00:00:00	\N	0	0	0	0	0	[]	\N	active	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:07.473	2026-09-15 02:19:07.473	80665ddd-74c4-48f7-91d0-975366c42f9a
62fc9b6e-0162-44d0-a917-a862a2074704	d8fa3427-27bb-46be-ade9-bc33a8b166f1	23a2108f-97e9-41d0-b37b-a068b4865da8	\N	4d37435f-17e3-4e65-9772-bf2c0e71f182	2081-2082	ADM-2026-00085	2024-07-16 00:00:00	\N	0	0	0	0	0	[]	\N	active	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:07.622	2026-09-15 02:19:07.622	80665ddd-74c4-48f7-91d0-975366c42f9a
4635108b-fdd6-4065-9e40-4616cb55ba6a	8dc64604-7b2b-425e-bf8a-30959d476012	23a2108f-97e9-41d0-b37b-a068b4865da8	\N	4d37435f-17e3-4e65-9772-bf2c0e71f182	2081-2082	ADM-2026-00086	2024-07-16 00:00:00	\N	0	0	0	0	0	[]	\N	active	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:07.791	2026-09-15 02:19:07.791	80665ddd-74c4-48f7-91d0-975366c42f9a
587d9a61-c6a7-45ab-b466-417e0a9c7c5b	0f234e74-bec2-49f8-9d58-86f1d832a679	23a2108f-97e9-41d0-b37b-a068b4865da8	\N	4d37435f-17e3-4e65-9772-bf2c0e71f182	2081-2082	ADM-2026-00087	2024-07-16 00:00:00	\N	0	0	0	0	0	[]	\N	active	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:08.003	2026-09-15 02:19:08.003	80665ddd-74c4-48f7-91d0-975366c42f9a
785b11c9-3cfd-4ffd-8db6-5a6d3007c472	b7b53f05-0ba8-4612-bb3e-3fdfa01ade8f	23a2108f-97e9-41d0-b37b-a068b4865da8	\N	4d37435f-17e3-4e65-9772-bf2c0e71f182	2081-2082	ADM-2026-00088	2024-07-16 00:00:00	\N	0	0	0	0	0	[]	\N	active	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:08.153	2026-09-15 02:19:08.153	80665ddd-74c4-48f7-91d0-975366c42f9a
5992dbf6-1587-49fb-8e8d-f72c6c4746ca	ffa7de76-95a5-438a-ae5c-8cb45013c95a	23a2108f-97e9-41d0-b37b-a068b4865da8	\N	4d37435f-17e3-4e65-9772-bf2c0e71f182	2081-2082	ADM-2026-00089	2024-07-16 00:00:00	\N	0	0	0	0	0	[]	\N	active	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:08.314	2026-09-15 02:19:08.314	80665ddd-74c4-48f7-91d0-975366c42f9a
12b44d72-7cd3-4c5d-a3ad-3427c541b2c7	3e8aa7af-4551-439c-8988-51ce8899bb6c	23a2108f-97e9-41d0-b37b-a068b4865da8	\N	4d37435f-17e3-4e65-9772-bf2c0e71f182	2081-2082	ADM-2026-00090	2024-07-16 00:00:00	\N	0	0	0	0	0	[]	\N	active	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:08.482	2026-09-15 02:19:08.482	80665ddd-74c4-48f7-91d0-975366c42f9a
25ef6267-fa14-40b6-9925-3d23202ac5ef	2ad8724f-37fb-4a45-ba0c-bf9288c8b28c	23a2108f-97e9-41d0-b37b-a068b4865da8	\N	4d37435f-17e3-4e65-9772-bf2c0e71f182	2081-2082	ADM-2026-00091	2024-07-16 00:00:00	\N	0	0	0	0	0	[]	\N	active	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:08.64	2026-09-15 02:19:08.64	80665ddd-74c4-48f7-91d0-975366c42f9a
b52c215d-5aa9-4347-9d88-c1208b2388dd	400d855e-fc6c-41de-9453-b529c755e9ff	23a2108f-97e9-41d0-b37b-a068b4865da8	\N	4d37435f-17e3-4e65-9772-bf2c0e71f182	2081-2082	ADM-2026-00092	2024-07-16 00:00:00	\N	0	0	0	0	0	[]	\N	active	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:08.789	2026-09-15 02:19:08.789	80665ddd-74c4-48f7-91d0-975366c42f9a
ebe8dd86-7bdb-457c-9a3c-c3b8b2f6d0ea	65e5e7cd-839d-453d-8112-d5fdfc518330	23a2108f-97e9-41d0-b37b-a068b4865da8	\N	4d37435f-17e3-4e65-9772-bf2c0e71f182	2081-2082	ADM-2026-00093	2024-07-16 00:00:00	\N	0	0	0	0	0	[]	\N	active	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:08.939	2026-09-15 02:19:08.939	80665ddd-74c4-48f7-91d0-975366c42f9a
bd85b486-7a84-4581-8220-f28068990ac0	83c5bab1-f55f-4325-ac15-972a5e301c53	23a2108f-97e9-41d0-b37b-a068b4865da8	\N	4d37435f-17e3-4e65-9772-bf2c0e71f182	2081-2082	ADM-2026-00094	2024-07-16 00:00:00	\N	0	0	0	0	0	[]	\N	active	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:09.104	2026-09-15 02:19:09.104	80665ddd-74c4-48f7-91d0-975366c42f9a
f77540c2-2f9c-4186-a582-20e3935006bb	583c255f-b2c1-40d9-8905-8b536777e905	23a2108f-97e9-41d0-b37b-a068b4865da8	\N	4d37435f-17e3-4e65-9772-bf2c0e71f182	2081-2082	ADM-2026-00095	2024-07-16 00:00:00	\N	0	0	0	0	0	[]	\N	active	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:09.258	2026-09-15 02:19:09.258	80665ddd-74c4-48f7-91d0-975366c42f9a
f2a97aea-8b43-4fb0-99d3-9afbdb1e4f49	7d4184ed-56d3-4f54-be8d-bbfcb0f8bff7	23a2108f-97e9-41d0-b37b-a068b4865da8	\N	4d37435f-17e3-4e65-9772-bf2c0e71f182	2081-2082	ADM-2026-00096	2024-07-16 00:00:00	\N	0	0	0	0	0	[]	\N	active	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:09.413	2026-09-15 02:19:09.413	80665ddd-74c4-48f7-91d0-975366c42f9a
e4bb20e4-b125-433e-bb30-1cc0b1618a50	34068999-7e91-48e5-a7e7-5dcf681a353b	23a2108f-97e9-41d0-b37b-a068b4865da8	\N	4d37435f-17e3-4e65-9772-bf2c0e71f182	2081-2082	ADM-2026-00097	2024-07-16 00:00:00	\N	0	0	0	0	0	[]	\N	active	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:09.573	2026-09-15 02:19:09.573	80665ddd-74c4-48f7-91d0-975366c42f9a
80203060-6b71-4e18-8e91-f0b2978a9858	893b00da-10d6-4ae2-91a1-69023d01dcc8	23a2108f-97e9-41d0-b37b-a068b4865da8	\N	4d37435f-17e3-4e65-9772-bf2c0e71f182	2081-2082	ADM-2026-00098	2024-07-16 00:00:00	\N	0	0	0	0	0	[]	\N	active	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:09.731	2026-09-15 02:19:09.731	80665ddd-74c4-48f7-91d0-975366c42f9a
008f8816-d49f-4784-aab0-68f15fd6ce96	3332a340-82ca-42fb-ad8e-c10cca5e65dc	23a2108f-97e9-41d0-b37b-a068b4865da8	\N	4d37435f-17e3-4e65-9772-bf2c0e71f182	2081-2082	ADM-2026-00099	2024-07-16 00:00:00	\N	0	0	0	0	0	[]	\N	active	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:09.88	2026-09-15 02:19:09.88	80665ddd-74c4-48f7-91d0-975366c42f9a
55f316db-273f-4908-8fb3-253409267a15	74a12888-81df-46f1-8a2a-d244aff5bb9e	23a2108f-97e9-41d0-b37b-a068b4865da8	\N	4d37435f-17e3-4e65-9772-bf2c0e71f182	2081-2082	ADM-2026-00100	2024-07-16 00:00:00	\N	0	0	0	0	0	[]	\N	active	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:10.049	2026-09-15 02:19:10.049	80665ddd-74c4-48f7-91d0-975366c42f9a
8eed98ac-1b40-42f0-8d69-0ec994030c14	2c598626-db79-4b24-b4d3-0a21f1f01aa0	2dcf7d77-6f31-4e65-b72d-ad63cab09941	\N	8988b125-47be-4b4d-bd03-98dc7f8c5303	2082-2083	ADM-2026-00001	2025-07-17 00:00:00	\N	0	0	0	0	0	[]	\N	active	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:20:57.347	2026-09-15 02:20:57.347	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
ef059f8f-b54d-4b85-828e-747b19bbc994	23c594c3-70d1-45cd-932c-8460ac09de96	2dcf7d77-6f31-4e65-b72d-ad63cab09941	\N	8988b125-47be-4b4d-bd03-98dc7f8c5303	2082-2083	ADM-2026-00002	2025-07-17 00:00:00	\N	0	0	0	0	0	[]	\N	active	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:20:57.533	2026-09-15 02:20:57.533	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
09766f0d-ca38-42da-886d-71ea18346f34	de40c901-529a-49dc-b72b-e4db19ced45f	2dcf7d77-6f31-4e65-b72d-ad63cab09941	\N	8988b125-47be-4b4d-bd03-98dc7f8c5303	2082-2083	ADM-2026-00003	2025-07-17 00:00:00	\N	0	0	0	0	0	[]	\N	active	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:20:57.685	2026-09-15 02:20:57.685	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
e643d876-4507-4cc2-98ce-78fc3053fe18	6055c477-9007-4e81-a8d4-a470fee23e9d	2dcf7d77-6f31-4e65-b72d-ad63cab09941	\N	8988b125-47be-4b4d-bd03-98dc7f8c5303	2082-2083	ADM-2026-00004	2025-07-17 00:00:00	\N	0	0	0	0	0	[]	\N	active	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:20:57.834	2026-09-15 02:20:57.834	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
96f3d303-f765-4548-8f5e-48349e6d88e9	858e95cb-3e81-45cb-b71c-3eb55e9bff7a	2dcf7d77-6f31-4e65-b72d-ad63cab09941	\N	8988b125-47be-4b4d-bd03-98dc7f8c5303	2082-2083	ADM-2026-00005	2025-07-17 00:00:00	\N	0	0	0	0	0	[]	\N	active	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:20:57.995	2026-09-15 02:20:57.995	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
a1c1bd69-9fa9-4290-a77d-f68dd129cfcb	99b664b8-ea32-4fee-98c7-7095cd9bcc24	2dcf7d77-6f31-4e65-b72d-ad63cab09941	\N	8988b125-47be-4b4d-bd03-98dc7f8c5303	2082-2083	ADM-2026-00006	2025-07-17 00:00:00	\N	0	0	0	0	0	[]	\N	active	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:20:58.145	2026-09-15 02:20:58.145	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
9b87dd64-21c6-4062-b3d8-5181f946a862	014b39d8-80e7-44bd-8f75-6c77799d3c28	2dcf7d77-6f31-4e65-b72d-ad63cab09941	\N	8988b125-47be-4b4d-bd03-98dc7f8c5303	2082-2083	ADM-2026-00007	2025-07-17 00:00:00	\N	0	0	0	0	0	[]	\N	active	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:20:58.29	2026-09-15 02:20:58.29	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
4b3b1d38-1fbe-495c-8da3-af80dd242e57	b0a3e5bd-d170-4897-91c0-dbc9e67b50b6	2dcf7d77-6f31-4e65-b72d-ad63cab09941	\N	8988b125-47be-4b4d-bd03-98dc7f8c5303	2082-2083	ADM-2026-00008	2025-07-17 00:00:00	\N	0	0	0	0	0	[]	\N	active	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:20:58.439	2026-09-15 02:20:58.439	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
817ee1ad-ef4b-4e77-b0fd-574aad81612b	406ee773-08be-4903-acaa-95ad37f823e7	2dcf7d77-6f31-4e65-b72d-ad63cab09941	\N	8988b125-47be-4b4d-bd03-98dc7f8c5303	2082-2083	ADM-2026-00009	2025-07-17 00:00:00	\N	0	0	0	0	0	[]	\N	active	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:20:58.585	2026-09-15 02:20:58.585	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
e4e7bda4-26f2-4335-a18a-e887745fdb7e	e6a602cc-cc44-4976-84ac-cf60dd003c02	2dcf7d77-6f31-4e65-b72d-ad63cab09941	\N	8988b125-47be-4b4d-bd03-98dc7f8c5303	2082-2083	ADM-2026-00010	2025-07-17 00:00:00	\N	0	0	0	0	0	[]	\N	active	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:20:58.735	2026-09-15 02:20:58.735	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
f66396b9-f1e3-40fb-9566-6bc15d0cc733	f84e365b-d460-4ef3-8921-22c3e85846e2	2dcf7d77-6f31-4e65-b72d-ad63cab09941	\N	8988b125-47be-4b4d-bd03-98dc7f8c5303	2082-2083	ADM-2026-00011	2025-07-17 00:00:00	\N	0	0	0	0	0	[]	\N	active	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:20:58.893	2026-09-15 02:20:58.893	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
db3ef46e-7478-45a6-bf85-41413b9b25e7	600aef7a-a071-45cf-b5c8-90bfe7eae817	2dcf7d77-6f31-4e65-b72d-ad63cab09941	\N	8988b125-47be-4b4d-bd03-98dc7f8c5303	2082-2083	ADM-2026-00012	2025-07-17 00:00:00	\N	0	0	0	0	0	[]	\N	active	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:20:59.053	2026-09-15 02:20:59.053	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
3bf9c0ed-56a7-4dad-969d-0cc5b27b24fa	5f746ced-726e-4b55-90c7-cee004dfdc67	2dcf7d77-6f31-4e65-b72d-ad63cab09941	\N	8988b125-47be-4b4d-bd03-98dc7f8c5303	2082-2083	ADM-2026-00013	2025-07-17 00:00:00	\N	0	0	0	0	0	[]	\N	active	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:20:59.198	2026-09-15 02:20:59.198	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
d04cbcb2-75a2-47ce-86a4-023c0ece14ee	b1304a3e-d81e-499d-92c5-719cbd0d772f	2dcf7d77-6f31-4e65-b72d-ad63cab09941	\N	8988b125-47be-4b4d-bd03-98dc7f8c5303	2082-2083	ADM-2026-00014	2025-07-17 00:00:00	\N	0	0	0	0	0	[]	\N	active	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:20:59.343	2026-09-15 02:20:59.343	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
3a8dad16-c6ed-4a22-97c1-f738576d64fd	6de8d651-28b6-434e-a6ff-38f44a10be84	2dcf7d77-6f31-4e65-b72d-ad63cab09941	\N	8988b125-47be-4b4d-bd03-98dc7f8c5303	2082-2083	ADM-2026-00015	2025-07-17 00:00:00	\N	0	0	0	0	0	[]	\N	active	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:20:59.492	2026-09-15 02:20:59.492	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
e1923cdd-0e5f-489c-8244-5d7546ea0b81	9f13f2a1-655e-4366-ab5e-4b63aa4b36f6	2dcf7d77-6f31-4e65-b72d-ad63cab09941	\N	8988b125-47be-4b4d-bd03-98dc7f8c5303	2082-2083	ADM-2026-00016	2025-07-17 00:00:00	\N	0	0	0	0	0	[]	\N	active	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:20:59.653	2026-09-15 02:20:59.653	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
d4a5d33d-5642-4490-841d-9e05196b96f1	08013bd2-11cf-4005-8f40-dda7617533f7	2dcf7d77-6f31-4e65-b72d-ad63cab09941	\N	8988b125-47be-4b4d-bd03-98dc7f8c5303	2082-2083	ADM-2026-00017	2025-07-17 00:00:00	\N	0	0	0	0	0	[]	\N	active	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:20:59.801	2026-09-15 02:20:59.801	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
b1d55764-c53f-4242-841b-b44f959a4fa1	7e9e2764-e1bb-44de-8a6e-28889bd41c1c	2dcf7d77-6f31-4e65-b72d-ad63cab09941	\N	8988b125-47be-4b4d-bd03-98dc7f8c5303	2082-2083	ADM-2026-00018	2025-07-17 00:00:00	\N	0	0	0	0	0	[]	\N	active	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:20:59.993	2026-09-15 02:20:59.993	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
79b62dc6-fea4-4db3-a20e-2899194bb04e	899671ac-4db9-4eee-8e64-f4f771469479	2dcf7d77-6f31-4e65-b72d-ad63cab09941	\N	8988b125-47be-4b4d-bd03-98dc7f8c5303	2082-2083	ADM-2026-00019	2025-07-17 00:00:00	\N	0	0	0	0	0	[]	\N	active	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:00.14	2026-09-15 02:21:00.14	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
a3dbed5d-e63b-40fa-9e5a-0bc34db3843b	d1c8ac16-88a2-4c30-8ddf-3fdf3986a32b	2dcf7d77-6f31-4e65-b72d-ad63cab09941	\N	8988b125-47be-4b4d-bd03-98dc7f8c5303	2082-2083	ADM-2026-00020	2025-07-17 00:00:00	\N	0	0	0	0	0	[]	\N	active	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:00.281	2026-09-15 02:21:00.281	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
f749f9a0-16e6-422f-b5e1-7893b164749e	e205863d-493a-4067-8041-5fae6c71fd18	2dcf7d77-6f31-4e65-b72d-ad63cab09941	\N	8988b125-47be-4b4d-bd03-98dc7f8c5303	2082-2083	ADM-2026-00021	2025-07-17 00:00:00	\N	0	0	0	0	0	[]	\N	active	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:00.424	2026-09-15 02:21:00.424	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
adef9ba2-8465-4be1-81d4-a90e52afe772	c70b2588-a50d-4de7-bc80-becada383f70	2dcf7d77-6f31-4e65-b72d-ad63cab09941	\N	8988b125-47be-4b4d-bd03-98dc7f8c5303	2082-2083	ADM-2026-00022	2025-07-17 00:00:00	\N	0	0	0	0	0	[]	\N	active	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:00.57	2026-09-15 02:21:00.57	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
ac2b0006-5fa1-4063-aca5-3312cc030916	5046f765-08ea-4173-9255-0a9bd5018315	2dcf7d77-6f31-4e65-b72d-ad63cab09941	\N	8988b125-47be-4b4d-bd03-98dc7f8c5303	2082-2083	ADM-2026-00023	2025-07-17 00:00:00	\N	0	0	0	0	0	[]	\N	active	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:00.727	2026-09-15 02:21:00.727	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
40464e18-ee15-45d3-9595-a0fd6faa80b8	9c563b76-5224-4856-9663-00534a409613	2dcf7d77-6f31-4e65-b72d-ad63cab09941	\N	8988b125-47be-4b4d-bd03-98dc7f8c5303	2082-2083	ADM-2026-00024	2025-07-17 00:00:00	\N	0	0	0	0	0	[]	\N	active	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:00.872	2026-09-15 02:21:00.872	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
2bc03ddd-c760-4f15-89be-beac8342f0b5	e1f9350b-29c4-4316-bcf6-721e3df46dea	2dcf7d77-6f31-4e65-b72d-ad63cab09941	\N	8988b125-47be-4b4d-bd03-98dc7f8c5303	2082-2083	ADM-2026-00025	2025-07-17 00:00:00	\N	0	0	0	0	0	[]	\N	active	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:01.043	2026-09-15 02:21:01.043	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
f7b8be95-c520-4e63-b2f0-36e41fbf3a70	325d415d-c497-459e-bd0c-ef12af0004fc	2dcf7d77-6f31-4e65-b72d-ad63cab09941	\N	8988b125-47be-4b4d-bd03-98dc7f8c5303	2082-2083	ADM-2026-00026	2025-07-17 00:00:00	\N	0	0	0	0	0	[]	\N	active	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:01.211	2026-09-15 02:21:01.211	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
c6fae5ad-2dae-45ed-bba5-f00fae736a12	e9beefd9-8702-49a3-8e7d-7cd0ba6e4ec4	2dcf7d77-6f31-4e65-b72d-ad63cab09941	\N	8988b125-47be-4b4d-bd03-98dc7f8c5303	2082-2083	ADM-2026-00027	2025-07-17 00:00:00	\N	0	0	0	0	0	[]	\N	active	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:01.367	2026-09-15 02:21:01.367	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
92f79530-678d-41f2-883c-f180fd2bf7b8	2ab363b3-555f-4e9a-86b4-39119dfe7660	2dcf7d77-6f31-4e65-b72d-ad63cab09941	\N	8988b125-47be-4b4d-bd03-98dc7f8c5303	2082-2083	ADM-2026-00028	2025-07-17 00:00:00	\N	0	0	0	0	0	[]	\N	active	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:01.511	2026-09-15 02:21:01.511	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
a5db98e3-8cb5-4cc8-b7d4-64c4f317539a	bf7830bd-fcf0-4cab-b783-2f6633e3b339	2dcf7d77-6f31-4e65-b72d-ad63cab09941	\N	8988b125-47be-4b4d-bd03-98dc7f8c5303	2082-2083	ADM-2026-00029	2025-07-17 00:00:00	\N	0	0	0	0	0	[]	\N	active	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:01.665	2026-09-15 02:21:01.665	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
ed226681-ad9e-4311-96fd-e4555ccbfafc	9aec1a4c-0a8e-44a4-9d6f-10f721d20ca1	2dcf7d77-6f31-4e65-b72d-ad63cab09941	\N	8988b125-47be-4b4d-bd03-98dc7f8c5303	2082-2083	ADM-2026-00030	2025-07-17 00:00:00	\N	0	0	0	0	0	[]	\N	active	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:01.81	2026-09-15 02:21:01.81	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
b98000e5-db47-4c4a-876a-fdb94b5182ce	7b6d74c4-8799-4468-b2dd-cd262c60abcc	2dcf7d77-6f31-4e65-b72d-ad63cab09941	\N	8988b125-47be-4b4d-bd03-98dc7f8c5303	2082-2083	ADM-2026-00031	2025-07-17 00:00:00	\N	0	0	0	0	0	[]	\N	active	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:01.958	2026-09-15 02:21:01.958	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
47e30b99-299a-4a8d-9f0d-05317d4dce08	34751751-a649-4758-bffe-0ee347318931	2dcf7d77-6f31-4e65-b72d-ad63cab09941	\N	8988b125-47be-4b4d-bd03-98dc7f8c5303	2082-2083	ADM-2026-00032	2025-07-17 00:00:00	\N	0	0	0	0	0	[]	\N	active	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:02.163	2026-09-15 02:21:02.163	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
6ce9faeb-de05-4afe-80a1-a3d1da472915	6a5ada94-06df-42b7-9ecc-3b7713c4f8f1	2dcf7d77-6f31-4e65-b72d-ad63cab09941	\N	8988b125-47be-4b4d-bd03-98dc7f8c5303	2082-2083	ADM-2026-00033	2025-07-17 00:00:00	\N	0	0	0	0	0	[]	\N	active	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:02.315	2026-09-15 02:21:02.315	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
b02ce162-9d71-473d-8be1-a079f4ae155b	51b0664a-c46b-4362-943e-e4ae68bfc6cb	2dcf7d77-6f31-4e65-b72d-ad63cab09941	\N	8988b125-47be-4b4d-bd03-98dc7f8c5303	2082-2083	ADM-2026-00034	2025-07-17 00:00:00	\N	0	0	0	0	0	[]	\N	active	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:02.465	2026-09-15 02:21:02.465	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
e3ecb0d2-2a04-43b1-bd6b-e8ff019d55ca	ec31c9bc-60cf-4a0d-83d3-4adfacadac0d	2dcf7d77-6f31-4e65-b72d-ad63cab09941	\N	8988b125-47be-4b4d-bd03-98dc7f8c5303	2082-2083	ADM-2026-00035	2025-07-17 00:00:00	\N	0	0	0	0	0	[]	\N	active	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:02.62	2026-09-15 02:21:02.62	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
96b8560c-cbe7-43f4-b464-d915bcec7a3f	97ccd5bd-f2cd-465e-9e12-3ec8384417ea	2dcf7d77-6f31-4e65-b72d-ad63cab09941	\N	8988b125-47be-4b4d-bd03-98dc7f8c5303	2082-2083	ADM-2026-00036	2025-07-17 00:00:00	\N	0	0	0	0	0	[]	\N	active	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:02.768	2026-09-15 02:21:02.768	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
2d9d3a1d-3232-4aaf-9e4b-abf2b1101d39	a5fb6cdb-c482-4188-8985-8ff5c6852d73	2dcf7d77-6f31-4e65-b72d-ad63cab09941	\N	8988b125-47be-4b4d-bd03-98dc7f8c5303	2082-2083	ADM-2026-00037	2025-07-17 00:00:00	\N	0	0	0	0	0	[]	\N	active	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:02.92	2026-09-15 02:21:02.92	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
d2d9d4f2-17bf-4d75-8422-7b1b77d74faa	7182a438-7b76-4d66-aad8-2b00e9dd7b58	2dcf7d77-6f31-4e65-b72d-ad63cab09941	\N	8988b125-47be-4b4d-bd03-98dc7f8c5303	2082-2083	ADM-2026-00038	2025-07-17 00:00:00	\N	0	0	0	0	0	[]	\N	active	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:03.062	2026-09-15 02:21:03.062	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
440e7e2d-1630-43c9-a7fe-6bcbc8aaed37	43d92d1f-bf5e-440c-92ad-2b6d4742465e	2dcf7d77-6f31-4e65-b72d-ad63cab09941	\N	8988b125-47be-4b4d-bd03-98dc7f8c5303	2082-2083	ADM-2026-00039	2025-07-17 00:00:00	\N	0	0	0	0	0	[]	\N	active	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:03.212	2026-09-15 02:21:03.212	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
aebdbf42-cec0-488c-8c81-3649315b25bb	463b16dd-bfdb-4e31-9ce0-c2c1a87ed171	2dcf7d77-6f31-4e65-b72d-ad63cab09941	\N	8988b125-47be-4b4d-bd03-98dc7f8c5303	2082-2083	ADM-2026-00040	2025-07-17 00:00:00	\N	0	0	0	0	0	[]	\N	active	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:03.374	2026-09-15 02:21:03.374	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
98c2b25a-b7c5-4865-b619-31e1351d3b85	07dd0ba3-aef3-4aa9-bb65-62639a5f9375	f4809079-094a-459b-86f7-239d4f6f62e9	\N	c66c61a8-88b2-458b-9af1-2c57dfc9f5ac	2083-2084	ADM-2026-00041	2026-07-17 00:00:00	\N	0	0	0	0	0	[]	\N	active	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:03.526	2026-09-15 02:21:03.526	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
2ca56a52-bafa-443b-bb8c-3200c24d1cc6	04eb5192-11c6-46d4-a0c5-9f22a655ae67	f4809079-094a-459b-86f7-239d4f6f62e9	\N	c66c61a8-88b2-458b-9af1-2c57dfc9f5ac	2083-2084	ADM-2026-00042	2026-07-17 00:00:00	\N	0	0	0	0	0	[]	\N	active	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:03.676	2026-09-15 02:21:03.676	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
d213bb61-847d-459f-8236-c1ff4dd4531a	b3a66b89-ea6a-493a-8d9e-e1978af7aff8	f4809079-094a-459b-86f7-239d4f6f62e9	\N	c66c61a8-88b2-458b-9af1-2c57dfc9f5ac	2083-2084	ADM-2026-00043	2026-07-17 00:00:00	\N	0	0	0	0	0	[]	\N	active	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:03.823	2026-09-15 02:21:03.823	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
8cd15af2-ed9f-4285-988f-575b3acd9da0	ae09c44e-522b-4c4d-b86b-1524e4504197	f4809079-094a-459b-86f7-239d4f6f62e9	\N	c66c61a8-88b2-458b-9af1-2c57dfc9f5ac	2083-2084	ADM-2026-00044	2026-07-17 00:00:00	\N	0	0	0	0	0	[]	\N	active	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:03.969	2026-09-15 02:21:03.969	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
4c5c9e6e-b975-4402-900b-63511e4bd410	304a6ec9-a679-426a-921e-c42b18ba4948	f4809079-094a-459b-86f7-239d4f6f62e9	\N	c66c61a8-88b2-458b-9af1-2c57dfc9f5ac	2083-2084	ADM-2026-00045	2026-07-17 00:00:00	\N	0	0	0	0	0	[]	\N	active	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:04.116	2026-09-15 02:21:04.116	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
c53cefc3-b7e2-45db-a88c-2fd170d3b742	9b2d1c10-9879-467a-a692-ea0a3c4ad8ee	f4809079-094a-459b-86f7-239d4f6f62e9	\N	c66c61a8-88b2-458b-9af1-2c57dfc9f5ac	2083-2084	ADM-2026-00046	2026-07-17 00:00:00	\N	0	0	0	0	0	[]	\N	active	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:04.265	2026-09-15 02:21:04.265	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
9194dbe3-b9ec-4649-b40e-a36afaba612a	876be613-725a-4ea1-8f0d-90aa1277ace8	f4809079-094a-459b-86f7-239d4f6f62e9	\N	c66c61a8-88b2-458b-9af1-2c57dfc9f5ac	2083-2084	ADM-2026-00047	2026-07-17 00:00:00	\N	0	0	0	0	0	[]	\N	active	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:04.418	2026-09-15 02:21:04.418	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
019609ff-9155-47f9-9b10-f7b8e1779e71	0e55e57b-8248-4d6a-b367-76cd4523cc0f	f4809079-094a-459b-86f7-239d4f6f62e9	\N	c66c61a8-88b2-458b-9af1-2c57dfc9f5ac	2083-2084	ADM-2026-00048	2026-07-17 00:00:00	\N	0	0	0	0	0	[]	\N	active	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:04.575	2026-09-15 02:21:04.575	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
c1d19457-c133-4460-982f-50d5d3ee557c	d90ee3a5-88e0-40f2-97d1-da77dc4eb570	f4809079-094a-459b-86f7-239d4f6f62e9	\N	c66c61a8-88b2-458b-9af1-2c57dfc9f5ac	2083-2084	ADM-2026-00049	2026-07-17 00:00:00	\N	0	0	0	0	0	[]	\N	active	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:04.726	2026-09-15 02:21:04.726	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
98100415-3b4f-482b-be78-fc656a101232	739635ab-1f9a-407f-8fee-576623d93fe2	f4809079-094a-459b-86f7-239d4f6f62e9	\N	c66c61a8-88b2-458b-9af1-2c57dfc9f5ac	2083-2084	ADM-2026-00050	2026-07-17 00:00:00	\N	0	0	0	0	0	[]	\N	active	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:04.881	2026-09-15 02:21:04.881	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
6dd2f8cd-8739-4cab-a354-fe9c66a13352	3b6e86d2-469e-48d0-ab06-a0668814d63f	f4809079-094a-459b-86f7-239d4f6f62e9	\N	c66c61a8-88b2-458b-9af1-2c57dfc9f5ac	2083-2084	ADM-2026-00051	2026-07-17 00:00:00	\N	0	0	0	0	0	[]	\N	active	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:05.035	2026-09-15 02:21:05.035	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
15aa6aaf-2dd5-4eca-bdbe-b9f27eb026f1	4a4d6610-a6fd-4538-a5c5-f0b85bf0e7cf	f4809079-094a-459b-86f7-239d4f6f62e9	\N	c66c61a8-88b2-458b-9af1-2c57dfc9f5ac	2083-2084	ADM-2026-00052	2026-07-17 00:00:00	\N	0	0	0	0	0	[]	\N	active	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:05.183	2026-09-15 02:21:05.183	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
667e6cb8-b58e-4343-a007-cf21dd429503	bf6e93a1-0a2d-4b45-9256-b59a2d8d00c1	f4809079-094a-459b-86f7-239d4f6f62e9	\N	c66c61a8-88b2-458b-9af1-2c57dfc9f5ac	2083-2084	ADM-2026-00053	2026-07-17 00:00:00	\N	0	0	0	0	0	[]	\N	active	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:05.34	2026-09-15 02:21:05.34	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
81fc5fda-f36e-49df-a2d1-06c61d0968f9	5e2fd407-0bed-4a63-9d15-bfec738655bd	f4809079-094a-459b-86f7-239d4f6f62e9	\N	c66c61a8-88b2-458b-9af1-2c57dfc9f5ac	2083-2084	ADM-2026-00054	2026-07-17 00:00:00	\N	0	0	0	0	0	[]	\N	active	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:05.518	2026-09-15 02:21:05.518	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
f44d436a-3226-4c0b-b2a1-39fa72c30cba	8dd778dc-7861-4f44-8db0-9be80c58d7d8	f4809079-094a-459b-86f7-239d4f6f62e9	\N	c66c61a8-88b2-458b-9af1-2c57dfc9f5ac	2083-2084	ADM-2026-00055	2026-07-17 00:00:00	\N	0	0	0	0	0	[]	\N	active	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:05.695	2026-09-15 02:21:05.695	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
56dbdb81-4eb7-4ebd-8aff-65c0b77798ed	5ec040c2-e2a2-4d70-b2a4-692c19af345e	f4809079-094a-459b-86f7-239d4f6f62e9	\N	c66c61a8-88b2-458b-9af1-2c57dfc9f5ac	2083-2084	ADM-2026-00056	2026-07-17 00:00:00	\N	0	0	0	0	0	[]	\N	active	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:05.84	2026-09-15 02:21:05.84	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
5945a2d4-c7cc-4701-a0af-757dad9ebe9f	c5a86f93-3966-416e-ad1c-8f6122806e74	f4809079-094a-459b-86f7-239d4f6f62e9	\N	c66c61a8-88b2-458b-9af1-2c57dfc9f5ac	2083-2084	ADM-2026-00057	2026-07-17 00:00:00	\N	0	0	0	0	0	[]	\N	active	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:05.984	2026-09-15 02:21:05.984	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
26e813d0-f33b-4966-ac04-85151abd5549	ff7dcce6-19f3-473c-982c-389c69c55051	f4809079-094a-459b-86f7-239d4f6f62e9	\N	c66c61a8-88b2-458b-9af1-2c57dfc9f5ac	2083-2084	ADM-2026-00058	2026-07-17 00:00:00	\N	0	0	0	0	0	[]	\N	active	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:06.148	2026-09-15 02:21:06.148	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
5d30bf36-3193-45de-b88a-50b0206abca4	25d5a550-b9b5-45b2-a724-125363f1fcd2	f4809079-094a-459b-86f7-239d4f6f62e9	\N	c66c61a8-88b2-458b-9af1-2c57dfc9f5ac	2083-2084	ADM-2026-00059	2026-07-17 00:00:00	\N	0	0	0	0	0	[]	\N	active	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:06.295	2026-09-15 02:21:06.295	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
8cf8cf05-a34f-4ddf-8657-509de63fc7ac	710eca8d-2c57-403f-9374-f32cd089e071	f4809079-094a-459b-86f7-239d4f6f62e9	\N	c66c61a8-88b2-458b-9af1-2c57dfc9f5ac	2083-2084	ADM-2026-00060	2026-07-17 00:00:00	\N	0	0	0	0	0	[]	\N	active	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:06.442	2026-09-15 02:21:06.442	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
4206aa72-6d29-412a-8c2c-efce77065ebd	6448d5b6-e7fb-4bd9-bdbe-ef6c33be50d7	f4809079-094a-459b-86f7-239d4f6f62e9	\N	c66c61a8-88b2-458b-9af1-2c57dfc9f5ac	2083-2084	ADM-2026-00061	2026-07-17 00:00:00	\N	0	0	0	0	0	[]	\N	active	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:06.588	2026-09-15 02:21:06.588	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
8d332a5b-3ada-47ef-a3b6-efc80e0d7abf	fd31542a-9d96-494f-ad06-8a15fbbe64d7	f4809079-094a-459b-86f7-239d4f6f62e9	\N	c66c61a8-88b2-458b-9af1-2c57dfc9f5ac	2083-2084	ADM-2026-00062	2026-07-17 00:00:00	\N	0	0	0	0	0	[]	\N	active	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:06.734	2026-09-15 02:21:06.734	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
fe9ae8c4-aaf6-4b20-a2d0-8fc064c01656	fdfd56a0-875e-43d4-ac9b-03da84c5fd7e	f4809079-094a-459b-86f7-239d4f6f62e9	\N	c66c61a8-88b2-458b-9af1-2c57dfc9f5ac	2083-2084	ADM-2026-00063	2026-07-17 00:00:00	\N	0	0	0	0	0	[]	\N	active	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:06.878	2026-09-15 02:21:06.878	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
1f37be82-42a8-4c3f-8daf-48d208f4d1d6	ac75a356-bbeb-47a2-a919-4a4d541bb6d2	f4809079-094a-459b-86f7-239d4f6f62e9	\N	c66c61a8-88b2-458b-9af1-2c57dfc9f5ac	2083-2084	ADM-2026-00064	2026-07-17 00:00:00	\N	0	0	0	0	0	[]	\N	active	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:07.113	2026-09-15 02:21:07.113	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
fd5c9d79-e389-4386-850a-7d9dceb53037	9fc54f2c-7cbb-41c4-acea-51c210b1011c	f4809079-094a-459b-86f7-239d4f6f62e9	\N	c66c61a8-88b2-458b-9af1-2c57dfc9f5ac	2083-2084	ADM-2026-00065	2026-07-17 00:00:00	\N	0	0	0	0	0	[]	\N	active	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:07.263	2026-09-15 02:21:07.263	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
5fd469eb-112d-4184-bc10-eec908f45bae	351e3db9-c92d-4f25-a519-f804a22c60b3	f4809079-094a-459b-86f7-239d4f6f62e9	\N	c66c61a8-88b2-458b-9af1-2c57dfc9f5ac	2083-2084	ADM-2026-00066	2026-07-17 00:00:00	\N	0	0	0	0	0	[]	\N	active	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:07.402	2026-09-15 02:21:07.402	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
c94eeeda-e84e-403c-a6fc-ffc6cd97298c	8453bfde-ec4d-47d9-8cf2-c6f94be1c0ce	f4809079-094a-459b-86f7-239d4f6f62e9	\N	c66c61a8-88b2-458b-9af1-2c57dfc9f5ac	2083-2084	ADM-2026-00067	2026-07-17 00:00:00	\N	0	0	0	0	0	[]	\N	active	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:07.549	2026-09-15 02:21:07.549	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
434247b1-98c3-44ef-833a-1d142d5135ae	d0b5fd0d-2c10-49ae-9cb7-ee7d29d5ba4a	f4809079-094a-459b-86f7-239d4f6f62e9	\N	c66c61a8-88b2-458b-9af1-2c57dfc9f5ac	2083-2084	ADM-2026-00068	2026-07-17 00:00:00	\N	0	0	0	0	0	[]	\N	active	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:07.695	2026-09-15 02:21:07.695	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
2b8ef233-9d2f-45bb-970c-60a299b704d8	f7e9e017-6ae8-47f5-bce5-0b8cdb6053fd	f4809079-094a-459b-86f7-239d4f6f62e9	\N	c66c61a8-88b2-458b-9af1-2c57dfc9f5ac	2083-2084	ADM-2026-00069	2026-07-17 00:00:00	\N	0	0	0	0	0	[]	\N	active	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:07.851	2026-09-15 02:21:07.851	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
5a172d70-2bf6-4498-97e4-2ca35a450ddd	2add0cc2-c482-45ee-ba98-dd89696ed414	f4809079-094a-459b-86f7-239d4f6f62e9	\N	c66c61a8-88b2-458b-9af1-2c57dfc9f5ac	2083-2084	ADM-2026-00070	2026-07-17 00:00:00	\N	0	0	0	0	0	[]	\N	active	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:07.997	2026-09-15 02:21:07.997	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
44ea936c-ea0c-471a-b502-2222f6cbae33	39f7bf6a-b2e3-42ae-8788-b5cadbe82308	f4809079-094a-459b-86f7-239d4f6f62e9	\N	c66c61a8-88b2-458b-9af1-2c57dfc9f5ac	2083-2084	ADM-2026-00071	2026-07-17 00:00:00	\N	0	0	0	0	0	[]	\N	active	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:08.145	2026-09-15 02:21:08.145	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
a2448113-925a-41a9-b37b-b61ff218eff5	a604e063-768a-47cd-9715-44854b9beb08	710487c9-6f76-4c12-812b-caa3fcf705f0	\N	6617e8df-2e90-47ba-af2c-17e241034de0	2081-2082	ADM-2026-00072	2024-07-16 00:00:00	\N	0	0	0	0	0	[]	\N	active	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:08.311	2026-09-15 02:21:08.311	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
1203b969-bd02-4602-ac1f-2f78ec1fd6e6	3f9f6f37-1612-41fc-ae80-c9fd00fe39b8	710487c9-6f76-4c12-812b-caa3fcf705f0	\N	6617e8df-2e90-47ba-af2c-17e241034de0	2081-2082	ADM-2026-00073	2024-07-16 00:00:00	\N	0	0	0	0	0	[]	\N	active	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:08.466	2026-09-15 02:21:08.466	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
b9965c7e-7b6a-4d97-bfd1-6c4b6ed2d25d	ea2a9531-67c5-46f7-a61a-30afda34c789	710487c9-6f76-4c12-812b-caa3fcf705f0	\N	6617e8df-2e90-47ba-af2c-17e241034de0	2081-2082	ADM-2026-00074	2024-07-16 00:00:00	\N	0	0	0	0	0	[]	\N	active	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:08.648	2026-09-15 02:21:08.648	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
dacbac74-60a6-46d8-9ec9-ff192cc66bd4	2ac88102-b986-4036-a45b-b74c9fb6341e	710487c9-6f76-4c12-812b-caa3fcf705f0	\N	6617e8df-2e90-47ba-af2c-17e241034de0	2081-2082	ADM-2026-00075	2024-07-16 00:00:00	\N	0	0	0	0	0	[]	\N	active	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:08.843	2026-09-15 02:21:08.843	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
d4f9eb01-069b-4eb3-927a-80fff79bf943	5f97a3f9-2484-4120-9806-c8ecdc5a8455	710487c9-6f76-4c12-812b-caa3fcf705f0	\N	6617e8df-2e90-47ba-af2c-17e241034de0	2081-2082	ADM-2026-00076	2024-07-16 00:00:00	\N	0	0	0	0	0	[]	\N	active	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:09.057	2026-09-15 02:21:09.057	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
91e26616-c3dd-428b-ab28-4dd3d977cda8	cb5f1f67-0c34-4270-9c56-87f38f1f48d8	710487c9-6f76-4c12-812b-caa3fcf705f0	\N	6617e8df-2e90-47ba-af2c-17e241034de0	2081-2082	ADM-2026-00077	2024-07-16 00:00:00	\N	0	0	0	0	0	[]	\N	active	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:09.224	2026-09-15 02:21:09.224	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
9448695f-5a94-4e3c-89a9-1cc4cbd428d3	ecf761f5-acd8-4173-aecf-0a2ce457aca6	710487c9-6f76-4c12-812b-caa3fcf705f0	\N	6617e8df-2e90-47ba-af2c-17e241034de0	2081-2082	ADM-2026-00078	2024-07-16 00:00:00	\N	0	0	0	0	0	[]	\N	active	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:09.375	2026-09-15 02:21:09.375	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
cecfebd7-cc84-4608-b617-0c83140c3592	c2145c89-0ded-4d57-8a49-db75ad7207e4	710487c9-6f76-4c12-812b-caa3fcf705f0	\N	6617e8df-2e90-47ba-af2c-17e241034de0	2081-2082	ADM-2026-00079	2024-07-16 00:00:00	\N	0	0	0	0	0	[]	\N	active	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:09.539	2026-09-15 02:21:09.539	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
b5469c9a-8913-4427-9f1c-405001ce9d7e	3b8fff57-5f22-4053-b7a6-6f7c2009a7fd	710487c9-6f76-4c12-812b-caa3fcf705f0	\N	6617e8df-2e90-47ba-af2c-17e241034de0	2081-2082	ADM-2026-00080	2024-07-16 00:00:00	\N	0	0	0	0	0	[]	\N	active	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:09.689	2026-09-15 02:21:09.689	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
7898185b-9cda-4b0e-b460-8cab77bceb31	b4b58f74-d31f-48c6-89ae-fdc82fdeb3ef	710487c9-6f76-4c12-812b-caa3fcf705f0	\N	6617e8df-2e90-47ba-af2c-17e241034de0	2081-2082	ADM-2026-00081	2024-07-16 00:00:00	\N	0	0	0	0	0	[]	\N	active	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:09.837	2026-09-15 02:21:09.837	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
dc457fc7-ff68-47d6-810d-0feca0a63949	b6867226-4381-463f-9ccd-bd0361b5d3a2	710487c9-6f76-4c12-812b-caa3fcf705f0	\N	6617e8df-2e90-47ba-af2c-17e241034de0	2081-2082	ADM-2026-00082	2024-07-16 00:00:00	\N	0	0	0	0	0	[]	\N	active	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:09.987	2026-09-15 02:21:09.987	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
ee7c13b7-b4c5-4fd1-9581-1feeb7a6db69	3a434897-6f26-48d7-8d43-14d56511e6c7	710487c9-6f76-4c12-812b-caa3fcf705f0	\N	6617e8df-2e90-47ba-af2c-17e241034de0	2081-2082	ADM-2026-00083	2024-07-16 00:00:00	\N	0	0	0	0	0	[]	\N	active	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:10.152	2026-09-15 02:21:10.152	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
8f6dd553-d96c-48a6-8a9a-f0068efd1b30	4cfafe62-cc52-4ee3-8633-1fbcc4663f0f	710487c9-6f76-4c12-812b-caa3fcf705f0	\N	6617e8df-2e90-47ba-af2c-17e241034de0	2081-2082	ADM-2026-00084	2024-07-16 00:00:00	\N	0	0	0	0	0	[]	\N	active	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:10.293	2026-09-15 02:21:10.293	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
b944bd21-2549-4a05-9726-be8ba766d7bc	5352a676-f809-4a17-b838-f8d06d8a559a	710487c9-6f76-4c12-812b-caa3fcf705f0	\N	6617e8df-2e90-47ba-af2c-17e241034de0	2081-2082	ADM-2026-00085	2024-07-16 00:00:00	\N	0	0	0	0	0	[]	\N	active	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:10.438	2026-09-15 02:21:10.438	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
ba472755-b02d-4780-9668-f76f8e980e73	788386a3-2c4d-498b-94b0-366255dea30d	710487c9-6f76-4c12-812b-caa3fcf705f0	\N	6617e8df-2e90-47ba-af2c-17e241034de0	2081-2082	ADM-2026-00086	2024-07-16 00:00:00	\N	0	0	0	0	0	[]	\N	active	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:10.583	2026-09-15 02:21:10.583	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
3dc5578d-ffd4-4cce-bc19-4c3e60a1bd2e	4901ed03-23d5-4826-b757-80585d8a0ca9	710487c9-6f76-4c12-812b-caa3fcf705f0	\N	6617e8df-2e90-47ba-af2c-17e241034de0	2081-2082	ADM-2026-00087	2024-07-16 00:00:00	\N	0	0	0	0	0	[]	\N	active	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:10.729	2026-09-15 02:21:10.729	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
f38b6827-a893-4f4c-b9fc-04c20f36c964	772ae2a5-b2b8-4781-89b8-f7fe7b9f51f0	710487c9-6f76-4c12-812b-caa3fcf705f0	\N	6617e8df-2e90-47ba-af2c-17e241034de0	2081-2082	ADM-2026-00088	2024-07-16 00:00:00	\N	0	0	0	0	0	[]	\N	active	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:10.877	2026-09-15 02:21:10.877	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
65e97efd-31f5-46ca-8db8-88979b750897	374aeb6c-8018-4964-ac3f-0c76070a8940	710487c9-6f76-4c12-812b-caa3fcf705f0	\N	6617e8df-2e90-47ba-af2c-17e241034de0	2081-2082	ADM-2026-00089	2024-07-16 00:00:00	\N	0	0	0	0	0	[]	\N	active	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:11.029	2026-09-15 02:21:11.029	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
6a0e9e45-7dd1-4f7f-aba3-c428e3fa9553	9cac1143-edd5-408d-a203-930401c72047	710487c9-6f76-4c12-812b-caa3fcf705f0	\N	6617e8df-2e90-47ba-af2c-17e241034de0	2081-2082	ADM-2026-00091	2024-07-16 00:00:00	\N	0	0	0	0	0	[]	\N	active	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:11.326	2026-09-15 02:21:11.326	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
2b4b67ea-629d-4d38-be96-b3ecc26d4079	43efeacf-a41e-4858-bc9b-25ba05584356	710487c9-6f76-4c12-812b-caa3fcf705f0	\N	6617e8df-2e90-47ba-af2c-17e241034de0	2081-2082	ADM-2026-00092	2024-07-16 00:00:00	\N	0	0	0	0	0	[]	\N	active	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:11.475	2026-09-15 02:21:11.475	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
71b5b7c5-4ae4-4359-8976-77fe3b93575c	7ce20f17-7f94-4d94-96f5-dd56b2b9d6a2	710487c9-6f76-4c12-812b-caa3fcf705f0	\N	6617e8df-2e90-47ba-af2c-17e241034de0	2081-2082	ADM-2026-00093	2024-07-16 00:00:00	\N	0	0	0	0	0	[]	\N	active	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:11.616	2026-09-15 02:21:11.616	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
9753a4d3-46c0-44f3-af40-370c36fec115	0b1c5d8e-66d5-42ad-90e1-72cd0aa624f3	710487c9-6f76-4c12-812b-caa3fcf705f0	\N	6617e8df-2e90-47ba-af2c-17e241034de0	2081-2082	ADM-2026-00094	2024-07-16 00:00:00	\N	0	0	0	0	0	[]	\N	active	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:11.76	2026-09-15 02:21:11.76	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
b7ecccb0-a34d-4bae-907a-ca3756bbe413	c92e2a66-6b41-4031-b4ed-afc61172db2a	710487c9-6f76-4c12-812b-caa3fcf705f0	\N	6617e8df-2e90-47ba-af2c-17e241034de0	2081-2082	ADM-2026-00095	2024-07-16 00:00:00	\N	0	0	0	0	0	[]	\N	active	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:11.902	2026-09-15 02:21:11.902	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
221087b0-f056-475d-9b9c-aa3dcdacfad4	172a8973-609e-42ab-95ce-65304b8b4754	710487c9-6f76-4c12-812b-caa3fcf705f0	\N	6617e8df-2e90-47ba-af2c-17e241034de0	2081-2082	ADM-2026-00096	2024-07-16 00:00:00	\N	0	0	0	0	0	[]	\N	active	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:12.043	2026-09-15 02:21:12.043	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
bbab1b2d-4c35-4fea-968c-8d4f2096be19	7e3eb696-7ea0-43de-8574-af00e36d8042	710487c9-6f76-4c12-812b-caa3fcf705f0	\N	6617e8df-2e90-47ba-af2c-17e241034de0	2081-2082	ADM-2026-00097	2024-07-16 00:00:00	\N	0	0	0	0	0	[]	\N	active	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:12.185	2026-09-15 02:21:12.185	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
832aca2e-36f4-43f3-97ef-792e3c4a0911	c02524e5-0948-496d-ac04-61e9b1611397	710487c9-6f76-4c12-812b-caa3fcf705f0	\N	6617e8df-2e90-47ba-af2c-17e241034de0	2081-2082	ADM-2026-00098	2024-07-16 00:00:00	\N	0	0	0	0	0	[]	\N	active	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:12.342	2026-09-15 02:21:12.342	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
5117c181-ca1d-40aa-b46c-a1580922b2f9	a0673ea2-b2df-4b24-8c23-6b337ccdf4ae	710487c9-6f76-4c12-812b-caa3fcf705f0	\N	6617e8df-2e90-47ba-af2c-17e241034de0	2081-2082	ADM-2026-00099	2024-07-16 00:00:00	\N	0	0	0	0	0	[]	\N	active	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:12.486	2026-09-15 02:21:12.486	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
1975da80-9b92-424d-89ae-019a21394837	9e05bc83-f1b8-4cf3-8f23-b7dfa1fb759b	710487c9-6f76-4c12-812b-caa3fcf705f0	\N	6617e8df-2e90-47ba-af2c-17e241034de0	2081-2082	ADM-2026-00100	2024-07-16 00:00:00	\N	0	0	0	0	0	[]	\N	active	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:12.633	2026-09-15 02:21:12.633	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
fbd8fa0c-ca5e-4bcb-9de2-92421701ce98	7d08add2-3c37-4452-be4b-b3a9d7b018dc	f4809079-094a-459b-86f7-239d4f6f62e9	37764a73-ee8f-498b-92f4-a25d01f0e6c2	c66c61a8-88b2-458b-9af1-2c57dfc9f5ac	2083-2084	ADM-2026-00101	2026-09-18 00:00:00	\N	0	0	0	0	0	[]	\N	active	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-18 01:14:33.329	2026-09-18 01:14:33.347	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
bb36fdb9-a3dc-497e-b0ef-160b80eaf676	bf408942-6e2c-43a7-8097-bc6957481b6c	f4809079-094a-459b-86f7-239d4f6f62e9	37764a73-ee8f-498b-92f4-a25d01f0e6c2	c66c61a8-88b2-458b-9af1-2c57dfc9f5ac	2083-2084	ADM-2026-00102	2026-09-18 00:00:00	\N	0	0	0	0	0	[]	\N	active	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-18 01:15:03.124	2026-09-18 01:15:03.137	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
a2b6ed47-0fc1-4fc4-95fe-174495a6f949	a4d60530-f643-4020-93e5-98c6184929c5	f4809079-094a-459b-86f7-239d4f6f62e9	37764a73-ee8f-498b-92f4-a25d01f0e6c2	c66c61a8-88b2-458b-9af1-2c57dfc9f5ac	2083-2084	ADM-2026-00103	2026-09-18 00:00:00	\N	0	0	0	0	0	[]	\N	active	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-18 01:15:56.36	2026-09-18 01:15:56.37	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
994fab42-c81b-4ae5-9aa7-f221ceb45771	53f4a3a4-c8c7-4199-9631-ca5ad20afa7b	f4809079-094a-459b-86f7-239d4f6f62e9	37764a73-ee8f-498b-92f4-a25d01f0e6c2	c66c61a8-88b2-458b-9af1-2c57dfc9f5ac	2083-2084	ADM-2026-00104	2026-09-18 00:00:00	\N	0	0	0	0	0	[]	\N	active	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-18 01:16:38.394	2026-09-18 01:16:38.404	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
0a4a3d53-a19d-4fd9-ba8d-050e4b29f3f3	f11b4d90-97d1-4833-b30f-bc5293f3566a	f4809079-094a-459b-86f7-239d4f6f62e9	37764a73-ee8f-498b-92f4-a25d01f0e6c2	c66c61a8-88b2-458b-9af1-2c57dfc9f5ac	2083-2084	ADM-2026-00105	2026-09-18 00:00:00	\N	0	0	0	0	0	[]	\N	active	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-18 01:16:54.626	2026-09-18 01:16:54.634	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
f21afc4c-6dad-45ff-b390-4635808d2a16	9bcbbe3e-26fe-4f81-9a90-b95838e6d7cf	f4809079-094a-459b-86f7-239d4f6f62e9	37764a73-ee8f-498b-92f4-a25d01f0e6c2	c66c61a8-88b2-458b-9af1-2c57dfc9f5ac	2083-2084	ADM-2026-00106	2026-09-18 00:00:00	\N	0	0	0	0	0	[]	\N	active	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-18 01:17:06.854	2026-09-18 01:17:06.863	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
83f0de04-c352-4ab9-ab24-7c656d3a4b66	dae84dfa-e15c-403e-910f-e956823dc743	f4809079-094a-459b-86f7-239d4f6f62e9	37764a73-ee8f-498b-92f4-a25d01f0e6c2	c66c61a8-88b2-458b-9af1-2c57dfc9f5ac	2083-2084	ADM-2026-00107	2026-09-18 00:00:00	\N	0	0	0	0	0	[]	\N	active	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-18 01:17:17.717	2026-09-18 01:17:17.725	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
55aa27d1-483f-4244-8bad-fd9f9851fc37	ddfa5534-2267-49f3-aaca-ae79112966cb	710487c9-6f76-4c12-812b-caa3fcf705f0	\N	6617e8df-2e90-47ba-af2c-17e241034de0	2081-2082	ADM-2026-00090	2024-07-16 00:00:00	\N	0	0	0	100	-100	[]	\N	active	b45207c2-7c2c-4014-b09c-a8129886eaad	a35843bf-877b-4bde-a902-69e1b7cba9df	2026-09-15 02:21:11.176	2026-09-20 01:26:31.021	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
a299adc1-2e57-4b88-9f75-6f33424858d3	b7a31242-85d4-47f7-aa61-72787b0b0139	f4809079-094a-459b-86f7-239d4f6f62e9	37764a73-ee8f-498b-92f4-a25d01f0e6c2	c66c61a8-88b2-458b-9af1-2c57dfc9f5ac	2083-2084	ADM-2026-00108	2026-09-20 00:00:00	\N	0	0	0	0	0	[]	\N	active	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-20 01:48:27.26	2026-09-20 01:48:27.272	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
21eb8bd5-4a42-449a-9fb7-d77b38e3124c	aa65c443-27cf-4ba7-aa7b-b56499299a2a	710487c9-6f76-4c12-812b-caa3fcf705f0	8486be56-b226-428c-8e1d-b2866c6a2ec6	6617e8df-2e90-47ba-af2c-17e241034de0	2081-2082	ADM-2026-00109	2026-09-20 00:00:00	\N	0	0	0	0	0	[]	\N	active	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-20 02:18:46.629	2026-09-20 02:18:46.639	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
f9f7e307-ad86-4c87-bd63-de5e497eecd3	c8aaa27e-d7ca-441e-a4d1-2d2f31c84909	710487c9-6f76-4c12-812b-caa3fcf705f0	8486be56-b226-428c-8e1d-b2866c6a2ec6	6617e8df-2e90-47ba-af2c-17e241034de0	2081-2082	ADM-2026-00110	2026-09-20 00:00:00	\N	0	0	0	0	0	[]	\N	active	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-20 02:19:13.063	2026-09-20 02:19:13.073	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
dc5f516d-c315-47ea-8e95-f6eb1922523b	f3cff09a-b68c-4659-b0d1-c9f2d0bb83dd	710487c9-6f76-4c12-812b-caa3fcf705f0	\N	6617e8df-2e90-47ba-af2c-17e241034de0	2081-2082	ADM-2026-00111	2026-09-20 00:00:00	\N	0	0	0	0	0	[]	\N	active	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-20 02:19:21.059	2026-09-20 02:19:21.068	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
9f52fc82-325a-4828-98df-35acfc911318	2e4e95a2-9cc4-4ebd-a1ad-c4c40e9d8647	710487c9-6f76-4c12-812b-caa3fcf705f0	8486be56-b226-428c-8e1d-b2866c6a2ec6	6617e8df-2e90-47ba-af2c-17e241034de0	2081-2082	ADM-2026-00112	2026-09-20 00:00:00	\N	0	0	0	0	0	[]	\N	active	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-20 02:19:29.075	2026-09-20 02:19:29.078	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
cd56aace-8ad3-404a-b4a1-a457d1fe115c	23ed6525-d105-481e-9b61-72602fa64330	710487c9-6f76-4c12-812b-caa3fcf705f0	8486be56-b226-428c-8e1d-b2866c6a2ec6	6617e8df-2e90-47ba-af2c-17e241034de0	2081-2082	ADM-2026-00113	2026-09-20 00:00:00	\N	0	0	0	0	0	[]	\N	active	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-20 02:19:36.838	2026-09-20 02:19:36.842	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
5d7973e2-104a-4676-8949-d8453c806030	04122ece-cc10-4d29-ace1-34c166ae56eb	710487c9-6f76-4c12-812b-caa3fcf705f0	\N	6617e8df-2e90-47ba-af2c-17e241034de0	2081-2082	ADM-2026-00114	2026-09-20 00:00:00	\N	0	0	0	0	0	[]	\N	active	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-20 02:19:49.284	2026-09-20 02:19:49.296	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
5ea28c79-8817-4592-8cd7-c19b28128b4d	6f431a8f-c958-442a-97e6-dec09271b4cd	710487c9-6f76-4c12-812b-caa3fcf705f0	8486be56-b226-428c-8e1d-b2866c6a2ec6	6617e8df-2e90-47ba-af2c-17e241034de0	2081-2082	ADM-2026-00115	2026-09-21 00:00:00	\N	0	0	0	0	0	[]	\N	active	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-21 07:05:00.014	2026-09-21 07:05:00.026	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
5110ec86-8c45-441e-9537-e95e0ea6ca7d	594bcd2d-738e-45f7-85df-582c7c1eb50a	710487c9-6f76-4c12-812b-caa3fcf705f0	8486be56-b226-428c-8e1d-b2866c6a2ec6	6617e8df-2e90-47ba-af2c-17e241034de0	2081-2082	ADM-2026-00116	2026-09-21 00:00:00	\N	0	0	0	0	0	[]	\N	active	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-21 07:20:14.761	2026-09-21 07:20:14.771	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
5271224c-a091-40e4-884b-d725ae36261f	65b7375b-c83f-475a-9eaa-2a2e2d020550	710487c9-6f76-4c12-812b-caa3fcf705f0	8486be56-b226-428c-8e1d-b2866c6a2ec6	6617e8df-2e90-47ba-af2c-17e241034de0	2081-2082	ADM-2026-00117	2026-09-21 00:00:00	\N	0	0	0	0	0	[]	\N	active	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-21 07:20:24.893	2026-09-21 07:20:24.898	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
32b30c7a-8ff4-4f5e-abc5-bdd9bea7c9d9	e1f958c8-960a-4515-b6d9-5d0e1426d046	710487c9-6f76-4c12-812b-caa3fcf705f0	8486be56-b226-428c-8e1d-b2866c6a2ec6	6617e8df-2e90-47ba-af2c-17e241034de0	2081-2082	ADM-2026-00118	2026-09-21 00:00:00	\N	0	0	0	0	0	[]	\N	active	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-21 07:20:32.84	2026-09-21 07:20:32.845	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
2603446b-5e32-4907-9bd7-e9d10f20dca6	d0601112-feb7-4219-b67f-2e42aa90437b	85aae11f-5e0f-4b5f-9faf-b3b94392ae70	\N	583e9044-5dd7-47ff-bcc0-2f29faf4dc20	2082-2083	ADM-2026-00001	2025-07-17 00:00:00	\N	0	0	0	200	-200	[]	\N	active	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:18:54.359	2026-09-24 08:05:42.209	80665ddd-74c4-48f7-91d0-975366c42f9a
\.


--
-- Data for Name: AccountingFeeRule; Type: TABLE DATA; Schema: public; Owner: sikshyastra
--

COPY public."AccountingFeeRule" (id, "classId", "sectionId", "batchId", "academicYear", "admissionFee", heads, "isActive", "createdBy", "updatedBy", "createdAt", "updatedAt", "schoolId") FROM stdin;
\.


--
-- Data for Name: AccountingLedgerEntry; Type: TABLE DATA; Schema: public; Owner: sikshyastra
--

COPY public."AccountingLedgerEntry" (id, "admissionId", "studentUserId", "classId", "sectionId", "batchId", "academicYear", "entryType", "headKey", description, amount, "runningBalance", "entryDate", "receiptId", metadata, "createdBy", "createdAt", "updatedAt", period, "schoolId") FROM stdin;
60bec357-929b-443b-af57-15913259fcc2	fbd8fa0c-ca5e-4bcb-9de2-92421701ce98	7d08add2-3c37-4452-be4b-b3a9d7b018dc	f4809079-094a-459b-86f7-239d4f6f62e9	37764a73-ee8f-498b-92f4-a25d01f0e6c2	c66c61a8-88b2-458b-9af1-2c57dfc9f5ac	2083-2084	charge	admission	Admission Fee	0	0	2026-09-18 00:00:00	\N	\N	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-18 01:14:33.34	2026-09-18 01:14:33.34	admission	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
d4b89408-c157-49d2-ad96-7eea17142ccf	bb36fdb9-a3dc-497e-b0ef-160b80eaf676	bf408942-6e2c-43a7-8097-bc6957481b6c	f4809079-094a-459b-86f7-239d4f6f62e9	37764a73-ee8f-498b-92f4-a25d01f0e6c2	c66c61a8-88b2-458b-9af1-2c57dfc9f5ac	2083-2084	charge	admission	Admission Fee	0	0	2026-09-18 00:00:00	\N	\N	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-18 01:15:03.132	2026-09-18 01:15:03.132	admission	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
d7a9be3d-5ac8-4b4b-a1e8-c6ecee5f826f	a2b6ed47-0fc1-4fc4-95fe-174495a6f949	a4d60530-f643-4020-93e5-98c6184929c5	f4809079-094a-459b-86f7-239d4f6f62e9	37764a73-ee8f-498b-92f4-a25d01f0e6c2	c66c61a8-88b2-458b-9af1-2c57dfc9f5ac	2083-2084	charge	admission	Admission Fee	0	0	2026-09-18 00:00:00	\N	\N	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-18 01:15:56.366	2026-09-18 01:15:56.366	admission	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
170fc7ee-6e08-4764-bbfc-bc88d96cc940	994fab42-c81b-4ae5-9aa7-f221ceb45771	53f4a3a4-c8c7-4199-9631-ca5ad20afa7b	f4809079-094a-459b-86f7-239d4f6f62e9	37764a73-ee8f-498b-92f4-a25d01f0e6c2	c66c61a8-88b2-458b-9af1-2c57dfc9f5ac	2083-2084	charge	admission	Admission Fee	0	0	2026-09-18 00:00:00	\N	\N	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-18 01:16:38.399	2026-09-18 01:16:38.399	admission	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
88ff4c21-14cf-484e-a275-eb32415977a9	0a4a3d53-a19d-4fd9-ba8d-050e4b29f3f3	f11b4d90-97d1-4833-b30f-bc5293f3566a	f4809079-094a-459b-86f7-239d4f6f62e9	37764a73-ee8f-498b-92f4-a25d01f0e6c2	c66c61a8-88b2-458b-9af1-2c57dfc9f5ac	2083-2084	charge	admission	Admission Fee	0	0	2026-09-18 00:00:00	\N	\N	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-18 01:16:54.63	2026-09-18 01:16:54.63	admission	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
9955e276-e2a2-4bb5-a28b-401377a0c291	f21afc4c-6dad-45ff-b390-4635808d2a16	9bcbbe3e-26fe-4f81-9a90-b95838e6d7cf	f4809079-094a-459b-86f7-239d4f6f62e9	37764a73-ee8f-498b-92f4-a25d01f0e6c2	c66c61a8-88b2-458b-9af1-2c57dfc9f5ac	2083-2084	charge	admission	Admission Fee	0	0	2026-09-18 00:00:00	\N	\N	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-18 01:17:06.86	2026-09-18 01:17:06.86	admission	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
9928443e-821b-4cfb-80ee-c6e3a9d87851	83f0de04-c352-4ab9-ab24-7c656d3a4b66	dae84dfa-e15c-403e-910f-e956823dc743	f4809079-094a-459b-86f7-239d4f6f62e9	37764a73-ee8f-498b-92f4-a25d01f0e6c2	c66c61a8-88b2-458b-9af1-2c57dfc9f5ac	2083-2084	charge	admission	Admission Fee	0	0	2026-09-18 00:00:00	\N	\N	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-18 01:17:17.721	2026-09-18 01:17:17.721	admission	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
dad422bc-ff0b-4324-b343-a6bf1f9ddaac	55aa27d1-483f-4244-8bad-fd9f9851fc37	ddfa5534-2267-49f3-aaca-ae79112966cb	710487c9-6f76-4c12-812b-caa3fcf705f0	\N	6617e8df-2e90-47ba-af2c-17e241034de0	2081-2082	payment	other	Payment received	100	-100	2026-09-20 01:26:30.986	0b660a1a-8225-4ab2-949c-5f79615be717	\N	a35843bf-877b-4bde-a902-69e1b7cba9df	2026-09-20 01:26:30.988	2026-09-20 01:26:31.01	\N	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
189ad189-281f-4d72-aff4-8878e8448005	a299adc1-2e57-4b88-9f75-6f33424858d3	b7a31242-85d4-47f7-aa61-72787b0b0139	f4809079-094a-459b-86f7-239d4f6f62e9	37764a73-ee8f-498b-92f4-a25d01f0e6c2	c66c61a8-88b2-458b-9af1-2c57dfc9f5ac	2083-2084	charge	admission	Admission Fee	0	0	2026-09-20 00:00:00	\N	\N	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-20 01:48:27.267	2026-09-20 01:48:27.267	admission	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
65de454c-6b39-4f74-a71c-767e76f32c35	21eb8bd5-4a42-449a-9fb7-d77b38e3124c	aa65c443-27cf-4ba7-aa7b-b56499299a2a	710487c9-6f76-4c12-812b-caa3fcf705f0	8486be56-b226-428c-8e1d-b2866c6a2ec6	6617e8df-2e90-47ba-af2c-17e241034de0	2081-2082	charge	admission	Admission Fee	0	0	2026-09-20 00:00:00	\N	\N	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-20 02:18:46.635	2026-09-20 02:18:46.635	admission	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
667ba329-52c4-4344-9103-a5d2157f0bc0	f9f7e307-ad86-4c87-bd63-de5e497eecd3	c8aaa27e-d7ca-441e-a4d1-2d2f31c84909	710487c9-6f76-4c12-812b-caa3fcf705f0	8486be56-b226-428c-8e1d-b2866c6a2ec6	6617e8df-2e90-47ba-af2c-17e241034de0	2081-2082	charge	admission	Admission Fee	0	0	2026-09-20 00:00:00	\N	\N	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-20 02:19:13.068	2026-09-20 02:19:13.068	admission	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
23c50e64-847f-4e22-8466-60e1868aa466	dc5f516d-c315-47ea-8e95-f6eb1922523b	f3cff09a-b68c-4659-b0d1-c9f2d0bb83dd	710487c9-6f76-4c12-812b-caa3fcf705f0	\N	6617e8df-2e90-47ba-af2c-17e241034de0	2081-2082	charge	admission	Admission Fee	0	0	2026-09-20 00:00:00	\N	\N	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-20 02:19:21.065	2026-09-20 02:19:21.065	admission	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
5fb2a483-d517-4be0-a34f-df9246f2ce83	9f52fc82-325a-4828-98df-35acfc911318	2e4e95a2-9cc4-4ebd-a1ad-c4c40e9d8647	710487c9-6f76-4c12-812b-caa3fcf705f0	8486be56-b226-428c-8e1d-b2866c6a2ec6	6617e8df-2e90-47ba-af2c-17e241034de0	2081-2082	charge	admission	Admission Fee	0	0	2026-09-20 00:00:00	\N	\N	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-20 02:19:29.076	2026-09-20 02:19:29.076	admission	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
38c31c62-dbe2-4861-83e3-d3a5f16f4b2f	cd56aace-8ad3-404a-b4a1-a457d1fe115c	23ed6525-d105-481e-9b61-72602fa64330	710487c9-6f76-4c12-812b-caa3fcf705f0	8486be56-b226-428c-8e1d-b2866c6a2ec6	6617e8df-2e90-47ba-af2c-17e241034de0	2081-2082	charge	admission	Admission Fee	0	0	2026-09-20 00:00:00	\N	\N	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-20 02:19:36.84	2026-09-20 02:19:36.84	admission	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
9783c3ce-e18f-46eb-a3bb-7462c81f4607	5d7973e2-104a-4676-8949-d8453c806030	04122ece-cc10-4d29-ace1-34c166ae56eb	710487c9-6f76-4c12-812b-caa3fcf705f0	\N	6617e8df-2e90-47ba-af2c-17e241034de0	2081-2082	charge	admission	Admission Fee	0	0	2026-09-20 00:00:00	\N	\N	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-20 02:19:49.291	2026-09-20 02:19:49.291	admission	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
550b79b0-88c9-470f-9b24-0a01485fa979	5ea28c79-8817-4592-8cd7-c19b28128b4d	6f431a8f-c958-442a-97e6-dec09271b4cd	710487c9-6f76-4c12-812b-caa3fcf705f0	8486be56-b226-428c-8e1d-b2866c6a2ec6	6617e8df-2e90-47ba-af2c-17e241034de0	2081-2082	charge	admission	Admission Fee	0	0	2026-09-21 00:00:00	\N	\N	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-21 07:05:00.022	2026-09-21 07:05:00.022	admission	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
45fc1a01-edd1-4b58-9e18-55292465497f	5110ec86-8c45-441e-9537-e95e0ea6ca7d	594bcd2d-738e-45f7-85df-582c7c1eb50a	710487c9-6f76-4c12-812b-caa3fcf705f0	8486be56-b226-428c-8e1d-b2866c6a2ec6	6617e8df-2e90-47ba-af2c-17e241034de0	2081-2082	charge	admission	Admission Fee	0	0	2026-09-21 00:00:00	\N	\N	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-21 07:20:14.766	2026-09-21 07:20:14.766	admission	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
a3d1ff74-3449-446e-a7fe-f5bbfdbbdd7c	5271224c-a091-40e4-884b-d725ae36261f	65b7375b-c83f-475a-9eaa-2a2e2d020550	710487c9-6f76-4c12-812b-caa3fcf705f0	8486be56-b226-428c-8e1d-b2866c6a2ec6	6617e8df-2e90-47ba-af2c-17e241034de0	2081-2082	charge	admission	Admission Fee	0	0	2026-09-21 00:00:00	\N	\N	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-21 07:20:24.895	2026-09-21 07:20:24.895	admission	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
5e41c8d4-84ae-4195-9db2-b8c2ca25f4b3	32b30c7a-8ff4-4f5e-abc5-bdd9bea7c9d9	e1f958c8-960a-4515-b6d9-5d0e1426d046	710487c9-6f76-4c12-812b-caa3fcf705f0	8486be56-b226-428c-8e1d-b2866c6a2ec6	6617e8df-2e90-47ba-af2c-17e241034de0	2081-2082	charge	admission	Admission Fee	0	0	2026-09-21 00:00:00	\N	\N	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-21 07:20:32.843	2026-09-21 07:20:32.843	admission	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
54d70038-cf60-44e8-bfaf-5469b69e8843	2603446b-5e32-4907-9bd7-e9d10f20dca6	d0601112-feb7-4219-b67f-2e42aa90437b	85aae11f-5e0f-4b5f-9faf-b3b94392ae70	\N	583e9044-5dd7-47ff-bcc0-2f29faf4dc20	2082-2083	payment	other	Payment received	200	-200	2026-09-24 08:05:42.172	6f8d92da-86f5-4053-a6d6-1e39ba5f5f90	\N	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-24 08:05:42.172	2026-09-24 08:05:42.192	\N	80665ddd-74c4-48f7-91d0-975366c42f9a
\.


--
-- Data for Name: AccountingPaymentAllocation; Type: TABLE DATA; Schema: public; Owner: sikshyastra
--

COPY public."AccountingPaymentAllocation" (id, "admissionId", "studentUserId", "paymentEntryId", period, amount, "createdBy", "createdAt", "updatedAt", "schoolId") FROM stdin;
\.


--
-- Data for Name: AccountingReceipt; Type: TABLE DATA; Schema: public; Owner: sikshyastra
--

COPY public."AccountingReceipt" (id, "receiptNo", "admissionId", "studentUserId", "paymentDate", "paymentMethod", "openingBalance", "totalCharges", "totalDiscounts", "totalPayable", "amountPaid", "closingBalance", "lineItems", "schoolSnapshot", notes, "createdBy", "createdAt", "updatedAt", "schoolId", "glJournalEntryIds", "isVoided", "voidReason", "voidedAt", "voidedById") FROM stdin;
0b660a1a-8225-4ab2-949c-5f79615be717	RCT-20260920-532	55aa27d1-483f-4244-8bad-fd9f9851fc37	ddfa5534-2267-49f3-aaca-ae79112966cb	2026-09-20 01:26:31.003	cash	0	0	0	0	100	-100	[]	{"pan": "304592575", "email": "jsmmtta@gmail.com", "phone": "023530344", "schoolName": "Jaya Shree Muktinath Mechi Technical Training Academy Pvt. Ltd.", "receiptFooter": "Thank you for your payment.", "registrationNo": "39463/2062/2063"}	\N	a35843bf-877b-4bde-a902-69e1b7cba9df	2026-09-20 01:26:31.005	2026-09-20 01:26:31.059	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	["e01265a4-b9ba-4430-a02e-c0b75fd910a9"]	f	\N	\N	\N
6f8d92da-86f5-4053-a6d6-1e39ba5f5f90	RCT-20260924-626	2603446b-5e32-4907-9bd7-e9d10f20dca6	d0601112-feb7-4219-b67f-2e42aa90437b	2026-09-24 08:05:42.184	cash	0	0	0	0	200	-200	[]	{"schoolName": "Kree Sikshya", "receiptFooter": "Thank you for your payment."}	sssssss	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-24 08:05:42.189	2026-09-24 08:05:42.237	80665ddd-74c4-48f7-91d0-975366c42f9a	["8c157270-72cf-4d20-94bd-1d2ce6abca3e"]	f	\N	\N	\N
\.


--
-- Data for Name: AnonymousMessage; Type: TABLE DATA; Schema: public; Owner: sikshyastra
--

COPY public."AnonymousMessage" (id, content, "isRead", "createdAt", "senderId", "schoolId") FROM stdin;
\.


--
-- Data for Name: AnonymousMessageReply; Type: TABLE DATA; Schema: public; Owner: sikshyastra
--

COPY public."AnonymousMessageReply" (id, "messageId", content, "fromStaff", "authorId", "createdAt", "schoolId") FROM stdin;
\.


--
-- Data for Name: Asset; Type: TABLE DATA; Schema: public; Owner: sikshyastra
--

COPY public."Asset" (id, "schoolId", tag, name, category, location, "serialNumber", "acquisitionDate", cost, "salvageValue", "usefulLifeMonths", notes, "assetAccountId", "depreciationAccountId", "acquisitionJournalEntryId", status, "disposalDate", "disposalProceeds", "disposalJournalEntryId", "createdById", "createdAt", "updatedAt") FROM stdin;
3e0fa3f6-4dac-4f4d-8e8b-f7d9b6a04d45	80665ddd-74c4-48f7-91d0-975366c42f9a	hg	g vg	gggggggggggh	\N	\N	2026-09-24 00:00:00	7777	800	8	\N	c17ec33a-7fc6-466c-93dd-a886f8f819de	fa8aae9a-e1e0-488e-9cad-22174a900694	\N	ACTIVE	\N	\N	\N	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-24 07:59:34.303	2026-09-24 07:59:34.303
\.


--
-- Data for Name: AssetDepreciationEntry; Type: TABLE DATA; Schema: public; Owner: sikshyastra
--

COPY public."AssetDepreciationEntry" (id, "schoolId", "assetId", "periodEnd", amount, "journalEntryId", "createdById", "createdAt") FROM stdin;
\.


--
-- Data for Name: AttendanceLog; Type: TABLE DATA; Schema: public; Owner: sikshyastra
--

COPY public."AttendanceLog" (id, "userId", "biometricId", "timestamp", "deviceId", status, "createdAt", "updatedAt", "schoolId") FROM stdin;
\.


--
-- Data for Name: Batch; Type: TABLE DATA; Schema: public; Owner: sikshyastra
--

COPY public."Batch" (id, name, "academicYearId", "academicYear", description, "isActive", "createdBy", "updatedBy", "createdAt", "updatedAt", "schoolId") FROM stdin;
583e9044-5dd7-47ff-bcc0-2f29faf4dc20	4th Batch	9d7b0e51-4b38-4d28-9d95-44e44d93ff03	2082-2083		t	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:18:47.485	2026-09-15 02:18:47.485	80665ddd-74c4-48f7-91d0-975366c42f9a
bc12992d-51ef-4246-bd3c-8c85770dfa5b	5th Batch	0f6d8d99-6c97-4cc4-b485-3c130fe04645	2083-2084		t	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:18:47.51	2026-09-15 02:18:47.51	80665ddd-74c4-48f7-91d0-975366c42f9a
4d37435f-17e3-4e65-9772-bf2c0e71f182	3rd Batch	1cae5e22-b396-4bce-b9d2-a42738a7f7fd	2081-2082		t	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:18:47.534	2026-09-15 02:18:47.534	80665ddd-74c4-48f7-91d0-975366c42f9a
8988b125-47be-4b4d-bd03-98dc7f8c5303	4th Batch	b18aa16f-5cbb-40fc-b425-60be9d6245ba	2082-2083		t	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:20:52.731	2026-09-15 02:20:52.731	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
c66c61a8-88b2-458b-9af1-2c57dfc9f5ac	5th Batch	fb672600-c15a-4872-a07e-8b24cebea4d4	2083-2084		t	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:20:52.739	2026-09-15 02:20:52.739	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
6617e8df-2e90-47ba-af2c-17e241034de0	3rd Batch	4e76400f-ae58-4b8a-9f04-a6f9677cbb60	2081-2082		t	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:20:52.746	2026-09-15 02:20:52.746	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
\.


--
-- Data for Name: Class; Type: TABLE DATA; Schema: public; Owner: sikshyastra
--

COPY public."Class" (id, name, grade, "academicYear", "batchId", capacity, "classTeacher", description, "parentClass", "isActive", "createdAt", "updatedAt", "schoolId") FROM stdin;
85aae11f-5e0f-4b5f-9faf-b3b94392ae70	PCL in G.m 2nd Year	PCL in G.m 2nd Year	2082-2083	583e9044-5dd7-47ff-bcc0-2f29faf4dc20	40	\N		\N	t	2026-09-15 02:18:47.569	2026-09-15 02:18:47.569	80665ddd-74c4-48f7-91d0-975366c42f9a
b4ae94fe-847e-4cb3-8633-4bd8c85c1a74	PCL in G.m 1st Year	PCL in G.m 1st Year	2083-2084	bc12992d-51ef-4246-bd3c-8c85770dfa5b	40	\N		\N	t	2026-09-15 02:18:47.582	2026-09-15 02:18:47.582	80665ddd-74c4-48f7-91d0-975366c42f9a
23a2108f-97e9-41d0-b37b-a068b4865da8	PCL in G.m 3rd Year	PCL in G.m 3rd Year	2081-2082	4d37435f-17e3-4e65-9772-bf2c0e71f182	40	\N		\N	t	2026-09-15 02:18:47.596	2026-09-15 02:18:47.596	80665ddd-74c4-48f7-91d0-975366c42f9a
2dcf7d77-6f31-4e65-b72d-ad63cab09941	PCL in G.m 2nd Year	PCL in G.m 2nd Year	2082-2083	8988b125-47be-4b4d-bd03-98dc7f8c5303	40	\N		\N	t	2026-09-15 02:20:52.753	2026-09-15 02:20:52.753	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
f4809079-094a-459b-86f7-239d4f6f62e9	PCL in G.m 1st Year	PCL in G.m 1st Year	2083-2084	c66c61a8-88b2-458b-9af1-2c57dfc9f5ac	40	\N		\N	t	2026-09-15 02:20:52.758	2026-09-15 02:20:52.758	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
710487c9-6f76-4c12-812b-caa3fcf705f0	PCL in G.m 3rd Year	PCL in G.m 3rd Year	2081-2082	6617e8df-2e90-47ba-af2c-17e241034de0	40	\N		\N	t	2026-09-15 02:20:52.763	2026-09-15 02:20:52.763	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
8486be56-b226-428c-8e1d-b2866c6a2ec6	Section A	first_year	2081-2082	6617e8df-2e90-47ba-af2c-17e241034de0	40	\N		710487c9-6f76-4c12-812b-caa3fcf705f0	t	2026-09-15 02:36:52.321	2026-09-15 02:36:52.321	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
81acdbd3-a249-4fee-9fa9-0a4a0bb9f5f4	Section A	first_year	2082-2083	8988b125-47be-4b4d-bd03-98dc7f8c5303	40	\N		2dcf7d77-6f31-4e65-b72d-ad63cab09941	t	2026-09-15 02:44:35.863	2026-09-15 02:44:35.863	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
37764a73-ee8f-498b-92f4-a25d01f0e6c2	Section A	first_year	2083-2084	c66c61a8-88b2-458b-9af1-2c57dfc9f5ac	40	\N		f4809079-094a-459b-86f7-239d4f6f62e9	t	2026-09-15 02:49:11.298	2026-09-15 02:49:11.298	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
72be4a4f-391a-464a-87e0-7acf1ee97fe2	all	first_year	2083-2084	c66c61a8-88b2-458b-9af1-2c57dfc9f5ac	40	\N		\N	f	2026-09-17 02:23:19.249	2026-09-17 02:23:25.862	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
71d3d8aa-737b-4745-9385-07a420bcdef6	A	first_year	2083-2084	bc12992d-51ef-4246-bd3c-8c85770dfa5b	40	\N		b4ae94fe-847e-4cb3-8633-4bd8c85c1a74	t	2026-09-17 10:33:26.314	2026-09-17 10:33:26.314	80665ddd-74c4-48f7-91d0-975366c42f9a
\.


--
-- Data for Name: Department; Type: TABLE DATA; Schema: public; Owner: sikshyastra
--

COPY public."Department" (id, "schoolId", name, code, description, "headUserId", "isActive", "createdAt", "updatedAt") FROM stdin;
\.


--
-- Data for Name: EmailLog; Type: TABLE DATA; Schema: public; Owner: sikshyastra
--

COPY public."EmailLog" (id, "schoolId", "toEmail", subject, category, status, "providerMessageId", "errorMessage", "createdAt") FROM stdin;
87a8341e-529e-4d3f-8659-51b52afe01da	80665ddd-74c4-48f7-91d0-975366c42f9a	nxhettry2004@gmail.com	Your Kree Sikshya login credentials	auth.credentials_issued	sent	<202609151713.10136094134@smtp-relay.mailin.fr>	\N	2026-09-15 17:13:53.689
bc0134b4-c50b-432d-9344-d50695ec9cd6	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	puskarniraula33031@gmail.com	Your Jaya Shree Muktinath Mechi Technical Training Academy Pvt. Ltd. login credentials	auth.credentials_issued	sent	<202609160152.78345517795@smtp-relay.mailin.fr>	\N	2026-09-16 01:52:31.533
8a5f764a-d2f8-453e-82f6-a53f75875e5c	80665ddd-74c4-48f7-91d0-975366c42f9a	hari@example.com	Your Kree Sikshya login credentials	auth.credentials_issued	sent	<202609170920.82028976271@smtp-relay.mailin.fr>	\N	2026-09-17 09:20:48.826
bbc02d6f-bbae-4589-9fed-7d8e52987f08	80665ddd-74c4-48f7-91d0-975366c42f9a	nepal@gmail.com	Your Kree Sikshya login credentials	auth.credentials_issued	sent	<202609170922.37533386977@smtp-relay.mailin.fr>	\N	2026-09-17 09:22:10.26
9107a8da-e1da-4c1b-abc3-a41fbcff934d	80665ddd-74c4-48f7-91d0-975366c42f9a	nepal12@gmail.com	Your Kree Sikshya login credentials	auth.credentials_issued	sent	<202609210615.14405976645@smtp-relay.mailin.fr>	\N	2026-09-21 06:15:46.935
15573852-d41e-485c-ab72-cf1fa58f4a4f	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	geyanathneupane@gmail.com	Your Jaya Shree Muktinath Mechi Technical Training Academy Pvt. Ltd. login credentials	auth.credentials_issued	sent	<202609230139.77875258605@smtp-relay.mailin.fr>	\N	2026-09-23 01:39:38.856
\.


--
-- Data for Name: Exam; Type: TABLE DATA; Schema: public; Owner: sikshyastra
--

COPY public."Exam" (id, title, "academicYear", "startDate", "endDate", description, "classSectionIds", dates, status, finalized, "finalizedAt", "allowEditsAfterFinalize", "createdBy", "updatedBy", "createdAt", "updatedAt", "isCompleted", "completedAt", "completedBy", "resultEntryEnabled", "resultEntryEnabledAt", "resultEntryEnabledBy", "resultsPublishedAt", "resultsLockedAt", "schoolId") FROM stdin;
b5ccf733-eaaa-4f03-96b6-35c9eaafdb7c	First Internal Examination 2083	2083-2084	2026-10-05 00:00:00	2026-10-14 00:00:00	\N	{f4809079-094a-459b-86f7-239d4f6f62e9}	{2026-10-05,2026-10-06,2026-10-07,2026-10-08,2026-10-09,2026-10-10,2026-10-11,2026-10-12,2026-10-13,2026-10-14}	finalized	t	2026-09-20 07:00:33.227	t	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-20 06:50:13.101	2026-09-20 07:00:33.228	f	\N	\N	f	\N	\N	\N	\N	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
b295fa4f-f946-4c24-879a-51fc956bb1ad	mid term	2083-2084	2026-09-25 00:00:00	2026-09-30 00:00:00	\N	{b4ae94fe-847e-4cb3-8633-4bd8c85c1a74,85aae11f-5e0f-4b5f-9faf-b3b94392ae70,23a2108f-97e9-41d0-b37b-a068b4865da8,71d3d8aa-737b-4745-9385-07a420bcdef6}	{2026-09-25,2026-09-26,2026-09-27,2026-09-28,2026-09-29,2026-09-30}	finalized	t	2026-09-24 07:53:14.438	t	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-24 07:51:20.141	2026-09-24 07:53:14.438	f	\N	\N	f	\N	\N	\N	\N	80665ddd-74c4-48f7-91d0-975366c42f9a
\.


--
-- Data for Name: ExamAuditLog; Type: TABLE DATA; Schema: public; Owner: sikshyastra
--

COPY public."ExamAuditLog" (id, "examId", action, actor, metadata, "createdAt", "schoolId") FROM stdin;
6b553895-9f3a-4617-b48e-95b3bf6840ef	b5ccf733-eaaa-4f03-96b6-35c9eaafdb7c	exam_created	b45207c2-7c2c-4014-b09c-a8129886eaad	{"title": "First Internal Examination 2083"}	2026-09-20 06:50:13.11	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
9a9a6933-db0c-40b0-85a2-c86ebbd6808d	b5ccf733-eaaa-4f03-96b6-35c9eaafdb7c	exam_updated	b45207c2-7c2c-4014-b09c-a8129886eaad	\N	2026-09-20 06:52:14.38	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
6e1d4097-1ec7-425d-9426-e137da56b155	b5ccf733-eaaa-4f03-96b6-35c9eaafdb7c	draft_saved	b45207c2-7c2c-4014-b09c-a8129886eaad	{"versionId": "486a63fb-b054-44d4-a4df-b1b70983506a"}	2026-09-20 06:52:14.702	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
9af6a590-4fa6-4bfe-9f6d-b12f46e72ca0	b5ccf733-eaaa-4f03-96b6-35c9eaafdb7c	exam_updated	b45207c2-7c2c-4014-b09c-a8129886eaad	\N	2026-09-20 07:00:33.059	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
6e5ea2e4-4484-4c86-80d4-aaee598f9df5	b5ccf733-eaaa-4f03-96b6-35c9eaafdb7c	exam_finalized	b45207c2-7c2c-4014-b09c-a8129886eaad	\N	2026-09-20 07:00:33.235	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
93c47778-b5e9-4f21-bb40-069a45e3c27b	b295fa4f-f946-4c24-879a-51fc956bb1ad	exam_created	16a39e45-0f61-4144-ba80-0e3cb3db751e	{"title": "mid term"}	2026-09-24 07:51:20.151	80665ddd-74c4-48f7-91d0-975366c42f9a
56513c94-946c-4988-a3d8-ca6ce05a1920	b295fa4f-f946-4c24-879a-51fc956bb1ad	exam_updated	16a39e45-0f61-4144-ba80-0e3cb3db751e	\N	2026-09-24 07:53:14.158	80665ddd-74c4-48f7-91d0-975366c42f9a
0e23c1ec-362f-4e22-8df9-2d3f596c7bc0	b295fa4f-f946-4c24-879a-51fc956bb1ad	exam_finalized	16a39e45-0f61-4144-ba80-0e3cb3db751e	\N	2026-09-24 07:53:14.447	80665ddd-74c4-48f7-91d0-975366c42f9a
\.


--
-- Data for Name: ExamResult; Type: TABLE DATA; Schema: public; Owner: sikshyastra
--

COPY public."ExamResult" (id, "examId", "studentId", "classSectionId", "subjectId", "marksObtained", "fullMarks", "passMarks", grade, remarks, "isAbsent", "publishedAt", "createdBy", "updatedBy", "createdAt", "updatedAt", "theoryMarks", "practicalMarks", "gradePoint", "attendanceStatus", "passStatus", "schoolId") FROM stdin;
\.


--
-- Data for Name: ExamResultAssignment; Type: TABLE DATA; Schema: public; Owner: sikshyastra
--

COPY public."ExamResultAssignment" (id, "examId", "classSectionId", "subjectId", "teacherId", status, "canEditSubmitted", "submittedAt", "reviewedAt", "approvedAt", "publishedAt", "lockedAt", "createdBy", "updatedBy", "createdAt", "updatedAt", "schoolId") FROM stdin;
\.


--
-- Data for Name: ExamSchedule; Type: TABLE DATA; Schema: public; Owner: sikshyastra
--

COPY public."ExamSchedule" (id, "examId", "classSectionId", "examDate", "subjectId", "startTime", "endTime", room, "createdAt", "updatedAt", "schoolId") FROM stdin;
d9f3c5b9-991d-4775-a1f3-4d01101272a3	b5ccf733-eaaa-4f03-96b6-35c9eaafdb7c	f4809079-094a-459b-86f7-239d4f6f62e9	2026-10-05	4120324d-e3c2-43f4-afcc-76433f78d4c3	\N	\N	\N	2026-09-20 07:00:33.05	2026-09-20 07:00:33.05	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
2b20c8e2-58a9-4fe0-b54d-af7545b41076	b5ccf733-eaaa-4f03-96b6-35c9eaafdb7c	f4809079-094a-459b-86f7-239d4f6f62e9	2026-10-06	f987a8af-de79-4e46-ad43-e3198e981e6d	\N	\N	\N	2026-09-20 07:00:33.05	2026-09-20 07:00:33.05	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
8f34c3a0-28dd-40d5-b7f8-b4cea37759c0	b5ccf733-eaaa-4f03-96b6-35c9eaafdb7c	f4809079-094a-459b-86f7-239d4f6f62e9	2026-10-07	1d620380-468e-4d00-a72b-d1c88195b317	\N	\N	\N	2026-09-20 07:00:33.05	2026-09-20 07:00:33.05	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
9e3e194b-5ad3-4549-8331-f58bacc56759	b5ccf733-eaaa-4f03-96b6-35c9eaafdb7c	f4809079-094a-459b-86f7-239d4f6f62e9	2026-10-08	c48ddc00-2085-4831-8a20-4917cb04187d	\N	\N	\N	2026-09-20 07:00:33.05	2026-09-20 07:00:33.05	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
0f1099dc-6320-4124-a9c1-be25abfaffa0	b5ccf733-eaaa-4f03-96b6-35c9eaafdb7c	f4809079-094a-459b-86f7-239d4f6f62e9	2026-10-09	06ffbe27-0383-404c-8c6f-b02f55015e11	\N	\N	\N	2026-09-20 07:00:33.05	2026-09-20 07:00:33.05	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
2def02d1-7474-41a5-a501-7d5b1675b66e	b5ccf733-eaaa-4f03-96b6-35c9eaafdb7c	f4809079-094a-459b-86f7-239d4f6f62e9	2026-10-10	__HOLIDAY__	\N	\N	\N	2026-09-20 07:00:33.05	2026-09-20 07:00:33.05	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
ffdb072d-4f4e-4a12-b500-79698f79160a	b5ccf733-eaaa-4f03-96b6-35c9eaafdb7c	f4809079-094a-459b-86f7-239d4f6f62e9	2026-10-11	b6661d9c-4aa3-4391-b799-c71e56ea2831	\N	\N	\N	2026-09-20 07:00:33.05	2026-09-20 07:00:33.05	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
331dc473-261c-4352-be42-5712f6800516	b5ccf733-eaaa-4f03-96b6-35c9eaafdb7c	f4809079-094a-459b-86f7-239d4f6f62e9	2026-10-12	de37ab8a-90a5-4ca5-af59-fa01e18d3b09	\N	\N	\N	2026-09-20 07:00:33.05	2026-09-20 07:00:33.05	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
ca467742-4e6d-482f-88d9-aacaccf16a60	b5ccf733-eaaa-4f03-96b6-35c9eaafdb7c	f4809079-094a-459b-86f7-239d4f6f62e9	2026-10-13	2b8336e3-2bc6-48f4-95bd-e7b6dd0ddb47	\N	\N	\N	2026-09-20 07:00:33.05	2026-09-20 07:00:33.05	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
67a3cf63-84e7-431d-9b95-c015722a49e9	b5ccf733-eaaa-4f03-96b6-35c9eaafdb7c	f4809079-094a-459b-86f7-239d4f6f62e9	2026-10-14	ddbe2063-097a-4c41-b4ea-33b61f9cc13f	\N	\N	\N	2026-09-20 07:00:33.05	2026-09-20 07:00:33.05	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
cbb51c4a-7c80-44b7-b29d-a04292edd20c	b295fa4f-f946-4c24-879a-51fc956bb1ad	b4ae94fe-847e-4cb3-8633-4bd8c85c1a74	2026-09-25	120d39d2-6a47-4ea8-94f6-3d60c0483c30	\N	\N	\N	2026-09-24 07:53:14.142	2026-09-24 07:53:14.142	80665ddd-74c4-48f7-91d0-975366c42f9a
679a69be-1ca0-4ecb-ad3c-3a979d0bf187	b295fa4f-f946-4c24-879a-51fc956bb1ad	b4ae94fe-847e-4cb3-8633-4bd8c85c1a74	2026-09-26	__HOLIDAY__	\N	\N	\N	2026-09-24 07:53:14.142	2026-09-24 07:53:14.142	80665ddd-74c4-48f7-91d0-975366c42f9a
97a233bf-8f51-486c-b9ce-7cec043c76f1	b295fa4f-f946-4c24-879a-51fc956bb1ad	b4ae94fe-847e-4cb3-8633-4bd8c85c1a74	2026-09-27	__HOLIDAY__	\N	\N	\N	2026-09-24 07:53:14.142	2026-09-24 07:53:14.142	80665ddd-74c4-48f7-91d0-975366c42f9a
1db20a41-828f-4539-8150-31cff940971d	b295fa4f-f946-4c24-879a-51fc956bb1ad	b4ae94fe-847e-4cb3-8633-4bd8c85c1a74	2026-09-28	__HOLIDAY__	\N	\N	\N	2026-09-24 07:53:14.142	2026-09-24 07:53:14.142	80665ddd-74c4-48f7-91d0-975366c42f9a
7771cccf-a9cd-4853-b48c-e8fc123afc91	b295fa4f-f946-4c24-879a-51fc956bb1ad	b4ae94fe-847e-4cb3-8633-4bd8c85c1a74	2026-09-29	__HOLIDAY__	\N	\N	\N	2026-09-24 07:53:14.142	2026-09-24 07:53:14.142	80665ddd-74c4-48f7-91d0-975366c42f9a
4a667a40-a89f-4123-8e5c-b10f1141c7df	b295fa4f-f946-4c24-879a-51fc956bb1ad	b4ae94fe-847e-4cb3-8633-4bd8c85c1a74	2026-09-30	__HOLIDAY__	\N	\N	\N	2026-09-24 07:53:14.142	2026-09-24 07:53:14.142	80665ddd-74c4-48f7-91d0-975366c42f9a
6fdea964-4d7d-46fd-a522-65de3ba759f1	b295fa4f-f946-4c24-879a-51fc956bb1ad	85aae11f-5e0f-4b5f-9faf-b3b94392ae70	2026-09-25	__HOLIDAY__	\N	\N	\N	2026-09-24 07:53:14.142	2026-09-24 07:53:14.142	80665ddd-74c4-48f7-91d0-975366c42f9a
a9d9db92-296a-43b9-a88a-8017669dbd6f	b295fa4f-f946-4c24-879a-51fc956bb1ad	85aae11f-5e0f-4b5f-9faf-b3b94392ae70	2026-09-26	__HOLIDAY__	\N	\N	\N	2026-09-24 07:53:14.142	2026-09-24 07:53:14.142	80665ddd-74c4-48f7-91d0-975366c42f9a
06db2054-5319-421e-9f9a-1df5ab13d2e3	b295fa4f-f946-4c24-879a-51fc956bb1ad	85aae11f-5e0f-4b5f-9faf-b3b94392ae70	2026-09-27	__HOLIDAY__	\N	\N	\N	2026-09-24 07:53:14.142	2026-09-24 07:53:14.142	80665ddd-74c4-48f7-91d0-975366c42f9a
934214ff-c98a-4344-9ca2-1df2a1aa0a1a	b295fa4f-f946-4c24-879a-51fc956bb1ad	85aae11f-5e0f-4b5f-9faf-b3b94392ae70	2026-09-28	__HOLIDAY__	\N	\N	\N	2026-09-24 07:53:14.142	2026-09-24 07:53:14.142	80665ddd-74c4-48f7-91d0-975366c42f9a
5fa2fcc6-57bb-4388-b17b-940b6e27c71c	b295fa4f-f946-4c24-879a-51fc956bb1ad	85aae11f-5e0f-4b5f-9faf-b3b94392ae70	2026-09-29	__HOLIDAY__	\N	\N	\N	2026-09-24 07:53:14.142	2026-09-24 07:53:14.142	80665ddd-74c4-48f7-91d0-975366c42f9a
c458c79b-993f-45ef-b52b-d46044f43067	b295fa4f-f946-4c24-879a-51fc956bb1ad	85aae11f-5e0f-4b5f-9faf-b3b94392ae70	2026-09-30	120d39d2-6a47-4ea8-94f6-3d60c0483c30	\N	\N	\N	2026-09-24 07:53:14.142	2026-09-24 07:53:14.142	80665ddd-74c4-48f7-91d0-975366c42f9a
b92719e0-5704-4087-8660-46830ec808eb	b295fa4f-f946-4c24-879a-51fc956bb1ad	23a2108f-97e9-41d0-b37b-a068b4865da8	2026-09-25	120d39d2-6a47-4ea8-94f6-3d60c0483c30	\N	\N	\N	2026-09-24 07:53:14.142	2026-09-24 07:53:14.142	80665ddd-74c4-48f7-91d0-975366c42f9a
1fe7ddee-9a10-43b2-bf42-0794a2b95122	b295fa4f-f946-4c24-879a-51fc956bb1ad	23a2108f-97e9-41d0-b37b-a068b4865da8	2026-09-26	__HOLIDAY__	\N	\N	\N	2026-09-24 07:53:14.142	2026-09-24 07:53:14.142	80665ddd-74c4-48f7-91d0-975366c42f9a
6bbe12ce-8387-4090-9b88-dd5a4de2c955	b295fa4f-f946-4c24-879a-51fc956bb1ad	23a2108f-97e9-41d0-b37b-a068b4865da8	2026-09-27	__HOLIDAY__	\N	\N	\N	2026-09-24 07:53:14.142	2026-09-24 07:53:14.142	80665ddd-74c4-48f7-91d0-975366c42f9a
14d71747-ad68-490b-8a6a-f82420e04299	b295fa4f-f946-4c24-879a-51fc956bb1ad	23a2108f-97e9-41d0-b37b-a068b4865da8	2026-09-28	__HOLIDAY__	\N	\N	\N	2026-09-24 07:53:14.142	2026-09-24 07:53:14.142	80665ddd-74c4-48f7-91d0-975366c42f9a
853c6221-7b86-4ace-a13e-abbe408b576f	b295fa4f-f946-4c24-879a-51fc956bb1ad	23a2108f-97e9-41d0-b37b-a068b4865da8	2026-09-29	__HOLIDAY__	\N	\N	\N	2026-09-24 07:53:14.142	2026-09-24 07:53:14.142	80665ddd-74c4-48f7-91d0-975366c42f9a
512a8824-5291-43f5-aa59-69a0b91cb8e1	b295fa4f-f946-4c24-879a-51fc956bb1ad	23a2108f-97e9-41d0-b37b-a068b4865da8	2026-09-30	__HOLIDAY__	\N	\N	\N	2026-09-24 07:53:14.142	2026-09-24 07:53:14.142	80665ddd-74c4-48f7-91d0-975366c42f9a
0938c44f-f066-4e90-93b3-0a840fb11fb2	b295fa4f-f946-4c24-879a-51fc956bb1ad	71d3d8aa-737b-4745-9385-07a420bcdef6	2026-09-25	__HOLIDAY__	\N	\N	\N	2026-09-24 07:53:14.142	2026-09-24 07:53:14.142	80665ddd-74c4-48f7-91d0-975366c42f9a
17a7504d-a5d5-4d33-9987-969347be273d	b295fa4f-f946-4c24-879a-51fc956bb1ad	71d3d8aa-737b-4745-9385-07a420bcdef6	2026-09-26	120d39d2-6a47-4ea8-94f6-3d60c0483c30	\N	\N	\N	2026-09-24 07:53:14.142	2026-09-24 07:53:14.142	80665ddd-74c4-48f7-91d0-975366c42f9a
991cc816-f2b1-4d4a-bf17-cc32c59b13bb	b295fa4f-f946-4c24-879a-51fc956bb1ad	71d3d8aa-737b-4745-9385-07a420bcdef6	2026-09-27	__HOLIDAY__	\N	\N	\N	2026-09-24 07:53:14.142	2026-09-24 07:53:14.142	80665ddd-74c4-48f7-91d0-975366c42f9a
da9b1a79-86ce-4149-a65d-9bc341218abc	b295fa4f-f946-4c24-879a-51fc956bb1ad	71d3d8aa-737b-4745-9385-07a420bcdef6	2026-09-28	__HOLIDAY__	\N	\N	\N	2026-09-24 07:53:14.142	2026-09-24 07:53:14.142	80665ddd-74c4-48f7-91d0-975366c42f9a
48c0b965-ac4f-4d19-b6d9-74c5217acd0c	b295fa4f-f946-4c24-879a-51fc956bb1ad	71d3d8aa-737b-4745-9385-07a420bcdef6	2026-09-29	__HOLIDAY__	\N	\N	\N	2026-09-24 07:53:14.142	2026-09-24 07:53:14.142	80665ddd-74c4-48f7-91d0-975366c42f9a
2722ea74-e216-4e53-a98c-8936516765da	b295fa4f-f946-4c24-879a-51fc956bb1ad	71d3d8aa-737b-4745-9385-07a420bcdef6	2026-09-30	__HOLIDAY__	\N	\N	\N	2026-09-24 07:53:14.142	2026-09-24 07:53:14.142	80665ddd-74c4-48f7-91d0-975366c42f9a
\.


--
-- Data for Name: ExamVersion; Type: TABLE DATA; Schema: public; Owner: sikshyastra
--

COPY public."ExamVersion" (id, "examId", label, status, snapshot, "createdBy", "createdAt", "schoolId") FROM stdin;
486a63fb-b054-44d4-a4df-b1b70983506a	b5ccf733-eaaa-4f03-96b6-35c9eaafdb7c	Draft saved	Draft	{"dates": ["2026-10-05", "2026-10-06", "2026-10-07", "2026-10-08", "2026-10-09", "2026-10-10", "2026-10-11", "2026-10-12", "2026-10-13", "2026-10-14"], "title": "First Internal Examination 2083", "endDate": "2026-10-14T00:00:00.000Z", "schedules": [{"id": "c46cc89b-eca8-41a3-93be-d53b197ca25e", "room": null, "examId": "b5ccf733-eaaa-4f03-96b6-35c9eaafdb7c", "endTime": null, "examDate": "2026-10-05", "schoolId": "82ccff69-7f6f-4b58-8e2b-90a0f29d14e8", "createdAt": "2026-09-20T06:52:14.369Z", "startTime": null, "subjectId": "4120324d-e3c2-43f4-afcc-76433f78d4c3", "updatedAt": "2026-09-20T06:52:14.369Z", "classSectionId": "f4809079-094a-459b-86f7-239d4f6f62e9"}, {"id": "54390c92-9ad6-4b03-9692-b0278ad512f2", "room": null, "examId": "b5ccf733-eaaa-4f03-96b6-35c9eaafdb7c", "endTime": null, "examDate": "2026-10-06", "schoolId": "82ccff69-7f6f-4b58-8e2b-90a0f29d14e8", "createdAt": "2026-09-20T06:52:14.369Z", "startTime": null, "subjectId": "f987a8af-de79-4e46-ad43-e3198e981e6d", "updatedAt": "2026-09-20T06:52:14.369Z", "classSectionId": "f4809079-094a-459b-86f7-239d4f6f62e9"}, {"id": "c942c56c-e2f5-4575-9957-e8834140a6ea", "room": null, "examId": "b5ccf733-eaaa-4f03-96b6-35c9eaafdb7c", "endTime": null, "examDate": "2026-10-07", "schoolId": "82ccff69-7f6f-4b58-8e2b-90a0f29d14e8", "createdAt": "2026-09-20T06:52:14.369Z", "startTime": null, "subjectId": "1d620380-468e-4d00-a72b-d1c88195b317", "updatedAt": "2026-09-20T06:52:14.369Z", "classSectionId": "f4809079-094a-459b-86f7-239d4f6f62e9"}, {"id": "72c5d9b0-e3c3-4031-ba88-39f524fac1ad", "room": null, "examId": "b5ccf733-eaaa-4f03-96b6-35c9eaafdb7c", "endTime": null, "examDate": "2026-10-08", "schoolId": "82ccff69-7f6f-4b58-8e2b-90a0f29d14e8", "createdAt": "2026-09-20T06:52:14.369Z", "startTime": null, "subjectId": "c48ddc00-2085-4831-8a20-4917cb04187d", "updatedAt": "2026-09-20T06:52:14.369Z", "classSectionId": "f4809079-094a-459b-86f7-239d4f6f62e9"}, {"id": "25702df1-0948-4a6e-a588-014b4d6a3ee6", "room": null, "examId": "b5ccf733-eaaa-4f03-96b6-35c9eaafdb7c", "endTime": null, "examDate": "2026-10-09", "schoolId": "82ccff69-7f6f-4b58-8e2b-90a0f29d14e8", "createdAt": "2026-09-20T06:52:14.369Z", "startTime": null, "subjectId": "06ffbe27-0383-404c-8c6f-b02f55015e11", "updatedAt": "2026-09-20T06:52:14.369Z", "classSectionId": "f4809079-094a-459b-86f7-239d4f6f62e9"}, {"id": "708cd05f-0940-40a6-8050-a81bd449f59f", "room": null, "examId": "b5ccf733-eaaa-4f03-96b6-35c9eaafdb7c", "endTime": null, "examDate": "2026-10-10", "schoolId": "82ccff69-7f6f-4b58-8e2b-90a0f29d14e8", "createdAt": "2026-09-20T06:52:14.369Z", "startTime": null, "subjectId": "__HOLIDAY__", "updatedAt": "2026-09-20T06:52:14.369Z", "classSectionId": "f4809079-094a-459b-86f7-239d4f6f62e9"}, {"id": "5d37a065-e9c4-491a-8860-fb3f94fc5838", "room": null, "examId": "b5ccf733-eaaa-4f03-96b6-35c9eaafdb7c", "endTime": null, "examDate": "2026-10-11", "schoolId": "82ccff69-7f6f-4b58-8e2b-90a0f29d14e8", "createdAt": "2026-09-20T06:52:14.369Z", "startTime": null, "subjectId": "b6661d9c-4aa3-4391-b799-c71e56ea2831", "updatedAt": "2026-09-20T06:52:14.369Z", "classSectionId": "f4809079-094a-459b-86f7-239d4f6f62e9"}, {"id": "5a5d1630-99bc-4881-8579-2deb6e877f7d", "room": null, "examId": "b5ccf733-eaaa-4f03-96b6-35c9eaafdb7c", "endTime": null, "examDate": "2026-10-12", "schoolId": "82ccff69-7f6f-4b58-8e2b-90a0f29d14e8", "createdAt": "2026-09-20T06:52:14.369Z", "startTime": null, "subjectId": "de37ab8a-90a5-4ca5-af59-fa01e18d3b09", "updatedAt": "2026-09-20T06:52:14.369Z", "classSectionId": "f4809079-094a-459b-86f7-239d4f6f62e9"}, {"id": "42622469-bd19-4916-9297-f67581156f95", "room": null, "examId": "b5ccf733-eaaa-4f03-96b6-35c9eaafdb7c", "endTime": null, "examDate": "2026-10-13", "schoolId": "82ccff69-7f6f-4b58-8e2b-90a0f29d14e8", "createdAt": "2026-09-20T06:52:14.369Z", "startTime": null, "subjectId": "2b8336e3-2bc6-48f4-95bd-e7b6dd0ddb47", "updatedAt": "2026-09-20T06:52:14.369Z", "classSectionId": "f4809079-094a-459b-86f7-239d4f6f62e9"}, {"id": "4eb1405e-bfee-453e-9d76-1c9dafed8a1f", "room": null, "examId": "b5ccf733-eaaa-4f03-96b6-35c9eaafdb7c", "endTime": null, "examDate": "2026-10-14", "schoolId": "82ccff69-7f6f-4b58-8e2b-90a0f29d14e8", "createdAt": "2026-09-20T06:52:14.369Z", "startTime": null, "subjectId": "ddbe2063-097a-4c41-b4ea-33b61f9cc13f", "updatedAt": "2026-09-20T06:52:14.369Z", "classSectionId": "f4809079-094a-459b-86f7-239d4f6f62e9"}], "startDate": "2026-10-05T00:00:00.000Z", "description": null, "academicYear": "2083-2084", "classSectionIds": ["f4809079-094a-459b-86f7-239d4f6f62e9"], "allowEditsAfterFinalize": true}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-20 06:52:14.699	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
4dd449c3-6712-4816-b7d3-a3214a7ee045	b5ccf733-eaaa-4f03-96b6-35c9eaafdb7c	Finalized schedule	Finalized	{"dates": ["2026-10-05", "2026-10-06", "2026-10-07", "2026-10-08", "2026-10-09", "2026-10-10", "2026-10-11", "2026-10-12", "2026-10-13", "2026-10-14"], "title": "First Internal Examination 2083", "endDate": "2026-10-14T00:00:00.000Z", "schedules": [{"id": "d9f3c5b9-991d-4775-a1f3-4d01101272a3", "room": null, "examId": "b5ccf733-eaaa-4f03-96b6-35c9eaafdb7c", "endTime": null, "examDate": "2026-10-05", "schoolId": "82ccff69-7f6f-4b58-8e2b-90a0f29d14e8", "createdAt": "2026-09-20T07:00:33.050Z", "startTime": null, "subjectId": "4120324d-e3c2-43f4-afcc-76433f78d4c3", "updatedAt": "2026-09-20T07:00:33.050Z", "classSectionId": "f4809079-094a-459b-86f7-239d4f6f62e9"}, {"id": "2b20c8e2-58a9-4fe0-b54d-af7545b41076", "room": null, "examId": "b5ccf733-eaaa-4f03-96b6-35c9eaafdb7c", "endTime": null, "examDate": "2026-10-06", "schoolId": "82ccff69-7f6f-4b58-8e2b-90a0f29d14e8", "createdAt": "2026-09-20T07:00:33.050Z", "startTime": null, "subjectId": "f987a8af-de79-4e46-ad43-e3198e981e6d", "updatedAt": "2026-09-20T07:00:33.050Z", "classSectionId": "f4809079-094a-459b-86f7-239d4f6f62e9"}, {"id": "8f34c3a0-28dd-40d5-b7f8-b4cea37759c0", "room": null, "examId": "b5ccf733-eaaa-4f03-96b6-35c9eaafdb7c", "endTime": null, "examDate": "2026-10-07", "schoolId": "82ccff69-7f6f-4b58-8e2b-90a0f29d14e8", "createdAt": "2026-09-20T07:00:33.050Z", "startTime": null, "subjectId": "1d620380-468e-4d00-a72b-d1c88195b317", "updatedAt": "2026-09-20T07:00:33.050Z", "classSectionId": "f4809079-094a-459b-86f7-239d4f6f62e9"}, {"id": "9e3e194b-5ad3-4549-8331-f58bacc56759", "room": null, "examId": "b5ccf733-eaaa-4f03-96b6-35c9eaafdb7c", "endTime": null, "examDate": "2026-10-08", "schoolId": "82ccff69-7f6f-4b58-8e2b-90a0f29d14e8", "createdAt": "2026-09-20T07:00:33.050Z", "startTime": null, "subjectId": "c48ddc00-2085-4831-8a20-4917cb04187d", "updatedAt": "2026-09-20T07:00:33.050Z", "classSectionId": "f4809079-094a-459b-86f7-239d4f6f62e9"}, {"id": "0f1099dc-6320-4124-a9c1-be25abfaffa0", "room": null, "examId": "b5ccf733-eaaa-4f03-96b6-35c9eaafdb7c", "endTime": null, "examDate": "2026-10-09", "schoolId": "82ccff69-7f6f-4b58-8e2b-90a0f29d14e8", "createdAt": "2026-09-20T07:00:33.050Z", "startTime": null, "subjectId": "06ffbe27-0383-404c-8c6f-b02f55015e11", "updatedAt": "2026-09-20T07:00:33.050Z", "classSectionId": "f4809079-094a-459b-86f7-239d4f6f62e9"}, {"id": "2def02d1-7474-41a5-a501-7d5b1675b66e", "room": null, "examId": "b5ccf733-eaaa-4f03-96b6-35c9eaafdb7c", "endTime": null, "examDate": "2026-10-10", "schoolId": "82ccff69-7f6f-4b58-8e2b-90a0f29d14e8", "createdAt": "2026-09-20T07:00:33.050Z", "startTime": null, "subjectId": "__HOLIDAY__", "updatedAt": "2026-09-20T07:00:33.050Z", "classSectionId": "f4809079-094a-459b-86f7-239d4f6f62e9"}, {"id": "ffdb072d-4f4e-4a12-b500-79698f79160a", "room": null, "examId": "b5ccf733-eaaa-4f03-96b6-35c9eaafdb7c", "endTime": null, "examDate": "2026-10-11", "schoolId": "82ccff69-7f6f-4b58-8e2b-90a0f29d14e8", "createdAt": "2026-09-20T07:00:33.050Z", "startTime": null, "subjectId": "b6661d9c-4aa3-4391-b799-c71e56ea2831", "updatedAt": "2026-09-20T07:00:33.050Z", "classSectionId": "f4809079-094a-459b-86f7-239d4f6f62e9"}, {"id": "331dc473-261c-4352-be42-5712f6800516", "room": null, "examId": "b5ccf733-eaaa-4f03-96b6-35c9eaafdb7c", "endTime": null, "examDate": "2026-10-12", "schoolId": "82ccff69-7f6f-4b58-8e2b-90a0f29d14e8", "createdAt": "2026-09-20T07:00:33.050Z", "startTime": null, "subjectId": "de37ab8a-90a5-4ca5-af59-fa01e18d3b09", "updatedAt": "2026-09-20T07:00:33.050Z", "classSectionId": "f4809079-094a-459b-86f7-239d4f6f62e9"}, {"id": "ca467742-4e6d-482f-88d9-aacaccf16a60", "room": null, "examId": "b5ccf733-eaaa-4f03-96b6-35c9eaafdb7c", "endTime": null, "examDate": "2026-10-13", "schoolId": "82ccff69-7f6f-4b58-8e2b-90a0f29d14e8", "createdAt": "2026-09-20T07:00:33.050Z", "startTime": null, "subjectId": "2b8336e3-2bc6-48f4-95bd-e7b6dd0ddb47", "updatedAt": "2026-09-20T07:00:33.050Z", "classSectionId": "f4809079-094a-459b-86f7-239d4f6f62e9"}, {"id": "67a3cf63-84e7-431d-9b95-c015722a49e9", "room": null, "examId": "b5ccf733-eaaa-4f03-96b6-35c9eaafdb7c", "endTime": null, "examDate": "2026-10-14", "schoolId": "82ccff69-7f6f-4b58-8e2b-90a0f29d14e8", "createdAt": "2026-09-20T07:00:33.050Z", "startTime": null, "subjectId": "ddbe2063-097a-4c41-b4ea-33b61f9cc13f", "updatedAt": "2026-09-20T07:00:33.050Z", "classSectionId": "f4809079-094a-459b-86f7-239d4f6f62e9"}], "startDate": "2026-10-05T00:00:00.000Z", "description": null, "academicYear": "2083-2084", "classSectionIds": ["f4809079-094a-459b-86f7-239d4f6f62e9"], "allowEditsAfterFinalize": true}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-20 07:00:33.231	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
f98936b0-f1ac-476b-89d1-8c7db7dfef5f	b295fa4f-f946-4c24-879a-51fc956bb1ad	Finalized schedule	Finalized	{"dates": ["2026-09-25", "2026-09-26", "2026-09-27", "2026-09-28", "2026-09-29", "2026-09-30"], "title": "mid term", "endDate": "2026-09-30T00:00:00.000Z", "schedules": [{"id": "cbb51c4a-7c80-44b7-b29d-a04292edd20c", "room": null, "examId": "b295fa4f-f946-4c24-879a-51fc956bb1ad", "endTime": null, "examDate": "2026-09-25", "schoolId": "80665ddd-74c4-48f7-91d0-975366c42f9a", "createdAt": "2026-09-24T07:53:14.142Z", "startTime": null, "subjectId": "120d39d2-6a47-4ea8-94f6-3d60c0483c30", "updatedAt": "2026-09-24T07:53:14.142Z", "classSectionId": "b4ae94fe-847e-4cb3-8633-4bd8c85c1a74"}, {"id": "679a69be-1ca0-4ecb-ad3c-3a979d0bf187", "room": null, "examId": "b295fa4f-f946-4c24-879a-51fc956bb1ad", "endTime": null, "examDate": "2026-09-26", "schoolId": "80665ddd-74c4-48f7-91d0-975366c42f9a", "createdAt": "2026-09-24T07:53:14.142Z", "startTime": null, "subjectId": "__HOLIDAY__", "updatedAt": "2026-09-24T07:53:14.142Z", "classSectionId": "b4ae94fe-847e-4cb3-8633-4bd8c85c1a74"}, {"id": "97a233bf-8f51-486c-b9ce-7cec043c76f1", "room": null, "examId": "b295fa4f-f946-4c24-879a-51fc956bb1ad", "endTime": null, "examDate": "2026-09-27", "schoolId": "80665ddd-74c4-48f7-91d0-975366c42f9a", "createdAt": "2026-09-24T07:53:14.142Z", "startTime": null, "subjectId": "__HOLIDAY__", "updatedAt": "2026-09-24T07:53:14.142Z", "classSectionId": "b4ae94fe-847e-4cb3-8633-4bd8c85c1a74"}, {"id": "1db20a41-828f-4539-8150-31cff940971d", "room": null, "examId": "b295fa4f-f946-4c24-879a-51fc956bb1ad", "endTime": null, "examDate": "2026-09-28", "schoolId": "80665ddd-74c4-48f7-91d0-975366c42f9a", "createdAt": "2026-09-24T07:53:14.142Z", "startTime": null, "subjectId": "__HOLIDAY__", "updatedAt": "2026-09-24T07:53:14.142Z", "classSectionId": "b4ae94fe-847e-4cb3-8633-4bd8c85c1a74"}, {"id": "7771cccf-a9cd-4853-b48c-e8fc123afc91", "room": null, "examId": "b295fa4f-f946-4c24-879a-51fc956bb1ad", "endTime": null, "examDate": "2026-09-29", "schoolId": "80665ddd-74c4-48f7-91d0-975366c42f9a", "createdAt": "2026-09-24T07:53:14.142Z", "startTime": null, "subjectId": "__HOLIDAY__", "updatedAt": "2026-09-24T07:53:14.142Z", "classSectionId": "b4ae94fe-847e-4cb3-8633-4bd8c85c1a74"}, {"id": "4a667a40-a89f-4123-8e5c-b10f1141c7df", "room": null, "examId": "b295fa4f-f946-4c24-879a-51fc956bb1ad", "endTime": null, "examDate": "2026-09-30", "schoolId": "80665ddd-74c4-48f7-91d0-975366c42f9a", "createdAt": "2026-09-24T07:53:14.142Z", "startTime": null, "subjectId": "__HOLIDAY__", "updatedAt": "2026-09-24T07:53:14.142Z", "classSectionId": "b4ae94fe-847e-4cb3-8633-4bd8c85c1a74"}, {"id": "6fdea964-4d7d-46fd-a522-65de3ba759f1", "room": null, "examId": "b295fa4f-f946-4c24-879a-51fc956bb1ad", "endTime": null, "examDate": "2026-09-25", "schoolId": "80665ddd-74c4-48f7-91d0-975366c42f9a", "createdAt": "2026-09-24T07:53:14.142Z", "startTime": null, "subjectId": "__HOLIDAY__", "updatedAt": "2026-09-24T07:53:14.142Z", "classSectionId": "85aae11f-5e0f-4b5f-9faf-b3b94392ae70"}, {"id": "a9d9db92-296a-43b9-a88a-8017669dbd6f", "room": null, "examId": "b295fa4f-f946-4c24-879a-51fc956bb1ad", "endTime": null, "examDate": "2026-09-26", "schoolId": "80665ddd-74c4-48f7-91d0-975366c42f9a", "createdAt": "2026-09-24T07:53:14.142Z", "startTime": null, "subjectId": "__HOLIDAY__", "updatedAt": "2026-09-24T07:53:14.142Z", "classSectionId": "85aae11f-5e0f-4b5f-9faf-b3b94392ae70"}, {"id": "06db2054-5319-421e-9f9a-1df5ab13d2e3", "room": null, "examId": "b295fa4f-f946-4c24-879a-51fc956bb1ad", "endTime": null, "examDate": "2026-09-27", "schoolId": "80665ddd-74c4-48f7-91d0-975366c42f9a", "createdAt": "2026-09-24T07:53:14.142Z", "startTime": null, "subjectId": "__HOLIDAY__", "updatedAt": "2026-09-24T07:53:14.142Z", "classSectionId": "85aae11f-5e0f-4b5f-9faf-b3b94392ae70"}, {"id": "934214ff-c98a-4344-9ca2-1df2a1aa0a1a", "room": null, "examId": "b295fa4f-f946-4c24-879a-51fc956bb1ad", "endTime": null, "examDate": "2026-09-28", "schoolId": "80665ddd-74c4-48f7-91d0-975366c42f9a", "createdAt": "2026-09-24T07:53:14.142Z", "startTime": null, "subjectId": "__HOLIDAY__", "updatedAt": "2026-09-24T07:53:14.142Z", "classSectionId": "85aae11f-5e0f-4b5f-9faf-b3b94392ae70"}, {"id": "5fa2fcc6-57bb-4388-b17b-940b6e27c71c", "room": null, "examId": "b295fa4f-f946-4c24-879a-51fc956bb1ad", "endTime": null, "examDate": "2026-09-29", "schoolId": "80665ddd-74c4-48f7-91d0-975366c42f9a", "createdAt": "2026-09-24T07:53:14.142Z", "startTime": null, "subjectId": "__HOLIDAY__", "updatedAt": "2026-09-24T07:53:14.142Z", "classSectionId": "85aae11f-5e0f-4b5f-9faf-b3b94392ae70"}, {"id": "c458c79b-993f-45ef-b52b-d46044f43067", "room": null, "examId": "b295fa4f-f946-4c24-879a-51fc956bb1ad", "endTime": null, "examDate": "2026-09-30", "schoolId": "80665ddd-74c4-48f7-91d0-975366c42f9a", "createdAt": "2026-09-24T07:53:14.142Z", "startTime": null, "subjectId": "120d39d2-6a47-4ea8-94f6-3d60c0483c30", "updatedAt": "2026-09-24T07:53:14.142Z", "classSectionId": "85aae11f-5e0f-4b5f-9faf-b3b94392ae70"}, {"id": "b92719e0-5704-4087-8660-46830ec808eb", "room": null, "examId": "b295fa4f-f946-4c24-879a-51fc956bb1ad", "endTime": null, "examDate": "2026-09-25", "schoolId": "80665ddd-74c4-48f7-91d0-975366c42f9a", "createdAt": "2026-09-24T07:53:14.142Z", "startTime": null, "subjectId": "120d39d2-6a47-4ea8-94f6-3d60c0483c30", "updatedAt": "2026-09-24T07:53:14.142Z", "classSectionId": "23a2108f-97e9-41d0-b37b-a068b4865da8"}, {"id": "1fe7ddee-9a10-43b2-bf42-0794a2b95122", "room": null, "examId": "b295fa4f-f946-4c24-879a-51fc956bb1ad", "endTime": null, "examDate": "2026-09-26", "schoolId": "80665ddd-74c4-48f7-91d0-975366c42f9a", "createdAt": "2026-09-24T07:53:14.142Z", "startTime": null, "subjectId": "__HOLIDAY__", "updatedAt": "2026-09-24T07:53:14.142Z", "classSectionId": "23a2108f-97e9-41d0-b37b-a068b4865da8"}, {"id": "6bbe12ce-8387-4090-9b88-dd5a4de2c955", "room": null, "examId": "b295fa4f-f946-4c24-879a-51fc956bb1ad", "endTime": null, "examDate": "2026-09-27", "schoolId": "80665ddd-74c4-48f7-91d0-975366c42f9a", "createdAt": "2026-09-24T07:53:14.142Z", "startTime": null, "subjectId": "__HOLIDAY__", "updatedAt": "2026-09-24T07:53:14.142Z", "classSectionId": "23a2108f-97e9-41d0-b37b-a068b4865da8"}, {"id": "14d71747-ad68-490b-8a6a-f82420e04299", "room": null, "examId": "b295fa4f-f946-4c24-879a-51fc956bb1ad", "endTime": null, "examDate": "2026-09-28", "schoolId": "80665ddd-74c4-48f7-91d0-975366c42f9a", "createdAt": "2026-09-24T07:53:14.142Z", "startTime": null, "subjectId": "__HOLIDAY__", "updatedAt": "2026-09-24T07:53:14.142Z", "classSectionId": "23a2108f-97e9-41d0-b37b-a068b4865da8"}, {"id": "853c6221-7b86-4ace-a13e-abbe408b576f", "room": null, "examId": "b295fa4f-f946-4c24-879a-51fc956bb1ad", "endTime": null, "examDate": "2026-09-29", "schoolId": "80665ddd-74c4-48f7-91d0-975366c42f9a", "createdAt": "2026-09-24T07:53:14.142Z", "startTime": null, "subjectId": "__HOLIDAY__", "updatedAt": "2026-09-24T07:53:14.142Z", "classSectionId": "23a2108f-97e9-41d0-b37b-a068b4865da8"}, {"id": "512a8824-5291-43f5-aa59-69a0b91cb8e1", "room": null, "examId": "b295fa4f-f946-4c24-879a-51fc956bb1ad", "endTime": null, "examDate": "2026-09-30", "schoolId": "80665ddd-74c4-48f7-91d0-975366c42f9a", "createdAt": "2026-09-24T07:53:14.142Z", "startTime": null, "subjectId": "__HOLIDAY__", "updatedAt": "2026-09-24T07:53:14.142Z", "classSectionId": "23a2108f-97e9-41d0-b37b-a068b4865da8"}, {"id": "0938c44f-f066-4e90-93b3-0a840fb11fb2", "room": null, "examId": "b295fa4f-f946-4c24-879a-51fc956bb1ad", "endTime": null, "examDate": "2026-09-25", "schoolId": "80665ddd-74c4-48f7-91d0-975366c42f9a", "createdAt": "2026-09-24T07:53:14.142Z", "startTime": null, "subjectId": "__HOLIDAY__", "updatedAt": "2026-09-24T07:53:14.142Z", "classSectionId": "71d3d8aa-737b-4745-9385-07a420bcdef6"}, {"id": "17a7504d-a5d5-4d33-9987-969347be273d", "room": null, "examId": "b295fa4f-f946-4c24-879a-51fc956bb1ad", "endTime": null, "examDate": "2026-09-26", "schoolId": "80665ddd-74c4-48f7-91d0-975366c42f9a", "createdAt": "2026-09-24T07:53:14.142Z", "startTime": null, "subjectId": "120d39d2-6a47-4ea8-94f6-3d60c0483c30", "updatedAt": "2026-09-24T07:53:14.142Z", "classSectionId": "71d3d8aa-737b-4745-9385-07a420bcdef6"}, {"id": "991cc816-f2b1-4d4a-bf17-cc32c59b13bb", "room": null, "examId": "b295fa4f-f946-4c24-879a-51fc956bb1ad", "endTime": null, "examDate": "2026-09-27", "schoolId": "80665ddd-74c4-48f7-91d0-975366c42f9a", "createdAt": "2026-09-24T07:53:14.142Z", "startTime": null, "subjectId": "__HOLIDAY__", "updatedAt": "2026-09-24T07:53:14.142Z", "classSectionId": "71d3d8aa-737b-4745-9385-07a420bcdef6"}, {"id": "da9b1a79-86ce-4149-a65d-9bc341218abc", "room": null, "examId": "b295fa4f-f946-4c24-879a-51fc956bb1ad", "endTime": null, "examDate": "2026-09-28", "schoolId": "80665ddd-74c4-48f7-91d0-975366c42f9a", "createdAt": "2026-09-24T07:53:14.142Z", "startTime": null, "subjectId": "__HOLIDAY__", "updatedAt": "2026-09-24T07:53:14.142Z", "classSectionId": "71d3d8aa-737b-4745-9385-07a420bcdef6"}, {"id": "48c0b965-ac4f-4d19-b6d9-74c5217acd0c", "room": null, "examId": "b295fa4f-f946-4c24-879a-51fc956bb1ad", "endTime": null, "examDate": "2026-09-29", "schoolId": "80665ddd-74c4-48f7-91d0-975366c42f9a", "createdAt": "2026-09-24T07:53:14.142Z", "startTime": null, "subjectId": "__HOLIDAY__", "updatedAt": "2026-09-24T07:53:14.142Z", "classSectionId": "71d3d8aa-737b-4745-9385-07a420bcdef6"}, {"id": "2722ea74-e216-4e53-a98c-8936516765da", "room": null, "examId": "b295fa4f-f946-4c24-879a-51fc956bb1ad", "endTime": null, "examDate": "2026-09-30", "schoolId": "80665ddd-74c4-48f7-91d0-975366c42f9a", "createdAt": "2026-09-24T07:53:14.142Z", "startTime": null, "subjectId": "__HOLIDAY__", "updatedAt": "2026-09-24T07:53:14.142Z", "classSectionId": "71d3d8aa-737b-4745-9385-07a420bcdef6"}], "startDate": "2026-09-25T00:00:00.000Z", "description": null, "academicYear": "2083-2084", "classSectionIds": ["b4ae94fe-847e-4cb3-8633-4bd8c85c1a74", "85aae11f-5e0f-4b5f-9faf-b3b94392ae70", "23a2108f-97e9-41d0-b37b-a068b4865da8", "71d3d8aa-737b-4745-9385-07a420bcdef6"], "allowEditsAfterFinalize": true}	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-24 07:53:14.441	80665ddd-74c4-48f7-91d0-975366c42f9a
\.


--
-- Data for Name: ExpenseEntry; Type: TABLE DATA; Schema: public; Owner: sikshyastra
--

COPY public."ExpenseEntry" (id, "schoolId", "entryNumber", "vendorId", "entryDate", "isVatBill", "vatRate", "subTotal", "vatAmount", "totalAmount", "paymentMode", "cashOrBankAccountId", "payableAccountId", "vatAccountId", memo, reference, "journalEntryId", "createdById", "createdAt", "updatedAt", "attachmentName", "attachmentSize", "attachmentType", "attachmentUrl") FROM stdin;
\.


--
-- Data for Name: ExpenseEntryLine; Type: TABLE DATA; Schema: public; Owner: sikshyastra
--

COPY public."ExpenseEntryLine" (id, "schoolId", "expenseEntryId", "accountId", description, amount) FROM stdin;
\.


--
-- Data for Name: GuardianProfile; Type: TABLE DATA; Schema: public; Owner: sikshyastra
--

COPY public."GuardianProfile" (id, "linkedUserId", "fullName", phone, email, occupation, address, "isActive", notes, "createdAt", "updatedAt", "schoolId") FROM stdin;
\.


--
-- Data for Name: Homework; Type: TABLE DATA; Schema: public; Owner: sikshyastra
--

COPY public."Homework" (id, "teacherId", "classId", "classLabel", "sectionId", "sectionLabel", "subjectId", title, description, "assignedDate", "dueDate", attachments, "createdAt", "updatedAt", "schoolId") FROM stdin;
\.


--
-- Data for Name: InventoryBatch; Type: TABLE DATA; Schema: public; Owner: sikshyastra
--

COPY public."InventoryBatch" (id, "schoolId", "itemId", "batchNumber", "vendorId", "quantityReceived", "quantityRemaining", "unitCost", "expiryDate", "receivedDate", "createdAt") FROM stdin;
852f88a0-a53b-43cd-8445-3284051f6f35	80665ddd-74c4-48f7-91d0-975366c42f9a	e00b319c-3fa7-4eab-905a-9abf026fb1b7	\N	04a3ccd9-5a45-4f1d-acc5-a9cac6c3837b	3	3	2000	\N	2026-09-24 00:00:00	2026-09-24 07:57:21.663
\.


--
-- Data for Name: InventoryItem; Type: TABLE DATA; Schema: public; Owner: sikshyastra
--

COPY public."InventoryItem" (id, code, name, "nameNp", description, "unitOfMeasure", "stockAccountId", "cogsAccountId", "salesAccountId", "quantityOnHand", "averageCost", "reorderLevel", "isActive", "createdAt", "updatedAt", "schoolId") FROM stdin;
e00b319c-3fa7-4eab-905a-9abf026fb1b7	chair	cjair	\N	\N	number	119ec3ec-ab83-46cc-84bc-d241ca1dbc9f	ed779ce3-0b6b-4a40-bca1-d7f008bd49c5	56114f56-4975-46ad-a747-7b233ec96436	3	2000	\N	t	2026-09-24 07:57:05.909	2026-09-24 07:57:21.688	80665ddd-74c4-48f7-91d0-975366c42f9a
\.


--
-- Data for Name: InventoryMovement; Type: TABLE DATA; Schema: public; Owner: sikshyastra
--

COPY public."InventoryMovement" (id, "itemId", type, quantity, "unitCost", "totalValue", "journalEntryId", date, memo, reference, "createdById", "createdAt", "schoolId", "batchId") FROM stdin;
a892c8ef-14f5-4275-918d-4a2caaa248f2	e00b319c-3fa7-4eab-905a-9abf026fb1b7	RECEIPT	3	2000	6000	dfea36be-0e06-41a5-9667-7ba2323e6adb	2026-09-24 00:00:00	Purchase bill 12 — cjair	12	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-24 07:57:21.673	80665ddd-74c4-48f7-91d0-975366c42f9a	852f88a0-a53b-43cd-8445-3284051f6f35
\.


--
-- Data for Name: JournalEntry; Type: TABLE DATA; Schema: public; Owner: sikshyastra
--

COPY public."JournalEntry" (id, "voucherNumber", "voucherType", date, memo, narration, reference, "sourceType", "sourceId", "isPosted", "isReversed", "reversedById", "createdById", "createdAt", "updatedAt", "schoolId") FROM stdin;
e01265a4-b9ba-4430-a02e-c0b75fd910a9	RV-2083-0001	RV	2026-09-20 01:26:31.023	Fee collection payment — Soni Begam	Payment received on ADM-2026-00090 via cash	ADM-2026-00090	collection	55aa27d1-483f-4244-8bad-fd9f9851fc37	t	f	\N	a35843bf-877b-4bde-a902-69e1b7cba9df	2026-09-20 01:26:31.046	2026-09-20 01:26:31.046	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
dfea36be-0e06-41a5-9667-7ba2323e6adb	PUV-2083-0001	PUV	2026-09-24 00:00:00	Purchase bill 12 from sacer	\N	\N	purchase_bill	\N	t	f	\N	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-24 07:57:21.651	2026-09-24 07:57:21.651	80665ddd-74c4-48f7-91d0-975366c42f9a
8c157270-72cf-4d20-94bd-1d2ce6abca3e	RV-2083-0001	RV	2026-09-24 08:05:42.211	Fee collection payment — AMISHA MAINALI	Payment received on ADM-2026-00001 via cash	ADM-2026-00001	collection	2603446b-5e32-4907-9bd7-e9d10f20dca6	t	f	\N	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-24 08:05:42.23	2026-09-24 08:05:42.23	80665ddd-74c4-48f7-91d0-975366c42f9a
\.


--
-- Data for Name: JournalLine; Type: TABLE DATA; Schema: public; Owner: sikshyastra
--

COPY public."JournalLine" (id, "journalEntryId", "accountId", debit, credit, description, "costCenter", "partyId", "partyLabel", "partyType", "schoolId") FROM stdin;
c5f7b478-d53e-4ba5-95e5-b6baca79b8a7	e01265a4-b9ba-4430-a02e-c0b75fd910a9	e23cc49e-6c4d-47a9-898e-7cb2469ec7d1	100	0	Payment received — ADM-2026-00090	\N	\N	\N	\N	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
1f7a0c88-8dff-450e-8ce8-a155dd7209bd	e01265a4-b9ba-4430-a02e-c0b75fd910a9	d29dc5e9-48e8-412a-9586-f696c509d30c	0	100	Payment against ADM-2026-00090	\N	ddfa5534-2267-49f3-aaca-ae79112966cb	Soni Begam	STUDENT	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
b1df1009-54be-4f23-a3bf-a416dca07a2d	dfea36be-0e06-41a5-9667-7ba2323e6adb	119ec3ec-ab83-46cc-84bc-d241ca1dbc9f	6000	0	cjair × 3 @ 2000	\N	\N	\N	\N	80665ddd-74c4-48f7-91d0-975366c42f9a
758b92c0-5c4f-4bd3-a569-b65dc7e54066	dfea36be-0e06-41a5-9667-7ba2323e6adb	eb6c0394-e15f-4667-8db3-0afef4b263c0	0	6000	\N	\N	04a3ccd9-5a45-4f1d-acc5-a9cac6c3837b	sacer	VENDOR	80665ddd-74c4-48f7-91d0-975366c42f9a
380c5bd8-a76f-4ef7-b6ab-f07e4ec202a7	8c157270-72cf-4d20-94bd-1d2ce6abca3e	4b7bb0c1-0652-4f30-8975-2c4af0ec0a4e	200	0	Payment received — ADM-2026-00001	\N	\N	\N	\N	80665ddd-74c4-48f7-91d0-975366c42f9a
2dcc175a-e06a-4336-94af-2d65b69fddc5	8c157270-72cf-4d20-94bd-1d2ce6abca3e	bc1cea49-0e3d-44e5-8db5-2289ca217dac	0	200	Payment against ADM-2026-00001	\N	d0601112-feb7-4219-b67f-2e42aa90437b	AMISHA MAINALI	STUDENT	80665ddd-74c4-48f7-91d0-975366c42f9a
\.


--
-- Data for Name: LibraryBook; Type: TABLE DATA; Schema: public; Owner: sikshyastra
--

COPY public."LibraryBook" (id, title, author, isbn, "categoryId", description, publisher, "publishedYear", "totalPages", language, "coverImage", "totalCopies", "availableCopies", "createdAt", "updatedAt", "schoolId") FROM stdin;
8400479c-7ce4-4580-9b55-5780bee04e7c	the horizon	newsun	1222	5ad8b802-88ff-4260-be27-bcb3f13caf39	aaaaaaaaas	\N	1990	100	English	\N	5	5	2026-09-24 08:02:27.004	2026-09-24 08:02:27.004	80665ddd-74c4-48f7-91d0-975366c42f9a
\.


--
-- Data for Name: LibraryBookCopy; Type: TABLE DATA; Schema: public; Owner: sikshyastra
--

COPY public."LibraryBookCopy" (id, "bookId", barcode, status, condition, location, "shelfLocation", notes, "addedAt", "createdAt", "updatedAt", "schoolId") FROM stdin;
c717f6b2-5600-4f4c-94f3-03415004017c	8400479c-7ce4-4580-9b55-5780bee04e7c	LIB-2026-001	available	good	Main Library	\N	\N	2026-09-24 08:02:26.997	2026-09-24 08:02:27.004	2026-09-24 08:02:27.004	80665ddd-74c4-48f7-91d0-975366c42f9a
218f83e9-7382-4003-82d4-e37882e7fea5	8400479c-7ce4-4580-9b55-5780bee04e7c	LIB-2026-002	available	good	Main Library	\N	\N	2026-09-24 08:02:26.997	2026-09-24 08:02:27.004	2026-09-24 08:02:27.004	80665ddd-74c4-48f7-91d0-975366c42f9a
0c500012-11c0-46ab-a3c0-129035b459c5	8400479c-7ce4-4580-9b55-5780bee04e7c	LIB-2026-003	available	good	Main Library	\N	\N	2026-09-24 08:02:26.997	2026-09-24 08:02:27.004	2026-09-24 08:02:27.004	80665ddd-74c4-48f7-91d0-975366c42f9a
a7d3bc3f-4cff-4507-9e1b-92b6f1e9ad4d	8400479c-7ce4-4580-9b55-5780bee04e7c	LIB-2026-004	available	good	Main Library	\N	\N	2026-09-24 08:02:26.997	2026-09-24 08:02:27.004	2026-09-24 08:02:27.004	80665ddd-74c4-48f7-91d0-975366c42f9a
5a2cb3cc-7afd-48f5-a923-af18133d04f7	8400479c-7ce4-4580-9b55-5780bee04e7c	LIB-2026-005	available	good	Main Library	\N	\N	2026-09-24 08:02:26.997	2026-09-24 08:02:27.004	2026-09-24 08:02:27.004	80665ddd-74c4-48f7-91d0-975366c42f9a
\.


--
-- Data for Name: LibraryCategory; Type: TABLE DATA; Schema: public; Owner: sikshyastra
--

COPY public."LibraryCategory" (id, name, slug, description, "isActive", "createdAt", "updatedAt", "schoolId") FROM stdin;
5ad8b802-88ff-4260-be27-bcb3f13caf39	health	health	\N	t	2026-09-24 08:01:46.655	2026-09-24 08:01:46.655	80665ddd-74c4-48f7-91d0-975366c42f9a
\.


--
-- Data for Name: LibrarySettings; Type: TABLE DATA; Schema: public; Owner: sikshyastra
--

COPY public."LibrarySettings" (id, library, borrowing, fines, notifications, system, "createdAt", "updatedAt", "schoolId") FROM stdin;
19a8f114-1d7b-44c0-b1c3-a8eec24f704a	{"code": "LIB001", "name": "School Library", "email": "library@school.edu.np", "phone": "+977-1-1234567", "address": "School Address", "website": "https://school.edu.np"}	{"maxBooksPerUser": 5, "maxRenewalTimes": 2, "defaultLoanPeriodDays": 14, "reservationExpiryDays": 3}	{"enableFines": true, "maxFineAmount": 1000, "finePerDayRate": 10, "gracePeriodDays": 0}	{"dueDateReminderDays": 2, "enableSMSNotifications": false, "enableEmailNotifications": true, "overdueReminderIntervalDays": 3}	{"autoCalculateFines": true, "defaultBookLocation": "Main Library", "defaultBookCondition": "good", "enableBarcodePrinting": true}	2026-09-08 11:56:40.478	2026-09-08 11:56:40.478	80665ddd-74c4-48f7-91d0-975366c42f9a
3cc36c13-e9f5-4bb4-9056-db8afd1f0787	{"code": "LIB001", "name": "School Library", "email": "library@school.edu.np", "phone": "+977-1-1234567", "address": "School Address", "website": "https://school.edu.np"}	{"maxBooksPerUser": 5, "maxRenewalTimes": 2, "defaultLoanPeriodDays": 14, "reservationExpiryDays": 3}	{"enableFines": true, "maxFineAmount": 1000, "finePerDayRate": 10, "gracePeriodDays": 0}	{"dueDateReminderDays": 2, "enableSMSNotifications": false, "enableEmailNotifications": true, "overdueReminderIntervalDays": 3}	{"autoCalculateFines": true, "defaultBookLocation": "Main Library", "defaultBookCondition": "good", "enableBarcodePrinting": true}	2026-09-14 11:06:40.144	2026-09-14 11:06:40.144	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
\.


--
-- Data for Name: LibraryTransaction; Type: TABLE DATA; Schema: public; Owner: sikshyastra
--

COPY public."LibraryTransaction" (id, "userId", "bookId", "copyBarcode", "issuedBy", "receivedBy", "issueDate", "dueDate", "returnDate", status, "fineAmount", "isFinePaid", "finePaidDate", remarks, "issuerNotes", "returnNotes", "createdAt", "updatedAt", "schoolId") FROM stdin;
\.


--
-- Data for Name: Logbook; Type: TABLE DATA; Schema: public; Owner: sikshyastra
--

COPY public."Logbook" (id, "teacherId", "scheduleId", "classId", "sectionId", "subjectId", "sessionDate", "startTime", "endTime", duration, unit, "unitLabel", topic, "topicLabel", methodology, "methodologyOther", media, "mediaOther", description, "studentsPresent", "studentsAbsent", "roomNumber", status, "isLateEntry", "submittedAt", attachments, "homeworkAssigned", remarks, "createdAt", "updatedAt", "schoolId") FROM stdin;
\.


--
-- Data for Name: MonthlyBillingRun; Type: TABLE DATA; Schema: public; Owner: sikshyastra
--

COPY public."MonthlyBillingRun" (id, "admissionId", "studentUserId", "billingMonth", status, amount, "journalEntryId", "errorMessage", "runAt", "createdBy", "createdAt", "updatedAt", "schoolId") FROM stdin;
\.


--
-- Data for Name: Notice; Type: TABLE DATA; Schema: public; Owner: sikshyastra
--

COPY public."Notice" (id, title, content, type, priority, "targetAudience", attachments, links, "createdBy", "expiresAt", "isPinned", "isActive", "createdAt", "updatedAt", "schoolId") FROM stdin;
f3373830-c086-4fce-8c35-f97df2a6473f	प्रथम त्रैमासिक आन्तरिक परीक्षा २०८३ सम्बन्धमा l	प्रिय विद्यार्थीहरू, अध्ययनरत प्रथम वर्षका विद्यार्थीहरूको प्रथम त्रैमासिक आन्तरिक परीक्षा यही २०८३ साल असोज १९ गतेदेखि सञ्चालन हुन गइरहेको हुँदा सोही बमोजिम आफ्नो अध्ययनलाई व्यवस्थित गर्दै मेहनत, लगनशीलता र अनुशासनका साथ परीक्षाको तयारी गर्न हार्दिक अनुरोध छ । ( एकेडेमी प्रशासन)	announcement	high	{all}	[]	[]	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-10-05 00:00:00	t	t	2026-09-20 02:56:34.458	2026-09-20 02:58:55.651	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
596c4d4f-92af-48a6-80fd-04c729d29bbf	hgfds	abc ajdjdjdjd djdjjjdd djdjdjdjdjjjjjjjjjjjj djjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjj djjjjjjjjjjjjjjjjjjjjjjjjj djjjjjjjjj	announcement	high	{all}	[{"url": "https://res.cloudinary.com/dpltooxh5/image/upload/v1789970712/i8tk3imjhqulv0dlgeeq.jpg", "name": "WhatsApp Image 2025-05-06 at 7.53.22 PM.jpeg", "size": 186660, "fileType": "image"}]	[]	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-10-21 00:00:00	t	t	2026-09-21 06:05:33.724	2026-09-21 06:05:33.724	80665ddd-74c4-48f7-91d0-975366c42f9a
fa066019-c379-4125-a6f7-f59c5080165d	प्रयोगात्मक परीक्षा स्थगित भएको सम्बन्धमा	सामान्य चिकित्सा दोश्रो वर्षको अन्तिम प्रयोगात्मक परीक्षा अर्को सूचना जारी नभए सम्मलाई स्थगित भएको जानकारी गराउदछौ l मौसम अनुकुल भए लगतै संचालन हुने हुदा आवश्यक तयारी सम्पन्न गर्नुहुन अनुरोध छ l नयाँ परीक्षा तालिका चाडै प्रकाशन हुनेछ l	announcement	high	{all}	[]	[]	96c36493-8e0d-4fff-b11a-6a8c2f63266e	2026-10-27 00:00:00	t	t	2026-09-24 10:40:03.947	2026-09-24 10:41:39.988	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
91b042c6-97e7-4284-b40c-26b25422ba0f	2nd Year Final Practical Examination Notice	Dear Students,\n\nThis is to inform all the concerned 2nd Year students that the Final Practical Examination is expected to be conducted by CTEVT as soon as possible.\n\nTherefore, all students are advised to start preparing for the examination seriously and regularly. The detailed examination schedule, routine, and other necessary information will be communicated as soon as it is officially published by CTEVT.\n\nAll the best for your examination preparation!	announcement	critical	{all}	[]	[]	96c36493-8e0d-4fff-b11a-6a8c2f63266e	2026-09-24 00:00:00	t	t	2026-09-21 05:49:33.916	2026-09-21 06:46:33.222	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
8c8f7c36-4d48-4536-9268-6d83da1cbfa8	बिदा सम्बन्धि सूचना !!	प्रतिकुल मौसमका कारण भोलि मिति २०८३/०६/०९ गते शिक्षालय बिदा रहने व्यहोरा सम्बन्धित सरोकारवालाहरुलाई जानकारी गराईन्छ । \nसुरक्षित रहन तथा घरमै बसी अध्ययनलाई निरन्तरता दिन समेत अनुरोध गरिन्छ l	holiday	critical	{all}	[]	[]	96c36493-8e0d-4fff-b11a-6a8c2f63266e	2026-10-27 00:00:00	t	t	2026-09-24 09:59:47.115	2026-09-24 09:59:47.115	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
c696066c-74df-4ad4-aa08-c5592ae5a212	First Terminal Exam Routine 2083	\N	event	high	{all}	[{"url": "https://res.cloudinary.com/dpltooxh5/image/upload/v1790475068/hdoekjvrflmvcodynyjf.jpg", "name": "IMG_20260927_075303.jpg", "size": 2886257, "fileType": "image"}]	[]	96c36493-8e0d-4fff-b11a-6a8c2f63266e	\N	t	t	2026-09-27 02:12:13.192	2026-09-27 02:12:13.192	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
\.


--
-- Data for Name: PasswordResetToken; Type: TABLE DATA; Schema: public; Owner: sikshyastra
--

COPY public."PasswordResetToken" (id, "schoolId", "userId", "tokenHash", "expiresAt", "usedAt", "createdAt") FROM stdin;
\.


--
-- Data for Name: PayrollPeriod; Type: TABLE DATA; Schema: public; Owner: sikshyastra
--

COPY public."PayrollPeriod" (id, "schoolId", "userId", "bsYear", "bsMonth", "grossSalary", tds, "employeePf", "employeeSsf", "employerPf", "employerSsf", "netPay", "accruedAt", "journalEntryId", "createdById", "createdAt") FROM stdin;
\.


--
-- Data for Name: PlatformAdmin; Type: TABLE DATA; Schema: public; Owner: sikshyastra
--

COPY public."PlatformAdmin" (id, email, "passwordHash", fullname, "isActive", "createdAt", "updatedAt") FROM stdin;
9130b051-2efb-4ceb-8adc-fa0994f13b2c	dev.nxhettry@gmail.com	$2b$10$Mm2Fe4xhqq7tI6fWVZp6EOlzOmAc5IvxJu9Te9StCIsKpiz9dH9F2	kreemp	t	2026-09-08 11:24:28.846	2026-09-08 11:24:28.846
\.


--
-- Data for Name: PromotionBatch; Type: TABLE DATA; Schema: public; Owner: sikshyastra
--

COPY public."PromotionBatch" (id, "sourceClassId", "sourceSectionId", "targetClassId", "targetSectionId", "targetBatchId", "academicYear", "isGraduation", "studentCount", succeeded, failed, skipped, "rollNumberStrategy", reason, payload, results, "runAt", "createdBy", "createdAt", "schoolId") FROM stdin;
\.


--
-- Data for Name: PurchaseBill; Type: TABLE DATA; Schema: public; Owner: sikshyastra
--

COPY public."PurchaseBill" (id, "schoolId", "billNumber", "vendorId", "billDate", "isVatBill", "vatRate", "subTotal", "vatAmount", "totalAmount", "paymentMode", "cashOrBankAccountId", "payableAccountId", "vatAccountId", memo, reference, "journalEntryId", "createdById", "createdAt", "updatedAt", "attachmentName", "attachmentSize", "attachmentType", "attachmentUrl") FROM stdin;
edb9f94c-b70a-4cde-b0da-6654f88e36f3	80665ddd-74c4-48f7-91d0-975366c42f9a	12	04a3ccd9-5a45-4f1d-acc5-a9cac6c3837b	2026-09-24 00:00:00	f	13	6000	0	6000	CREDIT	\N	eb6c0394-e15f-4667-8db3-0afef4b263c0	\N	\N	\N	dfea36be-0e06-41a5-9667-7ba2323e6adb	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-24 07:57:21.696	2026-09-24 07:57:21.696	\N	\N	\N	\N
\.


--
-- Data for Name: PurchaseBillLine; Type: TABLE DATA; Schema: public; Owner: sikshyastra
--

COPY public."PurchaseBillLine" (id, "schoolId", "purchaseBillId", "lineType", "itemId", "accountId", description, quantity, "unitCost", amount, "batchNumber", "expiryDate", "movementId") FROM stdin;
a724036e-61c2-4987-81c0-6c31038e4219	80665ddd-74c4-48f7-91d0-975366c42f9a	edb9f94c-b70a-4cde-b0da-6654f88e36f3	INVENTORY	e00b319c-3fa7-4eab-905a-9abf026fb1b7	\N	\N	3	2000	6000	\N	\N	a892c8ef-14f5-4275-918d-4a2caaa248f2
\.


--
-- Data for Name: RolePermission; Type: TABLE DATA; Schema: public; Owner: sikshyastra
--

COPY public."RolePermission" (id, role, permissions, "appAccess", "updatedBy", "createdAt", "updatedAt", "schoolId") FROM stdin;
1ceec8c2-1c02-46aa-b39e-e6a0bdece290	coordinator	{dashboard:view,attendance:view_all,attendance:manage,syllabus:view,course_completion:manage,schedule:manage,students:view_basic,homework:manage,classes:manage,subjects:manage,syllabi:manage,results:manage,notices:view,notices:manage,public:view,library:view,library:books:manage,library:transactions:manage,library:settings:manage,results:review,results:publish,exams:view,exams:manage,schedule:view}	{web,mobile}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-16 07:34:56.22	2026-09-16 07:34:56.22	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
\.


--
-- Data for Name: Schedule; Type: TABLE DATA; Schema: public; Owner: sikshyastra
--

COPY public."Schedule" (id, "teacherId", "academicYear", semester, "weeklySchedule", "assignedBy", "effectiveFrom", "effectiveUntil", "isActive", notes, "totalHoursPerWeek", "createdAt", "updatedAt", "schoolId") FROM stdin;
e615e87d-0fa5-45dd-88b1-5f2ba5286816	ea12e5b0-a8e8-4788-af39-d76443cd1493	2083-2084	spring	[{"day": "monday", "periods": [], "isActive": true}, {"day": "tuesday", "periods": [], "isActive": true}, {"day": "wednesday", "periods": [], "isActive": true}, {"day": "thursday", "periods": [], "isActive": true}, {"day": "friday", "periods": [], "isActive": true}, {"day": "saturday", "periods": [], "isActive": true}, {"day": "sunday", "periods": [], "isActive": true}]	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-18 00:00:00	2026-10-16 00:00:00	t	\N	0	2026-09-18 01:29:47.755	2026-09-18 01:35:09.404	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
\.


--
-- Data for Name: ScholarshipScheme; Type: TABLE DATA; Schema: public; Owner: sikshyastra
--

COPY public."ScholarshipScheme" (id, name, description, "discountType", "discountValue", "targetHeads", "isActive", "createdBy", "updatedBy", "createdAt", "updatedAt", "schoolId") FROM stdin;
\.


--
-- Data for Name: School; Type: TABLE DATA; Schema: public; Owner: sikshyastra
--

COPY public."School" (id, slug, "schoolName", address, phone, email, pan, "registrationNo", "logoUrl", "receiptPrefix", "receiptFooter", "gradingScale", "isActive", "updatedBy", "createdAt", "updatedAt", "attendanceDeviceSecretHash", "attendanceDeviceSecretSetAt", city, country, currency, "dateFormat", "establishedYear", language, motto, "secondaryPhone", "shortName", state, "supportEmail", timezone, website, "zipCode", "isPanNumberSetup", "isRegistrationSetup", "isSchoolNameSetup") FROM stdin;
80665ddd-74c4-48f7-91d0-975366c42f9a	kree	Kree Sikshya							RCT	Thank you for your payment.	\N	t	\N	2026-09-08 11:56:40.034	2026-09-15 02:16:12.246	\N	\N	\N	Nepal	NPR	YYYY-MM-DD	\N	en	\N	\N	\N	\N	\N	Asia/Kathmandu	\N	\N	f	f	f
82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	mechi-technical	Jaya Shree Muktinath Mechi Technical Training Academy Pvt. Ltd.		023530344	jsmmtta@gmail.com	304592575	39463/2062/2063		RCT	Thank you for your payment.	\N	t	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-14 11:06:39.498	2026-09-15 02:38:16.824	\N	\N	Birtamode	Nepal	NPR	YYYY-MM-DD	2052	en	Be a leading institution for technically competent and social responsible Human Resources in Nepal.	\N	MTTA	Koshi	\N	Asia/Kathmandu	\N	52400	t	t	t
\.


--
-- Data for Name: SchoolFeature; Type: TABLE DATA; Schema: public; Owner: sikshyastra
--

COPY public."SchoolFeature" (id, "schoolId", "featureKey", enabled, "updatedBy", "createdAt", "updatedAt") FROM stdin;
6e8a2915-4c07-471e-8cb3-b82bf0f18575	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	dashboard	t	\N	2026-09-14 11:06:40.181	2026-09-14 11:06:40.181
7ef16072-ae78-4106-a4f2-b4cd5008bf91	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	mis	t	\N	2026-09-14 11:06:40.186	2026-09-14 11:06:40.186
a0b3a156-3956-4805-a59d-402dd6412edc	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	staff_management	t	\N	2026-09-14 11:06:40.193	2026-09-14 11:06:40.193
bd783b9e-78c6-4110-a03c-d28d1b1fa096	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	staff_departments	t	\N	2026-09-14 11:06:40.197	2026-09-14 11:06:40.197
a7559537-afdb-4d05-91d7-3b66479a9ee7	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	staff_duty_schedule	t	\N	2026-09-14 11:06:40.198	2026-09-14 11:06:40.198
6f6ea478-fa9f-4a69-9f3e-8f6fec124e0a	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	staff_attendance	t	\N	2026-09-14 11:06:40.2	2026-09-14 11:06:40.2
aa4bd4ab-7934-4e55-b793-3bb22ca3a6b5	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	staff_logbook_admin	t	\N	2026-09-14 11:06:40.201	2026-09-14 11:06:40.201
217ddfea-2560-42ed-bf71-043094bbfea9	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	staff_homework_admin	t	\N	2026-09-14 11:06:40.203	2026-09-14 11:06:40.203
c628f59f-efe9-4d70-906d-7359a87dad26	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	class_section_subject_management	t	\N	2026-09-14 11:06:40.204	2026-09-14 11:06:40.204
e193516f-8652-4959-a9e9-70150cec62ab	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	syllabus_management	t	\N	2026-09-14 11:06:40.205	2026-09-14 11:06:40.205
a6e75e28-8844-4a49-b914-f2975a6dc0a1	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	attendance_management	t	\N	2026-09-14 11:06:40.206	2026-09-14 11:06:40.206
a225e56f-3ea6-4103-9086-b5dc51d59372	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	fee_billing_management	t	\N	2026-09-14 11:06:40.207	2026-09-14 11:06:40.207
e2b3ec29-854a-4675-a44d-59f6619ec0de	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	exam_result_management	t	\N	2026-09-14 11:06:40.208	2026-09-14 11:06:40.208
07dd01c4-a572-4f9b-abdb-44f54dff88e0	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	school_accounting	t	\N	2026-09-14 11:06:40.209	2026-09-14 11:06:40.209
73f2a36b-77d0-4e5d-8be0-7aec019f11f4	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	library_management	f	\N	2026-09-14 11:06:40.21	2026-09-14 11:06:40.21
ec13c38a-d2bd-4c41-9cd7-c54bccbe7062	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	transportation	f	\N	2026-09-14 11:06:40.211	2026-09-14 11:06:40.211
03c0e2a6-3bee-429c-a1a5-10c7fab85bc5	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	notice_announcement	t	\N	2026-09-14 11:06:40.213	2026-09-14 11:06:40.213
716c4ba6-1d8c-4899-ad04-a7cd9abbb196	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	id_card_management	t	\N	2026-09-14 11:06:40.214	2026-09-14 11:06:40.214
7337e536-1831-4c98-895d-d458dae23553	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	reports	t	\N	2026-09-14 11:06:40.215	2026-09-14 11:06:40.215
b5230b49-a55e-471b-8057-70090b9d3d71	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	user_role_permission	t	\N	2026-09-14 11:06:40.216	2026-09-14 11:06:40.216
612a5f5c-7cec-4756-9861-3bc608b7fc64	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	school_settings	t	\N	2026-09-14 11:06:40.218	2026-09-14 11:06:40.218
25c50ecc-d6c1-42e1-8c8f-8a3b091635f8	80665ddd-74c4-48f7-91d0-975366c42f9a	mis	t	9130b051-2efb-4ceb-8adc-fa0994f13b2c	2026-09-14 10:46:46.419	2026-09-15 16:46:06.194
a3ba55c6-036d-47e0-8e97-8608c39116ff	80665ddd-74c4-48f7-91d0-975366c42f9a	staff_management	t	9130b051-2efb-4ceb-8adc-fa0994f13b2c	2026-09-14 10:46:46.424	2026-09-15 16:46:06.202
fabbfe00-8dc3-4d64-a7c8-5a5593fa9a31	80665ddd-74c4-48f7-91d0-975366c42f9a	staff_departments	t	9130b051-2efb-4ceb-8adc-fa0994f13b2c	2026-09-14 10:46:46.426	2026-09-15 16:46:06.208
7949a754-5b5d-4849-adfe-b6e0ec96bc8b	80665ddd-74c4-48f7-91d0-975366c42f9a	staff_duty_schedule	t	9130b051-2efb-4ceb-8adc-fa0994f13b2c	2026-09-14 10:46:46.428	2026-09-15 16:46:06.214
03f1d38b-0dbc-4b0c-875c-c3275756b10f	80665ddd-74c4-48f7-91d0-975366c42f9a	staff_attendance	t	9130b051-2efb-4ceb-8adc-fa0994f13b2c	2026-09-14 10:46:46.43	2026-09-15 16:46:06.225
2e9822ca-255b-45a9-8e87-89f61a75bf20	80665ddd-74c4-48f7-91d0-975366c42f9a	staff_logbook_admin	t	9130b051-2efb-4ceb-8adc-fa0994f13b2c	2026-09-14 10:46:46.431	2026-09-15 16:46:06.231
79b38197-c293-46c0-8626-a09645d89564	80665ddd-74c4-48f7-91d0-975366c42f9a	staff_homework_admin	t	9130b051-2efb-4ceb-8adc-fa0994f13b2c	2026-09-14 10:46:46.433	2026-09-15 16:46:06.237
1d6f7b6a-b692-4543-bd52-ee12daec2ac2	80665ddd-74c4-48f7-91d0-975366c42f9a	class_section_subject_management	t	9130b051-2efb-4ceb-8adc-fa0994f13b2c	2026-09-14 10:46:46.434	2026-09-15 16:46:06.243
0727d78f-6731-4421-8088-9319eab4e628	80665ddd-74c4-48f7-91d0-975366c42f9a	syllabus_management	t	9130b051-2efb-4ceb-8adc-fa0994f13b2c	2026-09-14 10:46:46.436	2026-09-15 16:46:06.249
6cfe4814-6ef5-4c59-bafa-a201bb698e14	80665ddd-74c4-48f7-91d0-975366c42f9a	attendance_management	t	9130b051-2efb-4ceb-8adc-fa0994f13b2c	2026-09-14 10:46:46.437	2026-09-15 16:46:06.253
5b1e411e-067f-41a3-a5bf-e89c11dd4c78	80665ddd-74c4-48f7-91d0-975366c42f9a	fee_billing_management	t	9130b051-2efb-4ceb-8adc-fa0994f13b2c	2026-09-14 10:46:46.441	2026-09-15 16:46:06.262
04b58d9b-85c9-4850-8798-dea56d64df92	80665ddd-74c4-48f7-91d0-975366c42f9a	exam_result_management	t	9130b051-2efb-4ceb-8adc-fa0994f13b2c	2026-09-14 10:46:46.443	2026-09-15 16:46:06.266
26bfadb6-d37c-4341-8022-fb014dfb1da4	80665ddd-74c4-48f7-91d0-975366c42f9a	school_accounting	t	9130b051-2efb-4ceb-8adc-fa0994f13b2c	2026-09-14 10:46:46.444	2026-09-15 16:46:06.275
89f4dc94-b320-4559-8082-e9ba1a2cdbee	80665ddd-74c4-48f7-91d0-975366c42f9a	library_management	t	9130b051-2efb-4ceb-8adc-fa0994f13b2c	2026-09-14 10:46:46.445	2026-09-15 16:46:06.281
85255141-7189-41fa-9d8c-44750d4aa020	80665ddd-74c4-48f7-91d0-975366c42f9a	transportation	t	9130b051-2efb-4ceb-8adc-fa0994f13b2c	2026-09-14 10:46:46.446	2026-09-15 16:46:06.284
3c0d94a0-c075-4a7d-b7be-4de84e3c9fd1	80665ddd-74c4-48f7-91d0-975366c42f9a	notice_announcement	t	9130b051-2efb-4ceb-8adc-fa0994f13b2c	2026-09-14 10:46:46.447	2026-09-15 16:46:06.289
535f1a28-68e5-4ea2-baeb-9cceffc27215	80665ddd-74c4-48f7-91d0-975366c42f9a	id_card_management	t	9130b051-2efb-4ceb-8adc-fa0994f13b2c	2026-09-14 10:46:46.448	2026-09-15 16:46:06.293
f66ceb8f-d8cd-428c-8b30-bda37c63bd81	80665ddd-74c4-48f7-91d0-975366c42f9a	reports	t	9130b051-2efb-4ceb-8adc-fa0994f13b2c	2026-09-14 10:46:46.449	2026-09-15 16:46:06.298
5ac14f02-29ec-4399-b3fb-94e2feba38c0	80665ddd-74c4-48f7-91d0-975366c42f9a	user_role_permission	t	9130b051-2efb-4ceb-8adc-fa0994f13b2c	2026-09-14 10:46:46.45	2026-09-15 16:46:06.304
f6069de0-87a9-40ed-abff-b71fd56e8613	80665ddd-74c4-48f7-91d0-975366c42f9a	school_settings	t	9130b051-2efb-4ceb-8adc-fa0994f13b2c	2026-09-14 10:46:46.451	2026-09-15 16:46:06.305
\.


--
-- Data for Name: StaffAttendance; Type: TABLE DATA; Schema: public; Owner: sikshyastra
--

COPY public."StaffAttendance" (id, "schoolId", "userId", date, status, source, "markedByUserId", "biometricCheckIn", "biometricCheckOut", note, "createdAt", "updatedAt") FROM stdin;
\.


--
-- Data for Name: StaffSalaryProfile; Type: TABLE DATA; Schema: public; Owner: sikshyastra
--

COPY public."StaffSalaryProfile" (id, "schoolId", "userId", "monthlySalary", "monthlyTds", "monthlyEmployeePf", "monthlyEmployeeSsf", "monthlyEmployerPf", "monthlyEmployerSsf", "isActive", "createdAt", "updatedAt") FROM stdin;
\.


--
-- Data for Name: StudentAttendance; Type: TABLE DATA; Schema: public; Owner: sikshyastra
--

COPY public."StudentAttendance" (id, "schoolId", "userId", date, status, source, "markedByUserId", "biometricCheckIn", "biometricCheckOut", note, "createdAt", "updatedAt") FROM stdin;
0e0d4a8e-7302-4b06-8988-c30f8633a719	80665ddd-74c4-48f7-91d0-975366c42f9a	2a17f14d-f6fd-4f14-93b8-c316210070d3	2026-09-27	present	manual	16a39e45-0f61-4144-ba80-0e3cb3db751e	\N	\N	\N	2026-09-27 15:23:56.948	2026-09-27 15:24:03.115
ef492308-e153-422c-8654-097ecba8d99c	80665ddd-74c4-48f7-91d0-975366c42f9a	4e43e759-5f81-4be1-ac3c-4372e811cb9e	2026-09-27	present	manual	16a39e45-0f61-4144-ba80-0e3cb3db751e	\N	\N	\N	2026-09-27 15:23:56.948	2026-09-27 15:24:03.115
f2c57f1c-8f29-452a-b6b3-fae130ce2156	80665ddd-74c4-48f7-91d0-975366c42f9a	61c69497-182d-43fe-9f2e-94fecce8c6f3	2026-09-27	present	manual	16a39e45-0f61-4144-ba80-0e3cb3db751e	\N	\N	\N	2026-09-27 15:23:56.948	2026-09-27 15:24:03.115
5ab4aeb9-db1e-4ed8-b2fc-130d9aefa750	80665ddd-74c4-48f7-91d0-975366c42f9a	002648cc-e533-459f-94fd-46df8eb4817e	2026-09-27	present	manual	16a39e45-0f61-4144-ba80-0e3cb3db751e	\N	\N	\N	2026-09-27 15:23:56.948	2026-09-27 15:24:03.115
d670499b-bc46-4e74-8101-132561a8625d	80665ddd-74c4-48f7-91d0-975366c42f9a	1cb86c03-b060-44e6-ad78-a3c1b59f6b52	2026-09-27	present	manual	16a39e45-0f61-4144-ba80-0e3cb3db751e	\N	\N	\N	2026-09-27 15:23:56.948	2026-09-27 15:24:03.115
a852f0c4-1b81-4339-9360-2dce0eee6caf	80665ddd-74c4-48f7-91d0-975366c42f9a	400d855e-fc6c-41de-9453-b529c755e9ff	2026-09-27	present	manual	16a39e45-0f61-4144-ba80-0e3cb3db751e	\N	\N	\N	2026-09-27 15:23:56.948	2026-09-27 15:24:03.115
01eba144-5e78-410f-bfa0-330eecd54bf9	80665ddd-74c4-48f7-91d0-975366c42f9a	e850f768-9f3d-4c4b-a797-29d751456bea	2026-09-27	present	manual	16a39e45-0f61-4144-ba80-0e3cb3db751e	\N	\N	\N	2026-09-27 15:23:56.948	2026-09-27 15:24:03.115
d50c29b1-8184-41ab-9831-2130420c9bcd	80665ddd-74c4-48f7-91d0-975366c42f9a	2c85bda1-2fbe-42d3-9ad4-3184eedb07cd	2026-09-27	present	manual	16a39e45-0f61-4144-ba80-0e3cb3db751e	\N	\N	\N	2026-09-27 15:23:56.948	2026-09-27 15:24:03.115
53739e6d-e45a-4288-9afb-19e0e8be1c4f	80665ddd-74c4-48f7-91d0-975366c42f9a	46c819df-f5e5-4582-bdc6-d42acea955be	2026-09-27	present	manual	16a39e45-0f61-4144-ba80-0e3cb3db751e	\N	\N	\N	2026-09-27 15:23:56.948	2026-09-27 15:24:03.115
32402b61-590a-4bc5-b332-014e6d9d622c	80665ddd-74c4-48f7-91d0-975366c42f9a	3bfda32a-ab7f-41f0-8c3f-b6ac075e4ecb	2026-09-27	present	manual	16a39e45-0f61-4144-ba80-0e3cb3db751e	\N	\N	\N	2026-09-27 15:23:56.948	2026-09-27 15:24:03.115
62a70f9f-e042-4410-aef8-67a7454d7924	80665ddd-74c4-48f7-91d0-975366c42f9a	938e29a5-43b2-4819-9b7d-b991ea317fd3	2026-09-27	present	manual	16a39e45-0f61-4144-ba80-0e3cb3db751e	\N	\N	\N	2026-09-27 15:23:56.948	2026-09-27 15:24:03.115
ad051dac-6fb5-4104-9ad6-29eb65a71413	80665ddd-74c4-48f7-91d0-975366c42f9a	b1c2b4eb-0a00-42d0-b301-f169bc75af32	2026-09-27	present	manual	16a39e45-0f61-4144-ba80-0e3cb3db751e	\N	\N	\N	2026-09-27 15:23:56.948	2026-09-27 15:24:03.115
1adea122-18b1-4917-aa33-e4a839d5d33c	80665ddd-74c4-48f7-91d0-975366c42f9a	aca439a7-1160-4c6d-a16f-07e7a42f3c41	2026-09-27	present	manual	16a39e45-0f61-4144-ba80-0e3cb3db751e	\N	\N	\N	2026-09-27 15:23:56.948	2026-09-27 15:24:03.115
c574c047-e6b1-4dac-ac24-25171cc20cf6	80665ddd-74c4-48f7-91d0-975366c42f9a	a75dae93-04c6-4891-918b-c0f2e8bb3ffd	2026-09-27	present	manual	16a39e45-0f61-4144-ba80-0e3cb3db751e	\N	\N	\N	2026-09-27 15:23:56.948	2026-09-27 15:24:03.115
1d4af525-7fee-4a9b-a4d4-ec36ff9f4c90	80665ddd-74c4-48f7-91d0-975366c42f9a	4a707335-eba3-4810-ab00-a3b62951dd45	2026-09-27	present	manual	16a39e45-0f61-4144-ba80-0e3cb3db751e	\N	\N	\N	2026-09-27 15:23:56.948	2026-09-27 15:24:03.115
7f27c1dc-ae40-4926-a5a9-a212cdab9a48	80665ddd-74c4-48f7-91d0-975366c42f9a	c771a644-18a7-4a7a-a2ef-d0d568f3695e	2026-09-27	present	manual	16a39e45-0f61-4144-ba80-0e3cb3db751e	\N	\N	\N	2026-09-27 15:23:56.948	2026-09-27 15:24:03.115
cfcf7902-1ca1-4682-bcf3-98fab2879a4f	80665ddd-74c4-48f7-91d0-975366c42f9a	3bbd6a33-4c68-47d4-a393-27f7340e4acd	2026-09-27	present	manual	16a39e45-0f61-4144-ba80-0e3cb3db751e	\N	\N	\N	2026-09-27 15:23:56.948	2026-09-27 15:24:03.115
50123553-bf90-498e-8531-ec6b0efd7ae6	80665ddd-74c4-48f7-91d0-975366c42f9a	3af96716-5e45-4740-be9e-51b5ee5db2e0	2026-09-27	present	manual	16a39e45-0f61-4144-ba80-0e3cb3db751e	\N	\N	\N	2026-09-27 15:23:56.948	2026-09-27 15:24:03.115
015c5ad3-162f-415c-bf90-d552dd4576e5	80665ddd-74c4-48f7-91d0-975366c42f9a	fd30d615-a155-4f11-9def-3fece4eaf3f1	2026-09-27	present	manual	16a39e45-0f61-4144-ba80-0e3cb3db751e	\N	\N	\N	2026-09-27 15:23:56.948	2026-09-27 15:24:03.115
8168f935-bf62-44fe-8126-cc6540e634ce	80665ddd-74c4-48f7-91d0-975366c42f9a	e9ac7df3-7be2-4fdb-a0dd-63eca447b3ec	2026-09-27	present	manual	16a39e45-0f61-4144-ba80-0e3cb3db751e	\N	\N	\N	2026-09-27 15:23:56.948	2026-09-27 15:24:03.115
3f783250-fc87-48b5-8d24-d688cf169b20	80665ddd-74c4-48f7-91d0-975366c42f9a	196ae484-6e95-43ff-98db-b19cc50714cb	2026-09-27	present	manual	16a39e45-0f61-4144-ba80-0e3cb3db751e	\N	\N	\N	2026-09-27 15:23:56.948	2026-09-27 15:24:03.115
4c736a01-b2ab-4fd0-911f-5df9aba91d8d	80665ddd-74c4-48f7-91d0-975366c42f9a	60ad8d7a-7819-441a-8397-9b290dc57631	2026-09-27	present	manual	16a39e45-0f61-4144-ba80-0e3cb3db751e	\N	\N	\N	2026-09-27 15:23:56.948	2026-09-27 15:24:03.115
6564f354-137f-4a0c-8e94-3edddc0ed626	80665ddd-74c4-48f7-91d0-975366c42f9a	338c65ee-6285-4d9b-bbdb-5de35b3caa9f	2026-09-27	present	manual	16a39e45-0f61-4144-ba80-0e3cb3db751e	\N	\N	\N	2026-09-27 15:23:56.948	2026-09-27 15:24:03.115
61fc4c8b-344d-4821-8135-1609cb2c0939	80665ddd-74c4-48f7-91d0-975366c42f9a	83c5bab1-f55f-4325-ac15-972a5e301c53	2026-09-27	present	manual	16a39e45-0f61-4144-ba80-0e3cb3db751e	\N	\N	\N	2026-09-27 15:23:56.948	2026-09-27 15:24:03.115
ade37d09-40e2-4eee-87d4-19fe7428fea1	80665ddd-74c4-48f7-91d0-975366c42f9a	0f234e74-bec2-49f8-9d58-86f1d832a679	2026-09-27	present	manual	16a39e45-0f61-4144-ba80-0e3cb3db751e	\N	\N	\N	2026-09-27 15:23:56.948	2026-09-27 15:24:03.115
c576c9aa-fd50-4251-992a-0b688b67975f	80665ddd-74c4-48f7-91d0-975366c42f9a	a8555472-1392-4c33-864e-74856e147c07	2026-09-27	present	manual	16a39e45-0f61-4144-ba80-0e3cb3db751e	\N	\N	\N	2026-09-27 15:23:56.948	2026-09-27 15:24:03.115
47f10afc-f5a2-402b-9535-912e5786071f	80665ddd-74c4-48f7-91d0-975366c42f9a	61c14687-6401-480d-9431-e574114159ff	2026-09-27	present	manual	16a39e45-0f61-4144-ba80-0e3cb3db751e	\N	\N	\N	2026-09-27 15:23:56.948	2026-09-27 15:24:03.115
99c953bf-b170-484f-a4c6-a91eef2e79b7	80665ddd-74c4-48f7-91d0-975366c42f9a	34068999-7e91-48e5-a7e7-5dcf681a353b	2026-09-27	present	manual	16a39e45-0f61-4144-ba80-0e3cb3db751e	\N	\N	\N	2026-09-27 15:23:56.948	2026-09-27 15:24:03.115
dcf869fb-037c-4bd1-ac4f-24ac98b35bd0	80665ddd-74c4-48f7-91d0-975366c42f9a	3df6439e-b3fa-439a-b301-23492a018c5f	2026-09-27	present	manual	16a39e45-0f61-4144-ba80-0e3cb3db751e	\N	\N	\N	2026-09-27 15:23:56.948	2026-09-27 15:24:03.115
c1280874-5ff9-49f4-b519-94ac82b17d35	80665ddd-74c4-48f7-91d0-975366c42f9a	5bb999c4-d663-4c55-ad3f-e86abbb033a4	2026-09-27	present	manual	16a39e45-0f61-4144-ba80-0e3cb3db751e	\N	\N	\N	2026-09-27 15:23:56.949	2026-09-27 15:24:03.115
c1350a75-6df1-417e-bd8c-634787547a05	80665ddd-74c4-48f7-91d0-975366c42f9a	b7b53f05-0ba8-4612-bb3e-3fdfa01ade8f	2026-09-27	present	manual	16a39e45-0f61-4144-ba80-0e3cb3db751e	\N	\N	\N	2026-09-27 15:23:56.949	2026-09-27 15:24:03.115
27c6149c-a181-4552-88b8-6f5e8d56c3d0	80665ddd-74c4-48f7-91d0-975366c42f9a	037273b3-e062-4117-bcde-9f603c1d5862	2026-09-27	present	manual	16a39e45-0f61-4144-ba80-0e3cb3db751e	\N	\N	\N	2026-09-27 15:23:56.949	2026-09-27 15:24:03.115
cd119012-016d-4d26-9995-a5609a9d30cf	80665ddd-74c4-48f7-91d0-975366c42f9a	6b58784b-bede-4771-bdaa-6f8fc276280a	2026-09-27	present	manual	16a39e45-0f61-4144-ba80-0e3cb3db751e	\N	\N	\N	2026-09-27 15:23:56.949	2026-09-27 15:24:03.115
3b918c8d-a191-4b3e-a6a0-862cdf026553	80665ddd-74c4-48f7-91d0-975366c42f9a	418a0109-e00c-4381-a1df-f6466c33790c	2026-09-27	present	manual	16a39e45-0f61-4144-ba80-0e3cb3db751e	\N	\N	\N	2026-09-27 15:23:56.949	2026-09-27 15:24:03.115
e6bd578d-19b7-4f70-968d-fdd2f2a90fcf	80665ddd-74c4-48f7-91d0-975366c42f9a	583c255f-b2c1-40d9-8905-8b536777e905	2026-09-27	present	manual	16a39e45-0f61-4144-ba80-0e3cb3db751e	\N	\N	\N	2026-09-27 15:23:56.949	2026-09-27 15:24:03.116
fbc08b03-9f69-4dd8-89c3-4ea171a6935d	80665ddd-74c4-48f7-91d0-975366c42f9a	1ae1ee06-4218-4ad9-a895-6d76a4fa729e	2026-09-27	present	manual	16a39e45-0f61-4144-ba80-0e3cb3db751e	\N	\N	\N	2026-09-27 15:23:56.948	2026-09-27 15:24:03.115
3e7fefc1-8830-4585-acc0-0a2abbca9b2c	80665ddd-74c4-48f7-91d0-975366c42f9a	df330851-5b75-48fc-a986-6a1fe6f3b064	2026-09-27	present	manual	16a39e45-0f61-4144-ba80-0e3cb3db751e	\N	\N	\N	2026-09-27 15:23:56.948	2026-09-27 15:24:03.115
ce6cc91b-b5ed-4dcc-9e82-d82888ac482e	80665ddd-74c4-48f7-91d0-975366c42f9a	f7dc6a04-c802-4a43-aa3e-77a500cd8a31	2026-09-27	present	manual	16a39e45-0f61-4144-ba80-0e3cb3db751e	\N	\N	\N	2026-09-27 15:23:56.949	2026-09-27 15:24:03.115
4b5f590c-d882-4cb9-b11a-85b0e500d362	80665ddd-74c4-48f7-91d0-975366c42f9a	b10f34ea-f58f-466c-9828-59d458f46f8c	2026-09-27	present	manual	16a39e45-0f61-4144-ba80-0e3cb3db751e	\N	\N	\N	2026-09-27 15:23:56.949	2026-09-27 15:24:03.115
e884db8d-96ac-4fb3-8ad9-7a6de1d5612e	80665ddd-74c4-48f7-91d0-975366c42f9a	89847d9d-7d0a-4ace-932e-2e23305685d7	2026-09-27	present	manual	16a39e45-0f61-4144-ba80-0e3cb3db751e	\N	\N	\N	2026-09-27 15:23:56.949	2026-09-27 15:24:03.115
474f5115-70bb-40a6-8d8e-cdd6a78d2572	80665ddd-74c4-48f7-91d0-975366c42f9a	2f016e15-10cd-4018-9391-4fa30dc29e33	2026-09-27	present	manual	16a39e45-0f61-4144-ba80-0e3cb3db751e	\N	\N	\N	2026-09-27 15:23:56.949	2026-09-27 15:24:03.115
7c919ce2-1098-476f-a539-5a557b2f0dea	80665ddd-74c4-48f7-91d0-975366c42f9a	24b26ebd-8e74-4230-845b-3385c0088165	2026-09-27	present	manual	16a39e45-0f61-4144-ba80-0e3cb3db751e	\N	\N	\N	2026-09-27 15:23:56.949	2026-09-27 15:24:03.116
d0a08c9a-893d-4276-9f4e-9dd86c7f6aa7	80665ddd-74c4-48f7-91d0-975366c42f9a	a11a61c9-9773-4971-8f53-084df10b9325	2026-09-27	present	manual	16a39e45-0f61-4144-ba80-0e3cb3db751e	\N	\N	\N	2026-09-27 15:23:56.949	2026-09-27 15:24:03.116
695e464e-fd13-48e5-857e-399cb7017d8a	80665ddd-74c4-48f7-91d0-975366c42f9a	647ea51d-e84c-4efd-a2ce-a7eb27a8243d	2026-09-27	present	manual	16a39e45-0f61-4144-ba80-0e3cb3db751e	\N	\N	\N	2026-09-27 15:23:56.948	2026-09-27 15:24:03.115
00b0bf91-bf98-49dc-8fc3-e306f8539f7a	80665ddd-74c4-48f7-91d0-975366c42f9a	b2545600-f212-403b-8929-23d76de07461	2026-09-27	present	manual	16a39e45-0f61-4144-ba80-0e3cb3db751e	\N	\N	\N	2026-09-27 15:23:56.948	2026-09-27 15:24:03.115
7fb74465-dcc0-4743-a276-c63f81ac577a	80665ddd-74c4-48f7-91d0-975366c42f9a	ffa7de76-95a5-438a-ae5c-8cb45013c95a	2026-09-27	present	manual	16a39e45-0f61-4144-ba80-0e3cb3db751e	\N	\N	\N	2026-09-27 15:23:56.948	2026-09-27 15:24:03.115
8c5860bc-b7ad-49fc-801d-286af71208ee	80665ddd-74c4-48f7-91d0-975366c42f9a	a56f04a6-5b65-4254-9bef-dfea80be8f3b	2026-09-27	present	manual	16a39e45-0f61-4144-ba80-0e3cb3db751e	\N	\N	\N	2026-09-27 15:23:56.949	2026-09-27 15:24:03.115
1a4cfa00-d1e9-42c1-92b9-56890153e276	80665ddd-74c4-48f7-91d0-975366c42f9a	b8934bbb-2fe3-4ec0-8650-075cb7afa3bc	2026-09-27	present	manual	16a39e45-0f61-4144-ba80-0e3cb3db751e	\N	\N	\N	2026-09-27 15:23:56.949	2026-09-27 15:24:03.115
be9ad9c5-24ae-41a3-a221-80e0e4f46c29	80665ddd-74c4-48f7-91d0-975366c42f9a	7e453c9e-051e-44fb-bea6-dc4df96d90f6	2026-09-27	present	manual	16a39e45-0f61-4144-ba80-0e3cb3db751e	\N	\N	\N	2026-09-27 15:23:56.949	2026-09-27 15:24:03.115
41da6809-663c-4b07-90b7-c5c74502eeb8	80665ddd-74c4-48f7-91d0-975366c42f9a	4794b020-ce61-48a4-8c6f-742057ef6c94	2026-09-27	present	manual	16a39e45-0f61-4144-ba80-0e3cb3db751e	\N	\N	\N	2026-09-27 15:23:56.949	2026-09-27 15:24:03.115
f24c6590-1bf8-4294-894b-13a0c9bb5e04	80665ddd-74c4-48f7-91d0-975366c42f9a	72a70d8e-cbc7-489d-85d8-4342d88382e2	2026-09-27	present	manual	16a39e45-0f61-4144-ba80-0e3cb3db751e	\N	\N	\N	2026-09-27 15:23:56.949	2026-09-27 15:24:03.116
62ab4c36-f15a-4c68-a57c-cf7816bb5ecd	80665ddd-74c4-48f7-91d0-975366c42f9a	aa1da4b8-55e1-4054-b69a-bb0fc9557cd3	2026-09-27	present	manual	16a39e45-0f61-4144-ba80-0e3cb3db751e	\N	\N	\N	2026-09-27 15:23:56.948	2026-09-27 15:24:03.115
9a11e3c5-cfb0-4a2b-94d1-ea4142517a19	80665ddd-74c4-48f7-91d0-975366c42f9a	024b3d94-2b0c-4db2-90a6-6589d59e6af5	2026-09-27	present	manual	16a39e45-0f61-4144-ba80-0e3cb3db751e	\N	\N	\N	2026-09-27 15:23:56.948	2026-09-27 15:24:03.115
5aa8d254-ddec-480e-b2e3-3a546352c677	80665ddd-74c4-48f7-91d0-975366c42f9a	662d275c-99e8-4616-a3bc-fe34c09a52f3	2026-09-27	present	manual	16a39e45-0f61-4144-ba80-0e3cb3db751e	\N	\N	\N	2026-09-27 15:23:56.948	2026-09-27 15:24:03.115
09d67e0b-32e2-407d-8e39-00176266c2b8	80665ddd-74c4-48f7-91d0-975366c42f9a	452d75a3-7dfe-4320-879c-a9f59b29d985	2026-09-27	present	manual	16a39e45-0f61-4144-ba80-0e3cb3db751e	\N	\N	\N	2026-09-27 15:23:56.949	2026-09-27 15:24:03.115
496427b3-c351-4d0d-b3dc-cf1ec6bea660	80665ddd-74c4-48f7-91d0-975366c42f9a	8dc64604-7b2b-425e-bf8a-30959d476012	2026-09-27	present	manual	16a39e45-0f61-4144-ba80-0e3cb3db751e	\N	\N	\N	2026-09-27 15:23:56.949	2026-09-27 15:24:03.115
425a086c-6c6e-4d17-b222-19a68c84774c	80665ddd-74c4-48f7-91d0-975366c42f9a	231756cb-2eaa-4d02-9e48-2315c63d0e95	2026-09-27	present	manual	16a39e45-0f61-4144-ba80-0e3cb3db751e	\N	\N	\N	2026-09-27 15:23:56.949	2026-09-27 15:24:03.115
4d6f8f27-1e14-45e8-abb0-f32a8da9158d	80665ddd-74c4-48f7-91d0-975366c42f9a	5e497953-aa8d-476d-b055-b08f4b5cf4ef	2026-09-27	present	manual	16a39e45-0f61-4144-ba80-0e3cb3db751e	\N	\N	\N	2026-09-27 15:23:56.949	2026-09-27 15:24:03.115
a665459c-8503-4ad8-a031-aabbace6aab0	80665ddd-74c4-48f7-91d0-975366c42f9a	e46b74c6-95e6-4113-9378-95428902a7b4	2026-09-27	present	manual	16a39e45-0f61-4144-ba80-0e3cb3db751e	\N	\N	\N	2026-09-27 15:23:56.949	2026-09-27 15:24:03.115
d86a3d4e-d243-4714-8f6e-5dadab046e5e	80665ddd-74c4-48f7-91d0-975366c42f9a	8a24afc0-d165-4558-81c5-023a64e1bd82	2026-09-27	present	manual	16a39e45-0f61-4144-ba80-0e3cb3db751e	\N	\N	\N	2026-09-27 15:23:56.949	2026-09-27 15:24:03.116
b81b89a1-b70a-4af4-9e03-f6626809d687	80665ddd-74c4-48f7-91d0-975366c42f9a	74a12888-81df-46f1-8a2a-d244aff5bb9e	2026-09-27	present	manual	16a39e45-0f61-4144-ba80-0e3cb3db751e	\N	\N	\N	2026-09-27 15:23:56.948	2026-09-27 15:24:03.115
f18fc76e-2693-4883-be74-de969f9d262a	80665ddd-74c4-48f7-91d0-975366c42f9a	9af9b249-3b96-482a-ac59-a0804a714f93	2026-09-27	present	manual	16a39e45-0f61-4144-ba80-0e3cb3db751e	\N	\N	\N	2026-09-27 15:23:56.948	2026-09-27 15:24:03.115
57fe0c19-72a2-4b7e-899b-8a5f5f4f5e3c	80665ddd-74c4-48f7-91d0-975366c42f9a	65e5e7cd-839d-453d-8112-d5fdfc518330	2026-09-27	present	manual	16a39e45-0f61-4144-ba80-0e3cb3db751e	\N	\N	\N	2026-09-27 15:23:56.949	2026-09-27 15:24:03.115
83569485-aee1-4f3a-948b-1595997a43c8	80665ddd-74c4-48f7-91d0-975366c42f9a	4c31cbd0-c3d1-4c5e-a1e0-e6358d251d99	2026-09-27	present	manual	16a39e45-0f61-4144-ba80-0e3cb3db751e	\N	\N	\N	2026-09-27 15:23:56.949	2026-09-27 15:24:03.115
f42357fe-fe2b-4a14-8c93-4ef9de2a4e3d	80665ddd-74c4-48f7-91d0-975366c42f9a	3332a340-82ca-42fb-ad8e-c10cca5e65dc	2026-09-27	present	manual	16a39e45-0f61-4144-ba80-0e3cb3db751e	\N	\N	\N	2026-09-27 15:23:56.949	2026-09-27 15:24:03.115
ac1a66a3-f2e0-46b5-9028-8193b7e1aba4	80665ddd-74c4-48f7-91d0-975366c42f9a	642e5ad2-9f52-4be9-8fec-fb0932996f77	2026-09-27	present	manual	16a39e45-0f61-4144-ba80-0e3cb3db751e	\N	\N	\N	2026-09-27 15:23:56.949	2026-09-27 15:24:03.115
6eec1d35-eecc-4df2-9588-9c48dbfe07f0	80665ddd-74c4-48f7-91d0-975366c42f9a	c1d01796-1f10-4efb-ae27-2f6681429643	2026-09-27	present	manual	16a39e45-0f61-4144-ba80-0e3cb3db751e	\N	\N	\N	2026-09-27 15:23:56.949	2026-09-27 15:24:03.115
9a64c93c-4788-4cd2-8697-a2b5d7921ee2	80665ddd-74c4-48f7-91d0-975366c42f9a	3278eefb-9cbc-4e53-80d6-7947a6593cbf	2026-09-27	present	manual	16a39e45-0f61-4144-ba80-0e3cb3db751e	\N	\N	\N	2026-09-27 15:23:56.949	2026-09-27 15:24:03.116
aafe9ef9-9d50-46f0-9b20-f588ccc44dc5	80665ddd-74c4-48f7-91d0-975366c42f9a	a19d1bd7-7c19-4afc-b1d1-4a233b061e07	2026-09-27	present	manual	16a39e45-0f61-4144-ba80-0e3cb3db751e	\N	\N	\N	2026-09-27 15:23:56.948	2026-09-27 15:24:03.115
44fb56da-6d90-400c-9bdc-0f5ec6ccb017	80665ddd-74c4-48f7-91d0-975366c42f9a	7d4184ed-56d3-4f54-be8d-bbfcb0f8bff7	2026-09-27	present	manual	16a39e45-0f61-4144-ba80-0e3cb3db751e	\N	\N	\N	2026-09-27 15:23:56.948	2026-09-27 15:24:03.115
842629eb-12e8-4725-b632-c0b2742c14fc	80665ddd-74c4-48f7-91d0-975366c42f9a	ef35896b-50d7-4972-a1c4-8d64add79979	2026-09-27	present	manual	16a39e45-0f61-4144-ba80-0e3cb3db751e	\N	\N	\N	2026-09-27 15:23:56.949	2026-09-27 15:24:03.115
6b9e0d58-e056-41d5-a694-00f0fc475faf	80665ddd-74c4-48f7-91d0-975366c42f9a	c789c326-1d64-41e3-89a7-e4d65ba9fb28	2026-09-27	present	manual	16a39e45-0f61-4144-ba80-0e3cb3db751e	\N	\N	\N	2026-09-27 15:23:56.949	2026-09-27 15:24:03.115
6488533a-859a-41a7-9f32-ede3427324bc	80665ddd-74c4-48f7-91d0-975366c42f9a	62a84a92-0836-4870-a1e0-c6f7c2373fb9	2026-09-27	present	manual	16a39e45-0f61-4144-ba80-0e3cb3db751e	\N	\N	\N	2026-09-27 15:23:56.949	2026-09-27 15:24:03.115
a149f6ec-3b98-4438-bf5d-b3d2cf65dccd	80665ddd-74c4-48f7-91d0-975366c42f9a	dfb57a6c-792f-4c5a-91fe-39f306ee4df3	2026-09-27	present	manual	16a39e45-0f61-4144-ba80-0e3cb3db751e	\N	\N	\N	2026-09-27 15:23:56.949	2026-09-27 15:24:03.115
b8409848-bc1d-41c1-925e-1d404b1ea69c	80665ddd-74c4-48f7-91d0-975366c42f9a	180a2635-6a80-47d9-9be1-063f2cdbed9a	2026-09-27	present	manual	16a39e45-0f61-4144-ba80-0e3cb3db751e	\N	\N	\N	2026-09-27 15:23:56.949	2026-09-27 15:24:03.115
82c863f5-1b20-4956-bbb2-ac511f3b1465	80665ddd-74c4-48f7-91d0-975366c42f9a	98f4d2f3-c4b6-4962-adf2-eb62778ebef2	2026-09-27	present	manual	16a39e45-0f61-4144-ba80-0e3cb3db751e	\N	\N	\N	2026-09-27 15:23:56.949	2026-09-27 15:24:03.116
3b8c6e76-dd39-4e86-ae19-ff24dc804c91	80665ddd-74c4-48f7-91d0-975366c42f9a	87846d1c-4ac6-4cf7-96c8-b7160e51243d	2026-09-27	present	manual	16a39e45-0f61-4144-ba80-0e3cb3db751e	\N	\N	\N	2026-09-27 15:23:56.948	2026-09-27 15:24:03.115
bc248729-4640-4dc2-a4c7-73d5e5733126	80665ddd-74c4-48f7-91d0-975366c42f9a	893b00da-10d6-4ae2-91a1-69023d01dcc8	2026-09-27	present	manual	16a39e45-0f61-4144-ba80-0e3cb3db751e	\N	\N	\N	2026-09-27 15:23:56.948	2026-09-27 15:24:03.115
6f0dd1d5-3f6b-4c11-a81c-b59c9cca64eb	80665ddd-74c4-48f7-91d0-975366c42f9a	ca9a1905-0940-499c-a605-402727e4d8f8	2026-09-27	present	manual	16a39e45-0f61-4144-ba80-0e3cb3db751e	\N	\N	\N	2026-09-27 15:23:56.949	2026-09-27 15:24:03.115
e98e0c73-275a-4b8f-811a-2fbe8a0ebece	80665ddd-74c4-48f7-91d0-975366c42f9a	b62fc0dc-1fa0-4984-849f-19c53c8f9890	2026-09-27	present	manual	16a39e45-0f61-4144-ba80-0e3cb3db751e	\N	\N	\N	2026-09-27 15:23:56.949	2026-09-27 15:24:03.115
6cb4ba2e-926e-443b-98c6-9756f8325c49	80665ddd-74c4-48f7-91d0-975366c42f9a	c4a825ae-36f0-4949-90e5-84301994acc3	2026-09-27	present	manual	16a39e45-0f61-4144-ba80-0e3cb3db751e	\N	\N	\N	2026-09-27 15:23:56.948	2026-09-27 15:24:03.115
80c4a7bc-4625-41e1-bf9b-877e3cd84b32	80665ddd-74c4-48f7-91d0-975366c42f9a	652895cb-64c6-4a72-8f3a-71d8bccb75c0	2026-09-27	present	manual	16a39e45-0f61-4144-ba80-0e3cb3db751e	\N	\N	\N	2026-09-27 15:23:56.949	2026-09-27 15:24:03.115
36239974-0cdb-4649-8bd5-1ec1a5f70bfb	80665ddd-74c4-48f7-91d0-975366c42f9a	aac78af2-16cf-4848-b505-b46eda9a39f5	2026-09-27	present	manual	16a39e45-0f61-4144-ba80-0e3cb3db751e	\N	\N	\N	2026-09-27 15:23:56.949	2026-09-27 15:24:03.115
abab00c1-ff63-4875-9183-64d36ad1d236	80665ddd-74c4-48f7-91d0-975366c42f9a	3cf7a8f3-303c-47a6-a0b2-d68dbf7528f8	2026-09-27	present	manual	16a39e45-0f61-4144-ba80-0e3cb3db751e	\N	\N	\N	2026-09-27 15:23:56.949	2026-09-27 15:24:03.115
2ee86688-f995-46eb-b584-6b83ea61658a	80665ddd-74c4-48f7-91d0-975366c42f9a	c56239df-e3b8-43ba-8ccf-99b9515246a8	2026-09-27	present	manual	16a39e45-0f61-4144-ba80-0e3cb3db751e	\N	\N	\N	2026-09-27 15:23:56.949	2026-09-27 15:24:03.115
0ebb7d79-7274-4e9b-8a29-7c60b07a0c81	80665ddd-74c4-48f7-91d0-975366c42f9a	2ad8724f-37fb-4a45-ba0c-bf9288c8b28c	2026-09-27	present	manual	16a39e45-0f61-4144-ba80-0e3cb3db751e	\N	\N	\N	2026-09-27 15:23:56.949	2026-09-27 15:24:03.116
7b25041d-3c10-4343-9284-0da231cc3703	80665ddd-74c4-48f7-91d0-975366c42f9a	cc8106ed-80d3-4ecf-9ddf-f45a88c47870	2026-09-27	present	manual	16a39e45-0f61-4144-ba80-0e3cb3db751e	\N	\N	\N	2026-09-27 15:23:56.949	2026-09-27 15:24:03.116
9e6235a4-5dbc-4a39-abf7-99f4eddad509	80665ddd-74c4-48f7-91d0-975366c42f9a	814917b8-e134-4a3b-8bd8-f4e99194d431	2026-09-27	present	manual	16a39e45-0f61-4144-ba80-0e3cb3db751e	\N	\N	\N	2026-09-27 15:23:56.949	2026-09-27 15:24:03.115
9f5c4dd4-08d8-4a89-93e3-40958c7c5274	80665ddd-74c4-48f7-91d0-975366c42f9a	d8fa3427-27bb-46be-ade9-bc33a8b166f1	2026-09-27	present	manual	16a39e45-0f61-4144-ba80-0e3cb3db751e	\N	\N	\N	2026-09-27 15:23:56.949	2026-09-27 15:24:03.115
70ed7e37-4775-404c-aa90-3d9a2f69226f	80665ddd-74c4-48f7-91d0-975366c42f9a	e38d2044-2021-4da5-97f7-772653a8c294	2026-09-27	present	manual	16a39e45-0f61-4144-ba80-0e3cb3db751e	\N	\N	\N	2026-09-27 15:23:56.949	2026-09-27 15:24:03.115
f15d3e57-7b5e-490e-9a51-3c721a9879a0	80665ddd-74c4-48f7-91d0-975366c42f9a	c7942b13-0314-44f9-b971-118b18f08bf4	2026-09-27	present	manual	16a39e45-0f61-4144-ba80-0e3cb3db751e	\N	\N	\N	2026-09-27 15:23:56.949	2026-09-27 15:24:03.115
a45a3543-2f14-4820-b384-7e26308c7afa	80665ddd-74c4-48f7-91d0-975366c42f9a	dc74dba0-f5c1-409d-a744-3d153dbc8fa9	2026-09-27	present	manual	16a39e45-0f61-4144-ba80-0e3cb3db751e	\N	\N	\N	2026-09-27 15:23:56.949	2026-09-27 15:24:03.116
391c233d-4204-4bf7-9f64-4f2be4c540db	80665ddd-74c4-48f7-91d0-975366c42f9a	2dbc26ce-2f3e-4814-9cdd-b3df1ae87405	2026-09-27	present	manual	16a39e45-0f61-4144-ba80-0e3cb3db751e	\N	\N	\N	2026-09-27 15:23:56.949	2026-09-27 15:24:03.116
a434db7b-35a4-4b67-a9e9-fb3986b8451f	80665ddd-74c4-48f7-91d0-975366c42f9a	d0601112-feb7-4219-b67f-2e42aa90437b	2026-09-27	present	reconciled	16a39e45-0f61-4144-ba80-0e3cb3db751e	\N	\N	\N	2026-09-27 15:23:56.948	2026-09-27 15:24:04.653
42a1c69e-db86-4fe4-b925-106f313704d6	80665ddd-74c4-48f7-91d0-975366c42f9a	87e5acc1-58b1-4e8b-b856-9e644c25045e	2026-09-27	present	manual	16a39e45-0f61-4144-ba80-0e3cb3db751e	\N	\N	\N	2026-09-27 15:23:56.949	2026-09-27 15:24:03.115
2e044e2c-ff6d-4fca-b158-bc91d5da9417	80665ddd-74c4-48f7-91d0-975366c42f9a	d33f4f24-2333-4bf4-921b-a91dc82bf8f8	2026-09-27	present	manual	16a39e45-0f61-4144-ba80-0e3cb3db751e	\N	\N	\N	2026-09-27 15:23:56.949	2026-09-27 15:24:03.115
8e05a9e7-ca57-41b4-ad4a-ff482de18ecd	80665ddd-74c4-48f7-91d0-975366c42f9a	46039279-2298-4fa0-9009-5edcc143e9b9	2026-09-27	present	manual	16a39e45-0f61-4144-ba80-0e3cb3db751e	\N	\N	\N	2026-09-27 15:23:56.949	2026-09-27 15:24:03.115
5ed9693a-fb6c-4bfc-adfe-960e6d305cfe	80665ddd-74c4-48f7-91d0-975366c42f9a	3e8aa7af-4551-439c-8988-51ce8899bb6c	2026-09-27	present	manual	16a39e45-0f61-4144-ba80-0e3cb3db751e	\N	\N	\N	2026-09-27 15:23:56.949	2026-09-27 15:24:03.116
b806f949-9161-494e-9eea-070e39596d98	80665ddd-74c4-48f7-91d0-975366c42f9a	3172e1cc-1de1-41ac-830a-5f32890ab1c7	2026-09-27	present	manual	16a39e45-0f61-4144-ba80-0e3cb3db751e	\N	\N	\N	2026-09-27 15:23:56.949	2026-09-27 15:24:03.116
9de3dd66-9726-470f-a2a2-275726b5df3f	80665ddd-74c4-48f7-91d0-975366c42f9a	a79decfd-2eaf-4a49-998e-99c2095b1bc7	2026-09-27	present	reconciled	16a39e45-0f61-4144-ba80-0e3cb3db751e	\N	\N	\N	2026-09-27 15:23:56.948	2026-09-27 15:24:06.634
\.


--
-- Data for Name: StudentBulkImportBatch; Type: TABLE DATA; Schema: public; Owner: sikshyastra
--

COPY public."StudentBulkImportBatch" (id, "schoolId", mode, "contentHash", status, "totalRows", succeeded, failed, "createdBy", "startedAt", "completedAt") FROM stdin;
536c662a-b6c9-4b24-ba2f-19208c1195b6	80665ddd-74c4-48f7-91d0-975366c42f9a	direct_admission	065a7b5c0912f0e444162af0e6bf49a75910f23c9a60205daac8a8d51f3c5453	running	105	100	0	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:18:54.144	\N
319146aa-fa42-4c0e-8858-508daea6c350	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	direct_admission	065a7b5c0912f0e444162af0e6bf49a75910f23c9a60205daac8a8d51f3c5453	running	105	100	0	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:20:57.151	\N
\.


--
-- Data for Name: StudentBulkImportRow; Type: TABLE DATA; Schema: public; Owner: sikshyastra
--

COPY public."StudentBulkImportRow" (id, "schoolId", "batchId", "rowNumber", status, "studentUserId", "admissionId", "errorMessage", "createdAt") FROM stdin;
7887557c-02f3-4aba-b107-60cbae7ceb8c	80665ddd-74c4-48f7-91d0-975366c42f9a	536c662a-b6c9-4b24-ba2f-19208c1195b6	2	success	d0601112-feb7-4219-b67f-2e42aa90437b	2603446b-5e32-4907-9bd7-e9d10f20dca6	\N	2026-09-15 02:18:54.393
2a289931-2608-4da3-81da-a0fb41783520	80665ddd-74c4-48f7-91d0-975366c42f9a	536c662a-b6c9-4b24-ba2f-19208c1195b6	3	success	a79decfd-2eaf-4a49-998e-99c2095b1bc7	a3f72759-bcde-4b16-9ba4-23b04db12c14	\N	2026-09-15 02:18:54.557
05967fbf-8a0d-4281-a27c-f0c00f035842	80665ddd-74c4-48f7-91d0-975366c42f9a	536c662a-b6c9-4b24-ba2f-19208c1195b6	4	success	1ae1ee06-4218-4ad9-a895-6d76a4fa729e	ee3a872e-a234-4a9b-847a-47609f0a6b57	\N	2026-09-15 02:18:54.706
3e1a1158-688a-41d4-b186-0137019a9ffe	80665ddd-74c4-48f7-91d0-975366c42f9a	536c662a-b6c9-4b24-ba2f-19208c1195b6	5	success	2a17f14d-f6fd-4f14-93b8-c316210070d3	556b780a-7cda-443e-aa2c-414c8d600ec9	\N	2026-09-15 02:18:54.854
5058ffdf-0e85-4d0b-b697-972dbc39d902	80665ddd-74c4-48f7-91d0-975366c42f9a	536c662a-b6c9-4b24-ba2f-19208c1195b6	6	success	002648cc-e533-459f-94fd-46df8eb4817e	6b4b20a7-185a-43ea-8557-2c70a339f026	\N	2026-09-15 02:18:55.014
63d16ac1-e097-49a9-8a8a-cf51ee3b1e03	80665ddd-74c4-48f7-91d0-975366c42f9a	536c662a-b6c9-4b24-ba2f-19208c1195b6	7	success	e850f768-9f3d-4c4b-a797-29d751456bea	452f0289-ebb7-4670-88de-170113b3e336	\N	2026-09-15 02:18:55.17
2d4d6c9a-0beb-4ac5-9cbf-dd7907dac10f	80665ddd-74c4-48f7-91d0-975366c42f9a	536c662a-b6c9-4b24-ba2f-19208c1195b6	8	success	61c69497-182d-43fe-9f2e-94fecce8c6f3	c68910f2-7591-4d17-9120-64015fd63b37	\N	2026-09-15 02:18:55.323
757c4d49-a9f1-4ece-bc39-77b2399f7eb9	80665ddd-74c4-48f7-91d0-975366c42f9a	536c662a-b6c9-4b24-ba2f-19208c1195b6	9	success	3bfda32a-ab7f-41f0-8c3f-b6ac075e4ecb	2c914013-dce1-49a6-ab8d-848475525588	\N	2026-09-15 02:18:55.468
46a08cd0-7568-474e-9b0c-da455e462581	80665ddd-74c4-48f7-91d0-975366c42f9a	536c662a-b6c9-4b24-ba2f-19208c1195b6	10	success	938e29a5-43b2-4819-9b7d-b991ea317fd3	f883acf6-2a93-4b2f-90ec-de861ee7083a	\N	2026-09-15 02:18:55.629
cff58c4e-9d67-4b25-8435-8ba7f3de22ea	80665ddd-74c4-48f7-91d0-975366c42f9a	536c662a-b6c9-4b24-ba2f-19208c1195b6	11	success	c771a644-18a7-4a7a-a2ef-d0d568f3695e	a3883980-6169-42c0-a6c0-231855fe87c6	\N	2026-09-15 02:18:55.786
b1965a69-15d8-4fb6-86fc-ecdc2b036dc4	80665ddd-74c4-48f7-91d0-975366c42f9a	536c662a-b6c9-4b24-ba2f-19208c1195b6	12	success	fd30d615-a155-4f11-9def-3fece4eaf3f1	87f14645-867a-4e05-bec2-39d1131f9219	\N	2026-09-15 02:18:55.928
a8b7cc53-6941-4a55-9f94-7973e4198733	80665ddd-74c4-48f7-91d0-975366c42f9a	536c662a-b6c9-4b24-ba2f-19208c1195b6	13	success	3bbd6a33-4c68-47d4-a393-27f7340e4acd	5e3a348c-4ccf-430f-bb20-4466ad1bf0d3	\N	2026-09-15 02:18:56.14
386ddf49-b8ba-41c2-a46a-699f3e4fe08e	80665ddd-74c4-48f7-91d0-975366c42f9a	536c662a-b6c9-4b24-ba2f-19208c1195b6	14	success	196ae484-6e95-43ff-98db-b19cc50714cb	118846ea-7788-4a85-be13-172361c56cbe	\N	2026-09-15 02:18:56.285
21e7d2ca-cd14-4b1a-a0c8-9c4833876cfc	80665ddd-74c4-48f7-91d0-975366c42f9a	536c662a-b6c9-4b24-ba2f-19208c1195b6	15	success	a8555472-1392-4c33-864e-74856e147c07	2acb56d1-80a2-4c99-8aa8-50746cddd98e	\N	2026-09-15 02:18:56.435
31ea0663-393e-486d-b02e-81e107dc9343	80665ddd-74c4-48f7-91d0-975366c42f9a	536c662a-b6c9-4b24-ba2f-19208c1195b6	16	success	df330851-5b75-48fc-a986-6a1fe6f3b064	b8d9ce67-c3d9-4b69-bb0c-70790bd0c820	\N	2026-09-15 02:18:56.588
1015fc93-db68-4434-827e-8c201f4ffcfd	80665ddd-74c4-48f7-91d0-975366c42f9a	536c662a-b6c9-4b24-ba2f-19208c1195b6	17	success	b2545600-f212-403b-8929-23d76de07461	fd6fd731-4f6b-444d-9863-fd071357d88d	\N	2026-09-15 02:18:56.743
d7a69ef1-c322-4940-930e-009ed8d777d9	80665ddd-74c4-48f7-91d0-975366c42f9a	536c662a-b6c9-4b24-ba2f-19208c1195b6	18	success	3df6439e-b3fa-439a-b301-23492a018c5f	cf600501-04a6-4b38-a8e5-3b153181cf2a	\N	2026-09-15 02:18:56.912
7694c014-8fd0-45cd-9efa-3b4a5b76715f	80665ddd-74c4-48f7-91d0-975366c42f9a	536c662a-b6c9-4b24-ba2f-19208c1195b6	19	success	662d275c-99e8-4616-a3bc-fe34c09a52f3	d4cb548f-cf0e-45a5-89fa-0ae542b45af0	\N	2026-09-15 02:18:57.072
a88eeb78-2fa1-4a8a-8e09-690a365e7fc7	80665ddd-74c4-48f7-91d0-975366c42f9a	536c662a-b6c9-4b24-ba2f-19208c1195b6	20	success	652895cb-64c6-4a72-8f3a-71d8bccb75c0	ce9f5472-a600-4538-9ace-fd1144ec6f52	\N	2026-09-15 02:18:57.224
4da2fbaf-6204-4231-8e38-0a0d3a1ee59b	80665ddd-74c4-48f7-91d0-975366c42f9a	536c662a-b6c9-4b24-ba2f-19208c1195b6	21	success	f7dc6a04-c802-4a43-aa3e-77a500cd8a31	9325571d-e6d9-483b-915a-606259a5061c	\N	2026-09-15 02:18:57.385
a10e0c8e-ba5d-4e1b-b6a1-9e0619177229	80665ddd-74c4-48f7-91d0-975366c42f9a	536c662a-b6c9-4b24-ba2f-19208c1195b6	22	success	814917b8-e134-4a3b-8bd8-f4e99194d431	4b1f1c49-66e7-453e-8636-867aacdb8aa2	\N	2026-09-15 02:18:57.621
1eb76a4a-862c-46c1-9a0c-bc2f2cbcbb7b	80665ddd-74c4-48f7-91d0-975366c42f9a	536c662a-b6c9-4b24-ba2f-19208c1195b6	23	success	4c31cbd0-c3d1-4c5e-a1e0-e6358d251d99	8956cf29-c429-4689-91cd-def402e791a0	\N	2026-09-15 02:18:57.772
5896eae7-2b21-44f9-be4c-4b135b754388	80665ddd-74c4-48f7-91d0-975366c42f9a	536c662a-b6c9-4b24-ba2f-19208c1195b6	24	success	aac78af2-16cf-4848-b505-b46eda9a39f5	ccfb673e-eec9-4361-9562-518a2528fac9	\N	2026-09-15 02:18:57.941
998abd5b-5f55-4fd9-9dea-367f00104331	80665ddd-74c4-48f7-91d0-975366c42f9a	536c662a-b6c9-4b24-ba2f-19208c1195b6	25	success	3cf7a8f3-303c-47a6-a0b2-d68dbf7528f8	8a209cd6-d033-4269-94ec-230cbb62ea2c	\N	2026-09-15 02:18:58.104
5df163f8-b7c7-422d-821a-2cd902e9b017	80665ddd-74c4-48f7-91d0-975366c42f9a	536c662a-b6c9-4b24-ba2f-19208c1195b6	26	success	89847d9d-7d0a-4ace-932e-2e23305685d7	8f5c3f3c-4b65-490a-aaee-c8717fa93bb2	\N	2026-09-15 02:18:58.252
54d8f719-4f63-4d09-913a-0849d7037f82	80665ddd-74c4-48f7-91d0-975366c42f9a	536c662a-b6c9-4b24-ba2f-19208c1195b6	27	success	e38d2044-2021-4da5-97f7-772653a8c294	d6ac570c-9baf-4d6f-8967-fa36eba1c587	\N	2026-09-15 02:18:58.398
7635dc29-f64a-434c-bba3-afad6e6d1d49	80665ddd-74c4-48f7-91d0-975366c42f9a	536c662a-b6c9-4b24-ba2f-19208c1195b6	28	success	d33f4f24-2333-4bf4-921b-a91dc82bf8f8	ef1d0dd0-0b33-479f-8f20-57f5b30a0ded	\N	2026-09-15 02:18:58.561
080dac20-90e6-48f7-bb6a-64e356c8f83e	80665ddd-74c4-48f7-91d0-975366c42f9a	536c662a-b6c9-4b24-ba2f-19208c1195b6	29	success	7e453c9e-051e-44fb-bea6-dc4df96d90f6	10dcbdc9-1e91-4607-9d78-ed86d06aa2f3	\N	2026-09-15 02:18:58.718
4143475e-a6e1-48a1-b992-bc715cd6f638	80665ddd-74c4-48f7-91d0-975366c42f9a	536c662a-b6c9-4b24-ba2f-19208c1195b6	30	success	6b58784b-bede-4771-bdaa-6f8fc276280a	208d70f9-4ef1-41ba-8015-8365c77e3b73	\N	2026-09-15 02:18:58.863
a372046a-ab8d-4efb-baed-04888abe8daa	80665ddd-74c4-48f7-91d0-975366c42f9a	536c662a-b6c9-4b24-ba2f-19208c1195b6	31	success	5e497953-aa8d-476d-b055-b08f4b5cf4ef	ad01913d-34db-4a3a-8cd5-a98fb431250b	\N	2026-09-15 02:18:59.043
3ee05098-a454-45a0-9d76-85ac55ed0d09	80665ddd-74c4-48f7-91d0-975366c42f9a	536c662a-b6c9-4b24-ba2f-19208c1195b6	32	success	dfb57a6c-792f-4c5a-91fe-39f306ee4df3	c06e56c5-e3be-44fa-83ac-e49c053675a0	\N	2026-09-15 02:18:59.195
88f96036-82c5-4819-bdee-36bbf271d0db	80665ddd-74c4-48f7-91d0-975366c42f9a	536c662a-b6c9-4b24-ba2f-19208c1195b6	33	success	642e5ad2-9f52-4be9-8fec-fb0932996f77	1fc5ca37-bfde-445d-8801-6f8e1d454ca0	\N	2026-09-15 02:18:59.35
4c3066ec-34c3-4c1b-b151-16b854eaf096	80665ddd-74c4-48f7-91d0-975366c42f9a	536c662a-b6c9-4b24-ba2f-19208c1195b6	34	success	c56239df-e3b8-43ba-8ccf-99b9515246a8	3d7cda7b-a448-4936-ac18-155a370ea7fd	\N	2026-09-15 02:18:59.497
e7375459-13f7-41bf-b5a7-587777a4baf4	80665ddd-74c4-48f7-91d0-975366c42f9a	536c662a-b6c9-4b24-ba2f-19208c1195b6	35	success	2f016e15-10cd-4018-9391-4fa30dc29e33	02aa9946-5fe2-4197-be45-601fbb2cc586	\N	2026-09-15 02:18:59.65
34a56fa1-735b-490b-9a5c-7ef8f82b6b91	80665ddd-74c4-48f7-91d0-975366c42f9a	536c662a-b6c9-4b24-ba2f-19208c1195b6	36	success	c7942b13-0314-44f9-b971-118b18f08bf4	89a68042-ea1f-48d0-bca3-45d26f83fdeb	\N	2026-09-15 02:18:59.808
4098f23d-a19b-4205-bb57-6de3885f1e1c	80665ddd-74c4-48f7-91d0-975366c42f9a	536c662a-b6c9-4b24-ba2f-19208c1195b6	37	success	46039279-2298-4fa0-9009-5edcc143e9b9	14399f11-c280-4f4e-9eec-3272f812c1b1	\N	2026-09-15 02:18:59.982
41666878-a87b-4abc-8d60-b9b10721968d	80665ddd-74c4-48f7-91d0-975366c42f9a	536c662a-b6c9-4b24-ba2f-19208c1195b6	38	success	b62fc0dc-1fa0-4984-849f-19c53c8f9890	a6a3da10-2f3b-490a-9968-cf4cbdce5d7c	\N	2026-09-15 02:19:00.134
ba8a4657-f910-4ede-811b-b0d4fdafef83	80665ddd-74c4-48f7-91d0-975366c42f9a	536c662a-b6c9-4b24-ba2f-19208c1195b6	39	success	4794b020-ce61-48a4-8c6f-742057ef6c94	e2e5e884-0a2c-4232-aa12-aa470406e92c	\N	2026-09-15 02:19:00.297
192e3f27-9c24-45f5-9e4f-3473816c0a82	80665ddd-74c4-48f7-91d0-975366c42f9a	536c662a-b6c9-4b24-ba2f-19208c1195b6	40	success	3278eefb-9cbc-4e53-80d6-7947a6593cbf	b44bcb83-2182-4cf2-8fb9-af41876d40cd	\N	2026-09-15 02:19:00.459
396b6791-383d-44d8-a48e-7756b51622ac	80665ddd-74c4-48f7-91d0-975366c42f9a	536c662a-b6c9-4b24-ba2f-19208c1195b6	41	success	a11a61c9-9773-4971-8f53-084df10b9325	d83f955c-df10-4611-941a-6c4f0665887c	\N	2026-09-15 02:19:00.623
f4fc8833-ffc7-476d-801c-52da8df363ea	80665ddd-74c4-48f7-91d0-975366c42f9a	536c662a-b6c9-4b24-ba2f-19208c1195b6	42	success	3af96716-5e45-4740-be9e-51b5ee5db2e0	79645d44-4cd0-4584-8461-d462d515201b	\N	2026-09-15 02:19:00.78
1c237d63-22ac-4508-962f-70170d352fbf	80665ddd-74c4-48f7-91d0-975366c42f9a	536c662a-b6c9-4b24-ba2f-19208c1195b6	43	success	a56f04a6-5b65-4254-9bef-dfea80be8f3b	9f7bc83c-cb40-4874-a242-e5fbf39a78a5	\N	2026-09-15 02:19:00.927
22c1b942-8c80-401a-a9bf-8f969e588438	80665ddd-74c4-48f7-91d0-975366c42f9a	536c662a-b6c9-4b24-ba2f-19208c1195b6	44	success	62a84a92-0836-4870-a1e0-c6f7c2373fb9	78e22fa4-33b3-4540-8192-d3ba6a9fe642	\N	2026-09-15 02:19:01.08
b1b41b84-3f2a-4ff0-ba1b-f4d371b78ce7	80665ddd-74c4-48f7-91d0-975366c42f9a	536c662a-b6c9-4b24-ba2f-19208c1195b6	45	success	4a707335-eba3-4810-ab00-a3b62951dd45	3e1a79c3-1108-46cb-abcd-808351c48dc6	\N	2026-09-15 02:19:01.241
5f53e1d5-1ca2-4e23-a52d-e057022ce568	80665ddd-74c4-48f7-91d0-975366c42f9a	536c662a-b6c9-4b24-ba2f-19208c1195b6	46	success	46c819df-f5e5-4582-bdc6-d42acea955be	b99fcdf0-22c9-46d7-a513-18736ff534ac	\N	2026-09-15 02:19:01.396
5e99dd99-6fb7-4e5a-b477-ff7d62af0dc3	80665ddd-74c4-48f7-91d0-975366c42f9a	536c662a-b6c9-4b24-ba2f-19208c1195b6	47	success	72a70d8e-cbc7-489d-85d8-4342d88382e2	0727d37e-b50c-40f6-abfc-b156e1fd526c	\N	2026-09-15 02:19:01.552
07da1e18-d3c3-4904-ac25-64b2a5ea5072	80665ddd-74c4-48f7-91d0-975366c42f9a	536c662a-b6c9-4b24-ba2f-19208c1195b6	48	success	ca9a1905-0940-499c-a605-402727e4d8f8	7182d4f0-591d-4ed9-a7b0-5460471a6c31	\N	2026-09-15 02:19:01.713
e3e5070b-2303-468d-a998-45a9ff382e2e	80665ddd-74c4-48f7-91d0-975366c42f9a	536c662a-b6c9-4b24-ba2f-19208c1195b6	49	success	24b26ebd-8e74-4230-845b-3385c0088165	d6cb436e-3012-40d4-8a02-4f0c4244fd3c	\N	2026-09-15 02:19:01.902
dcf432aa-c94c-40ae-a32b-480f4c41a8d3	80665ddd-74c4-48f7-91d0-975366c42f9a	536c662a-b6c9-4b24-ba2f-19208c1195b6	50	success	aca439a7-1160-4c6d-a16f-07e7a42f3c41	66ccd629-ad17-4887-a98b-688421577327	\N	2026-09-15 02:19:02.071
05db0116-3976-4e1a-803e-21768e1118cd	80665ddd-74c4-48f7-91d0-975366c42f9a	536c662a-b6c9-4b24-ba2f-19208c1195b6	51	success	b8934bbb-2fe3-4ec0-8650-075cb7afa3bc	d69c7656-6932-4a66-9599-d80823b94456	\N	2026-09-15 02:19:02.227
dfa7464b-9903-4300-af11-554c5ebb8093	80665ddd-74c4-48f7-91d0-975366c42f9a	536c662a-b6c9-4b24-ba2f-19208c1195b6	52	success	1cb86c03-b060-44e6-ad78-a3c1b59f6b52	66453627-7fa5-48f3-8a42-4e74f5e86328	\N	2026-09-15 02:19:02.381
77e26dc4-c4b6-4087-a038-96e4eddd34ef	80665ddd-74c4-48f7-91d0-975366c42f9a	536c662a-b6c9-4b24-ba2f-19208c1195b6	53	success	b10f34ea-f58f-466c-9828-59d458f46f8c	07cfc132-a54f-4d84-8f00-0c94f009efc0	\N	2026-09-15 02:19:02.537
0d714d4a-d18c-45db-9d25-7bc27cb5cc2a	80665ddd-74c4-48f7-91d0-975366c42f9a	536c662a-b6c9-4b24-ba2f-19208c1195b6	54	success	60ad8d7a-7819-441a-8397-9b290dc57631	7db6f173-e780-4b6b-9574-3dae51b4d1f0	\N	2026-09-15 02:19:02.693
a0969a01-d0e1-45db-9d41-36e034e25d93	80665ddd-74c4-48f7-91d0-975366c42f9a	536c662a-b6c9-4b24-ba2f-19208c1195b6	55	success	a19d1bd7-7c19-4afc-b1d1-4a233b061e07	db7e713b-675f-4d74-b2ff-c2e21d0fdc4c	\N	2026-09-15 02:19:02.843
258f7d16-32bf-4519-8012-377c28a50c37	80665ddd-74c4-48f7-91d0-975366c42f9a	536c662a-b6c9-4b24-ba2f-19208c1195b6	56	success	4e43e759-5f81-4be1-ac3c-4372e811cb9e	9b66cc86-bc8b-43f4-bc62-d4b684b28622	\N	2026-09-15 02:19:02.995
651021e5-4d71-45f1-8888-4ec8f8b983f7	80665ddd-74c4-48f7-91d0-975366c42f9a	536c662a-b6c9-4b24-ba2f-19208c1195b6	57	success	e46b74c6-95e6-4113-9378-95428902a7b4	f58695fb-3660-43ee-8868-d53c26db5bd9	\N	2026-09-15 02:19:03.148
ce2a7f58-089b-40b3-bb44-bd0d49c558a3	80665ddd-74c4-48f7-91d0-975366c42f9a	536c662a-b6c9-4b24-ba2f-19208c1195b6	58	success	a75dae93-04c6-4891-918b-c0f2e8bb3ffd	02bbef39-1421-42f5-b4f2-0815662c8bd7	\N	2026-09-15 02:19:03.309
a740348a-5345-44ea-8629-95324ce3103a	80665ddd-74c4-48f7-91d0-975366c42f9a	536c662a-b6c9-4b24-ba2f-19208c1195b6	59	success	5bb999c4-d663-4c55-ad3f-e86abbb033a4	ff995d59-0fb9-40bd-8461-feb1410e0763	\N	2026-09-15 02:19:03.462
7ecb1b59-270b-42d8-930c-9a162cca106c	80665ddd-74c4-48f7-91d0-975366c42f9a	536c662a-b6c9-4b24-ba2f-19208c1195b6	60	success	61c14687-6401-480d-9431-e574114159ff	c74167fb-91f7-4e81-9c73-78d0c82f340d	\N	2026-09-15 02:19:03.617
fd783fca-f3e3-479a-a5a8-dc6875fb466b	80665ddd-74c4-48f7-91d0-975366c42f9a	536c662a-b6c9-4b24-ba2f-19208c1195b6	61	success	98f4d2f3-c4b6-4962-adf2-eb62778ebef2	3fde92c6-b20f-4422-beea-ecb707c0e203	\N	2026-09-15 02:19:03.772
ae863139-b1f7-4e22-a56b-456ef13161c9	80665ddd-74c4-48f7-91d0-975366c42f9a	536c662a-b6c9-4b24-ba2f-19208c1195b6	62	success	9af9b249-3b96-482a-ac59-a0804a714f93	87ee6815-556f-4d83-a4f2-9252a65c7199	\N	2026-09-15 02:19:03.935
b75cdca1-647e-4cb4-83b5-a4a513027213	80665ddd-74c4-48f7-91d0-975366c42f9a	536c662a-b6c9-4b24-ba2f-19208c1195b6	63	success	87846d1c-4ac6-4cf7-96c8-b7160e51243d	757cdae7-28b3-4ba2-8f9a-f2b20fea8aab	\N	2026-09-15 02:19:04.098
a6cbdcc1-21e4-4983-a4d6-97229d472b3e	80665ddd-74c4-48f7-91d0-975366c42f9a	536c662a-b6c9-4b24-ba2f-19208c1195b6	64	success	3172e1cc-1de1-41ac-830a-5f32890ab1c7	e020dfab-2778-4d64-9ebd-9f2f71fa5225	\N	2026-09-15 02:19:04.271
bbb4dc73-5878-40d8-8f32-394f3da82d54	80665ddd-74c4-48f7-91d0-975366c42f9a	536c662a-b6c9-4b24-ba2f-19208c1195b6	65	success	c789c326-1d64-41e3-89a7-e4d65ba9fb28	2cfaf3eb-eca2-44f2-be10-90f33afaf62a	\N	2026-09-15 02:19:04.418
070eeed4-b07c-448a-8e6c-98cbc1a62a78	80665ddd-74c4-48f7-91d0-975366c42f9a	536c662a-b6c9-4b24-ba2f-19208c1195b6	66	success	2c85bda1-2fbe-42d3-9ad4-3184eedb07cd	5cdfc67e-4fea-4feb-95e5-69fa0a63c76b	\N	2026-09-15 02:19:04.572
86b3bd1c-8e25-435c-b256-d38af580ff12	80665ddd-74c4-48f7-91d0-975366c42f9a	536c662a-b6c9-4b24-ba2f-19208c1195b6	67	success	2dbc26ce-2f3e-4814-9cdd-b3df1ae87405	fd26b614-85f2-4d1b-b5f2-8ea8ed8419f4	\N	2026-09-15 02:19:04.714
60a10d17-f147-4795-9e90-0897fceee12b	80665ddd-74c4-48f7-91d0-975366c42f9a	536c662a-b6c9-4b24-ba2f-19208c1195b6	68	success	231756cb-2eaa-4d02-9e48-2315c63d0e95	cd65c446-b266-4c5f-aa98-082e68fd4fb1	\N	2026-09-15 02:19:04.872
940053de-8313-4847-9d48-9333d3495b45	80665ddd-74c4-48f7-91d0-975366c42f9a	536c662a-b6c9-4b24-ba2f-19208c1195b6	69	success	e9ac7df3-7be2-4fdb-a0dd-63eca447b3ec	beff59d8-50d2-4415-87cd-eac6a35819d4	\N	2026-09-15 02:19:05.027
67fc58af-7209-46b0-bb53-23ce6d3a9053	80665ddd-74c4-48f7-91d0-975366c42f9a	536c662a-b6c9-4b24-ba2f-19208c1195b6	70	success	024b3d94-2b0c-4db2-90a6-6589d59e6af5	b40f9d32-f7ae-4663-8f75-3954d8db872c	\N	2026-09-15 02:19:05.183
dbb24a6c-604d-4697-b5d0-817114a7d23b	80665ddd-74c4-48f7-91d0-975366c42f9a	536c662a-b6c9-4b24-ba2f-19208c1195b6	71	success	037273b3-e062-4117-bcde-9f603c1d5862	c8d7901c-001a-4f1f-977e-70b8343e3550	\N	2026-09-15 02:19:05.346
fa0af024-42a5-4148-ab41-e8febbbd4b83	80665ddd-74c4-48f7-91d0-975366c42f9a	536c662a-b6c9-4b24-ba2f-19208c1195b6	72	success	87e5acc1-58b1-4e8b-b856-9e644c25045e	f73bfe1e-f195-4541-968d-f504db8b41a3	\N	2026-09-15 02:19:05.504
1b47e843-b2fb-40cf-aa1d-a6308b109596	80665ddd-74c4-48f7-91d0-975366c42f9a	536c662a-b6c9-4b24-ba2f-19208c1195b6	73	success	418a0109-e00c-4381-a1df-f6466c33790c	e9fd81be-62ec-4221-bd00-4738a9404727	\N	2026-09-15 02:19:05.674
7b672585-bfbd-4bf1-9e51-6ce28e658eef	80665ddd-74c4-48f7-91d0-975366c42f9a	536c662a-b6c9-4b24-ba2f-19208c1195b6	74	success	aa1da4b8-55e1-4054-b69a-bb0fc9557cd3	efaca3cb-e925-4b4c-b4e2-66a843d583c2	\N	2026-09-15 02:19:05.824
2007f903-adbd-4607-b583-2b213a960fc8	80665ddd-74c4-48f7-91d0-975366c42f9a	536c662a-b6c9-4b24-ba2f-19208c1195b6	75	success	b1c2b4eb-0a00-42d0-b301-f169bc75af32	9cf98efe-c2ba-49d6-b8f8-ac6c7cc5bf4a	\N	2026-09-15 02:19:05.974
d3f2197d-b647-47a5-94ca-21a4da9fbec3	80665ddd-74c4-48f7-91d0-975366c42f9a	536c662a-b6c9-4b24-ba2f-19208c1195b6	76	success	cc8106ed-80d3-4ecf-9ddf-f45a88c47870	32f79283-a689-478f-8b74-d06ca532f264	\N	2026-09-15 02:19:06.128
75e44a73-20db-4569-bd23-acfc67c700c0	80665ddd-74c4-48f7-91d0-975366c42f9a	536c662a-b6c9-4b24-ba2f-19208c1195b6	77	success	c4a825ae-36f0-4949-90e5-84301994acc3	63696f39-bb16-4e4f-9200-caf707b372fa	\N	2026-09-15 02:19:06.284
ba8229f3-f008-4d8e-8732-9bf553432b4e	80665ddd-74c4-48f7-91d0-975366c42f9a	536c662a-b6c9-4b24-ba2f-19208c1195b6	78	success	647ea51d-e84c-4efd-a2ce-a7eb27a8243d	3eec2fdb-c704-462d-8c04-81f919a3b63c	\N	2026-09-15 02:19:06.432
1ce1cbb6-b4e5-4c66-9ec8-682c773e9cf4	80665ddd-74c4-48f7-91d0-975366c42f9a	536c662a-b6c9-4b24-ba2f-19208c1195b6	79	success	dc74dba0-f5c1-409d-a744-3d153dbc8fa9	769af95e-34e2-4bd0-9b64-1d615d0a3de1	\N	2026-09-15 02:19:06.583
d9446933-136f-4778-a9b4-bca0d8b3c1fd	80665ddd-74c4-48f7-91d0-975366c42f9a	536c662a-b6c9-4b24-ba2f-19208c1195b6	80	success	8a24afc0-d165-4558-81c5-023a64e1bd82	8972ccf7-bd37-44fe-a85b-cbdfb7fefb9d	\N	2026-09-15 02:19:06.733
5ad82f06-4cec-4e0d-a010-2804acd26587	80665ddd-74c4-48f7-91d0-975366c42f9a	536c662a-b6c9-4b24-ba2f-19208c1195b6	81	success	180a2635-6a80-47d9-9be1-063f2cdbed9a	4f81527f-f502-429f-b609-bdb8224555db	\N	2026-09-15 02:19:06.884
a5b248ed-d5ca-4c2e-95fc-883cb6071293	80665ddd-74c4-48f7-91d0-975366c42f9a	536c662a-b6c9-4b24-ba2f-19208c1195b6	82	success	452d75a3-7dfe-4320-879c-a9f59b29d985	62d9e5f1-11ea-4317-8b6d-9736c562000d	\N	2026-09-15 02:19:07.03
bdce1497-3602-47af-ba3e-d89a09e3417b	80665ddd-74c4-48f7-91d0-975366c42f9a	536c662a-b6c9-4b24-ba2f-19208c1195b6	83	success	338c65ee-6285-4d9b-bbdb-5de35b3caa9f	950044f8-ceba-4b46-99d1-fa99cdc57214	\N	2026-09-15 02:19:07.187
7352375a-5324-4bc6-8505-34347ca88407	80665ddd-74c4-48f7-91d0-975366c42f9a	536c662a-b6c9-4b24-ba2f-19208c1195b6	84	success	ef35896b-50d7-4972-a1c4-8d64add79979	ea812798-446b-4f12-aefc-ce025b8a57d6	\N	2026-09-15 02:19:07.332
45d5faf5-23a3-433e-8139-ddcc7e4d21a7	80665ddd-74c4-48f7-91d0-975366c42f9a	536c662a-b6c9-4b24-ba2f-19208c1195b6	85	success	c1d01796-1f10-4efb-ae27-2f6681429643	84337b49-422c-4e08-a9bb-cc6d6f9af13c	\N	2026-09-15 02:19:07.479
4e0ea549-1865-4e2f-8c6a-904680e288b5	80665ddd-74c4-48f7-91d0-975366c42f9a	536c662a-b6c9-4b24-ba2f-19208c1195b6	86	success	d8fa3427-27bb-46be-ade9-bc33a8b166f1	62fc9b6e-0162-44d0-a917-a862a2074704	\N	2026-09-15 02:19:07.629
a7f7f54b-4a4a-4315-887c-18956389320f	80665ddd-74c4-48f7-91d0-975366c42f9a	536c662a-b6c9-4b24-ba2f-19208c1195b6	87	success	8dc64604-7b2b-425e-bf8a-30959d476012	4635108b-fdd6-4065-9e40-4616cb55ba6a	\N	2026-09-15 02:19:07.8
0e450c96-55c9-4e0e-8271-9e5ce07759b2	80665ddd-74c4-48f7-91d0-975366c42f9a	536c662a-b6c9-4b24-ba2f-19208c1195b6	88	success	0f234e74-bec2-49f8-9d58-86f1d832a679	587d9a61-c6a7-45ab-b466-417e0a9c7c5b	\N	2026-09-15 02:19:08.012
93697a19-4fc2-475d-a3ba-6daa67804c51	80665ddd-74c4-48f7-91d0-975366c42f9a	536c662a-b6c9-4b24-ba2f-19208c1195b6	89	success	b7b53f05-0ba8-4612-bb3e-3fdfa01ade8f	785b11c9-3cfd-4ffd-8db6-5a6d3007c472	\N	2026-09-15 02:19:08.17
ef63f1e7-da48-4015-b3fa-d327318fd90a	80665ddd-74c4-48f7-91d0-975366c42f9a	536c662a-b6c9-4b24-ba2f-19208c1195b6	90	success	ffa7de76-95a5-438a-ae5c-8cb45013c95a	5992dbf6-1587-49fb-8e8d-f72c6c4746ca	\N	2026-09-15 02:19:08.326
231d4a24-bd12-4c89-9806-462b39210b92	80665ddd-74c4-48f7-91d0-975366c42f9a	536c662a-b6c9-4b24-ba2f-19208c1195b6	91	success	3e8aa7af-4551-439c-8988-51ce8899bb6c	12b44d72-7cd3-4c5d-a3ad-3427c541b2c7	\N	2026-09-15 02:19:08.494
99a66afa-c349-46a7-86f3-7f7ea1d9a287	80665ddd-74c4-48f7-91d0-975366c42f9a	536c662a-b6c9-4b24-ba2f-19208c1195b6	92	success	2ad8724f-37fb-4a45-ba0c-bf9288c8b28c	25ef6267-fa14-40b6-9925-3d23202ac5ef	\N	2026-09-15 02:19:08.649
f61de9d8-828e-4903-bec1-cb0b1c3a3493	80665ddd-74c4-48f7-91d0-975366c42f9a	536c662a-b6c9-4b24-ba2f-19208c1195b6	93	success	400d855e-fc6c-41de-9453-b529c755e9ff	b52c215d-5aa9-4347-9d88-c1208b2388dd	\N	2026-09-15 02:19:08.797
ce3ee6ad-6de6-4019-a42d-ff2a741d3f44	80665ddd-74c4-48f7-91d0-975366c42f9a	536c662a-b6c9-4b24-ba2f-19208c1195b6	94	success	65e5e7cd-839d-453d-8112-d5fdfc518330	ebe8dd86-7bdb-457c-9a3c-c3b8b2f6d0ea	\N	2026-09-15 02:19:08.949
f36c94d7-741f-4c5a-bf7b-073b4fa6683d	80665ddd-74c4-48f7-91d0-975366c42f9a	536c662a-b6c9-4b24-ba2f-19208c1195b6	95	success	83c5bab1-f55f-4325-ac15-972a5e301c53	bd85b486-7a84-4581-8220-f28068990ac0	\N	2026-09-15 02:19:09.111
f8e8e204-c760-4603-ac5e-a0788dcc118c	80665ddd-74c4-48f7-91d0-975366c42f9a	536c662a-b6c9-4b24-ba2f-19208c1195b6	96	success	583c255f-b2c1-40d9-8905-8b536777e905	f77540c2-2f9c-4186-a582-20e3935006bb	\N	2026-09-15 02:19:09.272
d3ebb9db-f43b-4dd2-a592-dfe258a013f4	80665ddd-74c4-48f7-91d0-975366c42f9a	536c662a-b6c9-4b24-ba2f-19208c1195b6	97	success	7d4184ed-56d3-4f54-be8d-bbfcb0f8bff7	f2a97aea-8b43-4fb0-99d3-9afbdb1e4f49	\N	2026-09-15 02:19:09.422
baca47df-98c0-496f-91a1-7f2fab6cdeca	80665ddd-74c4-48f7-91d0-975366c42f9a	536c662a-b6c9-4b24-ba2f-19208c1195b6	98	success	34068999-7e91-48e5-a7e7-5dcf681a353b	e4bb20e4-b125-433e-bb30-1cc0b1618a50	\N	2026-09-15 02:19:09.58
a59f8065-e05f-4370-93b6-94bc8611a67a	80665ddd-74c4-48f7-91d0-975366c42f9a	536c662a-b6c9-4b24-ba2f-19208c1195b6	99	success	893b00da-10d6-4ae2-91a1-69023d01dcc8	80203060-6b71-4e18-8e91-f0b2978a9858	\N	2026-09-15 02:19:09.739
06e509ae-ca6e-459d-b3f8-a153c97bfed0	80665ddd-74c4-48f7-91d0-975366c42f9a	536c662a-b6c9-4b24-ba2f-19208c1195b6	100	success	3332a340-82ca-42fb-ad8e-c10cca5e65dc	008f8816-d49f-4784-aab0-68f15fd6ce96	\N	2026-09-15 02:19:09.893
346e93cb-131f-4afc-8ad0-e9c2caeb2d03	80665ddd-74c4-48f7-91d0-975366c42f9a	536c662a-b6c9-4b24-ba2f-19208c1195b6	101	success	74a12888-81df-46f1-8a2a-d244aff5bb9e	55f316db-273f-4908-8fb3-253409267a15	\N	2026-09-15 02:19:10.063
f0200f44-7181-461d-a701-3db0d14276a3	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	319146aa-fa42-4c0e-8858-508daea6c350	2	success	2c598626-db79-4b24-b4d3-0a21f1f01aa0	8eed98ac-1b40-42f0-8d69-0ec994030c14	\N	2026-09-15 02:20:57.362
362e17df-4aec-4471-bb38-7f456a5e9c24	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	319146aa-fa42-4c0e-8858-508daea6c350	3	success	23c594c3-70d1-45cd-932c-8460ac09de96	ef059f8f-b54d-4b85-828e-747b19bbc994	\N	2026-09-15 02:20:57.542
a1387663-18d0-47a6-a6c1-f989d204f55e	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	319146aa-fa42-4c0e-8858-508daea6c350	4	success	de40c901-529a-49dc-b72b-e4db19ced45f	09766f0d-ca38-42da-886d-71ea18346f34	\N	2026-09-15 02:20:57.692
4934394a-400b-4a1c-9a67-9ac12b2b16a3	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	319146aa-fa42-4c0e-8858-508daea6c350	5	success	6055c477-9007-4e81-a8d4-a470fee23e9d	e643d876-4507-4cc2-98ce-78fc3053fe18	\N	2026-09-15 02:20:57.844
6f5c503a-9517-4202-b4cb-228e21e53afe	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	319146aa-fa42-4c0e-8858-508daea6c350	6	success	858e95cb-3e81-45cb-b71c-3eb55e9bff7a	96f3d303-f765-4548-8f5e-48349e6d88e9	\N	2026-09-15 02:20:58.005
c9961999-49c7-4052-bbc1-3c1c601c95a8	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	319146aa-fa42-4c0e-8858-508daea6c350	7	success	99b664b8-ea32-4fee-98c7-7095cd9bcc24	a1c1bd69-9fa9-4290-a77d-f68dd129cfcb	\N	2026-09-15 02:20:58.154
a8378332-8495-4038-89eb-38b311826709	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	319146aa-fa42-4c0e-8858-508daea6c350	8	success	014b39d8-80e7-44bd-8f75-6c77799d3c28	9b87dd64-21c6-4062-b3d8-5181f946a862	\N	2026-09-15 02:20:58.298
28dcc69e-39fc-4160-9fcd-952ffc61f5a3	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	319146aa-fa42-4c0e-8858-508daea6c350	9	success	b0a3e5bd-d170-4897-91c0-dbc9e67b50b6	4b3b1d38-1fbe-495c-8da3-af80dd242e57	\N	2026-09-15 02:20:58.445
e3022529-d849-4aba-80b3-a9b04885ba5d	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	319146aa-fa42-4c0e-8858-508daea6c350	10	success	406ee773-08be-4903-acaa-95ad37f823e7	817ee1ad-ef4b-4e77-b0fd-574aad81612b	\N	2026-09-15 02:20:58.59
b171eb01-ded9-4f56-8ac0-8e183567c621	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	319146aa-fa42-4c0e-8858-508daea6c350	11	success	e6a602cc-cc44-4976-84ac-cf60dd003c02	e4e7bda4-26f2-4335-a18a-e887745fdb7e	\N	2026-09-15 02:20:58.742
03a54a1b-0350-4dc0-96ab-eb3296ecd4fa	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	319146aa-fa42-4c0e-8858-508daea6c350	12	success	f84e365b-d460-4ef3-8921-22c3e85846e2	f66396b9-f1e3-40fb-9566-6bc15d0cc733	\N	2026-09-15 02:20:58.901
9c835631-b35f-49b7-b32f-c6fe35fabc04	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	319146aa-fa42-4c0e-8858-508daea6c350	13	success	600aef7a-a071-45cf-b5c8-90bfe7eae817	db3ef46e-7478-45a6-bf85-41413b9b25e7	\N	2026-09-15 02:20:59.061
9de1cc7a-8f31-4f53-b60a-ed00e561d84c	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	319146aa-fa42-4c0e-8858-508daea6c350	14	success	5f746ced-726e-4b55-90c7-cee004dfdc67	3bf9c0ed-56a7-4dad-969d-0cc5b27b24fa	\N	2026-09-15 02:20:59.206
00a9a868-ef0c-470a-85b3-80d08e7633ff	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	319146aa-fa42-4c0e-8858-508daea6c350	15	success	b1304a3e-d81e-499d-92c5-719cbd0d772f	d04cbcb2-75a2-47ce-86a4-023c0ece14ee	\N	2026-09-15 02:20:59.349
53fd3938-f1aa-4bf5-ab2d-0462947ec9bd	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	319146aa-fa42-4c0e-8858-508daea6c350	16	success	6de8d651-28b6-434e-a6ff-38f44a10be84	3a8dad16-c6ed-4a22-97c1-f738576d64fd	\N	2026-09-15 02:20:59.5
9a76b874-9efb-4b87-91db-6dc539410e3a	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	319146aa-fa42-4c0e-8858-508daea6c350	17	success	9f13f2a1-655e-4366-ab5e-4b63aa4b36f6	e1923cdd-0e5f-489c-8244-5d7546ea0b81	\N	2026-09-15 02:20:59.659
4a06bc46-13bb-4188-8497-fdcbfea2c9ff	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	319146aa-fa42-4c0e-8858-508daea6c350	18	success	08013bd2-11cf-4005-8f40-dda7617533f7	d4a5d33d-5642-4490-841d-9e05196b96f1	\N	2026-09-15 02:20:59.809
58997404-10d7-45e6-978c-e23937d8fc3d	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	319146aa-fa42-4c0e-8858-508daea6c350	19	success	7e9e2764-e1bb-44de-8a6e-28889bd41c1c	b1d55764-c53f-4242-841b-b44f959a4fa1	\N	2026-09-15 02:21:00.007
c6851de7-36b1-4c8e-a581-3e132f0b289d	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	319146aa-fa42-4c0e-8858-508daea6c350	20	success	899671ac-4db9-4eee-8e64-f4f771469479	79b62dc6-fea4-4db3-a20e-2899194bb04e	\N	2026-09-15 02:21:00.146
de5a9b98-90d9-4f85-88a8-44757321395a	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	319146aa-fa42-4c0e-8858-508daea6c350	21	success	d1c8ac16-88a2-4c30-8ddf-3fdf3986a32b	a3dbed5d-e63b-40fa-9e5a-0bc34db3843b	\N	2026-09-15 02:21:00.289
80deba40-b4f0-428e-9405-cf4fd77dfaf7	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	319146aa-fa42-4c0e-8858-508daea6c350	22	success	e205863d-493a-4067-8041-5fae6c71fd18	f749f9a0-16e6-422f-b5e1-7893b164749e	\N	2026-09-15 02:21:00.433
655102fc-8683-45ed-982c-4386ce7e6700	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	319146aa-fa42-4c0e-8858-508daea6c350	23	success	c70b2588-a50d-4de7-bc80-becada383f70	adef9ba2-8465-4be1-81d4-a90e52afe772	\N	2026-09-15 02:21:00.578
2df89c21-2823-4aa6-ba39-5f160913357a	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	319146aa-fa42-4c0e-8858-508daea6c350	24	success	5046f765-08ea-4173-9255-0a9bd5018315	ac2b0006-5fa1-4063-aca5-3312cc030916	\N	2026-09-15 02:21:00.732
d483e0be-e956-40ee-b950-3fa38910bb21	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	319146aa-fa42-4c0e-8858-508daea6c350	25	success	9c563b76-5224-4856-9663-00534a409613	40464e18-ee15-45d3-9595-a0fd6faa80b8	\N	2026-09-15 02:21:00.887
7c0935b9-caab-49c5-aafd-c0ca66843bca	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	319146aa-fa42-4c0e-8858-508daea6c350	26	success	e1f9350b-29c4-4316-bcf6-721e3df46dea	2bc03ddd-c760-4f15-89be-beac8342f0b5	\N	2026-09-15 02:21:01.052
d800724c-a485-48f8-94ad-415fb5c36e2b	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	319146aa-fa42-4c0e-8858-508daea6c350	27	success	325d415d-c497-459e-bd0c-ef12af0004fc	f7b8be95-c520-4e63-b2f0-36e41fbf3a70	\N	2026-09-15 02:21:01.218
a86c136b-e1c7-416b-a0ad-ff0256a4e624	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	319146aa-fa42-4c0e-8858-508daea6c350	28	success	e9beefd9-8702-49a3-8e7d-7cd0ba6e4ec4	c6fae5ad-2dae-45ed-bba5-f00fae736a12	\N	2026-09-15 02:21:01.376
7f269292-5652-42fb-9cb7-a660fbc5dde8	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	319146aa-fa42-4c0e-8858-508daea6c350	29	success	2ab363b3-555f-4e9a-86b4-39119dfe7660	92f79530-678d-41f2-883c-f180fd2bf7b8	\N	2026-09-15 02:21:01.516
0569b1e7-c7c0-478e-84f2-12b6991dc891	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	319146aa-fa42-4c0e-8858-508daea6c350	30	success	bf7830bd-fcf0-4cab-b783-2f6633e3b339	a5db98e3-8cb5-4cc8-b7d4-64c4f317539a	\N	2026-09-15 02:21:01.671
d462eda9-6ca6-4b56-b995-06685cc9c272	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	319146aa-fa42-4c0e-8858-508daea6c350	31	success	9aec1a4c-0a8e-44a4-9d6f-10f721d20ca1	ed226681-ad9e-4311-96fd-e4555ccbfafc	\N	2026-09-15 02:21:01.816
ccb709fc-2ee8-42ae-b2e5-b8c9574aeb96	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	319146aa-fa42-4c0e-8858-508daea6c350	32	success	7b6d74c4-8799-4468-b2dd-cd262c60abcc	b98000e5-db47-4c4a-876a-fdb94b5182ce	\N	2026-09-15 02:21:01.972
89666f7d-039d-419c-a2ec-004b301e3239	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	319146aa-fa42-4c0e-8858-508daea6c350	33	success	34751751-a649-4758-bffe-0ee347318931	47e30b99-299a-4a8d-9f0d-05317d4dce08	\N	2026-09-15 02:21:02.171
5e580335-d590-4931-b812-15482cb6ecaf	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	319146aa-fa42-4c0e-8858-508daea6c350	34	success	6a5ada94-06df-42b7-9ecc-3b7713c4f8f1	6ce9faeb-de05-4afe-80a1-a3d1da472915	\N	2026-09-15 02:21:02.323
7730e78d-06be-4305-9430-386c07f6bbf1	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	319146aa-fa42-4c0e-8858-508daea6c350	35	success	51b0664a-c46b-4362-943e-e4ae68bfc6cb	b02ce162-9d71-473d-8be1-a079f4ae155b	\N	2026-09-15 02:21:02.473
2c87a9ed-4762-4407-9dcf-4679b1a439d7	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	319146aa-fa42-4c0e-8858-508daea6c350	36	success	ec31c9bc-60cf-4a0d-83d3-4adfacadac0d	e3ecb0d2-2a04-43b1-bd6b-e8ff019d55ca	\N	2026-09-15 02:21:02.626
b39e1a77-4b33-4507-a971-eb51c71427b3	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	319146aa-fa42-4c0e-8858-508daea6c350	37	success	97ccd5bd-f2cd-465e-9e12-3ec8384417ea	96b8560c-cbe7-43f4-b464-d915bcec7a3f	\N	2026-09-15 02:21:02.781
3007df35-d596-465d-9d64-f248d5901fed	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	319146aa-fa42-4c0e-8858-508daea6c350	38	success	a5fb6cdb-c482-4188-8985-8ff5c6852d73	2d9d3a1d-3232-4aaf-9e4b-abf2b1101d39	\N	2026-09-15 02:21:02.927
071e8a69-3a46-4935-a35f-0a557346329e	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	319146aa-fa42-4c0e-8858-508daea6c350	39	success	7182a438-7b76-4d66-aad8-2b00e9dd7b58	d2d9d4f2-17bf-4d75-8422-7b1b77d74faa	\N	2026-09-15 02:21:03.068
71d42193-9e47-452e-837a-9b37dde598c9	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	319146aa-fa42-4c0e-8858-508daea6c350	40	success	43d92d1f-bf5e-440c-92ad-2b6d4742465e	440e7e2d-1630-43c9-a7fe-6bcbc8aaed37	\N	2026-09-15 02:21:03.22
60c2124c-d56e-4ab1-8ea5-33fdcc5879da	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	319146aa-fa42-4c0e-8858-508daea6c350	41	success	463b16dd-bfdb-4e31-9ce0-c2c1a87ed171	aebdbf42-cec0-488c-8c81-3649315b25bb	\N	2026-09-15 02:21:03.38
9a2fbe62-1cdd-41c2-86f4-5a300fb25f5b	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	319146aa-fa42-4c0e-8858-508daea6c350	42	success	07dd0ba3-aef3-4aa9-bb65-62639a5f9375	98c2b25a-b7c5-4865-b619-31e1351d3b85	\N	2026-09-15 02:21:03.535
874aba0e-aaba-4523-ad54-fbf25cb7cb1e	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	319146aa-fa42-4c0e-8858-508daea6c350	43	success	04eb5192-11c6-46d4-a0c5-9f22a655ae67	2ca56a52-bafa-443b-bb8c-3200c24d1cc6	\N	2026-09-15 02:21:03.682
c4fe8ef7-6e76-4a15-89bd-844ddb7d9fda	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	319146aa-fa42-4c0e-8858-508daea6c350	44	success	b3a66b89-ea6a-493a-8d9e-e1978af7aff8	d213bb61-847d-459f-8236-c1ff4dd4531a	\N	2026-09-15 02:21:03.829
4069d08d-f608-433d-a26f-7ac74ce8d7cb	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	319146aa-fa42-4c0e-8858-508daea6c350	45	success	ae09c44e-522b-4c4d-b86b-1524e4504197	8cd15af2-ed9f-4285-988f-575b3acd9da0	\N	2026-09-15 02:21:03.976
e26f1f44-7895-4be4-ad18-55a8abcf7716	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	319146aa-fa42-4c0e-8858-508daea6c350	46	success	304a6ec9-a679-426a-921e-c42b18ba4948	4c5c9e6e-b975-4402-900b-63511e4bd410	\N	2026-09-15 02:21:04.126
2b5c1d5f-a9e7-48fd-b7fd-67b33fb00287	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	319146aa-fa42-4c0e-8858-508daea6c350	47	success	9b2d1c10-9879-467a-a692-ea0a3c4ad8ee	c53cefc3-b7e2-45db-a88c-2fd170d3b742	\N	2026-09-15 02:21:04.273
1f879cd7-fd1c-415b-b7cc-03729b3ec4da	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	319146aa-fa42-4c0e-8858-508daea6c350	48	success	876be613-725a-4ea1-8f0d-90aa1277ace8	9194dbe3-b9ec-4649-b40e-a36afaba612a	\N	2026-09-15 02:21:04.424
a15bf39d-039b-4672-90c0-37e71c167f6a	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	319146aa-fa42-4c0e-8858-508daea6c350	49	success	0e55e57b-8248-4d6a-b367-76cd4523cc0f	019609ff-9155-47f9-9b10-f7b8e1779e71	\N	2026-09-15 02:21:04.581
d990eb08-ed86-432b-90e0-0e0b9672bc84	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	319146aa-fa42-4c0e-8858-508daea6c350	50	success	d90ee3a5-88e0-40f2-97d1-da77dc4eb570	c1d19457-c133-4460-982f-50d5d3ee557c	\N	2026-09-15 02:21:04.732
9701a561-d5fa-4804-96e8-a324730157c0	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	319146aa-fa42-4c0e-8858-508daea6c350	51	success	739635ab-1f9a-407f-8fee-576623d93fe2	98100415-3b4f-482b-be78-fc656a101232	\N	2026-09-15 02:21:04.887
76ab69c3-aad6-4193-9524-309cf9862365	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	319146aa-fa42-4c0e-8858-508daea6c350	52	success	3b6e86d2-469e-48d0-ab06-a0668814d63f	6dd2f8cd-8739-4cab-a354-fe9c66a13352	\N	2026-09-15 02:21:05.044
e3206f59-5cf9-4069-a22d-2357a6c081ed	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	319146aa-fa42-4c0e-8858-508daea6c350	53	success	4a4d6610-a6fd-4538-a5c5-f0b85bf0e7cf	15aa6aaf-2dd5-4eca-bdbe-b9f27eb026f1	\N	2026-09-15 02:21:05.19
f79e63de-6bf2-446b-9f7e-06085c1fb7b4	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	319146aa-fa42-4c0e-8858-508daea6c350	54	success	bf6e93a1-0a2d-4b45-9256-b59a2d8d00c1	667e6cb8-b58e-4343-a007-cf21dd429503	\N	2026-09-15 02:21:05.348
592b0b99-751d-4d94-83ce-0e6f780d4f22	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	319146aa-fa42-4c0e-8858-508daea6c350	55	success	5e2fd407-0bed-4a63-9d15-bfec738655bd	81fc5fda-f36e-49df-a2d1-06c61d0968f9	\N	2026-09-15 02:21:05.528
cf7ece72-e5b4-44ab-bc40-99c263346376	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	319146aa-fa42-4c0e-8858-508daea6c350	56	success	8dd778dc-7861-4f44-8db0-9be80c58d7d8	f44d436a-3226-4c0b-b2a1-39fa72c30cba	\N	2026-09-15 02:21:05.703
4dc66dae-f29b-48e6-8c5b-0a4013bfb392	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	319146aa-fa42-4c0e-8858-508daea6c350	57	success	5ec040c2-e2a2-4d70-b2a4-692c19af345e	56dbdb81-4eb7-4ebd-8aff-65c0b77798ed	\N	2026-09-15 02:21:05.847
2cdc59ca-2420-4e7c-a912-5f768bbc9c6d	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	319146aa-fa42-4c0e-8858-508daea6c350	58	success	c5a86f93-3966-416e-ad1c-8f6122806e74	5945a2d4-c7cc-4701-a0af-757dad9ebe9f	\N	2026-09-15 02:21:05.994
15827644-f4bc-4d77-9544-f3efb716c119	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	319146aa-fa42-4c0e-8858-508daea6c350	59	success	ff7dcce6-19f3-473c-982c-389c69c55051	26e813d0-f33b-4966-ac04-85151abd5549	\N	2026-09-15 02:21:06.156
b019af0d-134e-4b9a-b7f1-8d76168e6af8	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	319146aa-fa42-4c0e-8858-508daea6c350	60	success	25d5a550-b9b5-45b2-a724-125363f1fcd2	5d30bf36-3193-45de-b88a-50b0206abca4	\N	2026-09-15 02:21:06.302
5110ac05-9911-4cd3-9d37-2fd110bbb31a	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	319146aa-fa42-4c0e-8858-508daea6c350	61	success	710eca8d-2c57-403f-9374-f32cd089e071	8cf8cf05-a34f-4ddf-8657-509de63fc7ac	\N	2026-09-15 02:21:06.451
a67bcc7b-0837-4fd3-a456-597dcd0b0ba9	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	319146aa-fa42-4c0e-8858-508daea6c350	62	success	6448d5b6-e7fb-4bd9-bdbe-ef6c33be50d7	4206aa72-6d29-412a-8c2c-efce77065ebd	\N	2026-09-15 02:21:06.594
05ffc79c-7616-424d-9fe6-68a759abbf36	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	319146aa-fa42-4c0e-8858-508daea6c350	63	success	fd31542a-9d96-494f-ad06-8a15fbbe64d7	8d332a5b-3ada-47ef-a3b6-efc80e0d7abf	\N	2026-09-15 02:21:06.742
219f18fe-804a-4880-9431-1f7e96f7b62c	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	319146aa-fa42-4c0e-8858-508daea6c350	64	success	fdfd56a0-875e-43d4-ac9b-03da84c5fd7e	fe9ae8c4-aaf6-4b20-a2d0-8fc064c01656	\N	2026-09-15 02:21:06.906
b8bc27e6-eace-4e90-829a-a6888a8139ab	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	319146aa-fa42-4c0e-8858-508daea6c350	65	success	ac75a356-bbeb-47a2-a919-4a4d541bb6d2	1f37be82-42a8-4c3f-8daf-48d208f4d1d6	\N	2026-09-15 02:21:07.119
8053ae83-ac61-4d0b-9ddc-651884d8bcc2	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	319146aa-fa42-4c0e-8858-508daea6c350	66	success	9fc54f2c-7cbb-41c4-acea-51c210b1011c	fd5c9d79-e389-4386-850a-7d9dceb53037	\N	2026-09-15 02:21:07.268
cf9073bd-d603-400c-9fcb-638a5a934ae1	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	319146aa-fa42-4c0e-8858-508daea6c350	67	success	351e3db9-c92d-4f25-a519-f804a22c60b3	5fd469eb-112d-4184-bc10-eec908f45bae	\N	2026-09-15 02:21:07.407
3bc05e53-c36e-4859-ae19-5f6bed05babb	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	319146aa-fa42-4c0e-8858-508daea6c350	68	success	8453bfde-ec4d-47d9-8cf2-c6f94be1c0ce	c94eeeda-e84e-403c-a6fc-ffc6cd97298c	\N	2026-09-15 02:21:07.556
c2d18b1d-851e-4cd5-a08b-882572b337a7	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	319146aa-fa42-4c0e-8858-508daea6c350	69	success	d0b5fd0d-2c10-49ae-9cb7-ee7d29d5ba4a	434247b1-98c3-44ef-833a-1d142d5135ae	\N	2026-09-15 02:21:07.702
9444769c-bd17-4282-b00e-a9db3d8b8e60	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	319146aa-fa42-4c0e-8858-508daea6c350	70	success	f7e9e017-6ae8-47f5-bce5-0b8cdb6053fd	2b8ef233-9d2f-45bb-970c-60a299b704d8	\N	2026-09-15 02:21:07.857
288c5ec2-4432-4847-989c-205c6ad6a997	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	319146aa-fa42-4c0e-8858-508daea6c350	71	success	2add0cc2-c482-45ee-ba98-dd89696ed414	5a172d70-2bf6-4498-97e4-2ca35a450ddd	\N	2026-09-15 02:21:08.006
e8a3644b-640b-4d0e-9a03-50ba184b8f08	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	319146aa-fa42-4c0e-8858-508daea6c350	72	success	39f7bf6a-b2e3-42ae-8788-b5cadbe82308	44ea936c-ea0c-471a-b502-2222f6cbae33	\N	2026-09-15 02:21:08.154
e4d11bfc-9337-4592-ba1a-294c2c782bf7	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	319146aa-fa42-4c0e-8858-508daea6c350	73	success	a604e063-768a-47cd-9715-44854b9beb08	a2448113-925a-41a9-b37b-b61ff218eff5	\N	2026-09-15 02:21:08.321
fc3849cc-631f-43a3-b0a2-d1f1ebe72958	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	319146aa-fa42-4c0e-8858-508daea6c350	74	success	3f9f6f37-1612-41fc-ae80-c9fd00fe39b8	1203b969-bd02-4602-ac1f-2f78ec1fd6e6	\N	2026-09-15 02:21:08.477
af6a5aab-06d0-4009-9e4f-34c0c163b3c5	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	319146aa-fa42-4c0e-8858-508daea6c350	75	success	ea2a9531-67c5-46f7-a61a-30afda34c789	b9965c7e-7b6a-4d97-bfd1-6c4b6ed2d25d	\N	2026-09-15 02:21:08.657
de51a9ed-036c-4062-8585-244bd29d0cb9	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	319146aa-fa42-4c0e-8858-508daea6c350	76	success	2ac88102-b986-4036-a45b-b74c9fb6341e	dacbac74-60a6-46d8-9ec9-ff192cc66bd4	\N	2026-09-15 02:21:08.853
e4e2452c-500a-4e98-a3a0-0b238111a082	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	319146aa-fa42-4c0e-8858-508daea6c350	77	success	5f97a3f9-2484-4120-9806-c8ecdc5a8455	d4f9eb01-069b-4eb3-927a-80fff79bf943	\N	2026-09-15 02:21:09.07
3c670bee-9e3a-4c6e-8399-246d0442b5c9	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	319146aa-fa42-4c0e-8858-508daea6c350	78	success	cb5f1f67-0c34-4270-9c56-87f38f1f48d8	91e26616-c3dd-428b-ab28-4dd3d977cda8	\N	2026-09-15 02:21:09.234
15f429b3-7911-44e3-99d9-ba7c34c0e604	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	319146aa-fa42-4c0e-8858-508daea6c350	79	success	ecf761f5-acd8-4173-aecf-0a2ce457aca6	9448695f-5a94-4e3c-89a9-1cc4cbd428d3	\N	2026-09-15 02:21:09.386
fdd7508e-84e6-4ec8-af9a-5b59e725ea73	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	319146aa-fa42-4c0e-8858-508daea6c350	80	success	c2145c89-0ded-4d57-8a49-db75ad7207e4	cecfebd7-cc84-4608-b617-0c83140c3592	\N	2026-09-15 02:21:09.548
b3b89f42-635f-4fe3-baa2-acc82658f5f4	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	319146aa-fa42-4c0e-8858-508daea6c350	81	success	3b8fff57-5f22-4053-b7a6-6f7c2009a7fd	b5469c9a-8913-4427-9f1c-405001ce9d7e	\N	2026-09-15 02:21:09.695
2bf389b8-5c7f-489b-aff2-470ed6d55a31	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	319146aa-fa42-4c0e-8858-508daea6c350	82	success	b4b58f74-d31f-48c6-89ae-fdc82fdeb3ef	7898185b-9cda-4b0e-b460-8cab77bceb31	\N	2026-09-15 02:21:09.848
a4f771f4-e4a5-428d-8ed7-e684cb15a999	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	319146aa-fa42-4c0e-8858-508daea6c350	83	success	b6867226-4381-463f-9ccd-bd0361b5d3a2	dc457fc7-ff68-47d6-810d-0feca0a63949	\N	2026-09-15 02:21:09.994
0d1285db-f88d-4e44-802e-bf017c217c50	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	319146aa-fa42-4c0e-8858-508daea6c350	84	success	3a434897-6f26-48d7-8d43-14d56511e6c7	ee7c13b7-b4c5-4fd1-9581-1feeb7a6db69	\N	2026-09-15 02:21:10.158
c8eda05a-7561-4888-a0ac-b826c14011e1	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	319146aa-fa42-4c0e-8858-508daea6c350	85	success	4cfafe62-cc52-4ee3-8633-1fbcc4663f0f	8f6dd553-d96c-48a6-8a9a-f0068efd1b30	\N	2026-09-15 02:21:10.299
1ab6ca37-f7a0-409c-bc20-cb24103f4864	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	319146aa-fa42-4c0e-8858-508daea6c350	86	success	5352a676-f809-4a17-b838-f8d06d8a559a	b944bd21-2549-4a05-9726-be8ba766d7bc	\N	2026-09-15 02:21:10.445
f3e4de35-12e8-4f04-a5fd-0d2c2b1091e8	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	319146aa-fa42-4c0e-8858-508daea6c350	87	success	788386a3-2c4d-498b-94b0-366255dea30d	ba472755-b02d-4780-9668-f76f8e980e73	\N	2026-09-15 02:21:10.589
d4273704-6253-452c-aef7-9c32368c615b	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	319146aa-fa42-4c0e-8858-508daea6c350	88	success	4901ed03-23d5-4826-b757-80585d8a0ca9	3dc5578d-ffd4-4cce-bc19-4c3e60a1bd2e	\N	2026-09-15 02:21:10.735
33c64a32-3199-4498-862f-fd25909ccb8f	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	319146aa-fa42-4c0e-8858-508daea6c350	89	success	772ae2a5-b2b8-4781-89b8-f7fe7b9f51f0	f38b6827-a893-4f4c-b9fc-04c20f36c964	\N	2026-09-15 02:21:10.884
d93c2f7b-cc25-4293-905f-d3eb691cd3e7	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	319146aa-fa42-4c0e-8858-508daea6c350	90	success	374aeb6c-8018-4964-ac3f-0c76070a8940	65e97efd-31f5-46ca-8db8-88979b750897	\N	2026-09-15 02:21:11.035
1d734687-1a00-47c3-a157-2239ffcca5cc	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	319146aa-fa42-4c0e-8858-508daea6c350	91	success	ddfa5534-2267-49f3-aaca-ae79112966cb	55aa27d1-483f-4244-8bad-fd9f9851fc37	\N	2026-09-15 02:21:11.183
15f34301-3735-46a3-9c88-1f7abebd38aa	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	319146aa-fa42-4c0e-8858-508daea6c350	92	success	9cac1143-edd5-408d-a203-930401c72047	6a0e9e45-7dd1-4f7f-aba3-c428e3fa9553	\N	2026-09-15 02:21:11.332
a60384a5-2b77-42fa-821b-5faad33d9b40	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	319146aa-fa42-4c0e-8858-508daea6c350	93	success	43efeacf-a41e-4858-bc9b-25ba05584356	2b4b67ea-629d-4d38-be96-b3ecc26d4079	\N	2026-09-15 02:21:11.48
cabd95dd-e4b9-4277-84f4-9373cba21063	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	319146aa-fa42-4c0e-8858-508daea6c350	94	success	7ce20f17-7f94-4d94-96f5-dd56b2b9d6a2	71b5b7c5-4ae4-4359-8976-77fe3b93575c	\N	2026-09-15 02:21:11.623
d65739b7-d58e-4cea-9fe3-6e1607140596	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	319146aa-fa42-4c0e-8858-508daea6c350	95	success	0b1c5d8e-66d5-42ad-90e1-72cd0aa624f3	9753a4d3-46c0-44f3-af40-370c36fec115	\N	2026-09-15 02:21:11.765
f32ef04c-fffc-4112-abe3-f7f5bb5cdbdc	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	319146aa-fa42-4c0e-8858-508daea6c350	96	success	c92e2a66-6b41-4031-b4ed-afc61172db2a	b7ecccb0-a34d-4bae-907a-ca3756bbe413	\N	2026-09-15 02:21:11.907
5b1a5ef4-34aa-4931-b1ce-7e29c9b9ec26	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	319146aa-fa42-4c0e-8858-508daea6c350	97	success	172a8973-609e-42ab-95ce-65304b8b4754	221087b0-f056-475d-9b9c-aa3dcdacfad4	\N	2026-09-15 02:21:12.049
93cec7a4-7678-4148-9d9b-b7aa5bb943f3	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	319146aa-fa42-4c0e-8858-508daea6c350	98	success	7e3eb696-7ea0-43de-8574-af00e36d8042	bbab1b2d-4c35-4fea-968c-8d4f2096be19	\N	2026-09-15 02:21:12.192
09eabe21-4d44-4b5d-8a7e-9e9bd68c6ed7	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	319146aa-fa42-4c0e-8858-508daea6c350	99	success	c02524e5-0948-496d-ac04-61e9b1611397	832aca2e-36f4-43f3-97ef-792e3c4a0911	\N	2026-09-15 02:21:12.348
d30b1e01-16e2-4504-b604-1228e500a4c5	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	319146aa-fa42-4c0e-8858-508daea6c350	100	success	a0673ea2-b2df-4b24-8c23-6b337ccdf4ae	5117c181-ca1d-40aa-b46c-a1580922b2f9	\N	2026-09-15 02:21:12.492
08cb315c-75c7-4c8c-81a3-af4b52cdf31d	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	319146aa-fa42-4c0e-8858-508daea6c350	101	success	9e05bc83-f1b8-4cf3-8f23-b7dfa1fb759b	1975da80-9b92-424d-89ae-019a21394837	\N	2026-09-15 02:21:12.666
\.


--
-- Data for Name: StudentDocument; Type: TABLE DATA; Schema: public; Owner: sikshyastra
--

COPY public."StudentDocument" (id, "studentId", category, name, url, "fileType", "fileSize", description, "uploadedBy", "uploadedAt", "createdAt", "updatedAt", "schoolId") FROM stdin;
ea05f877-d16f-4bee-8c26-0918fb1512c8	199d9b5f-9223-4e59-a10a-be3b0647b7d5	admission	WhatsApp Image 2026-09-15 at 09.04.32.jpeg	https://res.cloudinary.com/dpltooxh5/image/upload/v1790061462/dsdwfmx6edre1ecxkmp0.jpg	image/jpeg	229241	document 1	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-22 07:17:51.177	2026-09-22 07:17:51.177	2026-09-22 07:17:51.177	80665ddd-74c4-48f7-91d0-975366c42f9a
\.


--
-- Data for Name: StudentGuardianLink; Type: TABLE DATA; Schema: public; Owner: sikshyastra
--

COPY public."StudentGuardianLink" (id, "studentId", "guardianId", relationship, "isPrimary", "isEmergencyContact", "canPickup", "livesWithStudent", notes, "createdAt", "updatedAt", "schoolId") FROM stdin;
\.


--
-- Data for Name: StudentOptionalSubject; Type: TABLE DATA; Schema: public; Owner: sikshyastra
--

COPY public."StudentOptionalSubject" ("studentId", "subjectId", "academicYear", "schoolId") FROM stdin;
\.


--
-- Data for Name: StudentProfile; Type: TABLE DATA; Schema: public; Owner: sikshyastra
--

COPY public."StudentProfile" (id, "userId", "admissionNumber", "rollNumber", "dateOfBirth", gender, "bloodGroup", nationality, religion, house, "previousSchool", "identificationNumber", "admissionDate", "joinedOn", "exitDate", "exitReason", "academicYear", "classId", "sectionId", "batchId", status, "medicalNotes", allergies, medications, "emergencyContactName", "emergencyContactPhone", "emergencyContactRelation", notes, "createdBy", "updatedBy", "createdAt", "updatedAt", "casteEthnicity", "motherTongue", "disabilityType", "hasEcdExperience", "scholarshipType", province, district, municipality, "wardNumber", "schoolId") FROM stdin;
f397fa05-f2a4-4e54-aee1-4094e4885ca2	d0601112-feb7-4219-b67f-2e42aa90437b	GM_81	1	2067-01-19 00:00:00	female	\N	Nepali	\N	\N	\N	\N	2025-07-17 00:00:00	2025-07-17 00:00:00	\N	\N	2082-2083	85aae11f-5e0f-4b5f-9faf-b3b94392ae70	\N	583e9044-5dd7-47ff-bcc0-2f29faf4dc20	ACTIVE	\N	{}	{}	Jenisha Maninali	9817922694	Sister	\N	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:18:54.365	2026-09-15 02:18:54.365	OTHER	Nepali	NONE	f	NONE	\N	JHAPA	\N	\N	80665ddd-74c4-48f7-91d0-975366c42f9a
617d181b-5af9-4278-9209-565987aa9354	a79decfd-2eaf-4a49-998e-99c2095b1bc7	GM_82	2	2064-01-25 00:00:00	female	\N	Nepali	\N	\N	\N	\N	2025-07-17 00:00:00	2025-07-17 00:00:00	\N	\N	2082-2083	85aae11f-5e0f-4b5f-9faf-b3b94392ae70	\N	583e9044-5dd7-47ff-bcc0-2f29faf4dc20	ACTIVE	\N	{}	{}	Padma mandal	9816996404	Mother	\N	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:18:54.55	2026-09-15 02:18:54.55	OTHER	Nepali	NONE	f	NONE	\N	JHAPA	Arjundhara	2	80665ddd-74c4-48f7-91d0-975366c42f9a
df7cc493-09e2-468e-92e9-2e9da0e30053	1ae1ee06-4218-4ad9-a895-6d76a4fa729e	GM_83	3	2060-01-18 00:00:00	male	AB+	Nepali	\N	\N	\N	\N	2025-07-17 00:00:00	2025-07-17 00:00:00	\N	\N	2082-2083	85aae11f-5e0f-4b5f-9faf-b3b94392ae70	\N	583e9044-5dd7-47ff-bcc0-2f29faf4dc20	ACTIVE	\N	{}	{}	Lalan Shah	9815075468	Father	\N	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:18:54.7	2026-09-15 02:18:54.7	OTHER	Nepali	NONE	f	NONE	\N	JHAPA	Barhadashi	3	80665ddd-74c4-48f7-91d0-975366c42f9a
3b7ff5fc-f137-4e22-ac88-f474a81e2699	2a17f14d-f6fd-4f14-93b8-c316210070d3	GM_84	4	2063-10-19 00:00:00	female	\N	Nepali	\N	\N	\N	\N	2025-07-17 00:00:00	2025-07-17 00:00:00	\N	\N	2082-2083	85aae11f-5e0f-4b5f-9faf-b3b94392ae70	\N	583e9044-5dd7-47ff-bcc0-2f29faf4dc20	ACTIVE	\N	{}	{}	Madan Sangroula	9815067133	Father	\N	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:18:54.846	2026-09-15 02:18:54.846	OTHER	Nepali	NONE	f	NONE	\N	JHAPA	Arjundhara	9	80665ddd-74c4-48f7-91d0-975366c42f9a
82e1a36a-34d5-4b33-a87e-7b15f7fcca6d	002648cc-e533-459f-94fd-46df8eb4817e	GM_85	5	2065-08-29 00:00:00	male	B+	Nepali	Hindu	\N	\N	\N	2025-07-17 00:00:00	2025-07-17 00:00:00	\N	\N	2082-2083	85aae11f-5e0f-4b5f-9faf-b3b94392ae70	\N	583e9044-5dd7-47ff-bcc0-2f29faf4dc20	ACTIVE	\N	{}	{}	Muna dahal	9815933917	mother	\N	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:18:55.008	2026-09-15 02:18:55.008	BRAHMIN_CHHETRI	Nepali	NONE	f	NONE	\N	Jhapa	Kankai	8	80665ddd-74c4-48f7-91d0-975366c42f9a
c78f40c5-4a46-4846-8bf9-6187a047a71c	e850f768-9f3d-4c4b-a797-29d751456bea	GM_86	6	2066-07-03 00:00:00	male	\N	Nepali	Buddhist	\N	\N	\N	2025-07-17 00:00:00	2025-07-17 00:00:00	\N	\N	2082-2083	85aae11f-5e0f-4b5f-9faf-b3b94392ae70	\N	583e9044-5dd7-47ff-bcc0-2f29faf4dc20	ACTIVE	\N	{}	{}	Kalpana Gurung	9863899187	Mother	\N	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:18:55.16	2026-09-15 02:18:55.16	OTHER	Nepali	NONE	f	NONE	\N	Taplejung	Pathivara yangwarak	2	80665ddd-74c4-48f7-91d0-975366c42f9a
3e1ef417-5772-4245-85ed-f6c50a82a714	61c69497-182d-43fe-9f2e-94fecce8c6f3	GM_87	7	2065-03-22 00:00:00	female	A+	Nepali	\N	\N	\N	\N	2025-07-17 00:00:00	2025-07-17 00:00:00	\N	\N	2082-2083	85aae11f-5e0f-4b5f-9faf-b3b94392ae70	\N	583e9044-5dd7-47ff-bcc0-2f29faf4dc20	ACTIVE	\N	{}	{}	Bishal Shrestha	\N	\N	\N	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:18:55.317	2026-09-15 02:18:55.317	OTHER	Nepali	NONE	f	NONE	\N	ILAM	Deumai	6	80665ddd-74c4-48f7-91d0-975366c42f9a
e00a9c60-7d26-492a-9028-9520e3c124d6	3bfda32a-ab7f-41f0-8c3f-b6ac075e4ecb	GM_88	8	2063-01-16 00:00:00	female	\N	Nepali	\N	\N	\N	\N	2025-07-17 00:00:00	2025-07-17 00:00:00	\N	\N	2082-2083	85aae11f-5e0f-4b5f-9faf-b3b94392ae70	\N	583e9044-5dd7-47ff-bcc0-2f29faf4dc20	ACTIVE	\N	{}	{}	Sunita Prasai	\N	\N	\N	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:18:55.462	2026-09-15 02:18:55.462	OTHER	Nepali	NONE	f	NONE	\N	JHAPA	Kankai	5	80665ddd-74c4-48f7-91d0-975366c42f9a
76a01650-3fd6-42da-9e2d-be9513340b80	938e29a5-43b2-4819-9b7d-b991ea317fd3	GM_89	9	2062-06-12 00:00:00	male	A+	Nepali	\N	\N	\N	\N	2025-07-17 00:00:00	2025-07-17 00:00:00	\N	\N	2082-2083	85aae11f-5e0f-4b5f-9faf-b3b94392ae70	\N	583e9044-5dd7-47ff-bcc0-2f29faf4dc20	ACTIVE	\N	{}	{}	\N	\N	\N	\N	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:18:55.622	2026-09-15 02:18:55.622	OTHER	Nepali	NONE	f	NONE	\N	JHAPA	Barhadashi	3	80665ddd-74c4-48f7-91d0-975366c42f9a
ff456191-fc3e-4a0c-bce5-ed8d12c0cf8f	c771a644-18a7-4a7a-a2ef-d0d568f3695e	GM_90	10	2036-08-23 00:00:00	male	O+	Nepali	\N	\N	\N	\N	2025-07-17 00:00:00	2025-07-17 00:00:00	\N	\N	2082-2083	85aae11f-5e0f-4b5f-9faf-b3b94392ae70	\N	583e9044-5dd7-47ff-bcc0-2f29faf4dc20	ACTIVE	\N	{}	{}	\N	\N	\N	\N	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:18:55.781	2026-09-15 02:18:55.781	OTHER	Nepali	NONE	f	NONE	\N	DHANUSHA	Janakpur	8	80665ddd-74c4-48f7-91d0-975366c42f9a
6ccfc273-7614-4340-82ea-bfa92561d494	fd30d615-a155-4f11-9def-3fece4eaf3f1	GM_91	11	2062-03-31 00:00:00	female	A+	Nepali	\N	\N	\N	\N	2025-07-17 00:00:00	2025-07-17 00:00:00	\N	\N	2082-2083	85aae11f-5e0f-4b5f-9faf-b3b94392ae70	\N	583e9044-5dd7-47ff-bcc0-2f29faf4dc20	ACTIVE	\N	{}	{}	Sumitra Rai	9816984431	Mother	\N	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:18:55.923	2026-09-15 02:18:55.923	OTHER	Nepali	NONE	f	NONE	\N	ILAM	Ilam	2	80665ddd-74c4-48f7-91d0-975366c42f9a
ab17fcb0-acbf-4db3-945a-cacbe9bacae6	3bbd6a33-4c68-47d4-a393-27f7340e4acd	GM_92	12	2064-04-15 00:00:00	male	\N	Nepali	\N	\N	\N	\N	2025-07-17 00:00:00	2025-07-17 00:00:00	\N	\N	2082-2083	85aae11f-5e0f-4b5f-9faf-b3b94392ae70	\N	583e9044-5dd7-47ff-bcc0-2f29faf4dc20	ACTIVE	\N	{}	{}	Suyog Rai	9815931551	Brother	\N	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:18:56.13	2026-09-15 02:18:56.13	OTHER	Nepali	NONE	f	NONE	\N	ILAM	Ilam	2	80665ddd-74c4-48f7-91d0-975366c42f9a
c2d6de97-20c8-47b4-a67c-ee6cf5fa6e56	196ae484-6e95-43ff-98db-b19cc50714cb	GM_93	13	2064-10-06 00:00:00	female	\N	Nepali	\N	\N	\N	\N	2025-07-17 00:00:00	2025-07-17 00:00:00	\N	\N	2082-2083	85aae11f-5e0f-4b5f-9faf-b3b94392ae70	\N	583e9044-5dd7-47ff-bcc0-2f29faf4dc20	ACTIVE	\N	{}	{}	Sharada Adhikari	9862658632	Brother	\N	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:18:56.278	2026-09-15 02:18:56.278	OTHER	Nepali	NONE	f	NONE	\N	TAPLEJUNG	Mikwakhola	3	80665ddd-74c4-48f7-91d0-975366c42f9a
cb0d831a-9fda-4642-a343-24cc887d7636	a8555472-1392-4c33-864e-74856e147c07	GM_94	14	2062-07-12 00:00:00	male	\N	Nepali	\N	\N	\N	\N	2025-07-17 00:00:00	2025-07-17 00:00:00	\N	\N	2082-2083	85aae11f-5e0f-4b5f-9faf-b3b94392ae70	\N	583e9044-5dd7-47ff-bcc0-2f29faf4dc20	ACTIVE	\N	{}	{}	Chandra Kumar Rai	9815036723	Mother	\N	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:18:56.43	2026-09-15 02:18:56.43	OTHER	Nepali	NONE	f	NONE	\N	TAPLEJUNG	Pathibhara Yangwarak	5	80665ddd-74c4-48f7-91d0-975366c42f9a
df29949d-f4ea-496b-b490-ce3a65c9063d	df330851-5b75-48fc-a986-6a1fe6f3b064	GM_95	15	2063-07-01 00:00:00	female	B+	Nepali	Hindu	\N	\N	\N	2025-07-17 00:00:00	2025-07-17 00:00:00	\N	\N	2082-2083	85aae11f-5e0f-4b5f-9faf-b3b94392ae70	\N	583e9044-5dd7-47ff-bcc0-2f29faf4dc20	ACTIVE	\N	{}	{}	\N	9824080420	Mother	\N	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:18:56.582	2026-09-15 02:18:56.582	JANAJATI	Nepali	NONE	f	NONE	\N	Jhapa	Bahradashi	3	80665ddd-74c4-48f7-91d0-975366c42f9a
63b307ee-6c93-46fb-bde2-fb6530e3682b	b2545600-f212-403b-8929-23d76de07461	GM_96	16	2063-07-15 00:00:00	female	\N	Nepali	\N	\N	\N	\N	2025-07-17 00:00:00	2025-07-17 00:00:00	\N	\N	2082-2083	85aae11f-5e0f-4b5f-9faf-b3b94392ae70	\N	583e9044-5dd7-47ff-bcc0-2f29faf4dc20	ACTIVE	\N	{}	{}	Sita Devi Shah	9821784103	Mother	\N	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:18:56.737	2026-09-15 02:18:56.737	OTHER	Nepali	NONE	f	NONE	\N	SIRAHA	siraha	19	80665ddd-74c4-48f7-91d0-975366c42f9a
83149643-6497-46ff-88dc-1bf128208dbf	3df6439e-b3fa-439a-b301-23492a018c5f	GM_97	17	2061-10-05 00:00:00	female	\N	Nepali	\N	\N	\N	\N	2025-07-17 00:00:00	2025-07-17 00:00:00	\N	\N	2082-2083	85aae11f-5e0f-4b5f-9faf-b3b94392ae70	\N	583e9044-5dd7-47ff-bcc0-2f29faf4dc20	ACTIVE	\N	{}	{}	Maheshlal Rajbnashi	9817907067	Father	\N	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:18:56.904	2026-09-15 02:18:56.904	OTHER	Nepali	NONE	f	NONE	\N	JHAPA	Kachankawal	1	80665ddd-74c4-48f7-91d0-975366c42f9a
971c0438-8830-41ee-8fb8-ac5a397845f0	662d275c-99e8-4616-a3bc-fe34c09a52f3	GM_98	18	2052-07-22 00:00:00	male	B+	Nepali	Christian	\N	\N	\N	2025-07-17 00:00:00	2025-07-17 00:00:00	\N	\N	2082-2083	85aae11f-5e0f-4b5f-9faf-b3b94392ae70	\N	583e9044-5dd7-47ff-bcc0-2f29faf4dc20	ACTIVE	\N	{}	{}	Purna Laheri	9804825395	Father	\N	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:18:57.065	2026-09-15 02:18:57.065	MUSLIM	Nepali	NONE	f	NONE	\N	JHAPA	Buddhasanti	3	80665ddd-74c4-48f7-91d0-975366c42f9a
1cfe9092-acdf-4aaf-9282-1e2bce32c47e	652895cb-64c6-4a72-8f3a-71d8bccb75c0	GM_99	19	2063-02-25 00:00:00	female	\N	Nepali	\N	\N	\N	\N	2025-07-17 00:00:00	2025-07-17 00:00:00	\N	\N	2082-2083	85aae11f-5e0f-4b5f-9faf-b3b94392ae70	\N	583e9044-5dd7-47ff-bcc0-2f29faf4dc20	ACTIVE	\N	{}	{}	Binu Poudel	9842713976	Mother	\N	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:18:57.219	2026-09-15 02:18:57.219	OTHER	Nepali	NONE	f	NONE	\N	JHAPA	Birtamod	5	80665ddd-74c4-48f7-91d0-975366c42f9a
00a4f7ca-d032-4c24-9990-b4c43805e5b5	f7dc6a04-c802-4a43-aa3e-77a500cd8a31	GM_100	20	2064-12-18 00:00:00	female	\N	Nepali	\N	\N	\N	\N	2025-07-17 00:00:00	2025-07-17 00:00:00	\N	\N	2082-2083	85aae11f-5e0f-4b5f-9faf-b3b94392ae70	\N	583e9044-5dd7-47ff-bcc0-2f29faf4dc20	ACTIVE	\N	{}	{}	Indira Poudel	9817980700	Mother	\N	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:18:57.381	2026-09-15 02:18:57.381	OTHER	Nepali	NONE	f	NONE	\N	JHAPA	Birtamod	1	80665ddd-74c4-48f7-91d0-975366c42f9a
3bad649a-0d1d-4508-8ace-c135d96f200b	814917b8-e134-4a3b-8bd8-f4e99194d431	GM_101	21	2062-03-03 00:00:00	female	\N	Nepali	\N	\N	\N	\N	2025-07-17 00:00:00	2025-07-17 00:00:00	\N	\N	2082-2083	85aae11f-5e0f-4b5f-9faf-b3b94392ae70	\N	583e9044-5dd7-47ff-bcc0-2f29faf4dc20	ACTIVE	\N	{}	{}	Saraswati Rajbnashi	9815938836	Mother	\N	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:18:57.616	2026-09-15 02:18:57.616	OTHER	Nepali	NONE	f	NONE	\N	JHAPA	Barhadashi	5	80665ddd-74c4-48f7-91d0-975366c42f9a
9a76c97c-fa4d-4613-96c9-619cc0a91956	4c31cbd0-c3d1-4c5e-a1e0-e6358d251d99	GM_102	22	2067-03-18 00:00:00	female	B-	Nepali	\N	\N	\N	\N	2025-07-17 00:00:00	2025-07-17 00:00:00	\N	\N	2082-2083	85aae11f-5e0f-4b5f-9faf-b3b94392ae70	\N	583e9044-5dd7-47ff-bcc0-2f29faf4dc20	ACTIVE	\N	{}	{}	Ranjana Chamlagai	9843942389	Sister	\N	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:18:57.766	2026-09-15 02:18:57.766	OTHER	Nepali	NONE	f	NONE	\N	JHAPA	Buddhashanti	5	80665ddd-74c4-48f7-91d0-975366c42f9a
c5b9fb73-ab8d-4904-8000-bd893ef12226	aac78af2-16cf-4848-b505-b46eda9a39f5	GM_103	23	2065-04-24 00:00:00	female	A+	Nepali	\N	\N	\N	\N	2025-07-17 00:00:00	2025-07-17 00:00:00	\N	\N	2082-2083	85aae11f-5e0f-4b5f-9faf-b3b94392ae70	\N	583e9044-5dd7-47ff-bcc0-2f29faf4dc20	ACTIVE	\N	{}	{}	Man Maya Tamang	9847261503	Mother	\N	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:18:57.933	2026-09-15 02:18:57.933	OTHER	Nepali	NONE	f	NONE	\N	TAPLEJUNG	Phungling	5	80665ddd-74c4-48f7-91d0-975366c42f9a
b4bf47cd-b49b-4729-aa4d-97cb23adc1c7	3cf7a8f3-303c-47a6-a0b2-d68dbf7528f8	GM_104	24	2065-10-28 00:00:00	female	\N	Nepali	\N	\N	\N	\N	2025-07-17 00:00:00	2025-07-17 00:00:00	\N	\N	2082-2083	85aae11f-5e0f-4b5f-9faf-b3b94392ae70	\N	583e9044-5dd7-47ff-bcc0-2f29faf4dc20	ACTIVE	\N	{}	{}	Tulasha Bhattarai	980471408	Mother	\N	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:18:58.094	2026-09-15 02:18:58.094	OTHER	Nepali	NONE	f	NONE	\N	TAPLEJUNG	Sirijangha	4	80665ddd-74c4-48f7-91d0-975366c42f9a
f9309d3f-8050-41a7-8c8a-ac2bb6742ebd	89847d9d-7d0a-4ace-932e-2e23305685d7	GM_105	25	2065-12-20 00:00:00	female	\N	Nepali	\N	\N	\N	\N	2025-07-17 00:00:00	2025-07-17 00:00:00	\N	\N	2082-2083	85aae11f-5e0f-4b5f-9faf-b3b94392ae70	\N	583e9044-5dd7-47ff-bcc0-2f29faf4dc20	ACTIVE	\N	{}	{}	Chandra Niraula	9842642511	Father	\N	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:18:58.247	2026-09-15 02:18:58.247	OTHER	Nepali	NONE	f	NONE	\N	TAPLEJUNG	Phungling	4	80665ddd-74c4-48f7-91d0-975366c42f9a
683562c2-9900-4211-b5c0-469e6a409208	e38d2044-2021-4da5-97f7-772653a8c294	GM_106	26	2065-05-20 00:00:00	male	B+	Nepali	\N	\N	\N	\N	2025-07-17 00:00:00	2025-07-17 00:00:00	\N	\N	2082-2083	85aae11f-5e0f-4b5f-9faf-b3b94392ae70	\N	583e9044-5dd7-47ff-bcc0-2f29faf4dc20	ACTIVE	\N	{}	{}	Til Bahadur Bayalkoti	9741760540	Father	\N	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:18:58.394	2026-09-15 02:18:58.394	OTHER	Nepali	NONE	f	NONE	\N	JHAPA	Arjundhara	6	80665ddd-74c4-48f7-91d0-975366c42f9a
121bb3f6-a04a-4237-8d53-7dcca9ac0e25	d33f4f24-2333-4bf4-921b-a91dc82bf8f8	GM_107	27	2066-12-06 00:00:00	male	O+	Nepali	\N	\N	\N	\N	2025-07-17 00:00:00	2025-07-17 00:00:00	\N	\N	2082-2083	85aae11f-5e0f-4b5f-9faf-b3b94392ae70	\N	583e9044-5dd7-47ff-bcc0-2f29faf4dc20	ACTIVE	\N	{}	{}	Sangita Limbu	9701562627	Aunty	\N	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:18:58.554	2026-09-15 02:18:58.554	OTHER	Nepali	NONE	f	NONE	\N	ILAM	Mahamai	6	80665ddd-74c4-48f7-91d0-975366c42f9a
2316dc37-dc4c-4e64-8a8f-85cf3fb1ec68	7e453c9e-051e-44fb-bea6-dc4df96d90f6	GM_108	28	2064-03-18 00:00:00	female	\N	Nepali	\N	\N	\N	\N	2025-07-17 00:00:00	2025-07-17 00:00:00	\N	\N	2082-2083	85aae11f-5e0f-4b5f-9faf-b3b94392ae70	\N	583e9044-5dd7-47ff-bcc0-2f29faf4dc20	ACTIVE	\N	{}	{}	Deudhan Rai	9863677678	Father	\N	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:18:58.713	2026-09-15 02:18:58.713	OTHER	Nepali	NONE	f	NONE	\N	ILAM	Mai	6	80665ddd-74c4-48f7-91d0-975366c42f9a
ef12ac6b-f36e-40cc-b06d-c972b66b4825	6b58784b-bede-4771-bdaa-6f8fc276280a	GM_109	29	2063-05-05 00:00:00	male	A+	Nepali	\N	\N	\N	\N	2025-07-17 00:00:00	2025-07-17 00:00:00	\N	\N	2082-2083	85aae11f-5e0f-4b5f-9faf-b3b94392ae70	\N	583e9044-5dd7-47ff-bcc0-2f29faf4dc20	ACTIVE	\N	{}	{}	Purna Kumar Limbu	9817038147	Father	\N	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:18:58.858	2026-09-15 02:18:58.858	OTHER	Nepali	NONE	f	NONE	\N	JHAPA	Shivasatakshi	3	80665ddd-74c4-48f7-91d0-975366c42f9a
dfe6fdf7-aa53-4c7a-b594-b726d699760e	5e497953-aa8d-476d-b055-b08f4b5cf4ef	GM_110	30	2064-10-28 00:00:00	female	A+	Nepali	\N	\N	\N	\N	2025-07-17 00:00:00	2025-07-17 00:00:00	\N	\N	2082-2083	85aae11f-5e0f-4b5f-9faf-b3b94392ae70	\N	583e9044-5dd7-47ff-bcc0-2f29faf4dc20	ACTIVE	\N	{}	{}	Renu Shrestha	9861991624	Mother	\N	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:18:59.035	2026-09-15 02:18:59.035	OTHER	Nepali	NONE	f	NONE	\N	JHAPA	Buddhashanti	5	80665ddd-74c4-48f7-91d0-975366c42f9a
f8ef7d6a-d8e0-4854-97a1-bb4eeaf3c60a	dfb57a6c-792f-4c5a-91fe-39f306ee4df3	GM_111	31	2063-08-27 00:00:00	female	O+	Nepali	\N	\N	\N	\N	2025-07-17 00:00:00	2025-07-17 00:00:00	\N	\N	2082-2083	85aae11f-5e0f-4b5f-9faf-b3b94392ae70	\N	583e9044-5dd7-47ff-bcc0-2f29faf4dc20	ACTIVE	\N	{}	{}	Renuka Tamang	9806066385	Mother	\N	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:18:59.19	2026-09-15 02:18:59.19	OTHER	Nepali	NONE	f	NONE	\N	JHAPA	Arjundhara	1	80665ddd-74c4-48f7-91d0-975366c42f9a
e09faa58-aeba-4e64-9a9c-7651125cda7d	642e5ad2-9f52-4be9-8fec-fb0932996f77	GM_112	32	2064-02-28 00:00:00	female	\N	Nepali	\N	\N	\N	\N	2025-07-17 00:00:00	2025-07-17 00:00:00	\N	\N	2082-2083	85aae11f-5e0f-4b5f-9faf-b3b94392ae70	\N	583e9044-5dd7-47ff-bcc0-2f29faf4dc20	ACTIVE	\N	{}	{}	Shyam Niroula	9842625085	Father	\N	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:18:59.341	2026-09-15 02:18:59.341	OTHER	Nepali	NONE	f	NONE	\N	JHAPA	Buddhashanti	2	80665ddd-74c4-48f7-91d0-975366c42f9a
8b3ca99b-a5e4-434b-9960-e763ee032207	c56239df-e3b8-43ba-8ccf-99b9515246a8	GM_113	33	2064-10-26 00:00:00	female	\N	Nepali	\N	\N	\N	\N	2025-07-17 00:00:00	2025-07-17 00:00:00	\N	\N	2082-2083	85aae11f-5e0f-4b5f-9faf-b3b94392ae70	\N	583e9044-5dd7-47ff-bcc0-2f29faf4dc20	ACTIVE	\N	{}	{}	Nirmal Baral	9842676291	Father	\N	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:18:59.492	2026-09-15 02:18:59.492	OTHER	Nepali	NONE	f	NONE	\N	JHAPA	Arjundhara	6	80665ddd-74c4-48f7-91d0-975366c42f9a
12b80bba-3873-4ca2-93d9-53aa2adf1e52	2f016e15-10cd-4018-9391-4fa30dc29e33	GM_114	34	2067-09-03 00:00:00	female	\N	Nepali	\N	\N	\N	\N	2025-07-17 00:00:00	2025-07-17 00:00:00	\N	\N	2082-2083	85aae11f-5e0f-4b5f-9faf-b3b94392ae70	\N	583e9044-5dd7-47ff-bcc0-2f29faf4dc20	ACTIVE	\N	{}	{}	Laxu Rai	9816985234	Father	\N	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:18:59.637	2026-09-15 02:18:59.637	OTHER	Nepali	NONE	f	NONE	\N	JHAPA	Kankai	7	80665ddd-74c4-48f7-91d0-975366c42f9a
260f7a49-e6f2-4ae0-91b5-a6f8ed70f5f3	c7942b13-0314-44f9-b971-118b18f08bf4	GM_115	35	2062-06-20 00:00:00	female	B+	Nepali	\N	\N	\N	\N	2025-07-17 00:00:00	2025-07-17 00:00:00	\N	\N	2082-2083	85aae11f-5e0f-4b5f-9faf-b3b94392ae70	\N	583e9044-5dd7-47ff-bcc0-2f29faf4dc20	ACTIVE	\N	{}	{}	Bishal Rai	9844652368	Father	\N	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:18:59.792	2026-09-15 02:18:59.792	OTHER	Nepali	NONE	f	NONE	\N	TAPLEJUNG	Phaktanglung	4	80665ddd-74c4-48f7-91d0-975366c42f9a
e2e652ce-cdb8-4491-b49f-e0bcc9711dd6	46039279-2298-4fa0-9009-5edcc143e9b9	GM_116	36	2063-01-05 00:00:00	male	\N	Nepali	\N	\N	\N	\N	2025-07-17 00:00:00	2025-07-17 00:00:00	\N	\N	2082-2083	85aae11f-5e0f-4b5f-9faf-b3b94392ae70	\N	583e9044-5dd7-47ff-bcc0-2f29faf4dc20	ACTIVE	\N	{}	{}	Sita Gautam	9762603973	Mother	\N	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:18:59.978	2026-09-15 02:18:59.978	OTHER	Nepali	NONE	f	NONE	\N	JHAPA	Buddhashanti	1	80665ddd-74c4-48f7-91d0-975366c42f9a
5d89363f-97f4-4927-8613-7bbea08da3d0	b62fc0dc-1fa0-4984-849f-19c53c8f9890	GM_117	37	2065-08-14 00:00:00	male	\N	Nepali	\N	\N	\N	\N	2025-07-17 00:00:00	2025-07-17 00:00:00	\N	\N	2082-2083	85aae11f-5e0f-4b5f-9faf-b3b94392ae70	\N	583e9044-5dd7-47ff-bcc0-2f29faf4dc20	ACTIVE	\N	{}	{}	Surendra Rai	9862659594	Father	\N	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:00.13	2026-09-15 02:19:00.13	OTHER	Nepali	NONE	f	NONE	\N	TAPLEJUNG	Yamphudin	\N	80665ddd-74c4-48f7-91d0-975366c42f9a
0ec47612-d4b8-4f01-bf16-e6b018f54882	4794b020-ce61-48a4-8c6f-742057ef6c94	GM_118	38	2064-06-08 00:00:00	female	\N	Nepali	\N	\N	\N	\N	2025-07-17 00:00:00	2025-07-17 00:00:00	\N	\N	2082-2083	85aae11f-5e0f-4b5f-9faf-b3b94392ae70	\N	583e9044-5dd7-47ff-bcc0-2f29faf4dc20	ACTIVE	\N	{}	{}	Sarita Dhunagana	9825916189	Mother	\N	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:00.292	2026-09-15 02:19:00.292	OTHER	Nepali	NONE	f	NONE	\N	ILAM	Phakphokthum	2	80665ddd-74c4-48f7-91d0-975366c42f9a
22e17581-7048-4ffe-b16e-015dbd359f4f	3278eefb-9cbc-4e53-80d6-7947a6593cbf	GM_119	39	2066-08-04 00:00:00	female	A+	Nepali	\N	\N	\N	\N	2025-07-17 00:00:00	2025-07-17 00:00:00	\N	\N	2082-2083	85aae11f-5e0f-4b5f-9faf-b3b94392ae70	\N	583e9044-5dd7-47ff-bcc0-2f29faf4dc20	ACTIVE	\N	{}	{}	Radhika Rajbanshi	9815000218	Mother	\N	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:00.454	2026-09-15 02:19:00.454	OTHER	Nepali	NONE	f	NONE	\N	JHAPA	Barhadashi	3	80665ddd-74c4-48f7-91d0-975366c42f9a
3869d69f-1c04-42a3-827a-371d3ec6e21c	a11a61c9-9773-4971-8f53-084df10b9325	GM_120	40	2064-07-26 00:00:00	male	\N	Nepali	\N	\N	\N	\N	2025-07-17 00:00:00	2025-07-17 00:00:00	\N	\N	2082-2083	85aae11f-5e0f-4b5f-9faf-b3b94392ae70	\N	583e9044-5dd7-47ff-bcc0-2f29faf4dc20	ACTIVE	\N	{}	{}	Nira Shrestha	9741763767	Mother	\N	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:00.616	2026-09-15 02:19:00.616	OTHER	Nepali	NONE	f	NONE	\N	JHAPA	Buddhashanti	1	80665ddd-74c4-48f7-91d0-975366c42f9a
ddd3204c-d82d-4165-9452-b07fcbc68cd1	3af96716-5e45-4740-be9e-51b5ee5db2e0	GM_121	13	2064-04-17 00:00:00	female	O+	Nepali	Hindu	\N	\N	\N	2026-07-17 00:00:00	2026-07-17 00:00:00	\N	\N	2083-2084	b4ae94fe-847e-4cb3-8633-4bd8c85c1a74	\N	bc12992d-51ef-4246-bd3c-8c85770dfa5b	ACTIVE	\N	{}	{}	Pabitra Adhikari	9814037231	Mother	\N	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:00.776	2026-09-15 02:19:00.776	BRAHMIN_CHHETRI	Nepali	NONE	f	NONE	\N	Jhapa	Buddhashanti	2	80665ddd-74c4-48f7-91d0-975366c42f9a
5a635f95-992a-4549-94e7-b437023add7f	a56f04a6-5b65-4254-9bef-dfea80be8f3b	GM_122	23	2067-03-09 00:00:00	female	B+	Nepali	Hindu	\N	\N	\N	2026-07-17 00:00:00	2026-07-17 00:00:00	\N	\N	2083-2084	b4ae94fe-847e-4cb3-8633-4bd8c85c1a74	\N	bc12992d-51ef-4246-bd3c-8c85770dfa5b	ACTIVE	\N	{}	{}	Hima devi katuwal	9814997426	Mother	\N	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:00.922	2026-09-15 02:19:00.922	BRAHMIN_CHHETRI	Nepali	NONE	f	NONE	\N	Morang	Budhiganga	7	80665ddd-74c4-48f7-91d0-975366c42f9a
a9528e82-2d5a-4e61-ba5c-0511b1e225af	62a84a92-0836-4870-a1e0-c6f7c2373fb9	GM_123	32	2058-10-05 00:00:00	male	O+	Nepali	Islam	\N	\N	\N	2026-07-17 00:00:00	2026-07-17 00:00:00	\N	\N	2083-2084	b4ae94fe-847e-4cb3-8633-4bd8c85c1a74	\N	bc12992d-51ef-4246-bd3c-8c85770dfa5b	ACTIVE	\N	{}	{}	Jar Ali Miya	9804926190	Father	\N	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:01.075	2026-09-15 02:19:01.075	MUSLIM	Urdu	NONE	f	NONE	\N	Jhapa	Jhapa	1	80665ddd-74c4-48f7-91d0-975366c42f9a
f0194e4f-6f61-4aa0-bbe2-65dc8ca8660f	4a707335-eba3-4810-ab00-a3b62951dd45	GM_124	12	2002-07-12 00:00:00	female	O-	Nepali	Hindu	\N	\N	\N	2026-07-17 00:00:00	2026-07-17 00:00:00	\N	\N	2083-2084	b4ae94fe-847e-4cb3-8633-4bd8c85c1a74	\N	bc12992d-51ef-4246-bd3c-8c85770dfa5b	ACTIVE	\N	{}	{}	Rudra kumar chapagain	9842745323	Father	\N	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:01.237	2026-09-15 02:19:01.237	BRAHMIN_CHHETRI	Nepali	NONE	f	NONE	\N	Jhapa	Budhashanti	7	80665ddd-74c4-48f7-91d0-975366c42f9a
88c50cc5-9ee6-4a7a-8146-df8c1344e39c	46c819df-f5e5-4582-bdc6-d42acea955be	GM_125	8	2009-12-26 00:00:00	female	AB+	Nepali	Kirat	\N	\N	\N	2026-07-17 00:00:00	2026-07-17 00:00:00	\N	\N	2083-2084	b4ae94fe-847e-4cb3-8633-4bd8c85c1a74	\N	bc12992d-51ef-4246-bd3c-8c85770dfa5b	ACTIVE	\N	{}	{}	\N	9817934962	Mother	\N	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:01.391	2026-09-15 02:19:01.391	JANAJATI	Nepali	NONE	f	NONE	\N	jhapa	Haldibari	1	80665ddd-74c4-48f7-91d0-975366c42f9a
fb6a3c7c-877b-4ba4-ad94-9fae0caf1dfe	72a70d8e-cbc7-489d-85d8-4342d88382e2	GM_126	36	2065-04-04 00:00:00	female	AB+	Nepali	Hindu	\N	\N	\N	2026-07-17 00:00:00	2026-07-17 00:00:00	\N	\N	2083-2084	b4ae94fe-847e-4cb3-8633-4bd8c85c1a74	\N	bc12992d-51ef-4246-bd3c-8c85770dfa5b	ACTIVE	\N	{}	{}	Krishna pradhan	9860283665	Mother	\N	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:01.546	2026-09-15 02:19:01.546	JANAJATI	Nepali	NONE	f	NONE	\N	Ilam	\N	3	80665ddd-74c4-48f7-91d0-975366c42f9a
70b2af0e-977a-4f25-a29e-cad938905fef	ca9a1905-0940-499c-a605-402727e4d8f8	GM_127	28	2068-08-15 00:00:00	male	\N	Nepali	Hindu	\N	\N	\N	2026-07-17 00:00:00	2026-07-17 00:00:00	\N	\N	2083-2084	b4ae94fe-847e-4cb3-8633-4bd8c85c1a74	\N	bc12992d-51ef-4246-bd3c-8c85770dfa5b	ACTIVE	\N	{}	{}	Parsuram pokhrel	9807773318	Father	\N	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:01.705	2026-09-15 02:19:01.705	BRAHMIN_CHHETRI	Nepali	NONE	f	NONE	\N	Jhapa	Kankai	3	80665ddd-74c4-48f7-91d0-975366c42f9a
379e06aa-2e03-4411-91c8-e342401d596c	24b26ebd-8e74-4230-845b-3385c0088165	GM_128	35	2082-10-20 00:00:00	male	B+	Nepali	Islam	\N	\N	\N	2026-07-17 00:00:00	2026-07-17 00:00:00	\N	\N	2083-2084	b4ae94fe-847e-4cb3-8633-4bd8c85c1a74	\N	bc12992d-51ef-4246-bd3c-8c85770dfa5b	ACTIVE	\N	{}	{}	\N	9815998932	Father	\N	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:01.892	2026-09-15 02:19:01.892	MUSLIM	Nepali	NONE	f	NONE	\N	Jhapa	Jhapa	5	80665ddd-74c4-48f7-91d0-975366c42f9a
c61ae3fb-b9a2-4eb3-86a0-8fd2ff199ddf	aca439a7-1160-4c6d-a16f-07e7a42f3c41	GM_129	10	2067-02-20 00:00:00	male	\N	Nepali	Hindu	\N	\N	\N	2026-07-17 00:00:00	2026-07-17 00:00:00	\N	\N	2083-2084	b4ae94fe-847e-4cb3-8633-4bd8c85c1a74	\N	bc12992d-51ef-4246-bd3c-8c85770dfa5b	ACTIVE	\N	{}	{}	Mausami mabo	9824932126	Siblings	\N	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:02.055	2026-09-15 02:19:02.055	OTHER	Nepali	NONE	f	NONE	\N	Pachthar	Yangwarak	4	80665ddd-74c4-48f7-91d0-975366c42f9a
7c588a78-f807-4235-aafb-a85135fccc74	b8934bbb-2fe3-4ec0-8650-075cb7afa3bc	GM_130	29	2058-06-15 00:00:00	male	O+	Nepali	Hindu	\N	\N	\N	2026-07-17 00:00:00	2026-07-17 00:00:00	\N	\N	2083-2084	b4ae94fe-847e-4cb3-8633-4bd8c85c1a74	\N	bc12992d-51ef-4246-bd3c-8c85770dfa5b	ACTIVE	\N	{}	{}	Diksha Guragain	9816060509	Wife	\N	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:02.221	2026-09-15 02:19:02.221	BRAHMIN_CHHETRI	Nepali	NONE	f	NONE	\N	Jhapa	Birtamode	3	80665ddd-74c4-48f7-91d0-975366c42f9a
b1c41410-d181-4803-9a58-61a99e1141ec	1cb86c03-b060-44e6-ad78-a3c1b59f6b52	GM_131	6	2066-12-30 00:00:00	male	B+	Nepali	Buddhist	\N	\N	\N	2026-07-17 00:00:00	2026-07-17 00:00:00	\N	\N	2083-2084	b4ae94fe-847e-4cb3-8633-4bd8c85c1a74	\N	bc12992d-51ef-4246-bd3c-8c85770dfa5b	ACTIVE	\N	{}	{}	Narmit Lapcha	9763526100	Didi	\N	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:02.376	2026-09-15 02:19:02.376	JANAJATI	Nepali	NONE	f	NONE	\N	Ilam	Rong	2	80665ddd-74c4-48f7-91d0-975366c42f9a
29de8976-cc70-414d-808f-dd0f5a864b30	b10f34ea-f58f-466c-9828-59d458f46f8c	GM_132	27	2006-06-07 00:00:00	female	\N	Nepali	Hindu	\N	\N	\N	2026-07-17 00:00:00	2026-07-17 00:00:00	\N	\N	2083-2084	b4ae94fe-847e-4cb3-8633-4bd8c85c1a74	\N	bc12992d-51ef-4246-bd3c-8c85770dfa5b	ACTIVE	\N	{}	{}	Bhim Khatiwada	9749226953	Father	\N	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:02.532	2026-09-15 02:19:02.532	BRAHMIN_CHHETRI	Nepali	NONE	f	NONE	\N	Jhapa	Buddhashanti	3	80665ddd-74c4-48f7-91d0-975366c42f9a
445e8310-2984-4710-9e4f-2eaa2ef6e7ff	60ad8d7a-7819-441a-8397-9b290dc57631	GM_133	15	2006-10-02 00:00:00	female	B+	Nepali	Hindu	\N	\N	\N	2026-07-17 00:00:00	2026-07-17 00:00:00	\N	\N	2083-2084	b4ae94fe-847e-4cb3-8633-4bd8c85c1a74	\N	bc12992d-51ef-4246-bd3c-8c85770dfa5b	ACTIVE	\N	{}	{}	Surya Narayan rajbanshi	9824926973	Father	\N	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:02.689	2026-09-15 02:19:02.689	BRAHMIN_CHHETRI	Nepali	NONE	f	NONE	\N	Jhapa	Kachankawal	7	80665ddd-74c4-48f7-91d0-975366c42f9a
d016d34c-27f4-4000-ad38-2d27407035e2	4e43e759-5f81-4be1-ac3c-4372e811cb9e	GM_135	5	2005-07-25 00:00:00	female	AB+	Nepali	Buddhist	\N	\N	\N	2026-07-17 00:00:00	2026-07-17 00:00:00	\N	\N	2083-2084	b4ae94fe-847e-4cb3-8633-4bd8c85c1a74	\N	bc12992d-51ef-4246-bd3c-8c85770dfa5b	ACTIVE	\N	{}	{}	Priya Raj Tamang	9815984753	Father	\N	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:02.99	2026-09-15 02:19:02.99	JANAJATI	Nepali	NONE	f	NONE	\N	Jhapa	BuddhaShanti	4	80665ddd-74c4-48f7-91d0-975366c42f9a
79c0381c-2361-488a-bd73-cd9a2d0cba28	e46b74c6-95e6-4113-9378-95428902a7b4	GM_136	34	2009-10-27 00:00:00	female	\N	Nepali	Hindu	\N	\N	\N	2026-07-17 00:00:00	2026-07-17 00:00:00	\N	\N	2083-2084	b4ae94fe-847e-4cb3-8633-4bd8c85c1a74	\N	bc12992d-51ef-4246-bd3c-8c85770dfa5b	ACTIVE	\N	{}	{}	Mayadevi Shahi	9869989046	Mummy	\N	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:03.144	2026-09-15 02:19:03.144	BRAHMIN_CHHETRI	Nepali	NONE	f	NONE	\N	Humla	Chankheli	2	80665ddd-74c4-48f7-91d0-975366c42f9a
49c9ccd5-46d2-4701-87f3-97815141e340	a75dae93-04c6-4891-918b-c0f2e8bb3ffd	GM_137	11	2007-11-13 00:00:00	female	B	Nepali	Kirat	\N	\N	\N	2026-07-17 00:00:00	2026-07-17 00:00:00	\N	\N	2083-2084	b4ae94fe-847e-4cb3-8633-4bd8c85c1a74	\N	bc12992d-51ef-4246-bd3c-8c85770dfa5b	ACTIVE	\N	{}	{}	Ramala limbu	9816040982	Aunty	\N	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:03.305	2026-09-15 02:19:03.305	JANAJATI	Nepali	NONE	f	NONE	\N	Ilam	Deumai	2	80665ddd-74c4-48f7-91d0-975366c42f9a
e7424c11-0939-48a7-9ffa-8aa36c086a0e	5bb999c4-d663-4c55-ad3f-e86abbb033a4	GM_138	20	2065-07-04 00:00:00	male	B	Nepali	Hindu	\N	\N	\N	2026-07-17 00:00:00	2026-07-17 00:00:00	\N	\N	2083-2084	b4ae94fe-847e-4cb3-8633-4bd8c85c1a74	\N	bc12992d-51ef-4246-bd3c-8c85770dfa5b	ACTIVE	\N	{}	{}	Bhola yadav	9823651060	Father	\N	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:03.456	2026-09-15 02:19:03.456	OTHER	Maithili	NONE	f	NONE	\N	Shivasatashi	Shivasatashi	6	80665ddd-74c4-48f7-91d0-975366c42f9a
da00d47d-96f5-4898-bb46-7b4ed6fa2601	61c14687-6401-480d-9431-e574114159ff	GM_139	2	2067-01-17 00:00:00	female	O+	Nepali	Hindu	\N	\N	\N	2026-07-17 00:00:00	2026-07-17 00:00:00	\N	\N	2083-2084	b4ae94fe-847e-4cb3-8633-4bd8c85c1a74	\N	bc12992d-51ef-4246-bd3c-8c85770dfa5b	ACTIVE	\N	{}	{}	Ram Bali shah	9815902406	Father	\N	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:03.608	2026-09-15 02:19:03.608	OTHER	Nepali	NONE	f	NONE	\N	Jhapa	Birtamode	4	80665ddd-74c4-48f7-91d0-975366c42f9a
95204aad-72dc-4899-acfc-96979676c608	98f4d2f3-c4b6-4962-adf2-eb62778ebef2	GM_140	37	2007-06-01 00:00:00	female	O+	Nepali	Hindu	\N	\N	\N	2026-07-17 00:00:00	2026-07-17 00:00:00	\N	\N	2083-2084	b4ae94fe-847e-4cb3-8633-4bd8c85c1a74	\N	bc12992d-51ef-4246-bd3c-8c85770dfa5b	ACTIVE	\N	{}	{}	\N	9816024047	\N	\N	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:03.767	2026-09-15 02:19:03.767	BRAHMIN_CHHETRI	Nepali	NONE	f	NONE	\N	Jhapa	Dhulabari jhapa	11	80665ddd-74c4-48f7-91d0-975366c42f9a
736cfc7b-3eeb-47ee-9f6f-65a8be949ce4	9af9b249-3b96-482a-ac59-a0804a714f93	GM_141	18	2066-02-25 00:00:00	female	B	Nepali	Hindu	\N	\N	\N	2026-07-17 00:00:00	2026-07-17 00:00:00	\N	\N	2083-2084	b4ae94fe-847e-4cb3-8633-4bd8c85c1a74	\N	bc12992d-51ef-4246-bd3c-8c85770dfa5b	ACTIVE	\N	{}	{}	Gopal Rajbanshi	9828409244	\N	\N	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:03.931	2026-09-15 02:19:03.931	JANAJATI	Nepali	NONE	f	NONE	\N	Jhapa	Kachankawal	7	80665ddd-74c4-48f7-91d0-975366c42f9a
5c3ddcd5-6dd9-4691-a89a-b1c537722587	87846d1c-4ac6-4cf7-96c8-b7160e51243d	GM_142	3	2006-04-27 00:00:00	female	\N	Nepali	Hindu	\N	\N	\N	2026-07-17 00:00:00	2026-07-17 00:00:00	\N	\N	2083-2084	b4ae94fe-847e-4cb3-8633-4bd8c85c1a74	\N	bc12992d-51ef-4246-bd3c-8c85770dfa5b	ACTIVE	\N	{}	{}	Devi Prasad Gautam	9842656098	Father- Daughter	\N	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:04.094	2026-09-15 02:19:04.094	BRAHMIN_CHHETRI	Nepali	NONE	f	NONE	\N	Jhapa	Arjundhara	8	80665ddd-74c4-48f7-91d0-975366c42f9a
0288f75c-e731-47b3-8536-fd30728cf1b6	3172e1cc-1de1-41ac-830a-5f32890ab1c7	GM_143	40	2067-09-08 00:00:00	female	\N	Nepali	Buddhist	\N	\N	\N	2026-07-17 00:00:00	2026-07-17 00:00:00	\N	\N	2083-2084	b4ae94fe-847e-4cb3-8633-4bd8c85c1a74	\N	bc12992d-51ef-4246-bd3c-8c85770dfa5b	ACTIVE	\N	{}	{}	Chandra kala Gurung	9844668773	Thulomamu	\N	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:04.265	2026-09-15 02:19:04.265	JANAJATI	Nepali	NONE	f	NONE	\N	Taplejung	Municipality	8	80665ddd-74c4-48f7-91d0-975366c42f9a
e4395a43-a2f6-4608-9ea3-a2dd885b8d6c	c789c326-1d64-41e3-89a7-e4d65ba9fb28	GM_144	25	2062-01-06 00:00:00	female	O+	Nepali	Hindu	\N	\N	\N	2026-07-17 00:00:00	2026-07-17 00:00:00	\N	\N	2083-2084	b4ae94fe-847e-4cb3-8633-4bd8c85c1a74	\N	bc12992d-51ef-4246-bd3c-8c85770dfa5b	ACTIVE	\N	{}	{}	Gita Thapa	9816901552	Mother	\N	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:04.413	2026-09-15 02:19:04.413	BRAHMIN_CHHETRI	Nepali	NONE	f	NONE	\N	Jhapa	Buddhashanti	2	80665ddd-74c4-48f7-91d0-975366c42f9a
2e5ffcf5-9baf-4040-96a3-6b2dfff7945a	2c85bda1-2fbe-42d3-9ad4-3184eedb07cd	GM_145	7	2066-09-13 00:00:00	female	O+	Nepali	Hindu	\N	\N	\N	2026-07-17 00:00:00	2026-07-17 00:00:00	\N	\N	2083-2084	b4ae94fe-847e-4cb3-8633-4bd8c85c1a74	\N	bc12992d-51ef-4246-bd3c-8c85770dfa5b	ACTIVE	\N	{}	{}	\N	9817958863	\N	\N	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:04.567	2026-09-15 02:19:04.567	BRAHMIN_CHHETRI	Nepali	NONE	f	NONE	\N	Jhapa	Kankai	5	80665ddd-74c4-48f7-91d0-975366c42f9a
a74c1865-06b2-4cd7-81b6-5d9b0c685341	2dbc26ce-2f3e-4814-9cdd-b3df1ae87405	GM_146	39	2008-02-03 00:00:00	female	\N	Nepali	Kirat	\N	\N	\N	2026-07-17 00:00:00	2026-07-17 00:00:00	\N	\N	2083-2084	b4ae94fe-847e-4cb3-8633-4bd8c85c1a74	\N	bc12992d-51ef-4246-bd3c-8c85770dfa5b	ACTIVE	\N	{}	{}	Muna chemjung limbu	9806003000	Mother	\N	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:04.71	2026-09-15 02:19:04.71	JANAJATI	Nepali	NONE	f	NONE	\N	Jhapa	Buddhashanti	3	80665ddd-74c4-48f7-91d0-975366c42f9a
a1ba5de1-8c93-40cd-9a21-8ae3787fc9f0	231756cb-2eaa-4d02-9e48-2315c63d0e95	GM_147	30	2063-02-25 00:00:00	female	\N	Nepali	Hindu	\N	\N	\N	2026-07-17 00:00:00	2026-07-17 00:00:00	\N	\N	2083-2084	b4ae94fe-847e-4cb3-8633-4bd8c85c1a74	\N	bc12992d-51ef-4246-bd3c-8c85770dfa5b	ACTIVE	\N	{}	{}	Bal bhadur katuwal	9824942856	father	\N	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:04.865	2026-09-15 02:19:04.865	BRAHMIN_CHHETRI	Nepali	NONE	f	NONE	\N	Taplejung	Taplejung	10	80665ddd-74c4-48f7-91d0-975366c42f9a
45b21147-9cea-4a84-9ba5-50889daf3735	e9ac7df3-7be2-4fdb-a0dd-63eca447b3ec	GM_148	16	2065-03-30 00:00:00	female	B+	Nepali	Hindu	\N	\N	\N	2026-07-17 00:00:00	2026-07-17 00:00:00	\N	\N	2083-2084	b4ae94fe-847e-4cb3-8633-4bd8c85c1a74	\N	bc12992d-51ef-4246-bd3c-8c85770dfa5b	ACTIVE	\N	{}	{}	Kamal lal Rajbanshi	9814048194	Father	\N	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:05.022	2026-09-15 02:19:05.022	BRAHMIN_CHHETRI	Nepali	NONE	f	NONE	\N	Jhapa	Kachankawal	7	80665ddd-74c4-48f7-91d0-975366c42f9a
b7cdaeee-cf77-4533-bb5e-599e463f68d8	024b3d94-2b0c-4db2-90a6-6589d59e6af5	GM_149	9	2062-08-22 00:00:00	female	\N	Nepali	Hindu	\N	\N	\N	2026-07-17 00:00:00	2026-07-17 00:00:00	\N	\N	2083-2084	b4ae94fe-847e-4cb3-8633-4bd8c85c1a74	\N	bc12992d-51ef-4246-bd3c-8c85770dfa5b	ACTIVE	\N	{}	{}	Ramkumar ganesh	9815085708	Father	\N	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:05.179	2026-09-15 02:19:05.179	BRAHMIN_CHHETRI	Nepali	NONE	f	NONE	\N	Jhapa	Kachankawal	4	80665ddd-74c4-48f7-91d0-975366c42f9a
a6f5d9e1-69e5-47a7-92e8-2c3359dea67d	037273b3-e062-4117-bcde-9f603c1d5862	GM_150	31	2065-12-03 00:00:00	female	A+	Nepali	Hindu	\N	\N	\N	2026-07-17 00:00:00	2026-07-17 00:00:00	\N	\N	2083-2084	b4ae94fe-847e-4cb3-8633-4bd8c85c1a74	\N	bc12992d-51ef-4246-bd3c-8c85770dfa5b	ACTIVE	\N	{}	{}	Sombati Rajbanshi	9814952353	Mother	\N	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:05.34	2026-09-15 02:19:05.34	JANAJATI	Nepali	NONE	f	NONE	\N	Jhapa	Kanchan kawal	2	80665ddd-74c4-48f7-91d0-975366c42f9a
e2f99249-3d20-49ef-903e-420834de8358	87e5acc1-58b1-4e8b-b856-9e644c25045e	GM_151	22	2066-02-05 00:00:00	female	\N	Nepali	Hindu	\N	\N	\N	2026-07-17 00:00:00	2026-07-17 00:00:00	\N	\N	2083-2084	b4ae94fe-847e-4cb3-8633-4bd8c85c1a74	\N	bc12992d-51ef-4246-bd3c-8c85770dfa5b	ACTIVE	\N	{}	{}	Babul Yadav	9825977392	Father	\N	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:05.5	2026-09-15 02:19:05.5	OTHER	Maithili	NONE	f	NONE	\N	Jhapa	Kachankwal	4	80665ddd-74c4-48f7-91d0-975366c42f9a
55771059-73f3-4b48-97e2-c04f5e5ae1ad	418a0109-e00c-4381-a1df-f6466c33790c	GM_152	31	2066-09-14 00:00:00	female	B+	Nepali	Hindu	\N	\N	\N	2024-07-16 00:00:00	2024-07-16 00:00:00	\N	\N	2081-2082	23a2108f-97e9-41d0-b37b-a068b4865da8	\N	4d37435f-17e3-4e65-9772-bf2c0e71f182	ACTIVE	\N	{}	{}	Tej Prasad Ingnam	9768816194	Father	\N	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:05.668	2026-09-15 02:19:05.668	JANAJATI	Nepali	NONE	f	NONE	\N	Terhathum	Aathrai	3	80665ddd-74c4-48f7-91d0-975366c42f9a
9085e6ec-3d56-4ad8-abc9-37cbb36d5bca	aa1da4b8-55e1-4054-b69a-bb0fc9557cd3	GM_153	3	2064-09-20 00:00:00	male	A+	Nepali	Hindu	\N	\N	\N	2024-07-16 00:00:00	2024-07-16 00:00:00	\N	\N	2081-2082	23a2108f-97e9-41d0-b37b-a068b4865da8	\N	4d37435f-17e3-4e65-9772-bf2c0e71f182	ACTIVE	\N	{}	{}	Lalit karki	9704070176	Father	\N	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:05.819	2026-09-15 02:19:05.819	BRAHMIN_CHHETRI	Nepali	NONE	f	NONE	\N	Jhapa	Mechinagar	4	80665ddd-74c4-48f7-91d0-975366c42f9a
9c314ce3-785a-4eb7-a322-17783cd96695	b1c2b4eb-0a00-42d0-b301-f169bc75af32	GM_154	12	2003-12-12 00:00:00	female	B+	Nepali	Hindu	\N	\N	\N	2024-07-16 00:00:00	2024-07-16 00:00:00	\N	\N	2081-2082	23a2108f-97e9-41d0-b37b-a068b4865da8	\N	4d37435f-17e3-4e65-9772-bf2c0e71f182	ACTIVE	\N	{}	{}	Amar Singh Rajbanshi	9807900464	Father	\N	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:05.969	2026-09-15 02:19:05.969	JANAJATI	Nepali	NONE	f	NONE	\N	Jhapa	Kachankawal	2	80665ddd-74c4-48f7-91d0-975366c42f9a
bf5e4c03-adb7-4e65-b3d7-e8937c81387c	cc8106ed-80d3-4ecf-9ddf-f45a88c47870	GM_155	40	2063-12-23 00:00:00	female	B+	Nepali	Buddhist	\N	\N	\N	2024-07-16 00:00:00	2024-07-16 00:00:00	\N	\N	2081-2082	23a2108f-97e9-41d0-b37b-a068b4865da8	\N	4d37435f-17e3-4e65-9772-bf2c0e71f182	ACTIVE	\N	{}	{}	Rekha Gurung	9714534196	Mother	\N	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:06.124	2026-09-15 02:19:06.124	OTHER	Nepali	NONE	f	NONE	\N	Jhapa	Birtamode	4	80665ddd-74c4-48f7-91d0-975366c42f9a
1798e35c-a1a7-4544-bc42-9bfcf4a43077	c4a825ae-36f0-4949-90e5-84301994acc3	GM_156	1	2065-01-01 00:00:00	female	B+	Nepali	Kirat	\N	\N	\N	2024-07-16 00:00:00	2024-07-16 00:00:00	\N	\N	2081-2082	23a2108f-97e9-41d0-b37b-a068b4865da8	\N	4d37435f-17e3-4e65-9772-bf2c0e71f182	ACTIVE	\N	{}	{}	Ganesh prashad Mukhiya	9825908565	Father	\N	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:06.278	2026-09-15 02:19:06.278	JANAJATI	Nepali	NONE	f	NONE	\N	Jhapa	Mechinagar municipality	9	80665ddd-74c4-48f7-91d0-975366c42f9a
11e6b296-d796-4b24-b45b-7a636ae3e93c	647ea51d-e84c-4efd-a2ce-a7eb27a8243d	GM_157	6	2062-03-05 00:00:00	female	A+	Nepali	Kirat	\N	\N	\N	2024-07-16 00:00:00	2024-07-16 00:00:00	\N	\N	2081-2082	23a2108f-97e9-41d0-b37b-a068b4865da8	\N	4d37435f-17e3-4e65-9772-bf2c0e71f182	ACTIVE	\N	{}	{}	Narmaya Limbu	9814978842	Mother	\N	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:06.428	2026-09-15 02:19:06.428	JANAJATI	Nepali	NONE	f	NONE	\N	jhapa	Arjundhara	10	80665ddd-74c4-48f7-91d0-975366c42f9a
1ac20530-b735-4ce3-b45c-ece4c024775e	dc74dba0-f5c1-409d-a744-3d153dbc8fa9	GM_158	36	2064-10-27 00:00:00	female	O+	Nepali	Kirat	\N	\N	\N	2024-07-16 00:00:00	2024-07-16 00:00:00	\N	\N	2081-2082	23a2108f-97e9-41d0-b37b-a068b4865da8	\N	4d37435f-17e3-4e65-9772-bf2c0e71f182	ACTIVE	\N	{}	{}	Dipika Rai	9702470094	Mother	\N	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:06.575	2026-09-15 02:19:06.575	JANAJATI	Nepali	NONE	f	NONE	\N	Jhapa	Budhashanti	4	80665ddd-74c4-48f7-91d0-975366c42f9a
0a599a1b-ca4b-494e-9188-29b05f5f3f1c	8a24afc0-d165-4558-81c5-023a64e1bd82	GM_159	39	2065-08-20 00:00:00	female	O+	Nepali	Hindu	\N	\N	\N	2024-07-16 00:00:00	2024-07-16 00:00:00	\N	\N	2081-2082	23a2108f-97e9-41d0-b37b-a068b4865da8	\N	4d37435f-17e3-4e65-9772-bf2c0e71f182	ACTIVE	\N	{}	{}	Nirmala Dhakal	9817960390	Mother	\N	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:06.729	2026-09-15 02:19:06.729	BRAHMIN_CHHETRI	Nepali	NONE	f	NONE	\N	Jhapa	Arjundhara Municipality	11	80665ddd-74c4-48f7-91d0-975366c42f9a
0e37a982-ff9b-4a78-9fc4-b3ba479ea7b4	180a2635-6a80-47d9-9be1-063f2cdbed9a	GM_160	32	2064-02-24 00:00:00	female	B+	Nepali	Hindu	\N	\N	\N	2024-07-16 00:00:00	2024-07-16 00:00:00	\N	\N	2081-2082	23a2108f-97e9-41d0-b37b-a068b4865da8	\N	4d37435f-17e3-4e65-9772-bf2c0e71f182	ACTIVE	\N	{}	{}	Chandra Ghimire	9824988609	Aunt and father	\N	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:06.88	2026-09-15 02:19:06.88	BRAHMIN_CHHETRI	Nepali	NONE	f	NONE	\N	Jhapa	Haldibari rural municipality	2	80665ddd-74c4-48f7-91d0-975366c42f9a
15d6ae3f-13c4-4823-9886-f2468cf4acf2	452d75a3-7dfe-4320-879c-a9f59b29d985	GM_161	21	2063-02-28 00:00:00	female	O+	Nepali	Buddhist	\N	\N	\N	2024-07-16 00:00:00	2024-07-16 00:00:00	\N	\N	2081-2082	23a2108f-97e9-41d0-b37b-a068b4865da8	\N	4d37435f-17e3-4e65-9772-bf2c0e71f182	ACTIVE	\N	{}	{}	Madan Kumar Ghising	9862115261	Father	\N	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:07.026	2026-09-15 02:19:07.026	JANAJATI	Nepali	NONE	f	NONE	\N	Bhojpur	Arun	1	80665ddd-74c4-48f7-91d0-975366c42f9a
9610ee72-a7fd-437a-b8f3-dd99b7d7d10c	338c65ee-6285-4d9b-bbdb-5de35b3caa9f	GM_162	14	2008-10-12 00:00:00	female	O+	Nepali	Kirat	\N	\N	\N	2024-07-16 00:00:00	2024-07-16 00:00:00	\N	\N	2081-2082	23a2108f-97e9-41d0-b37b-a068b4865da8	\N	4d37435f-17e3-4e65-9772-bf2c0e71f182	ACTIVE	\N	{}	{}	Nirmala Lingden	9709590889	Mother	\N	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:07.183	2026-09-15 02:19:07.183	JANAJATI	Nepali	NONE	f	NONE	\N	Panchthar	Yangwarak	2	80665ddd-74c4-48f7-91d0-975366c42f9a
467c0720-b412-4363-b74d-1cef904964d1	ef35896b-50d7-4972-a1c4-8d64add79979	GM_163	23	2065-10-08 00:00:00	female	O+	Nepali	Hindu	\N	\N	\N	2024-07-16 00:00:00	2024-07-16 00:00:00	\N	\N	2081-2082	23a2108f-97e9-41d0-b37b-a068b4865da8	\N	4d37435f-17e3-4e65-9772-bf2c0e71f182	ACTIVE	\N	{}	{}	Tikaram Subedi	9840786587	Father	\N	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:07.328	2026-09-15 02:19:07.328	BRAHMIN_CHHETRI	Nepali	NONE	f	NONE	\N	Jhapa	Buddhashanti Rural Municipality	2	80665ddd-74c4-48f7-91d0-975366c42f9a
16e10edf-bef1-4efe-8842-13dbf5d07477	c1d01796-1f10-4efb-ae27-2f6681429643	GM_164	33	2064-04-14 00:00:00	female	O+	Nepali	Hindu	\N	\N	\N	2024-07-16 00:00:00	2024-07-16 00:00:00	\N	\N	2081-2082	23a2108f-97e9-41d0-b37b-a068b4865da8	\N	4d37435f-17e3-4e65-9772-bf2c0e71f182	ACTIVE	\N	{}	{}	Usha Karki( Bharati)	9804963841	Mother	\N	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:07.475	2026-09-15 02:19:07.475	BRAHMIN_CHHETRI	Nepali	NONE	f	NONE	\N	Jhapa	Arjundhara	10	80665ddd-74c4-48f7-91d0-975366c42f9a
29abc8da-96eb-4b3c-808b-b355788d130b	d8fa3427-27bb-46be-ade9-bc33a8b166f1	GM_165	29	2008-05-15 00:00:00	male	B+	Nepali	Buddhist	\N	\N	\N	2024-07-16 00:00:00	2024-07-16 00:00:00	\N	\N	2081-2082	23a2108f-97e9-41d0-b37b-a068b4865da8	\N	4d37435f-17e3-4e65-9772-bf2c0e71f182	ACTIVE	\N	{}	{}	Ranjal Gurung	9817309845	Father	\N	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:07.624	2026-09-15 02:19:07.624	OTHER	Nepali	NONE	f	NONE	\N	Jhapa	Kachankawal	4	80665ddd-74c4-48f7-91d0-975366c42f9a
7d0855f1-be3f-4ff0-a879-e3d92b36242e	8dc64604-7b2b-425e-bf8a-30959d476012	GM_166	28	2062-03-08 00:00:00	female	B+	Nepali	Hindu	\N	\N	\N	2024-07-16 00:00:00	2024-07-16 00:00:00	\N	\N	2081-2082	23a2108f-97e9-41d0-b37b-a068b4865da8	\N	4d37435f-17e3-4e65-9772-bf2c0e71f182	ACTIVE	\N	{}	{}	Jassu bhandari	9842744490	Mother	\N	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:07.794	2026-09-15 02:19:07.794	BRAHMIN_CHHETRI	Nepali	NONE	f	NONE	\N	Ilam	Maijogmai	1	80665ddd-74c4-48f7-91d0-975366c42f9a
11a9783e-757c-4221-94b6-8df9e4606671	0f234e74-bec2-49f8-9d58-86f1d832a679	GM_167	16	2005-05-12 00:00:00	female	AB+	Nepali	Hindu	\N	\N	\N	2024-07-16 00:00:00	2024-07-16 00:00:00	\N	\N	2081-2082	23a2108f-97e9-41d0-b37b-a068b4865da8	\N	4d37435f-17e3-4e65-9772-bf2c0e71f182	ACTIVE	\N	{}	{}	Ratna Bahadur kadariya	9807928115/ 9817969919	Parents	\N	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:08.007	2026-09-15 02:19:08.007	BRAHMIN_CHHETRI	Nepali	NONE	f	NONE	\N	Dudhe jhapa	Shivasatakshi	11	80665ddd-74c4-48f7-91d0-975366c42f9a
73f377dd-f7f8-406b-acd1-7be760339e77	b7b53f05-0ba8-4612-bb3e-3fdfa01ade8f	GM_168	26	2066-06-01 00:00:00	female	AB+	Nepali	Kirat	\N	\N	\N	2024-07-16 00:00:00	2024-07-16 00:00:00	\N	\N	2081-2082	23a2108f-97e9-41d0-b37b-a068b4865da8	\N	4d37435f-17e3-4e65-9772-bf2c0e71f182	ACTIVE	\N	{}	{}	Bishnu Kumari Kongren	9814019016	Mother	\N	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:08.158	2026-09-15 02:19:08.158	JANAJATI	Nepali	NONE	f	NONE	\N	Ilam	Ilam	3	80665ddd-74c4-48f7-91d0-975366c42f9a
d375fdde-f3bf-424d-b840-55e58101e73c	ffa7de76-95a5-438a-ae5c-8cb45013c95a	GM_169	24	2006-12-21 00:00:00	female	B+	Nepali	Hindu	\N	\N	\N	2024-07-16 00:00:00	2024-07-16 00:00:00	\N	\N	2081-2082	23a2108f-97e9-41d0-b37b-a068b4865da8	\N	4d37435f-17e3-4e65-9772-bf2c0e71f182	ACTIVE	\N	{}	{}	Kumari Bhandari	9824089851	Mother	\N	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:08.32	2026-09-15 02:19:08.32	BRAHMIN_CHHETRI	Nepali	NONE	f	NONE	\N	Jhapa	Buddhashanti	3	80665ddd-74c4-48f7-91d0-975366c42f9a
0501071d-ca1e-44fc-b8ac-fd6d01910898	3e8aa7af-4551-439c-8988-51ce8899bb6c	GM_170	37	2005-01-24 00:00:00	female	B+	Nepali	Islam	\N	\N	\N	2024-07-16 00:00:00	2024-07-16 00:00:00	\N	\N	2081-2082	23a2108f-97e9-41d0-b37b-a068b4865da8	\N	4d37435f-17e3-4e65-9772-bf2c0e71f182	ACTIVE	\N	{}	{}	Md Akhtar Reja	9815367500	Father	\N	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:08.488	2026-09-15 02:19:08.488	MUSLIM	Urdu	NONE	f	NONE	\N	Morang	Sunbarshi	9	80665ddd-74c4-48f7-91d0-975366c42f9a
0ce55ba7-0ab5-494e-b45a-8162bd8c3a79	2ad8724f-37fb-4a45-ba0c-bf9288c8b28c	GM_171	34	2065-04-01 00:00:00	female	B+	Nepali	Hindu	\N	\N	\N	2024-07-16 00:00:00	2024-07-16 00:00:00	\N	\N	2081-2082	23a2108f-97e9-41d0-b37b-a068b4865da8	\N	4d37435f-17e3-4e65-9772-bf2c0e71f182	ACTIVE	\N	{}	{}	Prabha Ingnam	9842013420	Mother	\N	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:08.643	2026-09-15 02:19:08.643	JANAJATI	Nepali	NONE	f	NONE	\N	Terathum	Aathrai Rural Municipality	3	80665ddd-74c4-48f7-91d0-975366c42f9a
aed43e85-51f4-4d2f-82e5-16cb17970f4f	400d855e-fc6c-41de-9453-b529c755e9ff	GM_172	11	2062-09-05 00:00:00	female	O+	Nepali	Hindu	\N	\N	\N	2024-07-16 00:00:00	2024-07-16 00:00:00	\N	\N	2081-2082	23a2108f-97e9-41d0-b37b-a068b4865da8	\N	4d37435f-17e3-4e65-9772-bf2c0e71f182	ACTIVE	\N	{}	{}	Parmila Rajbanshi	9814919085	Mother	\N	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:08.792	2026-09-15 02:19:08.792	OTHER	Nepali	NONE	f	NONE	\N	Jhapa	Kachankawal	6	80665ddd-74c4-48f7-91d0-975366c42f9a
d9653b68-50ea-4937-803d-4b79c83ba2b7	65e5e7cd-839d-453d-8112-d5fdfc518330	GM_173	25	1996-07-21 00:00:00	female	B+	Nepali	Hindu	\N	\N	\N	2024-07-16 00:00:00	2024-07-16 00:00:00	\N	\N	2081-2082	23a2108f-97e9-41d0-b37b-a068b4865da8	\N	4d37435f-17e3-4e65-9772-bf2c0e71f182	ACTIVE	\N	{}	{}	Kumari Silwal	9816098316	Mother	\N	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:08.943	2026-09-15 02:19:08.943	DALIT	Nepali	NONE	f	NONE	\N	Jhapa	Mechinagar	2	80665ddd-74c4-48f7-91d0-975366c42f9a
b60d6b09-f3ed-49d9-a9a9-cbec7e759ce4	83c5bab1-f55f-4325-ac15-972a5e301c53	GM_174	15	2062-10-03 00:00:00	female	AB+	Nepali	Kirat	\N	\N	\N	2024-07-16 00:00:00	2024-07-16 00:00:00	\N	\N	2081-2082	23a2108f-97e9-41d0-b37b-a068b4865da8	\N	4d37435f-17e3-4e65-9772-bf2c0e71f182	ACTIVE	\N	{}	{}	Krishna Sauden	9816051788	Father	\N	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:09.106	2026-09-15 02:19:09.106	JANAJATI	Nepali	NONE	f	NONE	\N	Ilam	Sandakpur	3	80665ddd-74c4-48f7-91d0-975366c42f9a
bda3c6ea-abe8-4cba-9092-0ef7f405dd6f	583c255f-b2c1-40d9-8905-8b536777e905	GM_175	38	2055-11-13 00:00:00	female	\N	Nepali	Hindu	\N	\N	\N	2024-07-16 00:00:00	2024-07-16 00:00:00	\N	\N	2081-2082	23a2108f-97e9-41d0-b37b-a068b4865da8	\N	4d37435f-17e3-4e65-9772-bf2c0e71f182	ACTIVE	\N	{}	{}	\N	9851116313	Husband	\N	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:09.263	2026-09-15 02:19:09.263	BRAHMIN_CHHETRI	Nepali	NONE	f	NONE	\N	Jhapa	Arjundhara	5	80665ddd-74c4-48f7-91d0-975366c42f9a
5b047224-6814-4e52-bd4f-1c552248a1c7	7d4184ed-56d3-4f54-be8d-bbfcb0f8bff7	GM_176	18	2006-08-31 00:00:00	female	B+	Nepali	Hindu	\N	\N	\N	2024-07-16 00:00:00	2024-07-16 00:00:00	\N	\N	2081-2082	23a2108f-97e9-41d0-b37b-a068b4865da8	\N	4d37435f-17e3-4e65-9772-bf2c0e71f182	ACTIVE	\N	{}	{}	Sabitra Bishwakarma	9824916065	Mother	\N	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:09.416	2026-09-15 02:19:09.416	DALIT	Nepali	NONE	f	NONE	\N	Jhapa	Bahradashi	7	80665ddd-74c4-48f7-91d0-975366c42f9a
fea7cd2e-abf8-4b59-be25-a00f0eb0daaf	34068999-7e91-48e5-a7e7-5dcf681a353b	GM_177	17	2066-05-06 00:00:00	female	B	Nepali	Hindu	\N	\N	\N	2024-07-16 00:00:00	2024-07-16 00:00:00	\N	\N	2081-2082	23a2108f-97e9-41d0-b37b-a068b4865da8	\N	4d37435f-17e3-4e65-9772-bf2c0e71f182	ACTIVE	\N	{}	{}	Suresh kumar chaudhary	9807383496	Father	\N	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:09.575	2026-09-15 02:19:09.575	OTHER	Nepali	NONE	f	NONE	\N	Sunsari	Ithari	15	80665ddd-74c4-48f7-91d0-975366c42f9a
33023177-8cc7-4e31-9d12-80819d7b1211	893b00da-10d6-4ae2-91a1-69023d01dcc8	GM_178	20	2065-03-22 00:00:00	female	AB+	Nepali	Hindu	\N	\N	\N	2024-07-16 00:00:00	2024-07-16 00:00:00	\N	\N	2081-2082	23a2108f-97e9-41d0-b37b-a068b4865da8	\N	4d37435f-17e3-4e65-9772-bf2c0e71f182	ACTIVE	\N	{}	{}	Gobinda Bhattarai	9842776209	Father	\N	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:09.734	2026-09-15 02:19:09.734	BRAHMIN_CHHETRI	Nepali	NONE	f	NONE	\N	Ilam	Phakphokthum	1	80665ddd-74c4-48f7-91d0-975366c42f9a
7fc7f86b-b3bb-4738-8ba5-55ac9a001af7	3332a340-82ca-42fb-ad8e-c10cca5e65dc	GM_179	30	2060-08-06 00:00:00	male	AB+	Nepali	Hindu	\N	\N	\N	2024-07-16 00:00:00	2024-07-16 00:00:00	\N	\N	2081-2082	23a2108f-97e9-41d0-b37b-a068b4865da8	\N	4d37435f-17e3-4e65-9772-bf2c0e71f182	ACTIVE	\N	{}	{}	Purna kumar saha	9814050255	Father	\N	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:09.888	2026-09-15 02:19:09.888	OTHER	Maithili	NONE	f	NONE	\N	Jhapa	Shivasatakshi	4	80665ddd-74c4-48f7-91d0-975366c42f9a
3aaeac70-3c1e-429c-bea9-6a2b5599d6f7	74a12888-81df-46f1-8a2a-d244aff5bb9e	GM_180	2	2065-10-23 00:00:00	male	B+	Nepali	Hindu	\N	\N	\N	2024-07-16 00:00:00	2024-07-16 00:00:00	\N	\N	2081-2082	23a2108f-97e9-41d0-b37b-a068b4865da8	\N	4d37435f-17e3-4e65-9772-bf2c0e71f182	ACTIVE	\N	{}	{}	Ganesh Prasai	9804950957	Father	\N	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:10.052	2026-09-15 02:19:10.052	BRAHMIN_CHHETRI	Nepali	NONE	f	NONE	\N	Jhapa	Kankai	8	80665ddd-74c4-48f7-91d0-975366c42f9a
51a4d3e5-7f2d-4ec0-a580-444a67619806	2c598626-db79-4b24-b4d3-0a21f1f01aa0	GM_81	1	2067-01-19 00:00:00	female	\N	Nepali	\N	\N	\N	\N	2025-07-17 00:00:00	2025-07-17 00:00:00	\N	\N	2082-2083	2dcf7d77-6f31-4e65-b72d-ad63cab09941	\N	8988b125-47be-4b4d-bd03-98dc7f8c5303	ACTIVE	\N	{}	{}	Jenisha Maninali	9817922694	Sister	\N	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:20:57.35	2026-09-15 02:20:57.35	OTHER	Nepali	NONE	f	NONE	\N	JHAPA	\N	\N	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
185b920e-cba9-42fa-9ac9-167596eb1265	23c594c3-70d1-45cd-932c-8460ac09de96	GM_82	2	2064-01-25 00:00:00	female	\N	Nepali	\N	\N	\N	\N	2025-07-17 00:00:00	2025-07-17 00:00:00	\N	\N	2082-2083	2dcf7d77-6f31-4e65-b72d-ad63cab09941	\N	8988b125-47be-4b4d-bd03-98dc7f8c5303	ACTIVE	\N	{}	{}	Padma mandal	9816996404	Mother	\N	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:20:57.536	2026-09-15 02:20:57.536	OTHER	Nepali	NONE	f	NONE	\N	JHAPA	Arjundhara	2	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
2b705e6b-c56a-4a68-9164-3c3ce989a91a	de40c901-529a-49dc-b72b-e4db19ced45f	GM_83	3	2060-01-18 00:00:00	male	AB+	Nepali	\N	\N	\N	\N	2025-07-17 00:00:00	2025-07-17 00:00:00	\N	\N	2082-2083	2dcf7d77-6f31-4e65-b72d-ad63cab09941	\N	8988b125-47be-4b4d-bd03-98dc7f8c5303	ACTIVE	\N	{}	{}	Lalan Shah	9815075468	Father	\N	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:20:57.687	2026-09-15 02:20:57.687	OTHER	Nepali	NONE	f	NONE	\N	JHAPA	Barhadashi	3	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
9f2dd5cf-13c9-4902-a963-d4cafea5de56	6055c477-9007-4e81-a8d4-a470fee23e9d	GM_84	4	2063-10-19 00:00:00	female	\N	Nepali	\N	\N	\N	\N	2025-07-17 00:00:00	2025-07-17 00:00:00	\N	\N	2082-2083	2dcf7d77-6f31-4e65-b72d-ad63cab09941	\N	8988b125-47be-4b4d-bd03-98dc7f8c5303	ACTIVE	\N	{}	{}	Madan Sangroula	9815067133	Father	\N	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:20:57.839	2026-09-15 02:20:57.839	OTHER	Nepali	NONE	f	NONE	\N	JHAPA	Arjundhara	9	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
4728d390-6a1f-4710-a3d8-a78af8942634	858e95cb-3e81-45cb-b71c-3eb55e9bff7a	GM_85	5	2065-08-29 00:00:00	male	B+	Nepali	Hindu	\N	\N	\N	2025-07-17 00:00:00	2025-07-17 00:00:00	\N	\N	2082-2083	2dcf7d77-6f31-4e65-b72d-ad63cab09941	\N	8988b125-47be-4b4d-bd03-98dc7f8c5303	ACTIVE	\N	{}	{}	Muna dahal	9815933917	mother	\N	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:20:57.998	2026-09-15 02:20:57.998	BRAHMIN_CHHETRI	Nepali	NONE	f	NONE	\N	Jhapa	Kankai	8	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
8424185a-6da3-43a2-9af3-4e32037eaac5	99b664b8-ea32-4fee-98c7-7095cd9bcc24	GM_86	6	2066-07-03 00:00:00	male	\N	Nepali	Buddhist	\N	\N	\N	2025-07-17 00:00:00	2025-07-17 00:00:00	\N	\N	2082-2083	2dcf7d77-6f31-4e65-b72d-ad63cab09941	\N	8988b125-47be-4b4d-bd03-98dc7f8c5303	ACTIVE	\N	{}	{}	Kalpana Gurung	9863899187	Mother	\N	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:20:58.149	2026-09-15 02:20:58.149	OTHER	Nepali	NONE	f	NONE	\N	Taplejung	Pathivara yangwarak	2	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
93a73344-dd85-4420-88fc-3a296e8a4034	014b39d8-80e7-44bd-8f75-6c77799d3c28	GM_87	7	2065-03-22 00:00:00	female	A+	Nepali	\N	\N	\N	\N	2025-07-17 00:00:00	2025-07-17 00:00:00	\N	\N	2082-2083	2dcf7d77-6f31-4e65-b72d-ad63cab09941	\N	8988b125-47be-4b4d-bd03-98dc7f8c5303	ACTIVE	\N	{}	{}	Bishal Shrestha	\N	\N	\N	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:20:58.293	2026-09-15 02:20:58.293	OTHER	Nepali	NONE	f	NONE	\N	ILAM	Deumai	6	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
260b24a6-ff44-4f01-92d9-f0dd12077e38	b0a3e5bd-d170-4897-91c0-dbc9e67b50b6	GM_88	8	2063-01-16 00:00:00	female	\N	Nepali	\N	\N	\N	\N	2025-07-17 00:00:00	2025-07-17 00:00:00	\N	\N	2082-2083	2dcf7d77-6f31-4e65-b72d-ad63cab09941	\N	8988b125-47be-4b4d-bd03-98dc7f8c5303	ACTIVE	\N	{}	{}	Sunita Prasai	\N	\N	\N	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:20:58.441	2026-09-15 02:20:58.441	OTHER	Nepali	NONE	f	NONE	\N	JHAPA	Kankai	5	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
77d50b95-c1f3-4939-8bed-85389601a404	406ee773-08be-4903-acaa-95ad37f823e7	GM_89	9	2062-06-12 00:00:00	male	A+	Nepali	\N	\N	\N	\N	2025-07-17 00:00:00	2025-07-17 00:00:00	\N	\N	2082-2083	2dcf7d77-6f31-4e65-b72d-ad63cab09941	\N	8988b125-47be-4b4d-bd03-98dc7f8c5303	ACTIVE	\N	{}	{}	\N	\N	\N	\N	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:20:58.587	2026-09-15 02:20:58.587	OTHER	Nepali	NONE	f	NONE	\N	JHAPA	Barhadashi	3	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
8d0e7a1d-bf8a-4f23-a31d-f539815a9451	e6a602cc-cc44-4976-84ac-cf60dd003c02	GM_90	10	2036-08-23 00:00:00	male	O+	Nepali	\N	\N	\N	\N	2025-07-17 00:00:00	2025-07-17 00:00:00	\N	\N	2082-2083	2dcf7d77-6f31-4e65-b72d-ad63cab09941	\N	8988b125-47be-4b4d-bd03-98dc7f8c5303	ACTIVE	\N	{}	{}	\N	\N	\N	\N	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:20:58.737	2026-09-15 02:20:58.737	OTHER	Nepali	NONE	f	NONE	\N	DHANUSHA	Janakpur	8	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
aa2c9948-1a65-4ca8-acea-a8d0864cbf70	f84e365b-d460-4ef3-8921-22c3e85846e2	GM_91	11	2062-03-31 00:00:00	female	A+	Nepali	\N	\N	\N	\N	2025-07-17 00:00:00	2025-07-17 00:00:00	\N	\N	2082-2083	2dcf7d77-6f31-4e65-b72d-ad63cab09941	\N	8988b125-47be-4b4d-bd03-98dc7f8c5303	ACTIVE	\N	{}	{}	Sumitra Rai	9816984431	Mother	\N	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:20:58.896	2026-09-15 02:20:58.896	OTHER	Nepali	NONE	f	NONE	\N	ILAM	Ilam	2	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
54d47d09-e985-49bc-a8d0-a9566b954fea	600aef7a-a071-45cf-b5c8-90bfe7eae817	GM_92	12	2064-04-15 00:00:00	male	\N	Nepali	\N	\N	\N	\N	2025-07-17 00:00:00	2025-07-17 00:00:00	\N	\N	2082-2083	2dcf7d77-6f31-4e65-b72d-ad63cab09941	\N	8988b125-47be-4b4d-bd03-98dc7f8c5303	ACTIVE	\N	{}	{}	Suyog Rai	9815931551	Brother	\N	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:20:59.056	2026-09-15 02:20:59.056	OTHER	Nepali	NONE	f	NONE	\N	ILAM	Ilam	2	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
b09bb47f-2f71-4e18-9102-a6e8075db120	5f746ced-726e-4b55-90c7-cee004dfdc67	GM_93	13	2064-10-06 00:00:00	female	\N	Nepali	\N	\N	\N	\N	2025-07-17 00:00:00	2025-07-17 00:00:00	\N	\N	2082-2083	2dcf7d77-6f31-4e65-b72d-ad63cab09941	\N	8988b125-47be-4b4d-bd03-98dc7f8c5303	ACTIVE	\N	{}	{}	Sharada Adhikari	9862658632	Brother	\N	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:20:59.202	2026-09-15 02:20:59.202	OTHER	Nepali	NONE	f	NONE	\N	TAPLEJUNG	Mikwakhola	3	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
e9598207-26cb-4f88-9a69-1d9d080e2e0e	b1304a3e-d81e-499d-92c5-719cbd0d772f	GM_94	14	2062-07-12 00:00:00	male	\N	Nepali	\N	\N	\N	\N	2025-07-17 00:00:00	2025-07-17 00:00:00	\N	\N	2082-2083	2dcf7d77-6f31-4e65-b72d-ad63cab09941	\N	8988b125-47be-4b4d-bd03-98dc7f8c5303	ACTIVE	\N	{}	{}	Chandra Kumar Rai	9815036723	Mother	\N	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:20:59.345	2026-09-15 02:20:59.345	OTHER	Nepali	NONE	f	NONE	\N	TAPLEJUNG	Pathibhara Yangwarak	5	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
8e2b958a-1e21-4302-a7b5-56d08f498fcc	6de8d651-28b6-434e-a6ff-38f44a10be84	GM_95	15	2063-07-01 00:00:00	female	B+	Nepali	Hindu	\N	\N	\N	2025-07-17 00:00:00	2025-07-17 00:00:00	\N	\N	2082-2083	2dcf7d77-6f31-4e65-b72d-ad63cab09941	\N	8988b125-47be-4b4d-bd03-98dc7f8c5303	ACTIVE	\N	{}	{}	\N	9824080420	Mother	\N	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:20:59.494	2026-09-15 02:20:59.494	JANAJATI	Nepali	NONE	f	NONE	\N	Jhapa	Bahradashi	3	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
c287f0d1-9c91-42a0-b332-1e0710e76ae5	9f13f2a1-655e-4366-ab5e-4b63aa4b36f6	GM_96	16	2063-07-15 00:00:00	female	\N	Nepali	\N	\N	\N	\N	2025-07-17 00:00:00	2025-07-17 00:00:00	\N	\N	2082-2083	2dcf7d77-6f31-4e65-b72d-ad63cab09941	\N	8988b125-47be-4b4d-bd03-98dc7f8c5303	ACTIVE	\N	{}	{}	Sita Devi Shah	9821784103	Mother	\N	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:20:59.655	2026-09-15 02:20:59.655	OTHER	Nepali	NONE	f	NONE	\N	SIRAHA	siraha	19	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
79241fc7-f4c4-4c16-8ec7-b4c86bd519a7	08013bd2-11cf-4005-8f40-dda7617533f7	GM_97	17	2061-10-05 00:00:00	female	\N	Nepali	\N	\N	\N	\N	2025-07-17 00:00:00	2025-07-17 00:00:00	\N	\N	2082-2083	2dcf7d77-6f31-4e65-b72d-ad63cab09941	\N	8988b125-47be-4b4d-bd03-98dc7f8c5303	ACTIVE	\N	{}	{}	Maheshlal Rajbnashi	9817907067	Father	\N	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:20:59.804	2026-09-15 02:20:59.804	OTHER	Nepali	NONE	f	NONE	\N	JHAPA	Kachankawal	1	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
e18a6f4a-9313-4010-9859-1a69f31e0397	7e9e2764-e1bb-44de-8a6e-28889bd41c1c	GM_98	18	2052-07-22 00:00:00	male	B+	Nepali	Christian	\N	\N	\N	2025-07-17 00:00:00	2025-07-17 00:00:00	\N	\N	2082-2083	2dcf7d77-6f31-4e65-b72d-ad63cab09941	\N	8988b125-47be-4b4d-bd03-98dc7f8c5303	ACTIVE	\N	{}	{}	Purna Laheri	9804825395	Father	\N	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:20:59.998	2026-09-15 02:20:59.998	MUSLIM	Nepali	NONE	f	NONE	\N	JHAPA	Buddhasanti	3	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
ce3f77b2-d00d-4b52-8891-30aeb2dc4691	899671ac-4db9-4eee-8e64-f4f771469479	GM_99	19	2063-02-25 00:00:00	female	\N	Nepali	\N	\N	\N	\N	2025-07-17 00:00:00	2025-07-17 00:00:00	\N	\N	2082-2083	2dcf7d77-6f31-4e65-b72d-ad63cab09941	\N	8988b125-47be-4b4d-bd03-98dc7f8c5303	ACTIVE	\N	{}	{}	Binu Poudel	9842713976	Mother	\N	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:00.142	2026-09-15 02:21:00.142	OTHER	Nepali	NONE	f	NONE	\N	JHAPA	Birtamod	5	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
72ca1907-d651-4499-92e0-e174d08a89ca	d1c8ac16-88a2-4c30-8ddf-3fdf3986a32b	GM_100	20	2064-12-18 00:00:00	female	\N	Nepali	\N	\N	\N	\N	2025-07-17 00:00:00	2025-07-17 00:00:00	\N	\N	2082-2083	2dcf7d77-6f31-4e65-b72d-ad63cab09941	\N	8988b125-47be-4b4d-bd03-98dc7f8c5303	ACTIVE	\N	{}	{}	Indira Poudel	9817980700	Mother	\N	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:00.283	2026-09-15 02:21:00.283	OTHER	Nepali	NONE	f	NONE	\N	JHAPA	Birtamod	1	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
d819b870-5bf3-4dfc-b26d-7bc3ed9ccd99	e205863d-493a-4067-8041-5fae6c71fd18	GM_101	21	2062-03-03 00:00:00	female	\N	Nepali	\N	\N	\N	\N	2025-07-17 00:00:00	2025-07-17 00:00:00	\N	\N	2082-2083	2dcf7d77-6f31-4e65-b72d-ad63cab09941	\N	8988b125-47be-4b4d-bd03-98dc7f8c5303	ACTIVE	\N	{}	{}	Saraswati Rajbnashi	9815938836	Mother	\N	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:00.427	2026-09-15 02:21:00.427	OTHER	Nepali	NONE	f	NONE	\N	JHAPA	Barhadashi	5	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
4812121c-bee1-46a6-82b9-f0df6e9bc6fc	c70b2588-a50d-4de7-bc80-becada383f70	GM_102	22	2067-03-18 00:00:00	female	B-	Nepali	\N	\N	\N	\N	2025-07-17 00:00:00	2025-07-17 00:00:00	\N	\N	2082-2083	2dcf7d77-6f31-4e65-b72d-ad63cab09941	\N	8988b125-47be-4b4d-bd03-98dc7f8c5303	ACTIVE	\N	{}	{}	Ranjana Chamlagai	9843942389	Sister	\N	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:00.572	2026-09-15 02:21:00.572	OTHER	Nepali	NONE	f	NONE	\N	JHAPA	Buddhashanti	5	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
a15cc018-39f1-4f33-b980-5c673ee67665	5046f765-08ea-4173-9255-0a9bd5018315	GM_103	23	2065-04-24 00:00:00	female	A+	Nepali	\N	\N	\N	\N	2025-07-17 00:00:00	2025-07-17 00:00:00	\N	\N	2082-2083	2dcf7d77-6f31-4e65-b72d-ad63cab09941	\N	8988b125-47be-4b4d-bd03-98dc7f8c5303	ACTIVE	\N	{}	{}	Man Maya Tamang	9847261503	Mother	\N	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:00.729	2026-09-15 02:21:00.729	OTHER	Nepali	NONE	f	NONE	\N	TAPLEJUNG	Phungling	5	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
2621af95-d422-45eb-8713-4b2947704ff2	9c563b76-5224-4856-9663-00534a409613	GM_104	24	2065-10-28 00:00:00	female	\N	Nepali	\N	\N	\N	\N	2025-07-17 00:00:00	2025-07-17 00:00:00	\N	\N	2082-2083	2dcf7d77-6f31-4e65-b72d-ad63cab09941	\N	8988b125-47be-4b4d-bd03-98dc7f8c5303	ACTIVE	\N	{}	{}	Tulasha Bhattarai	980471408	Mother	\N	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:00.876	2026-09-15 02:21:00.876	OTHER	Nepali	NONE	f	NONE	\N	TAPLEJUNG	Sirijangha	4	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
63bfb535-64f4-4b8f-8f77-3a06b868466e	e1f9350b-29c4-4316-bcf6-721e3df46dea	GM_105	25	2065-12-20 00:00:00	female	\N	Nepali	\N	\N	\N	\N	2025-07-17 00:00:00	2025-07-17 00:00:00	\N	\N	2082-2083	2dcf7d77-6f31-4e65-b72d-ad63cab09941	\N	8988b125-47be-4b4d-bd03-98dc7f8c5303	ACTIVE	\N	{}	{}	Chandra Niraula	9842642511	Father	\N	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:01.047	2026-09-15 02:21:01.047	OTHER	Nepali	NONE	f	NONE	\N	TAPLEJUNG	Phungling	4	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
3380e63c-b6d7-4e03-a086-1d5061d03f87	325d415d-c497-459e-bd0c-ef12af0004fc	GM_106	26	2065-05-20 00:00:00	male	B+	Nepali	\N	\N	\N	\N	2025-07-17 00:00:00	2025-07-17 00:00:00	\N	\N	2082-2083	2dcf7d77-6f31-4e65-b72d-ad63cab09941	\N	8988b125-47be-4b4d-bd03-98dc7f8c5303	ACTIVE	\N	{}	{}	Til Bahadur Bayalkoti	9741760540	Father	\N	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:01.213	2026-09-15 02:21:01.213	OTHER	Nepali	NONE	f	NONE	\N	JHAPA	Arjundhara	6	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
e93a80c0-f4e8-4f65-bd7a-bd343fd36dbf	e9beefd9-8702-49a3-8e7d-7cd0ba6e4ec4	GM_107	27	2066-12-06 00:00:00	male	O+	Nepali	\N	\N	\N	\N	2025-07-17 00:00:00	2025-07-17 00:00:00	\N	\N	2082-2083	2dcf7d77-6f31-4e65-b72d-ad63cab09941	\N	8988b125-47be-4b4d-bd03-98dc7f8c5303	ACTIVE	\N	{}	{}	Sangita Limbu	9701562627	Aunty	\N	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:01.369	2026-09-15 02:21:01.369	OTHER	Nepali	NONE	f	NONE	\N	ILAM	Mahamai	6	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
12b12de6-3101-41a3-b140-7ae09e1c834a	2ab363b3-555f-4e9a-86b4-39119dfe7660	GM_108	28	2064-03-18 00:00:00	female	\N	Nepali	\N	\N	\N	\N	2025-07-17 00:00:00	2025-07-17 00:00:00	\N	\N	2082-2083	2dcf7d77-6f31-4e65-b72d-ad63cab09941	\N	8988b125-47be-4b4d-bd03-98dc7f8c5303	ACTIVE	\N	{}	{}	Deudhan Rai	9863677678	Father	\N	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:01.513	2026-09-15 02:21:01.513	OTHER	Nepali	NONE	f	NONE	\N	ILAM	Mai	6	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
28b63a93-6c2e-4441-a296-4a584d7d9545	bf7830bd-fcf0-4cab-b783-2f6633e3b339	GM_109	29	2063-05-05 00:00:00	male	A+	Nepali	\N	\N	\N	\N	2025-07-17 00:00:00	2025-07-17 00:00:00	\N	\N	2082-2083	2dcf7d77-6f31-4e65-b72d-ad63cab09941	\N	8988b125-47be-4b4d-bd03-98dc7f8c5303	ACTIVE	\N	{}	{}	Purna Kumar Limbu	9817038147	Father	\N	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:01.667	2026-09-15 02:21:01.667	OTHER	Nepali	NONE	f	NONE	\N	JHAPA	Shivasatakshi	3	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
ffa4274b-033c-49c6-8847-d63d56c66814	9aec1a4c-0a8e-44a4-9d6f-10f721d20ca1	GM_110	30	2064-10-28 00:00:00	female	A+	Nepali	\N	\N	\N	\N	2025-07-17 00:00:00	2025-07-17 00:00:00	\N	\N	2082-2083	2dcf7d77-6f31-4e65-b72d-ad63cab09941	\N	8988b125-47be-4b4d-bd03-98dc7f8c5303	ACTIVE	\N	{}	{}	Renu Shrestha	9861991624	Mother	\N	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:01.812	2026-09-15 02:21:01.812	OTHER	Nepali	NONE	f	NONE	\N	JHAPA	Buddhashanti	5	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
2be18d97-25d4-4692-a295-79717358aad2	7b6d74c4-8799-4468-b2dd-cd262c60abcc	GM_111	31	2063-08-27 00:00:00	female	O+	Nepali	\N	\N	\N	\N	2025-07-17 00:00:00	2025-07-17 00:00:00	\N	\N	2082-2083	2dcf7d77-6f31-4e65-b72d-ad63cab09941	\N	8988b125-47be-4b4d-bd03-98dc7f8c5303	ACTIVE	\N	{}	{}	Renuka Tamang	9806066385	Mother	\N	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:01.962	2026-09-15 02:21:01.962	OTHER	Nepali	NONE	f	NONE	\N	JHAPA	Arjundhara	1	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
8026f04a-027a-4a7c-bb99-cbd4ddedfe04	34751751-a649-4758-bffe-0ee347318931	GM_112	32	2064-02-28 00:00:00	female	\N	Nepali	\N	\N	\N	\N	2025-07-17 00:00:00	2025-07-17 00:00:00	\N	\N	2082-2083	2dcf7d77-6f31-4e65-b72d-ad63cab09941	\N	8988b125-47be-4b4d-bd03-98dc7f8c5303	ACTIVE	\N	{}	{}	Shyam Niroula	9842625085	Father	\N	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:02.166	2026-09-15 02:21:02.166	OTHER	Nepali	NONE	f	NONE	\N	JHAPA	Buddhashanti	2	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
5d1c9d0e-794c-4718-bb39-a60bf6a2cf4e	6a5ada94-06df-42b7-9ecc-3b7713c4f8f1	GM_113	33	2064-10-26 00:00:00	female	\N	Nepali	\N	\N	\N	\N	2025-07-17 00:00:00	2025-07-17 00:00:00	\N	\N	2082-2083	2dcf7d77-6f31-4e65-b72d-ad63cab09941	\N	8988b125-47be-4b4d-bd03-98dc7f8c5303	ACTIVE	\N	{}	{}	Nirmal Baral	9842676291	Father	\N	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:02.317	2026-09-15 02:21:02.317	OTHER	Nepali	NONE	f	NONE	\N	JHAPA	Arjundhara	6	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
78e954e5-40a0-43da-8c7e-f631749676ee	51b0664a-c46b-4362-943e-e4ae68bfc6cb	GM_114	34	2067-09-03 00:00:00	female	\N	Nepali	\N	\N	\N	\N	2025-07-17 00:00:00	2025-07-17 00:00:00	\N	\N	2082-2083	2dcf7d77-6f31-4e65-b72d-ad63cab09941	\N	8988b125-47be-4b4d-bd03-98dc7f8c5303	ACTIVE	\N	{}	{}	Laxu Rai	9816985234	Father	\N	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:02.468	2026-09-15 02:21:02.468	OTHER	Nepali	NONE	f	NONE	\N	JHAPA	Kankai	7	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
fed03ca2-c54d-41bd-8019-b5a6274efcf1	ec31c9bc-60cf-4a0d-83d3-4adfacadac0d	GM_115	35	2062-06-20 00:00:00	female	B+	Nepali	\N	\N	\N	\N	2025-07-17 00:00:00	2025-07-17 00:00:00	\N	\N	2082-2083	2dcf7d77-6f31-4e65-b72d-ad63cab09941	\N	8988b125-47be-4b4d-bd03-98dc7f8c5303	ACTIVE	\N	{}	{}	Bishal Rai	9844652368	Father	\N	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:02.622	2026-09-15 02:21:02.622	OTHER	Nepali	NONE	f	NONE	\N	TAPLEJUNG	Phaktanglung	4	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
c88b81e4-0942-47a8-8e56-7e247d5afdec	97ccd5bd-f2cd-465e-9e12-3ec8384417ea	GM_116	36	2063-01-05 00:00:00	male	\N	Nepali	\N	\N	\N	\N	2025-07-17 00:00:00	2025-07-17 00:00:00	\N	\N	2082-2083	2dcf7d77-6f31-4e65-b72d-ad63cab09941	\N	8988b125-47be-4b4d-bd03-98dc7f8c5303	ACTIVE	\N	{}	{}	Sita Gautam	9762603973	Mother	\N	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:02.774	2026-09-15 02:21:02.774	OTHER	Nepali	NONE	f	NONE	\N	JHAPA	Buddhashanti	1	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
6eea8b67-76bb-491f-a560-637be2064977	a5fb6cdb-c482-4188-8985-8ff5c6852d73	GM_117	37	2065-08-14 00:00:00	male	\N	Nepali	\N	\N	\N	\N	2025-07-17 00:00:00	2025-07-17 00:00:00	\N	\N	2082-2083	2dcf7d77-6f31-4e65-b72d-ad63cab09941	\N	8988b125-47be-4b4d-bd03-98dc7f8c5303	ACTIVE	\N	{}	{}	Surendra Rai	9862659594	Father	\N	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:02.922	2026-09-15 02:21:02.922	OTHER	Nepali	NONE	f	NONE	\N	TAPLEJUNG	Yamphudin	\N	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
5ebe6585-f7d9-4f50-9cf2-7c4688fd4d09	7182a438-7b76-4d66-aad8-2b00e9dd7b58	GM_118	38	2064-06-08 00:00:00	female	\N	Nepali	\N	\N	\N	\N	2025-07-17 00:00:00	2025-07-17 00:00:00	\N	\N	2082-2083	2dcf7d77-6f31-4e65-b72d-ad63cab09941	\N	8988b125-47be-4b4d-bd03-98dc7f8c5303	ACTIVE	\N	{}	{}	Sarita Dhunagana	9825916189	Mother	\N	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:03.064	2026-09-15 02:21:03.064	OTHER	Nepali	NONE	f	NONE	\N	ILAM	Phakphokthum	2	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
9831ce52-df30-4cee-a270-3b761d58b157	43d92d1f-bf5e-440c-92ad-2b6d4742465e	GM_119	39	2066-08-04 00:00:00	female	A+	Nepali	\N	\N	\N	\N	2025-07-17 00:00:00	2025-07-17 00:00:00	\N	\N	2082-2083	2dcf7d77-6f31-4e65-b72d-ad63cab09941	\N	8988b125-47be-4b4d-bd03-98dc7f8c5303	ACTIVE	\N	{}	{}	Radhika Rajbanshi	9815000218	Mother	\N	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:03.214	2026-09-15 02:21:03.214	OTHER	Nepali	NONE	f	NONE	\N	JHAPA	Barhadashi	3	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
ad873ad7-e21d-4380-b695-1f9b7077afe2	463b16dd-bfdb-4e31-9ce0-c2c1a87ed171	GM_120	40	2064-07-26 00:00:00	male	\N	Nepali	\N	\N	\N	\N	2025-07-17 00:00:00	2025-07-17 00:00:00	\N	\N	2082-2083	2dcf7d77-6f31-4e65-b72d-ad63cab09941	\N	8988b125-47be-4b4d-bd03-98dc7f8c5303	ACTIVE	\N	{}	{}	Nira Shrestha	9741763767	Mother	\N	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:03.375	2026-09-15 02:21:03.375	OTHER	Nepali	NONE	f	NONE	\N	JHAPA	Buddhashanti	1	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
b43eae50-375f-4a71-89ad-1229bfc91b45	07dd0ba3-aef3-4aa9-bb65-62639a5f9375	GM_121	13	2064-04-17 00:00:00	female	O+	Nepali	Hindu	\N	\N	\N	2026-07-17 00:00:00	2026-07-17 00:00:00	\N	\N	2083-2084	f4809079-094a-459b-86f7-239d4f6f62e9	\N	c66c61a8-88b2-458b-9af1-2c57dfc9f5ac	ACTIVE	\N	{}	{}	Pabitra Adhikari	9814037231	Mother	\N	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:03.529	2026-09-15 02:21:03.529	BRAHMIN_CHHETRI	Nepali	NONE	f	NONE	\N	Jhapa	Buddhashanti	2	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
f7bfd93e-85a0-41e6-9df8-5cf4409f41ba	04eb5192-11c6-46d4-a0c5-9f22a655ae67	GM_122	23	2067-03-09 00:00:00	female	B+	Nepali	Hindu	\N	\N	\N	2026-07-17 00:00:00	2026-07-17 00:00:00	\N	\N	2083-2084	f4809079-094a-459b-86f7-239d4f6f62e9	\N	c66c61a8-88b2-458b-9af1-2c57dfc9f5ac	ACTIVE	\N	{}	{}	Hima devi katuwal	9814997426	Mother	\N	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:03.678	2026-09-15 02:21:03.678	BRAHMIN_CHHETRI	Nepali	NONE	f	NONE	\N	Morang	Budhiganga	7	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
a050e350-82d5-4e1d-9ff7-068efa5f0c60	b3a66b89-ea6a-493a-8d9e-e1978af7aff8	GM_123	32	2058-10-05 00:00:00	male	O+	Nepali	Islam	\N	\N	\N	2026-07-17 00:00:00	2026-07-17 00:00:00	\N	\N	2083-2084	f4809079-094a-459b-86f7-239d4f6f62e9	\N	c66c61a8-88b2-458b-9af1-2c57dfc9f5ac	ACTIVE	\N	{}	{}	Jar Ali Miya	9804926190	Father	\N	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:03.825	2026-09-15 02:21:03.825	MUSLIM	Urdu	NONE	f	NONE	\N	Jhapa	Jhapa	1	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
bbd1ad08-fe70-46c4-b844-fbb44b0d261e	ae09c44e-522b-4c4d-b86b-1524e4504197	GM_124	12	2002-07-12 00:00:00	female	O-	Nepali	Hindu	\N	\N	\N	2026-07-17 00:00:00	2026-07-17 00:00:00	\N	\N	2083-2084	f4809079-094a-459b-86f7-239d4f6f62e9	\N	c66c61a8-88b2-458b-9af1-2c57dfc9f5ac	ACTIVE	\N	{}	{}	Rudra kumar chapagain	9842745323	Father	\N	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:03.972	2026-09-15 02:21:03.972	BRAHMIN_CHHETRI	Nepali	NONE	f	NONE	\N	Jhapa	Budhashanti	7	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
a2534d7f-8b3a-48ff-ad55-39baf194410d	304a6ec9-a679-426a-921e-c42b18ba4948	GM_125	8	2009-12-26 00:00:00	female	AB+	Nepali	Kirat	\N	\N	\N	2026-07-17 00:00:00	2026-07-17 00:00:00	\N	\N	2083-2084	f4809079-094a-459b-86f7-239d4f6f62e9	\N	c66c61a8-88b2-458b-9af1-2c57dfc9f5ac	ACTIVE	\N	{}	{}	\N	9817934962	Mother	\N	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:04.122	2026-09-15 02:21:04.122	JANAJATI	Nepali	NONE	f	NONE	\N	jhapa	Haldibari	1	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
18c08113-6771-427c-a1a3-5c707dda5c2d	9b2d1c10-9879-467a-a692-ea0a3c4ad8ee	GM_126	36	2065-04-04 00:00:00	female	AB+	Nepali	Hindu	\N	\N	\N	2026-07-17 00:00:00	2026-07-17 00:00:00	\N	\N	2083-2084	f4809079-094a-459b-86f7-239d4f6f62e9	\N	c66c61a8-88b2-458b-9af1-2c57dfc9f5ac	ACTIVE	\N	{}	{}	Krishna pradhan	9860283665	Mother	\N	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:04.268	2026-09-15 02:21:04.268	JANAJATI	Nepali	NONE	f	NONE	\N	Ilam	\N	3	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
87d94f69-af40-4cc7-acd8-777b710048c9	876be613-725a-4ea1-8f0d-90aa1277ace8	GM_127	28	2068-08-15 00:00:00	male	\N	Nepali	Hindu	\N	\N	\N	2026-07-17 00:00:00	2026-07-17 00:00:00	\N	\N	2083-2084	f4809079-094a-459b-86f7-239d4f6f62e9	\N	c66c61a8-88b2-458b-9af1-2c57dfc9f5ac	ACTIVE	\N	{}	{}	Parsuram pokhrel	9807773318	Father	\N	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:04.42	2026-09-15 02:21:04.42	BRAHMIN_CHHETRI	Nepali	NONE	f	NONE	\N	Jhapa	Kankai	3	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
c1d7f24b-1588-4f41-aedc-1ba35b9513ce	0e55e57b-8248-4d6a-b367-76cd4523cc0f	GM_128	35	2082-10-20 00:00:00	male	B+	Nepali	Islam	\N	\N	\N	2026-07-17 00:00:00	2026-07-17 00:00:00	\N	\N	2083-2084	f4809079-094a-459b-86f7-239d4f6f62e9	\N	c66c61a8-88b2-458b-9af1-2c57dfc9f5ac	ACTIVE	\N	{}	{}	\N	9815998932	Father	\N	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:04.577	2026-09-15 02:21:04.577	MUSLIM	Nepali	NONE	f	NONE	\N	Jhapa	Jhapa	5	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
f0439988-f1eb-4bbc-83fc-8ce629eb2c7e	d90ee3a5-88e0-40f2-97d1-da77dc4eb570	GM_129	10	2067-02-20 00:00:00	male	\N	Nepali	Hindu	\N	\N	\N	2026-07-17 00:00:00	2026-07-17 00:00:00	\N	\N	2083-2084	f4809079-094a-459b-86f7-239d4f6f62e9	\N	c66c61a8-88b2-458b-9af1-2c57dfc9f5ac	ACTIVE	\N	{}	{}	Mausami mabo	9824932126	Siblings	\N	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:04.728	2026-09-15 02:21:04.728	OTHER	Nepali	NONE	f	NONE	\N	Pachthar	Yangwarak	4	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
1ebeb417-e5de-4e5b-8a50-1cdcff8098cc	739635ab-1f9a-407f-8fee-576623d93fe2	GM_130	29	2058-06-15 00:00:00	male	O+	Nepali	Hindu	\N	\N	\N	2026-07-17 00:00:00	2026-07-17 00:00:00	\N	\N	2083-2084	f4809079-094a-459b-86f7-239d4f6f62e9	\N	c66c61a8-88b2-458b-9af1-2c57dfc9f5ac	ACTIVE	\N	{}	{}	Diksha Guragain	9816060509	Wife	\N	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:04.883	2026-09-15 02:21:04.883	BRAHMIN_CHHETRI	Nepali	NONE	f	NONE	\N	Jhapa	Birtamode	3	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
db44ad62-99ee-407b-ae50-48132518d905	3b6e86d2-469e-48d0-ab06-a0668814d63f	GM_131	6	2066-12-30 00:00:00	male	B+	Nepali	Buddhist	\N	\N	\N	2026-07-17 00:00:00	2026-07-17 00:00:00	\N	\N	2083-2084	f4809079-094a-459b-86f7-239d4f6f62e9	\N	c66c61a8-88b2-458b-9af1-2c57dfc9f5ac	ACTIVE	\N	{}	{}	Narmit Lapcha	9763526100	Didi	\N	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:05.04	2026-09-15 02:21:05.04	JANAJATI	Nepali	NONE	f	NONE	\N	Ilam	Rong	2	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
3d7b3931-b16f-4e5a-879d-29ca4981589b	4a4d6610-a6fd-4538-a5c5-f0b85bf0e7cf	GM_132	27	2006-06-07 00:00:00	female	\N	Nepali	Hindu	\N	\N	\N	2026-07-17 00:00:00	2026-07-17 00:00:00	\N	\N	2083-2084	f4809079-094a-459b-86f7-239d4f6f62e9	\N	c66c61a8-88b2-458b-9af1-2c57dfc9f5ac	ACTIVE	\N	{}	{}	Bhim Khatiwada	9749226953	Father	\N	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:05.185	2026-09-15 02:21:05.185	BRAHMIN_CHHETRI	Nepali	NONE	f	NONE	\N	Jhapa	Buddhashanti	3	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
5ef248d2-f0b5-4103-8741-5742bbfa5a2b	bf6e93a1-0a2d-4b45-9256-b59a2d8d00c1	GM_133	15	2006-10-02 00:00:00	female	B+	Nepali	Hindu	\N	\N	\N	2026-07-17 00:00:00	2026-07-17 00:00:00	\N	\N	2083-2084	f4809079-094a-459b-86f7-239d4f6f62e9	\N	c66c61a8-88b2-458b-9af1-2c57dfc9f5ac	ACTIVE	\N	{}	{}	Surya Narayan rajbanshi	9824926973	Father	\N	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:05.343	2026-09-15 02:21:05.343	BRAHMIN_CHHETRI	Nepali	NONE	f	NONE	\N	Jhapa	Kachankawal	7	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
ba1dffcd-2518-4eef-b4e2-0ad9427c24b8	8dd778dc-7861-4f44-8db0-9be80c58d7d8	GM_135	5	2005-07-25 00:00:00	female	AB+	Nepali	Buddhist	\N	\N	\N	2026-07-17 00:00:00	2026-07-17 00:00:00	\N	\N	2083-2084	f4809079-094a-459b-86f7-239d4f6f62e9	\N	c66c61a8-88b2-458b-9af1-2c57dfc9f5ac	ACTIVE	\N	{}	{}	Priya Raj Tamang	9815984753	Father	\N	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:05.697	2026-09-15 02:21:05.697	JANAJATI	Nepali	NONE	f	NONE	\N	Jhapa	BuddhaShanti	4	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
05105203-0c44-4af9-8bc9-8319818fc407	5ec040c2-e2a2-4d70-b2a4-692c19af345e	GM_136	34	2009-10-27 00:00:00	female	\N	Nepali	Hindu	\N	\N	\N	2026-07-17 00:00:00	2026-07-17 00:00:00	\N	\N	2083-2084	f4809079-094a-459b-86f7-239d4f6f62e9	\N	c66c61a8-88b2-458b-9af1-2c57dfc9f5ac	ACTIVE	\N	{}	{}	Mayadevi Shahi	9869989046	Mummy	\N	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:05.842	2026-09-15 02:21:05.842	BRAHMIN_CHHETRI	Nepali	NONE	f	NONE	\N	Humla	Chankheli	2	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
2625baea-1cd9-464d-bc7a-5f14e8003147	c5a86f93-3966-416e-ad1c-8f6122806e74	GM_137	11	2007-11-13 00:00:00	female	B	Nepali	Kirat	\N	\N	\N	2026-07-17 00:00:00	2026-07-17 00:00:00	\N	\N	2083-2084	f4809079-094a-459b-86f7-239d4f6f62e9	\N	c66c61a8-88b2-458b-9af1-2c57dfc9f5ac	ACTIVE	\N	{}	{}	Ramala limbu	9816040982	Aunty	\N	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:05.988	2026-09-15 02:21:05.988	JANAJATI	Nepali	NONE	f	NONE	\N	Ilam	Deumai	2	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
3b659a0b-560a-4766-a41a-2f5dc0718389	ff7dcce6-19f3-473c-982c-389c69c55051	GM_138	20	2065-07-04 00:00:00	male	B	Nepali	Hindu	\N	\N	\N	2026-07-17 00:00:00	2026-07-17 00:00:00	\N	\N	2083-2084	f4809079-094a-459b-86f7-239d4f6f62e9	\N	c66c61a8-88b2-458b-9af1-2c57dfc9f5ac	ACTIVE	\N	{}	{}	Bhola yadav	9823651060	Father	\N	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:06.151	2026-09-15 02:21:06.151	OTHER	Maithili	NONE	f	NONE	\N	Shivasatashi	Shivasatashi	6	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
d3ae764c-c8f7-4b99-bbf1-d3ad6f99b16e	25d5a550-b9b5-45b2-a724-125363f1fcd2	GM_139	2	2067-01-17 00:00:00	female	O+	Nepali	Hindu	\N	\N	\N	2026-07-17 00:00:00	2026-07-17 00:00:00	\N	\N	2083-2084	f4809079-094a-459b-86f7-239d4f6f62e9	\N	c66c61a8-88b2-458b-9af1-2c57dfc9f5ac	ACTIVE	\N	{}	{}	Ram Bali shah	9815902406	Father	\N	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:06.297	2026-09-15 02:21:06.297	OTHER	Nepali	NONE	f	NONE	\N	Jhapa	Birtamode	4	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
a502fae8-bbd0-40e1-8816-0fbf45041571	710eca8d-2c57-403f-9374-f32cd089e071	GM_140	37	2007-06-01 00:00:00	female	O+	Nepali	Hindu	\N	\N	\N	2026-07-17 00:00:00	2026-07-17 00:00:00	\N	\N	2083-2084	f4809079-094a-459b-86f7-239d4f6f62e9	\N	c66c61a8-88b2-458b-9af1-2c57dfc9f5ac	ACTIVE	\N	{}	{}	\N	9816024047	\N	\N	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:06.444	2026-09-15 02:21:06.444	BRAHMIN_CHHETRI	Nepali	NONE	f	NONE	\N	Jhapa	Dhulabari jhapa	11	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
9fbb96ce-e7b8-447a-bfd9-3e64322fdb9e	6448d5b6-e7fb-4bd9-bdbe-ef6c33be50d7	GM_141	18	2066-02-25 00:00:00	female	B	Nepali	Hindu	\N	\N	\N	2026-07-17 00:00:00	2026-07-17 00:00:00	\N	\N	2083-2084	f4809079-094a-459b-86f7-239d4f6f62e9	\N	c66c61a8-88b2-458b-9af1-2c57dfc9f5ac	ACTIVE	\N	{}	{}	Gopal Rajbanshi	9828409244	\N	\N	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:06.59	2026-09-15 02:21:06.59	JANAJATI	Nepali	NONE	f	NONE	\N	Jhapa	Kachankawal	7	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
d86584aa-3d88-48c3-9f0d-ad3fe1296e4c	fd31542a-9d96-494f-ad06-8a15fbbe64d7	GM_142	3	2006-04-27 00:00:00	female	\N	Nepali	Hindu	\N	\N	\N	2026-07-17 00:00:00	2026-07-17 00:00:00	\N	\N	2083-2084	f4809079-094a-459b-86f7-239d4f6f62e9	\N	c66c61a8-88b2-458b-9af1-2c57dfc9f5ac	ACTIVE	\N	{}	{}	Devi Prasad Gautam	9842656098	Father- Daughter	\N	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:06.737	2026-09-15 02:21:06.737	BRAHMIN_CHHETRI	Nepali	NONE	f	NONE	\N	Jhapa	Arjundhara	8	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
c2345d40-00dd-4e42-9191-360c37901de0	fdfd56a0-875e-43d4-ac9b-03da84c5fd7e	GM_143	40	2067-09-08 00:00:00	female	\N	Nepali	Buddhist	\N	\N	\N	2026-07-17 00:00:00	2026-07-17 00:00:00	\N	\N	2083-2084	f4809079-094a-459b-86f7-239d4f6f62e9	\N	c66c61a8-88b2-458b-9af1-2c57dfc9f5ac	ACTIVE	\N	{}	{}	Chandra kala Gurung	9844668773	Thulomamu	\N	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:06.892	2026-09-15 02:21:06.892	JANAJATI	Nepali	NONE	f	NONE	\N	Taplejung	Municipality	8	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
4d6481e0-fa6b-407d-879c-aae0cbfdb504	ac75a356-bbeb-47a2-a919-4a4d541bb6d2	GM_144	25	2062-01-06 00:00:00	female	O+	Nepali	Hindu	\N	\N	\N	2026-07-17 00:00:00	2026-07-17 00:00:00	\N	\N	2083-2084	f4809079-094a-459b-86f7-239d4f6f62e9	\N	c66c61a8-88b2-458b-9af1-2c57dfc9f5ac	ACTIVE	\N	{}	{}	Gita Thapa	9816901552	Mother	\N	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:07.115	2026-09-15 02:21:07.115	BRAHMIN_CHHETRI	Nepali	NONE	f	NONE	\N	Jhapa	Buddhashanti	2	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
b55d8872-200b-41ea-bafa-883ee584f0bd	9fc54f2c-7cbb-41c4-acea-51c210b1011c	GM_145	7	2066-09-13 00:00:00	female	O+	Nepali	Hindu	\N	\N	\N	2026-07-17 00:00:00	2026-07-17 00:00:00	\N	\N	2083-2084	f4809079-094a-459b-86f7-239d4f6f62e9	\N	c66c61a8-88b2-458b-9af1-2c57dfc9f5ac	ACTIVE	\N	{}	{}	\N	9817958863	\N	\N	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:07.265	2026-09-15 02:21:07.265	BRAHMIN_CHHETRI	Nepali	NONE	f	NONE	\N	Jhapa	Kankai	5	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
77801ee0-4ee7-45ea-8b4d-07899b712d04	351e3db9-c92d-4f25-a519-f804a22c60b3	GM_146	39	2008-02-03 00:00:00	female	\N	Nepali	Kirat	\N	\N	\N	2026-07-17 00:00:00	2026-07-17 00:00:00	\N	\N	2083-2084	f4809079-094a-459b-86f7-239d4f6f62e9	\N	c66c61a8-88b2-458b-9af1-2c57dfc9f5ac	ACTIVE	\N	{}	{}	Muna chemjung limbu	9806003000	Mother	\N	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:07.403	2026-09-15 02:21:07.403	JANAJATI	Nepali	NONE	f	NONE	\N	Jhapa	Buddhashanti	3	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
362f9b3f-0a49-413e-a283-ef9736f9cef4	8453bfde-ec4d-47d9-8cf2-c6f94be1c0ce	GM_147	30	2063-02-25 00:00:00	female	\N	Nepali	Hindu	\N	\N	\N	2026-07-17 00:00:00	2026-07-17 00:00:00	\N	\N	2083-2084	f4809079-094a-459b-86f7-239d4f6f62e9	\N	c66c61a8-88b2-458b-9af1-2c57dfc9f5ac	ACTIVE	\N	{}	{}	Bal bhadur katuwal	9824942856	father	\N	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:07.551	2026-09-15 02:21:07.551	BRAHMIN_CHHETRI	Nepali	NONE	f	NONE	\N	Taplejung	Taplejung	10	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
5a36a84e-3c2c-45c0-ae95-d30896f18291	d0b5fd0d-2c10-49ae-9cb7-ee7d29d5ba4a	GM_148	16	2065-03-30 00:00:00	female	B+	Nepali	Hindu	\N	\N	\N	2026-07-17 00:00:00	2026-07-17 00:00:00	\N	\N	2083-2084	f4809079-094a-459b-86f7-239d4f6f62e9	\N	c66c61a8-88b2-458b-9af1-2c57dfc9f5ac	ACTIVE	\N	{}	{}	Kamal lal Rajbanshi	9814048194	Father	\N	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:07.696	2026-09-15 02:21:07.696	BRAHMIN_CHHETRI	Nepali	NONE	f	NONE	\N	Jhapa	Kachankawal	7	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
080bb62a-04c9-4312-a274-1c0d9ce4d7b1	f7e9e017-6ae8-47f5-bce5-0b8cdb6053fd	GM_149	9	2062-08-22 00:00:00	female	\N	Nepali	Hindu	\N	\N	\N	2026-07-17 00:00:00	2026-07-17 00:00:00	\N	\N	2083-2084	f4809079-094a-459b-86f7-239d4f6f62e9	\N	c66c61a8-88b2-458b-9af1-2c57dfc9f5ac	ACTIVE	\N	{}	{}	Ramkumar ganesh	9815085708	Father	\N	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:07.853	2026-09-15 02:21:07.853	BRAHMIN_CHHETRI	Nepali	NONE	f	NONE	\N	Jhapa	Kachankawal	4	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
c78019d0-43a9-48e5-8fa3-4748e039b54b	2add0cc2-c482-45ee-ba98-dd89696ed414	GM_150	31	2065-12-03 00:00:00	female	A+	Nepali	Hindu	\N	\N	\N	2026-07-17 00:00:00	2026-07-17 00:00:00	\N	\N	2083-2084	f4809079-094a-459b-86f7-239d4f6f62e9	\N	c66c61a8-88b2-458b-9af1-2c57dfc9f5ac	ACTIVE	\N	{}	{}	Sombati Rajbanshi	9814952353	Mother	\N	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:08	2026-09-15 02:21:08	JANAJATI	Nepali	NONE	f	NONE	\N	Jhapa	Kanchan kawal	2	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
4ca83221-0b06-4acd-ae68-aaf00c08dda6	39f7bf6a-b2e3-42ae-8788-b5cadbe82308	GM_151	22	2066-02-05 00:00:00	female	\N	Nepali	Hindu	\N	\N	\N	2026-07-17 00:00:00	2026-07-17 00:00:00	\N	\N	2083-2084	f4809079-094a-459b-86f7-239d4f6f62e9	\N	c66c61a8-88b2-458b-9af1-2c57dfc9f5ac	ACTIVE	\N	{}	{}	Babul Yadav	9825977392	Father	\N	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:08.147	2026-09-15 02:21:08.147	OTHER	Maithili	NONE	f	NONE	\N	Jhapa	Kachankwal	4	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
d311807f-7b4b-4a34-bd44-e440b52d94eb	a604e063-768a-47cd-9715-44854b9beb08	GM_152	31	2066-09-14 00:00:00	female	B+	Nepali	Hindu	\N	\N	\N	2024-07-16 00:00:00	2024-07-16 00:00:00	\N	\N	2081-2082	710487c9-6f76-4c12-812b-caa3fcf705f0	\N	6617e8df-2e90-47ba-af2c-17e241034de0	ACTIVE	\N	{}	{}	Tej Prasad Ingnam	9768816194	Father	\N	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:08.314	2026-09-15 02:21:08.314	JANAJATI	Nepali	NONE	f	NONE	\N	Terhathum	Aathrai	3	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
4a771037-f500-4761-b11c-c1b32ff40ae2	3f9f6f37-1612-41fc-ae80-c9fd00fe39b8	GM_153	3	2064-09-20 00:00:00	male	A+	Nepali	Hindu	\N	\N	\N	2024-07-16 00:00:00	2024-07-16 00:00:00	\N	\N	2081-2082	710487c9-6f76-4c12-812b-caa3fcf705f0	\N	6617e8df-2e90-47ba-af2c-17e241034de0	ACTIVE	\N	{}	{}	Lalit karki	9704070176	Father	\N	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:08.469	2026-09-15 02:21:08.469	BRAHMIN_CHHETRI	Nepali	NONE	f	NONE	\N	Jhapa	Mechinagar	4	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
2e78d4de-c73c-4aa4-aa12-a93f4e4e759e	ea2a9531-67c5-46f7-a61a-30afda34c789	GM_154	12	2003-12-12 00:00:00	female	B+	Nepali	Hindu	\N	\N	\N	2024-07-16 00:00:00	2024-07-16 00:00:00	\N	\N	2081-2082	710487c9-6f76-4c12-812b-caa3fcf705f0	\N	6617e8df-2e90-47ba-af2c-17e241034de0	ACTIVE	\N	{}	{}	Amar Singh Rajbanshi	9807900464	Father	\N	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:08.65	2026-09-15 02:21:08.65	JANAJATI	Nepali	NONE	f	NONE	\N	Jhapa	Kachankawal	2	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
87dc1878-9761-4994-bc7c-64ae2e7ff29c	2ac88102-b986-4036-a45b-b74c9fb6341e	GM_155	40	2063-12-23 00:00:00	female	B+	Nepali	Buddhist	\N	\N	\N	2024-07-16 00:00:00	2024-07-16 00:00:00	\N	\N	2081-2082	710487c9-6f76-4c12-812b-caa3fcf705f0	\N	6617e8df-2e90-47ba-af2c-17e241034de0	ACTIVE	\N	{}	{}	Rekha Gurung	9714534196	Mother	\N	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:08.846	2026-09-15 02:21:08.846	OTHER	Nepali	NONE	f	NONE	\N	Jhapa	Birtamode	4	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
9d917ac5-e663-4b20-ab4d-0aaf68682260	5f97a3f9-2484-4120-9806-c8ecdc5a8455	GM_156	1	2065-01-01 00:00:00	female	B+	Nepali	Kirat	\N	\N	\N	2024-07-16 00:00:00	2024-07-16 00:00:00	\N	\N	2081-2082	710487c9-6f76-4c12-812b-caa3fcf705f0	\N	6617e8df-2e90-47ba-af2c-17e241034de0	ACTIVE	\N	{}	{}	Ganesh prashad Mukhiya	9825908565	Father	\N	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:09.062	2026-09-15 02:21:09.062	JANAJATI	Nepali	NONE	f	NONE	\N	Jhapa	Mechinagar municipality	9	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
d91b8014-3089-400e-a25d-21acdceef77e	cb5f1f67-0c34-4270-9c56-87f38f1f48d8	GM_157	6	2062-03-05 00:00:00	female	A+	Nepali	Kirat	\N	\N	\N	2024-07-16 00:00:00	2024-07-16 00:00:00	\N	\N	2081-2082	710487c9-6f76-4c12-812b-caa3fcf705f0	\N	6617e8df-2e90-47ba-af2c-17e241034de0	ACTIVE	\N	{}	{}	Narmaya Limbu	9814978842	Mother	\N	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:09.227	2026-09-15 02:21:09.227	JANAJATI	Nepali	NONE	f	NONE	\N	jhapa	Arjundhara	10	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
08a9f541-e052-445f-81cb-83aa18f29f14	ecf761f5-acd8-4173-aecf-0a2ce457aca6	GM_158	36	2064-10-27 00:00:00	female	O+	Nepali	Kirat	\N	\N	\N	2024-07-16 00:00:00	2024-07-16 00:00:00	\N	\N	2081-2082	710487c9-6f76-4c12-812b-caa3fcf705f0	\N	6617e8df-2e90-47ba-af2c-17e241034de0	ACTIVE	\N	{}	{}	Dipika Rai	9702470094	Mother	\N	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:09.38	2026-09-15 02:21:09.38	JANAJATI	Nepali	NONE	f	NONE	\N	Jhapa	Budhashanti	4	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
9624e64a-248a-40f1-b2c0-e5d95da2aa07	c2145c89-0ded-4d57-8a49-db75ad7207e4	GM_159	39	2065-08-20 00:00:00	female	O+	Nepali	Hindu	\N	\N	\N	2024-07-16 00:00:00	2024-07-16 00:00:00	\N	\N	2081-2082	710487c9-6f76-4c12-812b-caa3fcf705f0	\N	6617e8df-2e90-47ba-af2c-17e241034de0	ACTIVE	\N	{}	{}	Nirmala Dhakal	9817960390	Mother	\N	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:09.541	2026-09-15 02:21:09.541	BRAHMIN_CHHETRI	Nepali	NONE	f	NONE	\N	Jhapa	Arjundhara Municipality	11	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
9fd134fc-b4fc-4c48-b857-ed904e298c9e	3b8fff57-5f22-4053-b7a6-6f7c2009a7fd	GM_160	32	2064-02-24 00:00:00	female	B+	Nepali	Hindu	\N	\N	\N	2024-07-16 00:00:00	2024-07-16 00:00:00	\N	\N	2081-2082	710487c9-6f76-4c12-812b-caa3fcf705f0	\N	6617e8df-2e90-47ba-af2c-17e241034de0	ACTIVE	\N	{}	{}	Chandra Ghimire	9824988609	Aunt and father	\N	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:09.691	2026-09-15 02:21:09.691	BRAHMIN_CHHETRI	Nepali	NONE	f	NONE	\N	Jhapa	Haldibari rural municipality	2	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
42c70e12-48ed-4579-a1a7-7731457d128a	b4b58f74-d31f-48c6-89ae-fdc82fdeb3ef	GM_161	21	2063-02-28 00:00:00	female	O+	Nepali	Buddhist	\N	\N	\N	2024-07-16 00:00:00	2024-07-16 00:00:00	\N	\N	2081-2082	710487c9-6f76-4c12-812b-caa3fcf705f0	\N	6617e8df-2e90-47ba-af2c-17e241034de0	ACTIVE	\N	{}	{}	Madan Kumar Ghising	9862115261	Father	\N	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:09.842	2026-09-15 02:21:09.842	JANAJATI	Nepali	NONE	f	NONE	\N	Bhojpur	Arun	1	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
f80ad954-a051-4fca-a24b-1f6afdb5ac50	b6867226-4381-463f-9ccd-bd0361b5d3a2	GM_162	14	2008-10-12 00:00:00	female	O+	Nepali	Kirat	\N	\N	\N	2024-07-16 00:00:00	2024-07-16 00:00:00	\N	\N	2081-2082	710487c9-6f76-4c12-812b-caa3fcf705f0	\N	6617e8df-2e90-47ba-af2c-17e241034de0	ACTIVE	\N	{}	{}	Nirmala Lingden	9709590889	Mother	\N	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:09.989	2026-09-15 02:21:09.989	JANAJATI	Nepali	NONE	f	NONE	\N	Panchthar	Yangwarak	2	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
7f924919-926d-4763-a26a-cda923240fe8	3a434897-6f26-48d7-8d43-14d56511e6c7	GM_163	23	2065-10-08 00:00:00	female	O+	Nepali	Hindu	\N	\N	\N	2024-07-16 00:00:00	2024-07-16 00:00:00	\N	\N	2081-2082	710487c9-6f76-4c12-812b-caa3fcf705f0	\N	6617e8df-2e90-47ba-af2c-17e241034de0	ACTIVE	\N	{}	{}	Tikaram Subedi	9840786587	Father	\N	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:10.154	2026-09-15 02:21:10.154	BRAHMIN_CHHETRI	Nepali	NONE	f	NONE	\N	Jhapa	Buddhashanti Rural Municipality	2	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
d3694fec-bb48-4fa3-add9-ccff9bc783a0	4cfafe62-cc52-4ee3-8633-1fbcc4663f0f	GM_164	33	2064-04-14 00:00:00	female	O+	Nepali	Hindu	\N	\N	\N	2024-07-16 00:00:00	2024-07-16 00:00:00	\N	\N	2081-2082	710487c9-6f76-4c12-812b-caa3fcf705f0	\N	6617e8df-2e90-47ba-af2c-17e241034de0	ACTIVE	\N	{}	{}	Usha Karki( Bharati)	9804963841	Mother	\N	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:10.295	2026-09-15 02:21:10.295	BRAHMIN_CHHETRI	Nepali	NONE	f	NONE	\N	Jhapa	Arjundhara	10	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
6bf88bf6-db33-4e46-a3ef-adea4afd1014	5352a676-f809-4a17-b838-f8d06d8a559a	GM_165	29	2008-05-15 00:00:00	male	B+	Nepali	Buddhist	\N	\N	\N	2024-07-16 00:00:00	2024-07-16 00:00:00	\N	\N	2081-2082	710487c9-6f76-4c12-812b-caa3fcf705f0	\N	6617e8df-2e90-47ba-af2c-17e241034de0	ACTIVE	\N	{}	{}	Ranjal Gurung	9817309845	Father	\N	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:10.44	2026-09-15 02:21:10.44	OTHER	Nepali	NONE	f	NONE	\N	Jhapa	Kachankawal	4	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
82c6aca2-97c5-45ff-852e-12bc6014a347	788386a3-2c4d-498b-94b0-366255dea30d	GM_166	28	2062-03-08 00:00:00	female	B+	Nepali	Hindu	\N	\N	\N	2024-07-16 00:00:00	2024-07-16 00:00:00	\N	\N	2081-2082	710487c9-6f76-4c12-812b-caa3fcf705f0	\N	6617e8df-2e90-47ba-af2c-17e241034de0	ACTIVE	\N	{}	{}	Jassu bhandari	9842744490	Mother	\N	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:10.585	2026-09-15 02:21:10.585	BRAHMIN_CHHETRI	Nepali	NONE	f	NONE	\N	Ilam	Maijogmai	1	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
d435e121-1f73-4753-8358-aa447b4df529	4901ed03-23d5-4826-b757-80585d8a0ca9	GM_167	16	2005-05-12 00:00:00	female	AB+	Nepali	Hindu	\N	\N	\N	2024-07-16 00:00:00	2024-07-16 00:00:00	\N	\N	2081-2082	710487c9-6f76-4c12-812b-caa3fcf705f0	\N	6617e8df-2e90-47ba-af2c-17e241034de0	ACTIVE	\N	{}	{}	Ratna Bahadur kadariya	9807928115/ 9817969919	Parents	\N	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:10.731	2026-09-15 02:21:10.731	BRAHMIN_CHHETRI	Nepali	NONE	f	NONE	\N	Dudhe jhapa	Shivasatakshi	11	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
ce48e4ab-8075-499f-96a4-1ae70c29f405	772ae2a5-b2b8-4781-89b8-f7fe7b9f51f0	GM_168	26	2066-06-01 00:00:00	female	AB+	Nepali	Kirat	\N	\N	\N	2024-07-16 00:00:00	2024-07-16 00:00:00	\N	\N	2081-2082	710487c9-6f76-4c12-812b-caa3fcf705f0	\N	6617e8df-2e90-47ba-af2c-17e241034de0	ACTIVE	\N	{}	{}	Bishnu Kumari Kongren	9814019016	Mother	\N	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:10.88	2026-09-15 02:21:10.88	JANAJATI	Nepali	NONE	f	NONE	\N	Ilam	Ilam	3	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
73103126-0d19-4098-a620-9c0efbc9a57a	374aeb6c-8018-4964-ac3f-0c76070a8940	GM_169	24	2006-12-21 00:00:00	female	B+	Nepali	Hindu	\N	\N	\N	2024-07-16 00:00:00	2024-07-16 00:00:00	\N	\N	2081-2082	710487c9-6f76-4c12-812b-caa3fcf705f0	\N	6617e8df-2e90-47ba-af2c-17e241034de0	ACTIVE	\N	{}	{}	Kumari Bhandari	9824089851	Mother	\N	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:11.031	2026-09-15 02:21:11.031	BRAHMIN_CHHETRI	Nepali	NONE	f	NONE	\N	Jhapa	Buddhashanti	3	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
20366473-6751-4dd0-98d2-03289381d856	ddfa5534-2267-49f3-aaca-ae79112966cb	GM_170	37	2005-01-24 00:00:00	female	B+	Nepali	Islam	\N	\N	\N	2024-07-16 00:00:00	2024-07-16 00:00:00	\N	\N	2081-2082	710487c9-6f76-4c12-812b-caa3fcf705f0	\N	6617e8df-2e90-47ba-af2c-17e241034de0	ACTIVE	\N	{}	{}	Md Akhtar Reja	9815367500	Father	\N	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:11.178	2026-09-15 02:21:11.178	MUSLIM	Urdu	NONE	f	NONE	\N	Morang	Sunbarshi	9	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
625ad8d6-ddb1-430c-a8d2-4cd6d50c71fb	9cac1143-edd5-408d-a203-930401c72047	GM_171	34	2065-04-01 00:00:00	female	B+	Nepali	Hindu	\N	\N	\N	2024-07-16 00:00:00	2024-07-16 00:00:00	\N	\N	2081-2082	710487c9-6f76-4c12-812b-caa3fcf705f0	\N	6617e8df-2e90-47ba-af2c-17e241034de0	ACTIVE	\N	{}	{}	Prabha Ingnam	9842013420	Mother	\N	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:11.328	2026-09-15 02:21:11.328	JANAJATI	Nepali	NONE	f	NONE	\N	Terathum	Aathrai Rural Municipality	3	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
bb7e821b-4f11-48ae-8501-0521aaac6bdf	43efeacf-a41e-4858-bc9b-25ba05584356	GM_172	11	2062-09-05 00:00:00	female	O+	Nepali	Hindu	\N	\N	\N	2024-07-16 00:00:00	2024-07-16 00:00:00	\N	\N	2081-2082	710487c9-6f76-4c12-812b-caa3fcf705f0	\N	6617e8df-2e90-47ba-af2c-17e241034de0	ACTIVE	\N	{}	{}	Parmila Rajbanshi	9814919085	Mother	\N	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:11.476	2026-09-15 02:21:11.476	OTHER	Nepali	NONE	f	NONE	\N	Jhapa	Kachankawal	6	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
e2114cce-1f5a-42eb-bd2a-44652d567a33	7ce20f17-7f94-4d94-96f5-dd56b2b9d6a2	GM_173	25	1996-07-21 00:00:00	female	B+	Nepali	Hindu	\N	\N	\N	2024-07-16 00:00:00	2024-07-16 00:00:00	\N	\N	2081-2082	710487c9-6f76-4c12-812b-caa3fcf705f0	\N	6617e8df-2e90-47ba-af2c-17e241034de0	ACTIVE	\N	{}	{}	Kumari Silwal	9816098316	Mother	\N	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:11.618	2026-09-15 02:21:11.618	DALIT	Nepali	NONE	f	NONE	\N	Jhapa	Mechinagar	2	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
39d69d17-bc8e-4b23-a524-b8801fb3b500	0b1c5d8e-66d5-42ad-90e1-72cd0aa624f3	GM_174	15	2062-10-03 00:00:00	female	AB+	Nepali	Kirat	\N	\N	\N	2024-07-16 00:00:00	2024-07-16 00:00:00	\N	\N	2081-2082	710487c9-6f76-4c12-812b-caa3fcf705f0	\N	6617e8df-2e90-47ba-af2c-17e241034de0	ACTIVE	\N	{}	{}	Krishna Sauden	9816051788	Father	\N	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:11.761	2026-09-15 02:21:11.761	JANAJATI	Nepali	NONE	f	NONE	\N	Ilam	Sandakpur	3	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
58c53c93-7160-4230-9927-0a7e31ba7437	c92e2a66-6b41-4031-b4ed-afc61172db2a	GM_175	38	2055-11-13 00:00:00	female	\N	Nepali	Hindu	\N	\N	\N	2024-07-16 00:00:00	2024-07-16 00:00:00	\N	\N	2081-2082	710487c9-6f76-4c12-812b-caa3fcf705f0	\N	6617e8df-2e90-47ba-af2c-17e241034de0	ACTIVE	\N	{}	{}	\N	9851116313	Husband	\N	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:11.903	2026-09-15 02:21:11.903	BRAHMIN_CHHETRI	Nepali	NONE	f	NONE	\N	Jhapa	Arjundhara	5	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
4885af10-de05-4f0e-9c69-73e51822afbc	172a8973-609e-42ab-95ce-65304b8b4754	GM_176	18	2006-08-31 00:00:00	female	B+	Nepali	Hindu	\N	\N	\N	2024-07-16 00:00:00	2024-07-16 00:00:00	\N	\N	2081-2082	710487c9-6f76-4c12-812b-caa3fcf705f0	\N	6617e8df-2e90-47ba-af2c-17e241034de0	ACTIVE	\N	{}	{}	Sabitra Bishwakarma	9824916065	Mother	\N	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:12.045	2026-09-15 02:21:12.045	DALIT	Nepali	NONE	f	NONE	\N	Jhapa	Bahradashi	7	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
6416c698-b63e-480b-ae00-b2c4b21f0745	7e3eb696-7ea0-43de-8574-af00e36d8042	GM_177	17	2066-05-06 00:00:00	female	B	Nepali	Hindu	\N	\N	\N	2024-07-16 00:00:00	2024-07-16 00:00:00	\N	\N	2081-2082	710487c9-6f76-4c12-812b-caa3fcf705f0	\N	6617e8df-2e90-47ba-af2c-17e241034de0	ACTIVE	\N	{}	{}	Suresh kumar chaudhary	9807383496	Father	\N	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:12.188	2026-09-15 02:21:12.188	OTHER	Nepali	NONE	f	NONE	\N	Sunsari	Ithari	15	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
6a98e9b4-14a5-4f17-afc0-1a67589fc701	c02524e5-0948-496d-ac04-61e9b1611397	GM_178	20	2065-03-22 00:00:00	female	AB+	Nepali	Hindu	\N	\N	\N	2024-07-16 00:00:00	2024-07-16 00:00:00	\N	\N	2081-2082	710487c9-6f76-4c12-812b-caa3fcf705f0	\N	6617e8df-2e90-47ba-af2c-17e241034de0	ACTIVE	\N	{}	{}	Gobinda Bhattarai	9842776209	Father	\N	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:12.344	2026-09-15 02:21:12.344	BRAHMIN_CHHETRI	Nepali	NONE	f	NONE	\N	Ilam	Phakphokthum	1	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
1a61b274-f622-4604-a147-15b11d938406	a0673ea2-b2df-4b24-8c23-6b337ccdf4ae	GM_179	30	2060-08-06 00:00:00	male	AB+	Nepali	Hindu	\N	\N	\N	2024-07-16 00:00:00	2024-07-16 00:00:00	\N	\N	2081-2082	710487c9-6f76-4c12-812b-caa3fcf705f0	\N	6617e8df-2e90-47ba-af2c-17e241034de0	ACTIVE	\N	{}	{}	Purna kumar saha	9814050255	Father	\N	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:12.487	2026-09-15 02:21:12.487	OTHER	Maithili	NONE	f	NONE	\N	Jhapa	Shivasatakshi	4	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
5b14765d-2846-4c56-af99-5937f1c9c25e	9e05bc83-f1b8-4cf3-8f23-b7dfa1fb759b	GM_180	2	2065-10-23 00:00:00	male	B+	Nepali	Hindu	\N	\N	\N	2024-07-16 00:00:00	2024-07-16 00:00:00	\N	\N	2081-2082	710487c9-6f76-4c12-812b-caa3fcf705f0	\N	6617e8df-2e90-47ba-af2c-17e241034de0	ACTIVE	\N	{}	{}	Ganesh Prasai	9804950957	Father	\N	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:12.643	2026-09-15 02:21:12.643	BRAHMIN_CHHETRI	Nepali	NONE	f	NONE	\N	Jhapa	Kankai	8	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
934c92f0-07e8-473e-8fed-59e64e4bbe55	5e2fd407-0bed-4a63-9d15-bfec738655bd	GM_134	1	2063-09-09 00:00:00	female	B+	Nepali	Hindu	\N	\N	\N	2026-07-17 00:00:00	2026-07-17 00:00:00	\N	\N	2083-2084	f4809079-094a-459b-86f7-239d4f6f62e9	\N	c66c61a8-88b2-458b-9af1-2c57dfc9f5ac	ACTIVE	\N	{}	{}	Bikash rai	9817095868	Father	\N	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:05.523	2026-09-16 07:00:43.386	JANAJATI	Nepali	NONE	f	NONE	\N	Jhapa	Buddhashanti	4	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
afc94d2f-a4d7-44e1-855c-3247740eddf8	bf408942-6e2c-43a7-8097-bc6957481b6c	ADM-2026-00102	17	\N	\N	\N	\N	\N	\N	\N	\N	2026-09-18 00:00:00	2026-09-18 00:00:00	\N	\N	2083-2084	f4809079-094a-459b-86f7-239d4f6f62e9	37764a73-ee8f-498b-92f4-a25d01f0e6c2	c66c61a8-88b2-458b-9af1-2c57dfc9f5ac	ACTIVE	\N	{}	{}	\N	\N	\N	\N	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-18 01:10:49.312	2026-09-18 01:15:03.141	OTHER	Nepali	NONE	f	NONE	\N	\N	\N	\N	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
67642f2b-c7d7-499d-9844-578cea6aa86e	a4d60530-f643-4020-93e5-98c6184929c5	ADM-2026-00103	18	\N	\N	\N	\N	\N	\N	\N	\N	2026-09-18 00:00:00	2026-09-18 00:00:00	\N	\N	2083-2084	f4809079-094a-459b-86f7-239d4f6f62e9	37764a73-ee8f-498b-92f4-a25d01f0e6c2	c66c61a8-88b2-458b-9af1-2c57dfc9f5ac	ACTIVE	\N	{}	{}	\N	\N	\N	\N	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-18 01:04:43.759	2026-09-18 01:15:56.373	OTHER	Nepali	NONE	f	NONE	\N	\N	\N	\N	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
9bc3b571-4ce0-4f1f-a87f-b869078d194f	53f4a3a4-c8c7-4199-9631-ca5ad20afa7b	ADM-2026-00104	24	\N	\N	\N	\N	\N	\N	\N	\N	2026-09-18 00:00:00	2026-09-18 00:00:00	\N	\N	2083-2084	f4809079-094a-459b-86f7-239d4f6f62e9	37764a73-ee8f-498b-92f4-a25d01f0e6c2	c66c61a8-88b2-458b-9af1-2c57dfc9f5ac	ACTIVE	\N	{}	{}	\N	\N	\N	\N	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-18 01:02:55.921	2026-09-18 01:16:38.407	OTHER	Nepali	NONE	f	NONE	\N	\N	\N	\N	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
4e76f9f3-42a3-48d9-b25a-a55c9f3cb914	9bcbbe3e-26fe-4f81-9a90-b95838e6d7cf	ADM-2026-00106	33	\N	\N	\N	\N	\N	\N	\N	\N	2026-09-18 00:00:00	2026-09-18 00:00:00	\N	\N	2083-2084	f4809079-094a-459b-86f7-239d4f6f62e9	37764a73-ee8f-498b-92f4-a25d01f0e6c2	c66c61a8-88b2-458b-9af1-2c57dfc9f5ac	ACTIVE	\N	{}	{}	\N	\N	\N	\N	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-18 01:09:08.744	2026-09-18 01:17:06.865	OTHER	Nepali	NONE	f	NONE	\N	\N	\N	\N	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
d3cb99d8-033f-4e02-bf03-14887f66de4d	dae84dfa-e15c-403e-910f-e956823dc743	ADM-2026-00107	39	\N	\N	\N	\N	\N	\N	\N	\N	2026-09-18 00:00:00	2026-09-18 00:00:00	\N	\N	2083-2084	f4809079-094a-459b-86f7-239d4f6f62e9	37764a73-ee8f-498b-92f4-a25d01f0e6c2	c66c61a8-88b2-458b-9af1-2c57dfc9f5ac	ACTIVE	\N	{}	{}	\N	\N	\N	\N	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-18 01:07:27.925	2026-09-18 01:17:17.727	OTHER	Nepali	NONE	f	NONE	\N	\N	\N	\N	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
199d9b5f-9223-4e59-a10a-be3b0647b7d5	a19d1bd7-7c19-4afc-b1d1-4a233b061e07	GM_134	1	2063-09-09 00:00:00	female	B+	Nepali	Hindu	\N	\N	\N	2026-07-17 00:00:00	2026-07-17 00:00:00	\N	\N	2083-2084	b4ae94fe-847e-4cb3-8633-4bd8c85c1a74	\N	bc12992d-51ef-4246-bd3c-8c85770dfa5b	ACTIVE	\N	{}	{}	Bikash rai	9817095868	Father	\N	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:02.836	2026-09-21 06:04:16.602	JANAJATI	Nepali	NONE	f	NONE	\N	Jhapa	Buddhashanti	4	80665ddd-74c4-48f7-91d0-975366c42f9a
520c267a-d59e-451a-9467-8d1b89be2434	7d08add2-3c37-4452-be4b-b3a9d7b018dc	ADM-2026-00101	14	\N	\N	\N	\N	\N	\N	\N	\N	2026-09-18 00:00:00	2026-09-18 00:00:00	\N	\N	2083-2084	f4809079-094a-459b-86f7-239d4f6f62e9	37764a73-ee8f-498b-92f4-a25d01f0e6c2	c66c61a8-88b2-458b-9af1-2c57dfc9f5ac	ACTIVE	\N	{}	{}	\N	\N	\N	\N	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-18 00:59:43.2	2026-09-18 01:14:33.354	OTHER	Nepali	NONE	f	NONE	\N	\N	\N	\N	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
04aa80f4-7051-4cc8-8264-8e1da32886c9	f11b4d90-97d1-4833-b30f-bc5293f3566a	ADM-2026-00105	26	\N	\N	\N	\N	\N	\N	\N	\N	2026-09-18 00:00:00	2026-09-18 00:00:00	\N	\N	2083-2084	f4809079-094a-459b-86f7-239d4f6f62e9	37764a73-ee8f-498b-92f4-a25d01f0e6c2	c66c61a8-88b2-458b-9af1-2c57dfc9f5ac	ACTIVE	\N	{}	{}	\N	\N	\N	\N	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-18 01:12:05.019	2026-09-18 01:16:54.636	OTHER	Nepali	NONE	f	NONE	\N	\N	\N	\N	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
9ed21f30-4ce4-4b93-9e8a-e668af598c23	b7a31242-85d4-47f7-aa61-72787b0b0139	ADM-2026-00108	4	\N	\N	\N	\N	\N	\N	\N	\N	2026-09-20 00:00:00	2026-09-20 00:00:00	\N	\N	2083-2084	f4809079-094a-459b-86f7-239d4f6f62e9	37764a73-ee8f-498b-92f4-a25d01f0e6c2	c66c61a8-88b2-458b-9af1-2c57dfc9f5ac	ACTIVE	\N	{}	{}	\N	\N	\N	\N	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-20 01:47:28.613	2026-09-20 01:48:27.274	OTHER	Nepali	NONE	f	NONE	\N	\N	\N	\N	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
aecb0c20-edde-47af-82f1-939ff1a7c2dc	aa65c443-27cf-4ba7-aa7b-b56499299a2a	ADM-2026-00109	4	\N	\N	\N	\N	\N	\N	\N	\N	2026-09-20 00:00:00	2026-09-20 00:00:00	\N	\N	2081-2082	710487c9-6f76-4c12-812b-caa3fcf705f0	8486be56-b226-428c-8e1d-b2866c6a2ec6	6617e8df-2e90-47ba-af2c-17e241034de0	ACTIVE	\N	{}	{}	\N	\N	\N	\N	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-20 02:17:25.124	2026-09-20 02:18:46.642	OTHER	Nepali	NONE	f	NONE	\N	\N	\N	\N	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
38fa0f42-9f9e-4000-af86-cd3660d725f2	c8aaa27e-d7ca-441e-a4d1-2d2f31c84909	ADM-2026-00110	\N	\N	\N	\N	\N	\N	\N	\N	\N	2026-09-20 00:00:00	2026-09-20 00:00:00	\N	\N	2081-2082	710487c9-6f76-4c12-812b-caa3fcf705f0	8486be56-b226-428c-8e1d-b2866c6a2ec6	6617e8df-2e90-47ba-af2c-17e241034de0	ACTIVE	\N	{}	{}	\N	\N	\N	\N	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-20 02:06:55.518	2026-09-20 02:19:13.077	OTHER	Nepali	NONE	f	NONE	\N	\N	\N	\N	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
6834a1df-49cd-4890-b08b-0268a7bce13e	f3cff09a-b68c-4659-b0d1-c9f2d0bb83dd	ADM-2026-00111	13	\N	\N	\N	\N	\N	\N	\N	\N	2026-09-20 00:00:00	2026-09-20 00:00:00	\N	\N	2081-2082	710487c9-6f76-4c12-812b-caa3fcf705f0	\N	6617e8df-2e90-47ba-af2c-17e241034de0	ACTIVE	\N	{}	{}	\N	\N	\N	\N	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-20 02:15:46.576	2026-09-20 02:19:21.079	OTHER	Nepali	NONE	f	NONE	\N	\N	\N	\N	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
ba173b3e-9060-471a-b19d-06d4b319667f	2e4e95a2-9cc4-4ebd-a1ad-c4c40e9d8647	ADM-2026-00112	\N	\N	\N	\N	\N	\N	\N	\N	\N	2026-09-20 00:00:00	2026-09-20 00:00:00	\N	\N	2081-2082	710487c9-6f76-4c12-812b-caa3fcf705f0	8486be56-b226-428c-8e1d-b2866c6a2ec6	6617e8df-2e90-47ba-af2c-17e241034de0	ACTIVE	\N	{}	{}	\N	\N	\N	\N	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-20 02:09:59.39	2026-09-20 02:19:29.081	OTHER	Nepali	NONE	f	NONE	\N	\N	\N	\N	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
86a1fdc1-0276-40b4-b597-da7ac141e5b0	23ed6525-d105-481e-9b61-72602fa64330	ADM-2026-00113	\N	\N	\N	\N	\N	\N	\N	\N	\N	2026-09-20 00:00:00	2026-09-20 00:00:00	\N	\N	2081-2082	710487c9-6f76-4c12-812b-caa3fcf705f0	8486be56-b226-428c-8e1d-b2866c6a2ec6	6617e8df-2e90-47ba-af2c-17e241034de0	ACTIVE	\N	{}	{}	\N	\N	\N	\N	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-20 01:56:46.051	2026-09-20 02:19:36.844	OTHER	Nepali	NONE	f	NONE	\N	\N	\N	\N	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
c44a15d0-4c18-44d9-862e-8e9e90e2d73e	04122ece-cc10-4d29-ace1-34c166ae56eb	ADM-2026-00114	27	\N	\N	\N	\N	\N	\N	\N	\N	2026-09-20 00:00:00	2026-09-20 00:00:00	\N	\N	2081-2082	710487c9-6f76-4c12-812b-caa3fcf705f0	\N	6617e8df-2e90-47ba-af2c-17e241034de0	ACTIVE	\N	{}	{}	\N	\N	\N	\N	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-20 02:14:12.713	2026-09-20 02:19:49.299	OTHER	Nepali	NONE	f	NONE	\N	\N	\N	\N	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
aa983246-6eb0-41b5-8dfa-5db890399960	6f431a8f-c958-442a-97e6-dec09271b4cd	ADM-2026-00115	22	\N	\N	\N	\N	\N	\N	\N	\N	2026-09-21 00:00:00	2026-09-21 00:00:00	\N	\N	2081-2082	710487c9-6f76-4c12-812b-caa3fcf705f0	8486be56-b226-428c-8e1d-b2866c6a2ec6	6617e8df-2e90-47ba-af2c-17e241034de0	ACTIVE	\N	{}	{}	\N	\N	\N	\N	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-21 06:59:09.753	2026-09-21 07:05:00.03	OTHER	Nepali	NONE	f	NONE	\N	\N	\N	\N	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
c3e43a8f-0a95-4482-b165-0d95a94ba791	594bcd2d-738e-45f7-85df-582c7c1eb50a	ADM-2026-00116	7	\N	\N	\N	\N	\N	\N	\N	\N	2026-09-21 00:00:00	2026-09-21 00:00:00	\N	\N	2081-2082	710487c9-6f76-4c12-812b-caa3fcf705f0	8486be56-b226-428c-8e1d-b2866c6a2ec6	6617e8df-2e90-47ba-af2c-17e241034de0	ACTIVE	\N	{}	{}	\N	\N	\N	\N	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-21 07:18:33.103	2026-09-21 07:20:14.773	OTHER	Nepali	NONE	f	NONE	\N	\N	\N	\N	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
6f9ed0c0-1731-4992-8ff1-7c48235adbf0	65b7375b-c83f-475a-9eaa-2a2e2d020550	ADM-2026-00117	7	\N	\N	\N	\N	\N	\N	\N	\N	2026-09-21 00:00:00	2026-09-21 00:00:00	\N	\N	2081-2082	710487c9-6f76-4c12-812b-caa3fcf705f0	8486be56-b226-428c-8e1d-b2866c6a2ec6	6617e8df-2e90-47ba-af2c-17e241034de0	ACTIVE	\N	{}	{}	\N	\N	\N	\N	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-21 07:17:06.378	2026-09-21 07:20:24.9	OTHER	Nepali	NONE	f	NONE	\N	\N	\N	\N	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
849535d1-3968-405d-a9fa-671487a56aa5	e1f958c8-960a-4515-b6d9-5d0e1426d046	ADM-2026-00118	9	\N	\N	\N	\N	\N	\N	\N	\N	2026-09-21 00:00:00	2026-09-21 00:00:00	\N	\N	2081-2082	710487c9-6f76-4c12-812b-caa3fcf705f0	8486be56-b226-428c-8e1d-b2866c6a2ec6	6617e8df-2e90-47ba-af2c-17e241034de0	ACTIVE	\N	{}	{}	\N	\N	\N	\N	b45207c2-7c2c-4014-b09c-a8129886eaad	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-21 07:19:43.659	2026-09-21 07:20:32.848	OTHER	Nepali	NONE	f	NONE	\N	\N	\N	\N	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
1466bd1b-1288-4ffb-88f0-b4b776096208	b59223fc-62bc-455a-88ca-a58c7d25b374	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	2083-2084	b4ae94fe-847e-4cb3-8633-4bd8c85c1a74	\N	bc12992d-51ef-4246-bd3c-8c85770dfa5b	INACTIVE	\N	{}	{}	\N	\N	\N	\N	16a39e45-0f61-4144-ba80-0e3cb3db751e	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-24 07:46:30.997	2026-09-24 07:46:31.145	OTHER	Nepali	NONE	f	NONE	\N	\N	\N	\N	80665ddd-74c4-48f7-91d0-975366c42f9a
\.


--
-- Data for Name: StudentScholarship; Type: TABLE DATA; Schema: public; Owner: sikshyastra
--

COPY public."StudentScholarship" (id, "studentId", "schemeId", "validFrom", "validUntil", status, "approvedBy", remarks, "revokedAt", "revokedBy", "revokeReason", "createdAt", "updatedAt", "schoolId") FROM stdin;
\.


--
-- Data for Name: StudentTimelineEntry; Type: TABLE DATA; Schema: public; Owner: sikshyastra
--

COPY public."StudentTimelineEntry" (id, "studentId", title, description, "entryType", category, priority, "occurredAt", "visibleToGuardian", "isConfidential", metadata, "createdBy", "createdAt", "updatedAt", "schoolId") FROM stdin;
0797d076-d152-4496-a1d1-54fef7d7d5d0	f397fa05-f2a4-4e54-aee1-4094e4885ca2	Admission — ADM-2026-00001	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2025-07-17 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "583e9044-5dd7-47ff-bcc0-2f29faf4dc20", "classId": "85aae11f-5e0f-4b5f-9faf-b3b94392ae70", "sectionId": null, "admissionId": "2603446b-5e32-4907-9bd7-e9d10f20dca6", "admissionNo": "ADM-2026-00001", "academicYear": "2082-2083"}	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:18:54.379	2026-09-15 02:18:54.379	80665ddd-74c4-48f7-91d0-975366c42f9a
fceb2b72-039a-4f09-b13c-44c3eb7dcab8	617d181b-5af9-4278-9209-565987aa9354	Admission — ADM-2026-00002	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2025-07-17 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "583e9044-5dd7-47ff-bcc0-2f29faf4dc20", "classId": "85aae11f-5e0f-4b5f-9faf-b3b94392ae70", "sectionId": null, "admissionId": "a3f72759-bcde-4b16-9ba4-23b04db12c14", "admissionNo": "ADM-2026-00002", "academicYear": "2082-2083"}	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:18:54.554	2026-09-15 02:18:54.554	80665ddd-74c4-48f7-91d0-975366c42f9a
7179d974-a3a0-4e62-bb27-546e4cc2d0f6	df7cc493-09e2-468e-92e9-2e9da0e30053	Admission — ADM-2026-00003	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2025-07-17 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "583e9044-5dd7-47ff-bcc0-2f29faf4dc20", "classId": "85aae11f-5e0f-4b5f-9faf-b3b94392ae70", "sectionId": null, "admissionId": "ee3a872e-a234-4a9b-847a-47609f0a6b57", "admissionNo": "ADM-2026-00003", "academicYear": "2082-2083"}	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:18:54.705	2026-09-15 02:18:54.705	80665ddd-74c4-48f7-91d0-975366c42f9a
3d2908f1-0df7-49a1-8227-e2d7457e8f46	3b7ff5fc-f137-4e22-ac88-f474a81e2699	Admission — ADM-2026-00004	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2025-07-17 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "583e9044-5dd7-47ff-bcc0-2f29faf4dc20", "classId": "85aae11f-5e0f-4b5f-9faf-b3b94392ae70", "sectionId": null, "admissionId": "556b780a-7cda-443e-aa2c-414c8d600ec9", "admissionNo": "ADM-2026-00004", "academicYear": "2082-2083"}	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:18:54.85	2026-09-15 02:18:54.85	80665ddd-74c4-48f7-91d0-975366c42f9a
1ab1eed9-aefd-4b81-a79d-d45b9ccc896a	82e1a36a-34d5-4b33-a87e-7b15f7fcca6d	Admission — ADM-2026-00005	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2025-07-17 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "583e9044-5dd7-47ff-bcc0-2f29faf4dc20", "classId": "85aae11f-5e0f-4b5f-9faf-b3b94392ae70", "sectionId": null, "admissionId": "6b4b20a7-185a-43ea-8557-2c70a339f026", "admissionNo": "ADM-2026-00005", "academicYear": "2082-2083"}	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:18:55.012	2026-09-15 02:18:55.012	80665ddd-74c4-48f7-91d0-975366c42f9a
98cb9ad8-228a-4044-9d4d-d1501d09174e	c78f40c5-4a46-4846-8bf9-6187a047a71c	Admission — ADM-2026-00006	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2025-07-17 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "583e9044-5dd7-47ff-bcc0-2f29faf4dc20", "classId": "85aae11f-5e0f-4b5f-9faf-b3b94392ae70", "sectionId": null, "admissionId": "452f0289-ebb7-4670-88de-170113b3e336", "admissionNo": "ADM-2026-00006", "academicYear": "2082-2083"}	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:18:55.164	2026-09-15 02:18:55.164	80665ddd-74c4-48f7-91d0-975366c42f9a
bfcb361f-9653-435f-bfb4-1db52ce86d26	3e1ef417-5772-4245-85ed-f6c50a82a714	Admission — ADM-2026-00007	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2025-07-17 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "583e9044-5dd7-47ff-bcc0-2f29faf4dc20", "classId": "85aae11f-5e0f-4b5f-9faf-b3b94392ae70", "sectionId": null, "admissionId": "c68910f2-7591-4d17-9120-64015fd63b37", "admissionNo": "ADM-2026-00007", "academicYear": "2082-2083"}	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:18:55.32	2026-09-15 02:18:55.32	80665ddd-74c4-48f7-91d0-975366c42f9a
314a1bda-c468-41a3-9649-f6a3209c6b83	e00a9c60-7d26-492a-9028-9520e3c124d6	Admission — ADM-2026-00008	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2025-07-17 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "583e9044-5dd7-47ff-bcc0-2f29faf4dc20", "classId": "85aae11f-5e0f-4b5f-9faf-b3b94392ae70", "sectionId": null, "admissionId": "2c914013-dce1-49a6-ab8d-848475525588", "admissionNo": "ADM-2026-00008", "academicYear": "2082-2083"}	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:18:55.466	2026-09-15 02:18:55.466	80665ddd-74c4-48f7-91d0-975366c42f9a
8ff406bf-fab5-4008-a7c6-b88f425af3a5	76a01650-3fd6-42da-9e2d-be9513340b80	Admission — ADM-2026-00009	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2025-07-17 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "583e9044-5dd7-47ff-bcc0-2f29faf4dc20", "classId": "85aae11f-5e0f-4b5f-9faf-b3b94392ae70", "sectionId": null, "admissionId": "f883acf6-2a93-4b2f-90ec-de861ee7083a", "admissionNo": "ADM-2026-00009", "academicYear": "2082-2083"}	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:18:55.626	2026-09-15 02:18:55.626	80665ddd-74c4-48f7-91d0-975366c42f9a
bc3bd2c8-07ab-4639-8c24-f7a8166b026c	ff456191-fc3e-4a0c-bce5-ed8d12c0cf8f	Admission — ADM-2026-00010	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2025-07-17 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "583e9044-5dd7-47ff-bcc0-2f29faf4dc20", "classId": "85aae11f-5e0f-4b5f-9faf-b3b94392ae70", "sectionId": null, "admissionId": "a3883980-6169-42c0-a6c0-231855fe87c6", "admissionNo": "ADM-2026-00010", "academicYear": "2082-2083"}	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:18:55.784	2026-09-15 02:18:55.784	80665ddd-74c4-48f7-91d0-975366c42f9a
9da06b6f-f941-4ed9-8ccb-1d2584bd66f2	6ccfc273-7614-4340-82ea-bfa92561d494	Admission — ADM-2026-00011	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2025-07-17 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "583e9044-5dd7-47ff-bcc0-2f29faf4dc20", "classId": "85aae11f-5e0f-4b5f-9faf-b3b94392ae70", "sectionId": null, "admissionId": "87f14645-867a-4e05-bec2-39d1131f9219", "admissionNo": "ADM-2026-00011", "academicYear": "2082-2083"}	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:18:55.926	2026-09-15 02:18:55.926	80665ddd-74c4-48f7-91d0-975366c42f9a
a5584d87-437a-4ec3-908e-aee165c1fb24	ab17fcb0-acbf-4db3-945a-cacbe9bacae6	Admission — ADM-2026-00012	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2025-07-17 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "583e9044-5dd7-47ff-bcc0-2f29faf4dc20", "classId": "85aae11f-5e0f-4b5f-9faf-b3b94392ae70", "sectionId": null, "admissionId": "5e3a348c-4ccf-430f-bb20-4466ad1bf0d3", "admissionNo": "ADM-2026-00012", "academicYear": "2082-2083"}	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:18:56.133	2026-09-15 02:18:56.133	80665ddd-74c4-48f7-91d0-975366c42f9a
91e51358-a3b2-49ee-9297-702b597fceb4	c61ae3fb-b9a2-4eb3-86a0-8fd2ff199ddf	Password reset via bulk action	Password reset in bulk by admin	password_reset	administrative	normal	2026-09-17 07:36:42.464	f	t	{"bulk": true}	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-17 07:36:42.568	2026-09-17 07:36:42.568	80665ddd-74c4-48f7-91d0-975366c42f9a
5049b068-f79d-4d34-a1ac-6763e340baa6	c2d6de97-20c8-47b4-a67c-ee6cf5fa6e56	Admission — ADM-2026-00013	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2025-07-17 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "583e9044-5dd7-47ff-bcc0-2f29faf4dc20", "classId": "85aae11f-5e0f-4b5f-9faf-b3b94392ae70", "sectionId": null, "admissionId": "118846ea-7788-4a85-be13-172361c56cbe", "admissionNo": "ADM-2026-00013", "academicYear": "2082-2083"}	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:18:56.281	2026-09-15 02:18:56.281	80665ddd-74c4-48f7-91d0-975366c42f9a
ac741a5f-2589-4447-a205-2c5363f4bafd	cb0d831a-9fda-4642-a343-24cc887d7636	Admission — ADM-2026-00014	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2025-07-17 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "583e9044-5dd7-47ff-bcc0-2f29faf4dc20", "classId": "85aae11f-5e0f-4b5f-9faf-b3b94392ae70", "sectionId": null, "admissionId": "2acb56d1-80a2-4c99-8aa8-50746cddd98e", "admissionNo": "ADM-2026-00014", "academicYear": "2082-2083"}	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:18:56.433	2026-09-15 02:18:56.433	80665ddd-74c4-48f7-91d0-975366c42f9a
62109bde-e173-4b6f-a05f-ebbda3889547	df29949d-f4ea-496b-b490-ce3a65c9063d	Admission — ADM-2026-00015	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2025-07-17 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "583e9044-5dd7-47ff-bcc0-2f29faf4dc20", "classId": "85aae11f-5e0f-4b5f-9faf-b3b94392ae70", "sectionId": null, "admissionId": "b8d9ce67-c3d9-4b69-bb0c-70790bd0c820", "admissionNo": "ADM-2026-00015", "academicYear": "2082-2083"}	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:18:56.586	2026-09-15 02:18:56.586	80665ddd-74c4-48f7-91d0-975366c42f9a
279d54d2-827a-4b0b-a10c-627eb099f6f6	63b307ee-6c93-46fb-bde2-fb6530e3682b	Admission — ADM-2026-00016	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2025-07-17 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "583e9044-5dd7-47ff-bcc0-2f29faf4dc20", "classId": "85aae11f-5e0f-4b5f-9faf-b3b94392ae70", "sectionId": null, "admissionId": "fd6fd731-4f6b-444d-9863-fd071357d88d", "admissionNo": "ADM-2026-00016", "academicYear": "2082-2083"}	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:18:56.74	2026-09-15 02:18:56.74	80665ddd-74c4-48f7-91d0-975366c42f9a
a3136d81-97cb-4eb4-be03-afd90b9f36d7	83149643-6497-46ff-88dc-1bf128208dbf	Admission — ADM-2026-00017	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2025-07-17 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "583e9044-5dd7-47ff-bcc0-2f29faf4dc20", "classId": "85aae11f-5e0f-4b5f-9faf-b3b94392ae70", "sectionId": null, "admissionId": "cf600501-04a6-4b38-a8e5-3b153181cf2a", "admissionNo": "ADM-2026-00017", "academicYear": "2082-2083"}	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:18:56.909	2026-09-15 02:18:56.909	80665ddd-74c4-48f7-91d0-975366c42f9a
569a0a90-fff3-4532-b99d-3d250fabbd92	971c0438-8830-41ee-8fb8-ac5a397845f0	Admission — ADM-2026-00018	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2025-07-17 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "583e9044-5dd7-47ff-bcc0-2f29faf4dc20", "classId": "85aae11f-5e0f-4b5f-9faf-b3b94392ae70", "sectionId": null, "admissionId": "d4cb548f-cf0e-45a5-89fa-0ae542b45af0", "admissionNo": "ADM-2026-00018", "academicYear": "2082-2083"}	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:18:57.069	2026-09-15 02:18:57.069	80665ddd-74c4-48f7-91d0-975366c42f9a
576a05ed-ab11-45a5-a629-7b8553ab9965	1cfe9092-acdf-4aaf-9282-1e2bce32c47e	Admission — ADM-2026-00019	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2025-07-17 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "583e9044-5dd7-47ff-bcc0-2f29faf4dc20", "classId": "85aae11f-5e0f-4b5f-9faf-b3b94392ae70", "sectionId": null, "admissionId": "ce9f5472-a600-4538-9ace-fd1144ec6f52", "admissionNo": "ADM-2026-00019", "academicYear": "2082-2083"}	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:18:57.222	2026-09-15 02:18:57.222	80665ddd-74c4-48f7-91d0-975366c42f9a
741192b2-d3c2-44db-b0d1-0164f1e889b8	00a4f7ca-d032-4c24-9990-b4c43805e5b5	Admission — ADM-2026-00020	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2025-07-17 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "583e9044-5dd7-47ff-bcc0-2f29faf4dc20", "classId": "85aae11f-5e0f-4b5f-9faf-b3b94392ae70", "sectionId": null, "admissionId": "9325571d-e6d9-483b-915a-606259a5061c", "admissionNo": "ADM-2026-00020", "academicYear": "2082-2083"}	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:18:57.383	2026-09-15 02:18:57.383	80665ddd-74c4-48f7-91d0-975366c42f9a
8adf47c0-3740-4fa7-b5a6-1c48fe069334	3bad649a-0d1d-4508-8ace-c135d96f200b	Admission — ADM-2026-00021	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2025-07-17 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "583e9044-5dd7-47ff-bcc0-2f29faf4dc20", "classId": "85aae11f-5e0f-4b5f-9faf-b3b94392ae70", "sectionId": null, "admissionId": "4b1f1c49-66e7-453e-8636-867aacdb8aa2", "admissionNo": "ADM-2026-00021", "academicYear": "2082-2083"}	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:18:57.619	2026-09-15 02:18:57.619	80665ddd-74c4-48f7-91d0-975366c42f9a
2aeed9f2-d074-44dc-a682-d107c3dd0394	9a76c97c-fa4d-4613-96c9-619cc0a91956	Admission — ADM-2026-00022	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2025-07-17 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "583e9044-5dd7-47ff-bcc0-2f29faf4dc20", "classId": "85aae11f-5e0f-4b5f-9faf-b3b94392ae70", "sectionId": null, "admissionId": "8956cf29-c429-4689-91cd-def402e791a0", "admissionNo": "ADM-2026-00022", "academicYear": "2082-2083"}	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:18:57.769	2026-09-15 02:18:57.769	80665ddd-74c4-48f7-91d0-975366c42f9a
21582fe0-f5d4-4844-a12a-f65024a6b2d5	c5b9fb73-ab8d-4904-8000-bd893ef12226	Admission — ADM-2026-00023	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2025-07-17 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "583e9044-5dd7-47ff-bcc0-2f29faf4dc20", "classId": "85aae11f-5e0f-4b5f-9faf-b3b94392ae70", "sectionId": null, "admissionId": "ccfb673e-eec9-4361-9562-518a2528fac9", "admissionNo": "ADM-2026-00023", "academicYear": "2082-2083"}	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:18:57.938	2026-09-15 02:18:57.938	80665ddd-74c4-48f7-91d0-975366c42f9a
80db684b-24d9-44ff-8a30-cc9a8fa6bd24	b4bf47cd-b49b-4729-aa4d-97cb23adc1c7	Admission — ADM-2026-00024	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2025-07-17 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "583e9044-5dd7-47ff-bcc0-2f29faf4dc20", "classId": "85aae11f-5e0f-4b5f-9faf-b3b94392ae70", "sectionId": null, "admissionId": "8a209cd6-d033-4269-94ec-230cbb62ea2c", "admissionNo": "ADM-2026-00024", "academicYear": "2082-2083"}	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:18:58.099	2026-09-15 02:18:58.099	80665ddd-74c4-48f7-91d0-975366c42f9a
445b289f-45ce-49f0-a90d-90e5ad757cd8	7c588a78-f807-4235-aafb-a85135fccc74	Password reset via bulk action	Password reset in bulk by admin	password_reset	administrative	normal	2026-09-17 07:36:42.464	f	t	{"bulk": true}	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-17 07:36:42.575	2026-09-17 07:36:42.575	80665ddd-74c4-48f7-91d0-975366c42f9a
e4f6780e-2e46-491c-bb6d-39713c383ee1	f9309d3f-8050-41a7-8c8a-ac2bb6742ebd	Admission — ADM-2026-00025	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2025-07-17 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "583e9044-5dd7-47ff-bcc0-2f29faf4dc20", "classId": "85aae11f-5e0f-4b5f-9faf-b3b94392ae70", "sectionId": null, "admissionId": "8f5c3f3c-4b65-490a-aaee-c8717fa93bb2", "admissionNo": "ADM-2026-00025", "academicYear": "2082-2083"}	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:18:58.25	2026-09-15 02:18:58.25	80665ddd-74c4-48f7-91d0-975366c42f9a
c0625487-d229-469d-bf15-468c3d815ebf	683562c2-9900-4211-b5c0-469e6a409208	Admission — ADM-2026-00026	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2025-07-17 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "583e9044-5dd7-47ff-bcc0-2f29faf4dc20", "classId": "85aae11f-5e0f-4b5f-9faf-b3b94392ae70", "sectionId": null, "admissionId": "d6ac570c-9baf-4d6f-8967-fa36eba1c587", "admissionNo": "ADM-2026-00026", "academicYear": "2082-2083"}	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:18:58.397	2026-09-15 02:18:58.397	80665ddd-74c4-48f7-91d0-975366c42f9a
db720f5e-39d5-4a17-b893-1cd091b9da87	121bb3f6-a04a-4237-8d53-7dcca9ac0e25	Admission — ADM-2026-00027	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2025-07-17 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "583e9044-5dd7-47ff-bcc0-2f29faf4dc20", "classId": "85aae11f-5e0f-4b5f-9faf-b3b94392ae70", "sectionId": null, "admissionId": "ef1d0dd0-0b33-479f-8f20-57f5b30a0ded", "admissionNo": "ADM-2026-00027", "academicYear": "2082-2083"}	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:18:58.558	2026-09-15 02:18:58.558	80665ddd-74c4-48f7-91d0-975366c42f9a
b8b0b24a-804f-4ee9-82e1-51a11f673175	2316dc37-dc4c-4e64-8a8f-85cf3fb1ec68	Admission — ADM-2026-00028	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2025-07-17 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "583e9044-5dd7-47ff-bcc0-2f29faf4dc20", "classId": "85aae11f-5e0f-4b5f-9faf-b3b94392ae70", "sectionId": null, "admissionId": "10dcbdc9-1e91-4607-9d78-ed86d06aa2f3", "admissionNo": "ADM-2026-00028", "academicYear": "2082-2083"}	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:18:58.716	2026-09-15 02:18:58.716	80665ddd-74c4-48f7-91d0-975366c42f9a
ae7a8496-9c61-4bdc-9dff-b24ccc131b88	ef12ac6b-f36e-40cc-b06d-c972b66b4825	Admission — ADM-2026-00029	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2025-07-17 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "583e9044-5dd7-47ff-bcc0-2f29faf4dc20", "classId": "85aae11f-5e0f-4b5f-9faf-b3b94392ae70", "sectionId": null, "admissionId": "208d70f9-4ef1-41ba-8015-8365c77e3b73", "admissionNo": "ADM-2026-00029", "academicYear": "2082-2083"}	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:18:58.861	2026-09-15 02:18:58.861	80665ddd-74c4-48f7-91d0-975366c42f9a
f3e9a040-6d24-42b8-a76c-808ee140deb9	dfe6fdf7-aa53-4c7a-b594-b726d699760e	Admission — ADM-2026-00030	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2025-07-17 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "583e9044-5dd7-47ff-bcc0-2f29faf4dc20", "classId": "85aae11f-5e0f-4b5f-9faf-b3b94392ae70", "sectionId": null, "admissionId": "ad01913d-34db-4a3a-8cd5-a98fb431250b", "admissionNo": "ADM-2026-00030", "academicYear": "2082-2083"}	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:18:59.039	2026-09-15 02:18:59.039	80665ddd-74c4-48f7-91d0-975366c42f9a
26af1a2d-8b9c-41df-a10c-7fa79a2b7892	f8ef7d6a-d8e0-4854-97a1-bb4eeaf3c60a	Admission — ADM-2026-00031	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2025-07-17 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "583e9044-5dd7-47ff-bcc0-2f29faf4dc20", "classId": "85aae11f-5e0f-4b5f-9faf-b3b94392ae70", "sectionId": null, "admissionId": "c06e56c5-e3be-44fa-83ac-e49c053675a0", "admissionNo": "ADM-2026-00031", "academicYear": "2082-2083"}	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:18:59.193	2026-09-15 02:18:59.193	80665ddd-74c4-48f7-91d0-975366c42f9a
537eef95-c720-4b93-9e22-f5ee794582fc	e09faa58-aeba-4e64-9a9c-7651125cda7d	Admission — ADM-2026-00032	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2025-07-17 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "583e9044-5dd7-47ff-bcc0-2f29faf4dc20", "classId": "85aae11f-5e0f-4b5f-9faf-b3b94392ae70", "sectionId": null, "admissionId": "1fc5ca37-bfde-445d-8801-6f8e1d454ca0", "admissionNo": "ADM-2026-00032", "academicYear": "2082-2083"}	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:18:59.347	2026-09-15 02:18:59.347	80665ddd-74c4-48f7-91d0-975366c42f9a
6a45441b-d983-4598-9038-0055fc3018e4	8b3ca99b-a5e4-434b-9960-e763ee032207	Admission — ADM-2026-00033	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2025-07-17 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "583e9044-5dd7-47ff-bcc0-2f29faf4dc20", "classId": "85aae11f-5e0f-4b5f-9faf-b3b94392ae70", "sectionId": null, "admissionId": "3d7cda7b-a448-4936-ac18-155a370ea7fd", "admissionNo": "ADM-2026-00033", "academicYear": "2082-2083"}	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:18:59.495	2026-09-15 02:18:59.495	80665ddd-74c4-48f7-91d0-975366c42f9a
e2dec0dc-2db5-4f40-8b02-6412d97f1946	12b80bba-3873-4ca2-93d9-53aa2adf1e52	Admission — ADM-2026-00034	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2025-07-17 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "583e9044-5dd7-47ff-bcc0-2f29faf4dc20", "classId": "85aae11f-5e0f-4b5f-9faf-b3b94392ae70", "sectionId": null, "admissionId": "02aa9946-5fe2-4197-be45-601fbb2cc586", "admissionNo": "ADM-2026-00034", "academicYear": "2082-2083"}	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:18:59.642	2026-09-15 02:18:59.642	80665ddd-74c4-48f7-91d0-975366c42f9a
35f79267-bfdf-49f8-8585-5c72e4d64c5d	260f7a49-e6f2-4ae0-91b5-a6f8ed70f5f3	Admission — ADM-2026-00035	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2025-07-17 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "583e9044-5dd7-47ff-bcc0-2f29faf4dc20", "classId": "85aae11f-5e0f-4b5f-9faf-b3b94392ae70", "sectionId": null, "admissionId": "89a68042-ea1f-48d0-bca3-45d26f83fdeb", "admissionNo": "ADM-2026-00035", "academicYear": "2082-2083"}	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:18:59.8	2026-09-15 02:18:59.8	80665ddd-74c4-48f7-91d0-975366c42f9a
5f36dac2-3159-4adc-b457-89ec24566ab6	e2e652ce-cdb8-4491-b49f-e0bcc9711dd6	Admission — ADM-2026-00036	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2025-07-17 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "583e9044-5dd7-47ff-bcc0-2f29faf4dc20", "classId": "85aae11f-5e0f-4b5f-9faf-b3b94392ae70", "sectionId": null, "admissionId": "14399f11-c280-4f4e-9eec-3272f812c1b1", "admissionNo": "ADM-2026-00036", "academicYear": "2082-2083"}	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:18:59.98	2026-09-15 02:18:59.98	80665ddd-74c4-48f7-91d0-975366c42f9a
42fa739c-e366-4313-bac4-ffa6c4f7ba87	b1c41410-d181-4803-9a58-61a99e1141ec	Password reset via bulk action	Password reset in bulk by admin	password_reset	administrative	normal	2026-09-17 07:36:42.464	f	t	{"bulk": true}	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-17 07:36:42.579	2026-09-17 07:36:42.579	80665ddd-74c4-48f7-91d0-975366c42f9a
035f5390-459e-4d90-b74b-4aef32e8307b	5d89363f-97f4-4927-8613-7bbea08da3d0	Admission — ADM-2026-00037	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2025-07-17 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "583e9044-5dd7-47ff-bcc0-2f29faf4dc20", "classId": "85aae11f-5e0f-4b5f-9faf-b3b94392ae70", "sectionId": null, "admissionId": "a6a3da10-2f3b-490a-9968-cf4cbdce5d7c", "admissionNo": "ADM-2026-00037", "academicYear": "2082-2083"}	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:00.132	2026-09-15 02:19:00.132	80665ddd-74c4-48f7-91d0-975366c42f9a
5fa800d2-4ad2-493c-9b18-848543f66cb4	0ec47612-d4b8-4f01-bf16-e6b018f54882	Admission — ADM-2026-00038	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2025-07-17 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "583e9044-5dd7-47ff-bcc0-2f29faf4dc20", "classId": "85aae11f-5e0f-4b5f-9faf-b3b94392ae70", "sectionId": null, "admissionId": "e2e5e884-0a2c-4232-aa12-aa470406e92c", "admissionNo": "ADM-2026-00038", "academicYear": "2082-2083"}	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:00.295	2026-09-15 02:19:00.295	80665ddd-74c4-48f7-91d0-975366c42f9a
cedf2173-8ad7-4ce6-b20d-06000eab1793	22e17581-7048-4ffe-b16e-015dbd359f4f	Admission — ADM-2026-00039	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2025-07-17 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "583e9044-5dd7-47ff-bcc0-2f29faf4dc20", "classId": "85aae11f-5e0f-4b5f-9faf-b3b94392ae70", "sectionId": null, "admissionId": "b44bcb83-2182-4cf2-8fb9-af41876d40cd", "admissionNo": "ADM-2026-00039", "academicYear": "2082-2083"}	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:00.457	2026-09-15 02:19:00.457	80665ddd-74c4-48f7-91d0-975366c42f9a
17805339-4cf2-4f0b-b6a0-fa20a5207956	3869d69f-1c04-42a3-827a-371d3ec6e21c	Admission — ADM-2026-00040	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2025-07-17 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "583e9044-5dd7-47ff-bcc0-2f29faf4dc20", "classId": "85aae11f-5e0f-4b5f-9faf-b3b94392ae70", "sectionId": null, "admissionId": "d83f955c-df10-4611-941a-6c4f0665887c", "admissionNo": "ADM-2026-00040", "academicYear": "2082-2083"}	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:00.621	2026-09-15 02:19:00.621	80665ddd-74c4-48f7-91d0-975366c42f9a
df84e4c5-2760-422f-a206-3cfe16a1816e	ddd3204c-d82d-4165-9452-b07fcbc68cd1	Admission — ADM-2026-00041	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2026-07-17 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "bc12992d-51ef-4246-bd3c-8c85770dfa5b", "classId": "b4ae94fe-847e-4cb3-8633-4bd8c85c1a74", "sectionId": null, "admissionId": "79645d44-4cd0-4584-8461-d462d515201b", "admissionNo": "ADM-2026-00041", "academicYear": "2083-2084"}	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:00.778	2026-09-15 02:19:00.778	80665ddd-74c4-48f7-91d0-975366c42f9a
1340e386-9d82-4830-a900-e048650403c9	5a635f95-992a-4549-94e7-b437023add7f	Admission — ADM-2026-00042	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2026-07-17 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "bc12992d-51ef-4246-bd3c-8c85770dfa5b", "classId": "b4ae94fe-847e-4cb3-8633-4bd8c85c1a74", "sectionId": null, "admissionId": "9f7bc83c-cb40-4874-a242-e5fbf39a78a5", "admissionNo": "ADM-2026-00042", "academicYear": "2083-2084"}	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:00.925	2026-09-15 02:19:00.925	80665ddd-74c4-48f7-91d0-975366c42f9a
9ffe59f6-a5cf-428b-ac23-ce87f4b7cb2b	a9528e82-2d5a-4e61-ba5c-0511b1e225af	Admission — ADM-2026-00043	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2026-07-17 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "bc12992d-51ef-4246-bd3c-8c85770dfa5b", "classId": "b4ae94fe-847e-4cb3-8633-4bd8c85c1a74", "sectionId": null, "admissionId": "78e22fa4-33b3-4540-8192-d3ba6a9fe642", "admissionNo": "ADM-2026-00043", "academicYear": "2083-2084"}	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:01.078	2026-09-15 02:19:01.078	80665ddd-74c4-48f7-91d0-975366c42f9a
384bf866-d0d7-42ef-9c9d-0cd6983750e8	f0194e4f-6f61-4aa0-bbe2-65dc8ca8660f	Admission — ADM-2026-00044	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2026-07-17 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "bc12992d-51ef-4246-bd3c-8c85770dfa5b", "classId": "b4ae94fe-847e-4cb3-8633-4bd8c85c1a74", "sectionId": null, "admissionId": "3e1a79c3-1108-46cb-abcd-808351c48dc6", "admissionNo": "ADM-2026-00044", "academicYear": "2083-2084"}	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:01.239	2026-09-15 02:19:01.239	80665ddd-74c4-48f7-91d0-975366c42f9a
2c6305af-78db-4e96-8e1f-32457cb01089	88c50cc5-9ee6-4a7a-8146-df8c1344e39c	Admission — ADM-2026-00045	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2026-07-17 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "bc12992d-51ef-4246-bd3c-8c85770dfa5b", "classId": "b4ae94fe-847e-4cb3-8633-4bd8c85c1a74", "sectionId": null, "admissionId": "b99fcdf0-22c9-46d7-a513-18736ff534ac", "admissionNo": "ADM-2026-00045", "academicYear": "2083-2084"}	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:01.394	2026-09-15 02:19:01.394	80665ddd-74c4-48f7-91d0-975366c42f9a
63fef621-bfb3-42d7-ba72-377389f51d01	fb6a3c7c-877b-4ba4-ad94-9fae0caf1dfe	Admission — ADM-2026-00046	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2026-07-17 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "bc12992d-51ef-4246-bd3c-8c85770dfa5b", "classId": "b4ae94fe-847e-4cb3-8633-4bd8c85c1a74", "sectionId": null, "admissionId": "0727d37e-b50c-40f6-abfc-b156e1fd526c", "admissionNo": "ADM-2026-00046", "academicYear": "2083-2084"}	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:01.55	2026-09-15 02:19:01.55	80665ddd-74c4-48f7-91d0-975366c42f9a
106a0df3-4606-48d5-84ec-a0819afa3251	70b2af0e-977a-4f25-a29e-cad938905fef	Admission — ADM-2026-00047	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2026-07-17 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "bc12992d-51ef-4246-bd3c-8c85770dfa5b", "classId": "b4ae94fe-847e-4cb3-8633-4bd8c85c1a74", "sectionId": null, "admissionId": "7182d4f0-591d-4ed9-a7b0-5460471a6c31", "admissionNo": "ADM-2026-00047", "academicYear": "2083-2084"}	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:01.711	2026-09-15 02:19:01.711	80665ddd-74c4-48f7-91d0-975366c42f9a
e55039a8-5ccc-45f2-b87d-e63d6b72f81e	379e06aa-2e03-4411-91c8-e342401d596c	Admission — ADM-2026-00048	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2026-07-17 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "bc12992d-51ef-4246-bd3c-8c85770dfa5b", "classId": "b4ae94fe-847e-4cb3-8633-4bd8c85c1a74", "sectionId": null, "admissionId": "d6cb436e-3012-40d4-8a02-4f0c4244fd3c", "admissionNo": "ADM-2026-00048", "academicYear": "2083-2084"}	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:01.897	2026-09-15 02:19:01.897	80665ddd-74c4-48f7-91d0-975366c42f9a
490b9860-a6aa-4cdc-9f1a-0540a7f519f0	29de8976-cc70-414d-808f-dd0f5a864b30	Password reset via bulk action	Password reset in bulk by admin	password_reset	administrative	normal	2026-09-17 07:36:42.464	f	t	{"bulk": true}	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-17 07:36:42.582	2026-09-17 07:36:42.582	80665ddd-74c4-48f7-91d0-975366c42f9a
8e56eb73-0719-4637-8515-12148399eaf8	c61ae3fb-b9a2-4eb3-86a0-8fd2ff199ddf	Admission — ADM-2026-00049	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2026-07-17 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "bc12992d-51ef-4246-bd3c-8c85770dfa5b", "classId": "b4ae94fe-847e-4cb3-8633-4bd8c85c1a74", "sectionId": null, "admissionId": "66ccd629-ad17-4887-a98b-688421577327", "admissionNo": "ADM-2026-00049", "academicYear": "2083-2084"}	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:02.069	2026-09-15 02:19:02.069	80665ddd-74c4-48f7-91d0-975366c42f9a
0468d1fa-b63e-4af9-a465-f9b71516df8e	7c588a78-f807-4235-aafb-a85135fccc74	Admission — ADM-2026-00050	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2026-07-17 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "bc12992d-51ef-4246-bd3c-8c85770dfa5b", "classId": "b4ae94fe-847e-4cb3-8633-4bd8c85c1a74", "sectionId": null, "admissionId": "d69c7656-6932-4a66-9599-d80823b94456", "admissionNo": "ADM-2026-00050", "academicYear": "2083-2084"}	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:02.224	2026-09-15 02:19:02.224	80665ddd-74c4-48f7-91d0-975366c42f9a
12b86fca-1765-4b38-a80f-172b026839d6	b1c41410-d181-4803-9a58-61a99e1141ec	Admission — ADM-2026-00051	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2026-07-17 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "bc12992d-51ef-4246-bd3c-8c85770dfa5b", "classId": "b4ae94fe-847e-4cb3-8633-4bd8c85c1a74", "sectionId": null, "admissionId": "66453627-7fa5-48f3-8a42-4e74f5e86328", "admissionNo": "ADM-2026-00051", "academicYear": "2083-2084"}	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:02.379	2026-09-15 02:19:02.379	80665ddd-74c4-48f7-91d0-975366c42f9a
06d58dbb-a0c2-4499-993e-38038a94e6f6	29de8976-cc70-414d-808f-dd0f5a864b30	Admission — ADM-2026-00052	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2026-07-17 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "bc12992d-51ef-4246-bd3c-8c85770dfa5b", "classId": "b4ae94fe-847e-4cb3-8633-4bd8c85c1a74", "sectionId": null, "admissionId": "07cfc132-a54f-4d84-8f00-0c94f009efc0", "admissionNo": "ADM-2026-00052", "academicYear": "2083-2084"}	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:02.535	2026-09-15 02:19:02.535	80665ddd-74c4-48f7-91d0-975366c42f9a
b34fb8b9-c704-4cb4-bdac-2c919cb6cdcd	445e8310-2984-4710-9e4f-2eaa2ef6e7ff	Admission — ADM-2026-00053	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2026-07-17 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "bc12992d-51ef-4246-bd3c-8c85770dfa5b", "classId": "b4ae94fe-847e-4cb3-8633-4bd8c85c1a74", "sectionId": null, "admissionId": "7db6f173-e780-4b6b-9574-3dae51b4d1f0", "admissionNo": "ADM-2026-00053", "academicYear": "2083-2084"}	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:02.691	2026-09-15 02:19:02.691	80665ddd-74c4-48f7-91d0-975366c42f9a
690d7be3-673c-43f1-a136-b5690b9a3d45	199d9b5f-9223-4e59-a10a-be3b0647b7d5	Admission — ADM-2026-00054	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2026-07-17 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "bc12992d-51ef-4246-bd3c-8c85770dfa5b", "classId": "b4ae94fe-847e-4cb3-8633-4bd8c85c1a74", "sectionId": null, "admissionId": "db7e713b-675f-4d74-b2ff-c2e21d0fdc4c", "admissionNo": "ADM-2026-00054", "academicYear": "2083-2084"}	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:02.841	2026-09-15 02:19:02.841	80665ddd-74c4-48f7-91d0-975366c42f9a
e3f45276-e27a-434d-9ee2-7a5089dfa892	d016d34c-27f4-4000-ad38-2d27407035e2	Admission — ADM-2026-00055	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2026-07-17 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "bc12992d-51ef-4246-bd3c-8c85770dfa5b", "classId": "b4ae94fe-847e-4cb3-8633-4bd8c85c1a74", "sectionId": null, "admissionId": "9b66cc86-bc8b-43f4-bc62-d4b684b28622", "admissionNo": "ADM-2026-00055", "academicYear": "2083-2084"}	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:02.993	2026-09-15 02:19:02.993	80665ddd-74c4-48f7-91d0-975366c42f9a
162064e1-5e34-41ad-915f-977a2bb79eaa	79c0381c-2361-488a-bd73-cd9a2d0cba28	Admission — ADM-2026-00056	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2026-07-17 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "bc12992d-51ef-4246-bd3c-8c85770dfa5b", "classId": "b4ae94fe-847e-4cb3-8633-4bd8c85c1a74", "sectionId": null, "admissionId": "f58695fb-3660-43ee-8868-d53c26db5bd9", "admissionNo": "ADM-2026-00056", "academicYear": "2083-2084"}	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:03.146	2026-09-15 02:19:03.146	80665ddd-74c4-48f7-91d0-975366c42f9a
2b222344-0f3f-4d68-b336-87f01acb4a06	49c9ccd5-46d2-4701-87f3-97815141e340	Admission — ADM-2026-00057	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2026-07-17 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "bc12992d-51ef-4246-bd3c-8c85770dfa5b", "classId": "b4ae94fe-847e-4cb3-8633-4bd8c85c1a74", "sectionId": null, "admissionId": "02bbef39-1421-42f5-b4f2-0815662c8bd7", "admissionNo": "ADM-2026-00057", "academicYear": "2083-2084"}	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:03.308	2026-09-15 02:19:03.308	80665ddd-74c4-48f7-91d0-975366c42f9a
95cdcfc7-c8d1-4374-9347-d33739b4bd26	e7424c11-0939-48a7-9ffa-8aa36c086a0e	Admission — ADM-2026-00058	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2026-07-17 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "bc12992d-51ef-4246-bd3c-8c85770dfa5b", "classId": "b4ae94fe-847e-4cb3-8633-4bd8c85c1a74", "sectionId": null, "admissionId": "ff995d59-0fb9-40bd-8461-feb1410e0763", "admissionNo": "ADM-2026-00058", "academicYear": "2083-2084"}	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:03.46	2026-09-15 02:19:03.46	80665ddd-74c4-48f7-91d0-975366c42f9a
e2a9ca2a-aedd-4bc5-9b4a-9d25535866a5	da00d47d-96f5-4898-bb46-7b4ed6fa2601	Admission — ADM-2026-00059	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2026-07-17 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "bc12992d-51ef-4246-bd3c-8c85770dfa5b", "classId": "b4ae94fe-847e-4cb3-8633-4bd8c85c1a74", "sectionId": null, "admissionId": "c74167fb-91f7-4e81-9c73-78d0c82f340d", "admissionNo": "ADM-2026-00059", "academicYear": "2083-2084"}	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:03.614	2026-09-15 02:19:03.614	80665ddd-74c4-48f7-91d0-975366c42f9a
def750f1-440a-4054-93f9-03a5522b9870	95204aad-72dc-4899-acfc-96979676c608	Admission — ADM-2026-00060	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2026-07-17 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "bc12992d-51ef-4246-bd3c-8c85770dfa5b", "classId": "b4ae94fe-847e-4cb3-8633-4bd8c85c1a74", "sectionId": null, "admissionId": "3fde92c6-b20f-4422-beea-ecb707c0e203", "admissionNo": "ADM-2026-00060", "academicYear": "2083-2084"}	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:03.77	2026-09-15 02:19:03.77	80665ddd-74c4-48f7-91d0-975366c42f9a
8557da54-ad6f-40db-a38d-25325e87535e	445e8310-2984-4710-9e4f-2eaa2ef6e7ff	Password reset via bulk action	Password reset in bulk by admin	password_reset	administrative	normal	2026-09-17 07:36:42.464	f	t	{"bulk": true}	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-17 07:36:42.585	2026-09-17 07:36:42.585	80665ddd-74c4-48f7-91d0-975366c42f9a
4474833e-fabc-4c0b-b0f9-fdc5f69c69ee	736cfc7b-3eeb-47ee-9f6f-65a8be949ce4	Admission — ADM-2026-00061	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2026-07-17 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "bc12992d-51ef-4246-bd3c-8c85770dfa5b", "classId": "b4ae94fe-847e-4cb3-8633-4bd8c85c1a74", "sectionId": null, "admissionId": "87ee6815-556f-4d83-a4f2-9252a65c7199", "admissionNo": "ADM-2026-00061", "academicYear": "2083-2084"}	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:03.933	2026-09-15 02:19:03.933	80665ddd-74c4-48f7-91d0-975366c42f9a
25d71178-bab4-4df9-8f8b-63c602faa6fc	5c3ddcd5-6dd9-4691-a89a-b1c537722587	Admission — ADM-2026-00062	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2026-07-17 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "bc12992d-51ef-4246-bd3c-8c85770dfa5b", "classId": "b4ae94fe-847e-4cb3-8633-4bd8c85c1a74", "sectionId": null, "admissionId": "757cdae7-28b3-4ba2-8f9a-f2b20fea8aab", "admissionNo": "ADM-2026-00062", "academicYear": "2083-2084"}	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:04.096	2026-09-15 02:19:04.096	80665ddd-74c4-48f7-91d0-975366c42f9a
6275b37c-454a-46c2-862e-290602b9c520	0288f75c-e731-47b3-8536-fd30728cf1b6	Admission — ADM-2026-00063	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2026-07-17 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "bc12992d-51ef-4246-bd3c-8c85770dfa5b", "classId": "b4ae94fe-847e-4cb3-8633-4bd8c85c1a74", "sectionId": null, "admissionId": "e020dfab-2778-4d64-9ebd-9f2f71fa5225", "admissionNo": "ADM-2026-00063", "academicYear": "2083-2084"}	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:04.269	2026-09-15 02:19:04.269	80665ddd-74c4-48f7-91d0-975366c42f9a
687fa0f2-05d6-4708-af9a-60644e2dbe3b	e4395a43-a2f6-4608-9ea3-a2dd885b8d6c	Admission — ADM-2026-00064	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2026-07-17 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "bc12992d-51ef-4246-bd3c-8c85770dfa5b", "classId": "b4ae94fe-847e-4cb3-8633-4bd8c85c1a74", "sectionId": null, "admissionId": "2cfaf3eb-eca2-44f2-be10-90f33afaf62a", "admissionNo": "ADM-2026-00064", "academicYear": "2083-2084"}	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:04.416	2026-09-15 02:19:04.416	80665ddd-74c4-48f7-91d0-975366c42f9a
5e72102d-ae4f-4c2f-9992-56bfd93d8279	2e5ffcf5-9baf-4040-96a3-6b2dfff7945a	Admission — ADM-2026-00065	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2026-07-17 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "bc12992d-51ef-4246-bd3c-8c85770dfa5b", "classId": "b4ae94fe-847e-4cb3-8633-4bd8c85c1a74", "sectionId": null, "admissionId": "5cdfc67e-4fea-4feb-95e5-69fa0a63c76b", "admissionNo": "ADM-2026-00065", "academicYear": "2083-2084"}	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:04.57	2026-09-15 02:19:04.57	80665ddd-74c4-48f7-91d0-975366c42f9a
42f406d6-5927-4c7f-86af-60cd9835f95b	a74c1865-06b2-4cd7-81b6-5d9b0c685341	Admission — ADM-2026-00066	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2026-07-17 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "bc12992d-51ef-4246-bd3c-8c85770dfa5b", "classId": "b4ae94fe-847e-4cb3-8633-4bd8c85c1a74", "sectionId": null, "admissionId": "fd26b614-85f2-4d1b-b5f2-8ea8ed8419f4", "admissionNo": "ADM-2026-00066", "academicYear": "2083-2084"}	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:04.712	2026-09-15 02:19:04.712	80665ddd-74c4-48f7-91d0-975366c42f9a
c096c7bd-500b-4506-84fc-bad870f92472	a1ba5de1-8c93-40cd-9a21-8ae3787fc9f0	Admission — ADM-2026-00067	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2026-07-17 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "bc12992d-51ef-4246-bd3c-8c85770dfa5b", "classId": "b4ae94fe-847e-4cb3-8633-4bd8c85c1a74", "sectionId": null, "admissionId": "cd65c446-b266-4c5f-aa98-082e68fd4fb1", "admissionNo": "ADM-2026-00067", "academicYear": "2083-2084"}	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:04.87	2026-09-15 02:19:04.87	80665ddd-74c4-48f7-91d0-975366c42f9a
bb380e57-476f-4c43-aad0-9fba9346471d	45b21147-9cea-4a84-9ba5-50889daf3735	Admission — ADM-2026-00068	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2026-07-17 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "bc12992d-51ef-4246-bd3c-8c85770dfa5b", "classId": "b4ae94fe-847e-4cb3-8633-4bd8c85c1a74", "sectionId": null, "admissionId": "beff59d8-50d2-4415-87cd-eac6a35819d4", "admissionNo": "ADM-2026-00068", "academicYear": "2083-2084"}	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:05.026	2026-09-15 02:19:05.026	80665ddd-74c4-48f7-91d0-975366c42f9a
d6c9d242-5d17-41a9-891f-fe2bc4a8fef3	b7cdaeee-cf77-4533-bb5e-599e463f68d8	Admission — ADM-2026-00069	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2026-07-17 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "bc12992d-51ef-4246-bd3c-8c85770dfa5b", "classId": "b4ae94fe-847e-4cb3-8633-4bd8c85c1a74", "sectionId": null, "admissionId": "b40f9d32-f7ae-4663-8f75-3954d8db872c", "admissionNo": "ADM-2026-00069", "academicYear": "2083-2084"}	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:05.181	2026-09-15 02:19:05.181	80665ddd-74c4-48f7-91d0-975366c42f9a
e2982a59-104b-4c72-b3bb-aa6af3d26ea3	a6f5d9e1-69e5-47a7-92e8-2c3359dea67d	Admission — ADM-2026-00070	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2026-07-17 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "bc12992d-51ef-4246-bd3c-8c85770dfa5b", "classId": "b4ae94fe-847e-4cb3-8633-4bd8c85c1a74", "sectionId": null, "admissionId": "c8d7901c-001a-4f1f-977e-70b8343e3550", "admissionNo": "ADM-2026-00070", "academicYear": "2083-2084"}	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:05.344	2026-09-15 02:19:05.344	80665ddd-74c4-48f7-91d0-975366c42f9a
e93cec80-e613-46ea-9137-8462995fb54c	e2f99249-3d20-49ef-903e-420834de8358	Admission — ADM-2026-00071	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2026-07-17 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "bc12992d-51ef-4246-bd3c-8c85770dfa5b", "classId": "b4ae94fe-847e-4cb3-8633-4bd8c85c1a74", "sectionId": null, "admissionId": "f73bfe1e-f195-4541-968d-f504db8b41a3", "admissionNo": "ADM-2026-00071", "academicYear": "2083-2084"}	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:05.503	2026-09-15 02:19:05.503	80665ddd-74c4-48f7-91d0-975366c42f9a
f20e4b44-f226-4ab8-a15a-8dae916062e1	55771059-73f3-4b48-97e2-c04f5e5ae1ad	Admission — ADM-2026-00072	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2024-07-16 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "4d37435f-17e3-4e65-9772-bf2c0e71f182", "classId": "23a2108f-97e9-41d0-b37b-a068b4865da8", "sectionId": null, "admissionId": "e9fd81be-62ec-4221-bd00-4738a9404727", "admissionNo": "ADM-2026-00072", "academicYear": "2081-2082"}	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:05.673	2026-09-15 02:19:05.673	80665ddd-74c4-48f7-91d0-975366c42f9a
23dfe091-6320-4316-947f-db40bf9768aa	199d9b5f-9223-4e59-a10a-be3b0647b7d5	Password reset via bulk action	Password reset in bulk by admin	password_reset	administrative	normal	2026-09-17 07:36:42.464	f	t	{"bulk": true}	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-17 07:36:42.59	2026-09-17 07:36:42.59	80665ddd-74c4-48f7-91d0-975366c42f9a
4b4d4855-6c8e-40f2-bf83-f7cd62432058	9085e6ec-3d56-4ad8-abc9-37cbb36d5bca	Admission — ADM-2026-00073	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2024-07-16 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "4d37435f-17e3-4e65-9772-bf2c0e71f182", "classId": "23a2108f-97e9-41d0-b37b-a068b4865da8", "sectionId": null, "admissionId": "efaca3cb-e925-4b4c-b4e2-66a843d583c2", "admissionNo": "ADM-2026-00073", "academicYear": "2081-2082"}	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:05.822	2026-09-15 02:19:05.822	80665ddd-74c4-48f7-91d0-975366c42f9a
583d1dc5-5586-4582-ab5d-425a7d0e79da	9c314ce3-785a-4eb7-a322-17783cd96695	Admission — ADM-2026-00074	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2024-07-16 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "4d37435f-17e3-4e65-9772-bf2c0e71f182", "classId": "23a2108f-97e9-41d0-b37b-a068b4865da8", "sectionId": null, "admissionId": "9cf98efe-c2ba-49d6-b8f8-ac6c7cc5bf4a", "admissionNo": "ADM-2026-00074", "academicYear": "2081-2082"}	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:05.972	2026-09-15 02:19:05.972	80665ddd-74c4-48f7-91d0-975366c42f9a
ac4fefea-6107-499e-9182-0f676cd8df47	bf5e4c03-adb7-4e65-b3d7-e8937c81387c	Admission — ADM-2026-00075	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2024-07-16 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "4d37435f-17e3-4e65-9772-bf2c0e71f182", "classId": "23a2108f-97e9-41d0-b37b-a068b4865da8", "sectionId": null, "admissionId": "32f79283-a689-478f-8b74-d06ca532f264", "admissionNo": "ADM-2026-00075", "academicYear": "2081-2082"}	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:06.127	2026-09-15 02:19:06.127	80665ddd-74c4-48f7-91d0-975366c42f9a
1068f9a1-daee-47f8-9ce0-e738de0de328	1798e35c-a1a7-4544-bc42-9bfcf4a43077	Admission — ADM-2026-00076	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2024-07-16 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "4d37435f-17e3-4e65-9772-bf2c0e71f182", "classId": "23a2108f-97e9-41d0-b37b-a068b4865da8", "sectionId": null, "admissionId": "63696f39-bb16-4e4f-9200-caf707b372fa", "admissionNo": "ADM-2026-00076", "academicYear": "2081-2082"}	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:06.281	2026-09-15 02:19:06.281	80665ddd-74c4-48f7-91d0-975366c42f9a
08f7fcc3-9846-4840-8bdf-fbe005565c82	11e6b296-d796-4b24-b45b-7a636ae3e93c	Admission — ADM-2026-00077	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2024-07-16 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "4d37435f-17e3-4e65-9772-bf2c0e71f182", "classId": "23a2108f-97e9-41d0-b37b-a068b4865da8", "sectionId": null, "admissionId": "3eec2fdb-c704-462d-8c04-81f919a3b63c", "admissionNo": "ADM-2026-00077", "academicYear": "2081-2082"}	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:06.43	2026-09-15 02:19:06.43	80665ddd-74c4-48f7-91d0-975366c42f9a
267a233d-faa4-44a1-b9c6-bf5bc9f88b89	1ac20530-b735-4ce3-b45c-ece4c024775e	Admission — ADM-2026-00078	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2024-07-16 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "4d37435f-17e3-4e65-9772-bf2c0e71f182", "classId": "23a2108f-97e9-41d0-b37b-a068b4865da8", "sectionId": null, "admissionId": "769af95e-34e2-4bd0-9b64-1d615d0a3de1", "admissionNo": "ADM-2026-00078", "academicYear": "2081-2082"}	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:06.58	2026-09-15 02:19:06.58	80665ddd-74c4-48f7-91d0-975366c42f9a
1457a7d5-4a5c-46f1-9ea6-64baa9533523	0a599a1b-ca4b-494e-9188-29b05f5f3f1c	Admission — ADM-2026-00079	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2024-07-16 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "4d37435f-17e3-4e65-9772-bf2c0e71f182", "classId": "23a2108f-97e9-41d0-b37b-a068b4865da8", "sectionId": null, "admissionId": "8972ccf7-bd37-44fe-a85b-cbdfb7fefb9d", "admissionNo": "ADM-2026-00079", "academicYear": "2081-2082"}	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:06.732	2026-09-15 02:19:06.732	80665ddd-74c4-48f7-91d0-975366c42f9a
bb0b10e2-7ff4-4bed-a5ae-163c8a46d9f6	0e37a982-ff9b-4a78-9fc4-b3ba479ea7b4	Admission — ADM-2026-00080	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2024-07-16 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "4d37435f-17e3-4e65-9772-bf2c0e71f182", "classId": "23a2108f-97e9-41d0-b37b-a068b4865da8", "sectionId": null, "admissionId": "4f81527f-f502-429f-b609-bdb8224555db", "admissionNo": "ADM-2026-00080", "academicYear": "2081-2082"}	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:06.882	2026-09-15 02:19:06.882	80665ddd-74c4-48f7-91d0-975366c42f9a
7427fc54-905e-4c90-a02f-5f234add391e	15d6ae3f-13c4-4823-9886-f2468cf4acf2	Admission — ADM-2026-00081	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2024-07-16 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "4d37435f-17e3-4e65-9772-bf2c0e71f182", "classId": "23a2108f-97e9-41d0-b37b-a068b4865da8", "sectionId": null, "admissionId": "62d9e5f1-11ea-4317-8b6d-9736c562000d", "admissionNo": "ADM-2026-00081", "academicYear": "2081-2082"}	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:07.028	2026-09-15 02:19:07.028	80665ddd-74c4-48f7-91d0-975366c42f9a
8c27e10e-12a1-4cd2-8918-f621fe63c73b	9610ee72-a7fd-437a-b8f3-dd99b7d7d10c	Admission — ADM-2026-00082	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2024-07-16 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "4d37435f-17e3-4e65-9772-bf2c0e71f182", "classId": "23a2108f-97e9-41d0-b37b-a068b4865da8", "sectionId": null, "admissionId": "950044f8-ceba-4b46-99d1-fa99cdc57214", "admissionNo": "ADM-2026-00082", "academicYear": "2081-2082"}	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:07.185	2026-09-15 02:19:07.185	80665ddd-74c4-48f7-91d0-975366c42f9a
43c69a15-3cad-4929-a865-f8a4c1508aa6	467c0720-b412-4363-b74d-1cef904964d1	Admission — ADM-2026-00083	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2024-07-16 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "4d37435f-17e3-4e65-9772-bf2c0e71f182", "classId": "23a2108f-97e9-41d0-b37b-a068b4865da8", "sectionId": null, "admissionId": "ea812798-446b-4f12-aefc-ce025b8a57d6", "admissionNo": "ADM-2026-00083", "academicYear": "2081-2082"}	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:07.33	2026-09-15 02:19:07.33	80665ddd-74c4-48f7-91d0-975366c42f9a
598e0d42-3cf8-44dc-b035-8d835b23fe0f	16e10edf-bef1-4efe-8842-13dbf5d07477	Admission — ADM-2026-00084	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2024-07-16 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "4d37435f-17e3-4e65-9772-bf2c0e71f182", "classId": "23a2108f-97e9-41d0-b37b-a068b4865da8", "sectionId": null, "admissionId": "84337b49-422c-4e08-a9bb-cc6d6f9af13c", "admissionNo": "ADM-2026-00084", "academicYear": "2081-2082"}	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:07.477	2026-09-15 02:19:07.477	80665ddd-74c4-48f7-91d0-975366c42f9a
3f8b91bd-19b5-4ac2-93fe-3240b502cf45	d016d34c-27f4-4000-ad38-2d27407035e2	Password reset via bulk action	Password reset in bulk by admin	password_reset	administrative	normal	2026-09-17 07:36:42.464	f	t	{"bulk": true}	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-17 07:36:42.593	2026-09-17 07:36:42.593	80665ddd-74c4-48f7-91d0-975366c42f9a
7275ccae-2f68-48ca-8d6b-ab0d2c3b7b35	29abc8da-96eb-4b3c-808b-b355788d130b	Admission — ADM-2026-00085	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2024-07-16 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "4d37435f-17e3-4e65-9772-bf2c0e71f182", "classId": "23a2108f-97e9-41d0-b37b-a068b4865da8", "sectionId": null, "admissionId": "62fc9b6e-0162-44d0-a917-a862a2074704", "admissionNo": "ADM-2026-00085", "academicYear": "2081-2082"}	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:07.627	2026-09-15 02:19:07.627	80665ddd-74c4-48f7-91d0-975366c42f9a
6d9f0410-8aa6-4d94-acba-5b86bd0a4eec	7d0855f1-be3f-4ff0-a879-e3d92b36242e	Admission — ADM-2026-00086	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2024-07-16 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "4d37435f-17e3-4e65-9772-bf2c0e71f182", "classId": "23a2108f-97e9-41d0-b37b-a068b4865da8", "sectionId": null, "admissionId": "4635108b-fdd6-4065-9e40-4616cb55ba6a", "admissionNo": "ADM-2026-00086", "academicYear": "2081-2082"}	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:07.798	2026-09-15 02:19:07.798	80665ddd-74c4-48f7-91d0-975366c42f9a
f5bb448a-c95c-494d-8c29-d697c5ce8d04	11a9783e-757c-4221-94b6-8df9e4606671	Admission — ADM-2026-00087	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2024-07-16 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "4d37435f-17e3-4e65-9772-bf2c0e71f182", "classId": "23a2108f-97e9-41d0-b37b-a068b4865da8", "sectionId": null, "admissionId": "587d9a61-c6a7-45ab-b466-417e0a9c7c5b", "admissionNo": "ADM-2026-00087", "academicYear": "2081-2082"}	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:08.01	2026-09-15 02:19:08.01	80665ddd-74c4-48f7-91d0-975366c42f9a
da89d400-56f5-46c3-9d7e-33a7e6c61fbc	73f377dd-f7f8-406b-acd1-7be760339e77	Admission — ADM-2026-00088	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2024-07-16 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "4d37435f-17e3-4e65-9772-bf2c0e71f182", "classId": "23a2108f-97e9-41d0-b37b-a068b4865da8", "sectionId": null, "admissionId": "785b11c9-3cfd-4ffd-8db6-5a6d3007c472", "admissionNo": "ADM-2026-00088", "academicYear": "2081-2082"}	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:08.168	2026-09-15 02:19:08.168	80665ddd-74c4-48f7-91d0-975366c42f9a
ea48371a-e831-47e9-89a6-9e545ac2567e	d375fdde-f3bf-424d-b840-55e58101e73c	Admission — ADM-2026-00089	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2024-07-16 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "4d37435f-17e3-4e65-9772-bf2c0e71f182", "classId": "23a2108f-97e9-41d0-b37b-a068b4865da8", "sectionId": null, "admissionId": "5992dbf6-1587-49fb-8e8d-f72c6c4746ca", "admissionNo": "ADM-2026-00089", "academicYear": "2081-2082"}	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:08.324	2026-09-15 02:19:08.324	80665ddd-74c4-48f7-91d0-975366c42f9a
695696aa-869c-464e-8455-238a81c6eda4	0501071d-ca1e-44fc-b8ac-fd6d01910898	Admission — ADM-2026-00090	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2024-07-16 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "4d37435f-17e3-4e65-9772-bf2c0e71f182", "classId": "23a2108f-97e9-41d0-b37b-a068b4865da8", "sectionId": null, "admissionId": "12b44d72-7cd3-4c5d-a3ad-3427c541b2c7", "admissionNo": "ADM-2026-00090", "academicYear": "2081-2082"}	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:08.491	2026-09-15 02:19:08.491	80665ddd-74c4-48f7-91d0-975366c42f9a
1a6f93e3-ad8e-4c91-b855-fd94c47de281	0ce55ba7-0ab5-494e-b45a-8162bd8c3a79	Admission — ADM-2026-00091	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2024-07-16 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "4d37435f-17e3-4e65-9772-bf2c0e71f182", "classId": "23a2108f-97e9-41d0-b37b-a068b4865da8", "sectionId": null, "admissionId": "25ef6267-fa14-40b6-9925-3d23202ac5ef", "admissionNo": "ADM-2026-00091", "academicYear": "2081-2082"}	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:08.646	2026-09-15 02:19:08.646	80665ddd-74c4-48f7-91d0-975366c42f9a
dbfaa660-3efa-4620-bbd1-d66c05707ee3	aed43e85-51f4-4d2f-82e5-16cb17970f4f	Admission — ADM-2026-00092	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2024-07-16 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "4d37435f-17e3-4e65-9772-bf2c0e71f182", "classId": "23a2108f-97e9-41d0-b37b-a068b4865da8", "sectionId": null, "admissionId": "b52c215d-5aa9-4347-9d88-c1208b2388dd", "admissionNo": "ADM-2026-00092", "academicYear": "2081-2082"}	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:08.795	2026-09-15 02:19:08.795	80665ddd-74c4-48f7-91d0-975366c42f9a
c132bea8-b28b-496c-83f4-4db2b822b774	d9653b68-50ea-4937-803d-4b79c83ba2b7	Admission — ADM-2026-00093	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2024-07-16 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "4d37435f-17e3-4e65-9772-bf2c0e71f182", "classId": "23a2108f-97e9-41d0-b37b-a068b4865da8", "sectionId": null, "admissionId": "ebe8dd86-7bdb-457c-9a3c-c3b8b2f6d0ea", "admissionNo": "ADM-2026-00093", "academicYear": "2081-2082"}	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:08.947	2026-09-15 02:19:08.947	80665ddd-74c4-48f7-91d0-975366c42f9a
fc9928f1-9e13-4555-b744-c20e7c5e8761	b60d6b09-f3ed-49d9-a9a9-cbec7e759ce4	Admission — ADM-2026-00094	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2024-07-16 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "4d37435f-17e3-4e65-9772-bf2c0e71f182", "classId": "23a2108f-97e9-41d0-b37b-a068b4865da8", "sectionId": null, "admissionId": "bd85b486-7a84-4581-8220-f28068990ac0", "admissionNo": "ADM-2026-00094", "academicYear": "2081-2082"}	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:09.109	2026-09-15 02:19:09.109	80665ddd-74c4-48f7-91d0-975366c42f9a
bb88d0e8-8819-47a6-ab38-52a17dd3abfe	bda3c6ea-abe8-4cba-9092-0ef7f405dd6f	Admission — ADM-2026-00095	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2024-07-16 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "4d37435f-17e3-4e65-9772-bf2c0e71f182", "classId": "23a2108f-97e9-41d0-b37b-a068b4865da8", "sectionId": null, "admissionId": "f77540c2-2f9c-4186-a582-20e3935006bb", "admissionNo": "ADM-2026-00095", "academicYear": "2081-2082"}	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:09.268	2026-09-15 02:19:09.268	80665ddd-74c4-48f7-91d0-975366c42f9a
01ce3264-390d-4664-85f3-0181050c7cd9	5b047224-6814-4e52-bd4f-1c552248a1c7	Admission — ADM-2026-00096	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2024-07-16 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "4d37435f-17e3-4e65-9772-bf2c0e71f182", "classId": "23a2108f-97e9-41d0-b37b-a068b4865da8", "sectionId": null, "admissionId": "f2a97aea-8b43-4fb0-99d3-9afbdb1e4f49", "admissionNo": "ADM-2026-00096", "academicYear": "2081-2082"}	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:09.42	2026-09-15 02:19:09.42	80665ddd-74c4-48f7-91d0-975366c42f9a
8f3cfae1-6c90-4b9f-b51b-c404f2450d05	79c0381c-2361-488a-bd73-cd9a2d0cba28	Password reset via bulk action	Password reset in bulk by admin	password_reset	administrative	normal	2026-09-17 07:36:42.464	f	t	{"bulk": true}	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-17 07:36:42.597	2026-09-17 07:36:42.597	80665ddd-74c4-48f7-91d0-975366c42f9a
d75d5554-85c3-4578-bbed-be04ad1edfe9	fea7cd2e-abf8-4b59-be25-a00f0eb0daaf	Admission — ADM-2026-00097	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2024-07-16 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "4d37435f-17e3-4e65-9772-bf2c0e71f182", "classId": "23a2108f-97e9-41d0-b37b-a068b4865da8", "sectionId": null, "admissionId": "e4bb20e4-b125-433e-bb30-1cc0b1618a50", "admissionNo": "ADM-2026-00097", "academicYear": "2081-2082"}	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:09.578	2026-09-15 02:19:09.578	80665ddd-74c4-48f7-91d0-975366c42f9a
eef3c82c-4164-48c0-aaa5-56078e9afe55	33023177-8cc7-4e31-9d12-80819d7b1211	Admission — ADM-2026-00098	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2024-07-16 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "4d37435f-17e3-4e65-9772-bf2c0e71f182", "classId": "23a2108f-97e9-41d0-b37b-a068b4865da8", "sectionId": null, "admissionId": "80203060-6b71-4e18-8e91-f0b2978a9858", "admissionNo": "ADM-2026-00098", "academicYear": "2081-2082"}	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:09.737	2026-09-15 02:19:09.737	80665ddd-74c4-48f7-91d0-975366c42f9a
9822e59b-52df-4b8a-878e-548f095573fd	7fc7f86b-b3bb-4738-8ba5-55ac9a001af7	Admission — ADM-2026-00099	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2024-07-16 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "4d37435f-17e3-4e65-9772-bf2c0e71f182", "classId": "23a2108f-97e9-41d0-b37b-a068b4865da8", "sectionId": null, "admissionId": "008f8816-d49f-4784-aab0-68f15fd6ce96", "admissionNo": "ADM-2026-00099", "academicYear": "2081-2082"}	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:09.891	2026-09-15 02:19:09.891	80665ddd-74c4-48f7-91d0-975366c42f9a
6df6762b-d3a5-4a15-81e4-bcb5507e3732	3aaeac70-3c1e-429c-bea9-6a2b5599d6f7	Admission — ADM-2026-00100	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2024-07-16 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "4d37435f-17e3-4e65-9772-bf2c0e71f182", "classId": "23a2108f-97e9-41d0-b37b-a068b4865da8", "sectionId": null, "admissionId": "55f316db-273f-4908-8fb3-253409267a15", "admissionNo": "ADM-2026-00100", "academicYear": "2081-2082"}	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-15 02:19:10.061	2026-09-15 02:19:10.061	80665ddd-74c4-48f7-91d0-975366c42f9a
e7464a42-04e3-40ce-8f9b-4abe9cfada8f	51a4d3e5-7f2d-4ec0-a580-444a67619806	Admission — ADM-2026-00001	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2025-07-17 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "8988b125-47be-4b4d-bd03-98dc7f8c5303", "classId": "2dcf7d77-6f31-4e65-b72d-ad63cab09941", "sectionId": null, "admissionId": "8eed98ac-1b40-42f0-8d69-0ec994030c14", "admissionNo": "ADM-2026-00001", "academicYear": "2082-2083"}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:20:57.357	2026-09-15 02:20:57.357	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
f4a75948-bea2-4e4c-a911-26a1f56ae02e	185b920e-cba9-42fa-9ac9-167596eb1265	Admission — ADM-2026-00002	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2025-07-17 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "8988b125-47be-4b4d-bd03-98dc7f8c5303", "classId": "2dcf7d77-6f31-4e65-b72d-ad63cab09941", "sectionId": null, "admissionId": "ef059f8f-b54d-4b85-828e-747b19bbc994", "admissionNo": "ADM-2026-00002", "academicYear": "2082-2083"}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:20:57.54	2026-09-15 02:20:57.54	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
2f0a16dd-080a-4d18-83fe-935c33e3ab28	2b705e6b-c56a-4a68-9164-3c3ce989a91a	Admission — ADM-2026-00003	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2025-07-17 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "8988b125-47be-4b4d-bd03-98dc7f8c5303", "classId": "2dcf7d77-6f31-4e65-b72d-ad63cab09941", "sectionId": null, "admissionId": "09766f0d-ca38-42da-886d-71ea18346f34", "admissionNo": "ADM-2026-00003", "academicYear": "2082-2083"}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:20:57.69	2026-09-15 02:20:57.69	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
88e0d8a4-f240-4e77-8e9a-11b6197ee585	9f2dd5cf-13c9-4902-a963-d4cafea5de56	Admission — ADM-2026-00004	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2025-07-17 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "8988b125-47be-4b4d-bd03-98dc7f8c5303", "classId": "2dcf7d77-6f31-4e65-b72d-ad63cab09941", "sectionId": null, "admissionId": "e643d876-4507-4cc2-98ce-78fc3053fe18", "admissionNo": "ADM-2026-00004", "academicYear": "2082-2083"}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:20:57.842	2026-09-15 02:20:57.842	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
314f7d01-7736-4146-9ec3-d7f8a5c609a6	4728d390-6a1f-4710-a3d8-a78af8942634	Admission — ADM-2026-00005	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2025-07-17 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "8988b125-47be-4b4d-bd03-98dc7f8c5303", "classId": "2dcf7d77-6f31-4e65-b72d-ad63cab09941", "sectionId": null, "admissionId": "96f3d303-f765-4548-8f5e-48349e6d88e9", "admissionNo": "ADM-2026-00005", "academicYear": "2082-2083"}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:20:58.002	2026-09-15 02:20:58.002	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
1eb14351-503f-44e4-b480-82becc9ed3f7	8424185a-6da3-43a2-9af3-4e32037eaac5	Admission — ADM-2026-00006	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2025-07-17 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "8988b125-47be-4b4d-bd03-98dc7f8c5303", "classId": "2dcf7d77-6f31-4e65-b72d-ad63cab09941", "sectionId": null, "admissionId": "a1c1bd69-9fa9-4290-a77d-f68dd129cfcb", "admissionNo": "ADM-2026-00006", "academicYear": "2082-2083"}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:20:58.151	2026-09-15 02:20:58.151	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
5c547932-abd5-4e9e-a09f-d5fc0562345d	93a73344-dd85-4420-88fc-3a296e8a4034	Admission — ADM-2026-00007	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2025-07-17 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "8988b125-47be-4b4d-bd03-98dc7f8c5303", "classId": "2dcf7d77-6f31-4e65-b72d-ad63cab09941", "sectionId": null, "admissionId": "9b87dd64-21c6-4062-b3d8-5181f946a862", "admissionNo": "ADM-2026-00007", "academicYear": "2082-2083"}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:20:58.296	2026-09-15 02:20:58.296	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
e11f9e32-3eaf-4919-84d3-32f11bc0d38d	260b24a6-ff44-4f01-92d9-f0dd12077e38	Admission — ADM-2026-00008	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2025-07-17 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "8988b125-47be-4b4d-bd03-98dc7f8c5303", "classId": "2dcf7d77-6f31-4e65-b72d-ad63cab09941", "sectionId": null, "admissionId": "4b3b1d38-1fbe-495c-8da3-af80dd242e57", "admissionNo": "ADM-2026-00008", "academicYear": "2082-2083"}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:20:58.443	2026-09-15 02:20:58.443	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
d070dae4-65ea-486e-97d9-fb88a5cf3364	49c9ccd5-46d2-4701-87f3-97815141e340	Password reset via bulk action	Password reset in bulk by admin	password_reset	administrative	normal	2026-09-17 07:36:42.464	f	t	{"bulk": true}	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-17 07:36:42.599	2026-09-17 07:36:42.599	80665ddd-74c4-48f7-91d0-975366c42f9a
edafbe55-024e-4218-8e80-f0e4a1e77aa0	77d50b95-c1f3-4939-8bed-85389601a404	Admission — ADM-2026-00009	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2025-07-17 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "8988b125-47be-4b4d-bd03-98dc7f8c5303", "classId": "2dcf7d77-6f31-4e65-b72d-ad63cab09941", "sectionId": null, "admissionId": "817ee1ad-ef4b-4e77-b0fd-574aad81612b", "admissionNo": "ADM-2026-00009", "academicYear": "2082-2083"}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:20:58.589	2026-09-15 02:20:58.589	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
1a190ee2-eacc-44fb-8ff0-96b18277734a	8d0e7a1d-bf8a-4f23-a31d-f539815a9451	Admission — ADM-2026-00010	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2025-07-17 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "8988b125-47be-4b4d-bd03-98dc7f8c5303", "classId": "2dcf7d77-6f31-4e65-b72d-ad63cab09941", "sectionId": null, "admissionId": "e4e7bda4-26f2-4335-a18a-e887745fdb7e", "admissionNo": "ADM-2026-00010", "academicYear": "2082-2083"}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:20:58.74	2026-09-15 02:20:58.74	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
f7ad67bb-51db-46a5-855a-fec878c99cdd	aa2c9948-1a65-4ca8-acea-a8d0864cbf70	Admission — ADM-2026-00011	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2025-07-17 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "8988b125-47be-4b4d-bd03-98dc7f8c5303", "classId": "2dcf7d77-6f31-4e65-b72d-ad63cab09941", "sectionId": null, "admissionId": "f66396b9-f1e3-40fb-9566-6bc15d0cc733", "admissionNo": "ADM-2026-00011", "academicYear": "2082-2083"}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:20:58.899	2026-09-15 02:20:58.899	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
87c94c0a-2557-4970-a562-3677b3e48491	54d47d09-e985-49bc-a8d0-a9566b954fea	Admission — ADM-2026-00012	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2025-07-17 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "8988b125-47be-4b4d-bd03-98dc7f8c5303", "classId": "2dcf7d77-6f31-4e65-b72d-ad63cab09941", "sectionId": null, "admissionId": "db3ef46e-7478-45a6-bf85-41413b9b25e7", "admissionNo": "ADM-2026-00012", "academicYear": "2082-2083"}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:20:59.059	2026-09-15 02:20:59.059	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
1c11a509-8761-4371-8f64-51a6aab945e7	b09bb47f-2f71-4e18-9102-a6e8075db120	Admission — ADM-2026-00013	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2025-07-17 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "8988b125-47be-4b4d-bd03-98dc7f8c5303", "classId": "2dcf7d77-6f31-4e65-b72d-ad63cab09941", "sectionId": null, "admissionId": "3bf9c0ed-56a7-4dad-969d-0cc5b27b24fa", "admissionNo": "ADM-2026-00013", "academicYear": "2082-2083"}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:20:59.204	2026-09-15 02:20:59.204	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
79e637a8-e32d-4781-9c58-dd05a78a7e4c	e9598207-26cb-4f88-9a69-1d9d080e2e0e	Admission — ADM-2026-00014	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2025-07-17 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "8988b125-47be-4b4d-bd03-98dc7f8c5303", "classId": "2dcf7d77-6f31-4e65-b72d-ad63cab09941", "sectionId": null, "admissionId": "d04cbcb2-75a2-47ce-86a4-023c0ece14ee", "admissionNo": "ADM-2026-00014", "academicYear": "2082-2083"}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:20:59.348	2026-09-15 02:20:59.348	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
484b060e-db9d-4a97-be48-003487dafaca	8e2b958a-1e21-4302-a7b5-56d08f498fcc	Admission — ADM-2026-00015	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2025-07-17 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "8988b125-47be-4b4d-bd03-98dc7f8c5303", "classId": "2dcf7d77-6f31-4e65-b72d-ad63cab09941", "sectionId": null, "admissionId": "3a8dad16-c6ed-4a22-97c1-f738576d64fd", "admissionNo": "ADM-2026-00015", "academicYear": "2082-2083"}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:20:59.497	2026-09-15 02:20:59.497	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
c3c86d84-54b8-4083-aa93-593726c8951a	c287f0d1-9c91-42a0-b332-1e0710e76ae5	Admission — ADM-2026-00016	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2025-07-17 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "8988b125-47be-4b4d-bd03-98dc7f8c5303", "classId": "2dcf7d77-6f31-4e65-b72d-ad63cab09941", "sectionId": null, "admissionId": "e1923cdd-0e5f-489c-8244-5d7546ea0b81", "admissionNo": "ADM-2026-00016", "academicYear": "2082-2083"}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:20:59.657	2026-09-15 02:20:59.657	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
e9ca5ad1-ebb9-4934-9711-ffe1790ba905	79241fc7-f4c4-4c16-8ec7-b4c86bd519a7	Admission — ADM-2026-00017	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2025-07-17 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "8988b125-47be-4b4d-bd03-98dc7f8c5303", "classId": "2dcf7d77-6f31-4e65-b72d-ad63cab09941", "sectionId": null, "admissionId": "d4a5d33d-5642-4490-841d-9e05196b96f1", "admissionNo": "ADM-2026-00017", "academicYear": "2082-2083"}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:20:59.807	2026-09-15 02:20:59.807	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
a3f420f8-fe9c-40fe-966e-e59157a3a171	e18a6f4a-9313-4010-9859-1a69f31e0397	Admission — ADM-2026-00018	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2025-07-17 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "8988b125-47be-4b4d-bd03-98dc7f8c5303", "classId": "2dcf7d77-6f31-4e65-b72d-ad63cab09941", "sectionId": null, "admissionId": "b1d55764-c53f-4242-841b-b44f959a4fa1", "admissionNo": "ADM-2026-00018", "academicYear": "2082-2083"}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:00.004	2026-09-15 02:21:00.004	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
09df7de2-2c1f-430b-af25-2b92d1e946f9	ce3f77b2-d00d-4b52-8891-30aeb2dc4691	Admission — ADM-2026-00019	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2025-07-17 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "8988b125-47be-4b4d-bd03-98dc7f8c5303", "classId": "2dcf7d77-6f31-4e65-b72d-ad63cab09941", "sectionId": null, "admissionId": "79b62dc6-fea4-4db3-a20e-2899194bb04e", "admissionNo": "ADM-2026-00019", "academicYear": "2082-2083"}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:00.144	2026-09-15 02:21:00.144	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
97bf6322-ae6c-4e54-8ab2-7d36d45378f8	72ca1907-d651-4499-92e0-e174d08a89ca	Admission — ADM-2026-00020	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2025-07-17 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "8988b125-47be-4b4d-bd03-98dc7f8c5303", "classId": "2dcf7d77-6f31-4e65-b72d-ad63cab09941", "sectionId": null, "admissionId": "a3dbed5d-e63b-40fa-9e5a-0bc34db3843b", "admissionNo": "ADM-2026-00020", "academicYear": "2082-2083"}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:00.286	2026-09-15 02:21:00.286	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
3f51a8fe-3c80-465a-ba32-afc31606278d	e7424c11-0939-48a7-9ffa-8aa36c086a0e	Password reset via bulk action	Password reset in bulk by admin	password_reset	administrative	normal	2026-09-17 07:36:42.464	f	t	{"bulk": true}	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-17 07:36:42.602	2026-09-17 07:36:42.602	80665ddd-74c4-48f7-91d0-975366c42f9a
9a060ee1-8555-45ef-904c-a630b1f5d733	d819b870-5bf3-4dfc-b26d-7bc3ed9ccd99	Admission — ADM-2026-00021	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2025-07-17 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "8988b125-47be-4b4d-bd03-98dc7f8c5303", "classId": "2dcf7d77-6f31-4e65-b72d-ad63cab09941", "sectionId": null, "admissionId": "f749f9a0-16e6-422f-b5e1-7893b164749e", "admissionNo": "ADM-2026-00021", "academicYear": "2082-2083"}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:00.431	2026-09-15 02:21:00.431	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
ff41de75-cdd4-49b9-969b-a280efc67706	4812121c-bee1-46a6-82b9-f0df6e9bc6fc	Admission — ADM-2026-00022	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2025-07-17 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "8988b125-47be-4b4d-bd03-98dc7f8c5303", "classId": "2dcf7d77-6f31-4e65-b72d-ad63cab09941", "sectionId": null, "admissionId": "adef9ba2-8465-4be1-81d4-a90e52afe772", "admissionNo": "ADM-2026-00022", "academicYear": "2082-2083"}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:00.576	2026-09-15 02:21:00.576	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
015a8d6c-ca32-4c79-b096-ad75ed6a8a8c	a15cc018-39f1-4f33-b980-5c673ee67665	Admission — ADM-2026-00023	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2025-07-17 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "8988b125-47be-4b4d-bd03-98dc7f8c5303", "classId": "2dcf7d77-6f31-4e65-b72d-ad63cab09941", "sectionId": null, "admissionId": "ac2b0006-5fa1-4063-aca5-3312cc030916", "admissionNo": "ADM-2026-00023", "academicYear": "2082-2083"}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:00.731	2026-09-15 02:21:00.731	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
b5294089-859b-4290-b39c-0615e85e37e1	2621af95-d422-45eb-8713-4b2947704ff2	Admission — ADM-2026-00024	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2025-07-17 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "8988b125-47be-4b4d-bd03-98dc7f8c5303", "classId": "2dcf7d77-6f31-4e65-b72d-ad63cab09941", "sectionId": null, "admissionId": "40464e18-ee15-45d3-9595-a0fd6faa80b8", "admissionNo": "ADM-2026-00024", "academicYear": "2082-2083"}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:00.881	2026-09-15 02:21:00.881	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
16f74d7f-a5d2-45d3-a96d-ae6e24b6a2b4	63bfb535-64f4-4b8f-8f77-3a06b868466e	Admission — ADM-2026-00025	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2025-07-17 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "8988b125-47be-4b4d-bd03-98dc7f8c5303", "classId": "2dcf7d77-6f31-4e65-b72d-ad63cab09941", "sectionId": null, "admissionId": "2bc03ddd-c760-4f15-89be-beac8342f0b5", "admissionNo": "ADM-2026-00025", "academicYear": "2082-2083"}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:01.05	2026-09-15 02:21:01.05	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
4dc87df4-bc2e-4f1a-b508-125a8e7ed4b8	3380e63c-b6d7-4e03-a086-1d5061d03f87	Admission — ADM-2026-00026	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2025-07-17 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "8988b125-47be-4b4d-bd03-98dc7f8c5303", "classId": "2dcf7d77-6f31-4e65-b72d-ad63cab09941", "sectionId": null, "admissionId": "f7b8be95-c520-4e63-b2f0-36e41fbf3a70", "admissionNo": "ADM-2026-00026", "academicYear": "2082-2083"}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:01.216	2026-09-15 02:21:01.216	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
4b9ff1f7-4a3f-4cda-83d1-cf8ab37b5126	e93a80c0-f4e8-4f65-bd7a-bd343fd36dbf	Admission — ADM-2026-00027	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2025-07-17 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "8988b125-47be-4b4d-bd03-98dc7f8c5303", "classId": "2dcf7d77-6f31-4e65-b72d-ad63cab09941", "sectionId": null, "admissionId": "c6fae5ad-2dae-45ed-bba5-f00fae736a12", "admissionNo": "ADM-2026-00027", "academicYear": "2082-2083"}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:01.374	2026-09-15 02:21:01.374	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
994db0ab-82ea-43ed-8d73-d1eb261c80fa	12b12de6-3101-41a3-b140-7ae09e1c834a	Admission — ADM-2026-00028	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2025-07-17 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "8988b125-47be-4b4d-bd03-98dc7f8c5303", "classId": "2dcf7d77-6f31-4e65-b72d-ad63cab09941", "sectionId": null, "admissionId": "92f79530-678d-41f2-883c-f180fd2bf7b8", "admissionNo": "ADM-2026-00028", "academicYear": "2082-2083"}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:01.515	2026-09-15 02:21:01.515	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
92821d82-ae5d-4d01-a786-f2c35da5e8b9	28b63a93-6c2e-4441-a296-4a584d7d9545	Admission — ADM-2026-00029	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2025-07-17 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "8988b125-47be-4b4d-bd03-98dc7f8c5303", "classId": "2dcf7d77-6f31-4e65-b72d-ad63cab09941", "sectionId": null, "admissionId": "a5db98e3-8cb5-4cc8-b7d4-64c4f317539a", "admissionNo": "ADM-2026-00029", "academicYear": "2082-2083"}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:01.669	2026-09-15 02:21:01.669	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
fc02f1bb-b1f0-4583-909b-5908d9ae9337	ffa4274b-033c-49c6-8847-d63d56c66814	Admission — ADM-2026-00030	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2025-07-17 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "8988b125-47be-4b4d-bd03-98dc7f8c5303", "classId": "2dcf7d77-6f31-4e65-b72d-ad63cab09941", "sectionId": null, "admissionId": "ed226681-ad9e-4311-96fd-e4555ccbfafc", "admissionNo": "ADM-2026-00030", "academicYear": "2082-2083"}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:01.815	2026-09-15 02:21:01.815	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
73d80eb5-6389-455f-818f-8ecaae0081d3	2be18d97-25d4-4692-a295-79717358aad2	Admission — ADM-2026-00031	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2025-07-17 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "8988b125-47be-4b4d-bd03-98dc7f8c5303", "classId": "2dcf7d77-6f31-4e65-b72d-ad63cab09941", "sectionId": null, "admissionId": "b98000e5-db47-4c4a-876a-fdb94b5182ce", "admissionNo": "ADM-2026-00031", "academicYear": "2082-2083"}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:01.967	2026-09-15 02:21:01.967	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
ee29777a-81b9-48a4-a096-afad1d806aca	8026f04a-027a-4a7c-bb99-cbd4ddedfe04	Admission — ADM-2026-00032	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2025-07-17 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "8988b125-47be-4b4d-bd03-98dc7f8c5303", "classId": "2dcf7d77-6f31-4e65-b72d-ad63cab09941", "sectionId": null, "admissionId": "47e30b99-299a-4a8d-9f0d-05317d4dce08", "admissionNo": "ADM-2026-00032", "academicYear": "2082-2083"}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:02.169	2026-09-15 02:21:02.169	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
f12f9801-bdc8-48ac-bb39-fae66351c6cb	da00d47d-96f5-4898-bb46-7b4ed6fa2601	Password reset via bulk action	Password reset in bulk by admin	password_reset	administrative	normal	2026-09-17 07:36:42.464	f	t	{"bulk": true}	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-17 07:36:42.605	2026-09-17 07:36:42.605	80665ddd-74c4-48f7-91d0-975366c42f9a
62b62060-2a1e-4b7c-9e34-b301e20e2349	5d1c9d0e-794c-4718-bb39-a60bf6a2cf4e	Admission — ADM-2026-00033	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2025-07-17 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "8988b125-47be-4b4d-bd03-98dc7f8c5303", "classId": "2dcf7d77-6f31-4e65-b72d-ad63cab09941", "sectionId": null, "admissionId": "6ce9faeb-de05-4afe-80a1-a3d1da472915", "admissionNo": "ADM-2026-00033", "academicYear": "2082-2083"}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:02.319	2026-09-15 02:21:02.319	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
8f341deb-c0cb-4fce-84fe-24250ff61f6c	78e954e5-40a0-43da-8c7e-f631749676ee	Admission — ADM-2026-00034	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2025-07-17 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "8988b125-47be-4b4d-bd03-98dc7f8c5303", "classId": "2dcf7d77-6f31-4e65-b72d-ad63cab09941", "sectionId": null, "admissionId": "b02ce162-9d71-473d-8be1-a079f4ae155b", "admissionNo": "ADM-2026-00034", "academicYear": "2082-2083"}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:02.471	2026-09-15 02:21:02.471	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
452c9f26-7d24-41c0-8c3c-dca674f629ed	fed03ca2-c54d-41bd-8019-b5a6274efcf1	Admission — ADM-2026-00035	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2025-07-17 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "8988b125-47be-4b4d-bd03-98dc7f8c5303", "classId": "2dcf7d77-6f31-4e65-b72d-ad63cab09941", "sectionId": null, "admissionId": "e3ecb0d2-2a04-43b1-bd6b-e8ff019d55ca", "admissionNo": "ADM-2026-00035", "academicYear": "2082-2083"}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:02.625	2026-09-15 02:21:02.625	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
aefde277-b497-4ec4-9b3f-4ac13134101e	c88b81e4-0942-47a8-8e56-7e247d5afdec	Admission — ADM-2026-00036	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2025-07-17 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "8988b125-47be-4b4d-bd03-98dc7f8c5303", "classId": "2dcf7d77-6f31-4e65-b72d-ad63cab09941", "sectionId": null, "admissionId": "96b8560c-cbe7-43f4-b464-d915bcec7a3f", "admissionNo": "ADM-2026-00036", "academicYear": "2082-2083"}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:02.779	2026-09-15 02:21:02.779	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
e0b8941e-49e0-452c-8cc7-49162dbed171	6eea8b67-76bb-491f-a560-637be2064977	Admission — ADM-2026-00037	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2025-07-17 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "8988b125-47be-4b4d-bd03-98dc7f8c5303", "classId": "2dcf7d77-6f31-4e65-b72d-ad63cab09941", "sectionId": null, "admissionId": "2d9d3a1d-3232-4aaf-9e4b-abf2b1101d39", "admissionNo": "ADM-2026-00037", "academicYear": "2082-2083"}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:02.925	2026-09-15 02:21:02.925	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
aede93f4-43cc-4712-9d55-ba9b9e2c2251	5ebe6585-f7d9-4f50-9cf2-7c4688fd4d09	Admission — ADM-2026-00038	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2025-07-17 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "8988b125-47be-4b4d-bd03-98dc7f8c5303", "classId": "2dcf7d77-6f31-4e65-b72d-ad63cab09941", "sectionId": null, "admissionId": "d2d9d4f2-17bf-4d75-8422-7b1b77d74faa", "admissionNo": "ADM-2026-00038", "academicYear": "2082-2083"}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:03.066	2026-09-15 02:21:03.066	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
fca7e8b6-f46c-4dd0-aca1-b50821f31060	9831ce52-df30-4cee-a270-3b761d58b157	Admission — ADM-2026-00039	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2025-07-17 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "8988b125-47be-4b4d-bd03-98dc7f8c5303", "classId": "2dcf7d77-6f31-4e65-b72d-ad63cab09941", "sectionId": null, "admissionId": "440e7e2d-1630-43c9-a7fe-6bcbc8aaed37", "admissionNo": "ADM-2026-00039", "academicYear": "2082-2083"}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:03.217	2026-09-15 02:21:03.217	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
d8055a9a-6cf4-4db6-8bc5-2904b9be7b3d	ad873ad7-e21d-4380-b695-1f9b7077afe2	Admission — ADM-2026-00040	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2025-07-17 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "8988b125-47be-4b4d-bd03-98dc7f8c5303", "classId": "2dcf7d77-6f31-4e65-b72d-ad63cab09941", "sectionId": null, "admissionId": "aebdbf42-cec0-488c-8c81-3649315b25bb", "admissionNo": "ADM-2026-00040", "academicYear": "2082-2083"}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:03.378	2026-09-15 02:21:03.378	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
72ce5629-6249-4454-a921-3eacc6db4b15	b43eae50-375f-4a71-89ad-1229bfc91b45	Admission — ADM-2026-00041	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2026-07-17 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "c66c61a8-88b2-458b-9af1-2c57dfc9f5ac", "classId": "f4809079-094a-459b-86f7-239d4f6f62e9", "sectionId": null, "admissionId": "98c2b25a-b7c5-4865-b619-31e1351d3b85", "admissionNo": "ADM-2026-00041", "academicYear": "2083-2084"}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:03.532	2026-09-15 02:21:03.532	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
81eff507-b9bd-4f64-a2e8-8a341c4dcb20	f7bfd93e-85a0-41e6-9df8-5cf4409f41ba	Admission — ADM-2026-00042	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2026-07-17 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "c66c61a8-88b2-458b-9af1-2c57dfc9f5ac", "classId": "f4809079-094a-459b-86f7-239d4f6f62e9", "sectionId": null, "admissionId": "2ca56a52-bafa-443b-bb8c-3200c24d1cc6", "admissionNo": "ADM-2026-00042", "academicYear": "2083-2084"}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:03.681	2026-09-15 02:21:03.681	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
7d9ad892-05c2-4a7f-af95-23732a5d141e	a050e350-82d5-4e1d-9ff7-068efa5f0c60	Admission — ADM-2026-00043	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2026-07-17 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "c66c61a8-88b2-458b-9af1-2c57dfc9f5ac", "classId": "f4809079-094a-459b-86f7-239d4f6f62e9", "sectionId": null, "admissionId": "d213bb61-847d-459f-8236-c1ff4dd4531a", "admissionNo": "ADM-2026-00043", "academicYear": "2083-2084"}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:03.827	2026-09-15 02:21:03.827	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
abbf492e-3f4d-43c5-bf6c-cffc60aaf9fe	bbd1ad08-fe70-46c4-b844-fbb44b0d261e	Admission — ADM-2026-00044	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2026-07-17 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "c66c61a8-88b2-458b-9af1-2c57dfc9f5ac", "classId": "f4809079-094a-459b-86f7-239d4f6f62e9", "sectionId": null, "admissionId": "8cd15af2-ed9f-4285-988f-575b3acd9da0", "admissionNo": "ADM-2026-00044", "academicYear": "2083-2084"}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:03.974	2026-09-15 02:21:03.974	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
cc591da5-fccc-449d-9d77-1d72973ccb91	95204aad-72dc-4899-acfc-96979676c608	Password reset via bulk action	Password reset in bulk by admin	password_reset	administrative	normal	2026-09-17 07:36:42.464	f	t	{"bulk": true}	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-17 07:36:42.608	2026-09-17 07:36:42.608	80665ddd-74c4-48f7-91d0-975366c42f9a
d7407203-9d32-412d-9632-08402fe913d7	a2534d7f-8b3a-48ff-ad55-39baf194410d	Admission — ADM-2026-00045	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2026-07-17 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "c66c61a8-88b2-458b-9af1-2c57dfc9f5ac", "classId": "f4809079-094a-459b-86f7-239d4f6f62e9", "sectionId": null, "admissionId": "4c5c9e6e-b975-4402-900b-63511e4bd410", "admissionNo": "ADM-2026-00045", "academicYear": "2083-2084"}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:04.124	2026-09-15 02:21:04.124	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
734fbce8-7ce0-4fdc-a103-250a5d5eac71	18c08113-6771-427c-a1a3-5c707dda5c2d	Admission — ADM-2026-00046	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2026-07-17 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "c66c61a8-88b2-458b-9af1-2c57dfc9f5ac", "classId": "f4809079-094a-459b-86f7-239d4f6f62e9", "sectionId": null, "admissionId": "c53cefc3-b7e2-45db-a88c-2fd170d3b742", "admissionNo": "ADM-2026-00046", "academicYear": "2083-2084"}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:04.271	2026-09-15 02:21:04.271	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
c2694209-832b-4e90-90a6-609dbe1f7e2b	87d94f69-af40-4cc7-acd8-777b710048c9	Admission — ADM-2026-00047	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2026-07-17 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "c66c61a8-88b2-458b-9af1-2c57dfc9f5ac", "classId": "f4809079-094a-459b-86f7-239d4f6f62e9", "sectionId": null, "admissionId": "9194dbe3-b9ec-4649-b40e-a36afaba612a", "admissionNo": "ADM-2026-00047", "academicYear": "2083-2084"}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:04.422	2026-09-15 02:21:04.422	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
3b7c2551-a5f6-4ad4-b6ad-776806ef77f6	c1d7f24b-1588-4f41-aedc-1ba35b9513ce	Admission — ADM-2026-00048	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2026-07-17 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "c66c61a8-88b2-458b-9af1-2c57dfc9f5ac", "classId": "f4809079-094a-459b-86f7-239d4f6f62e9", "sectionId": null, "admissionId": "019609ff-9155-47f9-9b10-f7b8e1779e71", "admissionNo": "ADM-2026-00048", "academicYear": "2083-2084"}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:04.58	2026-09-15 02:21:04.58	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
6b9aa777-1ef5-4a77-b86e-a8f28da6cb27	f0439988-f1eb-4bbc-83fc-8ce629eb2c7e	Admission — ADM-2026-00049	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2026-07-17 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "c66c61a8-88b2-458b-9af1-2c57dfc9f5ac", "classId": "f4809079-094a-459b-86f7-239d4f6f62e9", "sectionId": null, "admissionId": "c1d19457-c133-4460-982f-50d5d3ee557c", "admissionNo": "ADM-2026-00049", "academicYear": "2083-2084"}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:04.73	2026-09-15 02:21:04.73	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
5a6abe44-4820-4a97-9219-5633a1005ec0	1ebeb417-e5de-4e5b-8a50-1cdcff8098cc	Admission — ADM-2026-00050	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2026-07-17 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "c66c61a8-88b2-458b-9af1-2c57dfc9f5ac", "classId": "f4809079-094a-459b-86f7-239d4f6f62e9", "sectionId": null, "admissionId": "98100415-3b4f-482b-be78-fc656a101232", "admissionNo": "ADM-2026-00050", "academicYear": "2083-2084"}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:04.885	2026-09-15 02:21:04.885	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
545021a3-4ff1-4130-aafe-e16a47bdb40d	db44ad62-99ee-407b-ae50-48132518d905	Admission — ADM-2026-00051	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2026-07-17 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "c66c61a8-88b2-458b-9af1-2c57dfc9f5ac", "classId": "f4809079-094a-459b-86f7-239d4f6f62e9", "sectionId": null, "admissionId": "6dd2f8cd-8739-4cab-a354-fe9c66a13352", "admissionNo": "ADM-2026-00051", "academicYear": "2083-2084"}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:05.042	2026-09-15 02:21:05.042	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
2685de3f-e8ba-4350-847e-25a7cad2f90b	3d7b3931-b16f-4e5a-879d-29ca4981589b	Admission — ADM-2026-00052	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2026-07-17 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "c66c61a8-88b2-458b-9af1-2c57dfc9f5ac", "classId": "f4809079-094a-459b-86f7-239d4f6f62e9", "sectionId": null, "admissionId": "15aa6aaf-2dd5-4eca-bdbe-b9f27eb026f1", "admissionNo": "ADM-2026-00052", "academicYear": "2083-2084"}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:05.188	2026-09-15 02:21:05.188	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
1830de73-3181-4333-98e3-a9642b5fd19e	5ef248d2-f0b5-4103-8741-5742bbfa5a2b	Admission — ADM-2026-00053	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2026-07-17 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "c66c61a8-88b2-458b-9af1-2c57dfc9f5ac", "classId": "f4809079-094a-459b-86f7-239d4f6f62e9", "sectionId": null, "admissionId": "667e6cb8-b58e-4343-a007-cf21dd429503", "admissionNo": "ADM-2026-00053", "academicYear": "2083-2084"}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:05.346	2026-09-15 02:21:05.346	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
efe5c4f2-aa07-41e8-bd35-9525dc9c990d	934c92f0-07e8-473e-8fed-59e64e4bbe55	Admission — ADM-2026-00054	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2026-07-17 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "c66c61a8-88b2-458b-9af1-2c57dfc9f5ac", "classId": "f4809079-094a-459b-86f7-239d4f6f62e9", "sectionId": null, "admissionId": "81fc5fda-f36e-49df-a2d1-06c61d0968f9", "admissionNo": "ADM-2026-00054", "academicYear": "2083-2084"}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:05.526	2026-09-15 02:21:05.526	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
637fb5dc-cfe2-462c-bed1-c0fa0b851a2c	ba1dffcd-2518-4eef-b4e2-0ad9427c24b8	Admission — ADM-2026-00055	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2026-07-17 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "c66c61a8-88b2-458b-9af1-2c57dfc9f5ac", "classId": "f4809079-094a-459b-86f7-239d4f6f62e9", "sectionId": null, "admissionId": "f44d436a-3226-4c0b-b2a1-39fa72c30cba", "admissionNo": "ADM-2026-00055", "academicYear": "2083-2084"}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:05.701	2026-09-15 02:21:05.701	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
78ccf804-a9e6-4515-95cf-9eba95dc19ca	05105203-0c44-4af9-8bc9-8319818fc407	Admission — ADM-2026-00056	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2026-07-17 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "c66c61a8-88b2-458b-9af1-2c57dfc9f5ac", "classId": "f4809079-094a-459b-86f7-239d4f6f62e9", "sectionId": null, "admissionId": "56dbdb81-4eb7-4ebd-8aff-65c0b77798ed", "admissionNo": "ADM-2026-00056", "academicYear": "2083-2084"}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:05.844	2026-09-15 02:21:05.844	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
0dfaa894-567d-45f9-8672-d8cfa5762716	736cfc7b-3eeb-47ee-9f6f-65a8be949ce4	Password reset via bulk action	Password reset in bulk by admin	password_reset	administrative	normal	2026-09-17 07:36:42.464	f	t	{"bulk": true}	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-17 07:36:42.611	2026-09-17 07:36:42.611	80665ddd-74c4-48f7-91d0-975366c42f9a
7cc5f7fb-68e0-4b0b-af2f-442efaccaaa6	2625baea-1cd9-464d-bc7a-5f14e8003147	Admission — ADM-2026-00057	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2026-07-17 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "c66c61a8-88b2-458b-9af1-2c57dfc9f5ac", "classId": "f4809079-094a-459b-86f7-239d4f6f62e9", "sectionId": null, "admissionId": "5945a2d4-c7cc-4701-a0af-757dad9ebe9f", "admissionNo": "ADM-2026-00057", "academicYear": "2083-2084"}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:05.992	2026-09-15 02:21:05.992	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
1398b1f8-6e37-4892-a951-6637e37b199f	3b659a0b-560a-4766-a41a-2f5dc0718389	Admission — ADM-2026-00058	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2026-07-17 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "c66c61a8-88b2-458b-9af1-2c57dfc9f5ac", "classId": "f4809079-094a-459b-86f7-239d4f6f62e9", "sectionId": null, "admissionId": "26e813d0-f33b-4966-ac04-85151abd5549", "admissionNo": "ADM-2026-00058", "academicYear": "2083-2084"}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:06.153	2026-09-15 02:21:06.153	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
c25ee0c4-f90e-49fc-933f-c1ac30784627	d3ae764c-c8f7-4b99-bbf1-d3ad6f99b16e	Admission — ADM-2026-00059	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2026-07-17 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "c66c61a8-88b2-458b-9af1-2c57dfc9f5ac", "classId": "f4809079-094a-459b-86f7-239d4f6f62e9", "sectionId": null, "admissionId": "5d30bf36-3193-45de-b88a-50b0206abca4", "admissionNo": "ADM-2026-00059", "academicYear": "2083-2084"}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:06.3	2026-09-15 02:21:06.3	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
0ba220f8-e00a-4dfa-922c-bb9c262ff7dc	a502fae8-bbd0-40e1-8816-0fbf45041571	Admission — ADM-2026-00060	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2026-07-17 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "c66c61a8-88b2-458b-9af1-2c57dfc9f5ac", "classId": "f4809079-094a-459b-86f7-239d4f6f62e9", "sectionId": null, "admissionId": "8cf8cf05-a34f-4ddf-8657-509de63fc7ac", "admissionNo": "ADM-2026-00060", "academicYear": "2083-2084"}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:06.448	2026-09-15 02:21:06.448	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
df830ca3-d21f-4fee-a7fe-6d9ae2a381d3	9fbb96ce-e7b8-447a-bfd9-3e64322fdb9e	Admission — ADM-2026-00061	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2026-07-17 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "c66c61a8-88b2-458b-9af1-2c57dfc9f5ac", "classId": "f4809079-094a-459b-86f7-239d4f6f62e9", "sectionId": null, "admissionId": "4206aa72-6d29-412a-8c2c-efce77065ebd", "admissionNo": "ADM-2026-00061", "academicYear": "2083-2084"}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:06.593	2026-09-15 02:21:06.593	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
3cf42844-4017-42f4-854f-945cd0ece352	d86584aa-3d88-48c3-9f0d-ad3fe1296e4c	Admission — ADM-2026-00062	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2026-07-17 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "c66c61a8-88b2-458b-9af1-2c57dfc9f5ac", "classId": "f4809079-094a-459b-86f7-239d4f6f62e9", "sectionId": null, "admissionId": "8d332a5b-3ada-47ef-a3b6-efc80e0d7abf", "admissionNo": "ADM-2026-00062", "academicYear": "2083-2084"}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:06.74	2026-09-15 02:21:06.74	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
247a6046-906c-4163-8fa2-9e03aed20926	c2345d40-00dd-4e42-9191-360c37901de0	Admission — ADM-2026-00063	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2026-07-17 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "c66c61a8-88b2-458b-9af1-2c57dfc9f5ac", "classId": "f4809079-094a-459b-86f7-239d4f6f62e9", "sectionId": null, "admissionId": "fe9ae8c4-aaf6-4b20-a2d0-8fc064c01656", "admissionNo": "ADM-2026-00063", "academicYear": "2083-2084"}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:06.898	2026-09-15 02:21:06.898	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
6fec0caa-5a23-47aa-9cf5-bc49781b2d6a	4d6481e0-fa6b-407d-879c-aae0cbfdb504	Admission — ADM-2026-00064	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2026-07-17 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "c66c61a8-88b2-458b-9af1-2c57dfc9f5ac", "classId": "f4809079-094a-459b-86f7-239d4f6f62e9", "sectionId": null, "admissionId": "1f37be82-42a8-4c3f-8daf-48d208f4d1d6", "admissionNo": "ADM-2026-00064", "academicYear": "2083-2084"}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:07.117	2026-09-15 02:21:07.117	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
e8bac4f0-ead7-41ac-b8e2-9c7bc0b4c353	b55d8872-200b-41ea-bafa-883ee584f0bd	Admission — ADM-2026-00065	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2026-07-17 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "c66c61a8-88b2-458b-9af1-2c57dfc9f5ac", "classId": "f4809079-094a-459b-86f7-239d4f6f62e9", "sectionId": null, "admissionId": "fd5c9d79-e389-4386-850a-7d9dceb53037", "admissionNo": "ADM-2026-00065", "academicYear": "2083-2084"}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:07.267	2026-09-15 02:21:07.267	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
ffaa1a5e-b104-47b8-acb3-bf06565ff380	77801ee0-4ee7-45ea-8b4d-07899b712d04	Admission — ADM-2026-00066	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2026-07-17 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "c66c61a8-88b2-458b-9af1-2c57dfc9f5ac", "classId": "f4809079-094a-459b-86f7-239d4f6f62e9", "sectionId": null, "admissionId": "5fd469eb-112d-4184-bc10-eec908f45bae", "admissionNo": "ADM-2026-00066", "academicYear": "2083-2084"}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:07.405	2026-09-15 02:21:07.405	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
8887aa33-7b40-4b40-99e8-0bcee53a9eb8	362f9b3f-0a49-413e-a283-ef9736f9cef4	Admission — ADM-2026-00067	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2026-07-17 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "c66c61a8-88b2-458b-9af1-2c57dfc9f5ac", "classId": "f4809079-094a-459b-86f7-239d4f6f62e9", "sectionId": null, "admissionId": "c94eeeda-e84e-403c-a6fc-ffc6cd97298c", "admissionNo": "ADM-2026-00067", "academicYear": "2083-2084"}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:07.554	2026-09-15 02:21:07.554	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
5c4b19bb-16c4-4b75-a7e4-3ceff5af79cf	5a36a84e-3c2c-45c0-ae95-d30896f18291	Admission — ADM-2026-00068	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2026-07-17 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "c66c61a8-88b2-458b-9af1-2c57dfc9f5ac", "classId": "f4809079-094a-459b-86f7-239d4f6f62e9", "sectionId": null, "admissionId": "434247b1-98c3-44ef-833a-1d142d5135ae", "admissionNo": "ADM-2026-00068", "academicYear": "2083-2084"}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:07.699	2026-09-15 02:21:07.699	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
4c014d5f-c165-4570-bcbd-1ebf586d03d0	5c3ddcd5-6dd9-4691-a89a-b1c537722587	Password reset via bulk action	Password reset in bulk by admin	password_reset	administrative	normal	2026-09-17 07:36:42.464	f	t	{"bulk": true}	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-17 07:36:42.615	2026-09-17 07:36:42.615	80665ddd-74c4-48f7-91d0-975366c42f9a
cbf55160-1049-41eb-92f5-e6987dcb0036	080bb62a-04c9-4312-a274-1c0d9ce4d7b1	Admission — ADM-2026-00069	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2026-07-17 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "c66c61a8-88b2-458b-9af1-2c57dfc9f5ac", "classId": "f4809079-094a-459b-86f7-239d4f6f62e9", "sectionId": null, "admissionId": "2b8ef233-9d2f-45bb-970c-60a299b704d8", "admissionNo": "ADM-2026-00069", "academicYear": "2083-2084"}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:07.855	2026-09-15 02:21:07.855	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
90c864d0-6fd3-48af-8762-fddd48db938e	c78019d0-43a9-48e5-8fa3-4748e039b54b	Admission — ADM-2026-00070	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2026-07-17 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "c66c61a8-88b2-458b-9af1-2c57dfc9f5ac", "classId": "f4809079-094a-459b-86f7-239d4f6f62e9", "sectionId": null, "admissionId": "5a172d70-2bf6-4498-97e4-2ca35a450ddd", "admissionNo": "ADM-2026-00070", "academicYear": "2083-2084"}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:08.004	2026-09-15 02:21:08.004	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
3e4d276a-9d39-407a-bff3-d3a7cc8863a7	4ca83221-0b06-4acd-ae68-aaf00c08dda6	Admission — ADM-2026-00071	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2026-07-17 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "c66c61a8-88b2-458b-9af1-2c57dfc9f5ac", "classId": "f4809079-094a-459b-86f7-239d4f6f62e9", "sectionId": null, "admissionId": "44ea936c-ea0c-471a-b502-2222f6cbae33", "admissionNo": "ADM-2026-00071", "academicYear": "2083-2084"}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:08.151	2026-09-15 02:21:08.151	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
08521506-4820-493a-aa63-abc8f738645c	d311807f-7b4b-4a34-bd44-e440b52d94eb	Admission — ADM-2026-00072	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2024-07-16 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "6617e8df-2e90-47ba-af2c-17e241034de0", "classId": "710487c9-6f76-4c12-812b-caa3fcf705f0", "sectionId": null, "admissionId": "a2448113-925a-41a9-b37b-b61ff218eff5", "admissionNo": "ADM-2026-00072", "academicYear": "2081-2082"}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:08.318	2026-09-15 02:21:08.318	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
5df1c7ac-f747-4fde-b2de-f19b47098d91	4a771037-f500-4761-b11c-c1b32ff40ae2	Admission — ADM-2026-00073	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2024-07-16 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "6617e8df-2e90-47ba-af2c-17e241034de0", "classId": "710487c9-6f76-4c12-812b-caa3fcf705f0", "sectionId": null, "admissionId": "1203b969-bd02-4602-ac1f-2f78ec1fd6e6", "admissionNo": "ADM-2026-00073", "academicYear": "2081-2082"}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:08.474	2026-09-15 02:21:08.474	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
a8b5a87e-99c8-4d6f-9696-18d289afebdd	2e78d4de-c73c-4aa4-aa12-a93f4e4e759e	Admission — ADM-2026-00074	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2024-07-16 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "6617e8df-2e90-47ba-af2c-17e241034de0", "classId": "710487c9-6f76-4c12-812b-caa3fcf705f0", "sectionId": null, "admissionId": "b9965c7e-7b6a-4d97-bfd1-6c4b6ed2d25d", "admissionNo": "ADM-2026-00074", "academicYear": "2081-2082"}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:08.653	2026-09-15 02:21:08.653	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
ade3fe7c-649f-44fa-af59-e0522e0f5e72	87dc1878-9761-4994-bc7c-64ae2e7ff29c	Admission — ADM-2026-00075	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2024-07-16 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "6617e8df-2e90-47ba-af2c-17e241034de0", "classId": "710487c9-6f76-4c12-812b-caa3fcf705f0", "sectionId": null, "admissionId": "dacbac74-60a6-46d8-9ec9-ff192cc66bd4", "admissionNo": "ADM-2026-00075", "academicYear": "2081-2082"}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:08.85	2026-09-15 02:21:08.85	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
3739521b-0db9-49ac-93cb-40a51134ec4c	9d917ac5-e663-4b20-ab4d-0aaf68682260	Admission — ADM-2026-00076	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2024-07-16 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "6617e8df-2e90-47ba-af2c-17e241034de0", "classId": "710487c9-6f76-4c12-812b-caa3fcf705f0", "sectionId": null, "admissionId": "d4f9eb01-069b-4eb3-927a-80fff79bf943", "admissionNo": "ADM-2026-00076", "academicYear": "2081-2082"}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:09.068	2026-09-15 02:21:09.068	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
2423c23c-92be-4efd-b3c7-7712fc5a6eb2	d91b8014-3089-400e-a25d-21acdceef77e	Admission — ADM-2026-00077	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2024-07-16 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "6617e8df-2e90-47ba-af2c-17e241034de0", "classId": "710487c9-6f76-4c12-812b-caa3fcf705f0", "sectionId": null, "admissionId": "91e26616-c3dd-428b-ab28-4dd3d977cda8", "admissionNo": "ADM-2026-00077", "academicYear": "2081-2082"}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:09.23	2026-09-15 02:21:09.23	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
faff5613-9608-4e68-9f3e-e69f02955d07	08a9f541-e052-445f-81cb-83aa18f29f14	Admission — ADM-2026-00078	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2024-07-16 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "6617e8df-2e90-47ba-af2c-17e241034de0", "classId": "710487c9-6f76-4c12-812b-caa3fcf705f0", "sectionId": null, "admissionId": "9448695f-5a94-4e3c-89a9-1cc4cbd428d3", "admissionNo": "ADM-2026-00078", "academicYear": "2081-2082"}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:09.384	2026-09-15 02:21:09.384	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
3f3d5682-89ea-4dd0-b7f1-989876c80f12	9624e64a-248a-40f1-b2c0-e5d95da2aa07	Admission — ADM-2026-00079	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2024-07-16 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "6617e8df-2e90-47ba-af2c-17e241034de0", "classId": "710487c9-6f76-4c12-812b-caa3fcf705f0", "sectionId": null, "admissionId": "cecfebd7-cc84-4608-b617-0c83140c3592", "admissionNo": "ADM-2026-00079", "academicYear": "2081-2082"}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:09.546	2026-09-15 02:21:09.546	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
b30e092d-aae8-4477-b967-45e7268f00c7	9fd134fc-b4fc-4c48-b857-ed904e298c9e	Admission — ADM-2026-00080	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2024-07-16 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "6617e8df-2e90-47ba-af2c-17e241034de0", "classId": "710487c9-6f76-4c12-812b-caa3fcf705f0", "sectionId": null, "admissionId": "b5469c9a-8913-4427-9f1c-405001ce9d7e", "admissionNo": "ADM-2026-00080", "academicYear": "2081-2082"}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:09.693	2026-09-15 02:21:09.693	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
9d20e517-9695-44a4-8010-d51bc6c51297	0288f75c-e731-47b3-8536-fd30728cf1b6	Password reset via bulk action	Password reset in bulk by admin	password_reset	administrative	normal	2026-09-17 07:36:42.464	f	t	{"bulk": true}	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-17 07:36:42.619	2026-09-17 07:36:42.619	80665ddd-74c4-48f7-91d0-975366c42f9a
4c9af40d-f972-4e48-9c87-7e43b5f5ad7d	42c70e12-48ed-4579-a1a7-7731457d128a	Admission — ADM-2026-00081	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2024-07-16 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "6617e8df-2e90-47ba-af2c-17e241034de0", "classId": "710487c9-6f76-4c12-812b-caa3fcf705f0", "sectionId": null, "admissionId": "7898185b-9cda-4b0e-b460-8cab77bceb31", "admissionNo": "ADM-2026-00081", "academicYear": "2081-2082"}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:09.845	2026-09-15 02:21:09.845	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
cbd65c69-713f-41c0-9403-286b1488a7c3	f80ad954-a051-4fca-a24b-1f6afdb5ac50	Admission — ADM-2026-00082	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2024-07-16 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "6617e8df-2e90-47ba-af2c-17e241034de0", "classId": "710487c9-6f76-4c12-812b-caa3fcf705f0", "sectionId": null, "admissionId": "dc457fc7-ff68-47d6-810d-0feca0a63949", "admissionNo": "ADM-2026-00082", "academicYear": "2081-2082"}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:09.992	2026-09-15 02:21:09.992	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
03afcd0e-cee8-4bac-b45e-e4b7cf680397	7f924919-926d-4763-a26a-cda923240fe8	Admission — ADM-2026-00083	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2024-07-16 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "6617e8df-2e90-47ba-af2c-17e241034de0", "classId": "710487c9-6f76-4c12-812b-caa3fcf705f0", "sectionId": null, "admissionId": "ee7c13b7-b4c5-4fd1-9581-1feeb7a6db69", "admissionNo": "ADM-2026-00083", "academicYear": "2081-2082"}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:10.157	2026-09-15 02:21:10.157	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
b4643b6b-f2b3-4d0c-b590-726c5c9f6793	d3694fec-bb48-4fa3-add9-ccff9bc783a0	Admission — ADM-2026-00084	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2024-07-16 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "6617e8df-2e90-47ba-af2c-17e241034de0", "classId": "710487c9-6f76-4c12-812b-caa3fcf705f0", "sectionId": null, "admissionId": "8f6dd553-d96c-48a6-8a9a-f0068efd1b30", "admissionNo": "ADM-2026-00084", "academicYear": "2081-2082"}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:10.297	2026-09-15 02:21:10.297	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
0f66536c-5aac-4a21-8487-f8a63327fa49	6bf88bf6-db33-4e46-a3ef-adea4afd1014	Admission — ADM-2026-00085	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2024-07-16 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "6617e8df-2e90-47ba-af2c-17e241034de0", "classId": "710487c9-6f76-4c12-812b-caa3fcf705f0", "sectionId": null, "admissionId": "b944bd21-2549-4a05-9726-be8ba766d7bc", "admissionNo": "ADM-2026-00085", "academicYear": "2081-2082"}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:10.443	2026-09-15 02:21:10.443	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
1f377f24-ad4e-48ef-9fbc-3af42b1b3f8f	82c6aca2-97c5-45ff-852e-12bc6014a347	Admission — ADM-2026-00086	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2024-07-16 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "6617e8df-2e90-47ba-af2c-17e241034de0", "classId": "710487c9-6f76-4c12-812b-caa3fcf705f0", "sectionId": null, "admissionId": "ba472755-b02d-4780-9668-f76f8e980e73", "admissionNo": "ADM-2026-00086", "academicYear": "2081-2082"}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:10.587	2026-09-15 02:21:10.587	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
42c671bb-ae9b-4375-978b-f9d2697dc1fd	d435e121-1f73-4753-8358-aa447b4df529	Admission — ADM-2026-00087	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2024-07-16 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "6617e8df-2e90-47ba-af2c-17e241034de0", "classId": "710487c9-6f76-4c12-812b-caa3fcf705f0", "sectionId": null, "admissionId": "3dc5578d-ffd4-4cce-bc19-4c3e60a1bd2e", "admissionNo": "ADM-2026-00087", "academicYear": "2081-2082"}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:10.733	2026-09-15 02:21:10.733	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
e8e88e77-9a69-407f-9270-201b4290fffe	ce48e4ab-8075-499f-96a4-1ae70c29f405	Admission — ADM-2026-00088	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2024-07-16 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "6617e8df-2e90-47ba-af2c-17e241034de0", "classId": "710487c9-6f76-4c12-812b-caa3fcf705f0", "sectionId": null, "admissionId": "f38b6827-a893-4f4c-b9fc-04c20f36c964", "admissionNo": "ADM-2026-00088", "academicYear": "2081-2082"}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:10.882	2026-09-15 02:21:10.882	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
f16e2686-accf-43ca-ac64-a941c192b67b	73103126-0d19-4098-a620-9c0efbc9a57a	Admission — ADM-2026-00089	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2024-07-16 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "6617e8df-2e90-47ba-af2c-17e241034de0", "classId": "710487c9-6f76-4c12-812b-caa3fcf705f0", "sectionId": null, "admissionId": "65e97efd-31f5-46ca-8db8-88979b750897", "admissionNo": "ADM-2026-00089", "academicYear": "2081-2082"}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:11.033	2026-09-15 02:21:11.033	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
46154db7-da58-490e-beea-aee01155ee6a	20366473-6751-4dd0-98d2-03289381d856	Admission — ADM-2026-00090	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2024-07-16 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "6617e8df-2e90-47ba-af2c-17e241034de0", "classId": "710487c9-6f76-4c12-812b-caa3fcf705f0", "sectionId": null, "admissionId": "55aa27d1-483f-4244-8bad-fd9f9851fc37", "admissionNo": "ADM-2026-00090", "academicYear": "2081-2082"}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:11.181	2026-09-15 02:21:11.181	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
b16711d4-4465-4841-9379-868f8d2f31aa	625ad8d6-ddb1-430c-a8d2-4cd6d50c71fb	Admission — ADM-2026-00091	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2024-07-16 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "6617e8df-2e90-47ba-af2c-17e241034de0", "classId": "710487c9-6f76-4c12-812b-caa3fcf705f0", "sectionId": null, "admissionId": "6a0e9e45-7dd1-4f7f-aba3-c428e3fa9553", "admissionNo": "ADM-2026-00091", "academicYear": "2081-2082"}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:11.33	2026-09-15 02:21:11.33	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
6309af39-fe23-4a38-8a10-531e431be977	bb7e821b-4f11-48ae-8501-0521aaac6bdf	Admission — ADM-2026-00092	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2024-07-16 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "6617e8df-2e90-47ba-af2c-17e241034de0", "classId": "710487c9-6f76-4c12-812b-caa3fcf705f0", "sectionId": null, "admissionId": "2b4b67ea-629d-4d38-be96-b3ecc26d4079", "admissionNo": "ADM-2026-00092", "academicYear": "2081-2082"}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:11.479	2026-09-15 02:21:11.479	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
f8f81f1c-db1f-4bdb-85f8-81da8cbb5ff0	e4395a43-a2f6-4608-9ea3-a2dd885b8d6c	Password reset via bulk action	Password reset in bulk by admin	password_reset	administrative	normal	2026-09-17 07:36:42.464	f	t	{"bulk": true}	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-17 07:36:42.625	2026-09-17 07:36:42.625	80665ddd-74c4-48f7-91d0-975366c42f9a
e966b70d-0ab7-4f92-a780-cfd01b026760	e2114cce-1f5a-42eb-bd2a-44652d567a33	Admission — ADM-2026-00093	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2024-07-16 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "6617e8df-2e90-47ba-af2c-17e241034de0", "classId": "710487c9-6f76-4c12-812b-caa3fcf705f0", "sectionId": null, "admissionId": "71b5b7c5-4ae4-4359-8976-77fe3b93575c", "admissionNo": "ADM-2026-00093", "academicYear": "2081-2082"}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:11.621	2026-09-15 02:21:11.621	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
2f48e85d-599f-4569-b4f8-3a5cbf7a8910	39d69d17-bc8e-4b23-a524-b8801fb3b500	Admission — ADM-2026-00094	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2024-07-16 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "6617e8df-2e90-47ba-af2c-17e241034de0", "classId": "710487c9-6f76-4c12-812b-caa3fcf705f0", "sectionId": null, "admissionId": "9753a4d3-46c0-44f3-af40-370c36fec115", "admissionNo": "ADM-2026-00094", "academicYear": "2081-2082"}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:11.763	2026-09-15 02:21:11.763	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
0a707b01-b6d9-4149-bd0f-ec979c2f10e4	58c53c93-7160-4230-9927-0a7e31ba7437	Admission — ADM-2026-00095	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2024-07-16 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "6617e8df-2e90-47ba-af2c-17e241034de0", "classId": "710487c9-6f76-4c12-812b-caa3fcf705f0", "sectionId": null, "admissionId": "b7ecccb0-a34d-4bae-907a-ca3756bbe413", "admissionNo": "ADM-2026-00095", "academicYear": "2081-2082"}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:11.905	2026-09-15 02:21:11.905	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
8d5bbb44-790b-4419-aa65-67ead58cf572	4885af10-de05-4f0e-9c69-73e51822afbc	Admission — ADM-2026-00096	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2024-07-16 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "6617e8df-2e90-47ba-af2c-17e241034de0", "classId": "710487c9-6f76-4c12-812b-caa3fcf705f0", "sectionId": null, "admissionId": "221087b0-f056-475d-9b9c-aa3dcdacfad4", "admissionNo": "ADM-2026-00096", "academicYear": "2081-2082"}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:12.048	2026-09-15 02:21:12.048	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
efd2cbe6-2f85-402f-9cde-5d14fa1e1c34	6416c698-b63e-480b-ae00-b2c4b21f0745	Admission — ADM-2026-00097	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2024-07-16 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "6617e8df-2e90-47ba-af2c-17e241034de0", "classId": "710487c9-6f76-4c12-812b-caa3fcf705f0", "sectionId": null, "admissionId": "bbab1b2d-4c35-4fea-968c-8d4f2096be19", "admissionNo": "ADM-2026-00097", "academicYear": "2081-2082"}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:12.19	2026-09-15 02:21:12.19	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
59c2bc96-972d-4ac1-9fcf-70e4cb4f206d	6a98e9b4-14a5-4f17-afc0-1a67589fc701	Admission — ADM-2026-00098	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2024-07-16 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "6617e8df-2e90-47ba-af2c-17e241034de0", "classId": "710487c9-6f76-4c12-812b-caa3fcf705f0", "sectionId": null, "admissionId": "832aca2e-36f4-43f3-97ef-792e3c4a0911", "admissionNo": "ADM-2026-00098", "academicYear": "2081-2082"}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:12.347	2026-09-15 02:21:12.347	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
2573dc02-9bbc-4bc4-af75-e54b1c0ae446	1a61b274-f622-4604-a147-15b11d938406	Admission — ADM-2026-00099	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2024-07-16 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "6617e8df-2e90-47ba-af2c-17e241034de0", "classId": "710487c9-6f76-4c12-812b-caa3fcf705f0", "sectionId": null, "admissionId": "5117c181-ca1d-40aa-b46c-a1580922b2f9", "admissionNo": "ADM-2026-00099", "academicYear": "2081-2082"}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:12.49	2026-09-15 02:21:12.49	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
430b0afa-72df-43a2-a828-72320328ee1c	5b14765d-2846-4c56-af99-5937f1c9c25e	Admission — ADM-2026-00100	Migrated as an existing student with opening balance 0 via bulk direct-admission import.	admission	academic	normal	2024-07-16 00:00:00	t	f	{"source": "bulk_direct_admission", "batchId": "6617e8df-2e90-47ba-af2c-17e241034de0", "classId": "710487c9-6f76-4c12-812b-caa3fcf705f0", "sectionId": null, "admissionId": "1975da80-9b92-424d-89ae-019a21394837", "admissionNo": "ADM-2026-00100", "academicYear": "2081-2082"}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-15 02:21:12.647	2026-09-15 02:21:12.647	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
1b369aad-0102-4f4d-9cb4-88ef072c460e	934c92f0-07e8-473e-8fed-59e64e4bbe55	Optional subjects updated	Optional subject enrollment set for academic year 2083-2084.	academic_update	academic	normal	2026-09-16 07:00:44.177	t	f	{"subjectIds": [], "academicYear": "2083-2084"}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-16 07:00:44.18	2026-09-16 07:00:44.18	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
5c57822b-983d-4377-8654-fd19b4ec7f6c	ddd3204c-d82d-4165-9452-b07fcbc68cd1	Password reset via bulk action	Password reset in bulk by admin	password_reset	administrative	normal	2026-09-17 07:36:42.464	f	t	{"bulk": true}	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-17 07:36:42.515	2026-09-17 07:36:42.515	80665ddd-74c4-48f7-91d0-975366c42f9a
12ec0129-27a6-4c6a-b458-d6ccf858c83b	5a635f95-992a-4549-94e7-b437023add7f	Password reset via bulk action	Password reset in bulk by admin	password_reset	administrative	normal	2026-09-17 07:36:42.464	f	t	{"bulk": true}	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-17 07:36:42.535	2026-09-17 07:36:42.535	80665ddd-74c4-48f7-91d0-975366c42f9a
14a7b0bb-5b72-4b01-b412-af7c5d593ead	a9528e82-2d5a-4e61-ba5c-0511b1e225af	Password reset via bulk action	Password reset in bulk by admin	password_reset	administrative	normal	2026-09-17 07:36:42.464	f	t	{"bulk": true}	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-17 07:36:42.539	2026-09-17 07:36:42.539	80665ddd-74c4-48f7-91d0-975366c42f9a
01b0063c-1d9b-4b91-8a61-bc6887ea4ff2	f0194e4f-6f61-4aa0-bbe2-65dc8ca8660f	Password reset via bulk action	Password reset in bulk by admin	password_reset	administrative	normal	2026-09-17 07:36:42.464	f	t	{"bulk": true}	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-17 07:36:42.543	2026-09-17 07:36:42.543	80665ddd-74c4-48f7-91d0-975366c42f9a
47336a4b-c34e-425c-b892-1c4ad18ea121	88c50cc5-9ee6-4a7a-8146-df8c1344e39c	Password reset via bulk action	Password reset in bulk by admin	password_reset	administrative	normal	2026-09-17 07:36:42.464	f	t	{"bulk": true}	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-17 07:36:42.547	2026-09-17 07:36:42.547	80665ddd-74c4-48f7-91d0-975366c42f9a
ea4e2490-b183-4825-8281-a475ba199c4c	fb6a3c7c-877b-4ba4-ad94-9fae0caf1dfe	Password reset via bulk action	Password reset in bulk by admin	password_reset	administrative	normal	2026-09-17 07:36:42.464	f	t	{"bulk": true}	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-17 07:36:42.55	2026-09-17 07:36:42.55	80665ddd-74c4-48f7-91d0-975366c42f9a
b66e0d73-c78b-4c31-914d-1411e7c1febb	70b2af0e-977a-4f25-a29e-cad938905fef	Password reset via bulk action	Password reset in bulk by admin	password_reset	administrative	normal	2026-09-17 07:36:42.464	f	t	{"bulk": true}	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-17 07:36:42.553	2026-09-17 07:36:42.553	80665ddd-74c4-48f7-91d0-975366c42f9a
7d07cb5f-282e-4f9c-bc2f-82d4f7b53fcb	379e06aa-2e03-4411-91c8-e342401d596c	Password reset via bulk action	Password reset in bulk by admin	password_reset	administrative	normal	2026-09-17 07:36:42.464	f	t	{"bulk": true}	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-17 07:36:42.557	2026-09-17 07:36:42.557	80665ddd-74c4-48f7-91d0-975366c42f9a
9c6def91-12c8-4334-be91-3d44abe98a17	2e5ffcf5-9baf-4040-96a3-6b2dfff7945a	Password reset via bulk action	Password reset in bulk by admin	password_reset	administrative	normal	2026-09-17 07:36:42.464	f	t	{"bulk": true}	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-17 07:36:42.631	2026-09-17 07:36:42.631	80665ddd-74c4-48f7-91d0-975366c42f9a
51593297-0aa3-428e-ae42-d5b0c5604a1c	a74c1865-06b2-4cd7-81b6-5d9b0c685341	Password reset via bulk action	Password reset in bulk by admin	password_reset	administrative	normal	2026-09-17 07:36:42.464	f	t	{"bulk": true}	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-17 07:36:42.635	2026-09-17 07:36:42.635	80665ddd-74c4-48f7-91d0-975366c42f9a
98d50549-0ebd-4210-8e92-b0833f8b4e78	a1ba5de1-8c93-40cd-9a21-8ae3787fc9f0	Password reset via bulk action	Password reset in bulk by admin	password_reset	administrative	normal	2026-09-17 07:36:42.464	f	t	{"bulk": true}	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-17 07:36:42.639	2026-09-17 07:36:42.639	80665ddd-74c4-48f7-91d0-975366c42f9a
f1446c78-e7cb-4de2-b83a-117ebc86d718	45b21147-9cea-4a84-9ba5-50889daf3735	Password reset via bulk action	Password reset in bulk by admin	password_reset	administrative	normal	2026-09-17 07:36:42.464	f	t	{"bulk": true}	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-17 07:36:42.642	2026-09-17 07:36:42.642	80665ddd-74c4-48f7-91d0-975366c42f9a
c54291cf-6056-4178-ac62-3c5b7f93b035	b7cdaeee-cf77-4533-bb5e-599e463f68d8	Password reset via bulk action	Password reset in bulk by admin	password_reset	administrative	normal	2026-09-17 07:36:42.464	f	t	{"bulk": true}	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-17 07:36:42.65	2026-09-17 07:36:42.65	80665ddd-74c4-48f7-91d0-975366c42f9a
50104a17-5a5b-4c4b-ae68-5dab4946e35d	a6f5d9e1-69e5-47a7-92e8-2c3359dea67d	Password reset via bulk action	Password reset in bulk by admin	password_reset	administrative	normal	2026-09-17 07:36:42.464	f	t	{"bulk": true}	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-17 07:36:42.655	2026-09-17 07:36:42.655	80665ddd-74c4-48f7-91d0-975366c42f9a
7ed457e7-e349-4db6-86f9-9afc27131294	e2f99249-3d20-49ef-903e-420834de8358	Password reset via bulk action	Password reset in bulk by admin	password_reset	administrative	normal	2026-09-17 07:36:42.464	f	t	{"bulk": true}	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-17 07:36:42.66	2026-09-17 07:36:42.66	80665ddd-74c4-48f7-91d0-975366c42f9a
a4acab7c-7370-4729-a43a-4ed1ecdbb7fc	b43eae50-375f-4a71-89ad-1229bfc91b45	Password reset via bulk action	Password reset in bulk by admin	password_reset	administrative	normal	2026-09-17 08:06:21.896	f	t	{"bulk": true}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-17 08:06:21.904	2026-09-17 08:06:21.904	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
a87d5d06-eeed-47a2-b3ee-68c9bc98237a	f7bfd93e-85a0-41e6-9df8-5cf4409f41ba	Password reset via bulk action	Password reset in bulk by admin	password_reset	administrative	normal	2026-09-17 08:06:21.896	f	t	{"bulk": true}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-17 08:06:21.915	2026-09-17 08:06:21.915	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
73fcfa8c-40ed-4091-971b-2c4cec168dd3	a050e350-82d5-4e1d-9ff7-068efa5f0c60	Password reset via bulk action	Password reset in bulk by admin	password_reset	administrative	normal	2026-09-17 08:06:21.896	f	t	{"bulk": true}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-17 08:06:21.919	2026-09-17 08:06:21.919	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
39e6f064-a12a-4889-8bea-cd55127c68a3	bbd1ad08-fe70-46c4-b844-fbb44b0d261e	Password reset via bulk action	Password reset in bulk by admin	password_reset	administrative	normal	2026-09-17 08:06:21.896	f	t	{"bulk": true}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-17 08:06:21.921	2026-09-17 08:06:21.921	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
981e9429-89dd-4593-97f6-c78d4b6443ff	a2534d7f-8b3a-48ff-ad55-39baf194410d	Password reset via bulk action	Password reset in bulk by admin	password_reset	administrative	normal	2026-09-17 08:06:21.896	f	t	{"bulk": true}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-17 08:06:21.924	2026-09-17 08:06:21.924	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
81739605-c45b-467e-b59a-e5da9ea798ac	18c08113-6771-427c-a1a3-5c707dda5c2d	Password reset via bulk action	Password reset in bulk by admin	password_reset	administrative	normal	2026-09-17 08:06:21.896	f	t	{"bulk": true}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-17 08:06:21.927	2026-09-17 08:06:21.927	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
2afd1aed-3629-47fa-964a-9f7e65c4e546	87d94f69-af40-4cc7-acd8-777b710048c9	Password reset via bulk action	Password reset in bulk by admin	password_reset	administrative	normal	2026-09-17 08:06:21.896	f	t	{"bulk": true}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-17 08:06:21.93	2026-09-17 08:06:21.93	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
e3391a49-82cb-456b-8799-19eba549555b	c1d7f24b-1588-4f41-aedc-1ba35b9513ce	Password reset via bulk action	Password reset in bulk by admin	password_reset	administrative	normal	2026-09-17 08:06:21.896	f	t	{"bulk": true}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-17 08:06:21.934	2026-09-17 08:06:21.934	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
9af81192-0d82-4611-b0a0-d5ab27c54b74	f0439988-f1eb-4bbc-83fc-8ce629eb2c7e	Password reset via bulk action	Password reset in bulk by admin	password_reset	administrative	normal	2026-09-17 08:06:21.896	f	t	{"bulk": true}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-17 08:06:21.939	2026-09-17 08:06:21.939	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
e1f658f2-2107-4816-82c0-2e7b893dcd2e	1ebeb417-e5de-4e5b-8a50-1cdcff8098cc	Password reset via bulk action	Password reset in bulk by admin	password_reset	administrative	normal	2026-09-17 08:06:21.896	f	t	{"bulk": true}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-17 08:06:21.943	2026-09-17 08:06:21.943	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
3296ca97-5e3f-4dfa-99fd-17111f3af236	db44ad62-99ee-407b-ae50-48132518d905	Password reset via bulk action	Password reset in bulk by admin	password_reset	administrative	normal	2026-09-17 08:06:21.896	f	t	{"bulk": true}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-17 08:06:21.95	2026-09-17 08:06:21.95	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
49c714bc-0e7c-474f-8dc8-be146583a7ea	3d7b3931-b16f-4e5a-879d-29ca4981589b	Password reset via bulk action	Password reset in bulk by admin	password_reset	administrative	normal	2026-09-17 08:06:21.896	f	t	{"bulk": true}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-17 08:06:21.954	2026-09-17 08:06:21.954	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
f3893bf9-1ada-436e-8a38-6a3144f18e9f	5ef248d2-f0b5-4103-8741-5742bbfa5a2b	Password reset via bulk action	Password reset in bulk by admin	password_reset	administrative	normal	2026-09-17 08:06:21.896	f	t	{"bulk": true}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-17 08:06:21.958	2026-09-17 08:06:21.958	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
33220629-e4b1-4a6c-be05-cbbc84813ba6	ba1dffcd-2518-4eef-b4e2-0ad9427c24b8	Password reset via bulk action	Password reset in bulk by admin	password_reset	administrative	normal	2026-09-17 08:06:21.896	f	t	{"bulk": true}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-17 08:06:21.962	2026-09-17 08:06:21.962	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
096ecb05-8ef9-4a41-880a-14c541338208	05105203-0c44-4af9-8bc9-8319818fc407	Password reset via bulk action	Password reset in bulk by admin	password_reset	administrative	normal	2026-09-17 08:06:21.896	f	t	{"bulk": true}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-17 08:06:21.965	2026-09-17 08:06:21.965	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
c53095c7-f277-4de0-81e9-c8ab70af22c9	2625baea-1cd9-464d-bc7a-5f14e8003147	Password reset via bulk action	Password reset in bulk by admin	password_reset	administrative	normal	2026-09-17 08:06:21.896	f	t	{"bulk": true}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-17 08:06:21.97	2026-09-17 08:06:21.97	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
f92177eb-c7c2-4f19-88c2-e52e93b34b88	3b659a0b-560a-4766-a41a-2f5dc0718389	Password reset via bulk action	Password reset in bulk by admin	password_reset	administrative	normal	2026-09-17 08:06:21.896	f	t	{"bulk": true}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-17 08:06:21.973	2026-09-17 08:06:21.973	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
9dc66c5a-568d-45f1-907f-dd11f8e9b972	d3ae764c-c8f7-4b99-bbf1-d3ad6f99b16e	Password reset via bulk action	Password reset in bulk by admin	password_reset	administrative	normal	2026-09-17 08:06:21.896	f	t	{"bulk": true}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-17 08:06:21.977	2026-09-17 08:06:21.977	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
395d1d38-0882-4ed8-af42-9b28534d4add	a502fae8-bbd0-40e1-8816-0fbf45041571	Password reset via bulk action	Password reset in bulk by admin	password_reset	administrative	normal	2026-09-17 08:06:21.896	f	t	{"bulk": true}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-17 08:06:21.98	2026-09-17 08:06:21.98	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
4580076a-c676-4a37-a0f0-27d5856c15b1	9fbb96ce-e7b8-447a-bfd9-3e64322fdb9e	Password reset via bulk action	Password reset in bulk by admin	password_reset	administrative	normal	2026-09-17 08:06:21.896	f	t	{"bulk": true}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-17 08:06:21.984	2026-09-17 08:06:21.984	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
a166bb41-3b96-4901-9ee6-4cc878c866c3	d86584aa-3d88-48c3-9f0d-ad3fe1296e4c	Password reset via bulk action	Password reset in bulk by admin	password_reset	administrative	normal	2026-09-17 08:06:21.896	f	t	{"bulk": true}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-17 08:06:21.989	2026-09-17 08:06:21.989	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
e5e84ed3-68f5-4ce6-9b88-06c8626342e0	c2345d40-00dd-4e42-9191-360c37901de0	Password reset via bulk action	Password reset in bulk by admin	password_reset	administrative	normal	2026-09-17 08:06:21.896	f	t	{"bulk": true}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-17 08:06:21.993	2026-09-17 08:06:21.993	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
c0c8ff09-d55b-43f5-99db-4f2748cb88f6	4d6481e0-fa6b-407d-879c-aae0cbfdb504	Password reset via bulk action	Password reset in bulk by admin	password_reset	administrative	normal	2026-09-17 08:06:21.896	f	t	{"bulk": true}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-17 08:06:21.997	2026-09-17 08:06:21.997	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
1315011a-2d63-462a-957b-de899cc1e289	b55d8872-200b-41ea-bafa-883ee584f0bd	Password reset via bulk action	Password reset in bulk by admin	password_reset	administrative	normal	2026-09-17 08:06:21.896	f	t	{"bulk": true}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-17 08:06:22.001	2026-09-17 08:06:22.001	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
5f705dbe-a5ca-43fa-9727-3176118baa96	77801ee0-4ee7-45ea-8b4d-07899b712d04	Password reset via bulk action	Password reset in bulk by admin	password_reset	administrative	normal	2026-09-17 08:06:21.896	f	t	{"bulk": true}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-17 08:06:22.005	2026-09-17 08:06:22.005	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
c79449e4-172e-4c51-ab02-acdf45ca567a	362f9b3f-0a49-413e-a283-ef9736f9cef4	Password reset via bulk action	Password reset in bulk by admin	password_reset	administrative	normal	2026-09-17 08:06:21.896	f	t	{"bulk": true}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-17 08:06:22.012	2026-09-17 08:06:22.012	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
e7a03406-9337-44db-be02-21f607fa7f04	5a36a84e-3c2c-45c0-ae95-d30896f18291	Password reset via bulk action	Password reset in bulk by admin	password_reset	administrative	normal	2026-09-17 08:06:21.896	f	t	{"bulk": true}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-17 08:06:22.016	2026-09-17 08:06:22.016	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
b0f432e7-e128-4186-9aec-a751c30ee079	080bb62a-04c9-4312-a274-1c0d9ce4d7b1	Password reset via bulk action	Password reset in bulk by admin	password_reset	administrative	normal	2026-09-17 08:06:21.896	f	t	{"bulk": true}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-17 08:06:22.019	2026-09-17 08:06:22.019	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
92c439a0-8314-4c00-8f6e-68b6f2e3ba86	c78019d0-43a9-48e5-8fa3-4748e039b54b	Password reset via bulk action	Password reset in bulk by admin	password_reset	administrative	normal	2026-09-17 08:06:21.896	f	t	{"bulk": true}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-17 08:06:22.022	2026-09-17 08:06:22.022	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
7275e946-3b1c-481f-8878-4da193dded34	4ca83221-0b06-4acd-ae68-aaf00c08dda6	Password reset via bulk action	Password reset in bulk by admin	password_reset	administrative	normal	2026-09-17 08:06:21.896	f	t	{"bulk": true}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-17 08:06:22.024	2026-09-17 08:06:22.024	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
dae3c87f-68f0-4812-b18c-dec9a9fb172f	934c92f0-07e8-473e-8fed-59e64e4bbe55	Password reset via bulk action	Password reset in bulk by admin	password_reset	administrative	normal	2026-09-17 08:06:21.896	f	t	{"bulk": true}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-17 08:06:22.028	2026-09-17 08:06:22.028	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
87467577-156b-4e9d-8532-959fb2460c71	51a4d3e5-7f2d-4ec0-a580-444a67619806	Password reset via bulk action	Password reset in bulk by admin	password_reset	administrative	normal	2026-09-17 08:30:31.22	f	t	{"bulk": true}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-17 08:30:31.245	2026-09-17 08:30:31.245	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
117276b8-6ae9-4d7f-b4e9-4614549c9ebd	185b920e-cba9-42fa-9ac9-167596eb1265	Password reset via bulk action	Password reset in bulk by admin	password_reset	administrative	normal	2026-09-17 08:30:31.22	f	t	{"bulk": true}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-17 08:30:31.254	2026-09-17 08:30:31.254	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
9d329e39-022f-409f-8544-c270ec9da62e	2b705e6b-c56a-4a68-9164-3c3ce989a91a	Password reset via bulk action	Password reset in bulk by admin	password_reset	administrative	normal	2026-09-17 08:30:31.22	f	t	{"bulk": true}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-17 08:30:31.257	2026-09-17 08:30:31.257	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
9499e8d8-03fb-4c71-9680-7482ad02b755	9f2dd5cf-13c9-4902-a963-d4cafea5de56	Password reset via bulk action	Password reset in bulk by admin	password_reset	administrative	normal	2026-09-17 08:30:31.22	f	t	{"bulk": true}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-17 08:30:31.259	2026-09-17 08:30:31.259	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
c02b45d9-e725-4b05-9e09-6e0afa486262	4728d390-6a1f-4710-a3d8-a78af8942634	Password reset via bulk action	Password reset in bulk by admin	password_reset	administrative	normal	2026-09-17 08:30:31.22	f	t	{"bulk": true}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-17 08:30:31.262	2026-09-17 08:30:31.262	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
d00ab266-04a1-41c2-ad0c-66d7ed4de395	8424185a-6da3-43a2-9af3-4e32037eaac5	Password reset via bulk action	Password reset in bulk by admin	password_reset	administrative	normal	2026-09-17 08:30:31.22	f	t	{"bulk": true}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-17 08:30:31.265	2026-09-17 08:30:31.265	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
ed5a11d1-47cb-4488-97be-427779e1d524	93a73344-dd85-4420-88fc-3a296e8a4034	Password reset via bulk action	Password reset in bulk by admin	password_reset	administrative	normal	2026-09-17 08:30:31.22	f	t	{"bulk": true}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-17 08:30:31.267	2026-09-17 08:30:31.267	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
ab309950-7e00-4d98-aeec-f07faa8387e9	260b24a6-ff44-4f01-92d9-f0dd12077e38	Password reset via bulk action	Password reset in bulk by admin	password_reset	administrative	normal	2026-09-17 08:30:31.22	f	t	{"bulk": true}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-17 08:30:31.27	2026-09-17 08:30:31.27	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
521de5d4-c3c5-436f-b860-5c5c6fb062bf	77d50b95-c1f3-4939-8bed-85389601a404	Password reset via bulk action	Password reset in bulk by admin	password_reset	administrative	normal	2026-09-17 08:30:31.22	f	t	{"bulk": true}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-17 08:30:31.273	2026-09-17 08:30:31.273	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
c5d39ef3-9143-4af5-9696-b7ed2def2e7a	8d0e7a1d-bf8a-4f23-a31d-f539815a9451	Password reset via bulk action	Password reset in bulk by admin	password_reset	administrative	normal	2026-09-17 08:30:31.22	f	t	{"bulk": true}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-17 08:30:31.277	2026-09-17 08:30:31.277	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
c446259b-e906-4c8b-b58a-19f37bc7b3a8	aa2c9948-1a65-4ca8-acea-a8d0864cbf70	Password reset via bulk action	Password reset in bulk by admin	password_reset	administrative	normal	2026-09-17 08:30:31.22	f	t	{"bulk": true}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-17 08:30:31.281	2026-09-17 08:30:31.281	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
caa9e62e-8163-4fd8-addd-28dd502053ec	54d47d09-e985-49bc-a8d0-a9566b954fea	Password reset via bulk action	Password reset in bulk by admin	password_reset	administrative	normal	2026-09-17 08:30:31.22	f	t	{"bulk": true}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-17 08:30:31.283	2026-09-17 08:30:31.283	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
06801845-66df-4b31-84cd-2d4ce4c50315	b09bb47f-2f71-4e18-9102-a6e8075db120	Password reset via bulk action	Password reset in bulk by admin	password_reset	administrative	normal	2026-09-17 08:30:31.22	f	t	{"bulk": true}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-17 08:30:31.285	2026-09-17 08:30:31.285	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
87ea640f-9262-4a9f-a5f8-2f72bb5d6faf	e9598207-26cb-4f88-9a69-1d9d080e2e0e	Password reset via bulk action	Password reset in bulk by admin	password_reset	administrative	normal	2026-09-17 08:30:31.22	f	t	{"bulk": true}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-17 08:30:31.287	2026-09-17 08:30:31.287	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
0b3d893b-714b-4ea3-9881-93cf216671e3	8e2b958a-1e21-4302-a7b5-56d08f498fcc	Password reset via bulk action	Password reset in bulk by admin	password_reset	administrative	normal	2026-09-17 08:30:31.22	f	t	{"bulk": true}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-17 08:30:31.291	2026-09-17 08:30:31.291	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
df03d461-cf61-4d87-9514-e64f35f286e7	c287f0d1-9c91-42a0-b332-1e0710e76ae5	Password reset via bulk action	Password reset in bulk by admin	password_reset	administrative	normal	2026-09-17 08:30:31.22	f	t	{"bulk": true}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-17 08:30:31.293	2026-09-17 08:30:31.293	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
98ccaa89-5408-4859-841e-4e503dceed03	79241fc7-f4c4-4c16-8ec7-b4c86bd519a7	Password reset via bulk action	Password reset in bulk by admin	password_reset	administrative	normal	2026-09-17 08:30:31.22	f	t	{"bulk": true}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-17 08:30:31.295	2026-09-17 08:30:31.295	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
e3501aeb-82ef-4984-b8b6-04ecd32fccd5	e18a6f4a-9313-4010-9859-1a69f31e0397	Password reset via bulk action	Password reset in bulk by admin	password_reset	administrative	normal	2026-09-17 08:30:31.22	f	t	{"bulk": true}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-17 08:30:31.297	2026-09-17 08:30:31.297	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
25f84235-5a54-45d7-907c-569e654d7b66	ce3f77b2-d00d-4b52-8891-30aeb2dc4691	Password reset via bulk action	Password reset in bulk by admin	password_reset	administrative	normal	2026-09-17 08:30:31.22	f	t	{"bulk": true}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-17 08:30:31.299	2026-09-17 08:30:31.299	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
1787e171-27e7-4af4-8698-827e94491eea	72ca1907-d651-4499-92e0-e174d08a89ca	Password reset via bulk action	Password reset in bulk by admin	password_reset	administrative	normal	2026-09-17 08:30:31.22	f	t	{"bulk": true}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-17 08:30:31.301	2026-09-17 08:30:31.301	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
1ea6c1ca-4d4e-49dc-b218-16ab256c8230	d819b870-5bf3-4dfc-b26d-7bc3ed9ccd99	Password reset via bulk action	Password reset in bulk by admin	password_reset	administrative	normal	2026-09-17 08:30:31.22	f	t	{"bulk": true}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-17 08:30:31.303	2026-09-17 08:30:31.303	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
8b1e560c-7c86-4b45-b18d-ac9ee2482470	4812121c-bee1-46a6-82b9-f0df6e9bc6fc	Password reset via bulk action	Password reset in bulk by admin	password_reset	administrative	normal	2026-09-17 08:30:31.22	f	t	{"bulk": true}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-17 08:30:31.306	2026-09-17 08:30:31.306	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
3b310e58-9eee-45b8-ae82-0354462bd8f5	a15cc018-39f1-4f33-b980-5c673ee67665	Password reset via bulk action	Password reset in bulk by admin	password_reset	administrative	normal	2026-09-17 08:30:31.22	f	t	{"bulk": true}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-17 08:30:31.308	2026-09-17 08:30:31.308	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
0392f8e2-b733-475b-a899-f3ef4804d4dc	2621af95-d422-45eb-8713-4b2947704ff2	Password reset via bulk action	Password reset in bulk by admin	password_reset	administrative	normal	2026-09-17 08:30:31.22	f	t	{"bulk": true}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-17 08:30:31.311	2026-09-17 08:30:31.311	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
79d5ced9-17ee-45d3-a06a-312c09be9ecb	63bfb535-64f4-4b8f-8f77-3a06b868466e	Password reset via bulk action	Password reset in bulk by admin	password_reset	administrative	normal	2026-09-17 08:30:31.22	f	t	{"bulk": true}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-17 08:30:31.314	2026-09-17 08:30:31.314	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
ccd6587e-7e64-4f1a-857d-217bfc376c26	3380e63c-b6d7-4e03-a086-1d5061d03f87	Password reset via bulk action	Password reset in bulk by admin	password_reset	administrative	normal	2026-09-17 08:30:31.22	f	t	{"bulk": true}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-17 08:30:31.316	2026-09-17 08:30:31.316	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
d366acac-13ae-4e7e-9a49-135edf34f049	e93a80c0-f4e8-4f65-bd7a-bd343fd36dbf	Password reset via bulk action	Password reset in bulk by admin	password_reset	administrative	normal	2026-09-17 08:30:31.22	f	t	{"bulk": true}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-17 08:30:31.318	2026-09-17 08:30:31.318	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
9b5e83ee-dc70-4e5c-95d3-e73b3f75ebf6	12b12de6-3101-41a3-b140-7ae09e1c834a	Password reset via bulk action	Password reset in bulk by admin	password_reset	administrative	normal	2026-09-17 08:30:31.22	f	t	{"bulk": true}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-17 08:30:31.321	2026-09-17 08:30:31.321	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
fa976b0b-23e3-43a2-a2b9-6312089633eb	28b63a93-6c2e-4441-a296-4a584d7d9545	Password reset via bulk action	Password reset in bulk by admin	password_reset	administrative	normal	2026-09-17 08:30:31.22	f	t	{"bulk": true}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-17 08:30:31.323	2026-09-17 08:30:31.323	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
5debd34f-72d5-4a8a-a0ee-24dbabd76784	ffa4274b-033c-49c6-8847-d63d56c66814	Password reset via bulk action	Password reset in bulk by admin	password_reset	administrative	normal	2026-09-17 08:30:31.22	f	t	{"bulk": true}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-17 08:30:31.325	2026-09-17 08:30:31.325	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
1b436a45-2365-460e-8572-d9615c842bce	2be18d97-25d4-4692-a295-79717358aad2	Password reset via bulk action	Password reset in bulk by admin	password_reset	administrative	normal	2026-09-17 08:30:31.22	f	t	{"bulk": true}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-17 08:30:31.327	2026-09-17 08:30:31.327	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
b4690ad7-46c5-47cf-91e7-813292e34814	8026f04a-027a-4a7c-bb99-cbd4ddedfe04	Password reset via bulk action	Password reset in bulk by admin	password_reset	administrative	normal	2026-09-17 08:30:31.22	f	t	{"bulk": true}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-17 08:30:31.329	2026-09-17 08:30:31.329	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
0a2a9fc7-4386-48f5-9bb5-fa686326dab5	5d1c9d0e-794c-4718-bb39-a60bf6a2cf4e	Password reset via bulk action	Password reset in bulk by admin	password_reset	administrative	normal	2026-09-17 08:30:31.22	f	t	{"bulk": true}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-17 08:30:31.332	2026-09-17 08:30:31.332	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
430fe11c-df20-45f5-99ec-120e2dfa25b1	78e954e5-40a0-43da-8c7e-f631749676ee	Password reset via bulk action	Password reset in bulk by admin	password_reset	administrative	normal	2026-09-17 08:30:31.22	f	t	{"bulk": true}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-17 08:30:31.334	2026-09-17 08:30:31.334	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
22b6b711-61c2-4c07-8311-2310777421b6	fed03ca2-c54d-41bd-8019-b5a6274efcf1	Password reset via bulk action	Password reset in bulk by admin	password_reset	administrative	normal	2026-09-17 08:30:31.22	f	t	{"bulk": true}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-17 08:30:31.338	2026-09-17 08:30:31.338	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
75725f44-f28e-4553-8aa8-407d22be3702	c88b81e4-0942-47a8-8e56-7e247d5afdec	Password reset via bulk action	Password reset in bulk by admin	password_reset	administrative	normal	2026-09-17 08:30:31.22	f	t	{"bulk": true}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-17 08:30:31.34	2026-09-17 08:30:31.34	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
7c7efd03-2d6f-4470-ab58-9d52ab8bd6d5	6eea8b67-76bb-491f-a560-637be2064977	Password reset via bulk action	Password reset in bulk by admin	password_reset	administrative	normal	2026-09-17 08:30:31.22	f	t	{"bulk": true}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-17 08:30:31.342	2026-09-17 08:30:31.342	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
4053f70a-3381-475b-8a5b-563dd8e00c01	5ebe6585-f7d9-4f50-9cf2-7c4688fd4d09	Password reset via bulk action	Password reset in bulk by admin	password_reset	administrative	normal	2026-09-17 08:30:31.22	f	t	{"bulk": true}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-17 08:30:31.345	2026-09-17 08:30:31.345	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
1394270c-e0be-4d18-9759-3a9d7937712a	9831ce52-df30-4cee-a270-3b761d58b157	Password reset via bulk action	Password reset in bulk by admin	password_reset	administrative	normal	2026-09-17 08:30:31.22	f	t	{"bulk": true}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-17 08:30:31.347	2026-09-17 08:30:31.347	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
2a06604e-a57b-4928-b46a-ae4a80b2d177	ad873ad7-e21d-4380-b695-1f9b7077afe2	Password reset via bulk action	Password reset in bulk by admin	password_reset	administrative	normal	2026-09-17 08:30:31.22	f	t	{"bulk": true}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-17 08:30:31.349	2026-09-17 08:30:31.349	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
2dbcc765-5312-4e7a-b96c-25b2bd38c2a5	d311807f-7b4b-4a34-bd44-e440b52d94eb	Password reset via bulk action	Password reset in bulk by admin	password_reset	administrative	normal	2026-09-17 08:38:57.855	f	t	{"bulk": true}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-17 08:38:57.862	2026-09-17 08:38:57.862	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
904524d5-555b-4038-b700-e6c57f32a281	4a771037-f500-4761-b11c-c1b32ff40ae2	Password reset via bulk action	Password reset in bulk by admin	password_reset	administrative	normal	2026-09-17 08:38:57.855	f	t	{"bulk": true}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-17 08:38:57.867	2026-09-17 08:38:57.867	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
eeb0b551-1e85-43f6-b645-da15f90994b4	2e78d4de-c73c-4aa4-aa12-a93f4e4e759e	Password reset via bulk action	Password reset in bulk by admin	password_reset	administrative	normal	2026-09-17 08:38:57.855	f	t	{"bulk": true}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-17 08:38:57.869	2026-09-17 08:38:57.869	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
7b3f1c92-e31b-4ddb-92ab-408816b5de3a	87dc1878-9761-4994-bc7c-64ae2e7ff29c	Password reset via bulk action	Password reset in bulk by admin	password_reset	administrative	normal	2026-09-17 08:38:57.855	f	t	{"bulk": true}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-17 08:38:57.872	2026-09-17 08:38:57.872	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
dc523c9e-5521-447f-a490-78653601477d	9d917ac5-e663-4b20-ab4d-0aaf68682260	Password reset via bulk action	Password reset in bulk by admin	password_reset	administrative	normal	2026-09-17 08:38:57.855	f	t	{"bulk": true}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-17 08:38:57.874	2026-09-17 08:38:57.874	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
f3a7d3e2-e099-4650-b91e-eff1b9a53b79	d91b8014-3089-400e-a25d-21acdceef77e	Password reset via bulk action	Password reset in bulk by admin	password_reset	administrative	normal	2026-09-17 08:38:57.855	f	t	{"bulk": true}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-17 08:38:57.877	2026-09-17 08:38:57.877	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
28e9d35f-f69f-4c69-9948-305abf825619	08a9f541-e052-445f-81cb-83aa18f29f14	Password reset via bulk action	Password reset in bulk by admin	password_reset	administrative	normal	2026-09-17 08:38:57.855	f	t	{"bulk": true}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-17 08:38:57.879	2026-09-17 08:38:57.879	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
f57b8e8c-8c90-4c22-89ba-16f21797674a	9624e64a-248a-40f1-b2c0-e5d95da2aa07	Password reset via bulk action	Password reset in bulk by admin	password_reset	administrative	normal	2026-09-17 08:38:57.855	f	t	{"bulk": true}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-17 08:38:57.883	2026-09-17 08:38:57.883	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
dfab91bc-0f13-43b7-9c1c-f5f9e1ec37b6	9fd134fc-b4fc-4c48-b857-ed904e298c9e	Password reset via bulk action	Password reset in bulk by admin	password_reset	administrative	normal	2026-09-17 08:38:57.855	f	t	{"bulk": true}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-17 08:38:57.887	2026-09-17 08:38:57.887	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
c0b6180e-6e7f-40f3-9401-f2c13b4b02db	42c70e12-48ed-4579-a1a7-7731457d128a	Password reset via bulk action	Password reset in bulk by admin	password_reset	administrative	normal	2026-09-17 08:38:57.855	f	t	{"bulk": true}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-17 08:38:57.889	2026-09-17 08:38:57.889	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
a596e053-4132-490a-b184-bba317d7769c	f80ad954-a051-4fca-a24b-1f6afdb5ac50	Password reset via bulk action	Password reset in bulk by admin	password_reset	administrative	normal	2026-09-17 08:38:57.855	f	t	{"bulk": true}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-17 08:38:57.892	2026-09-17 08:38:57.892	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
9fab7497-3789-4070-9497-70c945e87e35	7f924919-926d-4763-a26a-cda923240fe8	Password reset via bulk action	Password reset in bulk by admin	password_reset	administrative	normal	2026-09-17 08:38:57.855	f	t	{"bulk": true}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-17 08:38:57.894	2026-09-17 08:38:57.894	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
6c201469-4c5b-488a-a9ea-ea911d107f51	d3694fec-bb48-4fa3-add9-ccff9bc783a0	Password reset via bulk action	Password reset in bulk by admin	password_reset	administrative	normal	2026-09-17 08:38:57.855	f	t	{"bulk": true}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-17 08:38:57.896	2026-09-17 08:38:57.896	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
278af042-368a-44dd-bcb6-955b57731c61	6bf88bf6-db33-4e46-a3ef-adea4afd1014	Password reset via bulk action	Password reset in bulk by admin	password_reset	administrative	normal	2026-09-17 08:38:57.855	f	t	{"bulk": true}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-17 08:38:57.899	2026-09-17 08:38:57.899	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
6bf80e99-d8d9-4397-bc22-d43848ba4f53	82c6aca2-97c5-45ff-852e-12bc6014a347	Password reset via bulk action	Password reset in bulk by admin	password_reset	administrative	normal	2026-09-17 08:38:57.855	f	t	{"bulk": true}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-17 08:38:57.901	2026-09-17 08:38:57.901	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
a1e5ec43-41bf-40a4-a383-9f745b6dbb1c	d435e121-1f73-4753-8358-aa447b4df529	Password reset via bulk action	Password reset in bulk by admin	password_reset	administrative	normal	2026-09-17 08:38:57.855	f	t	{"bulk": true}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-17 08:38:57.903	2026-09-17 08:38:57.903	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
657deb10-b082-4985-8053-906be371b0e7	ce48e4ab-8075-499f-96a4-1ae70c29f405	Password reset via bulk action	Password reset in bulk by admin	password_reset	administrative	normal	2026-09-17 08:38:57.855	f	t	{"bulk": true}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-17 08:38:57.905	2026-09-17 08:38:57.905	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
a51b3c1a-03b1-4729-a643-66e4284d409b	73103126-0d19-4098-a620-9c0efbc9a57a	Password reset via bulk action	Password reset in bulk by admin	password_reset	administrative	normal	2026-09-17 08:38:57.855	f	t	{"bulk": true}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-17 08:38:57.907	2026-09-17 08:38:57.907	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
5541ba27-c686-4e6a-9ad4-efeb807c80c2	20366473-6751-4dd0-98d2-03289381d856	Password reset via bulk action	Password reset in bulk by admin	password_reset	administrative	normal	2026-09-17 08:38:57.855	f	t	{"bulk": true}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-17 08:38:57.91	2026-09-17 08:38:57.91	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
59f2c581-fd2a-4929-9ef4-c014469b68c6	625ad8d6-ddb1-430c-a8d2-4cd6d50c71fb	Password reset via bulk action	Password reset in bulk by admin	password_reset	administrative	normal	2026-09-17 08:38:57.855	f	t	{"bulk": true}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-17 08:38:57.914	2026-09-17 08:38:57.914	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
a27f7a12-38ec-435e-8b70-77be40f49610	bb7e821b-4f11-48ae-8501-0521aaac6bdf	Password reset via bulk action	Password reset in bulk by admin	password_reset	administrative	normal	2026-09-17 08:38:57.855	f	t	{"bulk": true}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-17 08:38:57.916	2026-09-17 08:38:57.916	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
bf61cb84-0fab-488d-b4a5-d247df25fb97	e2114cce-1f5a-42eb-bd2a-44652d567a33	Password reset via bulk action	Password reset in bulk by admin	password_reset	administrative	normal	2026-09-17 08:38:57.855	f	t	{"bulk": true}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-17 08:38:57.918	2026-09-17 08:38:57.918	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
314bff5f-c2c4-4865-a317-a9d22f5cb0a5	39d69d17-bc8e-4b23-a524-b8801fb3b500	Password reset via bulk action	Password reset in bulk by admin	password_reset	administrative	normal	2026-09-17 08:38:57.855	f	t	{"bulk": true}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-17 08:38:57.921	2026-09-17 08:38:57.921	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
6735657a-7a6e-42fe-9c41-221984c279c4	58c53c93-7160-4230-9927-0a7e31ba7437	Password reset via bulk action	Password reset in bulk by admin	password_reset	administrative	normal	2026-09-17 08:38:57.855	f	t	{"bulk": true}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-17 08:38:57.923	2026-09-17 08:38:57.923	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
66a4fde2-0fb6-41e2-9968-a7fc4c88a01f	4885af10-de05-4f0e-9c69-73e51822afbc	Password reset via bulk action	Password reset in bulk by admin	password_reset	administrative	normal	2026-09-17 08:38:57.855	f	t	{"bulk": true}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-17 08:38:57.925	2026-09-17 08:38:57.925	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
c14bcb4a-4f63-4bf6-9bfb-869d9954c887	6416c698-b63e-480b-ae00-b2c4b21f0745	Password reset via bulk action	Password reset in bulk by admin	password_reset	administrative	normal	2026-09-17 08:38:57.855	f	t	{"bulk": true}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-17 08:38:57.928	2026-09-17 08:38:57.928	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
7e34dac4-a27f-4d26-9d2b-0bc60bae2dfe	6a98e9b4-14a5-4f17-afc0-1a67589fc701	Password reset via bulk action	Password reset in bulk by admin	password_reset	administrative	normal	2026-09-17 08:38:57.855	f	t	{"bulk": true}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-17 08:38:57.93	2026-09-17 08:38:57.93	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
3e8d48b2-7262-41ad-8eb5-c2ff383c6157	1a61b274-f622-4604-a147-15b11d938406	Password reset via bulk action	Password reset in bulk by admin	password_reset	administrative	normal	2026-09-17 08:38:57.855	f	t	{"bulk": true}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-17 08:38:57.933	2026-09-17 08:38:57.933	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
47f24bb5-dcbf-44f3-8fd8-ebff75ab77a8	5b14765d-2846-4c56-af99-5937f1c9c25e	Password reset via bulk action	Password reset in bulk by admin	password_reset	administrative	normal	2026-09-17 08:38:57.855	f	t	{"bulk": true}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-17 08:38:57.935	2026-09-17 08:38:57.935	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
13d51202-8d77-46e2-bc91-842dad731610	199d9b5f-9223-4e59-a10a-be3b0647b7d5	Optional subjects updated	Optional subject enrollment set for academic year 2083-2084.	academic_update	academic	normal	2026-09-17 10:09:01.778	t	f	{"subjectIds": [], "academicYear": "2083-2084"}	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-17 10:09:01.779	2026-09-17 10:09:01.779	80665ddd-74c4-48f7-91d0-975366c42f9a
ed78f5db-5701-43d3-82fc-e8a864327355	520c267a-d59e-451a-9467-8d1b89be2434	Student record created	Initial MIS profile created for Karina Rajbanshi. Admission is pending accounting confirmation.	profile_created	administrative	normal	2026-09-18 00:59:43.368	t	f	{"status": "pending_admission", "academicYear": "2083-2084", "admissionNumber": "186"}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-18 00:59:43.369	2026-09-18 00:59:43.369	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
0db2a4fc-bb43-41f9-bf13-a826d5be5627	9bc3b571-4ce0-4f1f-a87f-b869078d194f	Student record created	Initial MIS profile created for Prapti Sawa. Admission is pending accounting confirmation.	profile_created	administrative	normal	2026-09-18 01:02:56.078	t	f	{"status": "pending_admission", "academicYear": "2083-2084", "admissionNumber": "187"}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-18 01:02:56.078	2026-09-18 01:02:56.078	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
5b485cd3-e6ea-4b78-957b-c3461ebbeb12	67642f2b-c7d7-499d-9844-578cea6aa86e	Student record created	Initial MIS profile created for Manisha Kumari Rajbanshi. Admission is pending accounting confirmation.	profile_created	administrative	normal	2026-09-18 01:04:43.929	t	f	{"status": "pending_admission", "academicYear": "2083-2084", "admissionNumber": "188"}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-18 01:04:43.932	2026-09-18 01:04:43.932	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
d643af68-f6bb-4cda-873f-c9c339540dd7	d3cb99d8-033f-4e02-bf03-14887f66de4d	Student record created	Initial MIS profile created for Tarabati Rajbanshi. Admission is pending accounting confirmation.	profile_created	administrative	normal	2026-09-18 01:07:28.128	t	f	{"status": "pending_admission", "academicYear": "2083-2084", "admissionNumber": "189"}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-18 01:07:28.129	2026-09-18 01:07:28.129	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
8b11fab7-62ab-4454-a9ec-d6cbdbfb24f8	4e76f9f3-42a3-48d9-b25a-a55c9f3cb914	Student record created	Initial MIS profile created for Rosika Rai. Admission is pending accounting confirmation.	profile_created	administrative	normal	2026-09-18 01:09:08.909	t	f	{"status": "pending_admission", "academicYear": "2083-2084", "admissionNumber": "190"}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-18 01:09:08.909	2026-09-18 01:09:08.909	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
b35d9209-7415-4647-9614-e90e366a6ead	afc94d2f-a4d7-44e1-855c-3247740eddf8	Student record created	Initial MIS profile created for Lila Rajbanshi. Admission is pending accounting confirmation.	profile_created	administrative	normal	2026-09-18 01:10:49.464	t	f	{"status": "pending_admission", "academicYear": "2083-2084", "admissionNumber": "191"}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-18 01:10:49.465	2026-09-18 01:10:49.465	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
6ac63595-0cc4-42ac-87a9-1b39a45a47e4	04aa80f4-7051-4cc8-8264-8e1da32886c9	Student record created	Initial MIS profile created for Raksha gurung. Admission is pending accounting confirmation.	profile_created	administrative	normal	2026-09-18 01:12:05.184	t	f	{"status": "pending_admission", "academicYear": "2083-2084", "admissionNumber": "192"}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-18 01:12:05.184	2026-09-18 01:12:05.184	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
d8637c01-6cde-4bbc-8317-97a155b06ad1	520c267a-d59e-451a-9467-8d1b89be2434	Admission — ADM-2026-00101	Admitted for academic year 2083-2084.	admission	academic	normal	2026-09-18 00:00:00	t	f	{"batchId": "c66c61a8-88b2-458b-9af1-2c57dfc9f5ac", "classId": "f4809079-094a-459b-86f7-239d4f6f62e9", "sectionId": "37764a73-ee8f-498b-92f4-a25d01f0e6c2", "admissionId": "fbd8fa0c-ca5e-4bcb-9de2-92421701ce98", "admissionNo": "ADM-2026-00101", "academicYear": "2083-2084"}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-18 01:14:33.364	2026-09-18 01:14:33.364	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
e5e77855-97f5-4c19-861e-3f3d82c68e93	afc94d2f-a4d7-44e1-855c-3247740eddf8	Admission — ADM-2026-00102	Admitted for academic year 2083-2084.	admission	academic	normal	2026-09-18 00:00:00	t	f	{"batchId": "c66c61a8-88b2-458b-9af1-2c57dfc9f5ac", "classId": "f4809079-094a-459b-86f7-239d4f6f62e9", "sectionId": "37764a73-ee8f-498b-92f4-a25d01f0e6c2", "admissionId": "bb36fdb9-a3dc-497e-b0ef-160b80eaf676", "admissionNo": "ADM-2026-00102", "academicYear": "2083-2084"}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-18 01:15:03.145	2026-09-18 01:15:03.145	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
77470311-a08d-460c-ab46-4f16ab441a7f	67642f2b-c7d7-499d-9844-578cea6aa86e	Admission — ADM-2026-00103	Admitted for academic year 2083-2084.	admission	academic	normal	2026-09-18 00:00:00	t	f	{"batchId": "c66c61a8-88b2-458b-9af1-2c57dfc9f5ac", "classId": "f4809079-094a-459b-86f7-239d4f6f62e9", "sectionId": "37764a73-ee8f-498b-92f4-a25d01f0e6c2", "admissionId": "a2b6ed47-0fc1-4fc4-95fe-174495a6f949", "admissionNo": "ADM-2026-00103", "academicYear": "2083-2084"}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-18 01:15:56.378	2026-09-18 01:15:56.378	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
d50495cf-611a-4640-b338-a8d7c8ea40b2	9bc3b571-4ce0-4f1f-a87f-b869078d194f	Admission — ADM-2026-00104	Admitted for academic year 2083-2084.	admission	academic	normal	2026-09-18 00:00:00	t	f	{"batchId": "c66c61a8-88b2-458b-9af1-2c57dfc9f5ac", "classId": "f4809079-094a-459b-86f7-239d4f6f62e9", "sectionId": "37764a73-ee8f-498b-92f4-a25d01f0e6c2", "admissionId": "994fab42-c81b-4ae5-9aa7-f221ceb45771", "admissionNo": "ADM-2026-00104", "academicYear": "2083-2084"}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-18 01:16:38.414	2026-09-18 01:16:38.414	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
25f819ca-a74f-4194-8756-de5c05cfde83	04aa80f4-7051-4cc8-8264-8e1da32886c9	Admission — ADM-2026-00105	Admitted for academic year 2083-2084.	admission	academic	normal	2026-09-18 00:00:00	t	f	{"batchId": "c66c61a8-88b2-458b-9af1-2c57dfc9f5ac", "classId": "f4809079-094a-459b-86f7-239d4f6f62e9", "sectionId": "37764a73-ee8f-498b-92f4-a25d01f0e6c2", "admissionId": "0a4a3d53-a19d-4fd9-ba8d-050e4b29f3f3", "admissionNo": "ADM-2026-00105", "academicYear": "2083-2084"}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-18 01:16:54.639	2026-09-18 01:16:54.639	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
96466719-f2c5-40c4-8258-e4712ed91215	4e76f9f3-42a3-48d9-b25a-a55c9f3cb914	Admission — ADM-2026-00106	Admitted for academic year 2083-2084.	admission	academic	normal	2026-09-18 00:00:00	t	f	{"batchId": "c66c61a8-88b2-458b-9af1-2c57dfc9f5ac", "classId": "f4809079-094a-459b-86f7-239d4f6f62e9", "sectionId": "37764a73-ee8f-498b-92f4-a25d01f0e6c2", "admissionId": "f21afc4c-6dad-45ff-b390-4635808d2a16", "admissionNo": "ADM-2026-00106", "academicYear": "2083-2084"}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-18 01:17:06.868	2026-09-18 01:17:06.868	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
f09a7f33-c601-4697-9d33-3016c377d27a	d3cb99d8-033f-4e02-bf03-14887f66de4d	Admission — ADM-2026-00107	Admitted for academic year 2083-2084.	admission	academic	normal	2026-09-18 00:00:00	t	f	{"batchId": "c66c61a8-88b2-458b-9af1-2c57dfc9f5ac", "classId": "f4809079-094a-459b-86f7-239d4f6f62e9", "sectionId": "37764a73-ee8f-498b-92f4-a25d01f0e6c2", "admissionId": "83f0de04-c352-4ab9-ab24-7c656d3a4b66", "admissionNo": "ADM-2026-00107", "academicYear": "2083-2084"}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-18 01:17:17.731	2026-09-18 01:17:17.731	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
de76504c-9f6a-49b8-8266-ab9740a58dd4	9ed21f30-4ce4-4b93-9e8a-e668af598c23	Student record created	Initial MIS profile created for Barsha Yadav. Admission is pending accounting confirmation.	profile_created	administrative	normal	2026-09-20 01:47:28.796	t	f	{"status": "pending_admission", "academicYear": "2083-2084", "admissionNumber": "193"}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-20 01:47:28.797	2026-09-20 01:47:28.797	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
5e3a129b-2dd2-4ad6-bee6-03cda6ccba84	9ed21f30-4ce4-4b93-9e8a-e668af598c23	Admission — ADM-2026-00108	Admitted for academic year 2083-2084.	admission	academic	normal	2026-09-20 00:00:00	t	f	{"batchId": "c66c61a8-88b2-458b-9af1-2c57dfc9f5ac", "classId": "f4809079-094a-459b-86f7-239d4f6f62e9", "sectionId": "37764a73-ee8f-498b-92f4-a25d01f0e6c2", "admissionId": "a299adc1-2e57-4b88-9f75-6f33424858d3", "admissionNo": "ADM-2026-00108", "academicYear": "2083-2084"}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-20 01:48:27.282	2026-09-20 01:48:27.282	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
5c9c40df-f0c1-4e24-ad6d-40b2bdfc0524	9ed21f30-4ce4-4b93-9e8a-e668af598c23	Password reset via bulk action	Password reset in bulk by admin	password_reset	administrative	normal	2026-09-20 01:52:07.632	f	t	{"bulk": true}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-20 01:52:07.637	2026-09-20 01:52:07.637	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
07226e15-199e-452b-bb97-613aa7755ba0	86a1fdc1-0276-40b4-b597-da7ac141e5b0	Student record created	Initial MIS profile created for Sanju Kumari Chaudhary. Admission is pending accounting confirmation.	profile_created	administrative	normal	2026-09-20 01:56:46.227	t	f	{"status": "pending_admission", "academicYear": "2081-2082", "admissionNumber": null}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-20 01:56:46.228	2026-09-20 01:56:46.228	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
73d9f1f6-a78f-4d14-ac0a-bdac792bfe63	38fa0f42-9f9e-4000-af86-cd3660d725f2	Student record created	Initial MIS profile created for Anju Sauden. Admission is pending accounting confirmation.	profile_created	administrative	normal	2026-09-20 02:06:55.681	t	f	{"status": "pending_admission", "academicYear": "2081-2082", "admissionNumber": "194"}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-20 02:06:55.682	2026-09-20 02:06:55.682	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
97bca079-1b6c-40d5-8fb9-2cfd6e1f2c38	ba173b3e-9060-471a-b19d-06d4b319667f	Student record created	Initial MIS profile created for Manisha Kumari Rajbanshi. Admission is pending accounting confirmation.	profile_created	administrative	normal	2026-09-20 02:09:59.545	t	f	{"status": "pending_admission", "academicYear": "2081-2082", "admissionNumber": "196"}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-20 02:09:59.546	2026-09-20 02:09:59.546	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
25925f59-5ab8-4bee-8929-4731ac3143bd	c44a15d0-4c18-44d9-862e-8e9e90e2d73e	Student record created	Initial MIS profile created for Prerana Kambang. Admission is pending accounting confirmation.	profile_created	administrative	normal	2026-09-20 02:14:12.874	t	f	{"status": "pending_admission", "academicYear": "2081-2082", "admissionNumber": "197"}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-20 02:14:12.875	2026-09-20 02:14:12.875	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
a7cda735-ce50-4d5b-bff1-738edb5dcf40	6834a1df-49cd-4890-b08b-0268a7bce13e	Student record created	Initial MIS profile created for Junisha limbu. Admission is pending accounting confirmation.	profile_created	administrative	normal	2026-09-20 02:15:46.736	t	f	{"status": "pending_admission", "academicYear": "2081-2082", "admissionNumber": "201"}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-20 02:15:46.737	2026-09-20 02:15:46.737	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
20c35da1-c44d-4995-8d9e-a7030bf08b13	aecb0c20-edde-47af-82f1-939ff1a7c2dc	Student record created	Initial MIS profile created for Alina Limbu. Admission is pending accounting confirmation.	profile_created	administrative	normal	2026-09-20 02:17:25.293	t	f	{"status": "pending_admission", "academicYear": "2081-2082", "admissionNumber": "200"}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-20 02:17:25.293	2026-09-20 02:17:25.293	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
a28bd26f-fe3c-426f-8a36-cf8fe4744d90	aecb0c20-edde-47af-82f1-939ff1a7c2dc	Admission — ADM-2026-00109	Admitted for academic year 2081-2082.	admission	academic	normal	2026-09-20 00:00:00	t	f	{"batchId": "6617e8df-2e90-47ba-af2c-17e241034de0", "classId": "710487c9-6f76-4c12-812b-caa3fcf705f0", "sectionId": "8486be56-b226-428c-8e1d-b2866c6a2ec6", "admissionId": "21eb8bd5-4a42-449a-9fb7-d77b38e3124c", "admissionNo": "ADM-2026-00109", "academicYear": "2081-2082"}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-20 02:18:46.647	2026-09-20 02:18:46.647	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
60aa9cf2-0020-4c5c-a205-997833716796	38fa0f42-9f9e-4000-af86-cd3660d725f2	Admission — ADM-2026-00110	Admitted for academic year 2081-2082.	admission	academic	normal	2026-09-20 00:00:00	t	f	{"batchId": "6617e8df-2e90-47ba-af2c-17e241034de0", "classId": "710487c9-6f76-4c12-812b-caa3fcf705f0", "sectionId": "8486be56-b226-428c-8e1d-b2866c6a2ec6", "admissionId": "f9f7e307-ad86-4c87-bd63-de5e497eecd3", "admissionNo": "ADM-2026-00110", "academicYear": "2081-2082"}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-20 02:19:13.086	2026-09-20 02:19:13.086	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
413562c0-3fc1-4c57-8639-ce379f86c6b6	6834a1df-49cd-4890-b08b-0268a7bce13e	Admission — ADM-2026-00111	Admitted for academic year 2081-2082.	admission	academic	normal	2026-09-20 00:00:00	t	f	{"batchId": "6617e8df-2e90-47ba-af2c-17e241034de0", "classId": "710487c9-6f76-4c12-812b-caa3fcf705f0", "sectionId": null, "admissionId": "dc5f516d-c315-47ea-8e95-f6eb1922523b", "admissionNo": "ADM-2026-00111", "academicYear": "2081-2082"}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-20 02:19:21.084	2026-09-20 02:19:21.084	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
6cc82bdf-aa2f-48cb-bef5-3ebb4a6c74db	ba173b3e-9060-471a-b19d-06d4b319667f	Admission — ADM-2026-00112	Admitted for academic year 2081-2082.	admission	academic	normal	2026-09-20 00:00:00	t	f	{"batchId": "6617e8df-2e90-47ba-af2c-17e241034de0", "classId": "710487c9-6f76-4c12-812b-caa3fcf705f0", "sectionId": "8486be56-b226-428c-8e1d-b2866c6a2ec6", "admissionId": "9f52fc82-325a-4828-98df-35acfc911318", "admissionNo": "ADM-2026-00112", "academicYear": "2081-2082"}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-20 02:19:29.084	2026-09-20 02:19:29.084	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
aabeaa17-2a77-4aa2-b6dd-a9fc9112cc61	86a1fdc1-0276-40b4-b597-da7ac141e5b0	Admission — ADM-2026-00113	Admitted for academic year 2081-2082.	admission	academic	normal	2026-09-20 00:00:00	t	f	{"batchId": "6617e8df-2e90-47ba-af2c-17e241034de0", "classId": "710487c9-6f76-4c12-812b-caa3fcf705f0", "sectionId": "8486be56-b226-428c-8e1d-b2866c6a2ec6", "admissionId": "cd56aace-8ad3-404a-b4a1-a457d1fe115c", "admissionNo": "ADM-2026-00113", "academicYear": "2081-2082"}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-20 02:19:36.847	2026-09-20 02:19:36.847	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
2094e3ee-efb6-41ee-9e1b-8b9813bf9766	c44a15d0-4c18-44d9-862e-8e9e90e2d73e	Admission — ADM-2026-00114	Admitted for academic year 2081-2082.	admission	academic	normal	2026-09-20 00:00:00	t	f	{"batchId": "6617e8df-2e90-47ba-af2c-17e241034de0", "classId": "710487c9-6f76-4c12-812b-caa3fcf705f0", "sectionId": null, "admissionId": "5d7973e2-104a-4676-8949-d8453c806030", "admissionNo": "ADM-2026-00114", "academicYear": "2081-2082"}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-20 02:19:49.305	2026-09-20 02:19:49.305	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
74bd9e12-b963-43f4-a833-56455beb05bc	199d9b5f-9223-4e59-a10a-be3b0647b7d5	Optional subjects updated	Optional subject enrollment set for academic year 2083-2084.	academic_update	academic	normal	2026-09-21 06:04:17.277	t	f	{"subjectIds": [], "academicYear": "2083-2084"}	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-21 06:04:17.28	2026-09-21 06:04:17.28	80665ddd-74c4-48f7-91d0-975366c42f9a
6b0255a2-45ab-4632-aa33-c18559a45c3c	aa983246-6eb0-41b5-8dfa-5db890399960	Student record created	Initial MIS profile created for Naijal Gurung. Admission is pending accounting confirmation.	profile_created	administrative	normal	2026-09-21 06:59:09.908	t	f	{"status": "pending_admission", "academicYear": "2081-2082", "admissionNumber": null}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-21 06:59:09.909	2026-09-21 06:59:09.909	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
e3dad444-a38d-42eb-8756-a744a19809f0	aa983246-6eb0-41b5-8dfa-5db890399960	Admission — ADM-2026-00115	Admitted for academic year 2081-2082.	admission	academic	normal	2026-09-21 00:00:00	t	f	{"batchId": "6617e8df-2e90-47ba-af2c-17e241034de0", "classId": "710487c9-6f76-4c12-812b-caa3fcf705f0", "sectionId": "8486be56-b226-428c-8e1d-b2866c6a2ec6", "admissionId": "5ea28c79-8817-4592-8cd7-c19b28128b4d", "admissionNo": "ADM-2026-00115", "academicYear": "2081-2082"}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-21 07:05:00.034	2026-09-21 07:05:00.034	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
8f048dbb-9a91-4b86-9b4e-a1a6a091500c	6f9ed0c0-1731-4992-8ff1-7c48235adbf0	Student record created	Initial MIS profile created for Ashna Budathoki. Admission is pending accounting confirmation.	profile_created	administrative	normal	2026-09-21 07:17:06.568	t	f	{"status": "pending_admission", "academicYear": "2081-2082", "admissionNumber": null}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-21 07:17:06.569	2026-09-21 07:17:06.569	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
8e22c467-11e3-4cbc-85c3-f1af32be1fe0	c3e43a8f-0a95-4482-b165-0d95a94ba791	Student record created	Initial MIS profile created for Anmol Thapa. Admission is pending accounting confirmation.	profile_created	administrative	normal	2026-09-21 07:18:33.289	t	f	{"status": "pending_admission", "academicYear": "2081-2082", "admissionNumber": null}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-21 07:18:33.29	2026-09-21 07:18:33.29	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
cb2f92e4-9a8a-4cdd-a06d-4220b1e3337e	849535d1-3968-405d-a9fa-671487a56aa5	Student record created	Initial MIS profile created for Babita Panday. Admission is pending accounting confirmation.	profile_created	administrative	normal	2026-09-21 07:19:43.835	t	f	{"status": "pending_admission", "academicYear": "2081-2082", "admissionNumber": null}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-21 07:19:43.836	2026-09-21 07:19:43.836	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
d4fcc38c-4efb-46d6-a69d-7e001d4fa451	c3e43a8f-0a95-4482-b165-0d95a94ba791	Admission — ADM-2026-00116	Admitted for academic year 2081-2082.	admission	academic	normal	2026-09-21 00:00:00	t	f	{"batchId": "6617e8df-2e90-47ba-af2c-17e241034de0", "classId": "710487c9-6f76-4c12-812b-caa3fcf705f0", "sectionId": "8486be56-b226-428c-8e1d-b2866c6a2ec6", "admissionId": "5110ec86-8c45-441e-9537-e95e0ea6ca7d", "admissionNo": "ADM-2026-00116", "academicYear": "2081-2082"}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-21 07:20:14.78	2026-09-21 07:20:14.78	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
60d0e9e4-4750-489d-8c25-5c3990bbd43d	6f9ed0c0-1731-4992-8ff1-7c48235adbf0	Admission — ADM-2026-00117	Admitted for academic year 2081-2082.	admission	academic	normal	2026-09-21 00:00:00	t	f	{"batchId": "6617e8df-2e90-47ba-af2c-17e241034de0", "classId": "710487c9-6f76-4c12-812b-caa3fcf705f0", "sectionId": "8486be56-b226-428c-8e1d-b2866c6a2ec6", "admissionId": "5271224c-a091-40e4-884b-d725ae36261f", "admissionNo": "ADM-2026-00117", "academicYear": "2081-2082"}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-21 07:20:24.902	2026-09-21 07:20:24.902	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
03cc3e32-72da-47af-90fc-099b8dc9fbea	849535d1-3968-405d-a9fa-671487a56aa5	Admission — ADM-2026-00118	Admitted for academic year 2081-2082.	admission	academic	normal	2026-09-21 00:00:00	t	f	{"batchId": "6617e8df-2e90-47ba-af2c-17e241034de0", "classId": "710487c9-6f76-4c12-812b-caa3fcf705f0", "sectionId": "8486be56-b226-428c-8e1d-b2866c6a2ec6", "admissionId": "32b30c7a-8ff4-4f5e-abc5-bdd9bea7c9d9", "admissionNo": "ADM-2026-00118", "academicYear": "2081-2082"}	b45207c2-7c2c-4014-b09c-a8129886eaad	2026-09-21 07:20:32.852	2026-09-21 07:20:32.852	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
5dcea12a-b7f2-426a-9fda-900d541a3ccd	199d9b5f-9223-4e59-a10a-be3b0647b7d5	admission uploaded	WhatsApp Image 2026-09-15 at 09.04.32.jpeg added to the document vault.	document_upload	administrative	normal	2026-09-22 07:17:51.186	t	f	{"url": "https://res.cloudinary.com/dpltooxh5/image/upload/v1790061462/dsdwfmx6edre1ecxkmp0.jpg", "name": "WhatsApp Image 2026-09-15 at 09.04.32.jpeg", "category": "admission"}	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-22 07:17:51.186	2026-09-22 07:17:51.186	80665ddd-74c4-48f7-91d0-975366c42f9a
950f479d-95f9-4e4f-bdf8-adc1a2911d01	1466bd1b-1288-4ffb-88f0-b4b776096208	Student record created	Initial MIS profile created for sacar adhikari. Admission is pending accounting confirmation.	profile_created	administrative	normal	2026-09-24 07:46:31.152	t	f	{"status": "pending_admission", "academicYear": "2083-2084", "admissionNumber": null}	16a39e45-0f61-4144-ba80-0e3cb3db751e	2026-09-24 07:46:31.153	2026-09-24 07:46:31.153	80665ddd-74c4-48f7-91d0-975366c42f9a
\.


--
-- Data for Name: Subject; Type: TABLE DATA; Schema: public; Owner: sikshyastra
--

COPY public."Subject" (id, name, code, "classId", category, description, credits, "isCompulsory", grades, "totalHours", "isActive", "createdAt", "updatedAt", "schoolId") FROM stdin;
f69a1948-5e16-49ca-97d8-c4fdb0958cfa	Medicine II	HS3101GM	8486be56-b226-428c-8e1d-b2866c6a2ec6	core		4	t	{}	12	t	2026-09-15 02:39:17.705	2026-09-15 02:39:41.034	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
d6fb15ce-05a7-4ede-83ea-50764a58537b	Surgery II	HS3102GM	8486be56-b226-428c-8e1d-b2866c6a2ec6	core		4	t	{}	12	t	2026-09-15 02:40:17.141	2026-09-15 02:40:17.141	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
46aa5e08-84a8-4122-921c-ab0e52413896	Health Management	HS3103GM	8486be56-b226-428c-8e1d-b2866c6a2ec6	core		2	t	{}	6	t	2026-09-15 02:40:41.574	2026-09-15 02:40:41.574	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
c5e08e29-89df-4495-8d43-cad8d10d66ef	Epidemiology and Demography & Community Diagnosis	HS3104GM	8486be56-b226-428c-8e1d-b2866c6a2ec6	core		3	t	{}	10	t	2026-09-15 02:41:12.957	2026-09-15 02:41:12.957	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
7511d9b2-337c-49fb-bab5-ac4190c612b2	Comprehensive clinical + PHC Practicum II	HS3105GM	8486be56-b226-428c-8e1d-b2866c6a2ec6	core	16 Weeks	0	t	{}	16	t	2026-09-15 02:42:15.62	2026-09-15 02:42:15.62	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
fafc5c43-d9af-41fc-a453-37643b573e1e	Comprehensive Community field practicum	HS3106GM	8486be56-b226-428c-8e1d-b2866c6a2ec6	core	8 weeks	0	t	{}	8	t	2026-09-15 02:42:47.121	2026-09-15 02:42:47.121	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
c5564b05-815f-49dc-92ce-7c6298b2d085	Medicine I	HS2101GM	81acdbd3-a249-4fee-9fa9-0a4a0bb9f5f4	core		6	t	{}	7	t	2026-09-15 02:45:38.039	2026-09-15 02:45:38.039	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
6df50909-3c88-478a-8a8f-db0eb4184a71	Surgery I	HS2102GM	81acdbd3-a249-4fee-9fa9-0a4a0bb9f5f4	core		5	t	{}	7	t	2026-09-15 02:45:58.442	2026-09-15 02:45:58.442	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
8751d5f1-91f3-447d-95ca-24ffe99f338a	Basic Medical Procedures and First Aid	HS2103GM	81acdbd3-a249-4fee-9fa9-0a4a0bb9f5f4	core		4	t	{}	6	t	2026-09-15 02:46:21.395	2026-09-15 02:46:21.395	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
05503f01-5245-49ed-a20a-365f630226ba	Clinical Pathology	HS2104GM	81acdbd3-a249-4fee-9fa9-0a4a0bb9f5f4	core		3	t	{}	4	t	2026-09-15 02:46:39.514	2026-09-15 02:46:39.514	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
a78b410c-f333-46c2-826a-0ea419f24883	Pharmacology and Pharmacy	HS2105GM	81acdbd3-a249-4fee-9fa9-0a4a0bb9f5f4	core		4	t	{}	4	t	2026-09-15 02:47:02.62	2026-09-15 02:47:02.62	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
711b8f6f-3b1f-4c89-867b-b54eb68b4053	Environmental Health	HS2106GM	81acdbd3-a249-4fee-9fa9-0a4a0bb9f5f4	core		3	t	{}	7	t	2026-09-15 02:47:18.627	2026-09-15 02:47:18.627	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
2cd8ee08-9d49-4408-9891-b49d37474e43	Health Education	HS2107GM	81acdbd3-a249-4fee-9fa9-0a4a0bb9f5f4	core		4	t	{}	4	t	2026-09-15 02:47:41.193	2026-09-15 02:47:41.193	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
23662681-1768-4e38-a106-893b66e9aaf1	Primary Health Care and Family Health	HS2108GM	81acdbd3-a249-4fee-9fa9-0a4a0bb9f5f4	core		4	t	{}	5	t	2026-09-15 02:48:08.312	2026-09-15 02:48:08.312	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
de37ab8a-90a5-4ca5-af59-fa01e18d3b09	Nepali	H01	37764a73-ee8f-498b-92f4-a25d01f0e6c2	core		3	t	{}	3	t	2026-09-15 02:49:25.292	2026-09-15 02:49:25.292	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
1d620380-468e-4d00-a72b-d1c88195b317	English	H02	37764a73-ee8f-498b-92f4-a25d01f0e6c2	core		3	t	{}	3	t	2026-09-15 02:49:35.865	2026-09-15 02:49:35.865	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
ddbe2063-097a-4c41-b4ea-33b61f9cc13f	Social Studies	H03	37764a73-ee8f-498b-92f4-a25d01f0e6c2	core		2	t	{}	2	t	2026-09-15 02:49:50.36	2026-09-15 02:49:50.36	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
c48ddc00-2085-4831-8a20-4917cb04187d	Anatomy and Physiology	H04	37764a73-ee8f-498b-92f4-a25d01f0e6c2	core		4	t	{}	4	t	2026-09-15 02:50:06.558	2026-09-15 02:50:06.558	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
4120324d-e3c2-43f4-afcc-76433f78d4c3	Physics	H05	37764a73-ee8f-498b-92f4-a25d01f0e6c2	core		5	t	{}	6	t	2026-09-15 02:50:15.853	2026-09-15 02:50:15.853	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
b6661d9c-4aa3-4391-b799-c71e56ea2831	Chemistry	H06	37764a73-ee8f-498b-92f4-a25d01f0e6c2	core		5	t	{}	6	t	2026-09-15 02:50:26.704	2026-09-15 02:50:26.704	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
f987a8af-de79-4e46-ad43-e3198e981e6d	Zoology	H07	37764a73-ee8f-498b-92f4-a25d01f0e6c2	core		4	t	{}	5	t	2026-09-15 02:50:37.186	2026-09-15 02:50:37.186	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
06ffbe27-0383-404c-8c6f-b02f55015e11	Botany	H08	37764a73-ee8f-498b-92f4-a25d01f0e6c2	core		4	t	{}	5	t	2026-09-15 02:50:47.879	2026-09-15 02:50:47.879	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
2b8336e3-2bc6-48f4-95bd-e7b6dd0ddb47	Mathematics and Statistics	H09	37764a73-ee8f-498b-92f4-a25d01f0e6c2	core		5	t	{}	6	t	2026-09-15 02:51:05.553	2026-09-17 02:30:39.464	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8
120d39d2-6a47-4ea8-94f6-3d60c0483c30	maths	SCIENCE	71d3d8aa-737b-4745-9385-07a420bcdef6	core		0	t	{}	0	t	2026-09-17 10:33:37.341	2026-09-17 10:33:37.341	80665ddd-74c4-48f7-91d0-975366c42f9a
\.


--
-- Data for Name: Syllabus; Type: TABLE DATA; Schema: public; Owner: sikshyastra
--

COPY public."Syllabus" (id, "subjectId", "classId", "courseTitle", units, "academicYear", "isActive", "createdBy", "createdAt", "updatedAt", "schoolId") FROM stdin;
d358b788-4025-4dac-ab66-a7a3cd5aa107	120d39d2-6a47-4ea8-94f6-3d60c0483c30	71d3d8aa-737b-4745-9385-07a420bcdef6	maths	[{"id": "unit_1", "label": "• Find the union, intersection, complement and difference of given sets.", "topics": [{"id": "u1_t1", "label": "• Define cardinality of a finite set"}, {"id": "u1_t2", "label": "• Define real numbers, absolute value, open and closed intervals and inequalities."}, {"id": "u1_t3", "label": "• Proof of the Algebra of sets, De-Morgan’s law"}, {"id": "u1_t4", "label": "• Cartesian products and relation,"}, {"id": "u1_t5", "label": "• Domain and range of relatio"}]}]	2083-2084	f	\N	2026-09-21 10:15:07.829	2026-09-21 10:43:51.138	80665ddd-74c4-48f7-91d0-975366c42f9a
\.


--
-- Data for Name: TransportLocation; Type: TABLE DATA; Schema: public; Owner: sikshyastra
--

COPY public."TransportLocation" (id, name, "nameNp", district, description, "isActive", "createdAt", "updatedAt", "schoolId") FROM stdin;
\.


--
-- Data for Name: TransportRoute; Type: TABLE DATA; Schema: public; Owner: sikshyastra
--

COPY public."TransportRoute" (id, name, code, "startLocationId", "endLocationId", description, "distanceKm", "estimatedMinutes", "isActive", "createdAt", "updatedAt", "schoolId") FROM stdin;
\.


--
-- Data for Name: TransportRouteFare; Type: TABLE DATA; Schema: public; Owner: sikshyastra
--

COPY public."TransportRouteFare" (id, "routeId", "fromStopId", "toStopId", "monthlyFare", "oneWayFare", "twoWayFare", notes, "createdAt", "updatedAt", period, "schoolId") FROM stdin;
\.


--
-- Data for Name: TransportRouteStop; Type: TABLE DATA; Schema: public; Owner: sikshyastra
--

COPY public."TransportRouteStop" (id, "routeId", "locationId", sequence, "pickupTime", "dropTime", notes, "createdAt", "updatedAt", "schoolId") FROM stdin;
\.


--
-- Data for Name: TransportStaff; Type: TABLE DATA; Schema: public; Owner: sikshyastra
--

COPY public."TransportStaff" (id, "userId", fullname, phone, role, "licenseNumber", "licenseExpiry", "joinedOn", address, "emergencyContact", notes, "isActive", "createdAt", "updatedAt", "schoolId") FROM stdin;
\.


--
-- Data for Name: TransportStaffAssignment; Type: TABLE DATA; Schema: public; Owner: sikshyastra
--

COPY public."TransportStaffAssignment" (id, "staffId", "vehicleId", role, "assignedFrom", "assignedTo", "isActive", notes, "createdAt", "updatedAt", "schoolId") FROM stdin;
\.


--
-- Data for Name: TransportSubscription; Type: TABLE DATA; Schema: public; Owner: sikshyastra
--

COPY public."TransportSubscription" (id, "studentUserId", "routeId", "pickupStopId", "dropStopId", "monthlyFare", "startDate", "endDate", status, notes, "createdAt", "updatedAt", period, "lastYearlyBilledYear", "schoolId") FROM stdin;
\.


--
-- Data for Name: TransportVehicle; Type: TABLE DATA; Schema: public; Owner: sikshyastra
--

COPY public."TransportVehicle" (id, "registrationNo", nickname, "vehicleType", "seatCapacity", manufacturer, "modelName", "modelYear", color, "bluebookNumber", "insuranceProvider", "insuranceExpiry", "permitExpiry", "pollutionExpiry", notes, "isActive", "routeId", "createdAt", "updatedAt", "schoolId") FROM stdin;
\.


--
-- Data for Name: User; Type: TABLE DATA; Schema: public; Owner: sikshyastra
--

COPY public."User" (id, fullname, email, phone, username, password, address, role, "isActive", "createdAt", "updatedAt", "biometricId", "schoolId", "departmentId", "lastPasswordResetAt") FROM stdin;
5f97a3f9-2484-4120-9806-c8ecdc5a8455	Aaishka Mukhiya	aaishkamukhiya82@gmail.com	9705368849	aaishkamukhiya	$2b$10$eyHaHQkMwcbhwjlYC9GoCuL5jL3mUv.wJ4wHe79ObXu5x8c/mtyv2	\N	student	t	2026-09-15 02:21:09.047	2026-09-17 08:38:57.855	\N	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	\N	2026-09-17 08:38:57.855
cb5f1f67-0c34-4270-9c56-87f38f1f48d8	Ankita Limbu	ankeetasubba20@gmail.com	9816583094	ankitalimbu	$2b$10$EZL/c44kzzj9G.ZhP2UB1u.ogAgWghoj/pQFa7rNtsbyrfFyv2YF6	\N	student	t	2026-09-15 02:21:09.215	2026-09-17 08:38:57.855	\N	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	\N	2026-09-17 08:38:57.855
ecf761f5-acd8-4173-aecf-0a2ce457aca6	Shreya Rai	raishreya802@gmail.com	9769206598	shreyarai	$2b$10$37nQN36l6R.PoVIzeTTHPe4DuwPQjWRw1VRLb.P2EAQBblTCIYeU6	\N	student	t	2026-09-15 02:21:09.37	2026-09-17 08:38:57.855	\N	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	\N	2026-09-17 08:38:57.855
c2145c89-0ded-4d57-8a49-db75ad7207e4	Sulochana Gautam	sulochanagautam20@gmail.com	9707605352	sulochanagautam	$2b$10$PdPKh03g7OVRx5sS6u9ReObQokcAWIrZVHZsCn1RcZY6.ZRN4IH5e	\N	student	t	2026-09-15 02:21:09.533	2026-09-17 08:38:57.855	\N	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	\N	2026-09-17 08:38:57.855
3b8fff57-5f22-4053-b7a6-6f7c2009a7fd	Salina Poudel	salinapoudel473@gmail.com	9707612819	salinapoudel	$2b$10$RZwxEGacv5XUyxGa7Oe14.Ht9MvtN6My5dtqoyj1GVtVlAkXx0u1y	\N	student	t	2026-09-15 02:21:09.683	2026-09-17 08:38:57.855	\N	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	\N	2026-09-17 08:38:57.855
b4b58f74-d31f-48c6-89ae-fdc82fdeb3ef	Nabina Ghising	Nabinaghising0228@gmail.com	9814346080	nabinaghising	$2b$10$y4QyufUxHxKHNeGMMoa1Ie0EDM3lELBFDhpDNL4qKNckfXWwTfKM2	\N	student	t	2026-09-15 02:21:09.83	2026-09-17 08:38:57.855	\N	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	\N	2026-09-17 08:38:57.855
652895cb-64c6-4a72-8f3a-71d8bccb75c0	PRASHNA POUDEL	prashnapoudel123@gmail.com	9701063921	prashnapoudel	$2b$10$ifm/FYGnNC/OPhZvTy5Gse/LTBoAnH.vTIPS2auwtYRPrdJrjMeSu	\N	student	t	2026-09-15 02:18:57.21	2026-09-15 02:18:57.21	\N	80665ddd-74c4-48f7-91d0-975366c42f9a	\N	\N
f7dc6a04-c802-4a43-aa3e-77a500cd8a31	PREISA POUDEL	preisa777@gmail.com	9817970532	preisapoudel	$2b$10$FwdU/UsvCjfLs7oGfq1T8.yZSKzP1gdd1vx0d73V1tb2WX8uluAOC	\N	student	t	2026-09-15 02:18:57.375	2026-09-15 02:18:57.375	\N	80665ddd-74c4-48f7-91d0-975366c42f9a	\N	\N
814917b8-e134-4a3b-8bd8-f4e99194d431	PRIYANKA RAJBANSHI	rajbanshipriyancy@gmail.com	9806029817	priyankarajbanshi	$2b$10$HD9Jf1eHN1o0pX/fd.4wdeZb7d7qPBz07Q7zP8.TdoV5yEXsh824S	\N	student	t	2026-09-15 02:18:57.608	2026-09-15 02:18:57.608	\N	80665ddd-74c4-48f7-91d0-975366c42f9a	\N	\N
d0601112-feb7-4219-b67f-2e42aa90437b	AMISHA MAINALI	amishamainali71@gmail.com	9824572045	amishamainali	$2b$10$ZpAmYvACeNsAZpYiqZFfe.sFwAFa8obM3NEqytNggENMO72TTCX9O	\N	student	t	2026-09-15 02:18:54.34	2026-09-15 02:18:54.34	\N	80665ddd-74c4-48f7-91d0-975366c42f9a	\N	\N
a79decfd-2eaf-4a49-998e-99c2095b1bc7	ANJILA KUMARI MANDAL	mandalanjila@gmail.com	9829647708	anjilakumarimandal	$2b$10$sb7SG2pOvsq0MzB/GcTpGecEIbSOVvnqeIakiKUAFJC3gDm0fOJIK	\N	student	t	2026-09-15 02:18:54.535	2026-09-15 02:18:54.535	\N	80665ddd-74c4-48f7-91d0-975366c42f9a	\N	\N
1ae1ee06-4218-4ad9-a895-6d76a4fa729e	ANOJ KUMAR SAH	anujshah5646@gmail.com	9825915646	anojkumarsah	$2b$10$riaJWP4x14Zlwh8COlnm.uwZ9xEJQDrURwuccan26qE.Spy0DgHDm	\N	student	t	2026-09-15 02:18:54.69	2026-09-15 02:18:54.69	\N	80665ddd-74c4-48f7-91d0-975366c42f9a	\N	\N
2a17f14d-f6fd-4f14-93b8-c316210070d3	BIBISHA SANGROULA	sangroulabibisha@gmail.com	9817902400	bibishasangroula	$2b$10$.AwgPotwKuoedyYb7tooJeaODZPDT89cFhud80FpXSOpbmW34RQ.e	\N	student	t	2026-09-15 02:18:54.838	2026-09-15 02:18:54.838	\N	80665ddd-74c4-48f7-91d0-975366c42f9a	\N	\N
002648cc-e533-459f-94fd-46df8eb4817e	Darshan Dahal	darshandahal09@gmail.com	9704067915	darshandahal	$2b$10$qCvzjcobbAnemeFEmtk6KOAVB3CPFmfTLerHmlPfoSY0NhTmrkx1C	\N	student	t	2026-09-15 02:18:54.996	2026-09-15 02:18:54.996	\N	80665ddd-74c4-48f7-91d0-975366c42f9a	\N	\N
e850f768-9f3d-4c4b-a797-29d751456bea	Dipsan Gurung	dipsangurung999999@gmail.com	9863899313	dipsangurung	$2b$10$Pxj.oK0voGS0756NujvVG.1PjiZVXqvYZDDRzdyVelKCcEHqwArne	\N	student	t	2026-09-15 02:18:55.15	2026-09-15 02:18:55.15	\N	80665ddd-74c4-48f7-91d0-975366c42f9a	\N	\N
61c69497-182d-43fe-9f2e-94fecce8c6f3	DIYA RAI	diyahraii17@gmail.com	9762907829	diyarai	$2b$10$ukno2aSqVL/8kEk7fSbpeOz.eGrt/7aL6YwowWMjogK/s/rnKnLw6	\N	student	t	2026-09-15 02:18:55.307	2026-09-15 02:18:55.307	\N	80665ddd-74c4-48f7-91d0-975366c42f9a	\N	\N
3bfda32a-ab7f-41f0-8c3f-b6ac075e4ecb	ELISHA PRASAI	elshuprasai16@gmail.com	9705662197	elishaprasai	$2b$10$6mSMfgw5FoWOvpg5H8NZ..msX8hDahcDNu6ixA23KxxqCQLLJrAae	\N	student	t	2026-09-15 02:18:55.452	2026-09-15 02:18:55.452	\N	80665ddd-74c4-48f7-91d0-975366c42f9a	\N	\N
938e29a5-43b2-4819-9b7d-b991ea317fd3	HIMAL SAH	shahhimalshah@gmail.com	9824080812	himalsah	$2b$10$9kXqjr0QqBTXXqnyUDVTGOKu/3IFaK/O7m.m9MPVbn7XiUZmKJPi.	\N	student	t	2026-09-15 02:18:55.61	2026-09-15 02:18:55.61	\N	80665ddd-74c4-48f7-91d0-975366c42f9a	\N	\N
c771a644-18a7-4a7a-a2ef-d0d568f3695e	JEETENDRA KUMAR SHAH	\N	9804855038	jeetendrakumarshah	$2b$10$cPTPBlIxUWBvIsOPPGaVNugZjkrdS.TcYETU37h56QY/7nnP57cqC	\N	student	t	2026-09-15 02:18:55.774	2026-09-15 02:18:55.774	\N	80665ddd-74c4-48f7-91d0-975366c42f9a	\N	\N
fd30d615-a155-4f11-9def-3fece4eaf3f1	KANCHAN ADHIKARI	\N	9824947976	kanchanadhikari	$2b$10$1ZD.YCIodDuU1R2bQ0Az2./JJ39vCCwTwZD7.we7E5Jto4YaGuWOm	\N	student	t	2026-09-15 02:18:55.917	2026-09-15 02:18:55.917	\N	80665ddd-74c4-48f7-91d0-975366c42f9a	\N	\N
3bbd6a33-4c68-47d4-a393-27f7340e4acd	KASHYAP RAI	kashyapsir06@gmail.com	9824907119	kashyaprai	$2b$10$bwNtUwqbX8o4oit0Rr2sROQZfcu0FPEjKJIx2oxu6eizrk7UZ0kQa	\N	student	t	2026-09-15 02:18:56.121	2026-09-15 02:18:56.121	\N	80665ddd-74c4-48f7-91d0-975366c42f9a	\N	\N
196ae484-6e95-43ff-98db-b19cc50714cb	KRITIKA ADHIKARI	kritikaadhikari730@gmail.com	9701723440	kritikaadhikari	$2b$10$cYb285u3AHBodFuUIlRFneJXwhrzeBHDmX6UT3AyjJFgnAU02XXF2	\N	student	t	2026-09-15 02:18:56.272	2026-09-15 02:18:56.272	\N	80665ddd-74c4-48f7-91d0-975366c42f9a	\N	\N
a8555472-1392-4c33-864e-74856e147c07	LABIN RAI	labinrai746@gmail.com	9709548551	labinrai	$2b$10$ZsRxMK3sWvuqu./Gbdr6.eT8pGyh7MVqZtjM2Tw8Yg1At9jxWD9bK	\N	student	t	2026-09-15 02:18:56.423	2026-09-15 02:18:56.423	\N	80665ddd-74c4-48f7-91d0-975366c42f9a	\N	\N
df330851-5b75-48fc-a986-6a1fe6f3b064	Lucky Rajbanshi	rajbanshilucky98@gmail.com	9714534011	luckyrajbanshi	$2b$10$TXuBNpbbOX6Lg9.Id01NreI0/nBguyw3cmU10EmZlROA.SHhAb.9y	\N	student	t	2026-09-15 02:18:56.571	2026-09-15 02:18:56.571	\N	80665ddd-74c4-48f7-91d0-975366c42f9a	\N	\N
b2545600-f212-403b-8929-23d76de07461	MADHU KUMARI SAH	madhushah981120@gmail.com	9706298852	madhukumarisah	$2b$10$o0SuDe7nm/Q3E/tFTOLZger5uQGygapCDSwGXNU3Jrr5degKPAoL6	\N	student	t	2026-09-15 02:18:56.73	2026-09-15 02:18:56.73	\N	80665ddd-74c4-48f7-91d0-975366c42f9a	\N	\N
3df6439e-b3fa-439a-b301-23492a018c5f	MANJUNA KUMARI RAJBANSHI	manjunakumariraj@gmail.com	9804966529	manjunakumarirajbans	$2b$10$PrD3C6mQY7Y7DNcMUJpq5.ywq2tKME5XMNerrkX9YEFzhezvGOX7.	\N	student	t	2026-09-15 02:18:56.897	2026-09-15 02:18:56.897	\N	80665ddd-74c4-48f7-91d0-975366c42f9a	\N	\N
662d275c-99e8-4616-a3bc-fe34c09a52f3	MUNNA LAHERI	munnalaheri122@gmail.com	9860528463	munnalaheri	$2b$10$xshdnJy.9EE08k1c1tNQaO2ROCbkLg6RfdE.2hVIR25GraLMLJSPS	\N	student	t	2026-09-15 02:18:57.052	2026-09-15 02:18:57.052	\N	80665ddd-74c4-48f7-91d0-975366c42f9a	\N	\N
4c31cbd0-c3d1-4c5e-a1e0-e6358d251d99	RASMETA CHAMLAGAI	rashmitachamlagai1@gmail.com	9704910919	rasmetachamlagai	$2b$10$AnfS7dA7nq/OWxn3ChBk0uQ6XooXZsoUbBPCM7AaMBD989op/9QmO	\N	student	t	2026-09-15 02:18:57.76	2026-09-15 02:18:57.76	\N	80665ddd-74c4-48f7-91d0-975366c42f9a	\N	\N
aac78af2-16cf-4848-b505-b46eda9a39f5	RESMITA TAMANG	tamangresmita897@gmail.com	9762362353	resmitatamang	$2b$10$/O0NK8CtBG8K3QKi9/IaxuHfuvsA9VdCJ63.RfOxiZid0kvAJWtOC	\N	student	t	2026-09-15 02:18:57.915	2026-09-15 02:18:57.915	\N	80665ddd-74c4-48f7-91d0-975366c42f9a	\N	\N
3cf7a8f3-303c-47a6-a0b2-d68dbf7528f8	SADHANA BHATTARAI	\N	9762362484	sadhanabhattarai	$2b$10$wJKWl2epkqAnG0rx4rbfuOXwpwKU0fSieoaJ.xn3fZ8a/nniN4unG	\N	student	t	2026-09-15 02:18:58.087	2026-09-15 02:18:58.087	\N	80665ddd-74c4-48f7-91d0-975366c42f9a	\N	\N
89847d9d-7d0a-4ace-932e-2e23305685d7	SALINA NIRAULA	salinaniraula528@gmail.com	9769722011	salinaniraula	$2b$10$DEaPv9gUT7Dg1IwmTSXo7e8W4hbDRHyRjexecNgfoeh5Hgz2Sv/f.	\N	student	t	2026-09-15 02:18:58.238	2026-09-15 02:18:58.238	\N	80665ddd-74c4-48f7-91d0-975366c42f9a	\N	\N
e38d2044-2021-4da5-97f7-772653a8c294	SAMIR BAYALKOTI	ipsansamir@gmail.com	9761051849	samirbayalkoti	$2b$10$BrAzTpOjnZsXSZBcYJOOl.iVelbAk.A8XqYvK3qJdZQfmrbCBaeK2	\N	student	t	2026-09-15 02:18:58.388	2026-09-15 02:18:58.388	\N	80665ddd-74c4-48f7-91d0-975366c42f9a	\N	\N
d33f4f24-2333-4bf4-921b-a91dc82bf8f8	SAMPANA PHATRA LIMBU	sampan60@gmail.com	9761033087	sampanaphatralimbu	$2b$10$Kxc2cRClvreGrkeeaBK1leI7oS22yc4n6Yi.ydFbfvIkgyqIZMwX.	\N	student	t	2026-09-15 02:18:58.545	2026-09-15 02:18:58.545	\N	80665ddd-74c4-48f7-91d0-975366c42f9a	\N	\N
7e453c9e-051e-44fb-bea6-dc4df96d90f6	SANDHYA RAI	sandhya0905@gmail.com	9705662100	sandhyarai	$2b$10$HHaHzXbWLTmRrLYlSGu71Ojt0UEOqXCAoYkFf5PqSKRgT.2PfYtmq	\N	student	t	2026-09-15 02:18:58.706	2026-09-15 02:18:58.706	\N	80665ddd-74c4-48f7-91d0-975366c42f9a	\N	\N
6b58784b-bede-4771-bdaa-6f8fc276280a	SANGSANG LIMBU SENEHANG	hangsenehangsangsang@gmail.com	9767787412	sangsanglimbusenehan	$2b$10$RA/ae2KBDLWTCgR42hd/L.8bLtTfSdE8zCG0Fmnj37FQvinqaQ.Ne	\N	student	t	2026-09-15 02:18:58.852	2026-09-15 02:18:58.852	\N	80665ddd-74c4-48f7-91d0-975366c42f9a	\N	\N
5e497953-aa8d-476d-b055-b08f4b5cf4ef	SARASWATI SHRESTHA	shresthaprakriti308@gmail.com	9828582239	saraswatishrestha	$2b$10$BMWq5gdQKxZ5PMDYlplLt.XX8K1p0lsmIa6b7VaaUZFY2nANFPpUm	\N	student	t	2026-09-15 02:18:59.028	2026-09-15 02:18:59.028	\N	80665ddd-74c4-48f7-91d0-975366c42f9a	\N	\N
dfb57a6c-792f-4c5a-91fe-39f306ee4df3	SARIKA TAMANG	tamangsarika240@gmail.com	9704581474	sarikatamang	$2b$10$FwlOCA6yz4RCRRdxouOcVuH2hi07thfLv4FcmrU5NEoT5KDHeqHcW	\N	student	t	2026-09-15 02:18:59.181	2026-09-15 02:18:59.181	\N	80665ddd-74c4-48f7-91d0-975366c42f9a	\N	\N
642e5ad2-9f52-4be9-8fec-fb0932996f77	SHREEJATA NIROULA	niroulasrijata@gmail.com	9749241550	shreejataniroula	$2b$10$K.I2/de/NW.rNfBy7CkX2OZHs8WKo5uyVEZZ5z5jB8ywgkNfZYslu	\N	student	t	2026-09-15 02:18:59.333	2026-09-15 02:18:59.333	\N	80665ddd-74c4-48f7-91d0-975366c42f9a	\N	\N
c56239df-e3b8-43ba-8ccf-99b9515246a8	SMRITI BARAL	baralsmriti154@gmail.com	9767851355	smritibaral	$2b$10$dSO35i5Hmuwj3UtEGgF/6u3NkcJYu1eEN/lXPyp0d/q8uDuiDKcTm	\N	student	t	2026-09-15 02:18:59.486	2026-09-15 02:18:59.486	\N	80665ddd-74c4-48f7-91d0-975366c42f9a	\N	\N
2f016e15-10cd-4018-9391-4fa30dc29e33	SONALI RAI	rai652555@gmail.com	9712028434	sonalirai	$2b$10$6PY2St7s2VmXwO/NSZDw3OHGq4PORXKVSNRcO8iHhF2v6gNMxWCE2	\N	student	t	2026-09-15 02:18:59.629	2026-09-15 02:18:59.629	\N	80665ddd-74c4-48f7-91d0-975366c42f9a	\N	\N
c7942b13-0314-44f9-b971-118b18f08bf4	SONI RAI	srai96083@gmail.com	9768412376	sonirai	$2b$10$gkutAjWI6lG.XfhpfiHmL.ZgmLNtx5pxLIV3hJzg8ni/zoo0/t31O	\N	student	t	2026-09-15 02:18:59.785	2026-09-15 02:18:59.785	\N	80665ddd-74c4-48f7-91d0-975366c42f9a	\N	\N
46039279-2298-4fa0-9009-5edcc143e9b9	SUGAM GAUTAM	gautamsugam01@gmail.com	9742276460	sugamgautam	$2b$10$GhlmtwmN/oz5dtmf9sNZEOGNfmB6oWO2T/VQ96seB3T3GeR4KrhZK	\N	student	t	2026-09-15 02:18:59.971	2026-09-15 02:18:59.971	\N	80665ddd-74c4-48f7-91d0-975366c42f9a	\N	\N
b62fc0dc-1fa0-4984-849f-19c53c8f9890	SUSHANTA RAI	28sushanta.ray@gmail.com	9762903682	sushantarai	$2b$10$6HXFvrKqyJ4Lj4VCkxwCdOX/cRjj9FGynRfydXqV5lDMqSnMGUheu	\N	student	t	2026-09-15 02:19:00.121	2026-09-15 02:19:00.121	\N	80665ddd-74c4-48f7-91d0-975366c42f9a	\N	\N
4794b020-ce61-48a4-8c6f-742057ef6c94	SWASTIKA DHUNGANA	swostikadhungana11@gmail.com	9824045388	swastikadhungana	$2b$10$vLmWcIIuJGLz7ofTw5CYTeEVdyPX2HgZWAt1rnv20Px65LzabwO9i	\N	student	t	2026-09-15 02:19:00.284	2026-09-15 02:19:00.284	\N	80665ddd-74c4-48f7-91d0-975366c42f9a	\N	\N
3278eefb-9cbc-4e53-80d6-7947a6593cbf	UNISHA RAJBANSHI	unisharajbanshi39@gmail.com	9716974656	unisharajbanshi	$2b$10$feXJfXBiH2/gCGC8qm5AWewpdporNUqiflmcIywZqehgfXTBTbXP6	\N	student	t	2026-09-15 02:19:00.446	2026-09-15 02:19:00.446	\N	80665ddd-74c4-48f7-91d0-975366c42f9a	\N	\N
a11a61c9-9773-4971-8f53-084df10b9325	YOGESH SHRESTHA	sabinstha@gmail.com	9761039936	yogeshshrestha	$2b$10$Yj6ONN0ZkT8e/4OIIXuHc.DTvwWPgk0R7ZK3eS2MW8Dgt3ewTq/KO	\N	student	t	2026-09-15 02:19:00.608	2026-09-15 02:19:00.608	\N	80665ddd-74c4-48f7-91d0-975366c42f9a	\N	\N
b6867226-4381-463f-9ccd-bd0361b5d3a2	Khusi Mangmu	khushiimangmu@gmail.com	9809716341	khusimangmu	$2b$10$WnE5j2Sx8Yw1q8Vp5k242OqLYVTDtOxg8EaW4/nUVjQdmlusMYIL6	\N	student	t	2026-09-15 02:21:09.982	2026-09-17 08:38:57.855	\N	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	\N	2026-09-17 08:38:57.855
3a434897-6f26-48d7-8d43-14d56511e6c7	Nilam Subedi	nilam33nilam@gmail.com	9762366729	nilamsubedi	$2b$10$JwJ8Ai81XR910y2qZfw3gew1xWlVwTiNqt98isDzjV.497pe1gyp.	\N	student	t	2026-09-15 02:21:10.145	2026-09-17 08:38:57.855	\N	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	\N	2026-09-17 08:38:57.855
4cfafe62-cc52-4ee3-8633-1fbcc4663f0f	Salma Bharati	bharatisalma14@gmail.com	9823928577	salmabharati	$2b$10$dzUAemxyYDmZSSLD/M7pBeQH.8eXVS4.pRzJ7TyGvKxdlw.fiSuj.	\N	student	t	2026-09-15 02:21:10.289	2026-09-17 08:38:57.855	\N	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	\N	2026-09-17 08:38:57.855
5352a676-f809-4a17-b838-f8d06d8a559a	Ranjal Gurung	grgranjan918@gmail.com	9716343213	ranjalgurung	$2b$10$kMWRsDtZ3ofGwgmPHSzZB.hcYNTY./HpnpPMNMppGbZKJqkWAIgSa	\N	student	t	2026-09-15 02:21:10.433	2026-09-17 08:38:57.855	\N	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	\N	2026-09-17 08:38:57.855
788386a3-2c4d-498b-94b0-366255dea30d	Pritika Bhandari	Pritikabhandari856@gmail.com	9824916727	pritikabhandari	$2b$10$me8Y1miDHukDCer7Tj6X2OgqOH6opg3FtUlGf6JeVM4yPrZ4n8Q.e	\N	student	t	2026-09-15 02:21:10.578	2026-09-17 08:38:57.855	\N	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	\N	2026-09-17 08:38:57.855
4901ed03-23d5-4826-b757-80585d8a0ca9	Krity Kadariya	kritykadariya@gmail.com	9817925590	kritykadariya	$2b$10$AfdaAmAq3JzFjaQHwkiKwe2Ys4LrVX0S6i5zsu0HMOTGQAbxp9Psm	\N	student	t	2026-09-15 02:21:10.724	2026-09-17 08:38:57.855	\N	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	\N	2026-09-17 08:38:57.855
772ae2a5-b2b8-4781-89b8-f7fe7b9f51f0	Prakriti Rai	raiprakriti081@gmail.com	9768659327	prakritirai	$2b$10$LobN4.WUuHgxgMUUILFsxOS9iijZC7bcZgTPP1TSlSeX2sBvtUe/y	\N	student	t	2026-09-15 02:21:10.871	2026-09-17 08:38:57.855	\N	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	\N	2026-09-17 08:38:57.855
374aeb6c-8018-4964-ac3f-0c76070a8940	NILIMA BHANDARI	kumaribhandari410@gmail.com	9802481351	nilimabhandari	$2b$10$Ava3lyiZfl8SopSVxckfy.BweYWhvOoBeCH3R.ri3CW79Shgh.pLW	\N	student	t	2026-09-15 02:21:11.025	2026-09-17 08:38:57.855	\N	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	\N	2026-09-17 08:38:57.855
ddfa5534-2267-49f3-aaca-ae79112966cb	Soni Begam	\N	9709205760	sonibegam	$2b$10$4GvIHD.8k6y/fTwTkUhQcu8M99aYLztloRleRXsCciaGo7fz.tzF.	\N	student	t	2026-09-15 02:21:11.172	2026-09-17 08:38:57.855	\N	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	\N	2026-09-17 08:38:57.855
9cac1143-edd5-408d-a203-930401c72047	Samjhana Ingnam	\N	9763712388	samjhanaingnam	$2b$10$9W.LaT19b3Nejel/5qBdHOtT9uk/jMevjjHmy9ROSr0H1FqMPre6a	\N	student	t	2026-09-15 02:21:11.321	2026-09-17 08:38:57.855	\N	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	\N	2026-09-17 08:38:57.855
43efeacf-a41e-4858-bc9b-25ba05584356	Dikshya Rajbanshi	\N	9826904036	dikshyarajbanshi	$2b$10$HOLpie4T/CWqAwAn1aCr3.vjcfUcl8SRGPC2iyCDAWw4jqWP6jgiK	\N	student	t	2026-09-15 02:21:11.469	2026-09-17 08:38:57.855	\N	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	\N	2026-09-17 08:38:57.855
7ce20f17-7f94-4d94-96f5-dd56b2b9d6a2	Nirjala Silwal	nirjalasilwal123@gmail.com	9862777594	nirjalasilwal	$2b$10$nz0JgGO5dnUgZaufANwUdO2OIAOe8kN5AwQiN1hgbSu991Dtoth4.	\N	student	t	2026-09-15 02:21:11.611	2026-09-17 08:38:57.855	\N	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	\N	2026-09-17 08:38:57.855
0b1c5d8e-66d5-42ad-90e1-72cd0aa624f3	Krishala Sauden	krishalasauden1234@gmail.com	9826904930	krishalasauden	$2b$10$B96b0BRrHarxge.v/4tg/erNoFfTO8d5vfZHSkeYN1ptZw7Vbg3Si	\N	student	t	2026-09-15 02:21:11.756	2026-09-17 08:38:57.855	\N	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	\N	2026-09-17 08:38:57.855
c92e2a66-6b41-4031-b4ed-afc61172db2a	Subhadra Khatiwada	subhadrakhatiwada12@gmail.com	9842108891	subhadrakhatiwada	$2b$10$0avrTtPvit5jctSsgiLbmuRRr2oYdEDJ9xTLYNzyndemD68Qx0q0q	\N	student	t	2026-09-15 02:21:11.898	2026-09-17 08:38:57.855	\N	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	\N	2026-09-17 08:38:57.855
172a8973-609e-42ab-95ce-65304b8b4754	Mamata Gajmer	\N	9817090275	mamatagajmer	$2b$10$GMJPikKCTGqjEpVe5t7/AOHIs/9ca.whUy.jcKcwh5VyUVGxSnRXm	\N	student	t	2026-09-15 02:21:12.038	2026-09-17 08:38:57.855	\N	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	\N	2026-09-17 08:38:57.855
7e3eb696-7ea0-43de-8574-af00e36d8042	Liza Chaidhary	chyl52965@gmail.com	9804195880	lizachaidhary	$2b$10$HB5iYFwU4jRq9r35/46bD.gUwwL57BAlA5FnmetFY/H/Tzpirm7mS	\N	student	t	2026-09-15 02:21:12.181	2026-09-17 08:38:57.855	\N	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	\N	2026-09-17 08:38:57.855
c02524e5-0948-496d-ac04-61e9b1611397	Minakshi Bhattarai	bhattaraiminakshi4@gmail.com	9712927669	minakshibhattarai	$2b$10$UqSjVJnlSUJQ3dFlrIAfzuqDGTJ8ZBkGiCaPNwjB.zdQm1H7vA4VK	\N	student	t	2026-09-15 02:21:12.337	2026-09-17 08:38:57.855	\N	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	\N	2026-09-17 08:38:57.855
a0673ea2-b2df-4b24-8c23-6b337ccdf4ae	Rupak Kumar Shah	saharupak63@gmail.com	9814050255	rupakkumarshah	$2b$10$XyVC/TODfAEe.kThTh4T6uyUE1tOABOvgE998/9bHaqQ5Wx5xTVHW	\N	student	t	2026-09-15 02:21:12.481	2026-09-17 08:38:57.855	\N	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	\N	2026-09-17 08:38:57.855
9e05bc83-f1b8-4cf3-8f23-b7dfa1fb759b	Aarambha Prasai	prasaiaarambha777@gmail.com	9708792121	aarambhaprasai	$2b$10$grU5.vAFDjR8XvU4SDpYTeQZ6BZwPODI4dLJYW87BINGu/i.73MtO	\N	student	t	2026-09-15 02:21:12.627	2026-09-17 08:38:57.855	\N	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	\N	2026-09-17 08:38:57.855
dae84dfa-e15c-403e-910f-e956823dc743	Tarabati Rajbanshi	nokiacnokia975@gmail.com	9701672025	tarabatirajbanshi	$2b$10$kMxhWDxQzObi6zHdyAaXA.RZnQ8d7fEHi.XrShMDU6OOUlYiRk3qa	\N	student	t	2026-09-18 01:07:28.11	2026-09-18 01:17:17.705	\N	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	\N	\N
2e4e95a2-9cc4-4ebd-a1ad-c4c40e9d8647	Manisha Kumari Rajbanshi	m9087855@gmail.com	9816034683	manishakumarirajba1	$2b$10$VspqxL8cQ0rgBCmOxZZJ5eauRf/sfPoPsPulq2mktn1eEMAGB8IP2	\N	student	t	2026-09-20 02:09:59.539	2026-09-20 02:19:29.069	\N	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	\N	\N
e1f958c8-960a-4515-b6d9-5d0e1426d046	Babita Panday	pandaybabita08@gmail.com	9824993496	babitapanday	$2b$10$XgE2syx./5YcraejknSKyO1URckRNy0r89Dls/g8xwNzpVfgI325y	\N	student	t	2026-09-21 07:19:43.817	2026-09-21 07:20:32.832	\N	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	\N	\N
418a0109-e00c-4381-a1df-f6466c33790c	Sakun Ingnam	limbusakuningnam@gmail.com	9761361015	sakuningnam	$2b$10$vZ5Rqv24XWq/Fl/k8Ae9b.V7nWZ.ApaiYJVL2f8H6LunRAi99nJOS	\N	student	t	2026-09-15 02:19:05.661	2026-09-15 02:19:05.661	\N	80665ddd-74c4-48f7-91d0-975366c42f9a	\N	\N
aa1da4b8-55e1-4054-b69a-bb0fc9557cd3	Abinash Karki	abinashkarki87654@gmail.com	9707115419	abinashkarki	$2b$10$5pf6PRdpFjSvaFNEUjX1f.XsfyNOQhLR1nDRl/tvqxyRP45vTRZW.	\N	student	t	2026-09-15 02:19:05.811	2026-09-15 02:19:05.811	\N	80665ddd-74c4-48f7-91d0-975366c42f9a	\N	\N
b1c2b4eb-0a00-42d0-b301-f169bc75af32	Hem kumari Rajbanshi	\N	9702617329	hemkumarirajbanshi	$2b$10$fCxrKuFlUAJ46p538JspCOM7.Fkuwt9ZJWSUSEvOq9AQiW.U7FtEK	\N	student	t	2026-09-15 02:19:05.962	2026-09-15 02:19:05.962	\N	80665ddd-74c4-48f7-91d0-975366c42f9a	\N	\N
cc8106ed-80d3-4ecf-9ddf-f45a88c47870	Umang Gurung	ruchigrg31@gmail.com	9714534196	umanggurung	$2b$10$tMQXNIrKTpDJuOA2S4XFaubslKvWk3neRLuFu/sGxSiK/8s6KAPQK	\N	student	t	2026-09-15 02:19:06.115	2026-09-15 02:19:06.115	\N	80665ddd-74c4-48f7-91d0-975366c42f9a	\N	\N
c4a825ae-36f0-4949-90e5-84301994acc3	Aaishka Mukhiya	aaishkamukhiya82@gmail.com	9705368849	aaishkamukhiya	$2b$10$jmX.JGZ.YVE3aNPH711a6eCwa4OXbWlQYcHr2hB3kQrmvYQUOg6Mq	\N	student	t	2026-09-15 02:19:06.268	2026-09-15 02:19:06.268	\N	80665ddd-74c4-48f7-91d0-975366c42f9a	\N	\N
647ea51d-e84c-4efd-a2ce-a7eb27a8243d	Ankita Limbu	ankeetasubba20@gmail.com	9816583094	ankitalimbu	$2b$10$pQ3xBoYysF0lHXFfEXUHjenfAHaI0kn.Pmpotuv7rBdAHZM35m9k2	\N	student	t	2026-09-15 02:19:06.42	2026-09-15 02:19:06.42	\N	80665ddd-74c4-48f7-91d0-975366c42f9a	\N	\N
dc74dba0-f5c1-409d-a744-3d153dbc8fa9	Shreya Rai	raishreya802@gmail.com	9769206598	shreyarai	$2b$10$FEr5XE6s6EGl8HBTu5DcfetnciKZ/AGiWfv97E5WUovanzG3YL41e	\N	student	t	2026-09-15 02:19:06.568	2026-09-15 02:19:06.568	\N	80665ddd-74c4-48f7-91d0-975366c42f9a	\N	\N
8a24afc0-d165-4558-81c5-023a64e1bd82	Sulochana Gautam	sulochanagautam20@gmail.com	9707605352	sulochanagautam	$2b$10$C8c4BnYhpQIjCsLtHA.yFeam7rxYgUJik8TDIkkmoDNwSowcXVybq	\N	student	t	2026-09-15 02:19:06.723	2026-09-15 02:19:06.723	\N	80665ddd-74c4-48f7-91d0-975366c42f9a	\N	\N
180a2635-6a80-47d9-9be1-063f2cdbed9a	Salina Poudel	salinapoudel473@gmail.com	9707612819	salinapoudel	$2b$10$1tTBsWQ0SBpUvkgW8ciTHOXQfFZFTih7SF7y5r1EiECCWFjeg5i96	\N	student	t	2026-09-15 02:19:06.874	2026-09-15 02:19:06.874	\N	80665ddd-74c4-48f7-91d0-975366c42f9a	\N	\N
452d75a3-7dfe-4320-879c-a9f59b29d985	Nabina Ghising	Nabinaghising0228@gmail.com	9814346080	nabinaghising	$2b$10$M84RjaEh.ah/sI9pdRNZS.F7OWi9e0c/UBlzubHfV1S9B3WEb2xca	\N	student	t	2026-09-15 02:19:07.018	2026-09-15 02:19:07.018	\N	80665ddd-74c4-48f7-91d0-975366c42f9a	\N	\N
338c65ee-6285-4d9b-bbdb-5de35b3caa9f	Khusi Mangmu	khushiimangmu@gmail.com	9809716341	khusimangmu	$2b$10$GIxYnlkO6Z4g5URg6M6OJuREA1Gl2Z3NjDV3re8BXPXcOYxFDaX2q	\N	student	t	2026-09-15 02:19:07.176	2026-09-15 02:19:07.176	\N	80665ddd-74c4-48f7-91d0-975366c42f9a	\N	\N
ef35896b-50d7-4972-a1c4-8d64add79979	Nilam Subedi	nilam33nilam@gmail.com	9762366729	nilamsubedi	$2b$10$Nap/bCyxBhVgvIY9AwJW3uTGjnzK2NUu0RnoM1Co07YB0Ng/dszYm	\N	student	t	2026-09-15 02:19:07.322	2026-09-15 02:19:07.322	\N	80665ddd-74c4-48f7-91d0-975366c42f9a	\N	\N
c1d01796-1f10-4efb-ae27-2f6681429643	Salma Bharati	bharatisalma14@gmail.com	9823928577	salmabharati	$2b$10$seXifn6.6jRSVq1LwVC7j.iKsk/wvZhxV8isNRHcEh6kx9HOLOIBi	\N	student	t	2026-09-15 02:19:07.468	2026-09-15 02:19:07.468	\N	80665ddd-74c4-48f7-91d0-975366c42f9a	\N	\N
d8fa3427-27bb-46be-ade9-bc33a8b166f1	Ranjal Gurung	grgranjan918@gmail.com	9716343213	ranjalgurung	$2b$10$ctd17/jeTj.qARetMAbhNu8.ZnAU.WTMrYpY1tAeta.UDY7OFTuPm	\N	student	t	2026-09-15 02:19:07.618	2026-09-15 02:19:07.618	\N	80665ddd-74c4-48f7-91d0-975366c42f9a	\N	\N
8dc64604-7b2b-425e-bf8a-30959d476012	Pritika Bhandari	Pritikabhandari856@gmail.com	9824916727	pritikabhandari	$2b$10$JJdJge/wmETm2YKA284exuVGXjDjnYt71FZqzrtg4GqI.mpIGIGn.	\N	student	t	2026-09-15 02:19:07.786	2026-09-15 02:19:07.786	\N	80665ddd-74c4-48f7-91d0-975366c42f9a	\N	\N
0f234e74-bec2-49f8-9d58-86f1d832a679	Krity Kadariya	kritykadariya@gmail.com	9817925590	kritykadariya	$2b$10$PaWUjrMYhPnw1NeQsL1Kzectw6kvsW1sN83lAqDvHuKY1dG78Z4di	\N	student	t	2026-09-15 02:19:07.994	2026-09-15 02:19:07.994	\N	80665ddd-74c4-48f7-91d0-975366c42f9a	\N	\N
b7b53f05-0ba8-4612-bb3e-3fdfa01ade8f	Prakriti Rai	raiprakriti081@gmail.com	9768659327	prakritirai	$2b$10$.9KIzPu4sWv5p4l1n7I6NOE4ZV6SmRdaft4L/SlRyG4VcZAvuBMPC	\N	student	t	2026-09-15 02:19:08.148	2026-09-15 02:19:08.148	\N	80665ddd-74c4-48f7-91d0-975366c42f9a	\N	\N
ffa7de76-95a5-438a-ae5c-8cb45013c95a	NILIMA BHANDARI	kumaribhandari410@gmail.com	9802481351	nilimabhandari	$2b$10$z.44AZz1tbN4trdgpqjRMuV7la4hLZXduuKpp3drCt8FKqfjCFcNW	\N	student	t	2026-09-15 02:19:08.309	2026-09-15 02:19:08.309	\N	80665ddd-74c4-48f7-91d0-975366c42f9a	\N	\N
3e8aa7af-4551-439c-8988-51ce8899bb6c	Soni Begam	\N	9709205760	sonibegam	$2b$10$IkjV3Ay/RVBicpOM.2J2pOHHmx.T3rpi10VrIQ/zFheBb6XKI0Yue	\N	student	t	2026-09-15 02:19:08.475	2026-09-15 02:19:08.475	\N	80665ddd-74c4-48f7-91d0-975366c42f9a	\N	\N
2ad8724f-37fb-4a45-ba0c-bf9288c8b28c	Samjhana Ingnam	\N	9763712388	samjhanaingnam	$2b$10$0EKHb4SyhjRj2qSeXMD//e8ohl5smtlr4ezD4NvFWiat4KPwVv2IG	\N	student	t	2026-09-15 02:19:08.635	2026-09-15 02:19:08.635	\N	80665ddd-74c4-48f7-91d0-975366c42f9a	\N	\N
400d855e-fc6c-41de-9453-b529c755e9ff	Dikshya Rajbanshi	\N	9826904036	dikshyarajbanshi	$2b$10$nbaq81jXihYB.Wq8ClgpDuuvgMpzSXClwz.DXqLDcCyascOgLRT3e	\N	student	t	2026-09-15 02:19:08.784	2026-09-15 02:19:08.784	\N	80665ddd-74c4-48f7-91d0-975366c42f9a	\N	\N
65e5e7cd-839d-453d-8112-d5fdfc518330	Nirjala Silwal	nirjalasilwal123@gmail.com	9862777594	nirjalasilwal	$2b$10$FPSlQUWs0VuilxHG6xKVKeZLbm28JBx5oHOpbWv/KKDHCOqExoMS.	\N	student	t	2026-09-15 02:19:08.934	2026-09-15 02:19:08.934	\N	80665ddd-74c4-48f7-91d0-975366c42f9a	\N	\N
83c5bab1-f55f-4325-ac15-972a5e301c53	Krishala Sauden	krishalasauden1234@gmail.com	9826904930	krishalasauden	$2b$10$.4wi6k754jPimL84d/Zr2.1XxJp8KBGyaPN5KXSZTgkwpXBgo6ApS	\N	student	t	2026-09-15 02:19:09.097	2026-09-15 02:19:09.097	\N	80665ddd-74c4-48f7-91d0-975366c42f9a	\N	\N
583c255f-b2c1-40d9-8905-8b536777e905	Subhadra Khatiwada	subhadrakhatiwada12@gmail.com	9842108891	subhadrakhatiwada	$2b$10$cguKWo7IvoJyto6tLil/5uxnUi4z.kRM50hDGfFxS9QFiUkTBKj6q	\N	student	t	2026-09-15 02:19:09.251	2026-09-15 02:19:09.251	\N	80665ddd-74c4-48f7-91d0-975366c42f9a	\N	\N
7d4184ed-56d3-4f54-be8d-bbfcb0f8bff7	Mamata Gajmer	\N	9817090275	mamatagajmer	$2b$10$V3hbcW7V/3/c20iZTqHIlueKYBSCXOFQnoQp/ONP3jl5yUxpysNa.	\N	student	t	2026-09-15 02:19:09.407	2026-09-15 02:19:09.407	\N	80665ddd-74c4-48f7-91d0-975366c42f9a	\N	\N
34068999-7e91-48e5-a7e7-5dcf681a353b	Liza Chaidhary	chyl52965@gmail.com	9804195880	lizachaidhary	$2b$10$NiccQz/7vw4AJQR5Ubx5H.GopHjGWYHyv2tfD2oBNX2A1MoYeomJ2	\N	student	t	2026-09-15 02:19:09.568	2026-09-15 02:19:09.568	\N	80665ddd-74c4-48f7-91d0-975366c42f9a	\N	\N
893b00da-10d6-4ae2-91a1-69023d01dcc8	Minakshi Bhattarai	bhattaraiminakshi4@gmail.com	9712927669	minakshibhattarai	$2b$10$L1GnkzHHBCu2bS.nYbBNce5sExrcAuxI39VMElRFCp2y.6BsGLQ3a	\N	student	t	2026-09-15 02:19:09.725	2026-09-15 02:19:09.725	\N	80665ddd-74c4-48f7-91d0-975366c42f9a	\N	\N
3332a340-82ca-42fb-ad8e-c10cca5e65dc	Rupak Kumar Shah	saharupak63@gmail.com	9814050255	rupakkumarshah	$2b$10$OK7cnTu1ypE9WwuR13dWb.kAlOYvdThsqmnJHvw1vz6a2gARznswu	\N	student	t	2026-09-15 02:19:09.876	2026-09-15 02:19:09.876	\N	80665ddd-74c4-48f7-91d0-975366c42f9a	\N	\N
74a12888-81df-46f1-8a2a-d244aff5bb9e	Aarambha Prasai	prasaiaarambha777@gmail.com	9708792121	aarambhaprasai	$2b$10$Y2O16/YmV.lrPm5vXgWy6Ort.6wk5TPUbzwthRuMtlP0sREFdBHA6	\N	student	t	2026-09-15 02:19:10.042	2026-09-15 02:19:10.042	\N	80665ddd-74c4-48f7-91d0-975366c42f9a	\N	\N
c3b10712-d84a-496f-8833-3d3539ae7f01	dharan	nepal@gmail.com	98765434567	dharan	$2b$10$UQNFY8y76kGNvFLkEiMl3uK4o9XJkxA4AJxTeUVH1v2Xg4NZW.1T6	asdfghgfdsa	teacher	t	2026-09-17 09:22:04.153	2026-09-17 09:22:09.633	\N	80665ddd-74c4-48f7-91d0-975366c42f9a	\N	2026-09-17 09:22:09.633
9bcbbe3e-26fe-4f81-9a90-b95838e6d7cf	Rosika Rai	binur0901@gmail.com	9703294202	rosikarai	$2b$10$7aII6sHwmJVQ.lpfCt13n.mrqGutzrCBpIunzrJD5DFbdOK6tyxcy	\N	student	t	2026-09-18 01:09:08.9	2026-09-18 01:17:06.84	\N	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	\N	\N
04122ece-cc10-4d29-ace1-34c166ae56eb	Prerana Kambang	prenakambang@gmail.com	9706476352	preranakambang	$2b$10$9/1TO5kVzYpHGPv2wRm3neskuJQuhm28AcLFSSdJ4ksnwqBiqn3pK	\N	student	t	2026-09-20 02:14:12.865	2026-09-20 02:19:49.271	\N	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	\N	\N
65b7375b-c83f-475a-9eaa-2a2e2d020550	Ashna Budathoki	alinalimbu638@gmail.com	9817973799	ashnabudathoki	$2b$10$9iIoRvLlcmZdNH/BNQwmsu0NgKjTHB9CyCc1HQTMgo/ZcaqaCUSo.	\N	student	t	2026-09-21 07:17:06.55	2026-09-21 07:20:24.887	\N	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	\N	\N
f84e365b-d460-4ef3-8921-22c3e85846e2	KANCHAN ADHIKARI	\N	9824947976	kanchanadhikari	$2b$10$ysDZrg6Krgzgp1dMr066LOixW0onTAZ9CmagQ5OGgwiDhXgcgwICu	\N	student	t	2026-09-15 02:20:58.888	2026-09-17 08:30:31.22	\N	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	\N	2026-09-17 08:30:31.22
bf408942-6e2c-43a7-8097-bc6957481b6c	Lila Rajbanshi	lilarajbanshi2000@gmail.com	9816058565	lilarajbanshi	$2b$10$Y3XQqjPvDEQA24kCFHAF0uE54T5exaPA5tbnC4uuoKEQ/AI1jaTB.	\N	student	t	2026-09-18 01:10:49.454	2026-09-18 01:15:03.105	\N	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	\N	\N
f3cff09a-b68c-4659-b0d1-c9f2d0bb83dd	Junisha limbu	junishalimbu80@gmail.com	9815027912	junishalimbu	$2b$10$Q2MmtlZc9tb8cbifmnxHn.YBvP50ImhMlWNjJ2tZMo6tlhDmOQ1cW	\N	student	t	2026-09-20 02:15:46.727	2026-09-20 02:19:21.047	\N	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	\N	\N
f24db624-91db-4463-b24e-6234b0bb3928	nepal	nepal12@gmail.com	98765678934	nepal	$2b$10$QoxjAUepzhjDNGg65GO7nuWmUSumPjAu88od2MdnKZ5MIFDvXDzrO	assssssssssssss	teacher	t	2026-09-17 09:23:03.474	2026-09-21 06:16:08.856	\N	80665ddd-74c4-48f7-91d0-975366c42f9a	\N	2026-09-21 06:15:46.273
ea12e5b0-a8e8-4788-af39-d76443cd1493	Geya Nath Neupane	geyanathneupane@gmail.com	9842292136	geyanathneupane	$2b$10$hCZM9FS7G5xeNchaiPGkMOLCLToX1wMhKts8pxZMl6yogQDV0CYGW	Kachankawal, Jhapa	teacher	t	2026-09-17 02:33:44.271	2026-09-23 01:46:39.787	\N	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	\N	2026-09-23 01:46:39.785
6de8d651-28b6-434e-a6ff-38f44a10be84	Lucky Rajbanshi	rajbanshilucky98@gmail.com	9714534011	luckyrajbanshi	$2b$10$OItQcSBHwDavZGGlsLM6KOuPNCH0qX.pMQpkuawphqUofWCtEVMz6	\N	student	t	2026-09-15 02:20:59.487	2026-09-17 08:30:31.22	\N	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	\N	2026-09-17 08:30:31.22
9f13f2a1-655e-4366-ab5e-4b63aa4b36f6	MADHU KUMARI SAH	madhushah981120@gmail.com	9706298852	madhukumarisah	$2b$10$3kDw3dKJ7lfkpF3rD74d6OncJ.bvsZPNjkoLVnzhssvlmTQWEkuf.	\N	student	t	2026-09-15 02:20:59.647	2026-09-17 08:30:31.22	\N	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	\N	2026-09-17 08:30:31.22
08013bd2-11cf-4005-8f40-dda7617533f7	MANJUNA KUMARI RAJBANSHI	manjunakumariraj@gmail.com	9804966529	manjunakumarirajbans	$2b$10$Hs5oCUtK3.dSRs9HQ21VVOKpnhwULMYwfTY07.rgBDoi1eEWHC00O	\N	student	t	2026-09-15 02:20:59.791	2026-09-17 08:30:31.22	\N	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	\N	2026-09-17 08:30:31.22
7e9e2764-e1bb-44de-8a6e-28889bd41c1c	MUNNA LAHERI	munnalaheri122@gmail.com	9860528463	munnalaheri	$2b$10$8qTKC79Jk9Te3SbP/pjVDOdg/XVFKnoQYGKd5ieBD9C2VAMKW9/NK	\N	student	t	2026-09-15 02:20:59.982	2026-09-17 08:30:31.22	\N	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	\N	2026-09-17 08:30:31.22
a604e063-768a-47cd-9715-44854b9beb08	Sakun Ingnam	limbusakuningnam@gmail.com	9761361015	sakuningnam	$2b$10$a2ZQSQM0uVf5B.Co71zeKOL//MfsBLjUhHIFAVC.UR/JZ24mi0ba2	\N	student	t	2026-09-15 02:21:08.299	2026-09-17 08:38:57.855	\N	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	\N	2026-09-17 08:38:57.855
3f9f6f37-1612-41fc-ae80-c9fd00fe39b8	Abinash Karki	abinashkarki87654@gmail.com	9707115419	abinashkarki	$2b$10$o1i/KoVFIaIVhlaCrNJwee1JKSoj9.becHL.9RIsK0GKBDD452YCS	\N	student	t	2026-09-15 02:21:08.459	2026-09-17 08:38:57.855	\N	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	\N	2026-09-17 08:38:57.855
ea2a9531-67c5-46f7-a61a-30afda34c789	Hem kumari Rajbanshi	\N	9702617329	hemkumarirajbanshi	$2b$10$Jj9QhJkQSQDlF3Yf3IGJ1.K5NNWzcDHZopLvmJIt4pV4ygxAIxA7.	\N	student	t	2026-09-15 02:21:08.643	2026-09-17 08:38:57.855	\N	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	\N	2026-09-17 08:38:57.855
f11b4d90-97d1-4833-b30f-bc5293f3566a	Raksha gurung	anupg422@gmail.com	9860738463	rakshagurung	$2b$10$gcVB.417Id04qMz2.PM/cO49IfO/U5uQ23pkshmn2mX2a/zQMjE.G	\N	student	t	2026-09-18 01:12:05.172	2026-09-18 01:16:54.614	\N	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	\N	\N
aa65c443-27cf-4ba7-aa7b-b56499299a2a	Alina Limbu	alinalimbu2082@gmail.com	9764450434	alinalimbu	$2b$10$0CGVWmy1pXZ/wvo1xhTcTO/ykSAEESvtjVzOcjIfT3qjAzYqNb85.	\N	student	t	2026-09-20 02:17:25.282	2026-09-20 02:18:46.615	\N	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	\N	\N
a19d1bd7-7c19-4afc-b1d1-4a233b061e07	Aasika rai	newsunneupane@gmail.com	9707119030	aasikarai	$2b$10$ZOvtumDDdfKBj1KF75IdBupQIiEFM2TK88aQVRKjOWjZfTc4toa4S	arjundhara-10,jhapa	student	t	2026-09-15 02:19:02.829	2026-09-21 06:04:16.597	\N	80665ddd-74c4-48f7-91d0-975366c42f9a	\N	2026-09-17 07:36:42.464
b59223fc-62bc-455a-88ca-a58c7d25b374	sacar adhikari	newsunneupane134@gmail.com	1231231234	sacaradhikari	$2b$10$NczE9EdVRzF.C9iYzHFP6..hFdt6Ucl.h2sRLG26nwPpJ4/QnKckm	arjundhara-10,jhapa	student	f	2026-09-24 07:46:31.138	2026-09-24 07:46:31.138	\N	80665ddd-74c4-48f7-91d0-975366c42f9a	\N	\N
304a6ec9-a679-426a-921e-c42b18ba4948	Diyalicha Lingden	diyalicha09@gmail.com	9714083190	diyalichalingden	$2b$10$fUiQngwgBe8YhEuA9oEHROq3.BpR8S6DB4woOvHk.9ulxwNg0/4e2	\N	student	t	2026-09-15 02:21:04.111	2026-09-17 08:06:21.896	\N	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	\N	2026-09-17 08:06:21.896
2ac88102-b986-4036-a45b-b74c9fb6341e	Umang Gurung	ruchigrg31@gmail.com	9714534196	umanggurung	$2b$10$MgF2KvK4NB/7Wnq3F1T1out0pXOpqJAncWUQmrVjZGW4bUnBNnm.W	\N	student	t	2026-09-15 02:21:08.817	2026-09-17 08:38:57.855	\N	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	\N	2026-09-17 08:38:57.855
8353ae3b-56c8-42c9-8e65-294f1d13b5cf	Shivam Pandey	cvampandey2000@gmail.com	9860903728	shivampandey	$2b$10$G4.Kmzcf0iix8uuuzdC.Ku19hpMn91ebIcAmSAlSC0MX/frMWK96.	Loharpatti-3, Mahottari	teacher	t	2026-09-15 02:34:32.806	2026-09-15 02:34:32.806	\N	80665ddd-74c4-48f7-91d0-975366c42f9a	\N	\N
822237cf-f049-471b-9ccd-0ede12f9981d	Hari Sharma	hari@example.com	9800000001	harisharma	$2b$10$3WJnFoymQ0bWIMkmQLXP4u0vLOEmg2RibFNLo8ls2Dl93XEFpO4ei	Kathmandu	teacher	t	2026-09-15 02:34:32.806	2026-09-17 09:20:48.082	\N	80665ddd-74c4-48f7-91d0-975366c42f9a	\N	2026-09-17 09:20:48.08
b45207c2-7c2c-4014-b09c-a8129886eaad	Puskar Niraula	puskarniraula33031@gmail.com	9842633031	principal	$2b$10$24Pj9RmJDy.lQuTjnRSFqeIyMLC518.yNekO6o1RdYqgOf4JJuGHq	Birtamode 1, Jhapa	principal	t	2026-09-14 11:06:39.644	2026-09-17 02:17:20.468	\N	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	\N	2026-09-17 02:17:20.467
7d08add2-3c37-4452-be4b-b3a9d7b018dc	Karina Rajbanshi	rajbanshimeharwati@gmail.com	9716339438	karinarajbanshi	$2b$10$ZmuduMCVk6y.upDd50KgUOU6MiHWv7ovCPZV9UlNa2dgeZrl1wLRi	\N	student	t	2026-09-18 00:59:43.357	2026-09-18 01:14:33.302	\N	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	\N	\N
b7a31242-85d4-47f7-aa61-72787b0b0139	Barsha Yadav	yadavkalu7896@gmail.com	9713947328	barshayadav	$2b$10$veNgHWjAkyaeqvfhooKnUuhSSsfxCYqdy0hrQEAheCpk9rIv/3My2	\N	student	t	2026-09-20 01:47:28.783	2026-09-20 01:52:07.632	\N	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	\N	2026-09-20 01:52:07.632
6f431a8f-c958-442a-97e6-dec09271b4cd	Naijal Gurung	naijalgurung@gmail.com	9767794129	naijalgurung	$2b$10$nfao3xxqFYnYoWPK1LIooeCT4rFmW4ycHNgDOZtrcrhqgcWyIYfq6	\N	student	t	2026-09-21 06:59:09.897	2026-09-21 07:04:59.999	\N	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	\N	\N
38ab0277-447f-48dd-82bb-642c97cfe29f	Hridayaraj Sangroula	hridayarajsangroula@gmail.com	9804909479	hridayarajsangroula	$2b$10$e4OtKWUAt1i.29x4JjZSZebs.Ng5KlOgm3G7atOgEI109oHbUD0mC	Kankai-3, Jhapa	teacher	t	2026-09-15 02:34:32.806	2026-09-15 02:34:32.806	\N	80665ddd-74c4-48f7-91d0-975366c42f9a	\N	\N
e728f0d9-beb4-4a10-af72-410a33ec741b	Jitendra Kumar jha	j.jha11@yahoo.com	9855040692	jitendrakumarjha	$2b$10$XitH88/vdOVe5ODSf1mhne.yPNyBqF6U.A428lZ/fpwpFFamfSdfG	Birtamode-3, Jhapa	teacher	t	2026-09-15 02:34:32.806	2026-09-15 02:34:32.806	\N	80665ddd-74c4-48f7-91d0-975366c42f9a	\N	\N
1c523764-a9af-4a38-895a-1288c4007247	Soni Shrestha	soni.shresthabimali@gmail.com	9742919418	sonishrestha	$2b$10$jg/eyWGPURrjxmkwLzFm.O7q.8NvPlGciDeSDp3sbY7wXVfMRShVS	Birtamod-3, Jhapa	teacher	t	2026-09-15 02:34:32.806	2026-09-15 02:34:32.806	\N	80665ddd-74c4-48f7-91d0-975366c42f9a	\N	\N
05ff0e71-dc8a-41c3-b19f-38f0b2aead21	Ganesh Guragain	ganeshguragain2025@gmail.com	9842629544	ganeshguragain	$2b$10$ep7aEb531YGnC79GprhIv.NFPrGSvgBgK3mfFxOBmGn2yqBHJHp9.	Birtamod-5, Jhapa	teacher	t	2026-09-15 02:34:32.806	2026-09-15 02:34:32.806	\N	80665ddd-74c4-48f7-91d0-975366c42f9a	\N	\N
7896d2b2-b00e-4a7d-a344-3026f57d5624	Komal Prasad Luitel	komalprasadluitel06@gmail.com	9862684620	komalprasadluitel	$2b$10$i2vH2JSmTbLUb.3fMJni9Ot9C82VO18quhU0QXbLnZ6OZFEnqf2Em	Birtamod-2, Jhapa	teacher	t	2026-09-15 02:34:32.806	2026-09-15 02:34:32.806	\N	80665ddd-74c4-48f7-91d0-975366c42f9a	\N	\N
adedfb50-3787-47d5-b578-d721e57f4017	Aniket Keshari	aniketkeshari1999@gmail.com	9845894219	aniketkeshari	$2b$10$141lCfmLERkgDQ9MhYPCRuodddHHiZJAC8KYKf7o4uZZNC35pt9GW	\N	teacher	t	2026-09-15 02:34:32.806	2026-09-15 02:34:32.806	\N	80665ddd-74c4-48f7-91d0-975366c42f9a	\N	\N
c7140f0a-58bc-4570-aad6-7a06131ae078	Kamal Khatiwada	kamalkh77@gmail.com	9855045708	kamalkhatiwada	$2b$10$lqxHP2tgL9RwRaGPRLiFh.jUnV1NkNlqKq79sNXMQ2OhYmaVCj5DC	Arjundhara-10, Jhapa	teacher	t	2026-09-15 02:34:32.806	2026-09-15 02:34:32.806	\N	80665ddd-74c4-48f7-91d0-975366c42f9a	\N	\N
7b54a347-d740-4478-9ad1-f1d8099700df	Hridayaraj Sangroula	hridayarajsangroula@gmail.com	9804909479	hridayarajsangroula	$2b$10$eEsEI0/mwyAfk36C5bHrmuttUbIHHLqpuzwtU.7/HtimoAd6YLISG	Kankai-3, Jhapa	teacher	t	2026-09-15 02:35:07.085	2026-09-17 09:58:29.666	\N	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	\N	2026-09-17 09:58:29.666
59203d14-ec7e-41cb-8ca6-b57962187e33	Shivam Pandey	cvampandey2000@gmail.com	9860903728	shivampandey	$2b$10$l.KnkaK.U04w4QxCf.kFA.qfuoyJFFg8kOqtLeqZYqQfCTonwTwFq	Loharpatti-3, Mahottari	teacher	t	2026-09-15 02:35:07.085	2026-09-15 02:35:07.085	\N	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	\N	\N
53889449-e8be-4a40-b1ac-7fb137aa66cf	Jitendra Kumar jha	j.jha11@yahoo.com	9855040692	jitendrakumarjha	$2b$10$2H4AsiTfAH8fPCGdgzdnA.k4YR4J28YsvriuiVhdbPIUuTuW/7U8W	Birtamode-3, Jhapa	teacher	t	2026-09-15 02:35:07.085	2026-09-15 02:35:07.085	\N	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	\N	\N
06249127-a417-46e3-9c69-9ce3c09395e3	Komal Prasad Luitel	komalprasadluitel06@gmail.com	9862684620	komalprasadluitel	$2b$10$DFOmUCoZEkQAosOJb54gD.0OpHOrQhSEcVrOZbengR7AIpl4NWtmi	Birtamod-2, Jhapa	teacher	t	2026-09-15 02:35:07.085	2026-09-15 02:35:07.085	\N	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	\N	\N
a35843bf-877b-4bde-a902-69e1b7cba9df	Ganesh Guragain	ganeshguragain2025@gmail.com	9842629544	ganeshguragain	$2b$10$0DPm1H.AKIeHR.X9yeS5DeLLw8yttk95iyhbE8lToZJQGYryJzE1e	Birtamod-5, Jhapa	accountant	t	2026-09-15 02:35:07.085	2026-09-15 02:35:40.317	\N	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	\N	\N
96c36493-8e0d-4fff-b11a-6a8c2f63266e	Kiran Niraula	kiran.niraulaa@gmail.com	9801421410	kiranniraula	$2b$10$qm6XnR.syk0.prdUCRGVBuk4.ykFvW.XLOR6eU8HegkJca7kd3JDm	Birtamode 2, Jhapa	coordinator	t	2026-09-15 02:27:04.166	2026-09-15 03:06:40.214	\N	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	\N	\N
3fd38b2d-901f-4fac-840a-823c5db4c89c	Maniraj Baral	manirajbaral451@gmail.com	9844648632	manirajbaral	Mani@123	Arjundhara 4, Jhapa	librarian	t	2026-09-16 06:51:41.304	2026-09-16 06:51:41.304	\N	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	\N	\N
ad4a69b0-f9c9-4b2f-9f8c-be2771fc13f9	Durga Prasad Uprety	uprety.durgapd@gmail.com	9842628785	durgaprasaduprety	Durga@123	Birtamod 5, Jhapa	director	t	2026-09-16 06:55:34.539	2026-09-16 06:55:34.539	\N	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	\N	\N
5e2fd407-0bed-4a63-9d15-bfec738655bd	Aasika rai	aasikarai375@gmail.com	9707119030	aasikarai	$2b$10$vzP7Viv2rzCQ5Su5jNmYZumOHAutQjnxybDZGLJu.8F/vKPkC5wgG	\N	student	t	2026-09-15 02:21:05.512	2026-09-17 08:06:21.896	\N	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	\N	2026-09-17 08:06:21.896
57597939-79d2-41be-a874-9d790e69a7cc	Soni Shrestha	soni.shresthabimali@gmail.com	9742919418	sonishrestha	$2b$10$gSlQFtkSPYs6Ze/HEaCZme/9x8jtp45oGE8BKjoWDEpin5C8dxaZ2	Birtamod-3, Jhapa	teacher	t	2026-09-15 02:35:07.085	2026-09-15 17:25:30.431	\N	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	\N	2026-09-15 17:25:30.429
a5a77e93-e7a8-4d26-a16f-77225f7e413e	Kamal Khatiwada	kamalkh77@gmail.com	9855045708	kamalkhatiwada	$2b$10$qqioote5wNbR.cST9ovy/uMER4MPqJEIuzs560rIg9Ug2W8mwKDQC	Arjundhara-10, Jhapa	teacher	t	2026-09-15 02:35:07.085	2026-09-16 04:33:41.848	\N	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	\N	2026-09-16 04:33:41.847
66430627-c002-4a5f-b063-02dfc1790cd0	Nabin Kishor Bimali	bimalinawin@gmail.com	9851005771	nabinkishorbimali	Nabin@123	Birtamod, Jhapa	teacher	t	2026-09-16 06:47:35.254	2026-09-16 06:47:35.254	\N	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	\N	\N
97c5c617-7c35-4225-92fd-92e34441a9c1	Aniket Keshari	aniketkeshari1999@gmail.com	9845894219	aniketkeshari	$2b$10$YO/56hi1FYfntnzgMOseFutLW2MgDgPjJ02uZjT.ErPknrS9MYSe6	\N	teacher	t	2026-09-15 02:35:07.085	2026-09-16 08:52:09.479	\N	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	\N	2026-09-16 08:52:09.478
16a39e45-0f61-4144-ba80-0e3cb3db751e	Utsav Bhattarai	nxhettry2004@gmail.com	9852655907	kreemp	$2b$10$RhCOvDP7MqPGPGVPQ1XgK.s5fGbB4LsFu9TAMLgyfZss5mdNIyP3K	Mahendra Highway	principal	t	2026-09-08 11:56:40.15	2026-09-15 17:13:52.922	\N	80665ddd-74c4-48f7-91d0-975366c42f9a	\N	2026-09-17 07:31:45.362
3af96716-5e45-4740-be9e-51b5ee5db2e0	Jharna Dhakal	jharnadhakal07@gmail.com	9827182337	jharnadhakal	$2b$10$FksrvyzlLOYwBD9TYr9eI.3EtLj.3xXJha0YKyDwgJvKV0O3QrWoG	\N	student	t	2026-09-15 02:19:00.767	2026-09-17 07:36:42.464	\N	80665ddd-74c4-48f7-91d0-975366c42f9a	\N	2026-09-17 07:36:42.464
a56f04a6-5b65-4254-9bef-dfea80be8f3b	Prajita katuwal	prajitakatuwal068@gmail.com	9716783471	prajitakatuwal	$2b$10$LBGscxH6c/XFu85wjfIsH.naAZrCi3biJ4nAhzI5hbgPU7zHn4c8K	\N	student	t	2026-09-15 02:19:00.915	2026-09-17 07:36:42.464	\N	80665ddd-74c4-48f7-91d0-975366c42f9a	\N	2026-09-17 07:36:42.464
62a84a92-0836-4870-a1e0-c6f7c2373fb9	Rosdul Sekh	rosdulsekh981697@gmail.com	9816974163	rosdulsekh	$2b$10$YaHnWMxl5li/LwGN4FQTnenlVuQcSFjSu8Ij8J4hQYLmu34p.AxXi	\N	student	t	2026-09-15 02:19:01.066	2026-09-17 07:36:42.464	\N	80665ddd-74c4-48f7-91d0-975366c42f9a	\N	2026-09-17 07:36:42.464
4a707335-eba3-4810-ab00-a3b62951dd45	Indira chapagain	Indiracgn466@gmail.com	9842152127	indirachapagain	$2b$10$gJHU8LnpulYUclE1Y4Fqzet7lJIdK6lvXL5Kn19a1/yrvkNOOBuXu	\N	student	t	2026-09-15 02:19:01.23	2026-09-17 07:36:42.464	\N	80665ddd-74c4-48f7-91d0-975366c42f9a	\N	2026-09-17 07:36:42.464
53f4a3a4-c8c7-4199-9631-ca5ad20afa7b	Prapti Sawa	hastabdrsawa@gmail.com	9743842142	praptisawa	$2b$10$Et07.rb6bQ7W17cp9oaWLuqEdfohSxg4Xdlr/w8JgzeeeL0xD.OmG	\N	student	t	2026-09-18 01:02:56.069	2026-09-18 01:16:38.378	\N	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	\N	\N
23ed6525-d105-481e-9b61-72602fa64330	Sanju Kumari Chaudhary	sanjuchaudharii88@gmail.com	9827904642	sanjukumarichaudha	$2b$10$KEmX8E2nnA2Zaq3VpxCpAuL8ZmIl5aoshPMs3hc9WymYnF6ZU1NZi	\N	student	t	2026-09-20 01:56:46.215	2026-09-20 02:19:36.832	\N	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	\N	\N
46c819df-f5e5-4582-bdc6-d42acea955be	Diyalicha Lingden	diyalicha09@gmail.com	9714083190	diyalichalingden	$2b$10$/nmWkRQuLmVGOpxlkhp6q.Up594t0Vq.jpA7/qwOJIBKD/MHtilJm	\N	student	t	2026-09-15 02:19:01.379	2026-09-17 07:36:42.464	\N	80665ddd-74c4-48f7-91d0-975366c42f9a	\N	2026-09-17 07:36:42.464
72a70d8e-cbc7-489d-85d8-4342d88382e2	Srijana pradhan	Pradhansrijana894@gmail.com	9744320280	srijanapradhan	$2b$10$UeuuHO8e4md3r2NLrhqL9eaHNSBMjHEbNRzE6Tb/l5cdAjIzaHIzC	\N	student	t	2026-09-15 02:19:01.534	2026-09-17 07:36:42.464	\N	80665ddd-74c4-48f7-91d0-975366c42f9a	\N	2026-09-17 07:36:42.464
ca9a1905-0940-499c-a605-402727e4d8f8	Rhytham pokhrel	rhytham2068@icloud.com	9716169675	rhythampokhrel	$2b$10$D3yybvaPEdaJxTGJ5TOqW.eTPHGLEuXApTj/xSrBaSLJyKt1rpWxa	\N	student	t	2026-09-15 02:19:01.692	2026-09-17 07:36:42.464	\N	80665ddd-74c4-48f7-91d0-975366c42f9a	\N	2026-09-17 07:36:42.464
24b26ebd-8e74-4230-845b-3385c0088165	Sariful Hak	sarifuleslam78@gmail.com	9825913634	sarifulhak	$2b$10$yBJ03ZmX50mLs3oOGo0Khej7nTUNQfM.o59MG3wA6amX.6ulGed42	\N	student	t	2026-09-15 02:19:01.871	2026-09-17 07:36:42.464	\N	80665ddd-74c4-48f7-91d0-975366c42f9a	\N	2026-09-17 07:36:42.464
aca439a7-1160-4c6d-a16f-07e7a42f3c41	Ichchhinghang Mabo	ichchhinghang@icloud.com	9706027621	ichchhinghangmabo	$2b$10$vmWk1AasvZ8x5yIhjf58iOz.qmACNCeWEo9.ZOl25BjFDwE6cnaCa	\N	student	t	2026-09-15 02:19:02.048	2026-09-17 07:36:42.464	\N	80665ddd-74c4-48f7-91d0-975366c42f9a	\N	2026-09-17 07:36:42.464
b8934bbb-2fe3-4ec0-8650-075cb7afa3bc	Riku Bhattarai	bhattarairikku@gmail.com	9817969403	rikubhattarai	$2b$10$dS6Xhk8FFBn82a4SvKxSOu7YHaWAp7COSE1iWgiTjQj6gmp6bBo0O	\N	student	t	2026-09-15 02:19:02.213	2026-09-17 07:36:42.464	\N	80665ddd-74c4-48f7-91d0-975366c42f9a	\N	2026-09-17 07:36:42.464
1cb86c03-b060-44e6-ad78-a3c1b59f6b52	Dip Tshiring Lapcha	lapchatshiring@gmail.com	9768629352	diptshiringlapcha	$2b$10$rXR5jOP0JK/KYGLAnlpvZOWo2dJJGkE1rjQAK.7qhUBvJmjOJuDvi	\N	student	t	2026-09-15 02:19:02.366	2026-09-17 07:36:42.464	\N	80665ddd-74c4-48f7-91d0-975366c42f9a	\N	2026-09-17 07:36:42.464
b10f34ea-f58f-466c-9828-59d458f46f8c	Ramala khatiwada	prabhakhatiwadakhatiwada@gmail.com	9862681232	ramalakhatiwada	$2b$10$42E50J1h5d/l56vylQ/.jep2J6KZet/zPuQ0JFk4qSJfRzl11G/1C	\N	student	t	2026-09-15 02:19:02.523	2026-09-17 07:36:42.464	\N	80665ddd-74c4-48f7-91d0-975366c42f9a	\N	2026-09-17 07:36:42.464
60ad8d7a-7819-441a-8397-9b290dc57631	Khelbati rajbanshi	trisharajbanshi58@gmail.com	9716007410	khelbatirajbanshi	$2b$10$T3GEoxsblsUUCSj1dT0sAOLl6SckdWyVzdbIHCGml.cfwTrtmwA6e	\N	student	t	2026-09-15 02:19:02.682	2026-09-17 07:36:42.464	\N	80665ddd-74c4-48f7-91d0-975366c42f9a	\N	2026-09-17 07:36:42.464
4e43e759-5f81-4be1-ac3c-4372e811cb9e	Chhesang Tamang	chhesangt11@gmail.com	9824080552	chhesangtamang	$2b$10$h9iVoqSy8G/gpli/3ecmVuOXn8MFyEZcKbXu5AVj4TN3MpCVThxem	\N	student	t	2026-09-15 02:19:02.981	2026-09-17 07:36:42.464	\N	80665ddd-74c4-48f7-91d0-975366c42f9a	\N	2026-09-17 07:36:42.464
e46b74c6-95e6-4113-9378-95428902a7b4	Salina Budha	salinabudha09@gmail.com	9764719966	salinabudha	$2b$10$/ulrdmFX30Jb7ESZ62wGi.0ncXMxf2XTUL5pOFpzw0yPox2VPHtWW	\N	student	t	2026-09-15 02:19:03.136	2026-09-17 07:36:42.464	\N	80665ddd-74c4-48f7-91d0-975366c42f9a	\N	2026-09-17 07:36:42.464
a75dae93-04c6-4891-918b-c0f2e8bb3ffd	Iksa Limbu	ikshayounghanglimbu@gmail.com	9700166821	iksalimbu	$2b$10$UhSZiAnnFpIxFUKNsZ8Nhee6AJ7vKq6Lrzl7h/.gbHYTzrXZycXeW	\N	student	t	2026-09-15 02:19:03.299	2026-09-17 07:36:42.464	\N	80665ddd-74c4-48f7-91d0-975366c42f9a	\N	2026-09-17 07:36:42.464
5bb999c4-d663-4c55-ad3f-e86abbb033a4	Nabin Yadav	nabin45052@gmail.com	9701981925	nabinyadav	$2b$10$6nrA1V2yTbKFVFUQJyYYYehs28unnoTQTH1MS7JuubgFdjIwjNqR6	\N	student	t	2026-09-15 02:19:03.442	2026-09-17 07:36:42.464	\N	80665ddd-74c4-48f7-91d0-975366c42f9a	\N	2026-09-17 07:36:42.464
61c14687-6401-480d-9431-e574114159ff	Anjali Kumari shah	shahanjalishah0091@gmail.com	9822195175	anjalikumarishah	$2b$10$c//ULmGlo1uMZb3xHVRS3euin48wd0sPoQ0aVEjeCV9UH/Lmkz.fO	\N	student	t	2026-09-15 02:19:03.598	2026-09-17 07:36:42.464	\N	80665ddd-74c4-48f7-91d0-975366c42f9a	\N	2026-09-17 07:36:42.464
98f4d2f3-c4b6-4962-adf2-eb62778ebef2	Suwekshya oli	suwekshyaoli@gmail.com	9700168331	suwekshyaoli	$2b$10$w6hURXvifbEqvhrIS1oP4.m7E0CPh9Kl9Otsx7vX7Hq3rDk8r1fZu	\N	student	t	2026-09-15 02:19:03.757	2026-09-17 07:36:42.464	\N	80665ddd-74c4-48f7-91d0-975366c42f9a	\N	2026-09-17 07:36:42.464
9af9b249-3b96-482a-ac59-a0804a714f93	Manika Rajbanshi	manikarajbanshi520@gmail.com	9827992583	manikarajbanshi	$2b$10$dTYPUUvlucwkTW4h6P2IMeZHkaFTkMUVVNoqs9GsuFTmKOiMvhMk.	\N	student	t	2026-09-15 02:19:03.92	2026-09-17 07:36:42.464	\N	80665ddd-74c4-48f7-91d0-975366c42f9a	\N	2026-09-17 07:36:42.464
87846d1c-4ac6-4cf7-96c8-b7160e51243d	Apsana Gautam	apsanagautam600@gmail.com	9825930767	apsanagautam	$2b$10$Qo.2nraKJRFRmEqAScuHSOkJR1sREr.JF1lM3lsULmy0TDjF/aRfm	\N	student	t	2026-09-15 02:19:04.08	2026-09-17 07:36:42.464	\N	80665ddd-74c4-48f7-91d0-975366c42f9a	\N	2026-09-17 07:36:42.464
3172e1cc-1de1-41ac-830a-5f32890ab1c7	Yuna Gurung	\N	9768626047	yunagurung	$2b$10$h0lKrklf1fj/1qj4qWYK8u0.dQK4xdBojcIa8Gwy716cDX78LtP1q	\N	student	t	2026-09-15 02:19:04.252	2026-09-17 07:36:42.464	\N	80665ddd-74c4-48f7-91d0-975366c42f9a	\N	2026-09-17 07:36:42.464
c789c326-1d64-41e3-89a7-e4d65ba9fb28	Puja Thapa	puzathapa011@gmail.com	9764471081	pujathapa	$2b$10$GKSsK52cNZViIRYUhQ0.fuZ13CSTondtiVzm68Ug9JdmYYvCKJr46	\N	student	t	2026-09-15 02:19:04.406	2026-09-17 07:36:42.464	\N	80665ddd-74c4-48f7-91d0-975366c42f9a	\N	2026-09-17 07:36:42.464
2c85bda1-2fbe-42d3-9ad4-3184eedb07cd	Dipsu pandey	dipsupandey88@gmail.com	9701060618	dipsupandey	$2b$10$7MaTcpSB5lOdG6LjXZgIcu3ktI2w2D9StlcIHg3bKxOrVIfdEoFhC	\N	student	t	2026-09-15 02:19:04.561	2026-09-17 07:36:42.464	\N	80665ddd-74c4-48f7-91d0-975366c42f9a	\N	2026-09-17 07:36:42.464
2dbc26ce-2f3e-4814-9cdd-b3df1ae87405	YUNA CHEMJUNG	yunachemjong22@gmail.com	9819142139	yunachemjung	$2b$10$GQcHE0Ns0cf/EsihsdM7B.QuD1hgKqxt13Yeve9fhwMdAgRtZJmNO	\N	student	t	2026-09-15 02:19:04.704	2026-09-17 07:36:42.464	\N	80665ddd-74c4-48f7-91d0-975366c42f9a	\N	2026-09-17 07:36:42.464
231756cb-2eaa-4d02-9e48-2315c63d0e95	Rojina katuwal	katwaldipesh722@gmail.com	9741897127	rojinakatuwal	$2b$10$W8zTQycVtlWrL3xlXL/w4ussXFQafj0kjnBW8aVvBwPqN0HiJsVoK	\N	student	t	2026-09-15 02:19:04.853	2026-09-17 07:36:42.464	\N	80665ddd-74c4-48f7-91d0-975366c42f9a	\N	2026-09-17 07:36:42.464
e9ac7df3-7be2-4fdb-a0dd-63eca447b3ec	KHUSI KUMARI RAJBANSHI	krityrajbanshi989@gmail.com	9707117967	khusikumarirajbanshi	$2b$10$hLPGiATOVLlagKwnJ.y6L.GwPjD1tBk0FsPRyhiDEO/Yyk/gouAWS	\N	student	t	2026-09-15 02:19:05.013	2026-09-17 07:36:42.464	\N	80665ddd-74c4-48f7-91d0-975366c42f9a	\N	2026-09-17 07:36:42.464
024b3d94-2b0c-4db2-90a6-6589d59e6af5	Gayatri Kumari Ganesh	karishmaganesh600@gmail.com	9816039473	gayatrikumariganesh	$2b$10$F4beSrba37UuGNxV59WQxOLjyz4XI6Lf1ZP8zdPmIxQVn02RXGIje	\N	student	t	2026-09-15 02:19:05.172	2026-09-17 07:36:42.464	\N	80665ddd-74c4-48f7-91d0-975366c42f9a	\N	2026-09-17 07:36:42.464
037273b3-e062-4117-bcde-9f603c1d5862	Rojina Rajbanshi	rojinarajbanshi29@gmail.com	9824955719	rojinarajbanshi	$2b$10$OV9/NRGgB7DkLGv3w15pCutwxccbElu69IJjE3wJQJfyoVllbYdjC	\N	student	t	2026-09-15 02:19:05.333	2026-09-17 07:36:42.464	\N	80665ddd-74c4-48f7-91d0-975366c42f9a	\N	2026-09-17 07:36:42.464
87e5acc1-58b1-4e8b-b856-9e644c25045e	Palak kumari Yadav	palakydv9716@gmail.com	9716680145	palakkumariyadav	$2b$10$o.z5DSdumbirnNlJoi9EguB4/i/tqdycE9PeV/TF46FGez46aGrbO	\N	student	t	2026-09-15 02:19:05.485	2026-09-17 07:36:42.464	\N	80665ddd-74c4-48f7-91d0-975366c42f9a	\N	2026-09-17 07:36:42.464
07dd0ba3-aef3-4aa9-bb65-62639a5f9375	Jharna Dhakal	jharnadhakal07@gmail.com	9827182337	jharnadhakal	$2b$10$/yKEt1v7VMXbX/Zs4b5RcOBF/eyc07a1JmFNADCjWfxY8RxBf5WDG	\N	student	t	2026-09-15 02:21:03.521	2026-09-17 08:06:21.896	\N	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	\N	2026-09-17 08:06:21.896
04eb5192-11c6-46d4-a0c5-9f22a655ae67	Prajita katuwal	prajitakatuwal068@gmail.com	9716783471	prajitakatuwal	$2b$10$8PZDeL08d2D/orfAfT8tTOB1FUs.6OFTrC3iBvj4gIkk3PqtTjc2W	\N	student	t	2026-09-15 02:21:03.672	2026-09-17 08:06:21.896	\N	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	\N	2026-09-17 08:06:21.896
b3a66b89-ea6a-493a-8d9e-e1978af7aff8	Rosdul Sekh	rosdulsekh981697@gmail.com	9816974163	rosdulsekh	$2b$10$Wx1GRFovzasMhNELqbIGF.aGUaIBjZgPLA5QE3cKrbX2TACqLNxaW	\N	student	t	2026-09-15 02:21:03.816	2026-09-17 08:06:21.896	\N	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	\N	2026-09-17 08:06:21.896
ae09c44e-522b-4c4d-b86b-1524e4504197	Indira chapagain	Indiracgn466@gmail.com	9842152127	indirachapagain	$2b$10$B1QHUg9rQu5hrgzLn35/KuQpAyGbKONYBSGhIMZX3rsp/Xjg9ieDu	\N	student	t	2026-09-15 02:21:03.962	2026-09-17 08:06:21.896	\N	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	\N	2026-09-17 08:06:21.896
9b2d1c10-9879-467a-a692-ea0a3c4ad8ee	Srijana pradhan	Pradhansrijana894@gmail.com	9744320280	srijanapradhan	$2b$10$KWOsgOFg2YSXLbk2kZMhk.ljn1fOfOIChwvV906f7IqxzSQnt0cay	\N	student	t	2026-09-15 02:21:04.26	2026-09-17 08:06:21.896	\N	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	\N	2026-09-17 08:06:21.896
876be613-725a-4ea1-8f0d-90aa1277ace8	Rhytham pokhrel	rhytham2068@icloud.com	9716169675	rhythampokhrel	$2b$10$kGVV3il0GHg4oivD47SjDeGsYu6sd5XOmVNMmlZqABIBI3TmZkLmm	\N	student	t	2026-09-15 02:21:04.414	2026-09-17 08:06:21.896	\N	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	\N	2026-09-17 08:06:21.896
0e55e57b-8248-4d6a-b367-76cd4523cc0f	Sariful Hak	sarifuleslam78@gmail.com	9825913634	sarifulhak	$2b$10$w2fVxN.FDK.E9tkJk.Ua1OQS0cduLso0Ln9n2kE.P5jdtDSP.0nRC	\N	student	t	2026-09-15 02:21:04.57	2026-09-17 08:06:21.896	\N	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	\N	2026-09-17 08:06:21.896
d90ee3a5-88e0-40f2-97d1-da77dc4eb570	Ichchhinghang Mabo	ichchhinghang@icloud.com	9706027621	ichchhinghangmabo	$2b$10$Fz4f82DiszyO1Qmpi6zOj.1fNfa0UzqALscgCBPk2kOdPghDVcOF6	\N	student	t	2026-09-15 02:21:04.715	2026-09-17 08:06:21.896	\N	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	\N	2026-09-17 08:06:21.896
739635ab-1f9a-407f-8fee-576623d93fe2	Riku Bhattarai	bhattarairikku@gmail.com	9817969403	rikubhattarai	$2b$10$IgBQyTtLgQahFFnsKgF01uO/kAS3m1PuUIx/AqVD3lvW4TUM8gcq2	\N	student	t	2026-09-15 02:21:04.876	2026-09-17 08:06:21.896	\N	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	\N	2026-09-17 08:06:21.896
3b6e86d2-469e-48d0-ab06-a0668814d63f	Dip Tshiring Lapcha	lapchatshiring@gmail.com	9768629352	diptshiringlapcha	$2b$10$sFCK3B97Mgn6Rc0cfT7qV.dxtNplTPmFJ2dGiXD/vVvqBJJkgV5ee	\N	student	t	2026-09-15 02:21:05.026	2026-09-17 08:06:21.896	\N	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	\N	2026-09-17 08:06:21.896
4a4d6610-a6fd-4538-a5c5-f0b85bf0e7cf	Ramala khatiwada	prabhakhatiwadakhatiwada@gmail.com	9862681232	ramalakhatiwada	$2b$10$kWgByglQ/j5aNqRXM.6VEOKBKCP5weXWmzpP11DJNmqelo2IGJwei	\N	student	t	2026-09-15 02:21:05.178	2026-09-17 08:06:21.896	\N	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	\N	2026-09-17 08:06:21.896
bf6e93a1-0a2d-4b45-9256-b59a2d8d00c1	Khelbati rajbanshi	trisharajbanshi58@gmail.com	9716007410	khelbatirajbanshi	$2b$10$Zvc5H70T5lAWPfwlgEPwpu2mwl60yNW91wLPROtXYQqSq02DaTHbS	\N	student	t	2026-09-15 02:21:05.334	2026-09-17 08:06:21.896	\N	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	\N	2026-09-17 08:06:21.896
8dd778dc-7861-4f44-8db0-9be80c58d7d8	Chhesang Tamang	chhesangt11@gmail.com	9824080552	chhesangtamang	$2b$10$ewX1a98a2Quo1jwLQ1S8BuIFnc1sNQq.rNtISf0zZjPb6hCiR72j6	\N	student	t	2026-09-15 02:21:05.689	2026-09-17 08:06:21.896	\N	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	\N	2026-09-17 08:06:21.896
5ec040c2-e2a2-4d70-b2a4-692c19af345e	Salina Budha	salinabudha09@gmail.com	9764719966	salinabudha	$2b$10$x1/KLuzNDoC9/3kJ8R/lKu587Jzuus8ed9jhx2R0AjGq/LpPcSB0q	\N	student	t	2026-09-15 02:21:05.835	2026-09-17 08:06:21.896	\N	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	\N	2026-09-17 08:06:21.896
c5a86f93-3966-416e-ad1c-8f6122806e74	Iksa Limbu	ikshayounghanglimbu@gmail.com	9700166821	iksalimbu	$2b$10$PwJfq2g/AKBcB6.0Sz67vOV2Dhs6sMyUeRldyi6i8lBxmHvHYV7m2	\N	student	t	2026-09-15 02:21:05.979	2026-09-17 08:06:21.896	\N	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	\N	2026-09-17 08:06:21.896
ff7dcce6-19f3-473c-982c-389c69c55051	Nabin Yadav	nabin45052@gmail.com	9701981925	nabinyadav	$2b$10$Ipdzc0zuCfYSKdPE7YiGNeC0M01GAiwkUhqCq8Dix2b3mqwl872xK	\N	student	t	2026-09-15 02:21:06.132	2026-09-17 08:06:21.896	\N	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	\N	2026-09-17 08:06:21.896
25d5a550-b9b5-45b2-a724-125363f1fcd2	Anjali Kumari shah	shahanjalishah0091@gmail.com	9822195175	anjalikumarishah	$2b$10$DYVZ3bk/Pvdb8FDVH0d3W.KgA92C8XXwbqRFpac5yVXXALu3DQlRK	\N	student	t	2026-09-15 02:21:06.291	2026-09-17 08:06:21.896	\N	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	\N	2026-09-17 08:06:21.896
710eca8d-2c57-403f-9374-f32cd089e071	Suwekshya oli	suwekshyaoli@gmail.com	9700168331	suwekshyaoli	$2b$10$wLxcOR6vgF6aSfudF62gi.EtbR4/hlLWuLGG/X/eTbs6FZ6pPqGZO	\N	student	t	2026-09-15 02:21:06.436	2026-09-17 08:06:21.896	\N	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	\N	2026-09-17 08:06:21.896
6448d5b6-e7fb-4bd9-bdbe-ef6c33be50d7	Manika Rajbanshi	manikarajbanshi520@gmail.com	9827992583	manikarajbanshi	$2b$10$UgmnkPhnT2WydzNd2Qyp6.4EcMImbW8H81SGw33dBQRv7qQEnXdOS	\N	student	t	2026-09-15 02:21:06.583	2026-09-17 08:06:21.896	\N	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	\N	2026-09-17 08:06:21.896
fd31542a-9d96-494f-ad06-8a15fbbe64d7	Apsana Gautam	apsanagautam600@gmail.com	9825930767	apsanagautam	$2b$10$CSZDsoSJEPi0eO0TC1mi7.oji6smTFBJYst81HLAEyjCaWQEhrwQK	\N	student	t	2026-09-15 02:21:06.724	2026-09-17 08:06:21.896	\N	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	\N	2026-09-17 08:06:21.896
fdfd56a0-875e-43d4-ac9b-03da84c5fd7e	Yuna Gurung	\N	9768626047	yunagurung	$2b$10$4wRXl7qdH4iOM02hTKf1OessA3ZkU.sOs0W7hu0CL1O9bGKfPXVgq	\N	student	t	2026-09-15 02:21:06.873	2026-09-17 08:06:21.896	\N	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	\N	2026-09-17 08:06:21.896
ac75a356-bbeb-47a2-a919-4a4d541bb6d2	Puja Thapa	puzathapa011@gmail.com	9764471081	pujathapa	$2b$10$hqlYgfkblJJ9to8JQxZoPOj7WnhgwWufHPjNvSYi4GZUHIZ2B/y7G	\N	student	t	2026-09-15 02:21:07.109	2026-09-17 08:06:21.896	\N	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	\N	2026-09-17 08:06:21.896
9fc54f2c-7cbb-41c4-acea-51c210b1011c	Dipsu pandey	dipsupandey88@gmail.com	9701060618	dipsupandey	$2b$10$Nvgma7xP7TIEb95pp21V7u6DgqfL3IUjc.Ae1ohHW39o7gteIzBji	\N	student	t	2026-09-15 02:21:07.258	2026-09-17 08:06:21.896	\N	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	\N	2026-09-17 08:06:21.896
351e3db9-c92d-4f25-a519-f804a22c60b3	YUNA CHEMJUNG	yunachemjong22@gmail.com	9819142139	yunachemjung	$2b$10$FH0oK.MyvfLUQUdgyEXAeeRvOwIkB0BAqB3AZo4e.chWwDnSe0QmG	\N	student	t	2026-09-15 02:21:07.397	2026-09-17 08:06:21.896	\N	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	\N	2026-09-17 08:06:21.896
8453bfde-ec4d-47d9-8cf2-c6f94be1c0ce	Rojina katuwal	katwaldipesh722@gmail.com	9741897127	rojinakatuwal	$2b$10$ycYOdXcSi2d.GJ3VUitT.eTedj.j0GEehaILjwZ3K9VQpoujmEeHC	\N	student	t	2026-09-15 02:21:07.54	2026-09-17 08:06:21.896	\N	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	\N	2026-09-17 08:06:21.896
d0b5fd0d-2c10-49ae-9cb7-ee7d29d5ba4a	KHUSI KUMARI RAJBANSHI	krityrajbanshi989@gmail.com	9707117967	khusikumarirajbanshi	$2b$10$ZamPqIvljcTXxK2F0SgFQ.KMQUOB8x1IHMrBQimFcr59Yv5tNIIkO	\N	student	t	2026-09-15 02:21:07.69	2026-09-17 08:06:21.896	\N	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	\N	2026-09-17 08:06:21.896
f7e9e017-6ae8-47f5-bce5-0b8cdb6053fd	Gayatri Kumari Ganesh	karishmaganesh600@gmail.com	9816039473	gayatrikumariganesh	$2b$10$JiW6qSv4coQ2L6uet5yAxO.JoSZ89nwWHBbbE8EBv/syKPSuCKfPm	\N	student	t	2026-09-15 02:21:07.846	2026-09-17 08:06:21.896	\N	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	\N	2026-09-17 08:06:21.896
2add0cc2-c482-45ee-ba98-dd89696ed414	Rojina Rajbanshi	rojinarajbanshi29@gmail.com	9824955719	rojinarajbanshi	$2b$10$WtKlLZCDa2lx4Ciwx1QU7uFE3nFgRioE9Vn9/PbaKQZLO/HQ2DX22	\N	student	t	2026-09-15 02:21:07.99	2026-09-17 08:06:21.896	\N	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	\N	2026-09-17 08:06:21.896
39f7bf6a-b2e3-42ae-8788-b5cadbe82308	Palak kumari Yadav	palakydv9716@gmail.com	9716680145	palakkumariyadav	$2b$10$HILRRnGNduOzhTX2CX0eZOpKjg5Nf5JiiQKT1zywfCCDnNsNrDQuK	\N	student	t	2026-09-15 02:21:08.139	2026-09-17 08:06:21.896	\N	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	\N	2026-09-17 08:06:21.896
2c598626-db79-4b24-b4d3-0a21f1f01aa0	AMISHA MAINALI	amishamainali71@gmail.com	9824572045	amishamainali	$2b$10$muZRb6ibFrXvzoqgi8fBaeAWXx4VglZvIyLmzCtFP3wvWjbtRd6MC	\N	student	t	2026-09-15 02:20:57.335	2026-09-17 08:30:31.22	\N	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	\N	2026-09-17 08:30:31.22
23c594c3-70d1-45cd-932c-8460ac09de96	ANJILA KUMARI MANDAL	mandalanjila@gmail.com	9829647708	anjilakumarimandal	$2b$10$UtbvBXJ/kbgrvCK2GCMutuHKFFPLFGPySZ2V99QfFidSE2tnwuWem	\N	student	t	2026-09-15 02:20:57.528	2026-09-17 08:30:31.22	\N	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	\N	2026-09-17 08:30:31.22
de40c901-529a-49dc-b72b-e4db19ced45f	ANOJ KUMAR SAH	anujshah5646@gmail.com	9825915646	anojkumarsah	$2b$10$bQWot93rNBof8Gqc7ugx9.XKma8Oln6rv7e9dejv04in9EaXux2s6	\N	student	t	2026-09-15 02:20:57.678	2026-09-17 08:30:31.22	\N	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	\N	2026-09-17 08:30:31.22
6055c477-9007-4e81-a8d4-a470fee23e9d	BIBISHA SANGROULA	sangroulabibisha@gmail.com	9817902400	bibishasangroula	$2b$10$WUDea/W2n90bWCe/iFKlsObg0uo0YD2MWtZbqmgzH5ytWGFFDtRG2	\N	student	t	2026-09-15 02:20:57.828	2026-09-17 08:30:31.22	\N	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	\N	2026-09-17 08:30:31.22
858e95cb-3e81-45cb-b71c-3eb55e9bff7a	Darshan Dahal	darshandahal09@gmail.com	9704067915	darshandahal	$2b$10$O/FMSl2wIuTGPt/8dR6.D.4xhd8MZEF2ItmOMHr5iW66LmEAGYS56	\N	student	t	2026-09-15 02:20:57.988	2026-09-17 08:30:31.22	\N	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	\N	2026-09-17 08:30:31.22
99b664b8-ea32-4fee-98c7-7095cd9bcc24	Dipsan Gurung	dipsangurung999999@gmail.com	9863899313	dipsangurung	$2b$10$ssREXlruC4rKZKzP3mJdw.UpE/BEWKkbiEIvdqNz/he4sUrnm4iei	\N	student	t	2026-09-15 02:20:58.141	2026-09-17 08:30:31.22	\N	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	\N	2026-09-17 08:30:31.22
014b39d8-80e7-44bd-8f75-6c77799d3c28	DIYA RAI	diyahraii17@gmail.com	9762907829	diyarai	$2b$10$oPrdm1Yfk2E6SZ0tv4t0jOYCzV5TGBs5m4WFeKpElxux7ZVoHKiWK	\N	student	t	2026-09-15 02:20:58.285	2026-09-17 08:30:31.22	\N	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	\N	2026-09-17 08:30:31.22
b0a3e5bd-d170-4897-91c0-dbc9e67b50b6	ELISHA PRASAI	elshuprasai16@gmail.com	9705662197	elishaprasai	$2b$10$YBznKfrkwWhX7pHKph4RoeAkUbbl3YLvUcfquNHOXc6MNBLkujiom	\N	student	t	2026-09-15 02:20:58.435	2026-09-17 08:30:31.22	\N	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	\N	2026-09-17 08:30:31.22
406ee773-08be-4903-acaa-95ad37f823e7	HIMAL SAH	shahhimalshah@gmail.com	9824080812	himalsah	$2b$10$yAhoe3L5s7jdmvuhgoNwIeKYqAPaKxXpqJW.L30QS5nXCCqXz4Wwi	\N	student	t	2026-09-15 02:20:58.58	2026-09-17 08:30:31.22	\N	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	\N	2026-09-17 08:30:31.22
e6a602cc-cc44-4976-84ac-cf60dd003c02	JEETENDRA KUMAR SHAH	\N	9804855038	jeetendrakumarshah	$2b$10$.c8Hvb/I7.l5SuKP/WyloO5GSPv1JC0ZDqOEvwvCXNM24A5ygTlzS	\N	student	t	2026-09-15 02:20:58.726	2026-09-17 08:30:31.22	\N	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	\N	2026-09-17 08:30:31.22
600aef7a-a071-45cf-b5c8-90bfe7eae817	KASHYAP RAI	kashyapsir06@gmail.com	9824907119	kashyaprai	$2b$10$HpaBE6teOdCMWuSYSjCd6OBkS.ZrRlrhcAYvwbz9CfqhC.ozNgdtS	\N	student	t	2026-09-15 02:20:59.045	2026-09-17 08:30:31.22	\N	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	\N	2026-09-17 08:30:31.22
5f746ced-726e-4b55-90c7-cee004dfdc67	KRITIKA ADHIKARI	kritikaadhikari730@gmail.com	9701723440	kritikaadhikari	$2b$10$Om4mJg80DEU7BL5w3ILgbOl3rgfj9GwZb8MPzZ7.Q52FQ4xghkInS	\N	student	t	2026-09-15 02:20:59.193	2026-09-17 08:30:31.22	\N	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	\N	2026-09-17 08:30:31.22
b1304a3e-d81e-499d-92c5-719cbd0d772f	LABIN RAI	labinrai746@gmail.com	9709548551	labinrai	$2b$10$qHzQqkgxHsFPIRYieq1J9.7pkkSRiSuA4R8AYuYvIQF9pog6sZ9lu	\N	student	t	2026-09-15 02:20:59.339	2026-09-17 08:30:31.22	\N	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	\N	2026-09-17 08:30:31.22
899671ac-4db9-4eee-8e64-f4f771469479	PRASHNA POUDEL	prashnapoudel123@gmail.com	9701063921	prashnapoudel	$2b$10$7aszOz/i7fYNrx5S2tzYZub887s1reAYZH5I5rSTpVVQRzFfDq6S6	\N	student	t	2026-09-15 02:21:00.135	2026-09-17 08:30:31.22	\N	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	\N	2026-09-17 08:30:31.22
d1c8ac16-88a2-4c30-8ddf-3fdf3986a32b	PREISA POUDEL	preisa777@gmail.com	9817970532	preisapoudel	$2b$10$Kl5kRbDOp.gRGfy/8gUrS.H.hCIZv3oL7Uyi7swegRTzSI8Gk0a5C	\N	student	t	2026-09-15 02:21:00.277	2026-09-17 08:30:31.22	\N	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	\N	2026-09-17 08:30:31.22
e205863d-493a-4067-8041-5fae6c71fd18	PRIYANKA RAJBANSHI	rajbanshipriyancy@gmail.com	9806029817	priyankarajbanshi	$2b$10$kb.6Cd7yygmY0NRMxSmxgeBaXKKQ.dsJzlNC6QYrWS3k33TawyAs2	\N	student	t	2026-09-15 02:21:00.419	2026-09-17 08:30:31.22	\N	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	\N	2026-09-17 08:30:31.22
c70b2588-a50d-4de7-bc80-becada383f70	RASMETA CHAMLAGAI	rashmitachamlagai1@gmail.com	9704910919	rasmetachamlagai	$2b$10$1Kxrc7XD5yBR1BFICLWN5eNF80OUrEUqDpKq1eOp8/MePAYtwtCXe	\N	student	t	2026-09-15 02:21:00.563	2026-09-17 08:30:31.22	\N	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	\N	2026-09-17 08:30:31.22
5046f765-08ea-4173-9255-0a9bd5018315	RESMITA TAMANG	tamangresmita897@gmail.com	9762362353	resmitatamang	$2b$10$ZDKtvZ3WE0h8WdHoW8FuWuXMc18LaLeaQ3Aon4HW5NhMqDF.cmhoa	\N	student	t	2026-09-15 02:21:00.723	2026-09-17 08:30:31.22	\N	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	\N	2026-09-17 08:30:31.22
9c563b76-5224-4856-9663-00534a409613	SADHANA BHATTARAI	\N	9762362484	sadhanabhattarai	$2b$10$D6L6xemnN4tCJogSDAPbJuqITeuU1TdGbduiQ6GwQY9BdVl50VGZi	\N	student	t	2026-09-15 02:21:00.868	2026-09-17 08:30:31.22	\N	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	\N	2026-09-17 08:30:31.22
e1f9350b-29c4-4316-bcf6-721e3df46dea	SALINA NIRAULA	salinaniraula528@gmail.com	9769722011	salinaniraula	$2b$10$HhUMXfs5gFPiBd72cyyq3OiFGvdK193BynFlg2CN2CQUK.I0jy7bC	\N	student	t	2026-09-15 02:21:01.036	2026-09-17 08:30:31.22	\N	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	\N	2026-09-17 08:30:31.22
325d415d-c497-459e-bd0c-ef12af0004fc	SAMIR BAYALKOTI	ipsansamir@gmail.com	9761051849	samirbayalkoti	$2b$10$fgAgFWi3E1I8XdLqvoj9AeNR9JLBsiiJIuUANaE/lkdBhmwGWz7.S	\N	student	t	2026-09-15 02:21:01.202	2026-09-17 08:30:31.22	\N	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	\N	2026-09-17 08:30:31.22
e9beefd9-8702-49a3-8e7d-7cd0ba6e4ec4	SAMPANA PHATRA LIMBU	sampan60@gmail.com	9761033087	sampanaphatralimbu	$2b$10$2Ai3NgdwV4dAV027mrtmTO8ngm1qG1xnhI69CtGXjYMiO.95wvOAq	\N	student	t	2026-09-15 02:21:01.356	2026-09-17 08:30:31.22	\N	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	\N	2026-09-17 08:30:31.22
2ab363b3-555f-4e9a-86b4-39119dfe7660	SANDHYA RAI	sandhya0905@gmail.com	9705662100	sandhyarai	$2b$10$uj9cUHobF2Whm5v.FcTi2O.dpl.InfyBf9sI7s51Ba49lUTyspmpe	\N	student	t	2026-09-15 02:21:01.507	2026-09-17 08:30:31.22	\N	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	\N	2026-09-17 08:30:31.22
bf7830bd-fcf0-4cab-b783-2f6633e3b339	SANGSANG LIMBU SENEHANG	hangsenehangsangsang@gmail.com	9767787412	sangsanglimbusenehan	$2b$10$lp9xNFSNhudSBV3.a4XESuiz5j95/IFqo2iajqBGrJnQnjvEA1.De	\N	student	t	2026-09-15 02:21:01.66	2026-09-17 08:30:31.22	\N	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	\N	2026-09-17 08:30:31.22
9aec1a4c-0a8e-44a4-9d6f-10f721d20ca1	SARASWATI SHRESTHA	shresthaprakriti308@gmail.com	9828582239	saraswatishrestha	$2b$10$9Sptj7a5TuEa1YmcjgNELO9WSkDwxHlyUfMlZ/NtlzbC8veHX3JLO	\N	student	t	2026-09-15 02:21:01.806	2026-09-17 08:30:31.22	\N	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	\N	2026-09-17 08:30:31.22
7b6d74c4-8799-4468-b2dd-cd262c60abcc	SARIKA TAMANG	tamangsarika240@gmail.com	9704581474	sarikatamang	$2b$10$haG2XkJqfYCEH2vRaTurk.agqlQSSRjj6.jdW0gYQDcrKrKQ24TUy	\N	student	t	2026-09-15 02:21:01.951	2026-09-17 08:30:31.22	\N	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	\N	2026-09-17 08:30:31.22
34751751-a649-4758-bffe-0ee347318931	SHREEJATA NIROULA	niroulasrijata@gmail.com	9749241550	shreejataniroula	$2b$10$Lp4gChRa7bfPLpkD73WzYeepx6Exdq843Pt06QSOlYWpV2F6ohPni	\N	student	t	2026-09-15 02:21:02.131	2026-09-17 08:30:31.22	\N	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	\N	2026-09-17 08:30:31.22
6a5ada94-06df-42b7-9ecc-3b7713c4f8f1	SMRITI BARAL	baralsmriti154@gmail.com	9767851355	smritibaral	$2b$10$MR46Sco.k9H7lkakaiMvH.7.YYdOrdCatf6ACW.XEX/D.DFKjQxRi	\N	student	t	2026-09-15 02:21:02.311	2026-09-17 08:30:31.22	\N	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	\N	2026-09-17 08:30:31.22
51b0664a-c46b-4362-943e-e4ae68bfc6cb	SONALI RAI	rai652555@gmail.com	9712028434	sonalirai	$2b$10$WhhNOH7sHESqcEnps98vZu3UT8v/zijlDG9bmXs2T6UyelbkpmQ7W	\N	student	t	2026-09-15 02:21:02.459	2026-09-17 08:30:31.22	\N	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	\N	2026-09-17 08:30:31.22
ec31c9bc-60cf-4a0d-83d3-4adfacadac0d	SONI RAI	srai96083@gmail.com	9768412376	sonirai	$2b$10$OtqvPwM1r6.JcS2ZivwDHOx4eWBpTIKp4ARa/lYkNP8jQN4pf6PKC	\N	student	t	2026-09-15 02:21:02.615	2026-09-17 08:30:31.22	\N	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	\N	2026-09-17 08:30:31.22
97ccd5bd-f2cd-465e-9e12-3ec8384417ea	SUGAM GAUTAM	gautamsugam01@gmail.com	9742276460	sugamgautam	$2b$10$5ljfuFITFMaUelth9xCmq.ELWPH8MES5hd/bjZWOUJQr5roapaUpy	\N	student	t	2026-09-15 02:21:02.763	2026-09-17 08:30:31.22	\N	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	\N	2026-09-17 08:30:31.22
a5fb6cdb-c482-4188-8985-8ff5c6852d73	SUSHANTA RAI	28sushanta.ray@gmail.com	9762903682	sushantarai	$2b$10$OV6tqx2yBCnMczKIaL3czu7n2BT7sM5qUQr8ixT6XuZkVsSQMUCwe	\N	student	t	2026-09-15 02:21:02.915	2026-09-17 08:30:31.22	\N	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	\N	2026-09-17 08:30:31.22
7182a438-7b76-4d66-aad8-2b00e9dd7b58	SWASTIKA DHUNGANA	swostikadhungana11@gmail.com	9824045388	swastikadhungana	$2b$10$prG7X0FYivLAvwAfj49Tw.sPvTIi9CP0hwWfxT22poZcGIYAmYcvm	\N	student	t	2026-09-15 02:21:03.058	2026-09-17 08:30:31.22	\N	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	\N	2026-09-17 08:30:31.22
43d92d1f-bf5e-440c-92ad-2b6d4742465e	UNISHA RAJBANSHI	unisharajbanshi39@gmail.com	9716974656	unisharajbanshi	$2b$10$eENUkLNTyIwOs6PUUL.U.utGU9c.ebOvqBq1wWZLcw.npcVSaX676	\N	student	t	2026-09-15 02:21:03.205	2026-09-17 08:30:31.22	\N	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	\N	2026-09-17 08:30:31.22
463b16dd-bfdb-4e31-9ce0-c2c1a87ed171	YOGESH SHRESTHA	sabinstha@gmail.com	9761039936	yogeshshrestha	$2b$10$We9sHOppMq7t6cyzXgJgHuuT8uv.QlSq7zLq00l.GODnvxG6d5u.e	\N	student	t	2026-09-15 02:21:03.369	2026-09-17 08:30:31.22	\N	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	\N	2026-09-17 08:30:31.22
a4d60530-f643-4020-93e5-98c6184929c5	Manisha Kumari Rajbanshi	mr1855536@gmail.com	9826931370	manishakumarirajba	$2b$10$PT8Q52v4om1osiHArxPkEe.WLu4yLaAe0emrs5ysz9T4I7tWU5WFy	\N	student	t	2026-09-18 01:04:43.92	2026-09-18 01:15:56.348	\N	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	\N	\N
c8aaa27e-d7ca-441e-a4d1-2d2f31c84909	Anju Sauden	anzusauden@gmail.vom	9704065697	anjusauden	$2b$10$sgzE0KnFTiN6LA94RijV.uldIVzA71oqq.ikUyYXSAOr/3Zjj71rm	\N	student	t	2026-09-20 02:06:55.669	2026-09-20 02:19:13.045	\N	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	\N	\N
594bcd2d-738e-45f7-85df-582c7c1eb50a	Anmol Thapa	a78771178@gmail.com	9714599698	anmolthapa	$2b$10$UkQebWl1MwFWJtb4jqQLZOu9wj8SqXNcxEJRA7v6HCzwR07Dlpb8S	\N	student	t	2026-09-21 07:18:33.272	2026-09-21 07:20:14.741	\N	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	\N	\N
\.


--
-- Data for Name: Vendor; Type: TABLE DATA; Schema: public; Owner: sikshyastra
--

COPY public."Vendor" (id, "schoolId", name, "nameNp", "panVatNumber", "contactPerson", phone, email, address, "isActive", "createdById", "createdAt", "updatedAt") FROM stdin;
04a3ccd9-5a45-4f1d-acc5-a9cac6c3837b	80665ddd-74c4-48f7-91d0-975366c42f9a	sacer	\N	\N	\N	\N	\N	\N	t	\N	2026-09-24 07:56:08.599	2026-09-24 07:56:08.599
\.


--
-- Data for Name: VendorPaymentAllocation; Type: TABLE DATA; Schema: public; Owner: sikshyastra
--

COPY public."VendorPaymentAllocation" (id, "schoolId", "vendorId", "paymentEntryId", "billType", "purchaseBillId", "expenseEntryId", amount, "createdById", "createdAt") FROM stdin;
\.


--
-- Data for Name: VoucherSequence; Type: TABLE DATA; Schema: public; Owner: sikshyastra
--

COPY public."VoucherSequence" (id, "schoolId", prefix, "lastNumber", "createdAt", "updatedAt") FROM stdin;
616b8607-d809-493f-8396-e0ddb1815f34	82ccff69-7f6f-4b58-8e2b-90a0f29d14e8	RV-2083	1	2026-09-20 01:26:30.958	2026-09-20 01:26:30.958
272c814c-b84b-4684-a728-7e3680b82bdc	80665ddd-74c4-48f7-91d0-975366c42f9a	PUV-2083	1	2026-09-24 07:57:21.626	2026-09-24 07:57:21.626
55c10a49-30c9-440c-8bb4-5e353c3cdc3b	80665ddd-74c4-48f7-91d0-975366c42f9a	RV-2083	1	2026-09-24 08:05:42.157	2026-09-24 08:05:42.157
\.


--
-- Data for Name: _prisma_migrations; Type: TABLE DATA; Schema: public; Owner: sikshyastra
--

COPY public._prisma_migrations (id, checksum, finished_at, migration_name, logs, rolled_back_at, started_at, applied_steps_count) FROM stdin;
69942a24-9668-40f2-b512-90b13287caf0	ef9acfcc6daaa1461d1306d28416517c75128a7a7cb4c00a1831b85a7f6093af	2026-09-08 10:16:31.459491+00	20260520112741_add_general_ledger	\N	\N	2026-09-08 10:16:31.420102+00	1
5ea557bc-e04e-48ef-aa4a-75a6f38730f2	8b1c955732d86864b502389e245a16a8339d8572349d5e2166e15d4a432b3fb3	2026-09-08 10:16:31.123436+00	20260420100535_init	\N	\N	2026-09-08 10:16:31.086527+00	1
cc658d5e-be17-4636-ac35-f60e1f5ede52	71b13a52e2127f29dcdca966acadddba09475b9d0630167b5c40b6aa8b509656	2026-09-08 10:16:31.140525+00	20260420102521_schedule_feature	\N	\N	2026-09-08 10:16:31.124207+00	1
7037dbbb-b898-49ed-8abe-21a103780555	5da2498192adc13586c62d30d6b5874c7f14910acada51548a457f20238d1381	2026-09-08 10:16:31.812178+00	20260605174500_add_anonymous_message_reply	\N	\N	2026-09-08 10:16:31.802617+00	1
2073d6da-78f7-426b-b500-d399db34f96e	36f0e148d0014ed4554a088f54721294a4df25ca3ed9ef4cc914b04277f47337	2026-09-08 10:16:31.149768+00	20260420103703_rbac_role_permissions	\N	\N	2026-09-08 10:16:31.141311+00	1
7d19ce8d-5e92-4cb4-aeec-eb92f0a67677	444cabe961ed43a6b3d31f68d19f9bbeda65d89398df9eb5a945799bfae9d7d3	2026-09-08 10:16:31.465833+00	20260520114730_accounting_coa_refresh	\N	\N	2026-09-08 10:16:31.46041+00	1
0bb59e45-a801-4ee4-9d3f-14b352821e30	0f0af48bc7a7ebb35ce31715966d79c36f4cbfbca146ea38d662039f52156493	2026-09-08 10:16:31.165657+00	20260420104403_notice_feature	\N	\N	2026-09-08 10:16:31.150795+00	1
80999c96-5a07-4931-b971-345dbfa7759a	ff3b5e3d8a779513df879c91b8bf81f8c53846eb22e3d4b713c0ca891d4a1aad	2026-09-08 10:16:31.187519+00	20260420105020_logbook_feature	\N	\N	2026-09-08 10:16:31.166565+00	1
37c1f608-5e87-412f-a7f0-e71af8187a3c	3f8dd7403031cda8afd3b7a85c330cfd73b86491252289d806f897bc3a686626	2026-09-08 10:16:31.70929+00	20260528100000_add_iemis_fields_to_student_profile	\N	\N	2026-09-08 10:16:31.698503+00	1
2b5accdb-d27b-43ae-9898-6c508c9072e8	693c70a9e87d27d844bde71a43f6a2bbb4a440610c01a3ab544f89dc5d0080f4	2026-09-08 10:16:31.20129+00	20260420105810_class_feature	\N	\N	2026-09-08 10:16:31.188335+00	1
84cdcd25-44ba-41c2-a25c-02420d872b94	d9d6847e26403b99d51c7f5fcbc65b723e392e497599e0fee44a5b3ed1f3246f	2026-09-08 10:16:31.498896+00	20260520203651_add_inventory_module	\N	\N	2026-09-08 10:16:31.466639+00	1
853fb88b-3287-48c5-8ec9-48423038536b	9141792bd98830c50569696bd3a523a69185689dcde84680b4b2a66e9e267464	2026-09-08 10:16:31.212566+00	20260420110335_batch_feature	\N	\N	2026-09-08 10:16:31.202006+00	1
8bfb08d0-7a6b-4942-8bbe-82f3d222d6aa	afae84ff5c5fe838302c9732a41afd542147ec9da5ba3188420e7d578b36a1c4	2026-09-08 10:16:31.228066+00	20260420111459_attendance_feature	\N	\N	2026-09-08 10:16:31.213371+00	1
e6d7f583-7979-4228-8a96-1a1421147703	ac1b858192530d31924a52ebedbd1500ddb69318875df8535da73566ac040e2e	2026-09-08 10:16:31.240952+00	20260420112307_academic_year_feature	\N	\N	2026-09-08 10:16:31.229058+00	1
4f418512-b3be-4567-a9c3-3a38ca597764	ee446d0fe2293136f8489363d29030eb4730abac2586b81bf8c43a2eb9bcd9c4	2026-09-08 10:16:31.550279+00	20260522090821_add_exam_models	\N	\N	2026-09-08 10:16:31.499743+00	1
c64e8975-c69f-4276-976f-12b24b0da8f8	67e3b44322607aa65c944a3d2e08d6ec5351dfcc4b247a5842cfe59fa455f026	2026-09-08 10:16:31.29144+00	20260420113226_accounting_feature	\N	\N	2026-09-08 10:16:31.241741+00	1
26c12b60-3fd5-4795-8d59-6d41d3ef4e9d	871faa6986025b80ea13e72a5fb41f414b9e88d584fbd3f1eb53071aa10f9384	2026-09-08 10:16:31.351697+00	20260420115253_library_feature	\N	\N	2026-09-08 10:16:31.292261+00	1
aa0dbfe3-e846-4b05-9c0c-23d7972c0ff4	211d1bb6a04024b6e2489475795d129ba55dff1ba88dc10ee37c16e9895545da	2026-09-08 10:16:31.786422+00	20260605030758_add_homework	\N	\N	2026-09-08 10:16:31.770489+00	1
4950a456-6e76-4d0a-9095-f69d7bb900d2	16a2b1d370ac32b9ff42f5ccbf9d408f0a0b5244505cc3ba38989adc6e0894ff	2026-09-08 10:16:31.415377+00	20260427090000_student_records_feature	\N	\N	2026-09-08 10:16:31.352873+00	1
c01c4422-9384-41f6-84ea-2cc7da3d1589	cfa12f96fbbd6de1166afb3c3772174bcff6f808a434d54fa4d80c3ac3dd3fe4	2026-09-08 10:16:31.650307+00	20260524100000_transport_module	\N	\N	2026-09-08 10:16:31.551273+00	1
c2f4b1b1-c31b-4d7a-a915-53c146898ad2	e745595737d9f6cc79eecd01709aa0907a13cde21758ccc64dd66c2babda627e	2026-09-08 10:16:31.41931+00	20260516105113	\N	\N	2026-09-08 10:16:31.41631+00	1
37ba1d76-4068-4905-bdc8-2a922397b164	f8418f699ea29c710c13f6f3aea549d579891835432294da8875a90c775d75f6	2026-09-08 10:16:31.723403+00	20260528110000_add_student_optional_subject	\N	\N	2026-09-08 10:16:31.71019+00	1
02b485db-55d2-4d37-bec3-2a465f49ea8d	443f8e023e67b661e41b9b810051a0a71a406cd69e68c5b6635761fe7b36ad79	2026-09-08 10:16:31.65685+00	20260524110000_transport_fare_period	\N	\N	2026-09-08 10:16:31.651019+00	1
f4945b44-280c-4f18-86e9-ba310b84731f	db82950509e9dfa41070abcc7ffc22a3b30956763fe38909dbf548ca4146d2f8	2026-09-08 10:16:31.683199+00	20260525101500_exam_results_workflow	\N	\N	2026-09-08 10:16:31.657836+00	1
b8b01710-693a-4696-ad8c-1ade38523492	02e9d82382ef7d28f4319c3da735a886b7695262bc8c45acfa8c4458dfdf7746	2026-09-08 10:16:31.746921+00	20260528191908_scholarship_schemes	\N	\N	2026-09-08 10:16:31.724389+00	1
5168e9b3-92be-41e6-9d86-9567066f81b6	d7f3859263e9ef72d47a4ebc59efbbb7e74d5f287ddad83cd53f6ccd406dda79	2026-09-08 10:16:31.686624+00	20260527090000_school_grading_scale	\N	\N	2026-09-08 10:16:31.683967+00	1
e815aef0-21ad-45a3-b1fe-822ca0edbd62	86c06d3cc69866bb7f68c4539ed5c2a7656e164bb985e94ae85520424a4edf28	2026-09-08 10:16:31.69753+00	20260528044251_add_monthly_billing_run	\N	\N	2026-09-08 10:16:31.687362+00	1
708a2e7c-2dc8-4064-88c6-71115eb36fcf	0b675b4108967bfd944fa5e61813c04fd9d888a5762148941fc45e828e9eaf62	2026-09-08 10:16:31.758408+00	20260529182002_billing_period_buckets_and_allocations	\N	\N	2026-09-08 10:16:31.747842+00	1
f8d9d810-a1b4-4e3b-b744-94e71e61e9f4	403243987427a57852369c5f01fba401400a387c5cac2188f44de7efc6a44b38	2026-09-08 10:16:31.795024+00	20260605051722_add_anonymous_message	\N	\N	2026-09-08 10:16:31.78738+00	1
69c9e4fc-5e7f-44f9-872c-6d9bbdf639b0	b353cd270e7caa40b3e7ab77bf6b583553b29d41d72f03b5b9ff271087ece1bf	2026-09-08 10:16:31.769625+00	20260601000000_promotion_batch	\N	\N	2026-09-08 10:16:31.759452+00	1
e7401f61-8df3-4377-bda7-8caaf626d815	c5560e428b23e0332481df095d8a8d90019b1e5636d92d5a3ae81d38fa2ccbb9	2026-09-08 10:16:31.801888+00	20260605173000_add_anonymous_message_sender	\N	\N	2026-09-08 10:16:31.79573+00	1
272d5d8c-cede-4af8-bb69-0ddcd78280c4	60f2d27b60077f8d421b0a93c38eba6624ba6dfa687a4c40353e7932b7072ebf	2026-09-08 10:16:32.468378+00	20260907172856_reindex_tenant_scoped_composite_indexes	\N	\N	2026-09-08 10:16:32.145736+00	1
313cea8c-bcd4-483e-9928-ed7b1c33c312	15ee12fdc1816ea3a73b0bb2e97d0b952b5c5d70d714d4b9ab384b31ad86d977	2026-09-08 10:16:32.140631+00	20260901000000_multi_tenant_foundation	\N	\N	2026-09-08 10:16:31.81339+00	1
c0770f1c-d5fc-4267-8d42-a33883d4ac88	afa6f1f29e7ca03383293b34da8c0e24d95a01d3648ae2f9d4d149bcf817d90a	2026-09-08 10:16:32.144587+00	20260907172742_add_attendance_device_secret	\N	\N	2026-09-08 10:16:32.141483+00	1
84cc0f66-ddf8-4210-aae3-0dddbad3172d	11a79b092449e80360d8f33776ec166b0753efa7c61c97e7364fa47e00128e34	2026-09-08 10:16:32.473031+00	20260907172941_academic_year_single_default_per_school	\N	\N	2026-09-08 10:16:32.46928+00	1
c696d92b-963c-4836-941e-fe3a2c47b748	b56d5fb07fdc18025d435ab39b6591ab3ede4f0a5472a3b321c21f5890b67cf6	2026-09-08 10:16:32.532831+00	20260907173500_tenant_safe_composite_fks_ar_gl_graph	\N	\N	2026-09-08 10:16:32.473758+00	1
43428b6e-de07-479f-b559-fdbcb4e14c42	66f36eab55b037391183f1f37e1947b6e6070b7be09048b0974ff0cdac2d711e	2026-09-14 10:39:53.187335+00	20260908153854_add_school_feature	\N	\N	2026-09-14 10:39:53.154148+00	1
d38add7f-02b3-4a98-85a2-0b90e27c640b	199b95c6fa4c5ed8c29a4e0c27ab5ad8785186df0606f6ce31ccfba1e3399893	2026-09-14 10:39:53.234744+00	20260908154609_add_department_and_optional_credentials	\N	\N	2026-09-14 10:39:53.18834+00	1
f79a7d4a-77c9-4277-ab67-9ec215605f78	f25e815a561dab16dc608e55071cedf7177f5060922d83c1ac89de9e44a8bdee	2026-09-14 10:39:53.254998+00	20260908162003_add_staff_attendance	\N	\N	2026-09-14 10:39:53.236015+00	1
bc50ad6d-2b65-4e56-8c77-48b40d725398	cb07513204a105d848eaf1cd468e9b21d49ef80ef071b51b8c74317ea2c37f91	2026-09-14 10:39:53.279629+00	20260909032858_add_student_attendance	\N	\N	2026-09-14 10:39:53.255874+00	1
8ad38425-037c-49e9-bb84-f0f8ed4c0a61	eb4689bdcdfd80ece199cf4df6d0e2851e3747bbf8ae375a6aaa24b276991222	2026-09-14 10:39:53.427219+00	20260909103106_add_vendor_purchase_bill_inventory_batches	\N	\N	2026-09-14 10:39:53.280687+00	1
58c43e30-823c-47ef-ac14-8947c2df19c6	9a19fd0e67cddfc75df1140ac224c73c7c006034b51ea49c570ebe186dfb5ddd	2026-09-14 10:39:53.496059+00	20260909114834_add_expense_entry	\N	\N	2026-09-14 10:39:53.428255+00	1
b8cbe660-a415-4a88-b53c-e2ff99ba5861	72795170f3564b0c447a4ab7bcb7d9d2d1ce368468dd4bbabf6e1824660d158b	2026-09-14 10:39:53.536307+00	20260909181131_accounting_ap_and_void	\N	\N	2026-09-14 10:39:53.497013+00	1
a296afbf-c4d4-4d4c-a3ac-72b9a3d93388	0a53932c58e508ed75d1103d8527b47f525492866783d034d424217f880504e1	2026-09-14 10:39:53.554661+00	20260909182537_voucher_sequence	\N	\N	2026-09-14 10:39:53.537363+00	1
6b102e0c-ec01-496a-b2b8-295fcfcf99e5	00fe91eea4119a1c5e1039a2e5897fdbcfa8fb45f61e1741febfecd6d66f1e40	2026-09-14 10:39:53.627225+00	20260909185344_asset_register	\N	\N	2026-09-14 10:39:53.556197+00	1
90ec417f-4840-44cf-9fb3-9c61a32a1baa	68ad885dcfd3d1de1622008b798c3aa922f9d3e6f06eebe7a283876780253cca	2026-09-14 10:39:53.645344+00	20260911074129_add_general_school_settings	\N	\N	2026-09-14 10:39:53.628914+00	1
b140a814-0de8-43c5-8bc7-4b0c505370a5	a1f19afdf92aefcf4a1dedb3b44db9d26c85bd464e5f5a4bac6c25a3f27c17b3	2026-09-14 10:39:53.658348+00	20260911080650_add_school_lock_flags	\N	\N	2026-09-14 10:39:53.647659+00	1
2954afb0-6192-4489-ab75-ccff33f37eec	7a50a546848821175ed7af675bada8fef3d9e871e1e2622556e9f3d8c8b95c8e	2026-09-15 01:10:48.347769+00	20260914141835_add_student_bulk_import_audit	\N	\N	2026-09-15 01:10:48.291067+00	1
27160f68-4cba-4eac-baa2-9afde2b88805	cd6238a2a8e5118fe21237301907454830c9685f09b15f7db087e334ada30af0	2026-09-15 01:10:48.356689+00	20260915005243_add_bill_expense_attachments	\N	\N	2026-09-15 01:10:48.348637+00	1
408b98ce-03fc-4793-a66a-75ea22396e83	14290ea75c8820ed11485ee5e78114318a5c20d34aa8375fe77ce271601fce93	2026-09-15 16:28:04.390561+00	20260915023112_add_staff_payroll	\N	\N	2026-09-15 16:28:04.304169+00	1
d1efb27f-6085-4cca-9038-6c3a58fe52bd	9177b7b9fd8f14430a8666020621a485c58bea8bd326f3bf57e08685a3c22157	2026-09-15 16:28:04.438722+00	20260915090000_add_email_and_password_reset	\N	\N	2026-09-15 16:28:04.391755+00	1
d5bfd4fd-52af-4f59-afdf-af3ccbef40ec	0084fa32876ea33c07e3a55df6784872776eebbd0dbc16ec75d324017549385a	2026-09-15 16:28:04.444556+00	20260915100000_add_password_reset_cooldown	\N	\N	2026-09-15 16:28:04.43977+00	1
\.


--
-- Name: AcademicYear AcademicYear_pkey; Type: CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."AcademicYear"
    ADD CONSTRAINT "AcademicYear_pkey" PRIMARY KEY (id);


--
-- Name: Account Account_pkey; Type: CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."Account"
    ADD CONSTRAINT "Account_pkey" PRIMARY KEY (id);


--
-- Name: AccountingAdmission AccountingAdmission_pkey; Type: CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."AccountingAdmission"
    ADD CONSTRAINT "AccountingAdmission_pkey" PRIMARY KEY (id);


--
-- Name: AccountingFeeRule AccountingFeeRule_pkey; Type: CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."AccountingFeeRule"
    ADD CONSTRAINT "AccountingFeeRule_pkey" PRIMARY KEY (id);


--
-- Name: AccountingLedgerEntry AccountingLedgerEntry_pkey; Type: CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."AccountingLedgerEntry"
    ADD CONSTRAINT "AccountingLedgerEntry_pkey" PRIMARY KEY (id);


--
-- Name: AccountingPaymentAllocation AccountingPaymentAllocation_pkey; Type: CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."AccountingPaymentAllocation"
    ADD CONSTRAINT "AccountingPaymentAllocation_pkey" PRIMARY KEY (id);


--
-- Name: AccountingReceipt AccountingReceipt_pkey; Type: CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."AccountingReceipt"
    ADD CONSTRAINT "AccountingReceipt_pkey" PRIMARY KEY (id);


--
-- Name: AnonymousMessageReply AnonymousMessageReply_pkey; Type: CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."AnonymousMessageReply"
    ADD CONSTRAINT "AnonymousMessageReply_pkey" PRIMARY KEY (id);


--
-- Name: AnonymousMessage AnonymousMessage_pkey; Type: CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."AnonymousMessage"
    ADD CONSTRAINT "AnonymousMessage_pkey" PRIMARY KEY (id);


--
-- Name: AssetDepreciationEntry AssetDepreciationEntry_pkey; Type: CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."AssetDepreciationEntry"
    ADD CONSTRAINT "AssetDepreciationEntry_pkey" PRIMARY KEY (id);


--
-- Name: Asset Asset_pkey; Type: CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."Asset"
    ADD CONSTRAINT "Asset_pkey" PRIMARY KEY (id);


--
-- Name: AttendanceLog AttendanceLog_pkey; Type: CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."AttendanceLog"
    ADD CONSTRAINT "AttendanceLog_pkey" PRIMARY KEY (id);


--
-- Name: Batch Batch_pkey; Type: CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."Batch"
    ADD CONSTRAINT "Batch_pkey" PRIMARY KEY (id);


--
-- Name: Class Class_pkey; Type: CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."Class"
    ADD CONSTRAINT "Class_pkey" PRIMARY KEY (id);


--
-- Name: Department Department_pkey; Type: CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."Department"
    ADD CONSTRAINT "Department_pkey" PRIMARY KEY (id);


--
-- Name: EmailLog EmailLog_pkey; Type: CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."EmailLog"
    ADD CONSTRAINT "EmailLog_pkey" PRIMARY KEY (id);


--
-- Name: ExamAuditLog ExamAuditLog_pkey; Type: CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."ExamAuditLog"
    ADD CONSTRAINT "ExamAuditLog_pkey" PRIMARY KEY (id);


--
-- Name: ExamResultAssignment ExamResultAssignment_pkey; Type: CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."ExamResultAssignment"
    ADD CONSTRAINT "ExamResultAssignment_pkey" PRIMARY KEY (id);


--
-- Name: ExamResult ExamResult_pkey; Type: CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."ExamResult"
    ADD CONSTRAINT "ExamResult_pkey" PRIMARY KEY (id);


--
-- Name: ExamSchedule ExamSchedule_pkey; Type: CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."ExamSchedule"
    ADD CONSTRAINT "ExamSchedule_pkey" PRIMARY KEY (id);


--
-- Name: ExamVersion ExamVersion_pkey; Type: CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."ExamVersion"
    ADD CONSTRAINT "ExamVersion_pkey" PRIMARY KEY (id);


--
-- Name: Exam Exam_pkey; Type: CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."Exam"
    ADD CONSTRAINT "Exam_pkey" PRIMARY KEY (id);


--
-- Name: ExpenseEntryLine ExpenseEntryLine_pkey; Type: CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."ExpenseEntryLine"
    ADD CONSTRAINT "ExpenseEntryLine_pkey" PRIMARY KEY (id);


--
-- Name: ExpenseEntry ExpenseEntry_pkey; Type: CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."ExpenseEntry"
    ADD CONSTRAINT "ExpenseEntry_pkey" PRIMARY KEY (id);


--
-- Name: GuardianProfile GuardianProfile_pkey; Type: CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."GuardianProfile"
    ADD CONSTRAINT "GuardianProfile_pkey" PRIMARY KEY (id);


--
-- Name: Homework Homework_pkey; Type: CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."Homework"
    ADD CONSTRAINT "Homework_pkey" PRIMARY KEY (id);


--
-- Name: InventoryBatch InventoryBatch_pkey; Type: CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."InventoryBatch"
    ADD CONSTRAINT "InventoryBatch_pkey" PRIMARY KEY (id);


--
-- Name: InventoryItem InventoryItem_pkey; Type: CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."InventoryItem"
    ADD CONSTRAINT "InventoryItem_pkey" PRIMARY KEY (id);


--
-- Name: InventoryMovement InventoryMovement_pkey; Type: CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."InventoryMovement"
    ADD CONSTRAINT "InventoryMovement_pkey" PRIMARY KEY (id);


--
-- Name: JournalEntry JournalEntry_pkey; Type: CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."JournalEntry"
    ADD CONSTRAINT "JournalEntry_pkey" PRIMARY KEY (id);


--
-- Name: JournalLine JournalLine_pkey; Type: CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."JournalLine"
    ADD CONSTRAINT "JournalLine_pkey" PRIMARY KEY (id);


--
-- Name: LibraryBookCopy LibraryBookCopy_pkey; Type: CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."LibraryBookCopy"
    ADD CONSTRAINT "LibraryBookCopy_pkey" PRIMARY KEY (id);


--
-- Name: LibraryBook LibraryBook_pkey; Type: CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."LibraryBook"
    ADD CONSTRAINT "LibraryBook_pkey" PRIMARY KEY (id);


--
-- Name: LibraryCategory LibraryCategory_pkey; Type: CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."LibraryCategory"
    ADD CONSTRAINT "LibraryCategory_pkey" PRIMARY KEY (id);


--
-- Name: LibrarySettings LibrarySettings_pkey; Type: CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."LibrarySettings"
    ADD CONSTRAINT "LibrarySettings_pkey" PRIMARY KEY (id);


--
-- Name: LibraryTransaction LibraryTransaction_pkey; Type: CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."LibraryTransaction"
    ADD CONSTRAINT "LibraryTransaction_pkey" PRIMARY KEY (id);


--
-- Name: Logbook Logbook_pkey; Type: CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."Logbook"
    ADD CONSTRAINT "Logbook_pkey" PRIMARY KEY (id);


--
-- Name: MonthlyBillingRun MonthlyBillingRun_pkey; Type: CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."MonthlyBillingRun"
    ADD CONSTRAINT "MonthlyBillingRun_pkey" PRIMARY KEY (id);


--
-- Name: Notice Notice_pkey; Type: CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."Notice"
    ADD CONSTRAINT "Notice_pkey" PRIMARY KEY (id);


--
-- Name: PasswordResetToken PasswordResetToken_pkey; Type: CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."PasswordResetToken"
    ADD CONSTRAINT "PasswordResetToken_pkey" PRIMARY KEY (id);


--
-- Name: PayrollPeriod PayrollPeriod_pkey; Type: CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."PayrollPeriod"
    ADD CONSTRAINT "PayrollPeriod_pkey" PRIMARY KEY (id);


--
-- Name: PlatformAdmin PlatformAdmin_pkey; Type: CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."PlatformAdmin"
    ADD CONSTRAINT "PlatformAdmin_pkey" PRIMARY KEY (id);


--
-- Name: PromotionBatch PromotionBatch_pkey; Type: CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."PromotionBatch"
    ADD CONSTRAINT "PromotionBatch_pkey" PRIMARY KEY (id);


--
-- Name: PurchaseBillLine PurchaseBillLine_pkey; Type: CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."PurchaseBillLine"
    ADD CONSTRAINT "PurchaseBillLine_pkey" PRIMARY KEY (id);


--
-- Name: PurchaseBill PurchaseBill_pkey; Type: CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."PurchaseBill"
    ADD CONSTRAINT "PurchaseBill_pkey" PRIMARY KEY (id);


--
-- Name: RolePermission RolePermission_pkey; Type: CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."RolePermission"
    ADD CONSTRAINT "RolePermission_pkey" PRIMARY KEY (id);


--
-- Name: Schedule Schedule_pkey; Type: CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."Schedule"
    ADD CONSTRAINT "Schedule_pkey" PRIMARY KEY (id);


--
-- Name: ScholarshipScheme ScholarshipScheme_pkey; Type: CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."ScholarshipScheme"
    ADD CONSTRAINT "ScholarshipScheme_pkey" PRIMARY KEY (id);


--
-- Name: SchoolFeature SchoolFeature_pkey; Type: CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."SchoolFeature"
    ADD CONSTRAINT "SchoolFeature_pkey" PRIMARY KEY (id);


--
-- Name: School School_pkey; Type: CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."School"
    ADD CONSTRAINT "School_pkey" PRIMARY KEY (id);


--
-- Name: StaffAttendance StaffAttendance_pkey; Type: CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."StaffAttendance"
    ADD CONSTRAINT "StaffAttendance_pkey" PRIMARY KEY (id);


--
-- Name: StaffSalaryProfile StaffSalaryProfile_pkey; Type: CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."StaffSalaryProfile"
    ADD CONSTRAINT "StaffSalaryProfile_pkey" PRIMARY KEY (id);


--
-- Name: StudentAttendance StudentAttendance_pkey; Type: CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."StudentAttendance"
    ADD CONSTRAINT "StudentAttendance_pkey" PRIMARY KEY (id);


--
-- Name: StudentBulkImportBatch StudentBulkImportBatch_pkey; Type: CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."StudentBulkImportBatch"
    ADD CONSTRAINT "StudentBulkImportBatch_pkey" PRIMARY KEY (id);


--
-- Name: StudentBulkImportRow StudentBulkImportRow_pkey; Type: CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."StudentBulkImportRow"
    ADD CONSTRAINT "StudentBulkImportRow_pkey" PRIMARY KEY (id);


--
-- Name: StudentDocument StudentDocument_pkey; Type: CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."StudentDocument"
    ADD CONSTRAINT "StudentDocument_pkey" PRIMARY KEY (id);


--
-- Name: StudentGuardianLink StudentGuardianLink_pkey; Type: CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."StudentGuardianLink"
    ADD CONSTRAINT "StudentGuardianLink_pkey" PRIMARY KEY (id);


--
-- Name: StudentOptionalSubject StudentOptionalSubject_pkey; Type: CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."StudentOptionalSubject"
    ADD CONSTRAINT "StudentOptionalSubject_pkey" PRIMARY KEY ("studentId", "subjectId", "academicYear");


--
-- Name: StudentProfile StudentProfile_pkey; Type: CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."StudentProfile"
    ADD CONSTRAINT "StudentProfile_pkey" PRIMARY KEY (id);


--
-- Name: StudentScholarship StudentScholarship_pkey; Type: CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."StudentScholarship"
    ADD CONSTRAINT "StudentScholarship_pkey" PRIMARY KEY (id);


--
-- Name: StudentTimelineEntry StudentTimelineEntry_pkey; Type: CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."StudentTimelineEntry"
    ADD CONSTRAINT "StudentTimelineEntry_pkey" PRIMARY KEY (id);


--
-- Name: Subject Subject_pkey; Type: CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."Subject"
    ADD CONSTRAINT "Subject_pkey" PRIMARY KEY (id);


--
-- Name: Syllabus Syllabus_pkey; Type: CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."Syllabus"
    ADD CONSTRAINT "Syllabus_pkey" PRIMARY KEY (id);


--
-- Name: TransportLocation TransportLocation_pkey; Type: CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."TransportLocation"
    ADD CONSTRAINT "TransportLocation_pkey" PRIMARY KEY (id);


--
-- Name: TransportRouteFare TransportRouteFare_pkey; Type: CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."TransportRouteFare"
    ADD CONSTRAINT "TransportRouteFare_pkey" PRIMARY KEY (id);


--
-- Name: TransportRouteStop TransportRouteStop_pkey; Type: CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."TransportRouteStop"
    ADD CONSTRAINT "TransportRouteStop_pkey" PRIMARY KEY (id);


--
-- Name: TransportRoute TransportRoute_pkey; Type: CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."TransportRoute"
    ADD CONSTRAINT "TransportRoute_pkey" PRIMARY KEY (id);


--
-- Name: TransportStaffAssignment TransportStaffAssignment_pkey; Type: CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."TransportStaffAssignment"
    ADD CONSTRAINT "TransportStaffAssignment_pkey" PRIMARY KEY (id);


--
-- Name: TransportStaff TransportStaff_pkey; Type: CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."TransportStaff"
    ADD CONSTRAINT "TransportStaff_pkey" PRIMARY KEY (id);


--
-- Name: TransportSubscription TransportSubscription_pkey; Type: CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."TransportSubscription"
    ADD CONSTRAINT "TransportSubscription_pkey" PRIMARY KEY (id);


--
-- Name: TransportVehicle TransportVehicle_pkey; Type: CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."TransportVehicle"
    ADD CONSTRAINT "TransportVehicle_pkey" PRIMARY KEY (id);


--
-- Name: User User_pkey; Type: CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."User"
    ADD CONSTRAINT "User_pkey" PRIMARY KEY (id);


--
-- Name: VendorPaymentAllocation VendorPaymentAllocation_pkey; Type: CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."VendorPaymentAllocation"
    ADD CONSTRAINT "VendorPaymentAllocation_pkey" PRIMARY KEY (id);


--
-- Name: Vendor Vendor_pkey; Type: CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."Vendor"
    ADD CONSTRAINT "Vendor_pkey" PRIMARY KEY (id);


--
-- Name: VoucherSequence VoucherSequence_pkey; Type: CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."VoucherSequence"
    ADD CONSTRAINT "VoucherSequence_pkey" PRIMARY KEY (id);


--
-- Name: _prisma_migrations _prisma_migrations_pkey; Type: CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public._prisma_migrations
    ADD CONSTRAINT _prisma_migrations_pkey PRIMARY KEY (id);


--
-- Name: AcademicYear_schoolId_admissionStartDate_admissionEndDate_s_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "AcademicYear_schoolId_admissionStartDate_admissionEndDate_s_idx" ON public."AcademicYear" USING btree ("schoolId", "admissionStartDate", "admissionEndDate", status);


--
-- Name: AcademicYear_schoolId_englishStartDate_englishEndDate_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "AcademicYear_schoolId_englishStartDate_englishEndDate_idx" ON public."AcademicYear" USING btree ("schoolId", "englishStartDate", "englishEndDate");


--
-- Name: AcademicYear_schoolId_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "AcademicYear_schoolId_idx" ON public."AcademicYear" USING btree ("schoolId");


--
-- Name: AcademicYear_schoolId_isDefault_unique; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE UNIQUE INDEX "AcademicYear_schoolId_isDefault_unique" ON public."AcademicYear" USING btree ("schoolId") WHERE ("isDefault" = true);


--
-- Name: AcademicYear_schoolId_status_isDefault_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "AcademicYear_schoolId_status_isDefault_idx" ON public."AcademicYear" USING btree ("schoolId", status, "isDefault");


--
-- Name: AcademicYear_schoolId_title_key; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE UNIQUE INDEX "AcademicYear_schoolId_title_key" ON public."AcademicYear" USING btree ("schoolId", title);


--
-- Name: Account_schoolId_code_key; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE UNIQUE INDEX "Account_schoolId_code_key" ON public."Account" USING btree ("schoolId", code);


--
-- Name: Account_schoolId_id_key; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE UNIQUE INDEX "Account_schoolId_id_key" ON public."Account" USING btree ("schoolId", id);


--
-- Name: Account_schoolId_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "Account_schoolId_idx" ON public."Account" USING btree ("schoolId");


--
-- Name: Account_schoolId_name_key; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE UNIQUE INDEX "Account_schoolId_name_key" ON public."Account" USING btree ("schoolId", name);


--
-- Name: Account_schoolId_parentId_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "Account_schoolId_parentId_idx" ON public."Account" USING btree ("schoolId", "parentId");


--
-- Name: Account_schoolId_type_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "Account_schoolId_type_idx" ON public."Account" USING btree ("schoolId", type);


--
-- Name: AccountingAdmission_schoolId_admissionDate_status_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "AccountingAdmission_schoolId_admissionDate_status_idx" ON public."AccountingAdmission" USING btree ("schoolId", "admissionDate", status);


--
-- Name: AccountingAdmission_schoolId_admissionNo_key; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE UNIQUE INDEX "AccountingAdmission_schoolId_admissionNo_key" ON public."AccountingAdmission" USING btree ("schoolId", "admissionNo");


--
-- Name: AccountingAdmission_schoolId_batchId_status_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "AccountingAdmission_schoolId_batchId_status_idx" ON public."AccountingAdmission" USING btree ("schoolId", "batchId", status);


--
-- Name: AccountingAdmission_schoolId_classId_sectionId_status_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "AccountingAdmission_schoolId_classId_sectionId_status_idx" ON public."AccountingAdmission" USING btree ("schoolId", "classId", "sectionId", status);


--
-- Name: AccountingAdmission_schoolId_id_key; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE UNIQUE INDEX "AccountingAdmission_schoolId_id_key" ON public."AccountingAdmission" USING btree ("schoolId", id);


--
-- Name: AccountingAdmission_schoolId_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "AccountingAdmission_schoolId_idx" ON public."AccountingAdmission" USING btree ("schoolId");


--
-- Name: AccountingAdmission_schoolId_studentUserId_academicYear_sta_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "AccountingAdmission_schoolId_studentUserId_academicYear_sta_idx" ON public."AccountingAdmission" USING btree ("schoolId", "studentUserId", "academicYear", status);


--
-- Name: AccountingFeeRule_schoolId_academicYear_isActive_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "AccountingFeeRule_schoolId_academicYear_isActive_idx" ON public."AccountingFeeRule" USING btree ("schoolId", "academicYear", "isActive");


--
-- Name: AccountingFeeRule_schoolId_batchId_isActive_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "AccountingFeeRule_schoolId_batchId_isActive_idx" ON public."AccountingFeeRule" USING btree ("schoolId", "batchId", "isActive");


--
-- Name: AccountingFeeRule_schoolId_classId_isActive_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "AccountingFeeRule_schoolId_classId_isActive_idx" ON public."AccountingFeeRule" USING btree ("schoolId", "classId", "isActive");


--
-- Name: AccountingFeeRule_schoolId_classId_sectionId_batchId_academ_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "AccountingFeeRule_schoolId_classId_sectionId_batchId_academ_idx" ON public."AccountingFeeRule" USING btree ("schoolId", "classId", "sectionId", "batchId", "academicYear");


--
-- Name: AccountingFeeRule_schoolId_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "AccountingFeeRule_schoolId_idx" ON public."AccountingFeeRule" USING btree ("schoolId");


--
-- Name: AccountingFeeRule_schoolId_sectionId_isActive_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "AccountingFeeRule_schoolId_sectionId_isActive_idx" ON public."AccountingFeeRule" USING btree ("schoolId", "sectionId", "isActive");


--
-- Name: AccountingLedgerEntry_schoolId_admissionId_entryDate_create_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "AccountingLedgerEntry_schoolId_admissionId_entryDate_create_idx" ON public."AccountingLedgerEntry" USING btree ("schoolId", "admissionId", "entryDate", "createdAt");


--
-- Name: AccountingLedgerEntry_schoolId_admissionId_period_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "AccountingLedgerEntry_schoolId_admissionId_period_idx" ON public."AccountingLedgerEntry" USING btree ("schoolId", "admissionId", period);


--
-- Name: AccountingLedgerEntry_schoolId_batchId_entryDate_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "AccountingLedgerEntry_schoolId_batchId_entryDate_idx" ON public."AccountingLedgerEntry" USING btree ("schoolId", "batchId", "entryDate");


--
-- Name: AccountingLedgerEntry_schoolId_id_key; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE UNIQUE INDEX "AccountingLedgerEntry_schoolId_id_key" ON public."AccountingLedgerEntry" USING btree ("schoolId", id);


--
-- Name: AccountingLedgerEntry_schoolId_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "AccountingLedgerEntry_schoolId_idx" ON public."AccountingLedgerEntry" USING btree ("schoolId");


--
-- Name: AccountingLedgerEntry_schoolId_receiptId_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "AccountingLedgerEntry_schoolId_receiptId_idx" ON public."AccountingLedgerEntry" USING btree ("schoolId", "receiptId");


--
-- Name: AccountingLedgerEntry_schoolId_studentUserId_entryDate_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "AccountingLedgerEntry_schoolId_studentUserId_entryDate_idx" ON public."AccountingLedgerEntry" USING btree ("schoolId", "studentUserId", "entryDate");


--
-- Name: AccountingPaymentAllocation_schoolId_admissionId_period_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "AccountingPaymentAllocation_schoolId_admissionId_period_idx" ON public."AccountingPaymentAllocation" USING btree ("schoolId", "admissionId", period);


--
-- Name: AccountingPaymentAllocation_schoolId_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "AccountingPaymentAllocation_schoolId_idx" ON public."AccountingPaymentAllocation" USING btree ("schoolId");


--
-- Name: AccountingPaymentAllocation_schoolId_paymentEntryId_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "AccountingPaymentAllocation_schoolId_paymentEntryId_idx" ON public."AccountingPaymentAllocation" USING btree ("schoolId", "paymentEntryId");


--
-- Name: AccountingReceipt_schoolId_admissionId_paymentDate_createdA_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "AccountingReceipt_schoolId_admissionId_paymentDate_createdA_idx" ON public."AccountingReceipt" USING btree ("schoolId", "admissionId", "paymentDate", "createdAt");


--
-- Name: AccountingReceipt_schoolId_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "AccountingReceipt_schoolId_idx" ON public."AccountingReceipt" USING btree ("schoolId");


--
-- Name: AccountingReceipt_schoolId_receiptNo_key; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE UNIQUE INDEX "AccountingReceipt_schoolId_receiptNo_key" ON public."AccountingReceipt" USING btree ("schoolId", "receiptNo");


--
-- Name: AccountingReceipt_schoolId_studentUserId_paymentDate_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "AccountingReceipt_schoolId_studentUserId_paymentDate_idx" ON public."AccountingReceipt" USING btree ("schoolId", "studentUserId", "paymentDate");


--
-- Name: AnonymousMessageReply_schoolId_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "AnonymousMessageReply_schoolId_idx" ON public."AnonymousMessageReply" USING btree ("schoolId");


--
-- Name: AnonymousMessageReply_schoolId_messageId_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "AnonymousMessageReply_schoolId_messageId_idx" ON public."AnonymousMessageReply" USING btree ("schoolId", "messageId");


--
-- Name: AnonymousMessage_schoolId_createdAt_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "AnonymousMessage_schoolId_createdAt_idx" ON public."AnonymousMessage" USING btree ("schoolId", "createdAt");


--
-- Name: AnonymousMessage_schoolId_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "AnonymousMessage_schoolId_idx" ON public."AnonymousMessage" USING btree ("schoolId");


--
-- Name: AnonymousMessage_schoolId_isRead_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "AnonymousMessage_schoolId_isRead_idx" ON public."AnonymousMessage" USING btree ("schoolId", "isRead");


--
-- Name: AnonymousMessage_schoolId_senderId_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "AnonymousMessage_schoolId_senderId_idx" ON public."AnonymousMessage" USING btree ("schoolId", "senderId");


--
-- Name: AssetDepreciationEntry_schoolId_assetId_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "AssetDepreciationEntry_schoolId_assetId_idx" ON public."AssetDepreciationEntry" USING btree ("schoolId", "assetId");


--
-- Name: AssetDepreciationEntry_schoolId_assetId_periodEnd_key; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE UNIQUE INDEX "AssetDepreciationEntry_schoolId_assetId_periodEnd_key" ON public."AssetDepreciationEntry" USING btree ("schoolId", "assetId", "periodEnd");


--
-- Name: AssetDepreciationEntry_schoolId_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "AssetDepreciationEntry_schoolId_idx" ON public."AssetDepreciationEntry" USING btree ("schoolId");


--
-- Name: Asset_schoolId_assetAccountId_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "Asset_schoolId_assetAccountId_idx" ON public."Asset" USING btree ("schoolId", "assetAccountId");


--
-- Name: Asset_schoolId_id_key; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE UNIQUE INDEX "Asset_schoolId_id_key" ON public."Asset" USING btree ("schoolId", id);


--
-- Name: Asset_schoolId_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "Asset_schoolId_idx" ON public."Asset" USING btree ("schoolId");


--
-- Name: Asset_schoolId_status_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "Asset_schoolId_status_idx" ON public."Asset" USING btree ("schoolId", status);


--
-- Name: Asset_schoolId_tag_key; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE UNIQUE INDEX "Asset_schoolId_tag_key" ON public."Asset" USING btree ("schoolId", tag);


--
-- Name: AttendanceLog_schoolId_biometricId_timestamp_key; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE UNIQUE INDEX "AttendanceLog_schoolId_biometricId_timestamp_key" ON public."AttendanceLog" USING btree ("schoolId", "biometricId", "timestamp");


--
-- Name: AttendanceLog_schoolId_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "AttendanceLog_schoolId_idx" ON public."AttendanceLog" USING btree ("schoolId");


--
-- Name: AttendanceLog_schoolId_timestamp_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "AttendanceLog_schoolId_timestamp_idx" ON public."AttendanceLog" USING btree ("schoolId", "timestamp");


--
-- Name: AttendanceLog_schoolId_userId_timestamp_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "AttendanceLog_schoolId_userId_timestamp_idx" ON public."AttendanceLog" USING btree ("schoolId", "userId", "timestamp");


--
-- Name: Batch_schoolId_academicYearId_isActive_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "Batch_schoolId_academicYearId_isActive_idx" ON public."Batch" USING btree ("schoolId", "academicYearId", "isActive");


--
-- Name: Batch_schoolId_academicYearId_name_key; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE UNIQUE INDEX "Batch_schoolId_academicYearId_name_key" ON public."Batch" USING btree ("schoolId", "academicYearId", name);


--
-- Name: Batch_schoolId_academicYear_isActive_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "Batch_schoolId_academicYear_isActive_idx" ON public."Batch" USING btree ("schoolId", "academicYear", "isActive");


--
-- Name: Batch_schoolId_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "Batch_schoolId_idx" ON public."Batch" USING btree ("schoolId");


--
-- Name: Class_schoolId_academicYear_isActive_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "Class_schoolId_academicYear_isActive_idx" ON public."Class" USING btree ("schoolId", "academicYear", "isActive");


--
-- Name: Class_schoolId_batchId_isActive_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "Class_schoolId_batchId_isActive_idx" ON public."Class" USING btree ("schoolId", "batchId", "isActive");


--
-- Name: Class_schoolId_classTeacher_isActive_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "Class_schoolId_classTeacher_isActive_idx" ON public."Class" USING btree ("schoolId", "classTeacher", "isActive");


--
-- Name: Class_schoolId_grade_academicYear_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "Class_schoolId_grade_academicYear_idx" ON public."Class" USING btree ("schoolId", grade, "academicYear");


--
-- Name: Class_schoolId_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "Class_schoolId_idx" ON public."Class" USING btree ("schoolId");


--
-- Name: Class_schoolId_parentClass_isActive_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "Class_schoolId_parentClass_isActive_idx" ON public."Class" USING btree ("schoolId", "parentClass", "isActive");


--
-- Name: Department_schoolId_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "Department_schoolId_idx" ON public."Department" USING btree ("schoolId");


--
-- Name: Department_schoolId_name_key; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE UNIQUE INDEX "Department_schoolId_name_key" ON public."Department" USING btree ("schoolId", name);


--
-- Name: EmailLog_schoolId_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "EmailLog_schoolId_idx" ON public."EmailLog" USING btree ("schoolId");


--
-- Name: EmailLog_schoolId_toEmail_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "EmailLog_schoolId_toEmail_idx" ON public."EmailLog" USING btree ("schoolId", "toEmail");


--
-- Name: ExamAuditLog_schoolId_examId_createdAt_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "ExamAuditLog_schoolId_examId_createdAt_idx" ON public."ExamAuditLog" USING btree ("schoolId", "examId", "createdAt");


--
-- Name: ExamAuditLog_schoolId_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "ExamAuditLog_schoolId_idx" ON public."ExamAuditLog" USING btree ("schoolId");


--
-- Name: ExamResultAssignment_examId_classSectionId_subjectId_key; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE UNIQUE INDEX "ExamResultAssignment_examId_classSectionId_subjectId_key" ON public."ExamResultAssignment" USING btree ("examId", "classSectionId", "subjectId");


--
-- Name: ExamResultAssignment_schoolId_examId_status_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "ExamResultAssignment_schoolId_examId_status_idx" ON public."ExamResultAssignment" USING btree ("schoolId", "examId", status);


--
-- Name: ExamResultAssignment_schoolId_examId_teacherId_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "ExamResultAssignment_schoolId_examId_teacherId_idx" ON public."ExamResultAssignment" USING btree ("schoolId", "examId", "teacherId");


--
-- Name: ExamResultAssignment_schoolId_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "ExamResultAssignment_schoolId_idx" ON public."ExamResultAssignment" USING btree ("schoolId");


--
-- Name: ExamResult_examId_studentId_subjectId_key; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE UNIQUE INDEX "ExamResult_examId_studentId_subjectId_key" ON public."ExamResult" USING btree ("examId", "studentId", "subjectId");


--
-- Name: ExamResult_schoolId_examId_classSectionId_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "ExamResult_schoolId_examId_classSectionId_idx" ON public."ExamResult" USING btree ("schoolId", "examId", "classSectionId");


--
-- Name: ExamResult_schoolId_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "ExamResult_schoolId_idx" ON public."ExamResult" USING btree ("schoolId");


--
-- Name: ExamResult_schoolId_studentId_examId_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "ExamResult_schoolId_studentId_examId_idx" ON public."ExamResult" USING btree ("schoolId", "studentId", "examId");


--
-- Name: ExamResult_schoolId_subjectId_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "ExamResult_schoolId_subjectId_idx" ON public."ExamResult" USING btree ("schoolId", "subjectId");


--
-- Name: ExamSchedule_examId_classSectionId_examDate_key; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE UNIQUE INDEX "ExamSchedule_examId_classSectionId_examDate_key" ON public."ExamSchedule" USING btree ("examId", "classSectionId", "examDate");


--
-- Name: ExamSchedule_schoolId_examId_classSectionId_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "ExamSchedule_schoolId_examId_classSectionId_idx" ON public."ExamSchedule" USING btree ("schoolId", "examId", "classSectionId");


--
-- Name: ExamSchedule_schoolId_examId_examDate_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "ExamSchedule_schoolId_examId_examDate_idx" ON public."ExamSchedule" USING btree ("schoolId", "examId", "examDate");


--
-- Name: ExamSchedule_schoolId_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "ExamSchedule_schoolId_idx" ON public."ExamSchedule" USING btree ("schoolId");


--
-- Name: ExamSchedule_schoolId_subjectId_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "ExamSchedule_schoolId_subjectId_idx" ON public."ExamSchedule" USING btree ("schoolId", "subjectId");


--
-- Name: ExamVersion_schoolId_examId_createdAt_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "ExamVersion_schoolId_examId_createdAt_idx" ON public."ExamVersion" USING btree ("schoolId", "examId", "createdAt");


--
-- Name: ExamVersion_schoolId_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "ExamVersion_schoolId_idx" ON public."ExamVersion" USING btree ("schoolId");


--
-- Name: Exam_schoolId_academicYear_status_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "Exam_schoolId_academicYear_status_idx" ON public."Exam" USING btree ("schoolId", "academicYear", status);


--
-- Name: Exam_schoolId_finalized_status_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "Exam_schoolId_finalized_status_idx" ON public."Exam" USING btree ("schoolId", finalized, status);


--
-- Name: Exam_schoolId_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "Exam_schoolId_idx" ON public."Exam" USING btree ("schoolId");


--
-- Name: Exam_schoolId_startDate_endDate_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "Exam_schoolId_startDate_endDate_idx" ON public."Exam" USING btree ("schoolId", "startDate", "endDate");


--
-- Name: ExpenseEntryLine_schoolId_accountId_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "ExpenseEntryLine_schoolId_accountId_idx" ON public."ExpenseEntryLine" USING btree ("schoolId", "accountId");


--
-- Name: ExpenseEntryLine_schoolId_expenseEntryId_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "ExpenseEntryLine_schoolId_expenseEntryId_idx" ON public."ExpenseEntryLine" USING btree ("schoolId", "expenseEntryId");


--
-- Name: ExpenseEntryLine_schoolId_id_key; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE UNIQUE INDEX "ExpenseEntryLine_schoolId_id_key" ON public."ExpenseEntryLine" USING btree ("schoolId", id);


--
-- Name: ExpenseEntryLine_schoolId_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "ExpenseEntryLine_schoolId_idx" ON public."ExpenseEntryLine" USING btree ("schoolId");


--
-- Name: ExpenseEntry_schoolId_entryDate_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "ExpenseEntry_schoolId_entryDate_idx" ON public."ExpenseEntry" USING btree ("schoolId", "entryDate");


--
-- Name: ExpenseEntry_schoolId_entryNumber_key; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE UNIQUE INDEX "ExpenseEntry_schoolId_entryNumber_key" ON public."ExpenseEntry" USING btree ("schoolId", "entryNumber");


--
-- Name: ExpenseEntry_schoolId_id_key; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE UNIQUE INDEX "ExpenseEntry_schoolId_id_key" ON public."ExpenseEntry" USING btree ("schoolId", id);


--
-- Name: ExpenseEntry_schoolId_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "ExpenseEntry_schoolId_idx" ON public."ExpenseEntry" USING btree ("schoolId");


--
-- Name: ExpenseEntry_schoolId_journalEntryId_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "ExpenseEntry_schoolId_journalEntryId_idx" ON public."ExpenseEntry" USING btree ("schoolId", "journalEntryId");


--
-- Name: ExpenseEntry_schoolId_vendorId_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "ExpenseEntry_schoolId_vendorId_idx" ON public."ExpenseEntry" USING btree ("schoolId", "vendorId");


--
-- Name: GuardianProfile_linkedUserId_key; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE UNIQUE INDEX "GuardianProfile_linkedUserId_key" ON public."GuardianProfile" USING btree ("linkedUserId");


--
-- Name: GuardianProfile_schoolId_email_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "GuardianProfile_schoolId_email_idx" ON public."GuardianProfile" USING btree ("schoolId", email);


--
-- Name: GuardianProfile_schoolId_fullName_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "GuardianProfile_schoolId_fullName_idx" ON public."GuardianProfile" USING btree ("schoolId", "fullName");


--
-- Name: GuardianProfile_schoolId_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "GuardianProfile_schoolId_idx" ON public."GuardianProfile" USING btree ("schoolId");


--
-- Name: GuardianProfile_schoolId_phone_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "GuardianProfile_schoolId_phone_idx" ON public."GuardianProfile" USING btree ("schoolId", phone);


--
-- Name: Homework_schoolId_classId_assignedDate_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "Homework_schoolId_classId_assignedDate_idx" ON public."Homework" USING btree ("schoolId", "classId", "assignedDate");


--
-- Name: Homework_schoolId_dueDate_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "Homework_schoolId_dueDate_idx" ON public."Homework" USING btree ("schoolId", "dueDate");


--
-- Name: Homework_schoolId_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "Homework_schoolId_idx" ON public."Homework" USING btree ("schoolId");


--
-- Name: Homework_schoolId_subjectId_assignedDate_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "Homework_schoolId_subjectId_assignedDate_idx" ON public."Homework" USING btree ("schoolId", "subjectId", "assignedDate");


--
-- Name: Homework_schoolId_teacherId_assignedDate_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "Homework_schoolId_teacherId_assignedDate_idx" ON public."Homework" USING btree ("schoolId", "teacherId", "assignedDate");


--
-- Name: InventoryBatch_schoolId_id_key; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE UNIQUE INDEX "InventoryBatch_schoolId_id_key" ON public."InventoryBatch" USING btree ("schoolId", id);


--
-- Name: InventoryBatch_schoolId_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "InventoryBatch_schoolId_idx" ON public."InventoryBatch" USING btree ("schoolId");


--
-- Name: InventoryBatch_schoolId_itemId_quantityRemaining_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "InventoryBatch_schoolId_itemId_quantityRemaining_idx" ON public."InventoryBatch" USING btree ("schoolId", "itemId", "quantityRemaining");


--
-- Name: InventoryBatch_schoolId_itemId_receivedDate_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "InventoryBatch_schoolId_itemId_receivedDate_idx" ON public."InventoryBatch" USING btree ("schoolId", "itemId", "receivedDate");


--
-- Name: InventoryBatch_schoolId_vendorId_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "InventoryBatch_schoolId_vendorId_idx" ON public."InventoryBatch" USING btree ("schoolId", "vendorId");


--
-- Name: InventoryItem_schoolId_code_key; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE UNIQUE INDEX "InventoryItem_schoolId_code_key" ON public."InventoryItem" USING btree ("schoolId", code);


--
-- Name: InventoryItem_schoolId_id_key; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE UNIQUE INDEX "InventoryItem_schoolId_id_key" ON public."InventoryItem" USING btree ("schoolId", id);


--
-- Name: InventoryItem_schoolId_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "InventoryItem_schoolId_idx" ON public."InventoryItem" USING btree ("schoolId");


--
-- Name: InventoryItem_schoolId_isActive_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "InventoryItem_schoolId_isActive_idx" ON public."InventoryItem" USING btree ("schoolId", "isActive");


--
-- Name: InventoryMovement_schoolId_batchId_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "InventoryMovement_schoolId_batchId_idx" ON public."InventoryMovement" USING btree ("schoolId", "batchId");


--
-- Name: InventoryMovement_schoolId_id_key; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE UNIQUE INDEX "InventoryMovement_schoolId_id_key" ON public."InventoryMovement" USING btree ("schoolId", id);


--
-- Name: InventoryMovement_schoolId_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "InventoryMovement_schoolId_idx" ON public."InventoryMovement" USING btree ("schoolId");


--
-- Name: InventoryMovement_schoolId_itemId_date_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "InventoryMovement_schoolId_itemId_date_idx" ON public."InventoryMovement" USING btree ("schoolId", "itemId", date);


--
-- Name: InventoryMovement_schoolId_journalEntryId_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "InventoryMovement_schoolId_journalEntryId_idx" ON public."InventoryMovement" USING btree ("schoolId", "journalEntryId");


--
-- Name: JournalEntry_schoolId_date_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "JournalEntry_schoolId_date_idx" ON public."JournalEntry" USING btree ("schoolId", date);


--
-- Name: JournalEntry_schoolId_id_key; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE UNIQUE INDEX "JournalEntry_schoolId_id_key" ON public."JournalEntry" USING btree ("schoolId", id);


--
-- Name: JournalEntry_schoolId_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "JournalEntry_schoolId_idx" ON public."JournalEntry" USING btree ("schoolId");


--
-- Name: JournalEntry_schoolId_sourceType_sourceId_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "JournalEntry_schoolId_sourceType_sourceId_idx" ON public."JournalEntry" USING btree ("schoolId", "sourceType", "sourceId");


--
-- Name: JournalEntry_schoolId_voucherNumber_key; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE UNIQUE INDEX "JournalEntry_schoolId_voucherNumber_key" ON public."JournalEntry" USING btree ("schoolId", "voucherNumber");


--
-- Name: JournalEntry_schoolId_voucherType_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "JournalEntry_schoolId_voucherType_idx" ON public."JournalEntry" USING btree ("schoolId", "voucherType");


--
-- Name: JournalLine_schoolId_accountId_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "JournalLine_schoolId_accountId_idx" ON public."JournalLine" USING btree ("schoolId", "accountId");


--
-- Name: JournalLine_schoolId_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "JournalLine_schoolId_idx" ON public."JournalLine" USING btree ("schoolId");


--
-- Name: JournalLine_schoolId_journalEntryId_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "JournalLine_schoolId_journalEntryId_idx" ON public."JournalLine" USING btree ("schoolId", "journalEntryId");


--
-- Name: JournalLine_schoolId_partyType_partyId_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "JournalLine_schoolId_partyType_partyId_idx" ON public."JournalLine" USING btree ("schoolId", "partyType", "partyId");


--
-- Name: LibraryBookCopy_schoolId_addedAt_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "LibraryBookCopy_schoolId_addedAt_idx" ON public."LibraryBookCopy" USING btree ("schoolId", "addedAt");


--
-- Name: LibraryBookCopy_schoolId_barcode_key; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE UNIQUE INDEX "LibraryBookCopy_schoolId_barcode_key" ON public."LibraryBookCopy" USING btree ("schoolId", barcode);


--
-- Name: LibraryBookCopy_schoolId_bookId_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "LibraryBookCopy_schoolId_bookId_idx" ON public."LibraryBookCopy" USING btree ("schoolId", "bookId");


--
-- Name: LibraryBookCopy_schoolId_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "LibraryBookCopy_schoolId_idx" ON public."LibraryBookCopy" USING btree ("schoolId");


--
-- Name: LibraryBookCopy_schoolId_status_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "LibraryBookCopy_schoolId_status_idx" ON public."LibraryBookCopy" USING btree ("schoolId", status);


--
-- Name: LibraryBook_schoolId_author_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "LibraryBook_schoolId_author_idx" ON public."LibraryBook" USING btree ("schoolId", author);


--
-- Name: LibraryBook_schoolId_categoryId_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "LibraryBook_schoolId_categoryId_idx" ON public."LibraryBook" USING btree ("schoolId", "categoryId");


--
-- Name: LibraryBook_schoolId_createdAt_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "LibraryBook_schoolId_createdAt_idx" ON public."LibraryBook" USING btree ("schoolId", "createdAt");


--
-- Name: LibraryBook_schoolId_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "LibraryBook_schoolId_idx" ON public."LibraryBook" USING btree ("schoolId");


--
-- Name: LibraryBook_schoolId_isbn_key; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE UNIQUE INDEX "LibraryBook_schoolId_isbn_key" ON public."LibraryBook" USING btree ("schoolId", isbn);


--
-- Name: LibraryBook_schoolId_title_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "LibraryBook_schoolId_title_idx" ON public."LibraryBook" USING btree ("schoolId", title);


--
-- Name: LibraryCategory_schoolId_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "LibraryCategory_schoolId_idx" ON public."LibraryCategory" USING btree ("schoolId");


--
-- Name: LibraryCategory_schoolId_isActive_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "LibraryCategory_schoolId_isActive_idx" ON public."LibraryCategory" USING btree ("schoolId", "isActive");


--
-- Name: LibraryCategory_schoolId_name_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "LibraryCategory_schoolId_name_idx" ON public."LibraryCategory" USING btree ("schoolId", name);


--
-- Name: LibraryCategory_schoolId_name_key; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE UNIQUE INDEX "LibraryCategory_schoolId_name_key" ON public."LibraryCategory" USING btree ("schoolId", name);


--
-- Name: LibraryCategory_schoolId_slug_key; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE UNIQUE INDEX "LibraryCategory_schoolId_slug_key" ON public."LibraryCategory" USING btree ("schoolId", slug);


--
-- Name: LibrarySettings_schoolId_key; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE UNIQUE INDEX "LibrarySettings_schoolId_key" ON public."LibrarySettings" USING btree ("schoolId");


--
-- Name: LibraryTransaction_schoolId_bookId_status_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "LibraryTransaction_schoolId_bookId_status_idx" ON public."LibraryTransaction" USING btree ("schoolId", "bookId", status);


--
-- Name: LibraryTransaction_schoolId_copyBarcode_status_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "LibraryTransaction_schoolId_copyBarcode_status_idx" ON public."LibraryTransaction" USING btree ("schoolId", "copyBarcode", status);


--
-- Name: LibraryTransaction_schoolId_createdAt_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "LibraryTransaction_schoolId_createdAt_idx" ON public."LibraryTransaction" USING btree ("schoolId", "createdAt");


--
-- Name: LibraryTransaction_schoolId_dueDate_status_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "LibraryTransaction_schoolId_dueDate_status_idx" ON public."LibraryTransaction" USING btree ("schoolId", "dueDate", status);


--
-- Name: LibraryTransaction_schoolId_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "LibraryTransaction_schoolId_idx" ON public."LibraryTransaction" USING btree ("schoolId");


--
-- Name: LibraryTransaction_schoolId_userId_isFinePaid_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "LibraryTransaction_schoolId_userId_isFinePaid_idx" ON public."LibraryTransaction" USING btree ("schoolId", "userId", "isFinePaid");


--
-- Name: LibraryTransaction_schoolId_userId_status_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "LibraryTransaction_schoolId_userId_status_idx" ON public."LibraryTransaction" USING btree ("schoolId", "userId", status);


--
-- Name: Logbook_schoolId_classId_sessionDate_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "Logbook_schoolId_classId_sessionDate_idx" ON public."Logbook" USING btree ("schoolId", "classId", "sessionDate");


--
-- Name: Logbook_schoolId_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "Logbook_schoolId_idx" ON public."Logbook" USING btree ("schoolId");


--
-- Name: Logbook_schoolId_sessionDate_status_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "Logbook_schoolId_sessionDate_status_idx" ON public."Logbook" USING btree ("schoolId", "sessionDate", status);


--
-- Name: Logbook_schoolId_subjectId_sessionDate_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "Logbook_schoolId_subjectId_sessionDate_idx" ON public."Logbook" USING btree ("schoolId", "subjectId", "sessionDate");


--
-- Name: Logbook_schoolId_teacherId_sessionDate_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "Logbook_schoolId_teacherId_sessionDate_idx" ON public."Logbook" USING btree ("schoolId", "teacherId", "sessionDate");


--
-- Name: Logbook_schoolId_teacherId_status_sessionDate_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "Logbook_schoolId_teacherId_status_sessionDate_idx" ON public."Logbook" USING btree ("schoolId", "teacherId", status, "sessionDate");


--
-- Name: MonthlyBillingRun_schoolId_admissionId_billingMonth_key; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE UNIQUE INDEX "MonthlyBillingRun_schoolId_admissionId_billingMonth_key" ON public."MonthlyBillingRun" USING btree ("schoolId", "admissionId", "billingMonth");


--
-- Name: MonthlyBillingRun_schoolId_billingMonth_status_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "MonthlyBillingRun_schoolId_billingMonth_status_idx" ON public."MonthlyBillingRun" USING btree ("schoolId", "billingMonth", status);


--
-- Name: MonthlyBillingRun_schoolId_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "MonthlyBillingRun_schoolId_idx" ON public."MonthlyBillingRun" USING btree ("schoolId");


--
-- Name: MonthlyBillingRun_schoolId_studentUserId_billingMonth_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "MonthlyBillingRun_schoolId_studentUserId_billingMonth_idx" ON public."MonthlyBillingRun" USING btree ("schoolId", "studentUserId", "billingMonth");


--
-- Name: Notice_schoolId_createdAt_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "Notice_schoolId_createdAt_idx" ON public."Notice" USING btree ("schoolId", "createdAt");


--
-- Name: Notice_schoolId_expiresAt_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "Notice_schoolId_expiresAt_idx" ON public."Notice" USING btree ("schoolId", "expiresAt");


--
-- Name: Notice_schoolId_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "Notice_schoolId_idx" ON public."Notice" USING btree ("schoolId");


--
-- Name: Notice_schoolId_isActive_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "Notice_schoolId_isActive_idx" ON public."Notice" USING btree ("schoolId", "isActive");


--
-- Name: Notice_schoolId_type_isActive_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "Notice_schoolId_type_isActive_idx" ON public."Notice" USING btree ("schoolId", type, "isActive");


--
-- Name: PasswordResetToken_schoolId_userId_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "PasswordResetToken_schoolId_userId_idx" ON public."PasswordResetToken" USING btree ("schoolId", "userId");


--
-- Name: PasswordResetToken_tokenHash_key; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE UNIQUE INDEX "PasswordResetToken_tokenHash_key" ON public."PasswordResetToken" USING btree ("tokenHash");


--
-- Name: PayrollPeriod_journalEntryId_key; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE UNIQUE INDEX "PayrollPeriod_journalEntryId_key" ON public."PayrollPeriod" USING btree ("journalEntryId");


--
-- Name: PayrollPeriod_schoolId_bsYear_bsMonth_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "PayrollPeriod_schoolId_bsYear_bsMonth_idx" ON public."PayrollPeriod" USING btree ("schoolId", "bsYear", "bsMonth");


--
-- Name: PayrollPeriod_schoolId_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "PayrollPeriod_schoolId_idx" ON public."PayrollPeriod" USING btree ("schoolId");


--
-- Name: PayrollPeriod_schoolId_userId_bsYear_bsMonth_key; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE UNIQUE INDEX "PayrollPeriod_schoolId_userId_bsYear_bsMonth_key" ON public."PayrollPeriod" USING btree ("schoolId", "userId", "bsYear", "bsMonth");


--
-- Name: PayrollPeriod_schoolId_userId_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "PayrollPeriod_schoolId_userId_idx" ON public."PayrollPeriod" USING btree ("schoolId", "userId");


--
-- Name: PlatformAdmin_email_key; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE UNIQUE INDEX "PlatformAdmin_email_key" ON public."PlatformAdmin" USING btree (email);


--
-- Name: PromotionBatch_schoolId_createdAt_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "PromotionBatch_schoolId_createdAt_idx" ON public."PromotionBatch" USING btree ("schoolId", "createdAt");


--
-- Name: PromotionBatch_schoolId_createdBy_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "PromotionBatch_schoolId_createdBy_idx" ON public."PromotionBatch" USING btree ("schoolId", "createdBy");


--
-- Name: PromotionBatch_schoolId_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "PromotionBatch_schoolId_idx" ON public."PromotionBatch" USING btree ("schoolId");


--
-- Name: PromotionBatch_schoolId_targetClassId_academicYear_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "PromotionBatch_schoolId_targetClassId_academicYear_idx" ON public."PromotionBatch" USING btree ("schoolId", "targetClassId", "academicYear");


--
-- Name: PurchaseBillLine_schoolId_id_key; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE UNIQUE INDEX "PurchaseBillLine_schoolId_id_key" ON public."PurchaseBillLine" USING btree ("schoolId", id);


--
-- Name: PurchaseBillLine_schoolId_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "PurchaseBillLine_schoolId_idx" ON public."PurchaseBillLine" USING btree ("schoolId");


--
-- Name: PurchaseBillLine_schoolId_itemId_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "PurchaseBillLine_schoolId_itemId_idx" ON public."PurchaseBillLine" USING btree ("schoolId", "itemId");


--
-- Name: PurchaseBillLine_schoolId_movementId_key; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE UNIQUE INDEX "PurchaseBillLine_schoolId_movementId_key" ON public."PurchaseBillLine" USING btree ("schoolId", "movementId");


--
-- Name: PurchaseBillLine_schoolId_purchaseBillId_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "PurchaseBillLine_schoolId_purchaseBillId_idx" ON public."PurchaseBillLine" USING btree ("schoolId", "purchaseBillId");


--
-- Name: PurchaseBill_schoolId_billDate_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "PurchaseBill_schoolId_billDate_idx" ON public."PurchaseBill" USING btree ("schoolId", "billDate");


--
-- Name: PurchaseBill_schoolId_id_key; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE UNIQUE INDEX "PurchaseBill_schoolId_id_key" ON public."PurchaseBill" USING btree ("schoolId", id);


--
-- Name: PurchaseBill_schoolId_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "PurchaseBill_schoolId_idx" ON public."PurchaseBill" USING btree ("schoolId");


--
-- Name: PurchaseBill_schoolId_journalEntryId_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "PurchaseBill_schoolId_journalEntryId_idx" ON public."PurchaseBill" USING btree ("schoolId", "journalEntryId");


--
-- Name: PurchaseBill_schoolId_vendorId_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "PurchaseBill_schoolId_vendorId_idx" ON public."PurchaseBill" USING btree ("schoolId", "vendorId");


--
-- Name: RolePermission_schoolId_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "RolePermission_schoolId_idx" ON public."RolePermission" USING btree ("schoolId");


--
-- Name: RolePermission_schoolId_role_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "RolePermission_schoolId_role_idx" ON public."RolePermission" USING btree ("schoolId", role);


--
-- Name: RolePermission_schoolId_role_key; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE UNIQUE INDEX "RolePermission_schoolId_role_key" ON public."RolePermission" USING btree ("schoolId", role);


--
-- Name: Schedule_schoolId_academicYear_isActive_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "Schedule_schoolId_academicYear_isActive_idx" ON public."Schedule" USING btree ("schoolId", "academicYear", "isActive");


--
-- Name: Schedule_schoolId_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "Schedule_schoolId_idx" ON public."Schedule" USING btree ("schoolId");


--
-- Name: Schedule_schoolId_isActive_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "Schedule_schoolId_isActive_idx" ON public."Schedule" USING btree ("schoolId", "isActive");


--
-- Name: Schedule_schoolId_teacherId_isActive_effectiveFrom_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "Schedule_schoolId_teacherId_isActive_effectiveFrom_idx" ON public."Schedule" USING btree ("schoolId", "teacherId", "isActive", "effectiveFrom");


--
-- Name: ScholarshipScheme_schoolId_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "ScholarshipScheme_schoolId_idx" ON public."ScholarshipScheme" USING btree ("schoolId");


--
-- Name: ScholarshipScheme_schoolId_isActive_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "ScholarshipScheme_schoolId_isActive_idx" ON public."ScholarshipScheme" USING btree ("schoolId", "isActive");


--
-- Name: SchoolFeature_schoolId_featureKey_key; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE UNIQUE INDEX "SchoolFeature_schoolId_featureKey_key" ON public."SchoolFeature" USING btree ("schoolId", "featureKey");


--
-- Name: SchoolFeature_schoolId_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "SchoolFeature_schoolId_idx" ON public."SchoolFeature" USING btree ("schoolId");


--
-- Name: School_slug_key; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE UNIQUE INDEX "School_slug_key" ON public."School" USING btree (slug);


--
-- Name: StaffAttendance_schoolId_date_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "StaffAttendance_schoolId_date_idx" ON public."StaffAttendance" USING btree ("schoolId", date);


--
-- Name: StaffAttendance_schoolId_userId_date_key; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE UNIQUE INDEX "StaffAttendance_schoolId_userId_date_key" ON public."StaffAttendance" USING btree ("schoolId", "userId", date);


--
-- Name: StaffSalaryProfile_schoolId_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "StaffSalaryProfile_schoolId_idx" ON public."StaffSalaryProfile" USING btree ("schoolId");


--
-- Name: StaffSalaryProfile_userId_key; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE UNIQUE INDEX "StaffSalaryProfile_userId_key" ON public."StaffSalaryProfile" USING btree ("userId");


--
-- Name: StudentAttendance_schoolId_date_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "StudentAttendance_schoolId_date_idx" ON public."StudentAttendance" USING btree ("schoolId", date);


--
-- Name: StudentAttendance_schoolId_userId_date_key; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE UNIQUE INDEX "StudentAttendance_schoolId_userId_date_key" ON public."StudentAttendance" USING btree ("schoolId", "userId", date);


--
-- Name: StudentBulkImportBatch_schoolId_contentHash_key; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE UNIQUE INDEX "StudentBulkImportBatch_schoolId_contentHash_key" ON public."StudentBulkImportBatch" USING btree ("schoolId", "contentHash");


--
-- Name: StudentBulkImportBatch_schoolId_id_key; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE UNIQUE INDEX "StudentBulkImportBatch_schoolId_id_key" ON public."StudentBulkImportBatch" USING btree ("schoolId", id);


--
-- Name: StudentBulkImportBatch_schoolId_status_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "StudentBulkImportBatch_schoolId_status_idx" ON public."StudentBulkImportBatch" USING btree ("schoolId", status);


--
-- Name: StudentBulkImportRow_schoolId_batchId_rowNumber_key; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE UNIQUE INDEX "StudentBulkImportRow_schoolId_batchId_rowNumber_key" ON public."StudentBulkImportRow" USING btree ("schoolId", "batchId", "rowNumber");


--
-- Name: StudentBulkImportRow_schoolId_batchId_status_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "StudentBulkImportRow_schoolId_batchId_status_idx" ON public."StudentBulkImportRow" USING btree ("schoolId", "batchId", status);


--
-- Name: StudentDocument_schoolId_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "StudentDocument_schoolId_idx" ON public."StudentDocument" USING btree ("schoolId");


--
-- Name: StudentDocument_schoolId_studentId_category_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "StudentDocument_schoolId_studentId_category_idx" ON public."StudentDocument" USING btree ("schoolId", "studentId", category);


--
-- Name: StudentDocument_schoolId_uploadedAt_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "StudentDocument_schoolId_uploadedAt_idx" ON public."StudentDocument" USING btree ("schoolId", "uploadedAt");


--
-- Name: StudentGuardianLink_schoolId_guardianId_relationship_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "StudentGuardianLink_schoolId_guardianId_relationship_idx" ON public."StudentGuardianLink" USING btree ("schoolId", "guardianId", relationship);


--
-- Name: StudentGuardianLink_schoolId_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "StudentGuardianLink_schoolId_idx" ON public."StudentGuardianLink" USING btree ("schoolId");


--
-- Name: StudentGuardianLink_schoolId_studentId_isPrimary_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "StudentGuardianLink_schoolId_studentId_isPrimary_idx" ON public."StudentGuardianLink" USING btree ("schoolId", "studentId", "isPrimary");


--
-- Name: StudentGuardianLink_studentId_guardianId_key; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE UNIQUE INDEX "StudentGuardianLink_studentId_guardianId_key" ON public."StudentGuardianLink" USING btree ("studentId", "guardianId");


--
-- Name: StudentOptionalSubject_schoolId_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "StudentOptionalSubject_schoolId_idx" ON public."StudentOptionalSubject" USING btree ("schoolId");


--
-- Name: StudentOptionalSubject_schoolId_studentId_academicYear_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "StudentOptionalSubject_schoolId_studentId_academicYear_idx" ON public."StudentOptionalSubject" USING btree ("schoolId", "studentId", "academicYear");


--
-- Name: StudentOptionalSubject_schoolId_subjectId_academicYear_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "StudentOptionalSubject_schoolId_subjectId_academicYear_idx" ON public."StudentOptionalSubject" USING btree ("schoolId", "subjectId", "academicYear");


--
-- Name: StudentProfile_schoolId_admissionDate_status_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "StudentProfile_schoolId_admissionDate_status_idx" ON public."StudentProfile" USING btree ("schoolId", "admissionDate", status);


--
-- Name: StudentProfile_schoolId_admissionNumber_key; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE UNIQUE INDEX "StudentProfile_schoolId_admissionNumber_key" ON public."StudentProfile" USING btree ("schoolId", "admissionNumber");


--
-- Name: StudentProfile_schoolId_batchId_status_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "StudentProfile_schoolId_batchId_status_idx" ON public."StudentProfile" USING btree ("schoolId", "batchId", status);


--
-- Name: StudentProfile_schoolId_classId_sectionId_status_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "StudentProfile_schoolId_classId_sectionId_status_idx" ON public."StudentProfile" USING btree ("schoolId", "classId", "sectionId", status);


--
-- Name: StudentProfile_schoolId_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "StudentProfile_schoolId_idx" ON public."StudentProfile" USING btree ("schoolId");


--
-- Name: StudentProfile_schoolId_rollNumber_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "StudentProfile_schoolId_rollNumber_idx" ON public."StudentProfile" USING btree ("schoolId", "rollNumber");


--
-- Name: StudentProfile_schoolId_status_academicYear_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "StudentProfile_schoolId_status_academicYear_idx" ON public."StudentProfile" USING btree ("schoolId", status, "academicYear");


--
-- Name: StudentProfile_userId_key; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE UNIQUE INDEX "StudentProfile_userId_key" ON public."StudentProfile" USING btree ("userId");


--
-- Name: StudentScholarship_schoolId_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "StudentScholarship_schoolId_idx" ON public."StudentScholarship" USING btree ("schoolId");


--
-- Name: StudentScholarship_schoolId_schemeId_status_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "StudentScholarship_schoolId_schemeId_status_idx" ON public."StudentScholarship" USING btree ("schoolId", "schemeId", status);


--
-- Name: StudentScholarship_schoolId_studentId_status_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "StudentScholarship_schoolId_studentId_status_idx" ON public."StudentScholarship" USING btree ("schoolId", "studentId", status);


--
-- Name: StudentScholarship_studentId_schemeId_key; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE UNIQUE INDEX "StudentScholarship_studentId_schemeId_key" ON public."StudentScholarship" USING btree ("studentId", "schemeId");


--
-- Name: StudentTimelineEntry_schoolId_category_occurredAt_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "StudentTimelineEntry_schoolId_category_occurredAt_idx" ON public."StudentTimelineEntry" USING btree ("schoolId", category, "occurredAt");


--
-- Name: StudentTimelineEntry_schoolId_entryType_occurredAt_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "StudentTimelineEntry_schoolId_entryType_occurredAt_idx" ON public."StudentTimelineEntry" USING btree ("schoolId", "entryType", "occurredAt");


--
-- Name: StudentTimelineEntry_schoolId_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "StudentTimelineEntry_schoolId_idx" ON public."StudentTimelineEntry" USING btree ("schoolId");


--
-- Name: StudentTimelineEntry_schoolId_studentId_occurredAt_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "StudentTimelineEntry_schoolId_studentId_occurredAt_idx" ON public."StudentTimelineEntry" USING btree ("schoolId", "studentId", "occurredAt");


--
-- Name: Subject_schoolId_category_isActive_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "Subject_schoolId_category_isActive_idx" ON public."Subject" USING btree ("schoolId", category, "isActive");


--
-- Name: Subject_schoolId_classId_isActive_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "Subject_schoolId_classId_isActive_idx" ON public."Subject" USING btree ("schoolId", "classId", "isActive");


--
-- Name: Subject_schoolId_code_classId_key; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE UNIQUE INDEX "Subject_schoolId_code_classId_key" ON public."Subject" USING btree ("schoolId", code, "classId");


--
-- Name: Subject_schoolId_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "Subject_schoolId_idx" ON public."Subject" USING btree ("schoolId");


--
-- Name: Subject_schoolId_name_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "Subject_schoolId_name_idx" ON public."Subject" USING btree ("schoolId", name);


--
-- Name: Syllabus_schoolId_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "Syllabus_schoolId_idx" ON public."Syllabus" USING btree ("schoolId");


--
-- Name: Syllabus_schoolId_isActive_subjectId_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "Syllabus_schoolId_isActive_subjectId_idx" ON public."Syllabus" USING btree ("schoolId", "isActive", "subjectId");


--
-- Name: Syllabus_schoolId_subjectId_academicYear_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "Syllabus_schoolId_subjectId_academicYear_idx" ON public."Syllabus" USING btree ("schoolId", "subjectId", "academicYear");


--
-- Name: Syllabus_schoolId_subjectId_classId_isActive_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "Syllabus_schoolId_subjectId_classId_isActive_idx" ON public."Syllabus" USING btree ("schoolId", "subjectId", "classId", "isActive");


--
-- Name: TransportLocation_schoolId_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "TransportLocation_schoolId_idx" ON public."TransportLocation" USING btree ("schoolId");


--
-- Name: TransportLocation_schoolId_isActive_name_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "TransportLocation_schoolId_isActive_name_idx" ON public."TransportLocation" USING btree ("schoolId", "isActive", name);


--
-- Name: TransportLocation_schoolId_name_key; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE UNIQUE INDEX "TransportLocation_schoolId_name_key" ON public."TransportLocation" USING btree ("schoolId", name);


--
-- Name: TransportRouteFare_routeId_fromStopId_toStopId_key; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE UNIQUE INDEX "TransportRouteFare_routeId_fromStopId_toStopId_key" ON public."TransportRouteFare" USING btree ("routeId", "fromStopId", "toStopId");


--
-- Name: TransportRouteFare_schoolId_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "TransportRouteFare_schoolId_idx" ON public."TransportRouteFare" USING btree ("schoolId");


--
-- Name: TransportRouteFare_schoolId_routeId_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "TransportRouteFare_schoolId_routeId_idx" ON public."TransportRouteFare" USING btree ("schoolId", "routeId");


--
-- Name: TransportRouteStop_routeId_locationId_key; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE UNIQUE INDEX "TransportRouteStop_routeId_locationId_key" ON public."TransportRouteStop" USING btree ("routeId", "locationId");


--
-- Name: TransportRouteStop_routeId_sequence_key; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE UNIQUE INDEX "TransportRouteStop_routeId_sequence_key" ON public."TransportRouteStop" USING btree ("routeId", sequence);


--
-- Name: TransportRouteStop_schoolId_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "TransportRouteStop_schoolId_idx" ON public."TransportRouteStop" USING btree ("schoolId");


--
-- Name: TransportRouteStop_schoolId_routeId_sequence_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "TransportRouteStop_schoolId_routeId_sequence_idx" ON public."TransportRouteStop" USING btree ("schoolId", "routeId", sequence);


--
-- Name: TransportRoute_schoolId_code_key; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE UNIQUE INDEX "TransportRoute_schoolId_code_key" ON public."TransportRoute" USING btree ("schoolId", code);


--
-- Name: TransportRoute_schoolId_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "TransportRoute_schoolId_idx" ON public."TransportRoute" USING btree ("schoolId");


--
-- Name: TransportRoute_schoolId_isActive_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "TransportRoute_schoolId_isActive_idx" ON public."TransportRoute" USING btree ("schoolId", "isActive");


--
-- Name: TransportRoute_schoolId_startLocationId_endLocationId_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "TransportRoute_schoolId_startLocationId_endLocationId_idx" ON public."TransportRoute" USING btree ("schoolId", "startLocationId", "endLocationId");


--
-- Name: TransportStaffAssignment_schoolId_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "TransportStaffAssignment_schoolId_idx" ON public."TransportStaffAssignment" USING btree ("schoolId");


--
-- Name: TransportStaffAssignment_schoolId_staffId_isActive_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "TransportStaffAssignment_schoolId_staffId_isActive_idx" ON public."TransportStaffAssignment" USING btree ("schoolId", "staffId", "isActive");


--
-- Name: TransportStaffAssignment_schoolId_vehicleId_isActive_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "TransportStaffAssignment_schoolId_vehicleId_isActive_idx" ON public."TransportStaffAssignment" USING btree ("schoolId", "vehicleId", "isActive");


--
-- Name: TransportStaff_schoolId_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "TransportStaff_schoolId_idx" ON public."TransportStaff" USING btree ("schoolId");


--
-- Name: TransportStaff_schoolId_role_isActive_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "TransportStaff_schoolId_role_isActive_idx" ON public."TransportStaff" USING btree ("schoolId", role, "isActive");


--
-- Name: TransportStaff_userId_key; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE UNIQUE INDEX "TransportStaff_userId_key" ON public."TransportStaff" USING btree ("userId");


--
-- Name: TransportSubscription_schoolId_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "TransportSubscription_schoolId_idx" ON public."TransportSubscription" USING btree ("schoolId");


--
-- Name: TransportSubscription_schoolId_routeId_status_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "TransportSubscription_schoolId_routeId_status_idx" ON public."TransportSubscription" USING btree ("schoolId", "routeId", status);


--
-- Name: TransportSubscription_schoolId_studentUserId_status_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "TransportSubscription_schoolId_studentUserId_status_idx" ON public."TransportSubscription" USING btree ("schoolId", "studentUserId", status);


--
-- Name: TransportVehicle_schoolId_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "TransportVehicle_schoolId_idx" ON public."TransportVehicle" USING btree ("schoolId");


--
-- Name: TransportVehicle_schoolId_isActive_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "TransportVehicle_schoolId_isActive_idx" ON public."TransportVehicle" USING btree ("schoolId", "isActive");


--
-- Name: TransportVehicle_schoolId_registrationNo_key; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE UNIQUE INDEX "TransportVehicle_schoolId_registrationNo_key" ON public."TransportVehicle" USING btree ("schoolId", "registrationNo");


--
-- Name: TransportVehicle_schoolId_routeId_isActive_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "TransportVehicle_schoolId_routeId_isActive_idx" ON public."TransportVehicle" USING btree ("schoolId", "routeId", "isActive");


--
-- Name: User_schoolId_biometricId_key; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE UNIQUE INDEX "User_schoolId_biometricId_key" ON public."User" USING btree ("schoolId", "biometricId");


--
-- Name: User_schoolId_email_key; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE UNIQUE INDEX "User_schoolId_email_key" ON public."User" USING btree ("schoolId", email);


--
-- Name: User_schoolId_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "User_schoolId_idx" ON public."User" USING btree ("schoolId");


--
-- Name: User_schoolId_phone_key; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE UNIQUE INDEX "User_schoolId_phone_key" ON public."User" USING btree ("schoolId", phone);


--
-- Name: User_schoolId_username_key; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE UNIQUE INDEX "User_schoolId_username_key" ON public."User" USING btree ("schoolId", username);


--
-- Name: VendorPaymentAllocation_schoolId_expenseEntryId_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "VendorPaymentAllocation_schoolId_expenseEntryId_idx" ON public."VendorPaymentAllocation" USING btree ("schoolId", "expenseEntryId");


--
-- Name: VendorPaymentAllocation_schoolId_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "VendorPaymentAllocation_schoolId_idx" ON public."VendorPaymentAllocation" USING btree ("schoolId");


--
-- Name: VendorPaymentAllocation_schoolId_paymentEntryId_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "VendorPaymentAllocation_schoolId_paymentEntryId_idx" ON public."VendorPaymentAllocation" USING btree ("schoolId", "paymentEntryId");


--
-- Name: VendorPaymentAllocation_schoolId_purchaseBillId_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "VendorPaymentAllocation_schoolId_purchaseBillId_idx" ON public."VendorPaymentAllocation" USING btree ("schoolId", "purchaseBillId");


--
-- Name: VendorPaymentAllocation_schoolId_vendorId_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "VendorPaymentAllocation_schoolId_vendorId_idx" ON public."VendorPaymentAllocation" USING btree ("schoolId", "vendorId");


--
-- Name: Vendor_schoolId_id_key; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE UNIQUE INDEX "Vendor_schoolId_id_key" ON public."Vendor" USING btree ("schoolId", id);


--
-- Name: Vendor_schoolId_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "Vendor_schoolId_idx" ON public."Vendor" USING btree ("schoolId");


--
-- Name: Vendor_schoolId_isActive_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "Vendor_schoolId_isActive_idx" ON public."Vendor" USING btree ("schoolId", "isActive");


--
-- Name: Vendor_schoolId_name_key; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE UNIQUE INDEX "Vendor_schoolId_name_key" ON public."Vendor" USING btree ("schoolId", name);


--
-- Name: VoucherSequence_schoolId_idx; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE INDEX "VoucherSequence_schoolId_idx" ON public."VoucherSequence" USING btree ("schoolId");


--
-- Name: VoucherSequence_schoolId_prefix_key; Type: INDEX; Schema: public; Owner: sikshyastra
--

CREATE UNIQUE INDEX "VoucherSequence_schoolId_prefix_key" ON public."VoucherSequence" USING btree ("schoolId", prefix);


--
-- Name: AcademicYear AcademicYear_schoolId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."AcademicYear"
    ADD CONSTRAINT "AcademicYear_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES public."School"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: Account Account_schoolId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."Account"
    ADD CONSTRAINT "Account_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES public."School"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: Account Account_schoolId_parentId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."Account"
    ADD CONSTRAINT "Account_schoolId_parentId_fkey" FOREIGN KEY ("schoolId", "parentId") REFERENCES public."Account"("schoolId", id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: AccountingAdmission AccountingAdmission_schoolId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."AccountingAdmission"
    ADD CONSTRAINT "AccountingAdmission_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES public."School"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: AccountingFeeRule AccountingFeeRule_schoolId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."AccountingFeeRule"
    ADD CONSTRAINT "AccountingFeeRule_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES public."School"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: AccountingLedgerEntry AccountingLedgerEntry_schoolId_admissionId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."AccountingLedgerEntry"
    ADD CONSTRAINT "AccountingLedgerEntry_schoolId_admissionId_fkey" FOREIGN KEY ("schoolId", "admissionId") REFERENCES public."AccountingAdmission"("schoolId", id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: AccountingLedgerEntry AccountingLedgerEntry_schoolId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."AccountingLedgerEntry"
    ADD CONSTRAINT "AccountingLedgerEntry_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES public."School"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: AccountingPaymentAllocation AccountingPaymentAllocation_schoolId_admissionId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."AccountingPaymentAllocation"
    ADD CONSTRAINT "AccountingPaymentAllocation_schoolId_admissionId_fkey" FOREIGN KEY ("schoolId", "admissionId") REFERENCES public."AccountingAdmission"("schoolId", id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: AccountingPaymentAllocation AccountingPaymentAllocation_schoolId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."AccountingPaymentAllocation"
    ADD CONSTRAINT "AccountingPaymentAllocation_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES public."School"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: AccountingPaymentAllocation AccountingPaymentAllocation_schoolId_paymentEntryId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."AccountingPaymentAllocation"
    ADD CONSTRAINT "AccountingPaymentAllocation_schoolId_paymentEntryId_fkey" FOREIGN KEY ("schoolId", "paymentEntryId") REFERENCES public."AccountingLedgerEntry"("schoolId", id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: AccountingReceipt AccountingReceipt_schoolId_admissionId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."AccountingReceipt"
    ADD CONSTRAINT "AccountingReceipt_schoolId_admissionId_fkey" FOREIGN KEY ("schoolId", "admissionId") REFERENCES public."AccountingAdmission"("schoolId", id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: AccountingReceipt AccountingReceipt_schoolId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."AccountingReceipt"
    ADD CONSTRAINT "AccountingReceipt_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES public."School"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: AnonymousMessageReply AnonymousMessageReply_messageId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."AnonymousMessageReply"
    ADD CONSTRAINT "AnonymousMessageReply_messageId_fkey" FOREIGN KEY ("messageId") REFERENCES public."AnonymousMessage"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: AnonymousMessageReply AnonymousMessageReply_schoolId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."AnonymousMessageReply"
    ADD CONSTRAINT "AnonymousMessageReply_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES public."School"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: AnonymousMessage AnonymousMessage_schoolId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."AnonymousMessage"
    ADD CONSTRAINT "AnonymousMessage_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES public."School"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: AnonymousMessage AnonymousMessage_senderId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."AnonymousMessage"
    ADD CONSTRAINT "AnonymousMessage_senderId_fkey" FOREIGN KEY ("senderId") REFERENCES public."User"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: AssetDepreciationEntry AssetDepreciationEntry_schoolId_assetId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."AssetDepreciationEntry"
    ADD CONSTRAINT "AssetDepreciationEntry_schoolId_assetId_fkey" FOREIGN KEY ("schoolId", "assetId") REFERENCES public."Asset"("schoolId", id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: AssetDepreciationEntry AssetDepreciationEntry_schoolId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."AssetDepreciationEntry"
    ADD CONSTRAINT "AssetDepreciationEntry_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES public."School"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: AssetDepreciationEntry AssetDepreciationEntry_schoolId_journalEntryId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."AssetDepreciationEntry"
    ADD CONSTRAINT "AssetDepreciationEntry_schoolId_journalEntryId_fkey" FOREIGN KEY ("schoolId", "journalEntryId") REFERENCES public."JournalEntry"("schoolId", id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: Asset Asset_schoolId_acquisitionJournalEntryId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."Asset"
    ADD CONSTRAINT "Asset_schoolId_acquisitionJournalEntryId_fkey" FOREIGN KEY ("schoolId", "acquisitionJournalEntryId") REFERENCES public."JournalEntry"("schoolId", id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: Asset Asset_schoolId_assetAccountId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."Asset"
    ADD CONSTRAINT "Asset_schoolId_assetAccountId_fkey" FOREIGN KEY ("schoolId", "assetAccountId") REFERENCES public."Account"("schoolId", id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: Asset Asset_schoolId_depreciationAccountId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."Asset"
    ADD CONSTRAINT "Asset_schoolId_depreciationAccountId_fkey" FOREIGN KEY ("schoolId", "depreciationAccountId") REFERENCES public."Account"("schoolId", id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: Asset Asset_schoolId_disposalJournalEntryId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."Asset"
    ADD CONSTRAINT "Asset_schoolId_disposalJournalEntryId_fkey" FOREIGN KEY ("schoolId", "disposalJournalEntryId") REFERENCES public."JournalEntry"("schoolId", id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: Asset Asset_schoolId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."Asset"
    ADD CONSTRAINT "Asset_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES public."School"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: AttendanceLog AttendanceLog_schoolId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."AttendanceLog"
    ADD CONSTRAINT "AttendanceLog_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES public."School"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: AttendanceLog AttendanceLog_userId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."AttendanceLog"
    ADD CONSTRAINT "AttendanceLog_userId_fkey" FOREIGN KEY ("userId") REFERENCES public."User"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: Batch Batch_schoolId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."Batch"
    ADD CONSTRAINT "Batch_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES public."School"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: Class Class_schoolId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."Class"
    ADD CONSTRAINT "Class_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES public."School"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: Department Department_headUserId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."Department"
    ADD CONSTRAINT "Department_headUserId_fkey" FOREIGN KEY ("headUserId") REFERENCES public."User"(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: Department Department_schoolId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."Department"
    ADD CONSTRAINT "Department_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES public."School"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: EmailLog EmailLog_schoolId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."EmailLog"
    ADD CONSTRAINT "EmailLog_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES public."School"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: ExamAuditLog ExamAuditLog_examId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."ExamAuditLog"
    ADD CONSTRAINT "ExamAuditLog_examId_fkey" FOREIGN KEY ("examId") REFERENCES public."Exam"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: ExamAuditLog ExamAuditLog_schoolId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."ExamAuditLog"
    ADD CONSTRAINT "ExamAuditLog_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES public."School"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: ExamResultAssignment ExamResultAssignment_examId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."ExamResultAssignment"
    ADD CONSTRAINT "ExamResultAssignment_examId_fkey" FOREIGN KEY ("examId") REFERENCES public."Exam"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: ExamResultAssignment ExamResultAssignment_schoolId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."ExamResultAssignment"
    ADD CONSTRAINT "ExamResultAssignment_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES public."School"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: ExamResult ExamResult_examId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."ExamResult"
    ADD CONSTRAINT "ExamResult_examId_fkey" FOREIGN KEY ("examId") REFERENCES public."Exam"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: ExamResult ExamResult_schoolId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."ExamResult"
    ADD CONSTRAINT "ExamResult_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES public."School"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: ExamSchedule ExamSchedule_examId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."ExamSchedule"
    ADD CONSTRAINT "ExamSchedule_examId_fkey" FOREIGN KEY ("examId") REFERENCES public."Exam"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: ExamSchedule ExamSchedule_schoolId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."ExamSchedule"
    ADD CONSTRAINT "ExamSchedule_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES public."School"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: ExamVersion ExamVersion_examId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."ExamVersion"
    ADD CONSTRAINT "ExamVersion_examId_fkey" FOREIGN KEY ("examId") REFERENCES public."Exam"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: ExamVersion ExamVersion_schoolId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."ExamVersion"
    ADD CONSTRAINT "ExamVersion_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES public."School"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: Exam Exam_schoolId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."Exam"
    ADD CONSTRAINT "Exam_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES public."School"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: ExpenseEntryLine ExpenseEntryLine_schoolId_accountId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."ExpenseEntryLine"
    ADD CONSTRAINT "ExpenseEntryLine_schoolId_accountId_fkey" FOREIGN KEY ("schoolId", "accountId") REFERENCES public."Account"("schoolId", id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: ExpenseEntryLine ExpenseEntryLine_schoolId_expenseEntryId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."ExpenseEntryLine"
    ADD CONSTRAINT "ExpenseEntryLine_schoolId_expenseEntryId_fkey" FOREIGN KEY ("schoolId", "expenseEntryId") REFERENCES public."ExpenseEntry"("schoolId", id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: ExpenseEntryLine ExpenseEntryLine_schoolId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."ExpenseEntryLine"
    ADD CONSTRAINT "ExpenseEntryLine_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES public."School"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: ExpenseEntry ExpenseEntry_schoolId_cashOrBankAccountId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."ExpenseEntry"
    ADD CONSTRAINT "ExpenseEntry_schoolId_cashOrBankAccountId_fkey" FOREIGN KEY ("schoolId", "cashOrBankAccountId") REFERENCES public."Account"("schoolId", id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: ExpenseEntry ExpenseEntry_schoolId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."ExpenseEntry"
    ADD CONSTRAINT "ExpenseEntry_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES public."School"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: ExpenseEntry ExpenseEntry_schoolId_journalEntryId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."ExpenseEntry"
    ADD CONSTRAINT "ExpenseEntry_schoolId_journalEntryId_fkey" FOREIGN KEY ("schoolId", "journalEntryId") REFERENCES public."JournalEntry"("schoolId", id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: ExpenseEntry ExpenseEntry_schoolId_payableAccountId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."ExpenseEntry"
    ADD CONSTRAINT "ExpenseEntry_schoolId_payableAccountId_fkey" FOREIGN KEY ("schoolId", "payableAccountId") REFERENCES public."Account"("schoolId", id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: ExpenseEntry ExpenseEntry_schoolId_vatAccountId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."ExpenseEntry"
    ADD CONSTRAINT "ExpenseEntry_schoolId_vatAccountId_fkey" FOREIGN KEY ("schoolId", "vatAccountId") REFERENCES public."Account"("schoolId", id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: ExpenseEntry ExpenseEntry_schoolId_vendorId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."ExpenseEntry"
    ADD CONSTRAINT "ExpenseEntry_schoolId_vendorId_fkey" FOREIGN KEY ("schoolId", "vendorId") REFERENCES public."Vendor"("schoolId", id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: GuardianProfile GuardianProfile_linkedUserId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."GuardianProfile"
    ADD CONSTRAINT "GuardianProfile_linkedUserId_fkey" FOREIGN KEY ("linkedUserId") REFERENCES public."User"(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: GuardianProfile GuardianProfile_schoolId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."GuardianProfile"
    ADD CONSTRAINT "GuardianProfile_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES public."School"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: Homework Homework_schoolId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."Homework"
    ADD CONSTRAINT "Homework_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES public."School"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: Homework Homework_subjectId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."Homework"
    ADD CONSTRAINT "Homework_subjectId_fkey" FOREIGN KEY ("subjectId") REFERENCES public."Subject"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: Homework Homework_teacherId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."Homework"
    ADD CONSTRAINT "Homework_teacherId_fkey" FOREIGN KEY ("teacherId") REFERENCES public."User"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: InventoryBatch InventoryBatch_schoolId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."InventoryBatch"
    ADD CONSTRAINT "InventoryBatch_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES public."School"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: InventoryBatch InventoryBatch_schoolId_itemId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."InventoryBatch"
    ADD CONSTRAINT "InventoryBatch_schoolId_itemId_fkey" FOREIGN KEY ("schoolId", "itemId") REFERENCES public."InventoryItem"("schoolId", id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: InventoryBatch InventoryBatch_schoolId_vendorId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."InventoryBatch"
    ADD CONSTRAINT "InventoryBatch_schoolId_vendorId_fkey" FOREIGN KEY ("schoolId", "vendorId") REFERENCES public."Vendor"("schoolId", id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: InventoryItem InventoryItem_schoolId_cogsAccountId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."InventoryItem"
    ADD CONSTRAINT "InventoryItem_schoolId_cogsAccountId_fkey" FOREIGN KEY ("schoolId", "cogsAccountId") REFERENCES public."Account"("schoolId", id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: InventoryItem InventoryItem_schoolId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."InventoryItem"
    ADD CONSTRAINT "InventoryItem_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES public."School"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: InventoryItem InventoryItem_schoolId_salesAccountId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."InventoryItem"
    ADD CONSTRAINT "InventoryItem_schoolId_salesAccountId_fkey" FOREIGN KEY ("schoolId", "salesAccountId") REFERENCES public."Account"("schoolId", id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: InventoryItem InventoryItem_schoolId_stockAccountId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."InventoryItem"
    ADD CONSTRAINT "InventoryItem_schoolId_stockAccountId_fkey" FOREIGN KEY ("schoolId", "stockAccountId") REFERENCES public."Account"("schoolId", id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: InventoryMovement InventoryMovement_schoolId_batchId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."InventoryMovement"
    ADD CONSTRAINT "InventoryMovement_schoolId_batchId_fkey" FOREIGN KEY ("schoolId", "batchId") REFERENCES public."InventoryBatch"("schoolId", id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: InventoryMovement InventoryMovement_schoolId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."InventoryMovement"
    ADD CONSTRAINT "InventoryMovement_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES public."School"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: InventoryMovement InventoryMovement_schoolId_itemId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."InventoryMovement"
    ADD CONSTRAINT "InventoryMovement_schoolId_itemId_fkey" FOREIGN KEY ("schoolId", "itemId") REFERENCES public."InventoryItem"("schoolId", id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: InventoryMovement InventoryMovement_schoolId_journalEntryId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."InventoryMovement"
    ADD CONSTRAINT "InventoryMovement_schoolId_journalEntryId_fkey" FOREIGN KEY ("schoolId", "journalEntryId") REFERENCES public."JournalEntry"("schoolId", id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: JournalEntry JournalEntry_schoolId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."JournalEntry"
    ADD CONSTRAINT "JournalEntry_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES public."School"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: JournalLine JournalLine_schoolId_accountId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."JournalLine"
    ADD CONSTRAINT "JournalLine_schoolId_accountId_fkey" FOREIGN KEY ("schoolId", "accountId") REFERENCES public."Account"("schoolId", id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: JournalLine JournalLine_schoolId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."JournalLine"
    ADD CONSTRAINT "JournalLine_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES public."School"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: JournalLine JournalLine_schoolId_journalEntryId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."JournalLine"
    ADD CONSTRAINT "JournalLine_schoolId_journalEntryId_fkey" FOREIGN KEY ("schoolId", "journalEntryId") REFERENCES public."JournalEntry"("schoolId", id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: LibraryBookCopy LibraryBookCopy_bookId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."LibraryBookCopy"
    ADD CONSTRAINT "LibraryBookCopy_bookId_fkey" FOREIGN KEY ("bookId") REFERENCES public."LibraryBook"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: LibraryBookCopy LibraryBookCopy_schoolId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."LibraryBookCopy"
    ADD CONSTRAINT "LibraryBookCopy_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES public."School"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: LibraryBook LibraryBook_categoryId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."LibraryBook"
    ADD CONSTRAINT "LibraryBook_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES public."LibraryCategory"(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: LibraryBook LibraryBook_schoolId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."LibraryBook"
    ADD CONSTRAINT "LibraryBook_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES public."School"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: LibraryCategory LibraryCategory_schoolId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."LibraryCategory"
    ADD CONSTRAINT "LibraryCategory_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES public."School"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: LibrarySettings LibrarySettings_schoolId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."LibrarySettings"
    ADD CONSTRAINT "LibrarySettings_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES public."School"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: LibraryTransaction LibraryTransaction_schoolId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."LibraryTransaction"
    ADD CONSTRAINT "LibraryTransaction_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES public."School"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: Logbook Logbook_scheduleId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."Logbook"
    ADD CONSTRAINT "Logbook_scheduleId_fkey" FOREIGN KEY ("scheduleId") REFERENCES public."Schedule"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: Logbook Logbook_schoolId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."Logbook"
    ADD CONSTRAINT "Logbook_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES public."School"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: Logbook Logbook_subjectId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."Logbook"
    ADD CONSTRAINT "Logbook_subjectId_fkey" FOREIGN KEY ("subjectId") REFERENCES public."Subject"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: Logbook Logbook_teacherId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."Logbook"
    ADD CONSTRAINT "Logbook_teacherId_fkey" FOREIGN KEY ("teacherId") REFERENCES public."User"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: MonthlyBillingRun MonthlyBillingRun_schoolId_admissionId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."MonthlyBillingRun"
    ADD CONSTRAINT "MonthlyBillingRun_schoolId_admissionId_fkey" FOREIGN KEY ("schoolId", "admissionId") REFERENCES public."AccountingAdmission"("schoolId", id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: MonthlyBillingRun MonthlyBillingRun_schoolId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."MonthlyBillingRun"
    ADD CONSTRAINT "MonthlyBillingRun_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES public."School"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: Notice Notice_createdBy_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."Notice"
    ADD CONSTRAINT "Notice_createdBy_fkey" FOREIGN KEY ("createdBy") REFERENCES public."User"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: Notice Notice_schoolId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."Notice"
    ADD CONSTRAINT "Notice_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES public."School"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: PasswordResetToken PasswordResetToken_schoolId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."PasswordResetToken"
    ADD CONSTRAINT "PasswordResetToken_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES public."School"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: PasswordResetToken PasswordResetToken_userId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."PasswordResetToken"
    ADD CONSTRAINT "PasswordResetToken_userId_fkey" FOREIGN KEY ("userId") REFERENCES public."User"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: PayrollPeriod PayrollPeriod_schoolId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."PayrollPeriod"
    ADD CONSTRAINT "PayrollPeriod_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES public."School"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: PayrollPeriod PayrollPeriod_schoolId_journalEntryId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."PayrollPeriod"
    ADD CONSTRAINT "PayrollPeriod_schoolId_journalEntryId_fkey" FOREIGN KEY ("schoolId", "journalEntryId") REFERENCES public."JournalEntry"("schoolId", id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: PayrollPeriod PayrollPeriod_userId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."PayrollPeriod"
    ADD CONSTRAINT "PayrollPeriod_userId_fkey" FOREIGN KEY ("userId") REFERENCES public."User"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: PromotionBatch PromotionBatch_schoolId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."PromotionBatch"
    ADD CONSTRAINT "PromotionBatch_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES public."School"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: PurchaseBillLine PurchaseBillLine_schoolId_accountId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."PurchaseBillLine"
    ADD CONSTRAINT "PurchaseBillLine_schoolId_accountId_fkey" FOREIGN KEY ("schoolId", "accountId") REFERENCES public."Account"("schoolId", id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: PurchaseBillLine PurchaseBillLine_schoolId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."PurchaseBillLine"
    ADD CONSTRAINT "PurchaseBillLine_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES public."School"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: PurchaseBillLine PurchaseBillLine_schoolId_itemId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."PurchaseBillLine"
    ADD CONSTRAINT "PurchaseBillLine_schoolId_itemId_fkey" FOREIGN KEY ("schoolId", "itemId") REFERENCES public."InventoryItem"("schoolId", id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: PurchaseBillLine PurchaseBillLine_schoolId_movementId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."PurchaseBillLine"
    ADD CONSTRAINT "PurchaseBillLine_schoolId_movementId_fkey" FOREIGN KEY ("schoolId", "movementId") REFERENCES public."InventoryMovement"("schoolId", id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: PurchaseBillLine PurchaseBillLine_schoolId_purchaseBillId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."PurchaseBillLine"
    ADD CONSTRAINT "PurchaseBillLine_schoolId_purchaseBillId_fkey" FOREIGN KEY ("schoolId", "purchaseBillId") REFERENCES public."PurchaseBill"("schoolId", id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: PurchaseBill PurchaseBill_schoolId_cashOrBankAccountId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."PurchaseBill"
    ADD CONSTRAINT "PurchaseBill_schoolId_cashOrBankAccountId_fkey" FOREIGN KEY ("schoolId", "cashOrBankAccountId") REFERENCES public."Account"("schoolId", id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: PurchaseBill PurchaseBill_schoolId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."PurchaseBill"
    ADD CONSTRAINT "PurchaseBill_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES public."School"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: PurchaseBill PurchaseBill_schoolId_journalEntryId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."PurchaseBill"
    ADD CONSTRAINT "PurchaseBill_schoolId_journalEntryId_fkey" FOREIGN KEY ("schoolId", "journalEntryId") REFERENCES public."JournalEntry"("schoolId", id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: PurchaseBill PurchaseBill_schoolId_payableAccountId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."PurchaseBill"
    ADD CONSTRAINT "PurchaseBill_schoolId_payableAccountId_fkey" FOREIGN KEY ("schoolId", "payableAccountId") REFERENCES public."Account"("schoolId", id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: PurchaseBill PurchaseBill_schoolId_vatAccountId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."PurchaseBill"
    ADD CONSTRAINT "PurchaseBill_schoolId_vatAccountId_fkey" FOREIGN KEY ("schoolId", "vatAccountId") REFERENCES public."Account"("schoolId", id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: PurchaseBill PurchaseBill_schoolId_vendorId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."PurchaseBill"
    ADD CONSTRAINT "PurchaseBill_schoolId_vendorId_fkey" FOREIGN KEY ("schoolId", "vendorId") REFERENCES public."Vendor"("schoolId", id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: RolePermission RolePermission_schoolId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."RolePermission"
    ADD CONSTRAINT "RolePermission_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES public."School"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: Schedule Schedule_assignedBy_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."Schedule"
    ADD CONSTRAINT "Schedule_assignedBy_fkey" FOREIGN KEY ("assignedBy") REFERENCES public."User"(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: Schedule Schedule_schoolId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."Schedule"
    ADD CONSTRAINT "Schedule_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES public."School"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: Schedule Schedule_teacherId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."Schedule"
    ADD CONSTRAINT "Schedule_teacherId_fkey" FOREIGN KEY ("teacherId") REFERENCES public."User"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: ScholarshipScheme ScholarshipScheme_schoolId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."ScholarshipScheme"
    ADD CONSTRAINT "ScholarshipScheme_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES public."School"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: SchoolFeature SchoolFeature_schoolId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."SchoolFeature"
    ADD CONSTRAINT "SchoolFeature_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES public."School"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: StaffAttendance StaffAttendance_schoolId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."StaffAttendance"
    ADD CONSTRAINT "StaffAttendance_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES public."School"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: StaffAttendance StaffAttendance_userId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."StaffAttendance"
    ADD CONSTRAINT "StaffAttendance_userId_fkey" FOREIGN KEY ("userId") REFERENCES public."User"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: StaffSalaryProfile StaffSalaryProfile_schoolId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."StaffSalaryProfile"
    ADD CONSTRAINT "StaffSalaryProfile_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES public."School"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: StaffSalaryProfile StaffSalaryProfile_userId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."StaffSalaryProfile"
    ADD CONSTRAINT "StaffSalaryProfile_userId_fkey" FOREIGN KEY ("userId") REFERENCES public."User"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: StudentAttendance StudentAttendance_schoolId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."StudentAttendance"
    ADD CONSTRAINT "StudentAttendance_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES public."School"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: StudentAttendance StudentAttendance_userId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."StudentAttendance"
    ADD CONSTRAINT "StudentAttendance_userId_fkey" FOREIGN KEY ("userId") REFERENCES public."User"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: StudentBulkImportBatch StudentBulkImportBatch_schoolId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."StudentBulkImportBatch"
    ADD CONSTRAINT "StudentBulkImportBatch_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES public."School"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: StudentBulkImportRow StudentBulkImportRow_schoolId_batchId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."StudentBulkImportRow"
    ADD CONSTRAINT "StudentBulkImportRow_schoolId_batchId_fkey" FOREIGN KEY ("schoolId", "batchId") REFERENCES public."StudentBulkImportBatch"("schoolId", id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: StudentBulkImportRow StudentBulkImportRow_schoolId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."StudentBulkImportRow"
    ADD CONSTRAINT "StudentBulkImportRow_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES public."School"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: StudentDocument StudentDocument_schoolId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."StudentDocument"
    ADD CONSTRAINT "StudentDocument_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES public."School"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: StudentDocument StudentDocument_studentId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."StudentDocument"
    ADD CONSTRAINT "StudentDocument_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES public."StudentProfile"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: StudentGuardianLink StudentGuardianLink_guardianId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."StudentGuardianLink"
    ADD CONSTRAINT "StudentGuardianLink_guardianId_fkey" FOREIGN KEY ("guardianId") REFERENCES public."GuardianProfile"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: StudentGuardianLink StudentGuardianLink_schoolId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."StudentGuardianLink"
    ADD CONSTRAINT "StudentGuardianLink_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES public."School"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: StudentGuardianLink StudentGuardianLink_studentId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."StudentGuardianLink"
    ADD CONSTRAINT "StudentGuardianLink_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES public."StudentProfile"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: StudentOptionalSubject StudentOptionalSubject_schoolId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."StudentOptionalSubject"
    ADD CONSTRAINT "StudentOptionalSubject_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES public."School"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: StudentOptionalSubject StudentOptionalSubject_studentId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."StudentOptionalSubject"
    ADD CONSTRAINT "StudentOptionalSubject_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES public."StudentProfile"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: StudentOptionalSubject StudentOptionalSubject_subjectId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."StudentOptionalSubject"
    ADD CONSTRAINT "StudentOptionalSubject_subjectId_fkey" FOREIGN KEY ("subjectId") REFERENCES public."Subject"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: StudentProfile StudentProfile_schoolId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."StudentProfile"
    ADD CONSTRAINT "StudentProfile_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES public."School"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: StudentProfile StudentProfile_userId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."StudentProfile"
    ADD CONSTRAINT "StudentProfile_userId_fkey" FOREIGN KEY ("userId") REFERENCES public."User"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: StudentScholarship StudentScholarship_schemeId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."StudentScholarship"
    ADD CONSTRAINT "StudentScholarship_schemeId_fkey" FOREIGN KEY ("schemeId") REFERENCES public."ScholarshipScheme"(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: StudentScholarship StudentScholarship_schoolId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."StudentScholarship"
    ADD CONSTRAINT "StudentScholarship_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES public."School"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: StudentScholarship StudentScholarship_studentId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."StudentScholarship"
    ADD CONSTRAINT "StudentScholarship_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES public."StudentProfile"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: StudentTimelineEntry StudentTimelineEntry_schoolId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."StudentTimelineEntry"
    ADD CONSTRAINT "StudentTimelineEntry_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES public."School"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: StudentTimelineEntry StudentTimelineEntry_studentId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."StudentTimelineEntry"
    ADD CONSTRAINT "StudentTimelineEntry_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES public."StudentProfile"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: Subject Subject_schoolId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."Subject"
    ADD CONSTRAINT "Subject_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES public."School"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: Syllabus Syllabus_schoolId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."Syllabus"
    ADD CONSTRAINT "Syllabus_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES public."School"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: Syllabus Syllabus_subjectId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."Syllabus"
    ADD CONSTRAINT "Syllabus_subjectId_fkey" FOREIGN KEY ("subjectId") REFERENCES public."Subject"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: TransportLocation TransportLocation_schoolId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."TransportLocation"
    ADD CONSTRAINT "TransportLocation_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES public."School"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: TransportRouteFare TransportRouteFare_fromStopId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."TransportRouteFare"
    ADD CONSTRAINT "TransportRouteFare_fromStopId_fkey" FOREIGN KEY ("fromStopId") REFERENCES public."TransportRouteStop"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: TransportRouteFare TransportRouteFare_routeId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."TransportRouteFare"
    ADD CONSTRAINT "TransportRouteFare_routeId_fkey" FOREIGN KEY ("routeId") REFERENCES public."TransportRoute"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: TransportRouteFare TransportRouteFare_schoolId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."TransportRouteFare"
    ADD CONSTRAINT "TransportRouteFare_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES public."School"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: TransportRouteFare TransportRouteFare_toStopId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."TransportRouteFare"
    ADD CONSTRAINT "TransportRouteFare_toStopId_fkey" FOREIGN KEY ("toStopId") REFERENCES public."TransportRouteStop"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: TransportRouteStop TransportRouteStop_locationId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."TransportRouteStop"
    ADD CONSTRAINT "TransportRouteStop_locationId_fkey" FOREIGN KEY ("locationId") REFERENCES public."TransportLocation"(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: TransportRouteStop TransportRouteStop_routeId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."TransportRouteStop"
    ADD CONSTRAINT "TransportRouteStop_routeId_fkey" FOREIGN KEY ("routeId") REFERENCES public."TransportRoute"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: TransportRouteStop TransportRouteStop_schoolId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."TransportRouteStop"
    ADD CONSTRAINT "TransportRouteStop_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES public."School"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: TransportRoute TransportRoute_endLocationId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."TransportRoute"
    ADD CONSTRAINT "TransportRoute_endLocationId_fkey" FOREIGN KEY ("endLocationId") REFERENCES public."TransportLocation"(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: TransportRoute TransportRoute_schoolId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."TransportRoute"
    ADD CONSTRAINT "TransportRoute_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES public."School"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: TransportRoute TransportRoute_startLocationId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."TransportRoute"
    ADD CONSTRAINT "TransportRoute_startLocationId_fkey" FOREIGN KEY ("startLocationId") REFERENCES public."TransportLocation"(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: TransportStaffAssignment TransportStaffAssignment_schoolId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."TransportStaffAssignment"
    ADD CONSTRAINT "TransportStaffAssignment_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES public."School"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: TransportStaffAssignment TransportStaffAssignment_staffId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."TransportStaffAssignment"
    ADD CONSTRAINT "TransportStaffAssignment_staffId_fkey" FOREIGN KEY ("staffId") REFERENCES public."TransportStaff"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: TransportStaffAssignment TransportStaffAssignment_vehicleId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."TransportStaffAssignment"
    ADD CONSTRAINT "TransportStaffAssignment_vehicleId_fkey" FOREIGN KEY ("vehicleId") REFERENCES public."TransportVehicle"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: TransportStaff TransportStaff_schoolId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."TransportStaff"
    ADD CONSTRAINT "TransportStaff_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES public."School"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: TransportStaff TransportStaff_userId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."TransportStaff"
    ADD CONSTRAINT "TransportStaff_userId_fkey" FOREIGN KEY ("userId") REFERENCES public."User"(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: TransportSubscription TransportSubscription_dropStopId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."TransportSubscription"
    ADD CONSTRAINT "TransportSubscription_dropStopId_fkey" FOREIGN KEY ("dropStopId") REFERENCES public."TransportRouteStop"(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: TransportSubscription TransportSubscription_pickupStopId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."TransportSubscription"
    ADD CONSTRAINT "TransportSubscription_pickupStopId_fkey" FOREIGN KEY ("pickupStopId") REFERENCES public."TransportRouteStop"(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: TransportSubscription TransportSubscription_routeId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."TransportSubscription"
    ADD CONSTRAINT "TransportSubscription_routeId_fkey" FOREIGN KEY ("routeId") REFERENCES public."TransportRoute"(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: TransportSubscription TransportSubscription_schoolId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."TransportSubscription"
    ADD CONSTRAINT "TransportSubscription_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES public."School"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: TransportSubscription TransportSubscription_studentUserId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."TransportSubscription"
    ADD CONSTRAINT "TransportSubscription_studentUserId_fkey" FOREIGN KEY ("studentUserId") REFERENCES public."User"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: TransportVehicle TransportVehicle_routeId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."TransportVehicle"
    ADD CONSTRAINT "TransportVehicle_routeId_fkey" FOREIGN KEY ("routeId") REFERENCES public."TransportRoute"(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: TransportVehicle TransportVehicle_schoolId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."TransportVehicle"
    ADD CONSTRAINT "TransportVehicle_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES public."School"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: User User_departmentId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."User"
    ADD CONSTRAINT "User_departmentId_fkey" FOREIGN KEY ("departmentId") REFERENCES public."Department"(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: User User_schoolId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."User"
    ADD CONSTRAINT "User_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES public."School"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: VendorPaymentAllocation VendorPaymentAllocation_schoolId_expenseEntryId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."VendorPaymentAllocation"
    ADD CONSTRAINT "VendorPaymentAllocation_schoolId_expenseEntryId_fkey" FOREIGN KEY ("schoolId", "expenseEntryId") REFERENCES public."ExpenseEntry"("schoolId", id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: VendorPaymentAllocation VendorPaymentAllocation_schoolId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."VendorPaymentAllocation"
    ADD CONSTRAINT "VendorPaymentAllocation_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES public."School"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: VendorPaymentAllocation VendorPaymentAllocation_schoolId_paymentEntryId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."VendorPaymentAllocation"
    ADD CONSTRAINT "VendorPaymentAllocation_schoolId_paymentEntryId_fkey" FOREIGN KEY ("schoolId", "paymentEntryId") REFERENCES public."JournalEntry"("schoolId", id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: VendorPaymentAllocation VendorPaymentAllocation_schoolId_purchaseBillId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."VendorPaymentAllocation"
    ADD CONSTRAINT "VendorPaymentAllocation_schoolId_purchaseBillId_fkey" FOREIGN KEY ("schoolId", "purchaseBillId") REFERENCES public."PurchaseBill"("schoolId", id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: VendorPaymentAllocation VendorPaymentAllocation_schoolId_vendorId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."VendorPaymentAllocation"
    ADD CONSTRAINT "VendorPaymentAllocation_schoolId_vendorId_fkey" FOREIGN KEY ("schoolId", "vendorId") REFERENCES public."Vendor"("schoolId", id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: Vendor Vendor_schoolId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."Vendor"
    ADD CONSTRAINT "Vendor_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES public."School"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: VoucherSequence VoucherSequence_schoolId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sikshyastra
--

ALTER TABLE ONLY public."VoucherSequence"
    ADD CONSTRAINT "VoucherSequence_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES public."School"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- PostgreSQL database dump complete
--

\unrestrict M7FIcY7ofFqsH3zrzGe2UFdCOimW4bqnw0XCqyTUgg1yeVUpzccewdUKAf4BodB

