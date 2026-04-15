import { env } from "../config/env.js";
import { AuthUser } from "../types/admin.js";
import { decodeToken, issueToken, revokeToken } from "../utils/token.js";

const users: Array<AuthUser & { password: string }> = [
  {
    userId: env.ADMIN_ID,
    email: env.ADMIN_EMAIL,
    role: "admin",
    password: env.ADMIN_PASSWORD,
    permissions: ["analytics:read", "map:read", "alerts:read", "alerts:write", "dashboard:read"]
  },
  {
    userId: env.CLIENT_ID,
    email: env.CLIENT_EMAIL,
    role: "client",
    password: env.CLIENT_PASSWORD,
    permissions: ["analytics:read", "map:read", "alerts:read", "dashboard:read"]
  }
];

export function loginUser(identifier: string, password: string) {
  const normalized = identifier.trim().toLowerCase();
  const found = users.find(
    (entry) =>
      (entry.email.toLowerCase() === normalized || entry.userId.toLowerCase() === normalized) &&
      entry.password === password
  );
  if (!found) {
    return null;
  }

  const user: AuthUser = {
    userId: found.userId,
    email: found.email,
    role: found.role,
    permissions: found.permissions
  };
  const session = issueToken(user, env.TOKEN_TTL_HOURS);

  return {
    token: session.token,
    user,
    expiresAt: session.expiresAt
  };
}

export function verifyToken(token: string) {
  return decodeToken(token);
}

export function logoutToken(token: string) {
  revokeToken(token);
}
