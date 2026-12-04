import { z } from "zod";
import {
  APP_SURFACES,
  USER_ROLES,
  isPermissionKey,
} from "./rbac.config";

const roleSchema = z.enum(USER_ROLES);
const permissionSchema = z.string().refine(isPermissionKey, {
  message: "Invalid permission key",
});
const appSurfaceSchema = z.enum(APP_SURFACES);

export const updateRolePermissionSchema = z
  .object({
    role: roleSchema,
    permissions: z.array(permissionSchema).optional(),
    appAccess: z.array(appSurfaceSchema).optional(),
    resetToDefault: z.boolean().optional().default(false),
  })
  .refine(
    (value) =>
      Boolean(value.resetToDefault) ||
      value.permissions !== undefined ||
      value.appAccess !== undefined,
    {
      message: "Provide permissions or appAccess when resetToDefault is false",
      path: ["permissions"],
    }
  );

export const tokenPayloadSchema = z.object({
  userId: z.string(),
  role: z.string(),
  permissions: z.array(z.string()).optional(),
});

export type UpdateRolePermissionDto = z.infer<typeof updateRolePermissionSchema>;
