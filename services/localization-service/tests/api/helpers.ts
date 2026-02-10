// @ts-ignore
import jwt from "jsonwebtoken";

export function signServiceToken(secret: string, serviceName: string) {
  return jwt.sign(
    {
      svc: "gateway"
    },
    secret,
    {
      issuer: "lms-gateway",
      audience: serviceName,
      expiresIn: "5m"
    }
  );
}
