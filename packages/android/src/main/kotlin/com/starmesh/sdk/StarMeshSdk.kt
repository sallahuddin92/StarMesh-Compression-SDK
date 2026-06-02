package com.starmesh.sdk

class StarMeshError(message: String) : RuntimeException(message)

data class SmInspectResult(
    val checksumValid: Boolean,
    val contentType: String,
)

object StarMeshReader {
    fun readSmFile(path: String): Nothing {
        throw StarMeshError("Android SDK is staged only")
    }

    fun inspectSmFile(path: String): Nothing {
        throw StarMeshError("Android SDK is staged only")
    }

    fun verifySmFile(path: String): Nothing {
        throw StarMeshError("Android SDK is staged only")
    }

    fun decodePayload(path: String): Nothing {
        throw StarMeshError("Android SDK is staged only")
    }
}

object StarMeshWriter {
    fun writeSmFile(path: String, payload: Any, options: Map<String, Any?> = emptyMap()): Nothing {
        throw StarMeshError("Android SDK is staged only")
    }

    fun encodePayload(payload: Any, options: Map<String, Any?> = emptyMap()): Nothing {
        throw StarMeshError("Android SDK is staged only")
    }
}
