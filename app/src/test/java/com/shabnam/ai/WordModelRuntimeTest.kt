package com.shabnam.ai

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test
import kotlin.random.Random

class WordModelRuntimeTest {
    private val modelV2 = """
        {
          "format":"shabnam-word-context-neural-v2",
          "tokenizer":"unicode-word-v1",
          "vocab":["<BOS>","<EOS>","<UNK>","नमस्ते","दुनिया"],
          "weights":{
            "0:0":[0,0,0,4,0],
            "0:3":[0,5,0,0,0]
          },
          "backoffWeights":{
            "0":[0,0,0,0,0],
            "3":[0,0,0,0,0]
          }
        }
    """.trimIndent()

    @Test
    fun generatesFromExportedHindiWordModel() {
        val runtime = WordModelRuntime.load(modelV2)
        val output = runtime.generate(maxNewTokens = 5, random = Random(7))
        assertEquals("नमस्ते", output)
    }

    @Test
    fun neverEmitsInternalControlTokens() {
        val reservedBiased = modelV2.replace(
            "\"0:0\":[0,0,0,4,0]",
            "\"0:0\":[100,0,100,10,0]"
        )
        val output = WordModelRuntime.load(reservedBiased)
            .generate(maxNewTokens = 1, random = Random(7))
        assertFalse(output.contains("<BOS>"))
        assertFalse(output.contains("<UNK>"))
        assertEquals("नमस्ते", output)
    }

    @Test
    fun acceptsLegacyV1WithoutBackoffWeights() {
        val legacy = modelV2
            .replace("shabnam-word-context-neural-v2", "shabnam-word-context-neural-v1")
            .replace(",\n          \"backoffWeights\":{\n            \"0\":[0,0,0,0,0],\n            \"3\":[0,0,0,0,0]\n          }", "")
        val runtime = WordModelRuntime.load(legacy)
        assertEquals("नमस्ते", runtime.generate(maxNewTokens = 5, random = Random(7)))
    }

    @Test
    fun rejectsUnsupportedFormat() {
        val error = runCatching {
            WordModelRuntime.load("""{"format":"unknown","vocab":[]}""")
        }.exceptionOrNull()
        assertTrue(error is IllegalArgumentException)
    }

    @Test
    fun rejectsInvalidWeightRowLength() {
        val invalid = modelV2.replace("\"0:0\":[0,0,0,4,0]", "\"0:0\":[0,0]")
        val error = runCatching { WordModelRuntime.load(invalid) }.exceptionOrNull()
        assertTrue(error is IllegalArgumentException)
    }

    @Test
    fun validatesGenerationArguments() {
        val runtime = WordModelRuntime.load(modelV2)
        val error = runCatching { runtime.generate(maxNewTokens = 0) }.exceptionOrNull()
        assertTrue(error is IllegalArgumentException)
    }
}
