import crypto from "crypto";
import { env } from "../config/env.js";
import { AuthUser } from "../types/admin.js";

type TokenPayload = {
  userId: string;
  email: string;
  role: "admin" | "client";
  permissions: string[];
  exp: number;
};

const revokedTokens = new Set<string>();

function toBase64Url(value: string) {
  return Buffer.from(value)
    .toString("base64")
    .replace(/=/g, "")
    .replace(/\+/g, "-")
    .replace(/\//g, "_");
}

function fromBase64Url(value: string) {
  const normalized = value.replace(/-/g, "+").replace(/_/g, "/");
  const padded = normalized.padEnd(normalized.length + ((4 - (normalized.length % 4)) % 4), "=");
  return Buffer.from(padded, "base64").toString("utf8");
}

function sign(payload: TokenPayload) {
  const header = toBase64Url(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const body = toBase64Url(JSON.stringify(payload));
  const signature = crypto
    .createHmac("sha256", env.JWT_SECRET)
    .update(`${header}.${body}`)
    .digest("base64")
    .replace(/=/g, "")
    .replace(/\+/g, "-")
    .replace(/\//g, "_");
  return `${header}.${body}.${signature}`;
}

export function issueToken(user: AuthUser, ttlHours: number) {
  const exp = Math.floor(Date.now() / 1000) + ttlHours * 60 * 60;
  const token = sign({
    userId: user.userId,
    email: user.email,
    role: user.role,
    permissions: user.permissions,
    exp
  });

  return {
    token,
    expiresAt: new Date(exp * 1000).toISOString()
  };
}

export function revokeToken(token: string) {
  revokedTokens.add(token);
}

export function decodeToken(token: string): AuthUser | null {
  if (revokedTokens.has(token)) {
    return null;
  }

  const parts = token.split(".");
  if (parts.length !== 3) {
    return null;
  }

  const [header, body, signature] = parts;
  const expectedSignature = crypto
    .createHmac("sha256", env.JWT_SECRET)
    .update(`${header}.${body}`)
    .digest("base64")
    .replace(/=/g, "")
    .replace(/\+/g, "-")
    .replace(/\//g, "_");

  if (signature !== expectedSignature) {
    return null;
  }

  const payload = JSON.parse(fromBase64Url(body)) as TokenPayload;
  const now = Math.floor(Date.now() / 1000);
  if (payload.exp <= now) {
    return null;
  }

  return {
    userId: payload.userId,
    email: payload.email,
    role: payload.role,
    permissions: payload.permissions
  };
}
