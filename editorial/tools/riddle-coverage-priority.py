"""Coverage-first import. Preserve original historical verses, never copy modern riddles."""
import collections, hashlib, importlib.util, json, re, sys, urllib.request, urllib.robotparser, urllib.error, unicodedata
from pathlib import Path
from bs4 import BeautifulSoup
spec=importlib.util.spec_from_file_location("pilot",Path(__file__).with_name("riddle-pilot.py"))
p=importlib.util.module_from_spec(spec);spec.loader.exec_module(p)
Z={"id":"zilov-zagadki-skladki-1927-1928","title":"Загадки-складки","author":"Лев Николаевич Зилов (1883–1937)","original_publication":"1927–1928","url":"https://antrio.ru/zagadki-skladki/","bibliographic_evidence":["https://fantlab.ru/edition144702","https://ru.wikisource.org/wiki/Автор:Лев_Николаевич_Зилов"],"rights_basis":"Original author died 1937; edition published 1927–1928. Original verse is public domain in Russia and US; modern page layout, illustrations and editorial text excluded.","license":"public_domain_original","changes":"Remove printed numbering and answer from body; retain verse line breaks and original wording; link explicit answer to library."}
UA="ZabavogradRiddles/1.0 (+https://github.com/afevina-lab/zabavograd-demo)"
def get(url):
    with urllib.request.urlopen(urllib.request.Request(url,headers={"User-Agent":UA},),timeout=45) as r:return r.read()
def extract_zilov(html):
    soup=BeautifulSoup(html,"html.parser")
    region=soup.select_one(".entry-content") or soup.select_one("article") or soup.select_one("main")
    if region is None:return []
    for tag in region.select("script,style,nav,header,footer,aside,.ez-toc-container,#ez-toc-container,.toc, .sharedaddy"):tag.decompose()
    for br in region.find_all("br"):br.replace_with("\n")
    # Use block separators so adjacent p elements and headings cannot concatenate.
    lines=[]
    for el in region.find_all(["p","h2","h3","h4","div"]):
        if el.find(["p","h2","h3","h4","div"]):continue
        lines.extend(el.get_text("",strip=False).splitlines())
    if not lines:lines=region.get_text("\n").splitlines()
    result=[];pending=None
    for line in lines:
        line=line.strip()
        if re.match(r"^[IVX]+\.\s",line):pending=None;continue
        m=re.match(r"^\s*(\d{1,2})[.)]\s*(.+)$",line)
        if m:
            pending=[m.group(2)];continue
        if pending is None or not line:continue
        a=re.fullmatch(r"\(([^()]+)\)\s*[.!]?",line)
        if a:
            body="\n".join(pending).strip()
            if 3<=len(body.split())<=60 and re.fullmatch(r"[А-Яа-яЁё -]+",a.group(1)):
                result.append((body,a.group(1).strip()))
            pending=None;continue
        if len(pending)>18 or line.startswith(("Опубликовано","Метки:","Рубрики:")):pending=None;continue
        pending.append(line)
    return result
BLOCK={"ружье","выстрел","пуля","винтовка","пистолет","бомба","оружие","патрон","порох","граната","пушка","автомат","смерть","гроб","могила","яд","убийство"}
BAD=re.compile(r"\b(?:смерт[ьи]|убь[её]т|убит[ьо]|убийств\w*|кров[ьи]|ружь\w*|пул[яиеюь]|винтовк\w*|пистолет\w*|бомб\w*|порох\w*|пьян\w*)\b",re.I)
def selftest():
    assert extract_zilov("<article><div class='entry-content'><h3>I. Тема</h3><p>1. Маленький,<br>беленький.<br>(Заяц)</p><p>2. Серый,<br>быстрый.<br>(Волк)</p></div></article>")==[("Маленький,\nбеленький.","Заяц"),("Серый,\nбыстрый.","Волк")]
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
    try:policy.parse(get("https://antrio.ru/robots.txt").decode("utf-8",errors="replace").splitlines())
    except urllib.error.HTTPError as e:
        if e.code!=404:raise
        policy.parse([])
    assert policy.can_fetch(UA,Z["url"]),"Source robots disallows retrieval"
    rows=extract_zilov(get(Z["url"]))
    assert len(rows)>=40,f"Unexpected Zilov structure: {len(rows)} extracted"
    rejects=collections.Counter();groups=collections.defaultdict(list);seen=set()
    for body,answer in rows:
        key=p.norm(answer)
        # Explicit plural aliases and two contextual answers grounded in named source sections.
        aliases={"пчелы":"пчела","муравьи":"муравей","огурцы":"огурец"}
        matches=idx.get(aliases.get(key,key),[])
        if len(matches)!=1:
            rejects["unknown_or_ambiguous_answer"]+=1;continue
        w=matches[0];textkey=p.textkey(body)
        if not textkey:continue
        existing.append({"id":"riddle-"+hashlib.sha256((textkey+"|"+w["id"]).encode()).hexdigest()[:24],"word_id":w["id"],"lemma":w["lemma"],"answer":answer,"text":body,"source_id":Z["id"],"license":Z["license"],"form":"verse","difficulty":None,"status":"candidate","eligible_for_games":False,"quality":{"score":None,"status":"unverified","flags":["methodical_quality_unverified"]},"length":{"words":len(body.split()),"characters":len(body),"lines":body.count("\n")+1},"short_clue_candidate":len(body.split())<=8})
    for r in existing:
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
    assert result and any(r["source_id"]==Z["id"] for r in result),"No new Zilov candidates"
    assert all(count[x]<=5 for x in count)
    sources["sources"]=[s for s in sources["sources"] if s["id"]!=Z["id"]]+[Z]
    report={"zilov_extracted":len(rows),"retained_candidates":len(result),"covered_words":len(count),"verse_candidates":sum(r["form"]=="verse" for r in result),"priority500_coverage":coverage(high),"all_coverage":coverage(data),"per_source":dict(collections.Counter(r["source_id"] for r in result)),"rejections":dict(rejects),"limits":limits,"mill_limit":1,"game_eligible":0,"priority_definition":"Concrete noun categories, verified age bands and existing base weight; 500 targets. No new age scores.","limitations":["No methodical evaluation yet; candidates only","No modern Riddle.su texts copied","Historical collection may use archaic language or unverified facts"]}
    for name,value in [("candidates.json",result),("sources.json",sources),("coverage-priority-report.json",report),("priority-gaps.json",[{"word_id":w["id"],"lemma":w["lemma"],"weight":w["weight"],"candidate_count":count[w["id"]]} for w in sorted((data[x] for x in high),key=child_rank,reverse=True) if count[w["id"]]<3])]:
        (out/name).write_text(json.dumps(value,ensure_ascii=False,indent=2)+"\n")
    with (out/"LICENSE-AND-ATTRIBUTION.md").open("a",encoding="utf-8") as f:f.write("\n\nЛ. Н. Зилов, Загадки-складки (1927–1928). Original text: public domain; transcription source "+Z["url"]+". No modern layout or illustrations reused.\n")
    print(json.dumps(report,ensure_ascii=False,indent=2))
if __name__=="__main__":main()
