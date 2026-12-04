import prisma from "../../lib/prisma";
import { runWithSchool } from "../../lib/tenant-context";
import { CourseCreationDto, CourseUpdateDto, RenameLevelDto } from "../course/course.dto";
import { courseService } from "../course/course.service";
import { ServiceError } from "./platform-schools.service";

export { ServiceError };

// Same runWithSchool(schoolId, ...) passthrough pattern as
// platform-fiscal-year.service.ts — lets a platform admin set up or fix a
// school's course structure directly (e.g. during onboarding), reusing the
// exact same validation the school's own principal-facing UI hits.
class PlatformCourseService {
  private async assertSchoolExists(schoolId: string) {
    const school = await prisma.school.findUnique({ where: { id: schoolId }, select: { id: true } });
    if (!school) {
      const error: ServiceError = new Error("School not found");
      error.statusCode = 404;
      throw error;
    }
  }

  async list(schoolId: string) {
    await this.assertSchoolExists(schoolId);
    return runWithSchool(schoolId, () => courseService.getCourses());
  }

  async create(schoolId: string, data: CourseCreationDto, createdBy?: string) {
    await this.assertSchoolExists(schoolId);
    return runWithSchool(schoolId, () => courseService.createCourse(data, createdBy));
  }

  async update(schoolId: string, courseId: string, data: CourseUpdateDto, updatedBy?: string) {
    await this.assertSchoolExists(schoolId);
    return runWithSchool(schoolId, () => courseService.updateCourse(courseId, data, updatedBy));
  }

  async renameLevel(schoolId: string, courseId: string, classId: string, data: RenameLevelDto) {
    await this.assertSchoolExists(schoolId);
    return runWithSchool(schoolId, () => courseService.renameLevel(courseId, classId, data));
  }

  async remove(schoolId: string, courseId: string) {
    await this.assertSchoolExists(schoolId);
    return runWithSchool(schoolId, () => courseService.deleteCourse(courseId));
  }
}

export const platformCourseService = new PlatformCourseService();
