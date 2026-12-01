import argparse
import json
from pathlib import Path

from huggingface_hub import snapshot_download

from .retrieval import MODEL_REVISIONS


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--directory", type=Path, default=Path(".cache/models"))
    args = parser.parse_args()
    for role, model in zip(("query", "article"), MODEL_REVISIONS, strict=True):
        snapshot_download(
            model,
            revision=MODEL_REVISIONS[model],
            local_dir=args.directory / role,
            allow_patterns=["*.json", "vocab.txt", "model.safetensors", "LICENSE", "README.md"],
        )
    (args.directory / "manifest.json").write_text(json.dumps(MODEL_REVISIONS, indent=2) + "\n")
    print("Pinned MedCPT query and article weights downloaded.")


if __name__ == "__main__":
    main()
