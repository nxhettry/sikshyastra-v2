import { Request, Response } from "express";
import { courseProgressService } from "./course-progress.service";

class CourseProgressController {
  async getMyProgress(req: Request, res: Response) {
    const auth = req.auth;
    if (!auth) {
      return res.status(401).json({ success: false, message: "Authentication required", data: null });
    }

    const role = auth.role.toLowerCase();
    if (role === "parent") {
      return res
        .status(403)
        .json({ success: false, message: "Use the child course progress endpoint", data: null });
    }

    try {
      // Any staff role resolves through the routine grid; roles that teach
      // nothing simply get an empty list.
      const data =
        role === "student"
          ? await courseProgressService.getStudentCourseProgress(auth.userId)
          : await courseProgressService.getTeacherCourseProgress(auth.userId);
      return res.status(200).json({ success: true, message: "Course progress fetched", data });
    } catch (error) {
      console.error("[course-progress]", error);
      return res.status(500).json({ success: false, message: "Failed to fetch course progress", data: null });
    }
  }
}

export const courseProgressController = new CourseProgressController();
