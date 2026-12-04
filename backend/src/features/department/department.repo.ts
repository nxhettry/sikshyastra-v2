import { Prisma } from "@prisma/client";
import prisma from "../../lib/prisma";
import { getCurrentSchoolId } from "../../lib/tenant-context";
import { CreateDepartmentDto, UpdateDepartmentDto } from "./department.dto";

const include = {
  head: {
    select: { id: true, fullname: true, email: true, role: true },
  },
  _count: {
    select: { staff: true },
  },
};

class DepartmentRepository {
  async create(data: CreateDepartmentDto) {
    return prisma.department.create({
      data: {
        schoolId: getCurrentSchoolId(),
        name: data.name,
        code: data.code || null,
        description: data.description || null,
        headUserId: data.headUserId || null,
      },
      include,
    });
  }

  async findMany(where: Prisma.DepartmentWhereInput) {
    return prisma.department.findMany({
      where,
      include,
      orderBy: { name: "asc" },
    });
  }

  async findById(id: string) {
    return prisma.department.findUnique({ where: { id }, include });
  }

  async findByName(name: string, excludeId?: string) {
    return prisma.department.findFirst({
      where: {
        name: { equals: name, mode: "insensitive" },
        ...(excludeId ? { id: { not: excludeId } } : {}),
      },
      select: { id: true },
    });
  }

  async updateById(id: string, data: UpdateDepartmentDto) {
    return prisma.department.update({
      where: { id },
      data: {
        ...(data.name !== undefined ? { name: data.name } : {}),
        ...(data.code !== undefined ? { code: data.code || null } : {}),
        ...(data.description !== undefined ? { description: data.description || null } : {}),
        ...(data.headUserId !== undefined ? { headUserId: data.headUserId || null } : {}),
        ...(data.isActive !== undefined ? { isActive: data.isActive } : {}),
      },
      include,
    });
  }

  async deleteById(id: string) {
    return prisma.department.delete({ where: { id } });
  }

  async countStaff(id: string) {
    return prisma.user.count({ where: { departmentId: id } });
  }
}

export const departmentRepository = new DepartmentRepository();
