/**
 * @typedef {Object} SmManifest
 * @property {number=} manifestVersion
 * @property {string=} datasetId
 * @property {string=} datasetName
 * @property {string=} schemaVersion
 * @property {number=} recordCount
 * @property {string=} createdAt
 * @property {string=} contentType
 * @property {string=} producer
 * @property {string=} compressionProfile
 * @property {string[]=} compatibility
 * @property {string[]=} tags
 * @property {string=} name
 * @property {string=} kind
 * @property {string=} description
 * @property {string=} source
 * @property {string=} version
 * @property {number=} itemCount
 * @property {string=} app
 * @property {number=} codecId
 */

/**
 * @typedef {Object} SmMetadata
 * @property {number=} metadataVersion
 * @property {string=} appDomain
 * @property {string=} payloadKind
 * @property {string=} cachePolicy
 * @property {string=} signingPolicy
 * @property {string=} compressionPurpose
 * @property {string=} sourceDescription
 * @property {string=} createdBy
 * @property {unknown=} notes
 */

/**
 * @typedef {Object} SmContainerHeader
 * @property {string} magic
 * @property {number} version
 * @property {number} schemaVersion
 * @property {number} codecId
 * @property {number} flags
 * @property {number} createdAtMs
 * @property {number} contentTypeLength
 * @property {number} manifestLength
 * @property {number} metadataLength
 * @property {number} payloadLength
 * @property {number} checksumLength
 * @property {number} signatureLength
 */

/**
 * @typedef {Object} SmReadResult
 * @property {SmContainerHeader} header
 * @property {string} contentType
 * @property {SmManifest} manifest
 * @property {Record<string, unknown>} metadata
 * @property {Uint8Array} payload
 * @property {unknown} decodedPayload
 * @property {Uint8Array} checksum
 * @property {string} checksumHex
 * @property {Uint8Array | undefined} signature
 * @property {boolean} checksumValid
 * @property {boolean} hasSignature
 */

/**
 * @typedef {Object} SmInspectResult
 * @property {SmContainerHeader} header
 * @property {string} contentType
 * @property {SmManifest | null} manifest
 * @property {Record<string, unknown> | null} metadata
 * @property {number} rawPayloadBytes
 * @property {number} storedPayloadBytes
 * @property {boolean} checksumValid
 * @property {boolean} hasSignature
 * @property {number} compressionRatio
 * @property {string} checksumHex
 */

/**
 * @typedef {Object} SmVerifyResult
 * @property {boolean} ok
 * @property {SmContainerHeader} header
 * @property {string} contentType
 * @property {string} checksumHex
 * @property {boolean} checksumValid
 * @property {boolean} hasSignature
 */

/**
 * @typedef {Object} SmEncodeOptions
 * @property {string=} contentType
 * @property {number=} codecId
 * @property {string=} name
 * @property {Partial<SmManifest>=} manifest
 * @property {Record<string, unknown>=} metadata
 * @property {number | string | Date=} createdAt
 * @property {Uint8Array | Buffer=} signature
 */

export {};
