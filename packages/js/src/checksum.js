import { createHash } from "node:crypto";

export function sha256(bytes) {
  return createHash("sha256").update(Buffer.from(bytes)).digest();
}

export function sha256Hex(bytes) {
  return sha256(bytes).toString("hex");
}
