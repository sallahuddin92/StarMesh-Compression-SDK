import Foundation

public enum StarMeshError: Error {
    case stagedOnly
}

public struct SmInspectResult {
    public let checksumValid: Bool
    public let contentType: String

    public init(checksumValid: Bool, contentType: String) {
        self.checksumValid = checksumValid
        self.contentType = contentType
    }
}

public enum StarMeshReader {
    public static func readSmFile(_ path: String) throws -> Void {
        throw StarMeshError.stagedOnly
    }

    public static func inspectSmFile(_ path: String) throws -> Void {
        throw StarMeshError.stagedOnly
    }

    public static func verifySmFile(_ path: String) throws -> Void {
        throw StarMeshError.stagedOnly
    }

    public static func decodePayload(_ path: String) throws -> Void {
        throw StarMeshError.stagedOnly
    }
}

public enum StarMeshWriter {
    public static func writeSmFile(_ path: String, payload: Any, options: [String: Any] = [:]) throws -> Void {
        throw StarMeshError.stagedOnly
    }

    public static func encodePayload(_ payload: Any, options: [String: Any] = [:]) throws -> Void {
        throw StarMeshError.stagedOnly
    }
}
