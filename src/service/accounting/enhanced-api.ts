import {
  enhancedAdmissionSchema,
  enhancedCollectionSchema,
  inquiryToAdmissionSchema,
} from "./enhanced-schema";

const BASE_URL = "/api/accounting/enhanced";

export const enhancedAccountingApi = {
  // Enhanced Admission APIs
  async createAdmission(data: unknown) {
    const validatedData = enhancedAdmissionSchema.parse(data);

    const response = await fetch(`${BASE_URL}/admissions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(validatedData),
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(error || "Failed to create admission");
    }

    return response.json();
  },

  async convertInquiryToAdmission(data: unknown) {
    const validatedData = inquiryToAdmissionSchema.parse(data);

    const response = await fetch(`${BASE_URL}/admissions/convert-inquiry`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(validatedData),
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(error || "Failed to convert inquiry to admission");
    }

    return response.json();
  },

  // Collection APIs
  async createCollection(data: unknown) {
    const validatedData = enhancedCollectionSchema.parse(data);

    const response = await fetch(`${BASE_URL}/collections`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(validatedData),
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(error || "Failed to create collection");
    }

    return response.json();
  },

  // Student Info APIs
  async getStudentInfo(studentId: string) {
    const response = await fetch(
      `${BASE_URL}/students/${studentId}/comprehensive`,
    );

    if (!response.ok) {
      const error = await response.text();
      throw new Error(error || "Failed to fetch student information");
    }

    return response.json();
  },

  async getStudentThread(studentId: string) {
    const response = await fetch(`${BASE_URL}/students/${studentId}/thread`);

    if (!response.ok) {
      const error = await response.text();
      throw new Error(error || "Failed to fetch student thread");
    }

    return response.json();
  },

  async getStudentSiblings(studentId: string) {
    const response = await fetch(`${BASE_URL}/students/${studentId}/siblings`);

    if (!response.ok) {
      const error = await response.text();
      throw new Error(error || "Failed to fetch student siblings");
    }

    return response.json();
  },

  // Family APIs
  async getFamilyInfo(familyId: string) {
    const response = await fetch(`${BASE_URL}/families/${familyId}`);

    if (!response.ok) {
      const error = await response.text();
      throw new Error(error || "Failed to fetch family information");
    }

    return response.json();
  },

  async getFamilyStudents(familyId: string) {
    const response = await fetch(`${BASE_URL}/families/${familyId}/students`);

    if (!response.ok) {
      const error = await response.text();
      throw new Error(error || "Failed to fetch family students");
    }

    return response.json();
  },

  async calculateSiblingDiscounts(
    familyId: string,
    academicYear: string,
    studentOrder: number,
  ) {
    const response = await fetch(
      `${BASE_URL}/families/${familyId}/sibling-discounts`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ academicYear, studentOrder }),
      },
    );

    if (!response.ok) {
      const error = await response.text();
      throw new Error(error || "Failed to calculate sibling discounts");
    }

    return response.json();
  },

  // Inquiry APIs
  async getInquiriesForConversion(filters?: {
    status?: string;
    academicYear?: string;
    assignedTo?: string;
  }) {
    const params = new URLSearchParams();

    if (filters?.status) params.append("status", filters.status);
    if (filters?.academicYear)
      params.append("academicYear", filters.academicYear);
    if (filters?.assignedTo) params.append("assignedTo", filters.assignedTo);

    const response = await fetch(
      `${BASE_URL}/inquiries/convertible?${params.toString()}`,
    );

    if (!response.ok) {
      const error = await response.text();
      throw new Error(error || "Failed to fetch convertible inquiries");
    }

    return response.json();
  },

  // Analytics APIs
  async getAdmissionStats(academicYear?: string) {
    const params = new URLSearchParams();
    if (academicYear) params.append("academicYear", academicYear);

    const response = await fetch(
      `${BASE_URL}/analytics/admission-stats?${params.toString()}`,
    );

    if (!response.ok) {
      const error = await response.text();
      throw new Error(error || "Failed to fetch admission statistics");
    }

    return response.json();
  },

  async getFamilyStats() {
    const response = await fetch(`${BASE_URL}/analytics/family-stats`);

    if (!response.ok) {
      const error = await response.text();
      throw new Error(error || "Failed to fetch family statistics");
    }

    return response.json();
  },

  async getSiblingDiscountStats(academicYear?: string) {
    const params = new URLSearchParams();
    if (academicYear) params.append("academicYear", academicYear);

    const response = await fetch(
      `${BASE_URL}/analytics/sibling-discount-stats?${params.toString()}`,
    );

    if (!response.ok) {
      const error = await response.text();
      throw new Error(error || "Failed to fetch sibling discount statistics");
    }

    return response.json();
  },

  // Utility APIs
  async validateAdmissionData(data: unknown) {
    const response = await fetch(`${BASE_URL}/validate/admission`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(data),
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(error || "Failed to validate admission data");
    }

    return response.json();
  },

  async generateAdmissionNumber(academicYear: string) {
    const response = await fetch(`${BASE_URL}/generate/admission-number`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ academicYear }),
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(error || "Failed to generate admission number");
    }

    return response.json();
  },
};
