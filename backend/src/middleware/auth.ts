import type { NextFunction, Request, Response } from "express";
import { verifyAccess } from "../utils/jwt.js";

export function requireAuth(req: Request, res: Response, next: NextFunction): void {
  const header = req.headers.authorization;
  const token = header?.startsWith("Bearer ") ? header.slice(7) : null;
  if (!token) {
    res.setHeader("WWW-Authenticate", 'Bearer realm="api"');
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  try {
    const payload = verifyAccess(token);
    req.user = {
      sub: payload.sub,
      email: payload.email,
      role: payload.role,
      employeeId: payload.employeeId,
    };
    next();
  } catch {
    res.setHeader("WWW-Authenticate", 'Bearer error="invalid_token"');
    res.status(401).json({ error: "Unauthorized" });
  }
}
