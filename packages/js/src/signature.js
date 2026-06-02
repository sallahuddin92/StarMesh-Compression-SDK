import { createPublicKey, sign as nodeSign, verify as nodeVerify } from "node:crypto";
import {
  SmSignatureError,
  SmSignatureRequiredError,
  SmUnsupportedSignatureAlgorithmError
} from "./errors.js";

export const SM_SIGNATURE_ALGORITHM_ED25519 = "ed25519";

function normalizeAlgorithm(algorithm) {
  return String(algorithm ?? "").trim().toLowerCase();
}

function buildEnvelope({ algorithm, signatureBytes, keyId }) {
  const envelope = {
    algorithm,
    signature: Buffer.from(signatureBytes).toString("base64")
  };
  if (keyId != null && String(keyId).trim()) {
    envelope.keyId = String(keyId).trim();
  }
  return Buffer.from(JSON.stringify(envelope), "utf8");
}

function parseEnvelope(signatureBytes) {
  const bytes = Buffer.from(signatureBytes);
  let parsed;
  try {
    parsed = JSON.parse(bytes.toString("utf8"));
  } catch {
    return {
      algorithm: null,
      signatureBytes: null,
      keyId: null,
      parseable: false
    };
  }

  const algorithm = normalizeAlgorithm(parsed?.algorithm);
  if (algorithm !== SM_SIGNATURE_ALGORITHM_ED25519 || typeof parsed?.signature !== "string") {
    return {
      algorithm: algorithm || null,
      signatureBytes: null,
      keyId: typeof parsed?.keyId === "string" ? parsed.keyId : null,
      parseable: true
    };
  }

  return {
    algorithm,
    signatureBytes: Buffer.from(parsed.signature, "base64"),
    keyId: typeof parsed.keyId === "string" ? parsed.keyId : null,
    parseable: true
  };
}

export function estimateSignatureEnvelopeBytes(signatureOptions = {}) {
  const algorithm = normalizeAlgorithm(signatureOptions.algorithm) || SM_SIGNATURE_ALGORITHM_ED25519;
  const keyId = signatureOptions.keyId;
  if (algorithm !== SM_SIGNATURE_ALGORITHM_ED25519) {
    throw new SmUnsupportedSignatureAlgorithmError(algorithm);
  }
  return buildEnvelope({
    algorithm,
    signatureBytes: Buffer.alloc(64, 0),
    keyId
  }).length;
}

export function signContainerBytes(unsignedBytes, signatureOptions = {}) {
  const algorithm = normalizeAlgorithm(signatureOptions.algorithm) || SM_SIGNATURE_ALGORITHM_ED25519;
  if (algorithm !== SM_SIGNATURE_ALGORITHM_ED25519) {
    throw new SmUnsupportedSignatureAlgorithmError(algorithm);
  }
  if (!signatureOptions.privateKey) {
    throw new SmSignatureError("Private key is required for signing");
  }
  const signatureBytes = nodeSign(null, Buffer.from(unsignedBytes), signatureOptions.privateKey);
  const envelopeBytes = buildEnvelope({
    algorithm,
    signatureBytes,
    keyId: signatureOptions.keyId
  });
  return {
    algorithm,
    keyId: signatureOptions.keyId ?? null,
    signatureBytes,
    envelopeBytes
  };
}

export function inspectSignature({ signatureBytes, publicKey, requireSignature = false, signatureAlgorithm = "ed25519", unsignedBytes }) {
  const hasSignature = Buffer.isBuffer(signatureBytes) && signatureBytes.length > 0;
  const signatureRequired = Boolean(requireSignature);

  if (!hasSignature) {
    return {
      hasSignature: false,
      signatureAlgorithm: null,
      signatureVerified: null,
      signatureRequired
    };
  }

  const parsed = parseEnvelope(signatureBytes);
  if (!parsed.parseable) {
    return {
      hasSignature: true,
      signatureAlgorithm: null,
      signatureVerified: null,
      signatureRequired
    };
  }

  if (parsed.algorithm !== SM_SIGNATURE_ALGORITHM_ED25519) {
    return {
      hasSignature: true,
      signatureAlgorithm: parsed.algorithm,
      signatureVerified: null,
      signatureRequired
    };
  }

  if (!publicKey) {
    return {
      hasSignature: true,
      signatureAlgorithm: parsed.algorithm,
      signatureVerified: null,
      signatureRequired
    };
  }

  const expectedAlgorithm = normalizeAlgorithm(signatureAlgorithm) || SM_SIGNATURE_ALGORITHM_ED25519;
  if (expectedAlgorithm !== SM_SIGNATURE_ALGORITHM_ED25519) {
    return {
      hasSignature: true,
      signatureAlgorithm: parsed.algorithm,
      signatureVerified: null,
      signatureRequired
    };
  }

  const verified = nodeVerify(null, Buffer.from(unsignedBytes), createPublicKey(publicKey), parsed.signatureBytes);
  return {
    hasSignature: true,
    signatureAlgorithm: parsed.algorithm,
    signatureVerified: verified,
    signatureRequired
  };
}

export function verifySignature({ signatureBytes, publicKey, requireSignature = false, signatureAlgorithm = "ed25519", unsignedBytes }) {
  const hasSignature = Buffer.isBuffer(signatureBytes) && signatureBytes.length > 0;

  if (!hasSignature) {
    if (requireSignature) {
      throw new SmSignatureRequiredError();
    }
    return {
      hasSignature: false,
      signatureAlgorithm: null,
      signatureVerified: null,
      signatureRequired: Boolean(requireSignature)
    };
  }

  const parsed = parseEnvelope(signatureBytes);
  if (!parsed.parseable || parsed.algorithm !== SM_SIGNATURE_ALGORITHM_ED25519 || !parsed.signatureBytes) {
    throw new SmUnsupportedSignatureAlgorithmError(parsed.algorithm);
  }

  const expectedAlgorithm = normalizeAlgorithm(signatureAlgorithm) || SM_SIGNATURE_ALGORITHM_ED25519;
  if (expectedAlgorithm !== SM_SIGNATURE_ALGORITHM_ED25519) {
    throw new SmUnsupportedSignatureAlgorithmError(expectedAlgorithm);
  }

  if (!publicKey) {
    return {
      hasSignature: true,
      signatureAlgorithm: parsed.algorithm,
      signatureVerified: null,
      signatureRequired: Boolean(requireSignature)
    };
  }

  const verified = nodeVerify(null, Buffer.from(unsignedBytes), createPublicKey(publicKey), parsed.signatureBytes);
  if (!verified) {
    throw new SmSignatureError("Signature verification failed");
  }

  return {
    hasSignature: true,
    signatureAlgorithm: parsed.algorithm,
    signatureVerified: true,
    signatureRequired: Boolean(requireSignature)
  };
}
