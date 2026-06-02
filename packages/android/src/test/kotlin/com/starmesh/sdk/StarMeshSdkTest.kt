package com.starmesh.sdk

import kotlin.test.Test
import kotlin.test.assertFailsWith

class StarMeshSdkTest {
    @Test
    fun stagedSdkThrows() {
        assertFailsWith<StarMeshError> {
            StarMeshReader.readSmFile("example.sm")
        }
    }
}
