import { apiClient } from "@/lib/api/client";
import type { CourseProgressResult } from "./types";

export const courseProgressApi = {
  getMine: () => apiClient.get<CourseProgressResult>("/syllabus/me/progress"),
};
