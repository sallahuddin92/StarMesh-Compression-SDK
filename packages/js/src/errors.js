export class SmError extends Error {
  constructor(message, code) {
    super(message);
    this.name = new.target.name;
    this.code = code;
  }
}

export class SmFormatError extends SmError {
  constructor(message = "Invalid .sm magic bytes", code = "ERR_SM_MAGIC") {
    super(message, code);
  }
}

export class SmChecksumError extends SmError {
  constructor(message = "Checksum mismatch") {
    super(message, "ERR_SM_CHECKSUM");
  }
}

export class SmUnsupportedVersionError extends SmError {
  constructor(version, supportedVersion) {
    super(`Unsupported .sm version ${version}; supported=${supportedVersion}`, "ERR_SM_VERSION");
    this.version = version;
    this.supportedVersion = supportedVersion;
  }
}

export class SmCodecError extends SmError {
  constructor(codecId) {
    super(`Unsupported codec id: ${codecId}`, "ERR_SM_CODEC");
    this.codecId = codecId;
  }
}

export class SmManifestError extends SmError {
  constructor(message = "Unable to parse manifest block") {
    super(message, "ERR_SM_MANIFEST");
  }
}

export class SmMetadataError extends SmError {
  constructor(message = "Unable to parse metadata block") {
    super(message, "ERR_SM_METADATA");
  }
}

export class SmSignatureError extends SmError {
  constructor(message = "Signature verification failed") {
    super(message, "ERR_SM_SIGNATURE");
  }
}

export class SmSignatureRequiredError extends SmSignatureError {
  constructor(message = "Signature is required but missing") {
    super(message);
    this.code = "ERR_SM_SIGNATURE_REQUIRED";
  }
}

export class SmUnsupportedSignatureAlgorithmError extends SmSignatureError {
  constructor(algorithm) {
    super(`Unsupported signature algorithm: ${algorithm ?? "unknown"}`);
    this.code = "ERR_SM_SIGNATURE_ALGORITHM";
    this.algorithm = algorithm ?? null;
  }
}

export class UnsupportedSchemaVersionError extends SmError {
  constructor(version, supportedVersion) {
    super(`Unsupported .sm schema version ${version}; max_supported=${supportedVersion}`, "ERR_SM_SCHEMA_VERSION");
    this.version = version;
    this.supportedVersion = supportedVersion;
  }
}

export class InvalidMagicError extends SmFormatError {}
export class ChecksumMismatchError extends SmChecksumError {}
export class UnsupportedVersionError extends SmUnsupportedVersionError {}
export class UnsupportedCodecError extends SmCodecError {}
export class ManifestParseError extends SmManifestError {}
export class MetadataParseError extends SmMetadataError {}
export class PayloadDecodeError extends SmFormatError {
  constructor(message = "Unable to decode payload") {
    super(message, "ERR_SM_PAYLOAD");
  }
}
