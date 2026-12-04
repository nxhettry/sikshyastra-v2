import {
  academicYearCreationSchema,
  academicYearUpdateSchema,
  academicYearFiltersSchema,
  setDefaultAcademicYearSchema,
} from "./schema";

const BASE_URL = "/api/academic-year";

export interface AcademicYearFilters {
  status?: "active" | "upcoming" | "completed" | "all";
  search?: string;
  isDefault?: boolean;
  admissionOpen?: boolean;
}

export const academicYearApi = {
  // Get all academic years
  async getAll(filters?: AcademicYearFilters) {
    const params = new URLSearchParams();

    if (filters?.status) params.append("status", filters.status);
    if (filters?.search) params.append("search", filters.search);
    if (typeof filters?.isDefault === "boolean")
      params.append("isDefault", filters.isDefault.toString());
    if (typeof filters?.admissionOpen === "boolean")
      params.append("admissionOpen", filters.admissionOpen.toString());

    const response = await fetch(`${BASE_URL}?${params.toString()}`);

    if (!response.ok) {
      const error = await response.text();
      throw new Error(error || "Failed to fetch academic years");
    }

    return response.json();
  },

  // Get academic year by ID
  async getById(id: string) {
    const response = await fetch(`${BASE_URL}/${id}`);

    if (!response.ok) {
      const error = await response.text();
      throw new Error(error || "Failed to fetch academic year");
    }

    return response.json();
  },

  // Create new academic year
  async create(data: unknown) {
    const validatedData = academicYearCreationSchema.parse(data);

    const response = await fetch(BASE_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(validatedData),
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(error || "Failed to create academic year");
    }

    return response.json();
  },

  // Update academic year
  async update(id: string, data: unknown) {
    const validatedData = academicYearUpdateSchema.parse(data);

    const response = await fetch(`${BASE_URL}/${id}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(validatedData),
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(error || "Failed to update academic year");
    }

    return response.json();
  },

  // Set as default
  async setAsDefault(academicYearId: string) {
    const validatedData = setDefaultAcademicYearSchema.parse({
      academicYearId,
    });

    const response = await fetch(`${BASE_URL}/set-default`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(validatedData),
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(error || "Failed to set as default academic year");
    }

    return response.json();
  },

  // Delete academic year
  async delete(id: string) {
    const response = await fetch(`${BASE_URL}/${id}`, {
      method: "DELETE",
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(error || "Failed to delete academic year");
    }

    return response.json();
  },

  // Get active academic year
  async getActive() {
    const response = await fetch(`${BASE_URL}/active`);

    if (!response.ok) {
      const error = await response.text();
      throw new Error(error || "Failed to fetch active academic year");
    }

    return response.json();
  },

  // Get default academic year
  async getDefault() {
    const response = await fetch(`${BASE_URL}/default`);

    if (!response.ok) {
      const error = await response.text();
      throw new Error(error || "Failed to fetch default academic year");
    }

    return response.json();
  },

  // Get admission available years
  async getAdmissionAvailable() {
    const response = await fetch(`${BASE_URL}/admission-available`);

    if (!response.ok) {
      const error = await response.text();
      throw new Error(error || "Failed to fetch admission available years");
    }

    return response.json();
  },

  // Update statuses automatically
  async updateStatuses() {
    const response = await fetch(`${BASE_URL}/update-statuses`, {
      method: "POST",
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(error || "Failed to update academic year statuses");
    }

    return response.json();
  },

  // Get statistics
  async getStats() {
    const response = await fetch(`${BASE_URL}/stats`);

    if (!response.ok) {
      const error = await response.text();
      throw new Error(error || "Failed to fetch academic year statistics");
    }

    return response.json();
  },
};
