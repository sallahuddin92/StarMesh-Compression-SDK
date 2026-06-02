import { readFile, writeFile } from "node:fs/promises";
import { benchmarkSmBytes, decodePayloadValue, encodePayload, inspectSmBytes, readSmBytes, verifySmBytes } from "./container.js";

async function readBytesFromSource(source) {
  if (source instanceof Uint8Array || Buffer.isBuffer(source)) {
    return Buffer.from(source);
  }
  return readFile(source);
}

export async function readSmFile(path, options = {}) {
  const bytes = await readBytesFromSource(path);
  return readSmBytes(bytes, options);
}

export async function writeSmFile(path, payload, options = {}) {
  const bytes = encodePayload(payload, options);
  await writeFile(path, bytes);
  return {
    path,
    bytesWritten: bytes.length,
    contentType: options.contentType ?? "application/octet-stream"
  };
}

export async function inspectSmFile(path, options = {}) {
  const bytes = await readBytesFromSource(path);
  return inspectSmBytes(bytes, options);
}

export async function verifySmFile(path, options = {}) {
  const bytes = await readBytesFromSource(path);
  return verifySmBytes(bytes, options);
}

export async function decodePayload(path, options = {}) {
  const bytes = await readBytesFromSource(path);
  return decodePayloadValue(bytes, options);
}

export function encodePayloadBytes(payload, options = {}) {
  return encodePayload(payload, options);
}

export function benchmarkSmFilePayload(payload, options = {}) {
  return benchmarkSmBytes(payload, options);
}
