"""Download datasets and PRINT columns, row count, license, 3 sample rows. Never fabricates data.
Run:  pip install -r requirements-data.txt   then   python -m backend.data.fetch_datasets"""
import subprocess, shutil
from pathlib import Path

RAW = Path(__file__).parent / "raw"
HF = [
    ("NetConfEval/NetConfEval", "MIT", "generator tests, config samples"),
    ("Smarneh/NIT", "check card", "intent classifier + generator examples"),
    ("hbnunlp/NetConfigQA2.1", "CC-BY-4.0", "classifier + evaluation"),
    ("darkknight25/Networking_Commands_Dataset", "check card", "RAG knowledge base"),
    ("hanungaddi/router-configuration", "check card", "sample router configs"),
]


def fetch_hf(name: str, lic: str):
    print(f"\n=== {name} (license: {lic}) ===")
    try:
        from datasets import load_dataset
        ds = load_dataset(name)
    except Exception as e:  # noqa: BLE001
        print(f"FAILED: {e}\n(dataset name may be wrong or gated; continuing)")
        return
    for split, d in ds.items():
        print(f"split={split} rows={len(d)} columns={d.column_names}")
        for row in d.select(range(min(3, len(d)))):
            print("  sample:", str(row)[:300])
    out = RAW / name.replace("/", "__")
    ds.save_to_disk(str(out))
    print("saved to", out)


def fetch_pybatfish():
    print("\n=== batfish/pybatfish jupyter_notebooks/networks (example, example-filters) ===")
    dest = RAW / "pybatfish"
    if dest.exists():
        shutil.rmtree(dest, ignore_errors=True)
    try:
        cmds = [["git", "clone", "--depth", "1", "--filter=blob:none", "--sparse",
                 "https://github.com/batfish/pybatfish.git", str(dest)],
                ["git", "-C", str(dest), "sparse-checkout", "set",
                 "jupyter_notebooks/networks/example", "jupyter_notebooks/networks/example-filters"]]
        for c in cmds:
            subprocess.run(c, check=True)
        n = len(list(dest.rglob("*.cfg")))
        print(f"config files: {n}; license: Apache-2.0")
    except Exception as e:  # noqa: BLE001
        print(f"FAILED: {e}")


if __name__ == "__main__":
    RAW.mkdir(parents=True, exist_ok=True)
    for n, l, _ in HF:
        fetch_hf(n, l)
    fetch_pybatfish()
    print("\nNext: paste this output into the chat so prepare_*.py is written against the REAL columns.")
