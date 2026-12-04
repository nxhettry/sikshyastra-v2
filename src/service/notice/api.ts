import { apiClient } from "@/lib/api/client";
import { CreateNoticeSchemaType } from "@/service/notice/schema";
import { NoticeType, NoticeAudience } from "@/service/notice/types";

export interface NoticeFilters {
  type?: NoticeType;
  targetAudience?: NoticeAudience;
  createdBy?: string;
  isPinned?: boolean;
  isActive?: boolean;
  includeExpired?: boolean;
  search?: string;
  page?: number;
  limit?: number;
}

export const noticeApi = {
  /**
   * Create a new notice
   */
  create: async (data: CreateNoticeSchemaType) => {
    return await apiClient.post("/notice", data);
  },

  /**
   * Get all notices with filters and pagination
   */
  getAll: async (filters?: NoticeFilters) => {
    const params = new URLSearchParams();

    if (filters?.type) params.append("type", filters.type);
    if (filters?.targetAudience)
      params.append("targetAudience", filters.targetAudience);
    if (filters?.createdBy) params.append("createdBy", filters.createdBy);
    if (filters?.isPinned !== undefined)
      params.append("isPinned", String(filters.isPinned));
    if (filters?.isActive !== undefined)
      params.append("isActive", String(filters.isActive));
    if (filters?.includeExpired)
      params.append("includeExpired", String(filters.includeExpired));
    if (filters?.search) params.append("search", filters.search);
    if (filters?.page) params.append("page", String(filters.page));
    if (filters?.limit) params.append("limit", String(filters.limit));

    const queryString = params.toString();
    const url = queryString ? `/notice?${queryString}` : "/notice";

    return await apiClient.get(url);
  },

  /**
   * Get a single notice by ID
   */
  getById: async (id: string) => {
    return await apiClient.get(`/notice/${id}`);
  },

  /**
   * Get all active notices (non-expired)
   */
  getActiveNotices: async () => {
    return await apiClient.get("/notice/active");
  },

  /**
   * Get notices for a specific audience
   */
  getNoticesForAudience: async (audience: NoticeAudience) => {
    return await apiClient.get(`/notice/audience/${audience}`);
  },

  /**
   * Get pinned notices
   */
  getPinnedNotices: async () => {
    return await apiClient.get("/notice/pinned");
  },

  /**
   * Get recent notices
   */
  getRecentNotices: async (days: number = 7, limit: number = 10) => {
    return await apiClient.get(`/notice/recent?days=${days}&limit=${limit}`);
  },

  /**
   * Get notice statistics
   */
  getStats: async () => {
    return await apiClient.get("/notice/stats");
  },

  /**
   * Update a notice
   */
  update: async (id: string, data: Partial<CreateNoticeSchemaType>) => {
    return await apiClient.put(`/notice/${id}`, data);
  },

  /**
   * Soft delete a notice (set isActive to false)
   */
  delete: async (id: string) => {
    return await apiClient.delete(`/notice/${id}`);
  },

  /**
   * Permanently delete a notice from database
   */
  permanentlyDelete: async (id: string) => {
    return await apiClient.delete(`/notice/${id}?permanent=true`);
  },

  /**
   * Toggle pin status of a notice
   */
  togglePin: async (id: string) => {
    return await  apiClient.patch(`/notice/${id}/pin`, {});
  },

  /**
   * Toggle active status
   */
  toggleActive: async (id: string, isActive: boolean) => {
    return await apiClient.put(`/notice/${id}`, { isActive });
  },

  /**
   * Bulk delete notices
   */
  bulkDelete: async (ids: string[]) => {
    return await apiClient.post("/notice/bulk-delete", { ids });
  },
};
