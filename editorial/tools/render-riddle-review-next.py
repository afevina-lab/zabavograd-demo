"""Render an offline review of pending riddles and their answer/card forms."""
import json,re,subprocess
import importlib.util
from pathlib import Path
p=Path("outputs/riddle-library/candidates.json")
rows=json.loads(p.read_text(encoding="utf-8"))
spec=importlib.util.spec_from_file_location("answer_forms",Path(__file__).with_name("prepare-riddle-answer-forms.py"))
forms=importlib.util.module_from_spec(spec);spec.loader.exec_module(forms)
pending=forms.prepare([r for r in rows if r.get("status")=="candidate"])
assert pending
commit=subprocess.check_output(["git","rev-parse","HEAD"],text=True).strip()
blob=subprocess.check_output(["git","rev-parse","HEAD:"+str(p)],text=True).strip()
keys=("id","word_id","lemma","answer","text","source_id","form","source_url","source_answer","answer_form","answer_card","answer_form_review","answer_form_options")
packet={"version":1,"commit":commit,"blob_sha":blob,"rows":[{k:r.get(k) for k in keys} for r in pending]}
html=Path("editorial/review/riddles-review-template.html").read_text(encoding="utf-8")
encoded=json.dumps(packet,ensure_ascii=False,separators=(",",":")).replace("</","<\\/")
html,n=re.subn(r'(<script type="application/json" id="snapshot">).*?(</script>)',lambda m:m[1]+encoded+m[2],html,count=1,flags=re.S)
assert n==1
Path("editorial/review/riddles-review-next.html").write_text(html,encoding="utf-8")
print(json.dumps({"new_riddles":len(pending),"words":len({r["word_id"] for r in pending}),"commit":commit,"blob":blob},ensure_ascii=False))
