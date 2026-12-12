"""The ONLY tools the agent may propose. Only push_config changes state (simulated snapshot)."""
from backend.intentguard.fallback_verifier import verify_dispatch
from backend.topology import store


def read_config(device: str, **_) -> dict:
    return {"config": store.read(device)}


def verify_config(device: str, config_text: str, intent=None, **_) -> dict:
    return verify_dispatch(device, config_text, intent).model_dump()


def push_config(device: str, config_text: str, attestation: dict | None = None, **_) -> dict:
    store.write(device, store.read(device).rstrip() + "\n!\n" + config_text)
    return {"pushed": True, "device": device}


def rollback(device: str, **_) -> dict:
    return {"rolled_back": store.rollback(device)}


TOOLS = {"read_config": read_config, "verify_config": verify_config,
         "push_config": push_config, "rollback": rollback}
