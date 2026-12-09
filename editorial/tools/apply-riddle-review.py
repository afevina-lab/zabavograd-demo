"""Apply the completed, fingerprint-validated human review once, preserving exact texts."""
import collections,hashlib,json,re,subprocess
from pathlib import Path
ROOT=Path("outputs/riddle-library")
MODULE=Path("outputs/library-modules/entries")
REVIEW=Path("editorial/reviews/riddle-decisions-20261209.json")
def load(p):return json.loads(p.read_text(encoding="utf-8"))
def write(p,v):p.write_text(json.dumps(v,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
def norm(s):return re.sub(r"\s+"," ",str(s or "").casefold().replace("ё","е")).strip()
def key(s):return re.sub(r"[^а-яa-z0-9]+","",norm(s))
def fp(s):
    h=2166136261
    for b in s.encode("utf-8"):h=((h^b)*16777619)&0xffffffff
    return "fnv1a32:"+format(h,"08x")
def module(name):
    return {r["id"]:r["fields"] for f in sorted((MODULE/name).glob("*.json")) for r in load(f)}
def main():
    review=load(REVIEW);rows=load(ROOT/"candidates.json")
    if (ROOT/"editorial-review-report.json").exists():
        previous=load(ROOT/"editorial-review-report.json")
        if previous.get("source_blob_sha")==review["source_blob_sha"]:
            print("Already applied; no changes.");return
    source=json.loads(subprocess.check_output(["git","show",review["source_commit"]+":outputs/riddle-library/candidates.json"]))
    assert subprocess.check_output(["git","rev-parse",review["source_commit"]+":outputs/riddle-library/candidates.json"],text=True).strip()==review["source_blob_sha"]
    snap={r["id"]:r for r in source};dec={d["id"]:d for d in review["decisions"]}
    assert len(dec)==len(review["decisions"])==len(snap)==495 and set(dec)==set(snap)
    for id,d in dec.items():
        r=snap[id];assert d["word_id"]==r["word_id"] and d["text_fingerprint"]==fp(r["text"]) and d["decision"] in ("accepted","rejected")
    assert collections.Counter(d["decision"] for d in dec.values())=={"accepted":200,"rejected":295}
    current={r["id"]:r for r in rows}
    assert set(snap)<=set(current)
    assert all(fp(current[i]["text"])==dec[i]["text_fingerprint"] and current[i]["word_id"]==dec[i]["word_id"] for i in snap)
    core=module("core");morph=module("morphology");illustrations=module("illustrations")
    def exact(label):
        return [i for i,f in core.items() if norm(f.get("lemma"))==norm(label) and f.get("language") in ("ru","rus","russian",None)]
    def variants(wid):
        return [(s,v) for s in illustrations.get(wid,{}).get("illustrations",{}).get("senses",[]) for v in s.get("variants",[]) if v.get("src")]
    result=[];corrections=[]
    rejects=[]
    for r in rows:
        d=dec.get(r["id"])
        if not d:result.append(r);continue
        if d["decision"]=="rejected":
            rejects.append({"id":r["id"],"word_id":r["word_id"],"lemma":r["lemma"],"text_sha256":hashlib.sha256(r["text"].encode()).hexdigest(),"normalized_text_sha256":hashlib.sha256(key(r["text"]).encode()).hexdigest(),"text_fingerprint":fp(r["text"]),"decision":"rejected","source_id":r["source_id"]})
            continue
        r=dict(r);r["status"]="accepted";r["eligible_for_games"]=False
        r["editorial_review"]={"status":"accepted","source_blob_sha":review["source_blob_sha"],"original_word_id":d["word_id"]}
        r["quality"]={**(r.get("quality") or {}),"status":"human_accepted","flags":[f for f in (r.get("quality") or {}).get("flags",[]) if f!="methodical_quality_unverified"]}
        if r["id"] in {x["id"] for x in review["corrections"]}:
            c=next(x for x in review["corrections"] if x["id"]==r["id"]);target=c["answer"];old=r["word_id"];ids=exact(target)
            r["answer"]=target;r["answer_form"]=target;r["original_answer_word_id"]=old
            info={"id":r["id"],"old_word_id":old,"answer":target,"exact_lemma_candidates":ids}
            if len(ids)==1:
                r["word_id"]=ids[0];r["lemma"]=core[ids[0]]["lemma"]
                vv=variants(ids[0]);info["illustration_count"]=len(vv)
                if len(vv)==1:
                    sense,var=vv[0];r["answer_illustration"]={"sense_id":sense.get("id"),"variant_id":var.get("id"),"src":var["src"]}
                if c.get("require_specific_illustration") and not vv:
                    r["answer_binding_status"]="specific_illustration_missing"
                else:r["answer_binding_status"]="exact_lemma"
            elif c.get("allow_diminutive_form") and norm(morph.get(old,{}).get("morphology",{}).get("data",{}).get("diminutive"))==norm(target):
                r["answer_binding_status"]="verified_diminutive_of_base"
                r["answer_form_role"]="diminutive"
            elif c.get("require_specific_illustration"):
                matches=[(wid,s,v) for wid in illustrations for s,v in variants(wid) if norm(s.get("label"))==norm(target) or norm(v.get("label"))==norm(target)]
                info["exact_illustration_candidates"]=[{"word_id":wid,"sense_id":s.get("id"),"variant_id":v.get("id"),"src":v["src"]} for wid,s,v in matches]
                if len(matches)==1:
                    wid,s,v=matches[0];r["word_id"]=wid;r["lemma"]=core.get(wid,{}).get("lemma",target)
                    r["answer_illustration"]={"sense_id":s.get("id"),"variant_id":v.get("id"),"src":v["src"]}
                    r["answer_binding_status"]="exact_specific_illustration"
                else:r["answer_binding_status"]="requires_specific_card_resolution"
            else:r["answer_binding_status"]="exact_answer_saved_form_link_pending"
            info.update({"new_word_id":r["word_id"],"binding_status":r["answer_binding_status"],"answer_illustration":r.get("answer_illustration")});corrections.append(info)
        result.append(r)
    assert len(rejects)==295 and len(result)==len(rows)-295
    assert len({r["id"] for r in result})==len(result)
    assert all(r["text"]==current[r["id"]]["text"] for r in result)
    assert len(corrections)==2 and sum(r["status"]=="accepted" for r in result if r["id"] in dec)==200
    deny={r["id"]:r for r in (load(ROOT/"rejected-riddles.json") if (ROOT/"rejected-riddles.json").exists() else [])}
    deny.update({r["id"]:r for r in rejects})
    idx=load(ROOT/"electronic-candidates-index.json");byid={r["id"]:r for r in result}
    idx=[{**r,**{k:byid[r["id"]].get(k) for k in ("word_id","lemma","answer","status","eligible_for_games")}} for r in idx if r["id"] in byid]
    report={"source_blob_sha":review["source_blob_sha"],"reviewed":495,"accepted":200,"rejected_removed":295,"pending_reviewed_snapshot":0,"retained_total":len(result),"covered_word_ids":len({r["word_id"] for r in result}),"reimport_blocklist_count":len(deny),"corrections":corrections,"comparison":review["statistics"],"published_to_games":0}
    for name,value in [("candidates.json",result),("electronic-candidates-index.json",idx),("rejected-riddles.json",list(deny.values())),("editorial-review-report.json",report)]:write(ROOT/name,value)
    print(json.dumps(report,ensure_ascii=False,indent=2))
if __name__=="__main__":main()
