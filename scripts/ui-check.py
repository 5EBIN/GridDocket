#!/usr/bin/env python3
"""Check built screens against the GridDesk UI map: python scripts/ui-check.py ../griddesk"""
import sys, re, pathlib
root = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else "../griddesk")
sys.path.insert(0, str(root / "tools"))
import ui_mapper as m
SCREENS = {"login", "project", "inbox", "review", "actions", "ask", "shell", "home"}
SKIP = {"login.sso", "shell.theme", "shell.roleswitch", "shell.account", "shell.notifprefs", "shell.search", "shell.notifications",
        "shell.help", "home.tasks", "home.freshness", "home.kpi.review", "project.btn.report"}
els = [e for e in m.parse(root / "ui2" / "index.html")["elements"] if e["screen"] in SCREENS and e["ui_id"] not in SKIP]
src = "\n".join(p.read_text(encoding="utf-8") for d in ("app", "components") for p in pathlib.Path(d).rglob("*.tsx"))
gaps = [f"ui-id {e['ui_id']}" for e in els if e["ui_id"] not in src]
gaps += [f"component {c}" for c in sorted({e["component"] for e in els}) if not re.search(rf"function {c}\b", src)]
print(f"{len(els)} in-scope elements, {len(SKIP)} deferred, {len(gaps)} gaps", *gaps, sep="\n  ")
sys.exit(1 if gaps else 0)
