import { deflateRawSync, inflateRawSync } from "node:zlib";
import { UnsupportedCodecError } from "./errors.js";

export const CodecId = Object.freeze({
  None: 0,
  DeflateRaw: 1
});

export function codecName(codecId) {
  if (codecId === CodecId.None) {
    return "none";
  }
  if (codecId === CodecId.DeflateRaw) {
    return "deflate-raw";
  }
  return `unknown-${codecId}`;
}

export function codecIdFromName(name) {
  const normalized = String(name ?? "").trim().toLowerCase();
  if (normalized === "" || normalized === "deflate" || normalized === "deflate-raw" || normalized === "zlib") {
    return CodecId.DeflateRaw;
  }
  if (normalized === "none" || normalized === "identity") {
    return CodecId.None;
  }
  throw new Error(`Unsupported codec: ${name}`);
}

export function compressPayload(payload, codecId) {
  const bytes = Buffer.from(payload);
  switch (codecId) {
    case CodecId.None:
      return Buffer.from(bytes);
    case CodecId.DeflateRaw:
      return deflateRawSync(bytes);
    default:
      throw new UnsupportedCodecError(codecId);
  }
}

export function decompressPayload(payload, codecId) {
  const bytes = Buffer.from(payload);
  switch (codecId) {
    case CodecId.None:
      return Buffer.from(bytes);
    case CodecId.DeflateRaw:
      return inflateRawSync(bytes);
    default:
      throw new UnsupportedCodecError(codecId);
  }
}
