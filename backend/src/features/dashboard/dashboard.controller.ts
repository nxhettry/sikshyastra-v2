import { Request, Response } from "express";
import { dashboardService } from "./dashboard.service";

const sendSuccess = <T>(res: Response, data: T, message = "Success") => {
  return res.status(200).json({ success: true, message, data });
};

const sendError = (res: Response, message: string, statusCode = 500) => {
  return res.status(statusCode).json({ success: false, message, data: null });
};

class DashboardController {
  async getStats(req: Request, res: Response) {
    try {
      const stats = await dashboardService.getStats();
      return sendSuccess(res, stats, "Dashboard stats fetched successfully");
    } catch (error) {
      const message = error instanceof Error ? error.message : "Failed to fetch dashboard stats";
      return sendError(res, message);
    }
  }
}

export const dashboardController = new DashboardController();
