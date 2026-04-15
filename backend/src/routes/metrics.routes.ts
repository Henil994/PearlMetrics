import { Router } from "express";
import { z } from "zod";
import { getLatestReport, getSummary, getTimeSeries } from "../services/metrics.service.js";

export const metricsRouter = Router();

metricsRouter.get("/summary", (_req, res) => {
  res.json(getSummary());
});

metricsRouter.get("/timeseries", (req, res) => {
  const schema = z.object({
    days: z.coerce.number().int().min(7).max(180).default(30)
  });

  const parsed = schema.safeParse(req.query);

  if (!parsed.success) {
    return res.status(400).json({
      error: "Validation Error",
      details: parsed.error.flatten()
    });
  }

  return res.json(getTimeSeries(parsed.data.days));
});

metricsRouter.get("/reports/latest", (_req, res) => {
  res.json(getLatestReport());
});

