import type { CookieOptions, Response } from "express";
import { env } from "../config/env.js";

const REFRESH_COOKIE = "refresh";

export function refreshCookieOptions(): CookieOptions {
  const secure = env.nodeEnv === "production";
  return {
    httpOnly: true,
    secure,
    sameSite: "lax",
    path: "/",
    maxAge: 7 * 24 * 60 * 60 * 1000,
  };
}

export function setRefreshCookie(res: Response, token: string): void {
  res.cookie(REFRESH_COOKIE, token, refreshCookieOptions());
}

export function clearRefreshCookie(res: Response): void {
  res.clearCookie(REFRESH_COOKIE, { path: "/", sameSite: "lax", secure: env.nodeEnv === "production" });
}

export { REFRESH_COOKIE };
