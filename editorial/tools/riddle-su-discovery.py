"""Riddle.su discovery adapter: match publicly listed answer links, not copyrighted texts.
Only one index page is requested per run. No copied riddle, vote data, or bulk mirror.
"""
import json, re, sys, urllib.parse, urllib.request, urllib.robotparser, urllib.error, collections
from pathlib import Path
from bs4 import BeautifulSoup
import importlib.util
spec=importlib.util.spec_from_file_location("pilot",Path(__file__).with_name("riddle-pilot.py"))
pilot=importlib.util.module_from_spec(spec);spec.loader.exec_module(pilot)
read_words,norm=pilot.read_words,pilot.norm
INDEX="https://riddle.su/answers.html"
UA="ZabavogradRiddleDiscovery/1.0 (+https://github.com/afevina-lab/zabavograd-demo)"
def get(url):
    with urllib.request.urlopen(urllib.request.Request(url,headers={"User-Agent":UA}),timeout=30) as r:
        return r.read()
def links(html):
    soup=BeautifulSoup(html,"html.parser")
    found={}
    for a in soup.select("a[href]"):
        label=norm(a.get_text(" ",strip=True))
        url=urllib.parse.urljoin(INDEX,a["href"])
        parts=urllib.parse.urlsplit(url)
        if parts.scheme!="https" or parts.hostname!="riddle.su" or not re.fullmatch(r"/pro_[^/]+\.html",parts.path):
            continue
        if not re.fullmatch(r"[а-яё][а-яё \-]{1,80}",label):
            continue
        found.setdefault(label,set()).add(urllib.parse.urlunsplit((parts.scheme,parts.netloc,parts.path,"","")))
    return found
def main():
    assert links('<a href="pro_belku.html">белка</a><a href="https://other.example/pro_x.html">кошка</a>')=={"белка":{"https://riddle.su/pro_belku.html"}}
    if "--test" in sys.argv:return
    policy=urllib.robotparser.RobotFileParser()
    try:
        policy.parse(get("https://riddle.su/robots.txt").decode("utf-8",errors="replace").splitlines())
    except urllib.error.HTTPError as err:
        if err.code!=404:raise
        policy.parse([])
    if not policy.can_fetch(UA,INDEX):
        raise RuntimeError("Index disallowed by robots.txt")
    found=links(get(INDEX))
    assert len(found)>=20,f"Unexpected answer index: {len(found)}"
    words=read_words()
    matched=[]
    # Start with limited high-priority lexical targets; do not reproduce the index.
    for label,urls in found.items():
        matches=words.get(label,[])
        if len(matches)!=1 or len(urls)!=1:continue
        w=matches[0]
        matched.append({"word_id":w["id"],"lemma":w["lemma"],"source_url":next(iter(urls)),
                        "source":"riddle.su","status":"discovery_only","rights":"unconfirmed",
                        "eligible_for_games":False,"sense_review":bool(w["meaning"]),
                        "weight":w["weight"]})
    matched.sort(key=lambda x:(-(x["weight"] or 0),x["word_id"]))
    selected=matched[:100]
    assert selected,"No canonical words matched"
    out=Path(sys.argv[1]);out.mkdir(parents=True,exist_ok=True)
    report={"source":INDEX,"scope":"first 100 highest-weight unambiguous exact answer labels","index_labels_seen":len(found),"matching_words":len(matched),"stored_links":len(selected),"imported_texts":0,"game_eligible":0,"rights":"No confirmed license for riddle text; links only.","next":"Find attested permitted primary sources and evaluate individual riddles; never equate votes with rights."}
    for name,data in [("riddle-su-links.json",selected),("riddle-su-report.json",report)]:
        (out/name).write_text(json.dumps(data,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    print(json.dumps(report,ensure_ascii=False,indent=2))
if __name__=="__main__":main()
