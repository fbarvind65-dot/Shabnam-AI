# Shabnam Native Model v1

This folder contains an original, decoder-only Transformer language-model
implementation initialized with random weights and trainable from scratch.
It is deliberately a small research baseline, **not a ChatGPT-equivalent model**.

## What is included

- GPT-style causal self-attention and feed-forward Transformer blocks.
- UTF-8 byte tokenizer (256-token vocabulary), so Hindi and English text can
  be represented without downloading a tokenizer.
- Training loop with train/validation loss, gradient clipping and checkpoints.
- Text generation from a trained checkpoint.

## Requirements

Python 3.10+ and PyTorch 2.2+.

```bash
python -m pip install -r requirements-model.txt
```

## Prepare training data

Create a UTF-8 plain-text corpus at `model/data.txt`. Use material you own,
have permission to use, or that is explicitly licensed for this purpose.
Include high-quality Hindi and English examples, explanations, dialogue and
programming material if those are target skills. Do not include private data.

The model learns only patterns present in its corpus. A tiny corpus will
produce repetitive and unreliable text. Training from random initialization
does not inherit knowledge from ChatGPT, Gemini, or any other model.

## Train

```bash
python model/train.py --data model/data.txt --steps 5000
```

For a first smoke test on a capable machine, use a small corpus and:
```bash
python model/train.py --data model/data.txt --steps 20 --batch-size 4 --block-size 64 --n-layer 2 --n-head 2 --n-embd 64 --out model/checkpoints/smoke.pt
```

## Generate

```bash
python model/generate.py --checkpoint model/checkpoints/shabnam.pt --prompt "नमस्ते, "
```

## Important limitations

- No trained weights are included in Git.
- The model is randomly initialized until the training command completes.
- Byte-level tokenization is simple but inefficient for Hindi and other
  multibyte scripts.
- This baseline is for proving the training pipeline, not production use.
  ChatGPT-class capability requires vastly more parameters, carefully curated
  large-scale data, extensive training compute, evaluation, safety work and
  deployment infrastructure.
- This training pipeline runs on a Python machine with CPU or CUDA GPU; it is
  not an Android-phone training workflow. The online serving API and Android
  integration are separate later steps.
