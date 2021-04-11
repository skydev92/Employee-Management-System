import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import type { Role } from "../types/roles.js";

export type AccessPayload = {
  sub: string;
  email: string;
  role: Role;
  employeeId: string;
};

export function signAccess(payload: AccessPayload): string {
  return jwt.sign(payload, env.jwtAccessSecret, {
    expiresIn: env.accessTokenTtl as jwt.SignOptions["expiresIn"],
  });
}

export function verifyAccess(token: string): AccessPayload {
  return jwt.verify(token, env.jwtAccessSecret) as AccessPayload;
}

export function signRefresh(userId: string): string {
  return jwt.sign({ sub: userId, typ: "refresh" }, env.jwtRefreshSecret, {
    expiresIn: env.refreshTokenTtl as jwt.SignOptions["expiresIn"],
  });
}

export function verifyRefresh(token: string): { sub: string } {
  const decoded = jwt.verify(token, env.jwtRefreshSecret) as jwt.JwtPayload & {
    sub: string;
    typ?: string;
  };
  if (decoded.typ !== "refresh") throw new Error("Invalid refresh token");
  return { sub: decoded.sub };
}
