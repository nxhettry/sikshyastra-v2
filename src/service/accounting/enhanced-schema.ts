import z from "zod";
import { feeHeadKeySchema } from "./schema";

const paymentMethodValues = [
  "cash",
  "bank_transfer",
  "card",
  "upi",
  "online",
  "other",
] as const;

// Enhanced studentCreationSchema with additional fields
export const enhancedStudentCreationSchema = z.object({
  fullname: z.string().min(2).max(100),
  phone: z.string().min(8).max(15),
  address: z.string().min(1).max(200),
  email: z.string().email().optional(),
  password: z.string().min(8).max(50).optional(),

  // Family information
  familyId: z.string().optional(), // If joining existing family
  familyMode: z.enum(["new", "existing", "none"]).default("none"),
  relationshipToHead: z.string().max(50).optional(),

  // Student specific information
  dateOfBirth: z.string().optional(),
  gender: z.enum(["male", "female", "other"]).optional(),
  bloodGroup: z
    .enum(["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"])
    .optional(),
  rollNumber: z.string().max(20).optional(),

  // Previous academic information
  previousSchool: z.string().max(150).optional(),
  previousClass: z.string().max(50).optional(),
  transferCertificate: z.boolean().optional().default(false),

  // Emergency contact
  emergencyContact: z
    .object({
      name: z.string().min(1).max(100),
      phone: z.string().min(8).max(15),
      relationship: z.string().min(1).max(50),
    })
    .optional(),

  // Medical information
  medicalInfo: z
    .object({
      allergies: z.array(z.string().max(100)).optional().default([]),
      medications: z.array(z.string().max(100)).optional().default([]),
      conditions: z.array(z.string().max(100)).optional().default([]),
    })
    .optional(),
});

// Family creation for new families during admission
export const familyCreationForAdmissionSchema = z.object({
  familyName: z.string().min(1).max(80),
  primaryContact: z.object({
    phone: z.string().min(8).max(15),
    email: z.string().email().optional(),
    address: z.string().min(1).max(300),
  }),
  siblingDiscounts: z
    .array(
      z.object({
        discountType: z.enum(["percentage", "fixed_amount", "fee_head_waiver"]),
        value: z.number().min(0),
        applicableFrom: z.number().min(2).default(2),
        description: z.string().min(1).max(200),
        academicYear: z
          .string()
          .regex(/^\d{4}-\d{4}$/)
          .optional(),
        feeHeads: z.array(feeHeadKeySchema).optional(),
      }),
    )
    .optional()
    .default([]),
  parentGuardianInfo: z
    .object({
      fatherName: z.string().max(100).optional(),
      fatherOccupation: z.string().max(100).optional(),
      fatherPhone: z.string().max(15).optional(),
      motherName: z.string().max(100).optional(),
      motherOccupation: z.string().max(100).optional(),
      motherPhone: z.string().max(15).optional(),
      guardianName: z.string().max(100).optional(),
      guardianRelation: z.string().max(50).optional(),
      guardianPhone: z.string().max(15).optional(),
    })
    .optional(),
});

export const chargeLineSchema = z.object({
  headKey: feeHeadKeySchema,
  label: z.string().min(1).max(80),
  amount: z.number().min(0),
});

export const admissionDocumentSchema = z.object({
  name: z.string().min(1, "Document name is required").max(120),
  url: z.string().url("Document URL must be valid"),
  type: z.string().max(80).optional(),
});

// Enhanced admission schema with all improvements
export const enhancedAdmissionSchema = z
  .object({
    // Student information
    studentMode: z.enum(["existing", "new"]),
    existingStudentId: z.string().optional(),
    newStudent: enhancedStudentCreationSchema.optional(),

    // Admission details
    classId: z.string().min(1, "Class is required"),
    sectionId: z.string().optional(),
    academicYear: z
      .string()
      .regex(/^\d{4}-\d{4}$/, "Academic year format should be YYYY-YYYY"),
    admissionDate: z.string().optional(),
    expectedJoiningDate: z.string().optional(),

    // Family and sibling information
    familyMode: z.enum(["new", "existing", "none"]).default("none"),
    familyId: z.string().optional(), // For existing family
    newFamily: familyCreationForAdmissionSchema.optional(), // For new family
    isMultipleSibling: z.boolean().optional().default(false),
    siblingOrder: z.number().min(1).optional(), // Order among siblings (1st child, 2nd child, etc.)
    applySiblingDiscount: z.boolean().optional().default(false),

    // Inquiry conversion
    inquiryId: z.string().optional(), // If converting from inquiry
    inquiryConversion: z.boolean().optional().default(false),

    // Financial information
    admissionFee: z.number().min(0).optional(),
    discounts: z.array(chargeLineSchema).optional().default([]),
    siblingDiscounts: z.array(chargeLineSchema).optional().default([]), // Auto-calculated sibling discounts
    additionalCharges: z.array(chargeLineSchema).optional().default([]),

    // Payment information
    initialPaymentAmount: z.number().min(0).optional().default(0),
    initialPaymentMethod: z
      .enum(paymentMethodValues)
      .optional()
      .default("cash"),
    paymentPlan: z.enum(["full", "installment"]).optional().default("full"),
    installmentDetails: z
      .object({
        numberOfInstallments: z.number().min(1).max(12).optional(),
        installmentAmount: z.number().min(0).optional(),
        firstInstallmentDate: z.string().optional(),
      })
      .optional(),

    // Academic year and fee rules
    feeRuleId: z.string().optional(), // Reference to fee rule
    autoCalculateFees: z.boolean().optional().default(true),

    // Thread creation
    createStudentThread: z.boolean().optional().default(true),
    initialThreadNotes: z.string().max(1000).optional(),

    // Additional information
    notes: z.string().max(600).optional(),
    documents: z.array(admissionDocumentSchema).optional().default([]),

    // Special cases
    isTransferStudent: z.boolean().optional().default(false),
    transferDetails: z
      .object({
        previousSchool: z.string().max(150),
        lastClassAttended: z.string().max(50),
        reasonForTransfer: z.string().max(300),
        tcReceived: z.boolean().default(false),
      })
      .optional(),

    // Verification and approval
    requiresApproval: z.boolean().optional().default(false),
    approvedBy: z.string().optional(),
    approvalDate: z.string().optional(),
    approvalNotes: z.string().max(300).optional(),
  })
  .superRefine((data, ctx) => {
    // Validate student mode
    if (data.studentMode === "existing" && !data.existingStudentId) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Please select an existing student",
        path: ["existingStudentId"],
      });
    }

    if (data.studentMode === "new" && !data.newStudent) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "New student details are required",
        path: ["newStudent"],
      });
    }

    // Validate family mode
    if (data.familyMode === "existing" && !data.familyId) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Please select an existing family",
        path: ["familyId"],
      });
    }

    if (data.familyMode === "new" && !data.newFamily) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "New family details are required",
        path: ["newFamily"],
      });
    }

    // Validate sibling information
    if (data.isMultipleSibling && !data.siblingOrder) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Sibling order is required for multiple siblings",
        path: ["siblingOrder"],
      });
    }

    // Validate transfer student details
    if (data.isTransferStudent && !data.transferDetails) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Transfer details are required for transfer students",
        path: ["transferDetails"],
      });
    }

    // Validate installment details
    if (data.paymentPlan === "installment" && !data.installmentDetails) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message:
          "Installment details are required for installment payment plan",
        path: ["installmentDetails"],
      });
    }

    // Calculate total amounts for validation
    const discountTotal = (data.discounts || []).reduce(
      (sum, line) => sum + line.amount,
      0,
    );
    const siblingDiscountTotal = (data.siblingDiscounts || []).reduce(
      (sum, line) => sum + line.amount,
      0,
    );
    const chargeTotal = (data.additionalCharges || []).reduce(
      (sum, line) => sum + line.amount,
      0,
    );
    const feeValue = data.admissionFee || 0;
    const payable =
      feeValue + chargeTotal - discountTotal - siblingDiscountTotal;

    if (payable < 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Total discounts cannot exceed chargeable amount",
        path: ["discounts"],
      });
    }

    if ((data.initialPaymentAmount || 0) > payable) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Initial payment cannot exceed payable amount",
        path: ["initialPaymentAmount"],
      });
    }

    // Validate approval requirements
    if (data.requiresApproval && data.approvedBy && !data.approvalDate) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Approval date is required when approved by someone",
        path: ["approvalDate"],
      });
    }
  });

// Collection schema - also enhanced
export const enhancedCollectionSchema = z
  .object({
    studentUserId: z.string().min(1, "Student is required"),
    academicYear: z
      .string()
      .regex(/^\d{4}-\d{4}$/, "Academic year format should be YYYY-YYYY"),
    charges: z.array(chargeLineSchema).optional().default([]),
    discountAmount: z.number().min(0).optional().default(0),
    siblingDiscountAmount: z.number().min(0).optional().default(0), // Sibling discounts
    amountPaid: z.number().min(0, "Amount paid cannot be negative"),
    paymentMethod: z.enum(paymentMethodValues).optional().default("cash"),
    receiptNumber: z.string().optional(),
    transactionReference: z.string().optional(),
    notes: z.string().max(500).optional(),

    // Thread entry creation
    createThreadEntry: z.boolean().optional().default(true),
    threadNotes: z.string().max(500).optional(),

    // Parent notification
    notifyParent: z.boolean().optional().default(false),
    parentNotificationMethod: z.enum(["sms", "email", "both"]).optional(),
  })
  .superRefine((data, ctx) => {
    const chargesTotal = (data.charges || []).reduce(
      (sum, line) => sum + line.amount,
      0,
    );
    const totalDiscounts =
      (data.discountAmount || 0) + (data.siblingDiscountAmount || 0);

    if (totalDiscounts > chargesTotal && chargesTotal > 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message:
          "Total discounts cannot exceed charges in this collection entry",
        path: ["discountAmount"],
      });
    }
  });

// Inquiry to admission conversion schema
export const inquiryToAdmissionSchema = z.object({
  inquiryId: z.string().min(1, "Inquiry ID is required"),
  admissionData: enhancedAdmissionSchema,
  conversionNotes: z.string().max(500).optional(),
  followUpRequired: z.boolean().optional().default(false),
});

export type EnhancedAdmissionInput = z.infer<typeof enhancedAdmissionSchema>;
export type EnhancedCollectionInput = z.infer<typeof enhancedCollectionSchema>;
export type InquiryToAdmissionInput = z.infer<typeof inquiryToAdmissionSchema>;
export type EnhancedStudentCreationInput = z.infer<
  typeof enhancedStudentCreationSchema
>;
export type FamilyCreationForAdmissionInput = z.infer<
  typeof familyCreationForAdmissionSchema
>;
