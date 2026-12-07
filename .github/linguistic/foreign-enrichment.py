#!/usr/bin/env python3
"""Enrich existing Russian entries with dictionary-backed EN/FR/ES/DE translations.
Never overwrite an existing translation, infer a meaning from spelling, or activate unresolved senses.
"""
import argparse, csv, gzip, hashlib, io, json, re, tarfile, unicodedata, urllib.request
from collections import Counter, defaultdict
from pathlib import Path
from urllib.parse import quote
import xml.etree.ElementTree as ET
from wordfreq import zipf_frequency

LANGS=("en","fr","es","de")
CODES={"en":"eng","fr":"fra","es":"spa","de":"deu"}
VERSION="2026.11.26"
CHECKSUMS={
"en":"66edf77357b3473dace14214537cbc0bfa2e3424b377aeeeec31bbac377e26c427c64e5e52dabcc77f76cfa8a3252cf8c24458cd1ff2823075c42625212e76d9",
"fr":"9aac1be39aee563a869f196d7dc58184790ae7922f5e902d33b3f97562ffc6a864c851daf8f19219177bfc9a6a606200f2bc999fc007bcdae1663f3c8fcea46a",
"de":"845b9e7b26244a8cd6469c1e7b74c95cde0c0c1202833b5391762149d2c20413d1f22260775b483558e8d3abd4a97dcfdd25e8eea5c0ae415ca29e1a5071ed05",
"es":"87b1c849436c488ebd1d44d1118fb02f41cd678ed6480519022c86d4af54a3711f0251e8e71ee8d42a8fe5a40f8d00a9747747476585a0a8a8b8405eb9cf0462"}
RU_URL="https://kaikki.org/ruwiktionary/raw-wiktextract-data.jsonl.gz"
RU_LICENSE="https://creativecommons.org/licenses/by-sa/4.0/"
POS={"NOUN":"noun","ADJF":"adjective","ADJS":"adjective","INFN":"verb","VERB":"verb","ADVB":"adverb","NPRO":"pronoun","NUMR":"numeral","PREP":"preposition","CONJ":"conjunction","PRCL":"particle",
     "n":"noun","s":"noun","subst":"noun","noun":"noun","v":"verb","verb":"verb","adj":"adjective","adjective":"adjective","adv":"adverb","adverb":"adverb","pron":"pronoun","pronoun":"pronoun","num":"numeral","numeral":"numeral","prep":"preposition","preposition":"preposition","conj":"conjunction","conjunction":"conjunction","particle":"particle","part":"particle","intj":"interjection","interjection":"interjection","name":"proper_noun","proper noun":"proper_noun","proper_noun":"proper_noun","phrase":"phrase"}
BAD={"archaic","obsolete","rare","dialectal","vulgar","offensive","derogatory","slang","dated","pejorative","figurative","euphemistic","nonstandard"}
NAMES={"английский":"en","english":"en","французский":"fr","french":"fr","испанский":"es","spanish":"es","немецкий":"de","german":"de","eng":"en","fra":"fr","spa":"es","deu":"de","ger":"de","fre":"fr"}
RE=re.compile(r"[A-Za-zÀ-ÖØ-öø-ÿĀ-žŒœß’' -]{1,80}")
def norm(s):return unicodedata.normalize("NFC",str(s or "")).lower().replace("\u0301","").strip()
def clean(s):
    s=unicodedata.normalize("NFC",str(s or "")).strip()
    return s if RE.fullmatch(s) and any(c.isalpha() for c in s) else None
def pos(e):return POS.get(e.get("part_of_speech") or ((e.get("legacy_source") or {}).get("raw") or {}).get("part_of_speech"),e.get("part_of_speech"))
def pictured(e):return any(v.get("src") for s in ((e.get("illustrations") or {}).get("senses") or []) for v in (s.get("variants") or []))
def rejects(e):return e.get("same_lexical_meaning_as") or (e.get("editorial") or {}).get("disputed") or (e.get("editorial") or {}).get("status") in ("disputed","rejected")
def tag(x):return POS.get(x,POS.get(str(x).lower()))
def sha(p):
    h=hashlib.sha256()
    with p.open("rb") as f:
        for chunk in iter(lambda:f.read(1024*1024),b""):h.update(chunk)
    return h.hexdigest()
def download(url,p):
    req=urllib.request.Request(url,headers={"User-Agent":"Zabavograd lexical data enrichment; contact project repository"})
    with urllib.request.urlopen(req,timeout=120) as r,p.open("wb") as out:
        while True:
            b=r.read(1024*1024)
            if not b:break
            out.write(b)
def local(t):return t.rsplit("}",1)[-1]
def children(e,n):return [x for x in e if local(x.tag)==n]
def descendants(e,n):return [x for x in e.iter() if local(x.tag)==n]
def text(e):return "".join(e.itertext()).strip()
def source_licence(root):
    header=next((x for x in root if local(x.tag)=="teiHeader"),None)
    if header is None:raise ValueError("TEI header missing")
    blocks=descendants(header,"availability")
    value=" ".join(text(x) for x in blocks)
    urls=[v for x in blocks for y in x.iter() for v in y.attrib.values() if "creativecommons.org/licenses/by-sa/" in v.lower()]
    m=re.search(r"creativecommons\.org/licenses/by-sa/([34]\.0)",value+" "+" ".join(urls),re.I)
    if not m and re.search(r"(?:Creative Commons.{0,80}(?:Share.?Alike|SA)|CC\s*BY[- ]?SA)",value,re.I):
        m=re.search(r"\b([34]\.0)\b",value)
    if not m:raise ValueError("FreeDict source does not identify a supported CC BY-SA licence: "+value[:500])
    return "https://creativecommons.org/licenses/by-sa/"+m.group(1)+"/"
def read_freedict(lang,p,targets,groups,meta):
    pair="rus-"+CODES[lang]
    url=f"https://download.freedict.org/dictionaries/{pair}/{VERSION}/freedict-{pair}-{VERSION}.src.tar.xz"
    if not p.exists():download(url,p)
    raw=p.read_bytes()
    if hashlib.sha512(raw).hexdigest()!=CHECKSUMS[lang]:raise ValueError("FreeDict checksum mismatch "+pair)
    with tarfile.open(fileobj=io.BytesIO(raw),mode="r:xz") as archive:
        members=[m for m in archive.getmembers() if m.isfile() and m.name.endswith(".tei")]
        if len(members)!=1:raise ValueError("Unexpected TEI archive "+pair)
        root=ET.parse(archive.extractfile(members[0])).getroot()
    licence=source_licence(root)
    source="freedict-"+lang
    meta[source]={"source":"FreeDict / WikDict / DBnary / Wiktionary contributors","url":url,"version":VERSION,"sha512":CHECKSUMS[lang],"license":licence,"attribution":"https://freedict.org/ ; https://www.wikdict.com/ ; https://ru.wiktionary.org/"}
    count=0
    for entry in descendants(root,"entry"):
        orth={norm(text(o)) for f in children(entry,"form") for o in children(f,"orth")}
        lemmas=orth&targets
        if not lemmas:continue
        poslist={tag(text(p)) for g in children(entry,"gramGrp") for p in descendants(g,"pos")}
        poslist.discard(None)
        # Some TEI generators use <gram type="pos">.
        poslist|={tag(text(p)) for g in children(entry,"gramGrp") for p in descendants(g,"gram") if p.get("type")=="pos"}
        poslist.discard(None)
        ss=children(entry,"sense") or [entry]
        for s in ss:
            sp={tag(text(p)) for g in children(s,"gramGrp") for p in descendants(g,"pos")};sp.discard(None)
            ps=sp or poslist or {None}
            vals={}
            for cit in descendants(s,"cit"):
                if cit.get("type")!="trans":continue
                for q in children(cit,"quote"):
                    v=clean(text(q))
                    if v:vals[v]=set()
            if not vals:continue
            label=" / ".join(text(x) for x in children(s,"def") if text(x))
            for lemma in lemmas:
                for part in ps:groups[(lemma,part,lang)].append({"source":source,"label":label,"values":vals,"known":True})
                count+=1
    print(json.dumps({"source":source,"matched_sense_groups":count},ensure_ascii=False),flush=True)
    return count
def records(p):
    with gzip.open(p,"rt",encoding="utf-8") as f:
        for line in f:
            if line.strip():yield json.loads(line)
def trlang(t):
    x=t.get("lang_code") or t.get("code") or t.get("lang")
    return NAMES.get(norm(x),x)
def useful(s):return not set(s.get("tags") or [])&BAD and not s.get("form_of") and not s.get("alt_of")
def group_trans(trans):
    out=defaultdict(dict)
    for t in trans:
        l=trlang(t);v=clean(t.get("word"));tags=set(t.get("tags") or [])
        if l not in LANGS or not v or tags&BAD:continue
        label=str(t.get("sense") or t.get("sense_index") or "")
        out[(l,label)].setdefault(v,set()).update(tags)
    return out
def add_kaikki(p,targets,groups,meta):
    source="ruwiktionary"
    meta[source]={"source":"Russian Wiktionary contributors via Kaikki/Wiktextract","url":RU_URL,"sha256":sha(p),"license":RU_LICENSE,"attribution":"https://ru.wiktionary.org/ ; https://kaikki.org/"}
    count=0
    for row in records(p):
        if row.get("lang_code")!="ru":continue
        lemma=norm(row.get("word"));part=tag(row.get("pos"))
        if lemma not in targets:continue
        real=[s for s in row.get("senses") or [] if useful(s) and s.get("glosses")]
        labels=[" / ".join(s.get("glosses") or []) for s in real]
        for (l,label),values in group_trans(row.get("translations") or []).items():
            known=bool(label) or len(real)==1
            groups[(lemma,part,l)].append({"source":source,"label":label or (labels[0] if len(real)==1 else ""),"values":values,"known":known})
            count+=1
        for s in real:
            for (l,label),values in group_trans(s.get("translations") or []).items():
                groups[(lemma,part,l)].append({"source":source,"label":label or " / ".join(s.get("glosses") or []),"values":values,"known":True})
                count+=1
    print(json.dumps({"source":source,"matched_sense_groups":count},ensure_ascii=False),flush=True)
    return count
def choose(groups,meaning,lang,unique_entry):
    # All unlabelled multi-sense translations are proposals, not automatic matches.
    if not unique_entry or not groups:return None,[], "ambiguous_entry"
    # Duplicate extraction of the same sense and targets must not inflate confidence.
    distinct={}
    for g in groups:
        key=(g["source"],norm(g["label"]),tuple(sorted(norm(v) for v in g["values"])))
        distinct[key]=g
    groups=list(distinct.values())
    def match(a,b):
        a,b=norm(a).strip(" .;:"),norm(b).strip(" .;:")
        return bool(a and b and len(a)>=4 and (a==b or (len(a)>=8 and b.startswith(a+" "))))
    matched=[g for g in groups if g["known"] and match(meaning,g["label"])]
    if matched:chosen_groups=matched;reason="explicit_library_meaning_match"
    elif all(g["known"] for g in groups):chosen_groups=groups;reason="agreement_across_dictionary_senses"
    else:return None,groups,"unresolved_dictionary_sense"
    common=set.intersection(*(set(norm(v) for v in g["values"]) for g in chosen_groups))
    if not common:return None,groups,"multiple_distinct_dictionary_senses"
    # Frequency ranks only equivalent attested terms within the selected sense(s).
    values={v for g in chosen_groups for v in g["values"] if norm(v) in common}
    selected=sorted(values,key=lambda v:(-zipf_frequency(v,lang),len(v),v))[0]
    return selected,chosen_groups,reason
def target_metadata(p,needed):
    index=defaultdict(list)
    for row in records(p):
        lang=row.get("lang_code");word=norm(row.get("word"))
        if (lang,word) not in needed:continue
        real=[s for s in row.get("senses") or [] if useful(s) and s.get("glosses")]
        if not real:continue
        tags=set(row.get("tags") or [])
        if real:tags|=set.intersection(*(set(s.get("tags") or []) for s in real))
        ipa=sorted({x["ipa"] for x in row.get("sounds") or [] if isinstance(x.get("ipa"),str) and x["ipa"]})
        forms=[]
        for f in row.get("forms") or []:
            ft=clean(f.get("form"));ftags=f.get("tags") or []
            if ft and ftags and not set(ftags)&BAD and ft!=row.get("word"):
                forms.append({"text":ft,"tags":sorted(set(ftags))})
        index[(lang,word)].append({"pos":tag(row.get("pos")),"tags":tags,"ipa":ipa,"forms":forms})
    return index
def grammatical_metadata(index,lang,word,part,translation_tags):
    rows=[r for r in index[(lang,norm(word))] if r["pos"]==part]
    out={}
    tags=set(translation_tags)
    if rows:
        tags|=set.intersection(*(r["tags"] for r in rows));out["part_of_speech"]=part
    genders=tags&{"masculine","feminine","neuter"}
    if len(genders)==1:out["gender"]=next(iter(genders))
    numbers=tags&{"singular","plural"}
    if len(numbers)==1:out["number"]=next(iter(numbers))
    if "countable" in tags and "uncountable" not in tags:out["countable"]=True
    if "uncountable" in tags and "countable" not in tags:out["countable"]=False
    ipas=sorted({p for r in rows for p in r["ipa"]})
    if ipas:out["ipa_variants"]=ipas
    if len(ipas)==1:out["ipa"]=ipas[0]
    if rows:
        formsets=[{(x["text"],tuple(x["tags"])) for x in r["forms"]} for r in rows]
        forms=set.intersection(*formsets)
        if forms:out["forms"]=[{"text":t,"tags":list(g)} for t,g in sorted(forms)[:80]]
    if part=="noun" and out.get("countable") is True and out.get("number")!="plural":
        g=out.get("gender")
        if lang in ("fr","es") and g in ("masculine","feminine"):out["article"]=("un" if g=="masculine" else ("une" if lang=="fr" else "una"))
        if lang=="de" and g in ("masculine","feminine","neuter"):out["article"]="eine" if g=="feminine" else "ein"
        if lang=="en" and len(ipas)==1:
            first=ipas[0].strip("/[]ˈˌ ")[:1]
            if first:out["article"]="an" if first in "aeiouæɑɒɔəɛɜɪʊʌɐ" else "a"
    return out
def enrich(src,dest,report,work):
    db=json.loads(src.read_text(encoding="utf-8"));groups=defaultdict(list);meta={};stats=Counter()
    entries=[e for e in db["entries"] if e.get("language")=="ru" and e.get("kind")=="word" and not rejects(e) and pos(e)]
    bykey=Counter((norm(e["lemma"]),pos(e)) for e in entries)
    targets={norm(e["lemma"]) for e in entries}
    ru=work/"ru.jsonl.gz"
    if not ru.exists():download(RU_URL,ru)
    # FreeDict downloads are pinned, authenticated by release SHA-512, and licence-checked.
    errors=[]
    for l in LANGS:
        try:stats["source_groups_"+l]=read_freedict(l,work/("freedict-"+l+".tar.xz"),targets,groups,meta)
        except Exception as exc:
            errors.append({"source":"freedict-"+l,"error":str(exc)});print("SOURCE ERROR",l,str(exc),flush=True)
    stats["source_groups_ruwiktionary"]=add_kaikki(ru,targets,groups,meta)
    needed={(l,norm(v)) for (_,_,l),gs in groups.items() for g in gs for v in g["values"]}
    for e in entries:
        for l,v in (e.get("translations") or {}).items():
            if l in LANGS and isinstance(v,dict) and v.get("text"):needed.add((l,norm(v["text"])))
    native=target_metadata(ru,needed)
    for e in entries:
        lemma=norm(e["lemma"]);part=pos(e)
        translations=e.get("translations") or {};proposals=e.get("translation_candidates") or {}
        if not isinstance(translations,dict) or not isinstance(proposals,dict):continue
        for l in LANGS:
            gs=groups[(lemma,part,l)]
            unknown=groups[(lemma,None,l)]
            existing=translations.get(l)
            if isinstance(existing,dict) and existing.get("text"):
                if existing.get("disputed") or existing.get("status") in ("disputed","rejected"):continue
                # Add independently attested native attributes without changing the existing answer.
                md=grammatical_metadata(native,l,existing["text"],part,set())
                extra={k:v for k,v in md.items() if k not in existing}
                if extra:
                    translations[l]={**existing,**extra,"native_metadata_source":meta["ruwiktionary"]}
                    stats["native_metadata_"+l]+=1
                continue
            if existing is not None:continue
            selected,used,reason=choose(gs,e.get("meaning"),l,bykey[(lemma,part)]==1)
            evidence=defaultdict(lambda:{"sources":set(),"senses":set(),"tags":set()})
            for g in gs+unknown:
                for v,tags in g["values"].items():
                    evidence[v]["sources"].add(g["source"])
                    if g["label"]:evidence[v]["senses"].add(g["label"])
                    evidence[v]["tags"].update(tags)
            if selected:
                sources=sorted({g["source"] for g in used if any(norm(v)==norm(selected) for v in g["values"])})
                ts=[tags for g in used for v,tags in g["values"].items() if norm(v)==norm(selected)]
                agreed=set.intersection(*ts) if ts else set()
                md=grammatical_metadata(native,l,selected,part,agreed)
                translations[l]={"text":selected,**md,"status":"machine_checked","method":reason,"source":"FreeDict/WikDict and/or Russian Wiktionary","sources":[meta[s] for s in sources],"source_pages":["https://ru.wiktionary.org/wiki/"+quote(e["lemma"])],"license":RU_LICENSE if any(meta[s]["license"]==RU_LICENSE for s in sources) else meta[sources[0]]["license"]}
                if md:translations[l]["native_metadata_source"]=meta["ruwiktionary"]
                stats["added_"+l]+=1
            elif evidence:
                old=proposals.get(l)
                if old and (not isinstance(old,dict) or old.get("status") not in (None,"needs_review","suggested","candidate_needs_review")):continue
                choices=[{"text":v,"sources":sorted(x["sources"]),"senses":sorted(x["senses"]),"tags":sorted(x["tags"])} for v,x in sorted(evidence.items(),key=lambda z:(-len(z[1]["sources"]),-zipf_frequency(z[0],l),z[0]))[:25]]
                record={"status":"needs_review","reason":reason if gs else "source_part_of_speech_not_confirmed","candidates":choices,"source":"FreeDict/WikDict and Russian Wiktionary","sources":[meta[s] for s in sorted({s for v in choices for s in v["sources"]})]}
                if old:record["previous_candidates"]=old
                proposals[l]=record;stats["review_"+l]+=1
        if translations:e["translations"]=translations
        if proposals:e["translation_candidates"]=proposals
    # Native data are optional; report real coverage, not just entries with candidates.
    def available(e,l):
        v=(e.get("translations") or {}).get(l)
        return isinstance(v,dict) and bool(v.get("text")) and not v.get("disputed") and v.get("status") not in ("disputed","rejected")
    def coverage(es):
        return {**{l:sum(available(e,l) for e in es) for l in LANGS},"all_four":sum(all(available(e,l) for l in LANGS) for e in es),"entries":len(es)}
    out={"statistics":dict(stats),"coverage":coverage(entries),"pictured_coverage":coverage([e for e in entries if pictured(e)]),"sources":meta,"source_errors":errors}
    report.write_text(json.dumps(out,ensure_ascii=False,indent=2),encoding="utf-8")
    print(json.dumps(out,ensure_ascii=False),flush=True)
    if any(not (stats["source_groups_"+l] or stats["added_"+l] or stats["review_"+l]) for l in LANGS):
        raise RuntimeError("One or more language sources yielded no usable evidence; see report")
    dest.write_text(json.dumps(db,ensure_ascii=False),encoding="utf-8")
def selftest():
    g=lambda label,vs,known=True:{"source":"test","label":label,"values":{v:set() for v in vs},"known":known}
    assert choose([g("animal",["cat"])],None,"en",True)[0]=="cat"
    assert choose([g("animal",["cat"]),g("machine",["jack"])],None,"en",True)[0] is None
    assert choose([g("животное",["cat"]),g("механизм",["jack"])],"животное","en",True)[0]=="cat"
    assert choose([g("",["cat"],False)],None,"en",True)[0] is None
    assert choose([g("animal",["cat"])],None,"en",False)[0] is None
    assert group_trans([{"lang_code":"de","word":"Katze"},{"code":"fr","word":"chat"}])=={("de",""):{"Katze":set()},("fr",""):{"chat":set()}}
    print("Translation source and ambiguity contracts passed")
if __name__=="__main__":
    p=argparse.ArgumentParser();p.add_argument("--self-test",action="store_true");p.add_argument("paths",nargs="*");a=p.parse_args()
    if a.self_test:selftest()
    else:enrich(*map(Path,a.paths))
