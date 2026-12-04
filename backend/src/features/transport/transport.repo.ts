import prisma from "../../lib/prisma";

export const userRepo = (prisma as any).user;
export const transportLocationRepo = (prisma as any).transportLocation;
export const transportRouteRepo = (prisma as any).transportRoute;
export const transportRouteStopRepo = (prisma as any).transportRouteStop;
export const transportRouteFareRepo = (prisma as any).transportRouteFare;
export const transportVehicleRepo = (prisma as any).transportVehicle;
export const transportStaffRepo = (prisma as any).transportStaff;
export const transportStaffAssignmentRepo = (prisma as any).transportStaffAssignment;
export const transportSubscriptionRepo = (prisma as any).transportSubscription;

export { prisma as transportPrisma };
