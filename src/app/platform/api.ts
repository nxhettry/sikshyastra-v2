import { apiClient } from "@/lib/api/client";
import type { FeatureKey } from "@/lib/features/config";

export interface SchoolFeatureState {
  featureKey: FeatureKey;
  label: string;
  description: string;
  enabled: boolean;
  mandatory: boolean;
}

export interface PlatformAdmin {
  id: string;
  email: string;
  fullname: string;
}

export interface PlatformSchool {
  id: string;
  slug: string;
  schoolName: string;
  isActive: boolean;
  isMaintenance: boolean;
  archivedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface FiscalYear {
  id: string;
  title: string;
  startDate: string;
  endDate: string;
  isCurrent: boolean;
  status: "upcoming" | "active" | "closed";
  closedAt: string | null;
  balancesCarriedForwardAt: string | null;
}

export interface SchoolDetail {
  id: string;
  slug: string;
  schoolName: string;
  schoolNamePrefix: string | null;
  address: string;
  phone: string;
  email: string;
  pan: string;
  registrationNo: string;
  logoUrl: string;
  receiptPrefix: string;
  receiptFooter: string;
  isActive: boolean;
  isMaintenance: boolean;
  archivedAt: string | null;
  createdAt: string;
  updatedAt: string;
  _count: { users: number; studentProfiles: number; classes: number };
  currentFiscalYear: FiscalYear | null;
}

export interface UpdateSchoolPayload {
  isMaintenance?: boolean;
  slug?: string;
  schoolName?: string;
  schoolNamePrefix?: string;
  address?: string;
  phone?: string;
  email?: string;
  pan?: string;
  registrationNo?: string;
  logoUrl?: string;
  receiptPrefix?: string;
  receiptFooter?: string;
  isActive?: boolean;
}

export interface StaffUser {
  id: string;
  fullname: string;
  username: string | null;
  email: string | null;
  phone: string;
  role: string;
  isActive: boolean;
}

export interface ResetPasswordResult {
  username: string;
  password: string;
  emailSent: boolean;
  emailConfigured: boolean;
}

export type CourseLevelUnit = "year" | "semester" | "trimester";
export type CoursePromotionCadence = "annual" | "semester" | "trimester" | "manual";
// What the create/edit form offers — "system" in the sense schools and
// universities use it ("annual system" vs "semester system").
export type CourseSystem = "annual" | "semester" | "trimester";

export interface CourseLevel {
  id: string;
  name: string;
  levelNumber: number | null;
  isActive: boolean;
}

export interface Course {
  id: string;
  title: string;
  totalLevels: number;
  durationYears: number | null;
  levelUnit: CourseLevelUnit;
  promotionCadence: CoursePromotionCadence;
  isDefault: boolean;
  isActive: boolean;
  classes: CourseLevel[];
}

export interface CourseCreationInput {
  title: string;
  durationYears: number;
  system: CourseSystem;
  levelNames?: string[];
  isDefault?: boolean;
}

export interface CourseUpdateInput {
  title?: string;
  durationYears?: number;
  isDefault?: boolean;
  isActive?: boolean;
}

export interface CarryForwardItem {
  admissionId: string;
  admissionNo: string;
  studentUserId: string;
  studentName: string;
  className: string | null;
  closingBalance: number;
}

export interface CarryForwardPreview {
  sourceFiscalYear: { id: string; title: string };
  targetFiscalYear: { id: string; title: string };
  items: CarryForwardItem[];
  totalStudents: number;
  totalAmount: number;
}

export interface CreateSchoolPayload {
  slug: string;
  schoolName: string;
  schoolNamePrefix?: string;
  principalFullname: string;
  principalUsername: string;
  principalPassword: string;
  principalEmail?: string;
  principalPhone: string;
  features?: Record<string, boolean>;
}

class PlatformApi {
  async login(email: string, password: string) {
    return await apiClient.post<PlatformAdmin>("/platform/auth/login", { email, password });
  }

  async logout() {
    return await apiClient.post("/platform/auth/logout", {});
  }

  async listSchools(includeArchived = false) {
    return await apiClient.get<PlatformSchool[]>("/platform/schools", {
      params: { includeArchived },
    });
  }

  async createSchool(payload: CreateSchoolPayload) {
    return await apiClient.post<PlatformSchool>("/platform/schools", payload);
  }

  async getSchool(id: string) {
    return await apiClient.get<SchoolDetail>(`/platform/schools/${id}`);
  }

  async updateSchool(id: string, payload: UpdateSchoolPayload) {
    return await apiClient.patch<SchoolDetail>(`/platform/schools/${id}`, payload);
  }

  async archiveSchool(id: string) {
    return await apiClient.post<{ id: string; archivedAt: string; isActive: boolean }>(
      `/platform/schools/${id}/archive`,
      {},
    );
  }

  async restoreSchool(id: string) {
    return await apiClient.post<{ id: string; archivedAt: string | null; isActive: boolean }>(
      `/platform/schools/${id}/restore`,
      {},
    );
  }

  async hardDeleteSchool(id: string, confirmSlug: string) {
    return await apiClient.delete<{ id: string }>(`/platform/schools/${id}`, {
      params: { confirmSlug },
    });
  }

  async listStaff(schoolId: string) {
    return await apiClient.get<{ users: StaffUser[] }>(`/platform/schools/${schoolId}/staff`);
  }

  async resetStaffPassword(schoolId: string, userId: string) {
    return await apiClient.post<ResetPasswordResult>(
      `/platform/schools/${schoolId}/staff/${userId}/reset-password`,
      {},
    );
  }

  async listFiscalYears(schoolId: string) {
    return await apiClient.get<FiscalYear[]>(`/platform/schools/${schoolId}/fiscal-years`);
  }

  async createFiscalYear(
    schoolId: string,
    payload: { title: string; startDate: string; endDate: string; isCurrent?: boolean },
  ) {
    return await apiClient.post<FiscalYear>(`/platform/schools/${schoolId}/fiscal-years`, payload);
  }

  async setCurrentFiscalYear(schoolId: string, fiscalYearId: string) {
    return await apiClient.post<FiscalYear>(
      `/platform/schools/${schoolId}/fiscal-years/${fiscalYearId}/set-current`,
      {},
    );
  }

  async closeFiscalYear(schoolId: string, fiscalYearId: string) {
    return await apiClient.post<FiscalYear>(
      `/platform/schools/${schoolId}/fiscal-years/${fiscalYearId}/close`,
      {},
    );
  }

  async previewCarryForward(schoolId: string, fiscalYearId: string) {
    return await apiClient.get<CarryForwardPreview>(
      `/platform/schools/${schoolId}/fiscal-years/${fiscalYearId}/carry-forward-preview`,
    );
  }

  async applyCarryForward(schoolId: string, fiscalYearId: string) {
    return await apiClient.post<{ carriedCount: number; totalAmount: number }>(
      `/platform/schools/${schoolId}/fiscal-years/${fiscalYearId}/carry-forward`,
      {},
    );
  }

  async listCourses(schoolId: string) {
    return await apiClient.get<Course[]>(`/platform/schools/${schoolId}/courses`);
  }

  async createCourse(schoolId: string, payload: CourseCreationInput) {
    return await apiClient.post<Course>(`/platform/schools/${schoolId}/courses`, payload);
  }

  async updateCourse(schoolId: string, courseId: string, payload: CourseUpdateInput) {
    return await apiClient.patch<Course>(
      `/platform/schools/${schoolId}/courses/${courseId}`,
      payload,
    );
  }

  async deleteCourse(schoolId: string, courseId: string) {
    return await apiClient.delete<{ message: string }>(
      `/platform/schools/${schoolId}/courses/${courseId}`,
    );
  }

  async renameCourseLevel(schoolId: string, courseId: string, classId: string, name: string) {
    return await apiClient.patch<CourseLevel>(
      `/platform/schools/${schoolId}/courses/${courseId}/levels/${classId}`,
      { name },
    );
  }

  async getSchoolFeatures(id: string) {
    return await apiClient.get<SchoolFeatureState[]>(`/platform/schools/${id}/features`);
  }

  async updateSchoolFeatures(id: string, features: Array<{ featureKey: string; enabled: boolean }>) {
    return await apiClient.put<SchoolFeatureState[]>(`/platform/schools/${id}/features`, {
      features,
    });
  }
}

export const platformApi = new PlatformApi();
