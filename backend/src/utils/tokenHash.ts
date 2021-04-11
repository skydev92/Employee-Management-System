import { createHash, timingSafeEqual } from "node:crypto";

export function hashRefreshToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export function safeCompareTokenHash(token: string, storedHex: string): boolean {
  const a = hashRefreshToken(token);
  const ba = Buffer.from(a, "hex");
  const bb = Buffer.from(storedHex, "hex");
  if (ba.length !== bb.length) return false;
  return timingSafeEqual(ba, bb);
}
