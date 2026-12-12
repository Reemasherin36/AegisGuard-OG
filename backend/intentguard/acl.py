"""Name -> CIDR mapping for the simulated company network, and ACL line builder."""
import ipaddress, re
from backend.schemas.models import Intent

NAMES = {
    "interns": "10.20.0.0/24", "engineering": "10.21.0.0/24", "guests": "10.22.0.0/24",
    "file server": "10.30.0.10/32", "web server": "10.30.0.20/32", "printers": "10.30.0.30/32",
    "everyone": "0.0.0.0/0", "any": "0.0.0.0/0",
}


def resolve(name: str) -> str | None:
    n = name.lower().replace("vlan", "").strip()
    if n in NAMES:
        return NAMES[n]
    for key, cidr in NAMES.items():
        if key in n:
            return cidr
    try:
        return str(ipaddress.ip_network(name.strip(), strict=False))
    except ValueError:
        return None


def _addr(cidr: str) -> str:
    net = ipaddress.ip_network(cidr)
    if net.prefixlen == 32:
        return f"host {net.network_address}"
    if net.prefixlen == 0:
        return "any"
    return f"{net.network_address} {net.hostmask}"


def expected_ace(i: Intent) -> str:
    src, dst = resolve(i.source), resolve(i.destination)
    verb = "permit" if i.action == "allow" else "deny"
    return f"{verb} {i.protocol} {_addr(src)} {_addr(dst)} eq {i.port}"


def acl_name(i: Intent) -> str:
    return "AEGIS_" + re.sub(r"\W", "", i.intent_id)[:8].upper()


def build_snippet(i: Intent, port_override: int | None = None) -> str:
    ace = expected_ace(i)
    if port_override:
        ace = ace.rsplit(" ", 1)[0] + f" {port_override}"
    return f"ip access-list extended {acl_name(i)}\n {ace}\n"
