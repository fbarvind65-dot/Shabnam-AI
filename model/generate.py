"""Generate text from a trained ShabnamGPT checkpoint."""
from __future__ import annotations

import argparse

import torch

from shabnam_model import ShabnamGPT


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--checkpoint", default="model/checkpoints/shabnam.pt")
    parser.add_argument("--prompt", required=True)
    parser.add_argument("--tokens", type=int, default=160)
    parser.add_argument("--temperature", type=float, default=0.8)
    args = parser.parse_args()

    device = "cuda" if torch.cuda.is_available() else "cpu"
    checkpoint = torch.load(args.checkpoint, map_location=device, weights_only=True)
    model = ShabnamGPT(**checkpoint["config"]).to(device)
    model.load_state_dict(checkpoint["model_state"])
    prompt = torch.tensor(list(args.prompt.encode("utf-8")), dtype=torch.long, device=device)[None, :]
    result = model.generate(prompt, max_new_tokens=args.tokens, temperature=args.temperature)
    print(bytes(result[0].tolist()).decode("utf-8", errors="replace"))


if __name__ == "__main__":
    main()
