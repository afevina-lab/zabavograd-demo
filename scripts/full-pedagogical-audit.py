import json,csv,re,pathlib,collections
root=pathlib.Path("outputs/library-modules/entries/core")
out=pathlib.Path("audit-output");out.mkdir(exist_ok=True)
groups={
"physiology":"понос диарея рвота блевать блевотина испражнение экскременты фекалии кал моча мочиться срать обосраться пердеть пукать запор",
"insults":"дурак идиот дебил кретин имбецил тупица придурок урод сволочь мерзавец подонок ублюдок стерва тварь шлюха гадина дура дурень",
"adult":"секс сексуальный эротика порнография проститутка проституция оргазм мастурбация презерватив половой интимный любовница",
"violence":"убийство убийца убивать убить изнасилование насилие пытка пытать казнь труп самоубийство суицид терроризм террорист маньяк расстрел застрелить зарезать",
"substances":"наркотик наркоман героин кокаин марихуана водка коньяк пиво вино самогон алкоголь алкоголик пьянство пьяница сигарета табак курить",
"medical":"сифилис гонорея рак опухоль онкология шизофрения психоз эпилепсия аборт выкидыш геморрой язва гной некроз инфекция СПИД ВИЧ",
"crime":"воровство преступление преступник бандит грабитель грабить мошенник мошенничество тюрьма заключенный взятка",
"vulgar":"говно дерьмо жопа задница хрен блядь сука хуй пизда ебать мудак нахуй",
"specialized":"акционер дивиденд ипотека кредитор дебитор юрисдикция арбитраж амортизация рентабельность бюрократия конъюнктура парадигма диалектика метафизика"
}
norm=lambda s:str(s).lower().replace("ё","е").strip()
lookup=collections.defaultdict(list)
for group,words in groups.items():
 for word in words.split():lookup[norm(word)].append(group)
rows=[]; errors=[]; seen=set()
for p in sorted(root.glob("*.json")):
 try: entries=json.loads(p.read_text())
 except Exception as e: errors.append([str(p),str(e)]);continue
 if not isinstance(entries,list):errors.append([str(p),"unexpected schema"]);continue
 for e in entries:
  f=e.get("fields",{}); lemma=f.get("lemma"); ident=e.get("id")
  if not lemma or not ident:errors.append([str(p),"missing id/lemma"]);continue
  if ident in seen:errors.append([str(p),"duplicate "+ident])
  seen.add(ident)
  sel=f.get("selection") or {}; fam=sel.get("familiarity") or {}; age=fam.get("age_bands") or {}; ed=f.get("editorial") or {}
  cats=[c.get("path","") for c in f.get("categories",[]) if isinstance(c,dict)]
  flags=list(lookup.get(norm(lemma),[]))
  if re.search(r"болезн|патологи|медицин|преступ|военн|алкогол|интим|физиолог", " ".join(cats),re.I):flags.append("sensitive_category_review")
  if age.get("up_to_7_years") is not True:flags.append("age_or_missing_norm_review")
  if ed.get("status")=="machine_checked":flags.append("machine_import_review")
  if not cats:flags.append("no_category_review")
  rows.append(dict(id=ident,lemma=lemma,pos=f.get("part_of_speech"),language=f.get("language"),meaning=f.get("meaning"),weight=sel.get("base_weight"),scope=sel.get("scope"),default_eligible=f.get("lexical_eligible_by_default"),age_bands=age,categories=cats,source=ed.get("source"),flags=flags,path=str(p)))
if not rows or errors: print("Coverage warnings:",errors)
rows.sort(key=lambda r:(norm(r["lemma"]),r["id"]))
(out/"inventory.json").write_text(json.dumps(rows,ensure_ascii=False,indent=2))
with (out/"inventory.csv").open("w",encoding="utf-8-sig",newline="") as f:
 w=csv.DictWriter(f,fieldnames=list(rows[0]));w.writeheader();w.writerows(rows)
candidates=[r for r in rows if any(x in groups or x=="sensitive_category_review" for x in r["flags"])]
(out/"candidates.json").write_text(json.dumps(candidates,ensure_ascii=False,indent=2))
summary={"entries":len(rows),"unique_lemmas":len(set(norm(r["lemma"]) for r in rows)),"flags":dict(collections.Counter(x for r in rows for x in r["flags"])),"errors":errors,"candidate_lemmas":sorted(set(r["lemma"] for r in candidates))}
(out/"summary.json").write_text(json.dumps(summary,ensure_ascii=False,indent=2));print(json.dumps(summary,ensure_ascii=False))
if errors or not rows:raise SystemExit(1)
