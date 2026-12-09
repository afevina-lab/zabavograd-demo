"""Coverage-first import. Preserve original historical verses, never copy modern riddles."""
import collections, hashlib, importlib.util, json, re, sys, urllib.request, urllib.robotparser, urllib.error, unicodedata
from pathlib import Path
from bs4 import BeautifulSoup
spec=importlib.util.spec_from_file_location("pilot",Path(__file__).with_name("riddle-pilot.py"))
p=importlib.util.module_from_spec(spec);spec.loader.exec_module(p)
Z={"id":"naukino-folklore-19c","title":"Наукино — народные загадки с отгадками","url":"https://naukino.ru/zagadki/","rights_basis":"Site explicitly identifies its riddle texts as nineteenth-century folk riddles from Dal (1862) and Sadovnikov (1876), not twentieth-century authored works. Only original folk text and answer used, never site-authored explanations, teaching materials or page design. Historical-source attribution retained; individual origin and suitability remain candidate review items.","license":"public_domain_folklore_original","changes":"Extract original text and explicit answer only; normalize outer whitespace, preserve verse lines. Select by Zabavograd vocabulary coverage, not source ordering."}
UA="ZabavogradRiddles/1.0 (+https://github.com/afevina-lab/zabavograd-demo)"
import urllib.parse,time
def get(url):
    with urllib.request.urlopen(urllib.request.Request(url,headers={"User-Agent":UA}),timeout=45) as r:
        if urllib.parse.urlsplit(r.geturl()).hostname!="naukino.ru":raise ValueError("Unexpected source host")
        return r.read()
def clean(s):
    return re.sub(r"\s+"," ",s).strip()
def extract_electronic(html):
    soup=BeautifulSoup(html,"html.parser")
    for node in soup.select("script,style,nav,header,footer,aside"):node.decompose()
    rows=[]
    for el in soup.find_all(["li","article","section","div"]):
        # Find the smallest card with its own answer and input, never a whole list.
        if not el.find("input"):continue
        if not re.search(r"Отгадка\s*:",el.get_text(" ",strip=True)):continue
        if any(child.find("input") and re.search(r"Отгадка\s*:",child.get_text(" ",strip=True)) for child in el.find_all(["li","article","section","div"],recursive=False)):continue
        answers=re.findall(r"Отгадка\s*:\s*([А-Яа-яЁё-]+(?: [А-Яа-яЁё-]+){0,2})(?=\s*(?:\n|$))",el.get_text("\n",strip=True))
        if len(answers)!=1:
            # Often answer label and answer link are separate DOM nodes.
            a=el.find(string=re.compile(r"^\s*Отгадка\s*:"))
            if not a:continue
            for parent in [a.parent,a.parent.parent]:
                answer=re.fullmatch(r"Отгадка\s*:\s*([А-Яа-яЁё-]+(?: [А-Яа-яЁё-]+){0,2})",clean(parent.get_text(" ",strip=True)))
                if answer:answers=[answer.group(1)];break
        if len(answers)!=1:continue
        before=[]
        for n in el.descendants:
            if getattr(n,"name",None) in ("input","button","details"):break
            if getattr(n,"name",None)=="br":before.append("\n")
            elif isinstance(n,str) and n.strip():before.append(n.strip())
        body="\n".join(x for x in before if x!="\n").strip()
        body=re.sub(r"^\s*\d{1,3}[.)]?\s*","",body).strip()
        if 3<=len(body.split())<=55 and not re.search(r"Показать отгадку|Отгадка:|Проверь себя|Впиши отгадку",body,re.I):
            rows.append((body,answers[0]))
    return list(dict.fromkeys(rows))
def electronic_pages(index_html):
    soup=BeautifulSoup(index_html,"html.parser")
    paths={}
    for a in soup.select("a[href]"):
        label=clean(a.get_text(" ",strip=True))
        url=urllib.parse.urljoin(Z["url"],a["href"])
        u=urllib.parse.urlsplit(url)
        if u.scheme=="https" and u.hostname=="naukino.ru" and re.fullmatch(r"/zagadki/[a-z0-9-]+/",u.path) and re.match(r"Загадки про ",label,re.I) and re.search(r"\d+\s+загад",label):
            paths[url]=label
    return sorted(paths)[:7]
BLOCK={"ружье","выстрел","пуля","винтовка","пистолет","бомба","оружие","патрон","порох","граната","пушка","автомат","смерть","гроб","могила","яд","убийство"}
BAD=re.compile(r"\b(?:смерт[ьи]|убь[её]т|убит[ьо]|убийств\w*|кров[ьи]|ружь\w*|пул[яиеюь]|винтовк\w*|пистолет\w*|бомб\w*|порох\w*|пьян\w*)\b",re.I)
def selftest():
    assert extract_electronic('<li><span>1.</span><p>Маленький белый зверёк.</p><input><button>Проверить</button><details><p>Отгадка: <a>заяц</a></p></details></li>')==[("Маленький белый зверёк.","заяц")]
    assert BAD.search("Кто его убьет")
def words():
    data={}
    for path in sorted(Path("outputs/library-modules/entries/core").glob("*.json")):
        for row in json.loads(path.read_text()):
            f=row["fields"]
            if f.get("kind")!="word" or f.get("language")!="ru" or not f.get("lemma") or f.get("same_lexical_meaning_as"):continue
            s=f.get("selection",{});fam=s.get("familiarity",{})
            bands=fam.get("age_bands",{})
            data[row["id"]]={"id":row["id"],"lemma":f["lemma"],"meaning":f.get("meaning"),"weight":s.get("base_weight") or 0,"age_bands":bands,"pos":f.get("part_of_speech"),"categories":[c["path"] for c in f.get("categories",[])],"imageability":(f.get("imageability") or {}).get("level")}
    return data
def child_rank(w):
    # Concrete early vocabulary before frequency alone; age data is not invented.
    a=w["age_bands"];c=w["categories"]
    concrete=w["pos"]=="noun" and any(x.split("/")[0] in {"Животный мир","Растительный мир и грибы","Еда и напитки","Дом и быт","Человек","Игры, творчество и увлечения","Природа и окружающий мир","Общество и окружающая среда"} for x in c)
    return (int(concrete),int(a.get("up_to_7_years",False)),int(a.get("up_to_5_years",False)),w["weight"])
def main():
    selftest()
    if "--test" in sys.argv:return
    out=Path(sys.argv[1]);data=words();assert data
    idx=collections.defaultdict(list)
    for w in data.values():idx[p.norm(w["lemma"])].append(w)
    eligible=[w for w in data.values() if p.norm(w["lemma"]) not in BLOCK and w["pos"] in {"noun","verb","adjective","numeral","adverb"}]
    high={w["id"] for w in sorted(eligible,key=lambda w:(child_rank(w),w["id"]),reverse=True)[:500]}
    existing=json.loads((out/"candidates.json").read_text())
    sources=json.loads((out/"sources.json").read_text())
    policy=urllib.robotparser.RobotFileParser()
    try:policy.parse(get("https://naukino.ru/robots.txt").decode("utf-8",errors="replace").splitlines())
    except urllib.error.HTTPError as e:
        if e.code!=404:raise
        policy.parse([])
    assert policy.can_fetch(UA,Z["url"]),"Index disallowed by robots"
    index_html=get(Z["url"])
    index_text=BeautifulSoup(index_html,"html.parser").get_text(" ",strip=True)
    assert "Садовникова" in index_text and "1862" in index_text and "1876" in index_text,"Missing historical attribution"
    pages=electronic_pages(index_html)
    assert pages,"No thematic pages"
    rows=[];page_stats=[]
    for url in pages:
        if not policy.can_fetch(UA,url):continue
        try:
            raw=get(url)
            text=BeautifulSoup(raw,"html.parser").get_text(" ",strip=True)
            if not ("Садовникова" in text and "1862" in text and "1876" in text):continue
            extracted=extract_electronic(raw)
            page_stats.append({"url":url,"extracted":len(extracted)})
            rows.extend((body,answer,url) for body,answer in extracted)
        except (OSError,ValueError) as e:
            page_stats.append({"url":url,"error":str(e)})
            if isinstance(e,urllib.error.HTTPError) and e.code in (403,429):break
        time.sleep(max(2,policy.crawl_delay(UA) or policy.crawl_delay("*") or 0))
    assert len(rows)>=5,f"Unexpected electronic structure: {len(rows)} extracted; {page_stats}"
    rejects=collections.Counter();groups=collections.defaultdict(list);seen=set()
    for body,answer,url in rows:
        key=p.norm(answer)
        # Explicit plural aliases and two contextual answers grounded in named source sections.
        aliases={"пчелы":"пчела","муравьи":"муравей","огурцы":"огурец"}
        matches=idx.get(aliases.get(key,key),[])
        if len(matches)!=1:
            rejects["unknown_or_ambiguous_answer"]+=1;continue
        w=matches[0];textkey=p.textkey(body)
        if not textkey:continue
        existing.append({"id":"riddle-"+hashlib.sha256((textkey+"|"+w["id"]).encode()).hexdigest()[:24],"word_id":w["id"],"lemma":w["lemma"],"answer":answer,"text":body,"source_id":Z["id"],"source_url":url,"license":Z["license"],"form":"verse" if body.count("\n")>=1 else "unclassified","difficulty":None,"status":"candidate","eligible_for_games":False,"quality":{"score":None,"status":"unverified","flags":["methodical_quality_unverified"]},"length":{"words":len(body.split()),"characters":len(body),"lines":body.count("\n")+1},"short_clue_candidate":len(body.split())<=8})
    for r in existing:
        if r["source_id"].startswith("zilov-"):continue
        w=data.get(r["word_id"])
        if not w:rejects["missing_id"]+=1;continue
        if p.norm(w["lemma"]) in BLOCK or BAD.search(r["text"]):rejects["content_excluded"]+=1;continue
        # Old Dal entry "морда" in the sense of a fishing trap is not the animal face.
        if r["source_id"].startswith("dal-") and p.norm(w["lemma"])=="морда":rejects["wrong_historical_sense"]+=1;continue
        if re.search(r"(?<![а-я])"+re.escape(p.norm(r["answer"]))+r"(?![а-я])",p.norm(r["text"])):rejects["answer_in_text"]+=1;continue
        k=(r["word_id"],p.textkey(r["text"]))
        if k in seen:rejects["duplicate"]+=1;continue
        seen.add(k)
        r["eligible_for_games"]=False
        r["priority"]="high" if w["id"] in high else "ordinary" if w["weight"]>=60 else "low"
        groups[w["id"]].append(r)
    result=[];limits={"high":5,"ordinary":3,"low":1}
    for wid,rs in groups.items():
        w=data[wid]
        cap=1 if p.norm(w["lemma"])=="мельница" else limits[rs[0]["priority"]]
        # No fictitious quality scores; prefer preserved verse and readable length.
        rs.sort(key=lambda r:(r["form"]!="verse",abs(r["length"]["words"]-12),r["id"]))
        result.extend(rs[:cap]);rejects["over_quota"]+=max(0,len(rs)-cap)
    result.sort(key=lambda r:(r["word_id"] not in high,-data[r["word_id"]]["weight"],r["id"]))
    count=collections.Counter(r["word_id"] for r in result)
    coverage=lambda ids:{str(n)+"_plus":sum(count[x]>=n for x in ids) for n in (1,3,5)}
    assert result and any(r["source_id"]==Z["id"] for r in result),"No new electronic candidates"
    assert all(count[x]<=5 for x in count)
    sources["sources"]=[s for s in sources["sources"] if s["id"]!=Z["id"]]+[Z]
    report={"electronic_extracted":len(rows),"pages":page_stats,"retained_candidates":len(result),"covered_words":len(count),"verse_candidates":sum(r["form"]=="verse" for r in result),"priority500_coverage":coverage(high),"all_coverage":coverage(data),"per_source":dict(collections.Counter(r["source_id"] for r in result)),"rejections":dict(rejects),"limits":limits,"mill_limit":1,"game_eligible":0,"priority_definition":"Concrete noun categories, verified age bands and existing base weight; 500 targets. No new age scores.","limitations":["No methodical evaluation yet; candidates only","No modern Riddle.su texts copied","Historical collection may use archaic language or unverified facts"]}
    for name,value in [("candidates.json",result),("sources.json",sources),("coverage-priority-report.json",report),("priority-gaps.json",[{"word_id":w["id"],"lemma":w["lemma"],"weight":w["weight"],"candidate_count":count[w["id"]]} for w in sorted((data[x] for x in high),key=child_rank,reverse=True) if count[w["id"]]<3])]:
        (out/name).write_text(json.dumps(value,ensure_ascii=False,indent=2)+"\n")
    with (out/"LICENSE-AND-ATTRIBUTION.md").open("a",encoding="utf-8") as f:f.write("\n\nNineteenth-century folklore (Dal 1862 / Sadovnikov 1876), electronic transcription: "+Z["url"]+". Only original text and explicit answer; no modern explanations or design reused.\n")
    print(json.dumps(report,ensure_ascii=False,indent=2))
if __name__=="__main__":main()
