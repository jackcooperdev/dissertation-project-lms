export function decodeBase64(input: string): string {
  if (!input || input.trim() === "") {
    throw new Error("BASE64_INPUT_EMPTY");
  }

  let decoded: string;

  try {
    decoded = Buffer.from(input, "base64").toString("utf-8");
  } catch {
    throw new Error("INVALID_BASE64_INPUT");
  }

  if (!decoded || decoded.trim() === "") {
    throw new Error("BASE64_DECODE_EMPTY");
  }

  return decoded;
}

export function encodeBase64(input: string): string {
  // Empty string is a valid translation result
  return Buffer.from(input ?? "", "utf-8").toString("base64");
}
