"""Writes COMPLETED-WORK.md: finished work by portal and module (epic). Run: python docs/tasks/build-completed.py"""
import re, glob, os, datetime
ROOT = os.path.dirname(os.path.abspath(__file__))
PORTALS = [
    ("01-foundation-auth", "Foundation and sign-in (all portals)"),
    ("02-shared-patient", "Shared patient screens (used by all portals)"),
    ("03-endocrinologist", "Endocrinologist portal"),
    ("07-admin", "Admin / Support portal"),
    ("06-hardening-release", "Hardening and release (all portals)"),
    ("04-dietitian", "Dietitian portal"),
    ("05-personal-trainer", "Personal Trainer portal"),
]
DONE = {"READY FOR REVIEW"}
OPEN = {"IN PROGRESS"}
def field(s, name):
    m = re.search(r"\| %s \| (.*?) \|\s*$" % name, s, re.M)
    return m.group(1).strip() if m else ""
def clean(t):
    t = re.sub(r"`([^`]*)`", r"\1", t)
    t = re.sub(r"\[([^\]]*)\]\([^)]*\)", r"\1", t)
    t = t.replace("|", "/").replace("**", "")
    return re.sub(r"\s+", " ", t).strip()
def note(s):
    ms = re.findall(r"\*\*(?:Progress notes|Update)[^*]*\*\*\s*[—-]\s*(.*)", s)
    if not ms: return ""
    first = re.split(r"(?<=\.)\s", clean(ms[-1]), 1)[0].rstrip(":")
    return (first[:200].rsplit(" ", 1)[0] + "…") if len(first) > 200 else first
tasks = []
for f in glob.glob(os.path.join(ROOT, "0*", "**", "*.md"), recursive=True):
    n = os.path.basename(f)
    if not re.match(r"[A-Z]{3}-\d+[a-z]?-", n): continue
    s = open(f, encoding="utf-8").read()
    h = re.match(r"# ((?:FND|SHR|END|DIE|TRN|HRD|ADM)-\d+[a-z]?) [—-] (.+)", s)
    if not h: continue
    parts = f.replace("\\", "/").split("/docs/tasks/")[1].split("/")
    raw = re.sub(r"[*`]", "", field(s, "Initial status")).upper()
    status = next((x for x in ("READY FOR REVIEW", "WAITING EXTERNAL", "IN PROGRESS", "CANCELLED", "BLOCKED", "BACKLOG", "TO DO") if raw.startswith(x)), raw.split("(")[0].strip())
    d = re.search(r"\*\*Description\*\* [—-] (.*)", s)
    what = ""
    if d:
        what = re.split(r"(?<=[.:])\s", clean(d.group(1)), 1)[0]
        what = (what[:170] + "…") if len(what) > 170 else what
    tc = len(re.findall(r"^\| TC-", s, re.M))
    tasks.append(dict(id=h.group(1), title=clean(h.group(2)), what=what, status=status,
                      pri=field(s, "Priority"), blocked=clean(field(s, "Blocked by")), module=parts[0], epic=clean(field(s, "Epic")) or parts[1], tc=tc, note=note(s)))
tot = {}
out = []
today = datetime.date.today().isoformat()
out.append(f"# Completed work: by portal and module\n\nGenerated {today} from the task files (`python docs/tasks/build-completed.py`). \"Built\" means the task status is READY FOR REVIEW: coded, tested and waiting for review. Nothing here is QA-signed or in production yet.\n")
out.append("## 1. Summary by portal\n")
out.append("| Portal | Tasks | Built | In progress | Blocked or waiting | Not started | Cancelled | Test cases in built tasks |")
out.append("| --- | --: | --: | --: | --: | --: | --: | --: |")
rows = []
for mod, name in PORTALS:
    ts = [t for t in tasks if t["module"] == mod]
    g = lambda *ss: sum(1 for t in ts if t["status"] in ss)
    built = g(*DONE)
    rows.append((name, len(ts), built, g("IN PROGRESS"), g("WAITING EXTERNAL", "BLOCKED"), g("BACKLOG", "TO DO", ""), g("CANCELLED"), sum(t["tc"] for t in ts if t["status"] in DONE)))
for r in rows: out.append("| " + " | ".join(str(x) for x in r) + " |")
T = [sum(r[i] for r in rows) for i in range(1, 8)]
out.append("| **Total** | " + " | ".join(f"**{x}**" for x in T) + " |\n")
out.append("The Dietitian and Personal Trainer portals have not been started (by decision). Their screens are listed in the task files but nothing is built yet.\n")
out.append("## 2. Built work by portal and module\n")
n = 2
for mod, name in PORTALS:
    ts = [t for t in tasks if t["module"] == mod]
    built = [t for t in ts if t["status"] in DONE]
    if not built: continue
    out.append(f"### {name}\n")
    epics = []
    for t in sorted(built, key=lambda x: (x["module"], x["epic"], x["id"])):
        if t["epic"] not in epics: epics.append(t["epic"])
    out.append("| Module | Built | Of | Test cases |\n| --- | --: | --: | --: |")
    for e in epics:
        eb = [t for t in built if t["epic"] == e]; ea = [t for t in ts if t["epic"] == e]
        out.append(f"| {e} | {len(eb)} | {len(ea)} | {sum(t['tc'] for t in eb)} |")
    out.append("")
    for e in epics:
        eb = sorted([t for t in built if t["epic"] == e], key=lambda x: x["id"])
        out.append(f"#### {e}\n")
        out.append("| ID | What was built | Priority | Test cases | Delivery note |\n| --- | --- | --- | --: | --- |")
        for t in eb: out.append(f"| {t['id']} | {t['title']} | {t['pri']} | {t['tc']} | {t['note']} |")
        out.append("")
out.append("## 3. In progress (partly built)\n")
out.append("| Portal | ID | Task | Why it is not finished |\n| --- | --- | --- | --- |")
names = dict(PORTALS)
for t in sorted([t for t in tasks if t["status"] in OPEN], key=lambda x: (x["module"], x["id"])):
    out.append(f"| {names[t['module']]} | {t['id']} | {t['title']} | {t['note']} |")
out.append("\n## 4. Waiting on the ERP team or a decision\n")
out.append("Details and the exact questions are in `ERP-QUESTIONS.md`.\n")
out.append("| Portal | ID | Task | Waiting for |\n| --- | --- | --- | --- |")
for t in sorted([t for t in tasks if t["status"] in {"WAITING EXTERNAL", "BLOCKED"} and t["module"] in ("07-admin", "03-endocrinologist", "06-hardening-release", "02-shared-patient", "01-foundation-auth")], key=lambda x: (x["module"], x["id"])):
    out.append(f"| {names[t['module']]} | {t['id']} | {t['title']} | {t['blocked'][:200] or t['note'] or 'ERP endpoint or decision'} |")
open(os.path.join(ROOT, "COMPLETED-WORK.md"), "w", encoding="utf-8").write("\n".join(out) + "\n")
print("tasks", len(tasks), "built", T[1])
