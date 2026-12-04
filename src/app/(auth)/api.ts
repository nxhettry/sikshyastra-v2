import { apiClient } from "@/lib/api/client";
import { detachPushFromSession } from "@/lib/push/session";

interface CurrentUser {
  id: string;
  schoolId: string;
  schoolSlug: string;
  schoolName: string;
  username: string;
  fullname: string;
  email: string;
  phone: string;
  address: string;
  biometricId: string;
  role: string;
  permissions?: string[];
  features?: string[];
  appAccess?: string[];
}

type LoginResponse = CurrentUser & {
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
};

class AuthApi {
  async login(schoolSlug: string, username: string, password: string) {
    return await apiClient.post<LoginResponse>("/auth/login", {
      schoolSlug,
      username,
      password,
    });
  }

  async logout() {
    await detachPushFromSession();
    return await apiClient.post("/auth/logout", {});
  }

  async forgotPassword(schoolSlug: string, identifier: string) {
    return await apiClient.post("/auth/forgot-password", { schoolSlug, identifier });
  }

  async resetPassword(schoolSlug: string, token: string, newPassword: string) {
    return await apiClient.post("/auth/reset-password", { schoolSlug, token, newPassword });
  }

  async getCurrentUser() {
    return await apiClient.get<CurrentUser>("/user/me");
  }

  async changePassword(currentPassword: string, newPassword: string) {
    return await apiClient.post("/user/change-password", { currentPassword, newPassword });
  }

  async resetOwnPassword(newPassword: string) {
    return await apiClient.post("/user/forget-password", { newPassword });
  }
}

export const authApi = new AuthApi();
