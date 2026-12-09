"""Cross-reference Riddle.su with an independently licensed historical dataset.
No modern-site riddle text, page HTML, or votes are retained or reproduced.
"""
import collections, json, re, sys, time, urllib.request, urllib.parse, urllib.robotparser, urllib.error
from pathlib import Path
from bs4 import BeautifulSoup
UA="ZabavogradRiddleDiscovery/1.0 (+https://github.com/afevina-lab/zabavograd-demo)"
def get(url):
    with urllib.request.urlopen(urllib.request.Request(url,headers={"User-Agent":UA}),timeout=30) as r:
        if urllib.parse.urlsplit(r.geturl()).hostname!="riddle.su":
            raise ValueError("Unexpected host")
        return r.read()
def tokens(s):
    return " ".join(re.findall(r"[а-я0-9]+",s.casefold().replace("ё","е")))
def matches(body,page):
    needle=tokens(body)
    return len(needle.split())>=4 and (" "+needle+" ") in (" "+tokens(page)+" ")
def main():
    assert matches("Два конца, два кольца","Рубрика. Два конца, два кольца. Ножницы.")
    assert not matches("Два конца, два кольца","Два конца, два колечка")
    if "--test" in sys.argv:return
    out=Path(sys.argv[1])
    rows=json.loads((out/"candidates.json").read_text())
    links=json.loads((out/"riddle-su-links.json").read_text())
    by_word=collections.defaultdict(list)
    for r in rows:by_word[r["word_id"]].append(r)
    relevant=[l for l in links if l["word_id"] in by_word]
    rp=urllib.robotparser.RobotFileParser()
    try:rp.parse(get("https://riddle.su/robots.txt").decode("utf-8",errors="replace").splitlines())
    except urllib.error.HTTPError as e:
        if e.code!=404:raise
        rp.parse([])
    pause=max(2,rp.crawl_delay(UA) or rp.crawl_delay("*") or 0)
    stats=collections.Counter()
    verified=[]
    for l in relevant[:50]:
        url=l["source_url"]
        if not rp.can_fetch(UA,url):
            stats["disallowed"]+=1;continue
        try:
            soup=BeautifulSoup(get(url),"html.parser")
            for n in soup.select("script,style,nav,header,footer"):n.decompose()
            page=soup.get_text(" ",strip=True)
            stats["pages_checked"]+=1
            for r in by_word[l["word_id"]]:
                if matches(r["text"],page):
                    # The text comes from historical source only; Riddle.su
                    # is a corroborating URL, never the redistribution source.
                    r["discovery_evidence"]={"url":url,"match":"exact_normalized_historical_text","rights":"historical_source_only"}
                    verified.append(r["id"])
            del page,soup
        except (OSError,ValueError) as e:
            stats["page_errors"]+=1
            if isinstance(e,urllib.error.HTTPError) and e.code in (403,429):break
        time.sleep(pause)
    (out/"candidates.json").write_text(json.dumps(rows,ensure_ascii=False,indent=2)+"\n")
    report={"historical_candidates":len(rows),"overlapping_answer_pages":len(relevant),"pages_checked":stats["pages_checked"],"disallowed":stats["disallowed"],"page_errors":stats["page_errors"],"exact_historical_matches":len(verified),"matched_ids":verified,"modern_texts_saved":0,"game_eligible":0,"note":"Only independently attested historical text is stored; methodical review still pending."}
    (out/"riddle-su-verification-report.json").write_text(json.dumps(report,ensure_ascii=False,indent=2)+"\n")
    print(json.dumps(report,ensure_ascii=False,indent=2))
if __name__=="__main__":main()
