"""Batfish verifier. UNTESTED in the build sandbox (no Docker there): check against the pybatfish docs
(pybatfish.readthedocs.io) if a query name or column differs. Any failure raises, and
fallback_verifier.verify_dispatch then uses the rule-based verifier instead.
Start Batfish: docker run --name batfish -d -p 127.0.0.1:9996:9996 -p 127.0.0.1:9997:9997 batfish/allinone"""
import ipaddress, shutil, tempfile
from pathlib import Path
from backend.config import settings
from backend.intentguard.acl import acl_name, resolve
from backend.schemas.models import Intent


def extra_checks(device: str, config_text: str, intent: Intent | None) -> list[dict]:
    from pybatfish.client.session import Session
    from pybatfish.datamodel.flow import HeaderConstraints

    with tempfile.TemporaryDirectory() as tmp:
        snap = Path(tmp) / "snapshot"
        shutil.copytree(settings.SNAPSHOT_DIR, snap)
        cfg = snap / "configs" / f"{device}.cfg"
        cfg.write_text(cfg.read_text(errors="replace").rstrip() + "\n!\n" + config_text)
        bf = Session(host="localhost")
        bf.set_network("aegisguard")
        bf.init_snapshot(str(snap), name="candidate", overwrite=True)
        checks = []
        issues = bf.q.initIssues().answer().frame()
        parse_bad = issues[issues["Details"].astype(str).str.contains("unrecognized|parse", case=False)] if len(issues) else issues
        checks.append({"name": "batfish_parses", "passed": len(parse_bad) == 0, "detail": f"{len(parse_bad)} parse issue(s)"})
        if intent is not None:
            src = ipaddress.ip_network(resolve(intent.source)); dst = ipaddress.ip_network(resolve(intent.destination))
            res = bf.q.testFilters(
                headers=HeaderConstraints(srcIps=str(src[1] if src.num_addresses > 2 else src[0]),
                                          dstIps=str(dst[0]), ipProtocols=[intent.protocol.upper()],
                                          dstPorts=str(intent.port)),
                nodes=device, filters=acl_name(intent)).answer().frame()
            want = "PERMIT" if intent.action == "allow" else "DENY"
            got = str(res.iloc[0]["Action"]).upper() if len(res) else "NONE"
            checks.append({"name": "batfish_testfilters", "passed": got == want, "detail": f"flow is {got}, expected {want}"})
        return checks
