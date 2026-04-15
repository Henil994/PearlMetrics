import { config } from "dotenv";
import { z } from "zod";

config();

const envSchema = z.object({
  PORT: z.coerce.number().default(8080),
  CORS_ORIGIN: z.string().default("http://localhost:5173,http://127.0.0.1:5173"),
  DATABASE_URL: z.string().optional(),
  ADMIN_ID: z.string().default("ADM-1001"),
  ADMIN_EMAIL: z.string().email().default("admin@pearlmetrics.local"),
  ADMIN_PASSWORD: z.string().min(6).default("Admin@123"),
  CLIENT_ID: z.string().default("CLT-1001"),
  CLIENT_EMAIL: z.string().email().default("client@pearlmetrics.local"),
  CLIENT_PASSWORD: z.string().min(6).default("Client@123"),
  TOKEN_TTL_HOURS: z.coerce.number().int().min(1).max(72).default(12),
  JWT_SECRET: z.string().min(32).default("replace-this-with-a-long-random-secret-key")
});

export const env = envSchema.parse(process.env);
