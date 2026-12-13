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


PORT_NAMES = {"www": 80, "http": 80, "https": 443, "ssh": 22, "telnet": 23, "domain": 53, "smtp": 25, "ftp": 21,
              "microsoft-ds": 445, "pop3": 110, "ntp": 123, "snmp": 161}


def _net(tok: list[str], i: int):
    if tok[i] == "any":
        return ipaddress.ip_network("0.0.0.0/0"), i + 1
    if tok[i] == "host":
        return ipaddress.ip_network(f"{tok[i + 1]}/32"), i + 2
    mask = ipaddress.IPv4Address(int(ipaddress.IPv4Address(tok[i + 1])) ^ 0xFFFFFFFF)
    return ipaddress.ip_network(f"{tok[i]}/{mask}", strict=False), i + 2


def parse_ace(line: str) -> dict | None:
    """Parse 'permit tcp SRC DST [eq PORT]' into networks, so any valid spelling is understood."""
    t = line.lower().split()
    try:
        if len(t) < 4 or t[0] not in ("permit", "deny") or t[1] not in ("tcp", "udp", "ip", "icmp"):
            return None
        src, i = _net(t, 2)
        dst, i = _net(t, i)
        port = None
        if i < len(t) and t[i] == "eq":
            port = int(t[i + 1]) if t[i + 1].isdigit() else PORT_NAMES[t[i + 1]]
        return {"verb": t[0], "proto": t[1], "src": src, "dst": dst, "port": port}
    except (ValueError, KeyError, IndexError):
        return None


def ace_matches(ace: dict, i: Intent) -> bool:
    return (ace["verb"] == ("permit" if i.action == "allow" else "deny") and ace["proto"] == i.protocol
            and ace["src"] == ipaddress.ip_network(resolve(i.source)) and ace["dst"] == ipaddress.ip_network(resolve(i.destination))
            and ace["port"] == i.port)
