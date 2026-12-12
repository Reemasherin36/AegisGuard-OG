"""Simulated network: Batfish example snapshot (as2 devices) + an overlay for pushed configs."""
from backend.config import settings

RUNTIME = settings.SNAPSHOT_DIR.parent / "runtime"


def devices() -> list[str]:
    return sorted(p.stem for p in (settings.SNAPSHOT_DIR / "configs").glob("*.cfg"))


def read(device: str) -> str:
    over = RUNTIME / f"{device}.cfg"
    path = over if over.exists() else settings.SNAPSHOT_DIR / "configs" / f"{device}.cfg"
    if not path.exists():
        raise KeyError(f"unknown device {device}")
    return path.read_text(encoding="utf-8", errors="replace")


def write(device: str, config_text: str) -> None:
    RUNTIME.mkdir(parents=True, exist_ok=True)
    (RUNTIME / f"{device}.cfg").write_text(config_text, encoding="utf-8")


def rollback(device: str) -> bool:
    p = RUNTIME / f"{device}.cfg"
    if p.exists():
        p.unlink()
        return True
    return False
