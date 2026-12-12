from typing import Iterator
from backend.config import settings
from backend.intentguard import config_generator
from backend.intentguard.fallback_verifier import verify_dispatch
from backend.schemas.models import Intent, VerificationResult


def run(intent: Intent, context: list[str], inject_mistake: bool = False
        ) -> Iterator[tuple[int, str, VerificationResult]]:
    """Yield (attempt, config, result). Stops on PASS or after MAX_REPAIRS repairs."""
    cfg = config_generator.generate(intent, context, inject_mistake=inject_mistake)
    errors: list[str] = []
    for attempt in range(settings.MAX_REPAIRS + 1):
        res = verify_dispatch(intent.target_device, cfg, intent)
        yield attempt, cfg, res
        if res.passed:
            return
        errors = res.errors
        cfg = config_generator.generate(intent, context, errors=errors,
                                        inject_mistake=inject_mistake, attempt=attempt + 1)
