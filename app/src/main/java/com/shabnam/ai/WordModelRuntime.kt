package com.shabnam.ai

import android.content.res.AssetManager
import org.json.JSONArray
import org.json.JSONObject
import java.text.Normalizer
import kotlin.math.exp
import kotlin.random.Random

/**
 * Lightweight on-device inference for Shabnam's exported word-context model.
 *
 * This is a next-word sampler, not a semantic/chat-quality language model.
 * It does not make network requests and accepts the exported model JSON directly.
 */
class WordModelRuntime private constructor(
    private val vocabulary: List<String>,
    private val weights: Map<String, DoubleArray>,
    private val backoffWeights: Map<String, DoubleArray>
) {
    private val indices = vocabulary.withIndex().associate { it.value to it.index }
    private val bos = "<BOS>"
    private val eos = "<EOS>"
    private val unk = "<UNK>"

    fun generate(
        prompt: String = "",
        maxNewTokens: Int = 30,
        temperature: Double = 0.8,
        random: Random = Random.Default
    ): String {
        require(maxNewTokens in 1..100) { "maxNewTokens must be between 1 and 100." }
        require(temperature.isFinite() && temperature in 0.1..2.0) {
            "temperature must be between 0.1 and 2.0."
        }

        val promptTokens = tokenize(prompt)
        var previousTwo = if (promptTokens.size > 1) promptTokens[promptTokens.size - 2] else bos
        var previousOne = promptTokens.lastOrNull() ?: bos
        val generated = ArrayList<String>()

        repeat(maxNewTokens) {
            val a = indices[previousTwo] ?: indices.getValue(unk)
            val b = indices[previousOne] ?: indices.getValue(unk)
            val context = weights["$a:$b"]
            val backoff = backoffWeights[b.toString()]
            val logits = DoubleArray(vocabulary.size) { index ->
                (backoff?.get(index) ?: 0.0) + (context?.get(index) ?: 0.0)
            }
            // Control tokens must never be emitted as visible words.
            indices[bos]?.let { logits[it] = Double.NEGATIVE_INFINITY }
            indices[unk]?.let { logits[it] = Double.NEGATIVE_INFINITY }
            val probabilities = softmax(logits.map { it / temperature }.toDoubleArray())
            val selected = sample(probabilities, random)
            val token = vocabulary[selected]
            if (token == eos || token == bos) return detokenize(generated)
            generated.add(token)
            previousTwo = previousOne
            previousOne = token
        }
        return detokenize(generated)
    }

    private fun sample(probabilities: DoubleArray, random: Random): Int {
        var point = random.nextDouble()
        for (index in probabilities.indices) {
            point -= probabilities[index]
            if (point <= 0.0) return index
        }
        return probabilities.lastIndex
    }

    private fun tokenize(text: String): List<String> {
        val normalized = Normalizer.normalize(text, Normalizer.Form.NFC)
        return TOKEN_REGEX.findAll(normalized).map { it.value }.toList()
    }

    private fun detokenize(tokens: List<String>): String {
        val output = StringBuilder()
        for (token in tokens) {
            if (token in CLOSING_PUNCTUATION) {
                while (output.isNotEmpty() && output.last().isWhitespace()) {
                    output.deleteCharAt(output.lastIndex)
                }
                output.append(token)
            } else {
                if (output.isNotEmpty() && output.last() != ' ') output.append(' ')
                output.append(token)
            }
        }
        return output.toString()
    }

    private fun softmax(logits: DoubleArray): DoubleArray {
        val maxValue = logits.maxOrNull() ?: 0.0
        val values = DoubleArray(logits.size) { exp((logits[it] - maxValue).coerceIn(-700.0, 0.0)) }
        val total = values.sum()
        if (!total.isFinite() || total <= 0.0) {
            return DoubleArray(logits.size) { 1.0 / logits.size }
        }
        return DoubleArray(values.size) { values[it] / total }
    }

    companion object {
        private val TOKEN_REGEX = Regex("[\\p{L}\\p{M}\\p{N}]+|[^\\s]")
        private val CLOSING_PUNCTUATION = setOf(".", ",", "!", "?", ";", ":", "%", ")", "]", "}", "।", "॥")

        /** Loads the packaged model from the app's read-only assets directory. */
        fun loadFromAssets(
            assets: AssetManager,
            fileName: String = "shabnam-word-model.json"
        ): WordModelRuntime {
            val json = assets.open(fileName).bufferedReader(Charsets.UTF_8).use { it.readText() }
            return load(json)
        }

        /** Loads format v1 or v2 exported by model/word-context-neural.js. */
        fun load(json: String): WordModelRuntime {
            val root = JSONObject(json)
            val format = root.optString("format")
            require(format == "shabnam-word-context-neural-v1" ||
                format == "shabnam-word-context-neural-v2") { "Unsupported Shabnam word model format." }

            val vocabJson = root.optJSONArray("vocab")
                ?: throw IllegalArgumentException("Model vocabulary is missing.")
            val vocab = vocabJson.toStringList()
            require(vocab.size >= 4 && vocab.distinct().size == vocab.size &&
                listOf("<BOS>", "<EOS>", "<UNK>").all { it in vocab }) {
                "Invalid model vocabulary."
            }

            val weights = parseRows(root.optJSONObject("weights"), vocab.size, false)
            val backoff = parseRows(root.optJSONObject("backoffWeights"), vocab.size, true)
            return WordModelRuntime(vocab, weights, backoff)
        }

        private fun parseRows(
            source: JSONObject?,
            vocabularySize: Int,
            backoff: Boolean
        ): Map<String, DoubleArray> {
            val result = HashMap<String, DoubleArray>()
            if (source == null) return result
            val keys = source.keys()
            while (keys.hasNext()) {
                val key = keys.next()
                val validKey = if (backoff) key.toIntOrNull()?.let { it in 0 until vocabularySize } == true
                    else CONTEXT_KEY.matches(key) && key.split(":").all {
                        it.toIntOrNull()?.let { index -> index in 0 until vocabularySize } == true
                    }
                require(validKey) { "Invalid model weight key." }
                val row = source.optJSONArray(key)
                    ?: throw IllegalArgumentException("Invalid model weight row.")
                require(row.length() == vocabularySize) { "Invalid model weight row length." }
                val values = DoubleArray(vocabularySize) { index ->
                    val value = row.optDouble(index, Double.NaN)
                    require(value.isFinite()) { "Model contains non-finite weights." }
                    value
                }
                result[key] = values
            }
            return result
        }

        private val CONTEXT_KEY = Regex("\\d+:\\d+")

        private fun JSONArray.toStringList(): List<String> =
            List(length()) { index -> getString(index) }
    }
}
