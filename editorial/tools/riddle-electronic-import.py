"""Owner-approved candidate import. No automatic game publication.
The project owner explicitly authorized copying and saving source texts. Record that assertion, not an independently verified license; never auto-publish to games.
Fetch only public answer pages allowed by robots; no images or explanations.
"""
import collections,hashlib,importlib.util,json,re,sys,time,urllib.parse,urllib.request,urllib.robotparser,urllib.error
from pathlib import Path
from bs4 import BeautifulSoup,Tag,NavigableString
def load(name,file):
    s=importlib.util.spec_from_file_location(name,Path(__file__).with_name(file))
    m=importlib.util.module_from_spec(s);s.loader.exec_module(m);return m
p=load("pilot","riddle-pilot.py")
d=load("discovery","riddle-su-discovery.py")
UA="ZabavogradRiddles/1.0 (+https://github.com/afevina-lab/zabavograd-demo)"
R="riddle.su"; Z="zagadki-otveti.ru"
BLOCK=set("ружье выстрел пуля винтовка пистолет бомба оружие патрон порох граната пушка автомат смерть гроб могила яд убийство".split())
BAD=re.compile(r"\b(?:смерт[ьи]|убийств\w*|кров[ьи]|ружь\w*|пул[яиеюь]|винтовк\w*|пистолет\w*|бомб\w*|порох\w*|пьян\w*)\b",re.I)
SOURCES={
 R:{"id":"riddle-su-owner-authorized","url":"https://riddle.su/answers.html","rights_basis":"Project owner explicitly confirmed copying is permitted on 2026-12-09; underlying rights or license not independently verified","license":None,"status":"owner_asserted_permission_unverified"},
 Z:{"id":"zagadki-otveti-owner-authorized","url":"https://zagadki-otveti.ru/","terms":"https://zagadki-otveti.ru/polzovatelskoe-soglashenie/","rights_basis":"Project owner explicitly confirmed copying is permitted on 2026-12-09; site describes materials as folklore in section 2.1, but also lists authored works. Individual rights and database rights not independently verified.","license":None,"status":"owner_asserted_permission_unverified"}
}
def norm(s):return p.norm(s)
def clean(s):return re.sub(r"\s+"," ",s).strip()
def key(s):return p.textkey(s)
def body_text(el):
    q=BeautifulSoup(str(el),"html.parser")
    for x in q.select("script,style,button,input,img,svg,nav,footer,header"):x.decompose()
    for br in q.find_all("br"):br.replace_with("\n")
    return "\n".join(clean(l) for l in q.get_text("\n",strip=False).splitlines() if clean(l))
def valid(body,answer):
    n=len(body.split())
    if re.match(r"^\s*(?:загадки|разделы|категории|главная|содержание)(?:\s|$)",body,re.I):return False
    if re.search(r"(?im)^\s*(?:\*|примечание\s*:|пояснение\s*:|автор\s*:)",body):return False
    return 3<=n<=65 and bool(re.search("[а-яА-ЯёЁ]",body)) and not re.search(r"загадк[аиу] #|узнать отгадку|ответ на загадку|загадки про|поставили.*лайк|https?://|смысл загадки|пояснение|поделиться|напечатать|авторские загадки",body,re.I) and not re.search(r"(?<![а-я])"+re.escape(norm(answer))+r"(?![а-я])",norm(body)) and not BAD.search(body)
def riddle_rows(html,answer):
    soup=BeautifulSoup(html,"html.parser")
    for el in soup.select("script,style,nav,header,footer,aside"):el.decompose()
    found=[]
    for s in soup.find_all(string=lambda x:isinstance(x,str) and norm(x)==norm(answer)):
        el=s.parent
        # Start from the answer label, climb only if necessary. Text preceding
        # the label is the riddle; don't pull a whole page or navigation.
        for a in [el,*list(el.parents)[:5]]:
            if not isinstance(a,Tag) or a.name in ("body","html"):break
            seq=body_text(a).splitlines()
            if not seq or sum(norm(x)==norm(answer) for x in seq)!=1:continue
            i=next(i for i,x in enumerate(seq) if norm(x)==norm(answer))
            body="\n".join(seq[:i]).strip()
            if valid(body,answer):
                found.append((body,None,None));break
            # Some pages separate the answer into an immediately following node.
            prev=a.find_previous_sibling()
            if prev and prev.name in ("p","div","blockquote"):
                body=body_text(prev)
                if valid(body,answer):found.append((body,None,None));break
    return list(dict.fromkeys(found))
def zag_index(html,words):
    soup=BeautifulSoup(html,"html.parser"); out={}
    for a in soup.select("a[href]"):
        label=norm(a.get_text(" ",strip=True))
        u=urllib.parse.urlsplit(urllib.parse.urljoin(SOURCES[Z]["url"],a["href"]))
        if label not in words or len(words[label])!=1 or u.hostname!=Z or u.scheme!="https":continue
        if not re.fullmatch(r"/[a-z0-9-]+/[a-z0-9-]+/",u.path) or "avtorsk" in u.path:continue
        out[words[label][0]["id"]]=(urllib.parse.urlunsplit((u.scheme,u.netloc,u.path,"","")),words[label][0])
    return out
def zag_rows(html,answer,page):
    soup=BeautifulSoup(html,"html.parser");out=[]
    for a in soup.find_all("a",href=True):
        m=re.fullmatch(r"Загадка\s*#\s*(\d+)",a.get_text(" ",strip=True),re.I)
        if not m:continue
        for el in list(a.parents)[:8]:
            if el.name in ("body","html"):break
            t=el.get_text(" ",strip=True)
            if not re.search("Ответ на загадку",t,re.I):continue
            ids=set(re.findall(r"Загадка\s*#\s*(\d+)",t,re.I))
            if ids!={m.group(1)}:break
            # Require an explicit answer or a category anchor identical to the
            # answer on this exact answer page. Exclude named authors.
            category=any(norm(x.get_text(" ",strip=True))==norm(answer) and urllib.parse.urljoin(page,x.get("href","")).rstrip("/")==page.rstrip("/") for x in el.select("a[href]"))
            explicit=bool(re.search(r"Ответ на загадку:\s*"+re.escape(answer)+r"\b",t,re.I))
            if not(category or explicit):continue
            if re.search(r"\b(?:автор|авторские загадки)\s*:",t,re.I):break
            lines=body_text(el).splitlines()
            starts=[i for i,l in enumerate(lines) if re.fullmatch(r"Загадка\s*#\s*"+m.group(1),l,re.I)]
            if len(starts)!=1:break
            body=[]
            for l in lines[starts[0]+1:]:
                if re.search(r"Узнать отгадку|Ответ на загадку|Смысл загадки",l,re.I):break
                body.append(l)
            text="\n".join(body).strip()
            u=urllib.parse.urljoin(page,a["href"])
            if valid(text,answer) and urllib.parse.urlsplit(u).hostname==Z:out.append((text,u,m.group(1)))
            break
    return list(dict.fromkeys(out))
def selftest():
    assert not valid("Загадки\nРастительный мир\nГрибы","гриб")
    assert riddle_rows("<main><div><p>Круглый рыжий предмет.<br>Лежит в корзине.</p><span>мандарин</span></div></main>","мандарин")==[("Круглый рыжий предмет.\nЛежит в корзине.",None,None)]
    assert zag_rows('<article><a href="/eda/yabloko/">яблоко</a><a href="/riddle-test/">Загадка # 123</a><p>С ветки упал предмет.<br>Красный и круглый.</p><a href="/riddle-test/">Узнать отгадку</a><p>Ответ на загадку:</p></article>',"яблоко","https://zagadki-otveti.ru/eda/yabloko/")==[("С ветки упал предмет.\nКрасный и круглый.","https://zagadki-otveti.ru/riddle-test/","123")]
def get(url,host):
    assert urllib.parse.urlsplit(url).hostname==host
    with urllib.request.urlopen(urllib.request.Request(url,headers={"User-Agent":UA}),timeout=25) as r:
        if urllib.parse.urlsplit(r.geturl()).hostname!=host:raise ValueError("Unexpected redirect")
        return r.read()
def policy(host):
    rp=urllib.robotparser.RobotFileParser()
    try:rp.parse(get("https://"+host+"/robots.txt",host).decode("utf-8",errors="replace").splitlines())
    except urllib.error.HTTPError as e:
        if e.code!=404:raise
        rp.parse([])
    return rp
def fetch(url,host,rp):
    if not rp.can_fetch(UA,url):raise ValueError("Disallowed by robots")
    return get(url,host)
def main():
    selftest()
    mera=load("mera_riddles","riddle-mera-public.py");mera.selftest()
    if "--test" in sys.argv:return
    out=Path(sys.argv[1]);out.mkdir(parents=True,exist_ok=True)
    words=p.read_words(); byid={w["id"]:w for ws in words.values() for w in ws}
    # Prefer concrete, familiar child nouns with ordinary lexical categories.
    cats={}
    active_ids=set()
    for f in Path("outputs/library-modules/entries/core").glob("*.json"):
        for row in json.loads(f.read_text()):
            fields=row["fields"]
            cats[row["id"]]=fields.get("categories",[])
            if fields.get("language")=="ru" and fields.get("kind")=="word" and not fields.get("same_lexical_meaning_as") and not (fields.get("editorial") or {}).get("disputed"):
                active_ids.add(row["id"])
    illustrated=set()
    for f in Path("outputs/library-modules/entries/illustrations").glob("*.json"):
        for row in json.loads(f.read_text()):
            if any(v.get("src") for sense in row["fields"].get("illustrations",{}).get("senses",[]) for v in sense.get("variants",[])):
                illustrated.add(row["id"])
    priority_groups=[("Человек/Одежда, обувь и аксессуары","Человек/Профессии","Человек/Люди","Человек/Части тела"),("Дом и быт","Игры, творчество и увлечения/Игрушки"),("Еда и напитки","Растительный мир и грибы"),("Общество и окружающая среда","Время и календарь","Природа и окружающий мир"),("Животный мир","Игры, творчество и увлечения")]
    def gap_priority(w):
        paths=[c.get("path","") for c in cats.get(w["id"],[]) if c.get("default_selection",True) and c.get("typicality") not in ("excluded","exclude")]
        for i,group in enumerate(priority_groups):
            if any(p==g or p.startswith(g+"/") for p in paths for g in group):return len(priority_groups)-i
        return 0
    def rank(w):
        concrete=w["part_of_speech"]=="noun" and any(c.get("default_selection") and c.get("path","").split("/")[0] in {"Животный мир","Растительный мир и грибы","Еда и напитки","Дом и быт","Человек","Игры, творчество и увлечения","Природа и окружающий мир","Общество и окружающая среда"} for c in cats.get(w["id"],[]))
        return (int(w["id"] in illustrated),int(concrete),gap_priority(w),w["weight"] or 0)
    high={w["id"] for w in sorted(byid.values(),key=rank,reverse=True)[:500]}
    def cap(w):
        if norm(w["lemma"]) in BLOCK:return 0
        if norm(w["lemma"])=="мельница":return 1
        return 10 if w["id"] in illustrated or w["id"] in high else 5 if gap_priority(w)>0 or (w["weight"] or 0)>=60 else 2
    old=json.loads((out/"candidates.json").read_text())
    previous=json.loads((out/"electronic-import-report.json").read_text()) if (out/"electronic-import-report.json").exists() else {}
    previous_index=json.loads((out/"electronic-candidates-index.json").read_text()) if (out/"electronic-candidates-index.json").exists() else []
    saved_electronic=sum(r.get("rights_status")=="owner_asserted_permission_unverified" for r in old)
    recovering=bool(previous_index) and not saved_electronic
    # Continue with wider coverage while retaining all previously reviewed and pending records.
    batch_size=180
    refill_size=140
    groups=collections.defaultdict(list);seen=set();stat=collections.Counter()
    seen_texts=collections.defaultdict(list)
    lemma_counts=collections.Counter()
    rejected_path=out/"rejected-riddles.json"
    rejected_records=json.loads(rejected_path.read_text()) if rejected_path.exists() else []
    rejected_hashes={r["normalized_text_sha256"] for r in rejected_records}
    rejected_ids={r["id"] for r in rejected_records}
    if rejected_records:
        assert len(rejected_ids)>=295, "Human exclusion list incomplete"
    # Compare against the original reviewed snapshot for nearly identical rewrites.
    import difflib,subprocess
    rejected_texts=[]
    covered_rejects=set()
    for review_file in sorted(Path("editorial/reviews").glob("riddle-decisions-*.json")):
        packet=json.loads(review_file.read_text())
        commit=packet["source_commit"]
        path="outputs/riddle-library/candidates.json"
        assert subprocess.check_output(["git","rev-parse",commit+":"+path],text=True).strip()==packet["source_blob_sha"]
        snapshot=json.loads(subprocess.check_output(["git","show",commit+":"+path]))
        for r in snapshot:
            if r["id"] in rejected_ids:
                covered_rejects.add(r["id"])
                rejected_texts.append(key(r["text"]))
    assert covered_rejects==rejected_ids, "Not all excluded texts recovered from reviewed snapshots"
    def near_match(k,other):
        if min(len(k),len(other))<25 or min(len(k),len(other))/max(len(k),len(other))<.88:return False
        matcher=difflib.SequenceMatcher(None,k,other,autojunk=False)
        return matcher.quick_ratio()>=.92 and matcher.ratio()>=.92
    def rejected_match(k):
        if hashlib.sha256(k.encode()).hexdigest() in rejected_hashes:return "human_rejected_text"
        for oldkey in rejected_texts:
            if near_match(k,oldkey):return "near_human_rejected_text"
        return None
    # New material: four short lines and a meaningful final completion are
    # preferences, not proof of rhyme or methodical suitability.
    def preference(text):
        n=len(text.split());lines=text.count("\n")+1
        return (lines==1,not 3<=lines<=5,not bool(re.search(r"(?:…|\.{3})\s*$",text)),abs(n-14),abs(lines-4),key(text))
    def put(row):
        w=byid.get(row["word_id"])
        if not w or not cap(w) or BAD.search(row["text"]):stat["excluded"]+=1;return
        if row["source_id"].startswith("dal-") and norm(w["lemma"])=="морда":stat["excluded"]+=1;return
        k=key(row["text"])
        if row["id"] in rejected_ids:stat["human_rejected_id"]+=1;return
        if row.get("status")!="accepted":
            reason=rejected_match(k)
            if reason:stat[reason]+=1;return
        if k in seen:stat["duplicate"]+=1;return
        label=norm(w["lemma"])
        if row.get("status")!="accepted" and any(near_match(k,x) for x in seen_texts[label]):stat["near_existing_duplicate"]+=1;return
        if lemma_counts[label]>=10:stat["lemma_hard_cap"]+=1;return
        seen.add(k);seen_texts[label].append(k);groups[w["id"]].append(row);lemma_counts[label]+=1
    for row in old:
        # Preserve the previously exported 33 pending riddles as well as approved ones.
        k=key(row["text"]); assert row["id"] not in rejected_ids
        seen.add(k);seen_texts[norm(row["lemma"])].append(k);groups[row["word_id"]].append(row);lemma_counts[norm(row["lemma"])]+=1
    report={"sources":{},"candidate_rights_status":"owner_asserted_permission_unverified","published_to_games":0}
    for host in (R,Z):
        info={"pages_checked":0,"pages_with_extracted_rows":0,"parsed":0,"candidate_words":[],"errors":[],"processed_word_ids":[],"recovery_pages":0,"refilled_word_ids":[],"refill_pages":0}
        report["sources"][host]=info
        try:
            rp=policy(host)
            raw=fetch(SOURCES[host]["url"],host,rp)
            if host==R:
                index={}
                for label,urls in d.links(raw).items():
                    if len(urls)==1 and len(words.get(label,[]))==1:
                        w=words[label][0];index[w["id"]]=(next(iter(urls)),w)
            else:index=zag_index(raw,words)
            info["indexed_words"]=len(index)
            prior=previous.get("sources",{}).get(host,{})
            prior_words=set(prior.get("candidate_words",[]))
            visited=set(prior.get("processed_word_ids",[]))
            candidates=sorted((x for x in index.values() if x[1]["id"] in active_ids and cap(x[1])>len(groups[x[1]["id"]]) and len(groups[x[1]["id"]])<5 and x[1]["part_of_speech"] in ("noun","adjective","verb","numeral")),key=lambda x:(int(x[1]["id"] in illustrated),len(groups[x[1]["id"]])==0,len(groups[x[1]["id"]])<3,gap_priority(x[1]),x[1]["weight"] or 0,-len(groups[x[1]["id"]]),x[1]["id"]),reverse=True)
            recover=[x for x in candidates if recovering and x[1]["lemma"] in prior_words]
            refill_done=set(prior.get("expanded_refilled_word_ids",[]))
            additional=[x for x in candidates if x[1]["id"] not in visited and x[1]["lemma"] not in prior_words][:batch_size]
            refill=[x for x in candidates if x[1]["id"] in visited and x[1]["id"] not in refill_done][:refill_size]
            selected=recover+additional+refill
            refill_ids={w["id"] for _,w in refill}
            info["recovery_pages"]=len(recover)
            info["refill_pages"]=len(refill)
            info["refilled_word_ids"]=sorted(set(prior.get("refilled_word_ids",[])))
            info["expanded_refilled_word_ids"]=sorted(refill_done)
            info["processed_word_ids"]=sorted(visited)
            for url,w in selected:
                try:
                    data=fetch(url,host,rp);info["pages_checked"]+=1
                    if w["id"] not in info["processed_word_ids"]:info["processed_word_ids"].append(w["id"])
                    if w["id"] in refill_ids:
                        if w["id"] not in info["refilled_word_ids"]:info["refilled_word_ids"].append(w["id"])
                        info["expanded_refilled_word_ids"].append(w["id"])
                    rows=riddle_rows(data,w["lemma"]) if host==R else zag_rows(data,w["lemma"],url)
                    info["parsed"]+=len(rows)
                    if rows:info["pages_with_extracted_rows"]+=1;info["candidate_words"].append(w["lemma"])
                    # Prefer multi-line verse candidates and concise texts before the quota.
                    rows.sort(key=lambda x:preference(x[0]))
                    target=min(cap(w),5)
                    for text,detail,sourceid in rows:
                        if len(groups[w["id"]])>=target or lemma_counts[norm(w["lemma"])]>=10:break
                        put({"id":"riddle-"+hashlib.sha256((key(text)+"|"+w["id"]).encode()).hexdigest()[:24],"word_id":w["id"],"lemma":w["lemma"],"answer":w["lemma"],"text":text,"source_id":SOURCES[host]["id"],"source_url":detail or url,"source_record_id":sourceid,"license":None,"rights_status":"owner_asserted_permission_unverified","status":"candidate","eligible_for_games":False,"form":"verse_candidate" if "\n" in text else "unclassified","difficulty":None,"quality":{"score":None,"status":"unverified","flags":["methodical_quality_unverified","rights_not_independently_verified"]},"length":{"words":len(text.split()),"characters":len(text),"lines":text.count("\n")+1},"short_clue_candidate":len(text.split())<=8})
                except (ValueError,OSError) as e:
                    info["errors"].append({"url":url,"reason":str(e)})
                    if isinstance(e,urllib.error.HTTPError) and e.code in (403,429):break
                time.sleep(max(2,rp.crawl_delay(UA) or rp.crawl_delay("*") or 0))
        except (ValueError,OSError) as e:info["errors"].append({"reason":str(e)})
    # Independently licensed public dataset; record publisher's license claim
    # and keep underlying text rights unverified. Only exact, unique answers
    # or unambiguous dictionary forms are linked, never guessing a homonym.
    info={"pages_checked":0,"parsed":0,"matched":0,"retained":0,"errors":[]}
    report["sources"]["mera-public"]=info
    try:
        form_index=collections.defaultdict(list)
        for f in Path("outputs/library-modules/entries/morphology").glob("*.json"):
            for mr in json.loads(f.read_text()):
                wid=mr["id"];w=byid.get(wid)
                if wid not in active_ids or not w:continue
                m=mr["fields"].get("morphology",{}).get("data",{})
                lex=m.get("lexical_consensus",{})
                if lex.get("status")!="machine_checked":continue
                for role,value in lex.get("forms",{}).items():
                    if not isinstance(value,str) or not re.fullmatch(r"(nomn|gent|datv|accs|ablt|loct)_(sing|plur)",role):continue
                    case,number=role.split("_")
                    label=lex.get("forms",{}).get("nomn_"+number)
                    if label:
                        form_index[norm(value)].append((wid,label,"plural" if number=="plur" and norm(label)!=norm(w["lemma"]) else "base",case,number))
                dim=m.get("external_diminutive",{})
                for label in [m.get("diminutive"),dim.get("value"),*(dim.get("alternatives") or [])]:
                    if isinstance(label,str):form_index[norm(label)].append((wid,label,"diminutive","nomn","sing"))
        incoming=[]
        for item in mera.fetch_rows():
            info["parsed"]+=1
            text=item["text"]
            options=[x.strip() for x in re.split(r";",item["answer"]) if x.strip()]
            matches=[]
            for answer in options:
                exact=[w for w in words.get(norm(answer),[]) if w["id"] in active_ids]
                if len(exact)==1:
                    w=exact[0];matches.append((w,answer,w["lemma"],"base","nomn",None))
                    continue
                if exact:continue
                possible=list(dict.fromkeys(form_index.get(norm(answer),[])))
                distinct={(x[0],x[1],x[2],x[4]) for x in possible}
                if len(distinct)==1:
                    wid,label,role,case,number=possible[0]
                    if len({x[3] for x in possible})>1:case=None
                    matches.append((byid[wid],answer,label,role,case,number))
            if not matches:continue
            if len({m[0]["id"] for m in matches})>1:continue
            w,answer,label,role,case,number=matches[0]
            if not cap(w) or not valid(text,answer):continue
            info["matched"]+=1
            incoming.append((w,answer,label,role,case,number,item,text))
        incoming.sort(key=lambda x:(-int(x[0]["id"] in illustrated),len(groups[x[0]["id"]]),-gap_priority(x[0]),preference(x[-1])))
        for w,answer,label,role,case,number,item,text in incoming:
            if len(groups[w["id"]])>=min(cap(w),5):continue
            before=len(groups[w["id"]])
            row={"id":"riddle-"+hashlib.sha256((key(text)+"|"+w["id"]).encode()).hexdigest()[:24],"word_id":w["id"],"lemma":w["lemma"],"answer":answer,"source_answer":item["answer"],"answer_form":answer,"text":text,"source_id":mera.SOURCE["id"],"source_url":mera.SOURCE["url"],"source_record_id":item["config"]+"/"+item["split"]+"/"+item["id"],"license":"MIT","rights_status":mera.SOURCE["rights_status"],"status":"candidate","eligible_for_games":False,"form":"verse_candidate" if "\n" in text else "unclassified","difficulty":None,"quality":{"score":None,"status":"unverified","flags":["methodical_quality_unverified","underlying_text_rights_unverified"]},"length":{"words":len(text.split()),"characters":len(text),"lines":text.count("\n")+1},"short_clue_candidate":len(text.split())<=8,"answer_card":{"word_id":w["id"],"label":label,"form":role,"number":number,"case":case,"material_key":label if role!="base" else None,"binding_status":"base_word_linked" if role=="base" else "requires_form_card_verification"},"answer_form_review":{"status":"context_review_pending","note":"Отгадка источника; проверьте падеж, число, смысл и рифму."}}
            put(row)
            info["retained"]+=len(groups[w["id"]])-before
    except (ValueError,OSError,KeyError,TypeError) as e:
        info["errors"].append({"reason":str(e)})
    report["sources"]["mera-public"]=info
    result=[]
    for wid,rows in groups.items():
        if not rows:continue
        rows.sort(key=lambda r:(r.get("status")!="accepted",r["id"] not in {x["id"] for x in old},preference(r["text"])))
        limit=max(sum(r["id"] in {x["id"] for x in old} for r in rows),cap(byid[wid]) if wid in byid else 0)
        result.extend(rows[:limit])
        stat["over_quota"]+=max(0,len(rows)-limit)
    count=collections.Counter(r["word_id"] for r in result)
    assert all(n<=10 for n in count.values())
    assert all(n<=10 for n in collections.Counter(norm(r["lemma"]) for r in result).values())
    assert len({r["id"] for r in result})==len(result)
    assert not ({r["id"] for r in result}&rejected_ids)
    assert all(hashlib.sha256(key(r["text"]).encode()).hexdigest() not in rejected_hashes for r in result)
    oldmap={r["id"]:r for r in old}
    assert all(r in result for r in old if r.get("status")=="accepted"), "Accepted record changed or lost"
    sourcecounts=collections.Counter(r["source_id"] for r in result)
    assert any(r.get("status")=="candidate" for r in result), "No new riddles found"
    forms_adapter=load("answer_forms","prepare-riddle-answer-forms.py")
    result=forms_adapter.prepare(result)
    report["maximum_per_lemma"]=max(collections.Counter(norm(r["lemma"]) for r in result).values(),default=0)
    report["hard_cap_per_lemma"]=10
    report["human_accepted_retained"]=sum(r.get("status")=="accepted" for r in result)
    report["new_candidates"]=sum(r["id"] not in oldmap for r in result)
    report["rejected_blocklist_size"]=len(rejected_ids)
    report.update({"previous_candidates":len(old),"retained_candidates":len(result),"covered_words":len(count),"top500_coverage":{str(n)+"_plus":sum(count[w]>=n for w in high) for n in (1,3,5)},"per_source":dict(sourcecounts),"filter_counts":dict(stat),"mill_count":sum(norm(r["lemma"])=="мельница" for r in result),"weapon_count":sum(norm(r["lemma"]) in BLOCK for r in result)})
    # Per the project owner's explicit confirmation of permission to copy
    # and save full texts, retain them in the editorial candidate dataset.
    # This is a public GitHub branch, not a production game export.
    # Preserve the user-asserted rights basis; never mark a license verified.
    electronic_rights={"owner_asserted_permission_unverified",mera.SOURCE["rights_status"]}
    public_rows=[r for r in result if r.get("rights_status") not in electronic_rights]
    pending=[{k:v for k,v in r.items() if k!="text"}|{"text_sha256":hashlib.sha256(r["text"].encode()).hexdigest()} for r in result if r.get("rights_status") in electronic_rights]
    report["electronic_text_candidates_detected"]=len(pending)
    report["electronic_texts_saved_publicly"]=len(pending)
    report["historical_texts_retained"]=len(public_rows)
    report["previous_electronic_texts_saved"]=saved_electronic
    report["previous_index_count"]=len(previous_index)
    report["recovered_prior_index_ids"]=len({r["id"] for r in result}&{r["id"] for r in previous_index})
    report["game_eligible"]=0
    report["storage_note"]="Full texts retained in editorial candidate dataset at owner's request. Underlying rights not independently verified; no game publication."
    for r in result:
        assert isinstance(r.get("text"),str) and r["text"].strip()
        assert r.get("answer") and r.get("word_id")
    assert all(not r["eligible_for_games"] for r in result)
    assert len(result)==len(public_rows)+len(pending)
    # Separate index remains for compatibility and lightweight source discovery.
    for name,value in [("candidates.json",result),("electronic-candidates-index.json",pending),("electronic-import-report.json",report),("electronic-sources.json",{**SOURCES,"mera-public":mera.SOURCE})]:
        (out/name).write_text(json.dumps(value,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    print(json.dumps(report,ensure_ascii=False,indent=2))
if __name__=="__main__":main()
