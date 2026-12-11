import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";

export const ADMIN_SESSION_COOKIE = "admin_auth";
export const ADMIN_SESSION_MAX_AGE = 60 * 60 * 8;

const getSessionSecret = () => process.env.ADMIN_SESSION_SECRET;

export function isValidAdminPassword(password: string) {
  const configuredPassword = process.env.ADMIN_PASSWORD;
  if (!configuredPassword) return false;

  const supplied = Buffer.from(password);
  const configured = Buffer.from(configuredPassword);
  return supplied.length === configured.length && timingSafeEqual(supplied, configured);
}

export function createAdminSession() {
  const secret = getSessionSecret();
  if (!secret || secret.length < 32) {
    throw new Error("ADMIN_SESSION_SECRET must be configured with at least 32 characters.");
  }

  const expiresAt = Math.floor(Date.now() / 1000) + ADMIN_SESSION_MAX_AGE;
  const signature = createHmac("sha256", secret).update(String(expiresAt)).digest("base64url");
  return `${expiresAt}.${signature}`;
}

export function isValidAdminSession(token?: string) {
  const secret = getSessionSecret();
  if (!token || !secret || secret.length < 32) return false;

  const [expiresAtText, signature, ...extraParts] = token.split(".");
  const expiresAt = Number(expiresAtText);
  if (
    extraParts.length > 0 ||
    !signature ||
    !Number.isSafeInteger(expiresAt) ||
    expiresAt <= Math.floor(Date.now() / 1000)
  ) {
    return false;
  }

  const expected = createHmac("sha256", secret).update(String(expiresAt)).digest();
  let supplied: Buffer;
  try {
    supplied = Buffer.from(signature, "base64url");
  } catch {
    return false;
  }

  return supplied.length === expected.length && timingSafeEqual(supplied, expected);
}
