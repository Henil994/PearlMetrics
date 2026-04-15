import { Router } from "express";
import { z } from "zod";
import { requireAuth } from "../middleware/auth.js";
import { loginUser, logoutToken } from "../services/auth.service.js";

export const authRouter = Router();

authRouter.post("/login", (req, res) => {
  try {
    const schema = z.object({
      identifier: z.string().min(3).optional(),
      email: z.string().email().optional(),
      password: z.string().min(6)
    });

    const parsed = schema.safeParse(req.body);

    if (!parsed.success) {
      return res.status(400).json({
        error: "Validation Error",
        details: parsed.error.flatten()
      });
    }

    const identifier = parsed.data.identifier ?? parsed.data.email;

    if (!identifier) {
      return res.status(400).json({
        error: "Validation Error",
        message: "identifier or email is required"
      });
    }

    const session = loginUser(identifier, parsed.data.password);

    if (!session) {
      return res.status(401).json({
        error: "Unauthorized",
        message: "Invalid email or password"
      });
    }

    return res.json(session);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Login route failed";
    return res.status(500).json({
      error: "Login Internal Error",
      message
    });
  }
});

authRouter.get("/me", requireAuth, (req, res) => {
  res.json(req.user);
});

authRouter.post("/logout", requireAuth, (req, res) => {
  if (req.authToken) {
    logoutToken(req.authToken);
  }
  res.json({ ok: true });
});
