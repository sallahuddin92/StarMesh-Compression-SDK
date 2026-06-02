import { performance } from "node:perf_hooks";
import { BinaryReader, BinaryWriter, concatBytes } from "./binary.js";
import { sha256 } from "./checksum.js";
import { CodecId, codecName, compressPayload, decompressPayload } from "./codec.js";
import {
  InvalidMagicError,
  PayloadDecodeError,
  SmFormatError,
  SmChecksumError,
  SmManifestError,
  SmMetadataError,
  UnsupportedSchemaVersionError,
  UnsupportedVersionError
} from "./errors.js";
import {
  estimateSignatureEnvelopeBytes,
  inspectSignature,
  signContainerBytes,
  verifySignature
} from "./signature.js";

export const SM_MAGIC = "SMESH";
export const SM_VERSION = 1;
export const SM_SCHEMA_VERSION = 1;
export const SM_CHECKSUM_LENGTH = 32;
export const SM_FLAG_SIGNATURE = 1 << 0;
export const SM_HEADER_SIZE = 48;

function nowTimestampMs(input) {
  if (input instanceof Date) {
    return input.getTime();
  }
  if (typeof input === "number") {
    return input;
  }
  if (typeof input === "string" && input.trim()) {
    return new Date(input).getTime();
  }
  return Date.now();
}

function normalizeTimestampIso(input, fallback) {
  if (typeof input === "string" && input.trim()) {
    const parsed = new Date(input);
    if (!Number.isNaN(parsed.getTime())) {
      return parsed.toISOString();
    }
  }
  return new Date(fallback).toISOString();
}

function encodeJson(value) {
  return Buffer.from(JSON.stringify(value, null, 2), "utf8");
}

function decodeJson(buffer, errorClass, defaultValue) {
  const text = Buffer.from(buffer).toString("utf8");
  if (!text.trim()) {
    return defaultValue;
  }
  try {
    return JSON.parse(text);
  } catch (error) {
    throw new errorClass(error instanceof Error ? error.message : "Unable to parse JSON");
  }
}

function isPlainObject(value) {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value) && !Buffer.isBuffer(value) && !(value instanceof Uint8Array);
}

function normalizeInputPayload(payload, contentType) {
  if (Buffer.isBuffer(payload) || payload instanceof Uint8Array) {
    return Buffer.from(payload);
  }
  if (typeof payload === "string") {
    return Buffer.from(payload, "utf8");
  }
  if (isPlainObject(payload) || Array.isArray(payload)) {
    return Buffer.from(JSON.stringify(payload, null, 2), "utf8");
  }
  throw new TypeError(`Unsupported payload type for content type ${contentType}`);
}

function defaultContentType(payload, requestedContentType) {
  if (requestedContentType?.trim()) {
    return requestedContentType.trim();
  }
  if (typeof payload === "string") {
    return "text/plain; charset=utf-8";
  }
  if (isPlainObject(payload) || Array.isArray(payload)) {
    return "application/json";
  }
  return "application/octet-stream";
}

function cloneJson(value) {
  return JSON.parse(JSON.stringify(value));
}

function assertPlainObject(value, fieldName) {
  if (!isPlainObject(value)) {
    throw new SmFormatError(`${fieldName} must be a JSON object`);
  }
}

function assertString(value, fieldName) {
  if (typeof value !== "string" || !value.trim()) {
    throw new SmFormatError(`${fieldName} must be a non-empty string`);
  }
}

function assertOptionalString(value, fieldName) {
  if (value !== undefined) {
    assertString(value, fieldName);
  }
}

function assertOptionalNumber(value, fieldName) {
  if (value !== undefined && (!Number.isInteger(value) || value < 0)) {
    throw new SmFormatError(`${fieldName} must be a non-negative integer`);
  }
}

function assertOptionalIsoString(value, fieldName) {
  if (value === undefined) {
    return;
  }
  if (typeof value !== "string" || Number.isNaN(Date.parse(value))) {
    throw new SmFormatError(`${fieldName} must be an ISO-8601 string`);
  }
}

function assertStringArray(value, fieldName) {
  if (value !== undefined && (!Array.isArray(value) || value.some((entry) => typeof entry !== "string"))) {
    throw new SmFormatError(`${fieldName} must be an array of strings`);
  }
}

function normalizeManifest(manifest, contentType, createdAtMs) {
  const normalized = manifest ? cloneJson(manifest) : {};
  assertPlainObject(normalized, "manifest");

  if (normalized.manifestVersion === undefined) {
    normalized.manifestVersion = 1;
  }
  if (!Number.isInteger(normalized.manifestVersion) || normalized.manifestVersion < 1) {
    throw new SmFormatError("manifestVersion must be a positive integer");
  }

  assertOptionalString(normalized.datasetId, "datasetId");
  assertOptionalString(normalized.datasetName, "datasetName");
  if (normalized.schemaVersion === undefined) {
    normalized.schemaVersion = "1";
  }
  assertString(normalized.schemaVersion, "schemaVersion");
  assertOptionalNumber(normalized.recordCount, "recordCount");
  assertOptionalIsoString(normalized.createdAt, "createdAt");
  if (normalized.createdAt === undefined) {
    normalized.createdAt = new Date(createdAtMs).toISOString();
  }
  assertOptionalString(normalized.contentType, "contentType");
  if (normalized.contentType === undefined) {
    normalized.contentType = contentType;
  }
  assertOptionalString(normalized.producer, "producer");
  assertOptionalString(normalized.compressionProfile, "compressionProfile");
  assertStringArray(normalized.compatibility, "compatibility");
  assertStringArray(normalized.tags, "tags");

  if (!normalized.datasetId) {
    normalized.datasetId = "starmesh-container";
  }
  if (!normalized.datasetName) {
    normalized.datasetName = normalized.datasetId;
  }

  return normalized;
}

function normalizeMetadata(metadata) {
  const normalized = metadata ? cloneJson(metadata) : {};
  assertPlainObject(normalized, "metadata");

  if (normalized.metadataVersion === undefined) {
    normalized.metadataVersion = 1;
  }
  if (!Number.isInteger(normalized.metadataVersion) || normalized.metadataVersion < 1) {
    throw new SmFormatError("metadataVersion must be a positive integer");
  }

  assertOptionalString(normalized.appDomain, "appDomain");
  assertOptionalString(normalized.payloadKind, "payloadKind");
  assertOptionalString(normalized.cachePolicy, "cachePolicy");
  assertOptionalString(normalized.signingPolicy, "signingPolicy");
  assertOptionalString(normalized.compressionPurpose, "compressionPurpose");
  assertOptionalString(normalized.sourceDescription, "sourceDescription");
  assertOptionalString(normalized.createdBy, "createdBy");

  return normalized;
}

function normalizeSignatureInput(signature) {
  if (!signature) {
    return { rawSignatureBytes: Buffer.alloc(0), signOptions: null };
  }

  if (Buffer.isBuffer(signature) || signature instanceof Uint8Array || typeof signature === "string") {
    return { rawSignatureBytes: Buffer.from(signature), signOptions: null };
  }

  if (typeof signature === "object") {
    return {
      rawSignatureBytes: Buffer.alloc(0),
      signOptions: {
        algorithm: signature.algorithm ?? "ed25519",
        privateKey: signature.privateKey,
        keyId: signature.keyId
      }
    };
  }

  throw new TypeError("Unsupported signature option type");
}

function encodeHeader(header) {
  const writer = new BinaryWriter();
  writer.writeBytes(Buffer.from(SM_MAGIC, "ascii"));
  writer.writeUInt8(header.version);
  writer.writeUInt16(header.schemaVersion);
  writer.writeUInt8(header.codecId);
  writer.writeUInt8(header.flags);
  writer.writeUInt64(header.createdAtMs);
  writer.writeUInt32(header.contentTypeLength);
  writer.writeUInt32(header.manifestLength);
  writer.writeUInt32(header.metadataLength);
  writer.writeUInt32(header.payloadLength);
  writer.writeUInt16(header.checksumLength);
  writer.writeUInt16(header.signatureLength);
  writer.writeUInt16(0);
  writer.writeUInt16(0);
  writer.writeUInt16(0);
  writer.writeUInt16(0);
  writer.writeUInt16(0);
  return writer.toUint8Array();
}

function decodeHeader(bytes) {
  const reader = new BinaryReader(bytes);
  const magic = reader.readBytes(5).toString("ascii");
  const version = reader.readUInt8();
  const schemaVersion = reader.readUInt16();
  const codecId = reader.readUInt8();
  const flags = reader.readUInt8();
  const createdAtMs = reader.readUInt64();
  const contentTypeLength = reader.readUInt32();
  const manifestLength = reader.readUInt32();
  const metadataLength = reader.readUInt32();
  const payloadLength = reader.readUInt32();
  const checksumLength = reader.readUInt16();
  const signatureLength = reader.readUInt16();
  reader.readUInt16();
  reader.readUInt16();
  reader.readUInt16();
  reader.readUInt16();
  reader.readUInt16();

  if (magic !== SM_MAGIC) {
    throw new InvalidMagicError();
  }
  if (version !== SM_VERSION) {
    throw new UnsupportedVersionError(version, SM_VERSION);
  }
  if (schemaVersion > SM_SCHEMA_VERSION) {
    throw new UnsupportedSchemaVersionError(schemaVersion, SM_SCHEMA_VERSION);
  }
  if (checksumLength !== SM_CHECKSUM_LENGTH) {
    throw new SmFormatError(`Unsupported checksum length ${checksumLength}; expected=${SM_CHECKSUM_LENGTH}`);
  }

  return {
    magic,
    version,
    schemaVersion,
    codecId,
    flags,
    createdAtMs,
    contentTypeLength,
    manifestLength,
    metadataLength,
    payloadLength,
    checksumLength,
    signatureLength
  };
}

function splitContainer(bytes) {
  const buffer = Buffer.from(bytes);
  if (buffer.length < SM_HEADER_SIZE) {
    throw new RangeError("Container too small to contain .sm header");
  }
  const header = decodeHeader(buffer.subarray(0, SM_HEADER_SIZE));
  let offset = SM_HEADER_SIZE;
  const contentType = buffer.subarray(offset, offset + header.contentTypeLength);
  offset += header.contentTypeLength;
  const manifest = buffer.subarray(offset, offset + header.manifestLength);
  offset += header.manifestLength;
  const metadata = buffer.subarray(offset, offset + header.metadataLength);
  offset += header.metadataLength;
  const payload = buffer.subarray(offset, offset + header.payloadLength);
  offset += header.payloadLength;
  const checksum = buffer.subarray(offset, offset + header.checksumLength);
  offset += header.checksumLength;
  const signature = header.signatureLength > 0 ? buffer.subarray(offset, offset + header.signatureLength) : undefined;
  offset += header.signatureLength;
  if (offset !== buffer.length) {
    throw new SmFormatError("Trailing bytes found after the .sm container");
  }
  return { header, contentType, manifest, metadata, payload, checksum, signature };
}

function computeChecksum(headerBytes, contentType, manifest, metadata, payload) {
  return sha256(concatBytes([headerBytes, contentType, manifest, metadata, payload]));
}

function decodedPayloadValue(contentType, payloadBytes) {
  if (/json/i.test(contentType)) {
    try {
      return JSON.parse(Buffer.from(payloadBytes).toString("utf8"));
    } catch (error) {
      throw new PayloadDecodeError(error instanceof Error ? error.message : "Unable to parse JSON payload");
    }
  }
  if (/^text\//i.test(contentType) || /charset=utf-8/i.test(contentType)) {
    return Buffer.from(payloadBytes).toString("utf8");
  }
  return Buffer.from(payloadBytes);
}

export function encodePayload(payload, options = {}) {
  const contentType = defaultContentType(payload, options.contentType);
  const codecId = options.codecId ?? CodecId.DeflateRaw;
  const rawPayload = normalizeInputPayload(payload, contentType);
  const packedPayload = compressPayload(rawPayload, codecId);
  const createdAtMs = nowTimestampMs(options.createdAt ?? options.manifest?.createdAt);
  const manifest = normalizeManifest(options.manifest, contentType, createdAtMs);
  const metadata = normalizeMetadata(options.metadata);
  const signatureInput = normalizeSignatureInput(options.signature);
  const signatureLength = signatureInput.signOptions
    ? estimateSignatureEnvelopeBytes(signatureInput.signOptions)
    : signatureInput.rawSignatureBytes.length;
  const contentTypeBytes = Buffer.from(contentType, "utf8");
  const manifestBytes = encodeJson(manifest);
  const metadataBytes = encodeJson(metadata);

  const header = {
    magic: SM_MAGIC,
    version: SM_VERSION,
    schemaVersion: manifest.schemaVersion,
    codecId,
    flags: signatureLength > 0 ? SM_FLAG_SIGNATURE : 0,
    createdAtMs,
    contentTypeLength: contentTypeBytes.length,
    manifestLength: manifestBytes.length,
    metadataLength: metadataBytes.length,
    payloadLength: packedPayload.length,
    checksumLength: SM_CHECKSUM_LENGTH,
    signatureLength
  };

  const headerBytes = encodeHeader(header);
  const checksum = computeChecksum(headerBytes, contentTypeBytes, manifestBytes, metadataBytes, packedPayload);
  const unsignedBytes = concatBytes([
    headerBytes,
    contentTypeBytes,
    manifestBytes,
    metadataBytes,
    packedPayload,
    checksum
  ]);
  const signatureBytes = signatureInput.signOptions
    ? signContainerBytes(unsignedBytes, signatureInput.signOptions).envelopeBytes
    : signatureInput.rawSignatureBytes;

  return concatBytes([
    unsignedBytes,
    signatureBytes
  ]);
}

export function decodeSmContainer(bytes, options = {}) {
  const split = splitContainer(bytes);
  const headerBytes = Buffer.from(bytes).subarray(0, SM_HEADER_SIZE);
  const expectedChecksum = computeChecksum(headerBytes, split.contentType, split.manifest, split.metadata, split.payload);
  if (!expectedChecksum.equals(split.checksum)) {
    throw new SmChecksumError();
  }

  const contentType = split.contentType.toString("utf8");
  const manifest = normalizeManifest(decodeJson(split.manifest, SmManifestError, {}), contentType, split.header.createdAtMs);
  const metadata = normalizeMetadata(decodeJson(split.metadata, SmMetadataError, {}));
  const rawPayload = decompressPayload(split.payload, split.header.codecId);
  const decodedPayload = decodedPayloadValue(contentType, rawPayload);
  const signatureStatus = options.publicKey || options.requireSignature
    ? verifySignature({
      signatureBytes: split.signature,
      publicKey: options.publicKey,
      requireSignature: options.requireSignature,
      signatureAlgorithm: options.signatureAlgorithm,
      unsignedBytes: Buffer.from(bytes).subarray(0, SM_HEADER_SIZE + split.header.contentTypeLength + split.header.manifestLength + split.header.metadataLength + split.header.payloadLength + split.header.checksumLength)
    })
    : inspectSignature({
      signatureBytes: split.signature,
      publicKey: null,
      requireSignature: false,
      signatureAlgorithm: options.signatureAlgorithm,
      unsignedBytes: Buffer.from(bytes).subarray(0, SM_HEADER_SIZE + split.header.contentTypeLength + split.header.manifestLength + split.header.metadataLength + split.header.payloadLength + split.header.checksumLength)
    });

  return {
    header: split.header,
    contentType,
    manifest,
    metadata,
    payload: Buffer.from(rawPayload),
    decodedPayload,
    checksum: Buffer.from(split.checksum),
    checksumHex: split.checksum.toString("hex"),
    signature: split.signature ? Buffer.from(split.signature) : undefined,
    checksumValid: true,
    hasSignature: split.header.signatureLength > 0,
    signatureAlgorithm: signatureStatus.signatureAlgorithm,
    signatureVerified: signatureStatus.signatureVerified,
    signatureRequired: signatureStatus.signatureRequired
  };
}

export function inspectSmContainer(bytes, options = {}) {
  const split = splitContainer(bytes);
  const headerBytes = Buffer.from(bytes).subarray(0, SM_HEADER_SIZE);
  const checksum = computeChecksum(headerBytes, split.contentType, split.manifest, split.metadata, split.payload);
  const checksumValid = checksum.equals(split.checksum);
  const rawPayloadBytes = split.header.codecId === CodecId.None ? split.payload.length : decompressPayload(split.payload, split.header.codecId).length;
  const contentType = split.contentType.toString("utf8");
  const manifest = normalizeManifest(decodeJson(split.manifest, SmManifestError, {}), contentType, split.header.createdAtMs);
  const metadata = normalizeMetadata(decodeJson(split.metadata, SmMetadataError, {}));
  const unsignedBytes = Buffer.from(bytes).subarray(0, SM_HEADER_SIZE + split.header.contentTypeLength + split.header.manifestLength + split.header.metadataLength + split.header.payloadLength + split.header.checksumLength);
  const signatureStatus = inspectSignature({
    signatureBytes: split.signature,
    publicKey: options.publicKey ?? null,
    requireSignature: options.requireSignature ?? false,
    signatureAlgorithm: options.signatureAlgorithm,
    unsignedBytes
  });

  return {
    header: split.header,
    contentType,
    manifest,
    metadata,
    rawPayloadBytes,
    storedPayloadBytes: split.payload.length,
    checksumValid,
    hasSignature: split.header.signatureLength > 0,
    signatureAlgorithm: signatureStatus.signatureAlgorithm,
    signatureVerified: signatureStatus.signatureVerified,
    signatureRequired: signatureStatus.signatureRequired,
    compressionRatio: split.payload.length > 0 ? Number((rawPayloadBytes / split.payload.length).toFixed(4)) : 0,
    checksumHex: split.checksum.toString("hex")
  };
}

export function verifySmContainer(bytes, options = {}) {
  const split = splitContainer(bytes);
  const headerBytes = Buffer.from(bytes).subarray(0, SM_HEADER_SIZE);
  const checksum = computeChecksum(headerBytes, split.contentType, split.manifest, split.metadata, split.payload);
  const checksumValid = checksum.equals(split.checksum);
  if (!checksumValid) {
    throw new SmChecksumError();
  }
  const contentType = split.contentType.toString("utf8");
  normalizeManifest(decodeJson(split.manifest, SmManifestError, {}), contentType, split.header.createdAtMs);
  normalizeMetadata(decodeJson(split.metadata, SmMetadataError, {}));
  const unsignedBytes = Buffer.from(bytes).subarray(0, SM_HEADER_SIZE + split.header.contentTypeLength + split.header.manifestLength + split.header.metadataLength + split.header.payloadLength + split.header.checksumLength);
  const signatureStatus = verifySignature({
    signatureBytes: split.signature,
    publicKey: options.publicKey ?? null,
    requireSignature: options.requireSignature ?? false,
    signatureAlgorithm: options.signatureAlgorithm,
    unsignedBytes
  });
  return {
    ok: true,
    header: split.header,
    contentType,
    checksumHex: split.checksum.toString("hex"),
    checksumValid: true,
    hasSignature: split.header.signatureLength > 0,
    signatureAlgorithm: signatureStatus.signatureAlgorithm,
    signatureVerified: signatureStatus.signatureVerified,
    signatureRequired: signatureStatus.signatureRequired
  };
}

export function readSmBytes(bytes, options = {}) {
  return decodeSmContainer(bytes, options);
}

export function inspectSmBytes(bytes, options = {}) {
  return inspectSmContainer(bytes, options);
}

export function verifySmBytes(bytes, options = {}) {
  return verifySmContainer(bytes, options);
}

export function decodePayloadValue(bytes, options = {}) {
  const decoded = decodeSmContainer(bytes, options);
  return decoded.decodedPayload;
}

export function benchmarkSmBytes(payload, options = {}) {
  const iterations = Math.max(1, options.iterations ?? 25);
  const codecId = options.codecId ?? CodecId.DeflateRaw;
  const contentType = options.contentType ?? "application/json";
  const normalizedManifest = normalizeManifest(options.manifest ?? { datasetId: "benchmark", datasetName: "benchmark" }, contentType, Date.now());
  const normalizedMetadata = normalizeMetadata(options.metadata);

  let encoded = Buffer.alloc(0);
  let encodeTotal = 0;
  let decodeTotal = 0;

  for (let index = 0; index < iterations; index += 1) {
    const encodeStart = performance.now();
    encoded = encodePayload(payload, { contentType, codecId, manifest: normalizedManifest, metadata: normalizedMetadata });
    encodeTotal += performance.now() - encodeStart;

    const decodeStart = performance.now();
    decodeSmContainer(encoded);
    decodeTotal += performance.now() - decodeStart;
  }

  const rawBytes = Buffer.from(payload).length;
  return {
    rawBytes,
    containerBytes: encoded.length,
    payloadBytes: encoded.length - SM_HEADER_SIZE,
    compressionRatio: encoded.length > 0 ? Number((rawBytes / encoded.length).toFixed(4)) : 0,
    encodeAvgMs: Number((encodeTotal / iterations).toFixed(4)),
    decodeAvgMs: Number((decodeTotal / iterations).toFixed(4)),
    codec: codecName(codecId),
    iterations
  };
}
