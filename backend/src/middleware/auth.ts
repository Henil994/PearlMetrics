import { NextFunction, Request, Response } from "express";
import { verifyToken } from "../services/auth.service.js";
import { AuthUser } from "../types/admin.js";

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
      authToken?: string;
    }
  }
}

export function requireAuth(req: Request, res: Response, next: NextFunction) {
  const authHeader = req.header("authorization");
  const token = authHeader?.startsWith("Bearer ") ? authHeader.slice(7) : null;

  if (!token) {
    return res.status(401).json({ error: "Unauthorized", message: "Missing bearer token" });
  }

  const user = verifyToken(token);

  if (!user) {
    return res.status(401).json({ error: "Unauthorized", message: "Invalid or expired token" });
  }

  req.user = user;
  req.authToken = token;
  return next();
}
