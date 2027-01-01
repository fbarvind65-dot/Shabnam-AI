"""Train ShabnamGPT from scratch on a UTF-8 text corpus.

Usage:
  python -m pip install -r requirements-model.txt
  python model/train.py --data model/data.txt --steps 5000

The corpus must be lawfully obtained and suitable for training. This script
does not download data or pretrained weights.
"""
from __future__ import annotations

import argparse
import json
import random
from pathlib import Path

import torch

from shabnam_model import ShabnamGPT


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--data", required=True, help="UTF-8 plain-text training corpus")
    parser.add_argument("--out", default="model/checkpoints/shabnam.pt")
    parser.add_argument("--steps", type=int, default=5000)
    parser.add_argument("--batch-size", type=int, default=16)
    parser.add_argument("--block-size", type=int, default=256)
    parser.add_argument("--learning-rate", type=float, default=3e-4)
    parser.add_argument("--eval-interval", type=int, default=250)
    parser.add_argument("--seed", type=int, default=42)
    parser.add_argument("--n-layer", type=int, default=4)
    parser.add_argument("--n-head", type=int, default=4)
    parser.add_argument("--n-embd", type=int, default=128)
    args = parser.parse_args()

    random.seed(args.seed)
    torch.manual_seed(args.seed)
    device = "cuda" if torch.cuda.is_available() else "cpu"
    text = Path(args.data).read_text(encoding="utf-8")
    encoded = torch.tensor(list(text.encode("utf-8")), dtype=torch.long)
    if len(encoded) < args.block_size + 2:
        raise SystemExit("Training corpus is too small; add more UTF-8 text.")
    split = max(args.block_size + 1, int(len(encoded) * 0.9))
    train_data, val_data = encoded[:split], encoded[split:]
    if len(val_data) < args.block_size + 1:
        val_data = train_data

    def batch(source):
        starts = torch.randint(0, len(source) - args.block_size - 1, (args.batch_size,))
        x = torch.stack([source[i : i + args.block_size] for i in starts])
        y = torch.stack([source[i + 1 : i + args.block_size + 1] for i in starts])
        return x.to(device), y.to(device)

    model = ShabnamGPT(
        block_size=args.block_size,
        n_layer=args.n_layer,
        n_head=args.n_head,
        n_embd=args.n_embd,
    ).to(device)
    optimizer = torch.optim.AdamW(model.parameters(), lr=args.learning_rate)
    model.train()

    for step in range(1, args.steps + 1):
        xb, yb = batch(train_data)
        _, loss = model(xb, yb)
        optimizer.zero_grad(set_to_none=True)
        loss.backward()
        torch.nn.utils.clip_grad_norm_(model.parameters(), 1.0)
        optimizer.step()

        if step == 1 or step % args.eval_interval == 0 or step == args.steps:
            model.eval()
            with torch.no_grad():
                vx, vy = batch(val_data)
                _, val_loss = model(vx, vy)
            print(f"step {step}/{args.steps} train={loss.item():.4f} val={val_loss.item():.4f}")
            model.train()

    output = Path(args.out)
    output.parent.mkdir(parents=True, exist_ok=True)
    torch.save(
        {
            "model_state": model.state_dict(),
            "config": {
                "vocab_size": 256,
                "block_size": args.block_size,
                "n_layer": args.n_layer,
                "n_head": args.n_head,
                "n_embd": args.n_embd,
            },
            "training": {"steps": args.steps, "corpus_bytes": len(encoded), "seed": args.seed},
        },
        output,
    )
    output.with_suffix(".json").write_text(
        json.dumps({"checkpoint": str(output), "device": device, "corpus_bytes": len(encoded)}, indent=2),
        encoding="utf-8",
    )
    print(f"Saved trained checkpoint: {output}")


if __name__ == "__main__":
    main()
