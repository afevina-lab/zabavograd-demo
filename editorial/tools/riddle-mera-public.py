"""Import only public, labelled MERA Riddles. No closed-test answers or AI-generated replacements."""
import json,re,urllib.parse,urllib.request
DATASET="MERA-evaluation/Riddles"
BASE="https://datasets-server.huggingface.co/"
SOURCE={"id":"mera-riddles-public","title":"MERA Text 2.0 — Riddles, public classic set","url":"https://huggingface.co/datasets/MERA-evaluation/Riddles","documentation":"https://mera.a-ai.ru/en/text/tasks/2.0/5","license":"MIT","license_documentation":"https://mera.a-ai.ru/en/text/about","contributors":["Denis Shevelev","Artem Chervyakov","Alexander Astafurov","Alexander Kharitonov"],"rights_status":"dataset_mit_declared_underlying_rights_unverified","rights_note":"MERA declares MIT licensing; underlying third-party text rights require separate verification before game publication."}
def api(endpoint,**params):
    url=BASE+endpoint+"?"+urllib.parse.urlencode({"dataset":DATASET,**params})
    req=urllib.request.Request(url,headers={"User-Agent":"ZabavogradEditorial/1.0"})
    with urllib.request.urlopen(req,timeout=35) as res:return json.load(res)
def is_public(split):
    label=(split.get("config","")+" "+split.get("split","")).lower()
    if any(w in label for w in ("closed","private","hidden")):return False
    return any(w in label for w in ("public","open","train","validation","dev"))
def fetch_rows():
    splits=api("splits").get("splits",[])
    chosen=[s for s in splits if is_public(s)]
    # Some releases label the public classic set "test"; only explicitly
    # published answer rows in the known public id range are admitted there.
    if not chosen:chosen=[s for s in splits if s.get("split")=="test" and not any(w in s.get("config","").lower() for w in ("closed","private","hidden"))]
    for s in chosen:
        explicit=is_public(s)
        offset=0
        while offset<1000:
            page=api("rows",config=s["config"],split=s["split"],offset=offset,length=100)
            rows=page.get("rows",[])
            if not rows:break
            for item in rows:
                row=item.get("row",{})
                inputs=row.get("inputs") or {}
                text=inputs.get("question") if isinstance(inputs,dict) else None
                answer=row.get("outputs")
                if not isinstance(answer,str) or not answer.strip() or not isinstance(text,str) or not text.strip():continue
                meta=row.get("meta") or {}
                if not explicit:
                    # No guessing of withheld labels. Fallback only if the
                    # public classic IDs shown in the official viewer are present.
                    try: ident=int(meta.get("id"))
                    except (ValueError,TypeError):continue
                    if not 500<=ident<1000:continue
                yield {"text":text.strip(),"answer":answer.strip(),"id":str(meta.get("id",item.get("row_idx",offset))),"config":s["config"],"split":s["split"]}
            offset+=len(rows)
            if len(rows)<100:break
def selftest():
    assert is_public({"config":"default","split":"public_test"})
    assert not is_public({"config":"closed","split":"test"})
    assert not is_public({"config":"default","split":"test"})
