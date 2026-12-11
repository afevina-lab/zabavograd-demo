#!/usr/bin/env python3
"""Import the reviewed candidate inventory without duplicating attested word forms.
Existing entries, senses, images, and selected forms remain intact."""
import csv, gzip, hashlib, importlib.util, json, re, sys, unicodedata
from collections import Counter, defaultdict
from pathlib import Path
from urllib.parse import quote
import pymorphy3
from wordfreq import zipf_frequency
ROOT=Path(__file__).resolve().parents[2]
def module(name,file):
    spec=importlib.util.spec_from_file_location(name,ROOT/"scripts"/file)
    obj=importlib.util.module_from_spec(spec);spec.loader.exec_module(obj);return obj
f=module("familiarity","import-familiarity.py")
ext=module("extension","extend-morphology-20261123.py")
POS={"NOUN":"noun","ADJF":"adjective","ADJS":"adjective","COMP":"adjective","INFN":"verb","VERB":"verb","ADVB":"adverb","NPRO":"pronoun","NUMR":"numeral","INTJ":"interjection","PRED":"predicative","PREP":"preposition","CONJ":"conjunction","PRCL":"particle"}
CSV_POS={"существительное":"noun","прилагательное":"adjective","глагол":"verb","наречие":"adverb"}
WPOS={"noun":"noun","adj":"adjective","verb":"verb","adv":"adverb","pron":"pronoun","intj":"interjection","num":"numeral","prep":"preposition","conj":"conjunction","particle":"particle","predicative":"predicative"}
# Explicit lexicalized words: do not collapse neutral words into a diminutive-only record.
KEEP_INDEPENDENT={"комок","крюк","ком"}
POS_CORRECTION={"спасибо":"interjection"}
BAD={"derogatory","pejorative","offensive","vulgar","obsolete","archaic","dialectal","rare","slang","dated","profanity","obscene"}
DIM={"diminutive","endearing","affectionate","hypocoristic"}
RU_BAD=re.compile(r"устар|бранн|вульг|обсцен|диалект|жаргон|уничиж|пренебр",re.I)
RU_DIM=re.compile(r"^(?:уменьшительно[- ]ласкательное|уменьшительное|ласкательное|уменьш\.?[- ]ласк\.?|уменьш\.?|ласк\.?)\s+(?:форма\s+)?(?:к|от)\s+([а-яё́-]+)\s*[.;]?$",re.I)
WORD=re.compile(r"^[а-яё]+(?:-[а-яё]+)*$")
def norm(s):return unicodedata.normalize("NFC",str(s or "")).lower().replace("\u0301","").strip()
def folded(s):return norm(s).replace("ё","е")
def pos(e):return POS.get(e.get("part_of_speech"),e.get("part_of_speech")) or ((e.get("legacy_source") or {}).get("raw") or {}).get("part_of_speech")
def rejected(e):return (e or {}).get("disputed") or (e or {}).get("status") in ("rejected","disputed")
def morphology(e):return (e.get("morphology") or {}).get("data") or {}
def read_rows(p):
    op=gzip.open if p.suffix==".gz" else open
    with op(p,"rt",encoding="utf-8") as file:
        for l in file:
            if l.strip():yield json.loads(l)
def digest(p):
    h=hashlib.sha256()
    with p.open("rb") as file:
        for b in iter(lambda:file.read(1024*1024),b""):h.update(b)
    return h.hexdigest()
def consensus(vals):
    vals=set(vals)
    return next(iter(vals)) if len(vals)==1 and None not in vals else None
def scan_sense(s,edition):
    tags=set(s.get("tags") or []); raw=s.get("raw_tags") or [];gloss=s.get("glosses") or []
    bad=bool(tags&BAD or any(RU_BAD.search(x) for x in raw+gloss))
    parents={norm(v.get("word")) for v in s.get("form_of") or [] if isinstance(v,dict)}
    dim=bool(tags&DIM or any(re.match(r"^(уменьш|ласкат)",x,re.I) for x in raw))
    if edition=="ru":
        for g in gloss:
            m=RU_DIM.fullmatch(g.strip())
            if m:dim=True;parents.add(norm(m.group(1)))
    if dim and parents:kind="diminutive"
    elif parents:kind="inflected"
    elif s.get("alt_of") or tags&{"form-of","alt-of","alternative"}:kind="variant"
    elif gloss:kind="lexical"
    else:kind="unknown"
    return kind,{p for p in parents if WORD.fullmatch(p)},bad
def main(src,csvpath,en,ru,dest,report):
    db=json.loads(src.read_text(encoding="utf-8"));morph=pymorphy3.MorphAnalyzer()
    assert pymorphy3.__version__=="2.0.6"
    with csvpath.open(encoding="utf-8-sig",newline="") as file:
        candidates=[{"lemma":norm(r["Слово"]),"csv_pos":CSV_POS[r["Часть речи"]],"rank":int(r["№"])} for r in csv.DictReader(file,delimiter=";")]
    assert len(candidates)==2320 and len({x["lemma"] for x in candidates})==2320
    aoa,aoa_meta=f.read_expanded_aoa()
    old_entries=list(db["entries"]);index=defaultdict(list);folded_index=defaultdict(list)
    for e in old_entries:
        if e.get("language")=="ru" and e.get("kind")=="word" and not e.get("same_lexical_meaning_as"):
            index[norm(e["lemma"])].append(e);folded_index[folded(e["lemma"])].append(e)
    candidate_lemmas={x["lemma"] for x in candidates}
    target=set(index)|candidate_lemmas
    # Include existing selected diminutives in the reverse map without relying on suffix heuristics.
    existing_dims=defaultdict(set);existing_inflections=defaultdict(set)
    for base,entries in index.items():
        for e in entries:
            m=morphology(e);r=(m.get("form_reviews") or {}).get("diminutive")
            if not rejected(r) and not rejected(e.get("editorial")):
                for v in [m.get("diminutive"),(m.get("external_diminutive") or {}).get("value")]:
                    if isinstance(v,str) and v:existing_dims[norm(v)].add(base);target.add(norm(v))
            for section in ("lexical_consensus","picture_form_consensus","approved_form_subset","automatic_proposal"):
                for k,v in ((m.get(section) or {}).get("forms") or {}).items():
                    if isinstance(v,str) and norm(v)!=base:existing_inflections[norm(v)].add(base)
    evidence=defaultdict(lambda:{"lexical":set(),"bad":set(),"dims":defaultdict(set),"inflected":defaultdict(set),"variant":set(),"unknown":set()})
    hashes={"en":digest(en),"ru":digest(ru)};source_count=Counter()
    for edition,path in [("en",en),("ru",ru)]:
        for row in read_rows(path):
            if row.get("lang_code")!="ru":continue
            lemma=norm(row.get("word"));p=WPOS.get(row.get("pos"))
            if not p or not WORD.fullmatch(lemma):continue
            for s in row.get("senses") or []:
                kind,parents,bad=scan_sense(s,edition)
                if lemma not in target and not (kind=="diminutive" and parents&target):continue
                if bad:evidence[(lemma,p)]["bad"].add(edition);continue
                if kind in ("diminutive","inflected"):
                    field="dims" if kind=="diminutive" else "inflected"
                    for parent in parents-{lemma}:evidence[(lemma,p)][field][parent].add(edition);source_count[edition]+=1
                else:evidence[(lemma,p)][kind].add(edition)
    assert source_count["en"]>0 and source_count["ru"]>0,"No explicit relations from one dictionary"
    stats=Counter();decisions=[];added=[];deferred=[]
    catset={c["path"] for c in db["categories"]}
    anchors=json.loads((ROOT/"editorial/core-lexical-audit.json").read_text())["topicAnchors"]
    by_anchor=defaultdict(list)
    for path,words in anchors.items():
        if path in catset:
            for w in words:by_anchor[norm(w)].append(path)
    def metric(lemma):
        av=aoa.get(lemma);z=zipf_frequency(lemma,"ru");z=z if z>0 else None
        score=f.familiarity(av,z)
        return av,z,score
    def familiarity(lemma):
        av,z,score=metric(lemma)
        return {"schema_version":1,"status":"suggested_external_norms","familiarity_score":score,"components":{
            "aoa":f.component(av,f.EXPANDED_AOA_SOURCE,f.AOA_SOURCE_INFO["expanded"]["license"],source_sha256=f.EXPANDED_AOA_FILE_SHA256),
            "zipf":f.component(z,f.ZIPF_SOURCE,f.LICENSE_URLS["zipf"])},
            "age_bands":{**{"up_to_"+str(a)+"_years":av<=a if score is not None else None for a in (3,5,7,12)},"unrestricted":True},"forms":{}}
    def exact(lemma,p):
        parses=[q for q in morph.parse(lemma) if q.is_known and q.normal_form==lemma and POS.get(q.tag.POS)==p and not set(q.tag.grammemes)&{"Name","Surn","Patr","Geox"}]
        return parses
    def lexical_grammar(lemma,p,parses):
        if p=="noun" and any(q.tag.case=="nomn" for q in parses):parses=[q for q in parses if q.tag.case=="nomn"]
        features={};surface={};alltags=set.intersection(*(set(q.tag.grammemes) for q in parses)) if parses else set()
        for attr in ("animacy","gender","aspect","transitivity","number","person","case","tense","mood"):
            v=consensus(getattr(q.tag,attr,None) for q in parses)
            if v is not None:(features if attr in ("animacy","gender","aspect","transitivity") else surface)[attr]=v
        if p=="noun":
            if "Sgtm" in alltags:features["number_class"]="singular_only"
            if "Pltm" in alltags:features["number_class"]="plural_only"
            if "Abst" in alltags:features["semantic_class"]="abstract"
            elif "Coll" in alltags:features["semantic_class"]="collective"
        if p=="verb":features["reflexive"]=lemma.endswith(("ся","сь"))
        forms={}
        paradigms=[ext.all_forms(q) for q in parses]
        if paradigms:
            for k in set.intersection(*(set(q) for q in paradigms)):
                v=consensus(q[k] for q in paradigms)
                if v:forms[k]=v
        if p=="noun":
            if "Sgtm" in alltags:forms={k:v for k,v in forms.items() if not k.endswith("_plur")}
            if "Pltm" in alltags:forms={k:v for k,v in forms.items() if not k.endswith("_sing")}
        if p=="verb" and features.get("aspect")=="impf" and all(q.tag.POS=="INFN" for q in parses):
            for k,v in {"future_1sg":"буду","future_2sg":"будешь","future_3sg":"будет","future_1pl":"будем","future_2pl":"будете","future_3pl":"будут"}.items():forms.setdefault(k,v+" "+lemma)
        return {"status":"machine_checked","source":"pymorphy3_2.0.6","method":"exact_dictionary_lemma_feature_and_case_consensus","part_of_speech":p,"features":features,"surface_features":surface,"grammemes":sorted(alltags),"forms":dict(sorted(forms.items()))}
    def record(row,status,**kw):
        decisions.append({"rank":row["rank"],"lemma":row["lemma"],"decision":status,**kw});stats[status]+=1
    def add(row,p,parses,ev):
        lemma=row["lemma"];g=lexical_grammar(lemma,p,parses);fm=familiarity(lemma)
        score=fm["familiarity_score"]
        if score is None:
            record(row,"review_missing_own_norms");return
        paths=sorted(set(by_anchor[lemma]))
        if not paths:
            default={"verb":"Действия","adjective":"Признаки","adverb":"Наречия"}.get(p)
            if default in catset:paths=[default]
        # Unknown themes remain unclassified, not dumped into a misleading topic.
        id="candidate-lex-"+hashlib.sha256((p+"\0"+lemma).encode()).hexdigest()[:24]
        e={"id":id,"lemma":lemma,"meaning":None,"language":"ru","kind":"word","part_of_speech":p,
           "selection":{"base_weight":score,"scope":"general","weight_source":"aoa_zipf","familiarity":fm},
           "categories":[{"path":path,"default_selection":True} for path in paths],
           "lexical_eligible_by_default":bool(paths),
           "morphology":{"status":"automatic_candidate_needs_review","data":{"lexical_consensus":g}},
           "phonetic_tags":{"status":"pending_automatic_analysis","data":{}},
           "illustrations":{"policy":"illustration_planned" if p=="noun" and "semantic_class" not in g["features"] else "text_only","planned_variants":1 if p=="noun" and "semantic_class" not in g["features"] else 0,"art_status":"not_assigned","senses":[]},
           "editorial":{"source":"aoa-lexical-candidates-20261207","status":"machine_checked","candidate_rank":row["rank"],"note":"No invented sense, image, semantic category or phonetics. Dictionary morphology and own familiarity norms."}}
        db["entries"].append(e);index[lemma].append(e);folded_index[folded(lemma)].append(e);added.append(e)
        record(row,"added_lemma",id=id,part_of_speech=p,categories=paths,lexicalized=bool(lemma in KEEP_INDEPENDENT or ev["lexical"] and ev["dims"]))
    excluded=set(json.loads((ROOT/'editorial/lexical-exclusions.json').read_text(encoding='utf-8'))['lemmas'])
    # Decide by explicit dictionary relations, never suffix alone.
    for row in candidates:
        lemma=row["lemma"];p=POS_CORRECTION.get(lemma,row["csv_pos"])
        if lemma in excluded:
            record(row,"excluded_editorial_register");continue
        if index[lemma]:
            record(row,"already_present",ids=[e["id"] for e in index[lemma]]);continue
        if folded_index[folded(lemma)]:
            record(row,"review_yo_spelling",ids=[e["id"] for e in folded_index[folded(lemma)]]);continue
        ev=evidence[(lemma,p)];parses=exact(lemma,p)
        if not parses:
            # E.g. спасибо has both nominal and interjectional uses; dictionary-confirmed interjection is the ordinary greeting.
            if p=="interjection" and ev["lexical"]:parses=[]
            else:
                record(row,"review_part_of_speech",proposed=p,analyses=sorted({str(q.tag) for q in morph.parse(lemma) if q.is_known}));continue
        if ev["bad"] and not(ev["lexical"] or ev["dims"]):
            record(row,"review_register");continue
        if lemma not in KEEP_INDEPENDENT and ev["variant"] and not (ev["lexical"] or ev["dims"] or ev["inflected"] or existing_dims[lemma]):
            record(row,"review_alternative_spelling",editions=sorted(ev["variant"]));continue
        parents=set(ev["dims"])|existing_dims[lemma]
        if lemma not in KEEP_INDEPENDENT and parents and not ev["lexical"]:
            deferred.append((row,p,parses,ev,parents,"diminutive"));continue
        if lemma not in KEEP_INDEPENDENT and ev["inflected"] and not ev["lexical"] and not parents:
            deferred.append((row,p,parses,ev,set(ev["inflected"]),"inflection"));continue
        if lemma not in KEEP_INDEPENDENT and ev["dims"] and ev["lexical"]:
            stats["lexicalized_diminutive_preserved"]+=1
        add(row,p,parses,ev)
    def unique_base(parent):
        rows=[e for e in index[parent] if pos(e)=="noun" and not rejected(e.get("editorial"))]
        return rows[0] if len(rows)==1 else None
    def attach(parent,child,editions,independent=False,existing_relation=False):
        e=unique_base(parent)
        if not e:return False
        m=e.get("morphology") or {"status":"automatic_candidate_needs_review","data":{}};data=m.get("data") or {}
        if rejected((data.get("form_reviews") or {}).get("diminutive")):return False
        e["morphology"]=m;m["data"]=data
        selected=data.get("diminutive") or (data.get("external_diminutive") or {}).get("value")
        av,z,score=metric(child)
        sources=[{"edition":ed,"source_page":"https://"+ed+".wiktionary.org/wiki/"+quote(child),"sha256":hashes[ed],"license":"https://creativecommons.org/licenses/by-sa/4.0/"} for ed in sorted(editions)]
        variant={"value":child,"status":"machine_checked","method":"existing_editorial_relation" if existing_relation and not editions else "explicit_dictionary_diminutive_relation","sources":sources,"lexicalized_sense_possible":independent,"familiarity":{"aoa":av,"zipf":z,"score":score}}
        variants=data.setdefault("diminutive_variants",[])
        if not isinstance(variants,list):return False
        if not any(isinstance(v,dict) and v.get("value")==child for v in variants):variants.append(variant);stats["form_variants_added"]+=1
        # A separate lexical meaning (e.g. fishing hook) cannot be used as automatic artwork for the base.
        # Keep the relation as evidence; activate only an unambiguous pure form and never replace a selected one.
        if not selected and not independent and editions:
            ed="ru" if "ru" in editions else "en"
            data["external_diminutive"]={"value":child,"status":"machine_checked","source":"Wiktionary contributors via Kaikki/Wiktextract","source_page":"https://"+ed+".wiktionary.org/wiki/"+quote(child),"source_sha256":hashes[ed],"license":"https://creativecommons.org/licenses/by-sa/4.0/","method":"explicit_diminutive_form_of_unique_base"}
            selected=child;stats["selected_diminutives_added"]+=1
        if selected and norm(selected)==child:
            selection=e.get("selection") or {};fm=selection.get("familiarity")
            if isinstance(fm,dict) and fm.get("status")=="suggested_external_norms":
                forms=fm.setdefault("forms",{})
                if isinstance(forms,dict) and not forms.get("diminutive"):
                    bav,bz,_=metric(parent)
                    forms["diminutive"]=f.build_form(child,e["id"],aoa,{k:"expanded" for k in (parent,child)},set(),bav,bz)
                    stats["form_own_metrics_added"]+=1
        return True
    for row,p,parses,ev,parents,kind in deferred:
        lemma=row["lemma"]
        if len(parents)!=1:
            record(row,"review_multiple_base_lemmas",bases=sorted(parents),form_kind=kind);continue
        parent=next(iter(parents))
        if kind=="diminutive" and attach(parent,lemma,ev["dims"].get(parent,set()),existing_relation=parent in existing_dims[lemma]):
            record(row,"stored_as_diminutive_form",base=parent);continue
        if kind=="inflection" and parent in index and parent in existing_inflections[lemma]:
            record(row,"already_available_as_inflection",base=parent);continue
        # Never silently discard a candidate if its base is absent, ambiguous, or rejected.
        record(row,"review_form_without_unique_usable_base",bases=[parent],form_kind=kind)
    # Reverse check: if the new base already has a diminutive in the old bank, keep both
    # and add the dictionary relation; never reassign or share pictures without sense evidence.
    old_lemmas={norm(e["lemma"]) for e in old_entries}
    new_bases={norm(e["lemma"]) for e in added if pos(e)=="noun"}
    for (child,p),ev in sorted(evidence.items()):
        if p!="noun" or len(ev["dims"])!=1:continue
        parent,editions=next(iter(ev["dims"].items()))
        if parent not in new_bases and child not in candidate_lemmas:continue
        if child==parent:continue
        if child in index and any(pos(e)=="noun" for e in index[child]):
            independent=bool(ev["lexical"] or child in KEEP_INDEPENDENT or child in old_lemmas)
            if attach(parent,child,editions,independent=independent):
                stats["reverse_relations_retained"]+=1
    assert len(decisions)==len(candidates)
    out={"statistics":dict(stats),"candidate_total":len(candidates),"source_sha256":hashes,"aoa_source":aoa_meta,"source_relation_counts":dict(source_count),"decisions":sorted(decisions,key=lambda x:x["rank"]),"examples":[r for r in decisions if r["lemma"] in ("ком","комок","крюк","крючок","спасибо")]}
    dest.write_text(json.dumps(db,ensure_ascii=False),encoding="utf-8")
    report.write_text(json.dumps(out,ensure_ascii=False,indent=2),encoding="utf-8")
    print(json.dumps({k:v for k,v in out.items() if k!="decisions"},ensure_ascii=False))
if __name__=="__main__":
    main(*map(Path,sys.argv[1:7]))
