import { CreateDepartmentDto, ListDepartmentsQueryDto, UpdateDepartmentDto } from "./department.dto";
import { departmentRepository } from "./department.repo";

export type ServiceError = Error & {
  statusCode?: number;
  details?: unknown;
};

const createServiceError = (message: string, statusCode: number): ServiceError => {
  const error = new Error(message) as ServiceError;
  error.statusCode = statusCode;
  return error;
};

class DepartmentService {
  async createDepartment(data: CreateDepartmentDto) {
    const existing = await departmentRepository.findByName(data.name);
    if (existing) {
      throw createServiceError("A department with this name already exists", 409);
    }

    return departmentRepository.create(data);
  }

  async getDepartments(filters: ListDepartmentsQueryDto) {
    const where: Record<string, unknown> = {};

    if (filters.status === "active") {
      where.isActive = true;
    } else if (filters.status === "inactive") {
      where.isActive = false;
    }

    if (filters.search) {
      where.OR = [
        { name: { contains: filters.search, mode: "insensitive" } },
        { code: { contains: filters.search, mode: "insensitive" } },
      ];
    }

    return departmentRepository.findMany(where);
  }

  async getDepartmentById(id: string) {
    const department = await departmentRepository.findById(id);
    if (!department) {
      throw createServiceError("Department not found", 404);
    }
    return department;
  }

  async updateDepartment(id: string, data: UpdateDepartmentDto) {
    await this.getDepartmentById(id);

    if (data.name) {
      const existing = await departmentRepository.findByName(data.name, id);
      if (existing) {
        throw createServiceError("A department with this name already exists", 409);
      }
    }

    return departmentRepository.updateById(id, data);
  }

  async deleteDepartment(id: string) {
    await this.getDepartmentById(id);

    const staffCount = await departmentRepository.countStaff(id);
    if (staffCount > 0) {
      throw createServiceError(
        "Cannot delete a department that still has staff assigned to it",
        409,
      );
    }

    await departmentRepository.deleteById(id);
    return { success: true };
  }
}

export { createServiceError };
export const departmentService = new DepartmentService();
