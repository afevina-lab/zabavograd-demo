"""Pilot: extract attested riddles into a separate candidate dataset; never edit word modules."""
import collections
import hashlib
import json
import re
import subprocess
import sys
import urllib.parse
import urllib.request
from pathlib import Path
from bs4 import BeautifulSoup

SOURCE = {
    "id": "dal-wikisource-2242965",
    "title": "В. И. Даль. Пословицы русского народа. Загадки",
    "collector": "Владимир Иванович Даль",
    "original_publication": "1862; 1879",
    "url": "https://ru.wikisource.org/w/index.php?oldid=2242965&title=Пословицы_русского_народа_(Даль)/Загадки",
    "attribution": "В. И. Даль; участники русской Викитеки (история редакций по ссылке)",
    "license": "CC BY-SA 4.0",
    "license_url": "https://creativecommons.org/licenses/by-sa/4.0/",
    "rights_basis": "Historical original; Wikisource page license, retained for extracted digital dataset",
    "changes": "Extracted text and explicit answer; trimmed outer whitespace; added metadata and library links.",
}
CATALOGS = [
    {"url":"https://zagadki-otveti.ru/","priority":2,"mode":"discovery_only","rights":"unconfirmed"},
    {"url":"https://riddle.su/","priority":1,"mode":"discovery_only","rights":"unconfirmed"},
    {"url":"https://elib.shpl.ru/ru/nodes/96638-sadovnikov-d-n-zagadki-russkogo-naroda-locale-nil-spb-1876","mode":"future_adapter","rights":"historical_original; digital edition to verify"},
]
def norm(s):
    return re.sub(r"\s+", " ", s.lower().replace("ё","е")).strip()
def textkey(s):
    return re.sub(r"[^а-я0-9]+", "", norm(s))
def extract(html):
    soup=BeautifulSoup(html,"html.parser")
    for el in soup.select("sup, .mw-editsection, .reference, .reflist, .navbox, table, style, script"):
        el.decompose()
    blocks=soup.select("pre, dd, p, li, div.poem")
    last=None
    rows=[]
    seen=set()
    for block in blocks:
        if block.name != "div" and block.find_parent("div",class_="poem"):
            continue
        # <br> indicates a line break; paragraphs with an explicit answer end a riddle.
        for br in block.find_all("br"):
            br.replace_with("\n")
        raw=block.get_text("",strip=False).strip()
        if not raw or raw in seen:
            continue
        seen.add(raw)
        pending=[]
        for line in raw.splitlines():
            line=line.strip()
            if not line:
                continue
            pending.append(line)
            match=re.fullmatch(r"(.+?)\s*\(([^()]+)\)\s*[.!?]?", "\n".join(pending), flags=re.S)
            if not match:
                continue
            body,answer=match.groups()
            pending=[]
            answer=answer.strip().rstrip(".")
            explicit=norm(answer)
            if explicit=="то же":
                if last is None:
                    continue
                answer=last
            else:
                last=answer
            if len(body)<10:
                continue
            rows.append((body.strip(),answer))
        # Unresolved fragments are not carried to the next paragraph.
    return rows

def extract_wikitext(raw):
    # In this specific historical chapter each riddle occupies a line with
    # a parenthesized answer. MediaWiki indentation may render as dd, not pre.
    lines=[]
    for line in raw.splitlines():
        line=line.strip()
        if not line or line.startswith(("{{","}}","[[","==","<!--","<ref","<poem","</poem")):
            continue
        line=re.sub(r"^\s*[:*#;]+\s*", "", line)
        line=re.sub(r"<ref\b[^>]*>.*?</ref>|<ref\b[^>]*/>", "", line)
        line=re.sub(r"\[\[(?:[^|\]]+\|)?([^\]]+)\]\]",r"\1",line)
        line=line.replace("'''","").replace("''","")
        if re.fullmatch(r".+?\s*\([^()]+\)\s*[.!?]?",line) and not any(x in line for x in ("{{","}}","<",">")):
            lines.append(line)
    from html import escape
    return extract("<pre>"+escape("\n".join(lines))+"</pre>")

def selftest():
    rows=extract("<p>Два конца, два кольца<br>А в середке гвоздик (ножницы).</p><p>Маленькая загадка (то же).</p><p>Без ответа.</p>")
    assert rows==[("Два конца, два кольца\nА в середке гвоздик","ножницы"),("Маленькая загадка","ножницы")], rows
    assert extract("<pre>Два конца, два кольца (ножницы).\nМаленькая загадка (то же).</pre>")==[("Два конца, два кольца","ножницы"),("Маленькая загадка","ножницы")]
    assert extract_wikitext("== Загадки ==\n: Два конца, два кольца (ножницы).\n: Маленькая загадка (то же).")==[("Два конца, два кольца","ножницы"),("Маленькая загадка","ножницы")]
    assert textkey("Ёж!")==textkey("еж")
    assert extract("<p>Незнакомый ответ (то же).</p>")==[]
def read_words():
    words={}
    ids=set()
    paths=list(Path("outputs/library-modules/entries/core").glob("*.json"))
    assert paths, "Canonical core modules not found"
    for path in sorted(paths):
        for row in json.loads(path.read_text(encoding="utf-8")):
            f=row["fields"]
            if f.get("language")!="ru" or f.get("kind")!="word" or not f.get("lemma"):
                continue
            if row["id"] in ids:
                raise ValueError("Duplicate word ID "+row["id"])
            ids.add(row["id"])
            words.setdefault(norm(f["lemma"]),[]).append({
                "id":row["id"],"lemma":f["lemma"],"meaning":f.get("meaning"),
                "weight":f.get("selection",{}).get("base_weight"),
                "age_bands":f.get("selection",{}).get("age_bands",{}),
                "part_of_speech":f.get("part_of_speech"),
            })
    return words
def main():
    selftest()
    if "--test" in sys.argv:
        return
    words=read_words()
    params=urllib.parse.urlencode({"action":"parse","oldid":"2242965","prop":"text|wikitext|revid","format":"json","formatversion":"2"})
    req=urllib.request.Request("https://ru.wikisource.org/w/api.php?"+params,headers={"User-Agent":"ZabavogradRiddlesPilot/1.0 (https://github.com/afevina-lab/zabavograd-demo)"})
    with urllib.request.urlopen(req,timeout=45) as response:
        data=json.load(response)["parse"]
    assert data["revid"]==2242965
    assert "Даль" in data["title"] and "Загадки" in data["title"], data["title"]
    rows=extract_wikitext(data["wikitext"])
    if len(rows)<25:
        rows=extract(data["text"])
    if len(rows)<25:
        # Historical page contains line-per-riddle text, including possible
        # definition-list or blockquote rendering; recover only explicit answers.
        soup=BeautifulSoup(data["text"],"html.parser")
        for el in soup.select("sup, .mw-editsection, .reference, .reflist, .navbox, table, style, script"):
            el.decompose()
        for br in soup.find_all("br"):br.replace_with("\n")
        from html import escape
        rows=extract("<pre>"+escape(soup.get_text("\n"))+"</pre>")
    assert len(rows)>=25, f"Unexpected source format: {len(rows)} extracted; title={data['title']}"
    counts=collections.Counter()
    rejects=collections.Counter()
    candidates=[]
    seen=set()
    for body,answer in rows:
        matches=words.get(norm(answer),[])
        if len(matches)!=1:
            rejects["unknown_answer" if not matches else "ambiguous_lemma"]+=1
            continue
        w=matches[0]
        key=textkey(body)
        if not key or key in seen:
            rejects["duplicate"]+=1
            continue
        seen.add(key)
        if re.search(r"(?<![а-я])"+re.escape(norm(answer))+r"(?![а-я])",norm(body)):
            rejects["answer_in_text"]+=1
            continue
        flags=["methodical_quality_unverified"]
        if re.search(r"\b(смерть|кровь|убить|ружье|пуля|пивной|баба|мужик|свинья)\b",norm(body+" "+answer)):
            flags.append("content_review")
        if w["meaning"]:
            flags.append("sense_review")
        n=len(body.split())
        if n>35:
            flags.append("long_text")
        candidates.append({
            "id":"riddle-"+hashlib.sha256((key+"|"+w["id"]).encode()).hexdigest()[:24],
            "word_id":w["id"],"answer":answer,"lemma":w["lemma"],
            "text":body,"source_id":SOURCE["id"],"license":SOURCE["license"],
            "status":"candidate","eligible_for_games":False,
            "form":"unclassified","difficulty":None,
            "quality":{"score":None,"status":"unverified","flags":flags},
            "length":{"words":n,"characters":len(body),"lines":body.count("\n")+1},
            "short_clue_candidate":n<=8,
        })
        counts[w["id"]]+=1
    allwords=[w for variants in words.values() for w in variants]
    eligible=[w for w in allwords if w["part_of_speech"] in ("noun","verb","adjective","numeral","adverb")]
    high=sorted(eligible,key=lambda w:(-(w["weight"] or 0),w["id"]))[:500]
    def coverage(group):
        return {"total":len(group),**{str(n)+"_plus":sum(counts[w["id"]]>=n for w in group) for n in (1,3,5)}}
    report={"commit":subprocess.check_output(["git","rev-parse","HEAD"],text=True).strip(),
            "source":SOURCE["id"],"extracted":len(rows),"candidates":len(candidates),
            "game_eligible":0,"rejection_reasons":dict(rejects),
            "candidate_coverage_all":coverage(eligible),"candidate_coverage_top500":coverage(high),
            "top500_gaps":[{**w,"candidate_count":counts[w["id"]]} for w in high if counts[w["id"]]<3],
            "limitations":["Exact answer matching only; no guessing of senses or rewriting","No semantic/poetry evaluation yet; all entries remain candidates","Top 500 ranked by existing base_weight, pilot definition of frequent words"]}
    output=Path(sys.argv[1] if len(sys.argv)>1 else "outputs/riddle-library")
    output.mkdir(parents=True,exist_ok=True)
    for name,value in [("sources.json",{"sources":[SOURCE],"discovery_catalogs":CATALOGS}),("candidates.json",candidates),("report.json",report)]:
        (output/name).write_text(json.dumps(value,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    (output/"LICENSE-AND-ATTRIBUTION.md").write_text(
        "Extracted riddle dataset: CC BY-SA 4.0 (where applicable); historical original may be public domain.\n\n"+
        SOURCE["title"]+"\n\n"+SOURCE["attribution"]+"\n\n"+SOURCE["url"]+"\n\n"+SOURCE["license_url"]+"\n\n"+SOURCE["changes"]+"\n\nNo modern discovery-catalog text is copied. Candidates are not approved for games.\n",encoding="utf-8")
    assert len({r["id"] for r in candidates})==len(candidates)
    assert all(r["word_id"] in {w["id"] for w in allwords} and not r["eligible_for_games"] for r in candidates)
    print(json.dumps({k:v for k,v in report.items() if k!="top500_gaps"},ensure_ascii=False,indent=2))
if __name__=="__main__":
    main()
