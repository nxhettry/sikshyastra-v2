import { Router } from "express";
import { authenticate, requireFeature } from "../../lib/middleware/authenticate";
import { transportController } from "./transport.controller";

const router = Router();
router.use(authenticate);
router.use(requireFeature("transportation"));

// Locations
router.get("/locations", (req, res) => transportController.listLocations(req, res));
router.post("/locations", (req, res) => transportController.createLocation(req, res));
router.put("/locations/:id", (req, res) => transportController.updateLocation(req, res));
router.delete("/locations/:id", (req, res) => transportController.deleteLocation(req, res));

// Routes
router.get("/routes", (req, res) => transportController.listRoutes(req, res));
router.get("/routes/:id", (req, res) => transportController.getRouteDetail(req, res));
router.post("/routes", (req, res) => transportController.createRoute(req, res));
router.put("/routes/:id", (req, res) => transportController.updateRoute(req, res));
router.delete("/routes/:id", (req, res) => transportController.deleteRoute(req, res));

// Stops within a route
router.post("/routes/:routeId/stops", (req, res) => transportController.addStop(req, res));
router.put("/routes/:routeId/stops/:stopId", (req, res) =>
  transportController.updateStop(req, res)
);
router.delete("/routes/:routeId/stops/:stopId", (req, res) =>
  transportController.deleteStop(req, res)
);
router.post("/routes/:routeId/stops/reorder", (req, res) =>
  transportController.reorderStops(req, res)
);

// Fares within a route
router.post("/routes/:routeId/fares", (req, res) =>
  transportController.upsertFare(req, res)
);
router.post("/routes/:routeId/fares/bulk", (req, res) =>
  transportController.upsertFaresBulk(req, res)
);
router.delete("/routes/:routeId/fares/:fareId", (req, res) =>
  transportController.deleteFare(req, res)
);

// Vehicles
router.get("/vehicles", (req, res) => transportController.listVehicles(req, res));
router.post("/vehicles", (req, res) => transportController.createVehicle(req, res));
router.put("/vehicles/:id", (req, res) => transportController.updateVehicle(req, res));
router.delete("/vehicles/:id", (req, res) => transportController.deleteVehicle(req, res));

// Staff + assignments
router.get("/staff", (req, res) => transportController.listStaff(req, res));
router.post("/staff", (req, res) => transportController.createStaff(req, res));
router.put("/staff/:id", (req, res) => transportController.updateStaff(req, res));
router.delete("/staff/:id", (req, res) => transportController.deleteStaff(req, res));
router.post("/staff/assignments", (req, res) =>
  transportController.assignStaff(req, res)
);
router.delete("/staff/assignments/:id", (req, res) =>
  transportController.unassignStaff(req, res)
);

// Subscriptions + billing
router.get("/subscriptions", (req, res) =>
  transportController.listSubscriptions(req, res)
);
router.post("/subscriptions", (req, res) =>
  transportController.createSubscription(req, res)
);
router.put("/subscriptions/:id", (req, res) =>
  transportController.updateSubscription(req, res)
);
router.post("/subscriptions/:id/cancel", (req, res) =>
  transportController.cancelSubscription(req, res)
);
router.post("/subscriptions/bill", (req, res) =>
  transportController.billSubscriptions(req, res)
);

export default router;
