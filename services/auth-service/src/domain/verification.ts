import crypto from "crypto";

export const VERIFY_TOKEN_TTL_MS = 1000 * 60 * 60 * 24; // 24 hours

export function generateVerificationToken() {
  const token = crypto.randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + VERIFY_TOKEN_TTL_MS);
  const tokenHash = hashToken(token);

  return {
    token,       // plaintext (ONLY for email / test mode)
    tokenHash,  // stored in DB
    expiresAt
  };
}

export function hashToken(token: string): string {
  return crypto.createHash("sha256").update(token).digest("hex");
}

export function isVerificationTokenExpired(expiresAt: Date | null): boolean {
  if (!expiresAt) return true;
  return Date.now() > new Date(expiresAt).getTime();
}

export function tokensMatch(
  providedToken: string,
  storedHash: string
): boolean {
  const providedHash = hashToken(providedToken);

  // timing-safe comparison
  return crypto.timingSafeEqual(
    Buffer.from(providedHash, "hex"),
    Buffer.from(storedHash, "hex")
  );
}
