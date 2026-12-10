"""Riddle review answer contract: preserve spoken text and link to nominative card.
Run before exporting a review. Never infer number or diminutive from rhyme alone.
Existing hand-corrected answers take precedence; unverified forms remain flagged.
"""
import json,re
from pathlib import Path
ROOT=Path("outputs/library-modules/entries")
def load_module(name):
    return {r["id"]:r["fields"] for p in (ROOT/name).glob("*.json") for r in json.loads(p.read_text(encoding="utf-8"))}
def norm(s):return re.sub(r"[\u0301\s]+","",str(s or "").lower().replace("ё","е"))
def prepare(rows):
    core=load_module("core");morph=load_module("morphology");illustr=load_module("illustrations")
    for r in rows:
        if r.get("status")!="candidate":continue
        c=core.get(r["word_id"],{});m=morph.get(r["word_id"],{}).get("morphology",{}).get("data",{})
        lex=m.get("lexical_consensus",{}); forms=lex.get("forms",{}) if lex.get("status")=="machine_checked" else {}
        lemma=c.get("lemma",r["lemma"])
        r.setdefault("source_answer",r["answer"])
        r.setdefault("answer_form",r["answer"])
        number=lex.get("surface_features",{}).get("number")
        r.setdefault("answer_card",{"word_id":r["word_id"],"label":lemma,"form":"base","number":number,"case":"nomn","material_key":None,"binding_status":"base_word_linked"})
        r.setdefault("answer_form_review",{"status":"context_review_pending","note":"Проверьте точную отгадку по смыслу, согласованию и рифме. Не заменяйте её автоматически именительным падежом."})
        card=r["answer_card"]
        if c.get("meaning") and r["answer_form_review"]["status"]=="context_review_pending":
            r["answer_form_review"]["note"]+=" Уточните значение: "+str(c["meaning"])+"."
        match=re.search(r"(?:^|\s)(для|без|из|от|до|около|у|к|ко|над|перед)\s*(?:…|\.{3})\s*[!?]?\s*$",r["text"],re.I)
        if match and r["answer_form_review"]["status"]=="context_review_pending" and number in ("sing","plur"):
            case={"к":"datv","ко":"datv","над":"ablt","перед":"ablt"}.get(match.group(1).lower(),"gent")
            value=forms.get(case+"_"+number)
            if value:
                r["answer"]=r["answer_form"]=value
                card["case"]=case
                r["answer_form_review"]["status"]="context_suggestion"
                r["answer_form_review"]["note"]+=" Предложена форма по предлогу; проверьте рифму."
        if card.get("form")!="base":
            card["material_key"]=card["label"]
            if card["form"]=="plural" and norm(forms.get("nomn_plur"))==norm(card["label"]):
                card["morphology_status"]="verified_nominative_plural"
            elif card["form"]=="diminutive":
                dim=m.get("external_diminutive",{})
                known=[m.get("diminutive"),dim.get("value"),*(dim.get("alternatives") or [])]
                if any(norm(x)==norm(card["label"]) for x in known if x):card["morphology_status"]="listed_diminutive"
            card.setdefault("binding_status","requires_form_card_verification")
        else:
            card["material_key"]=None
        # Offer verified paradigms without selecting a case on the user's behalf.
        r["answer_form_options"]=[{"case":k.split("_")[0],"number":k.split("_")[1],"text":v} for k,v in forms.items() if re.fullmatch(r"(nomn|gent|datv|accs|ablt|loct)_(sing|plur)",k) and isinstance(v,str)]
    return rows
