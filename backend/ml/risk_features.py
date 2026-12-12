import re

FEATURES = ["permit_any_any", "telnet_enabled", "mgmt_port_open", "wide_mask", "acl_length", "no_logging", "permit_from_any"]


def extract(text: str) -> list[float]:
    low = text.lower()
    lines = [l.strip() for l in low.splitlines()]
    aces = [l for l in lines if l.startswith(("permit", "deny")) or re.match(r"access-list \d+ (permit|deny)", l)]
    return [
        float("permit ip any any" in low),
        float("transport input telnet" in low),
        float(bool(re.search(r"permit tcp .*eq (22|23|3389|5900)\b", low))),
        float(bool(re.search(r"permit .*\b255\.(0|128|192)\.0\.0\b|permit .* 0\.255\.255\.255", low))),
        float(len(aces)),
        float("logging" not in low),
        float(any(l.startswith("permit") and " any " in l for l in lines)),
    ]


if __name__ == "__main__":
    print(dict(zip(FEATURES, extract("permit ip any any\n line vty 0 4\n transport input telnet"))))
