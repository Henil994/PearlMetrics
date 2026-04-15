import { Router } from "express";
import { z } from "zod";
import { requireAuth } from "../middleware/auth.js";
import {
  getAlerts,
  getAnalyticsOverview,
  getMapLocations,
  getSystemSnapshot,
  updateAlertStatus
} from "../services/admin.service.js";

export const adminRouter = Router();

adminRouter.use(requireAuth);

adminRouter.get("/analytics/overview", async (_req, res, next) => {
  try {
    const payload = await getAnalyticsOverview();
    res.json(payload);
  } catch (error) {
    next(error);
  }
});

adminRouter.get("/alerts", async (_req, res, next) => {
  try {
    const payload = await getAlerts();
    res.json(payload);
  } catch (error) {
    next(error);
  }
});

adminRouter.patch("/alerts/:id", async (req, res, next) => {
  if (req.user?.role !== "admin") {
    return res.status(403).json({
      error: "Forbidden",
      message: "Only admin can update alert status"
    });
  }

  const paramsSchema = z.object({
    id: z.coerce.number().int().positive()
  });
  const bodySchema = z.object({
    status: z.enum(["open", "acknowledged", "resolved"])
  });

  const paramsParsed = paramsSchema.safeParse(req.params);
  const bodyParsed = bodySchema.safeParse(req.body);

  if (!paramsParsed.success || !bodyParsed.success) {
    return res.status(400).json({
      error: "Validation Error",
      details: {
        params: paramsParsed.success ? null : paramsParsed.error.flatten(),
        body: bodyParsed.success ? null : bodyParsed.error.flatten()
      }
    });
  }

  try {
    const updated = await updateAlertStatus(paramsParsed.data.id, bodyParsed.data.status);

    if (!updated) {
      return res.status(404).json({
        error: "Not Found",
        message: "Alert not found"
      });
    }

    return res.json(updated);
  } catch (error) {
    return next(error);
  }
});

adminRouter.get("/map/locations", (_req, res) => {
  res.json(getMapLocations());
});

adminRouter.get("/system/snapshot", (_req, res) => {
  res.json(getSystemSnapshot());
});
