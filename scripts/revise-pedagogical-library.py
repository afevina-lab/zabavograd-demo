#!/usr/bin/env python3
"""Build a reviewable, fingerprinted pedagogical revision; never publish from this script."""
import argparse, collections, copy, importlib.util, json, math, pathlib, re, statistics, subprocess
from wordfreq import zipf_frequency

ROOT=pathlib.Path(__file__).resolve().parents[1]
spec=importlib.util.spec_from_file_location("familiarity_import", ROOT/"scripts/import-familiarity.py")
imp=importlib.util.module_from_spec(spec); spec.loader.exec_module(imp)
REV="pedagogical-20261204-v1"
def norm(s): return str(s).strip().casefold()
def fold(s): return norm(s).replace("ё","е")
def metric(e,k): return e.get("selection",{}).get("familiarity",{}).get("components",{}).get(k,{})
def number(v): return isinstance(v,(int,float)) and not isinstance(v,bool) and math.isfinite(v)
def score(a,z): return imp.familiarity(a,z)
def weight(e): return e.get("selection",{}).get("base_weight")
def paths(e): return [c["path"] for c in e.get("categories",[])]
def rounded(n): return round(max(0,min(100,n)),2)
def split(s): return {norm(x) for x in s.split("|") if x}
REMOVE=set(split("сансевиерия|скалярия|спатифиллум|хлорофитум"))
# Editorial age estimates, not empirical AoA. Groups chosen for everyday child vocabulary.
AGES={}
for a,words in {
  2.8:"дедушка|родители|горка|краски|кроссовки|майка|булочка|пустышка|тёплый|чёрный|утром|вечером|ночью|днём|надевать|обуваться|разуваться|готовить|ложиться|пельмени|спички|спинка|ножка|семечко|косичка|ведёрко|тапок|кеды|пазл|пирамидка|матрёшка|зубная паста|зубная щётка|детский сад|сладкая вата|божья коровка|ёлочная игрушка|Новый год|Дед Мороз|Снегурочка|день рождения|воздушный шар",
  4.0:"ролики|коньки|лыжа|тропинка|ракушка|слизень|скотч|точилка|маркер|салатник|сиденье|занавеска|костёр|пропись|ресницы|веснушки|пупок|плечики|ручка чашки|носик чайника|дверная ручка|дверной звонок|книжный шкаф|письменный стол|стиральная машина|гель для душа|морская свинка|золотая рыбка|морская звезда|морской конёк|морской ёж|морская черепаха|белый медведь|белый гриб|цветная капуста|сливочное масло|растительное масло|чайная ложка|дождевой червь|воздушный змей|новогодняя ёлка|праздничный колпак|поворaчиваться|поворачиваться|повторять|приглашать|спускаться|наклоняться|перемешивать|вытираться|причёсываться|расчёсываться|расчёсывать|кидать|забывать|начинать|позже|вверху|сломанный|порванный|тёмный|неспелый|обижаться|художница|учительница|уборщик|волшебница|соседка|волчок|детская|внуки|смотреться|становиться|пылесосить|гамбургер|бургер|сырник|гармошка|круассан|ноутбук|парковка",
  5.5:"гаечный ключ|дорожный знак|игровая приставка|зарядное устройство|гладильная доска|микроволновая печь|посудомоечная машина|разделочная доска|стиральный порошок|сушилка для белья|швейная машина|кухонные весы|грецкий орех|майский жук|северный олень|морской котик|бледная поганка|колорадский жук|замочная скважина|системный блок|средство для мытья посуды|пожарный шланг|след медведя|шестиугольник|пятиугольник|скат|жук-олень|жук-носорог|гуппи|индейка|сельдь|рыба-клоун|рыба-меч|нектарин|лайм|фундук|флешка|блендер|мультиварка|морозильник|удлинитель|фоторамка|органайзер|прихватка|отбеливатель|отжимать|разогревать|упаковывать|вкручивать|шуруповёрт|гантель|кладовка|ролл|суши|венчик|соусник|хлебопечка|вафельница|переноска|экскаваторщик|пастушка|пустышка|папайя|лемур|тукан|тушканчик|сурикат|игуана|волчица|лисица|львица|медведица|тигрица|гусыня|зайчиха|олениха|слониха|лосиха|крольчиха|кабаниха|ослица",
  7.5:"креманка|овощечистка|пекинская капуста|воробьиный сыч|свиристель|поползень|нарвал|батат|личи|вешенка|трутовик|драцена|каланхоэ|монстера|толстянка|крольчатник|орлица|голубка|портал|йог|бра|изолента|пуф"
}.items():
    for w in split(words): AGES.setdefault(w,a)

# Each polysemous sense gets an independent editorial estimate, never inherited from homographic spelling.
SENSE_AGE={
 "ru-new-20261102-0322":4.5,"ru-new-20261102-0321":2.5,"ru-new-20261102-0320":3.0,"ru-r-039":4.5,
 "ru-gen-20261104-flower-organ":4.5,"ru-plant-20261104-d186d0b2d0b5d182d0bed0ba":2.5,
 "ru-illustrated-sense-kashtan-plod":5.5,"ru-plant-20261104-d0bad0b0d188d182d0b0d0bd":5.0,
 "ru-home-20261105-524ccbc8":3.5,"ru-home-20261105-444ca938":4.0,
 "ru-sense-20261105-uroven-tool":7.5,"ru-new-20261102-0075":5.5,
 "ru-illustrated-sense-shayba-khokkeynaya":5.5,"ru-sense-20261105-kist-tool":3.5,
 "ru-home-20261105-e02fd2f5":4.0,"ru-sem-20261105-8678262e":4.0,"ru-action-20261109-gladit-stroke":2.5,
 "ru-r-009":5.5,"ru-new-20261102-0096":4.5,"lex-v2-d0bad0bed181d182d18c":4.0,"ru-new-20261108-9e891397bc":3.5,
 "ru-r-090":4.5,"ru-images-20261105-152_truba_vodoprovodnaya":4.0,
 "ru-plant-20261104-d0b8d0b3d0bed0bbd0bad0b03ad0b8d0b3d0bed0bbd0bad0b020d185d0b2d0bed0b9d0bdd0bed0b3d0be20d180d0b0d181d182d0b5d0bdd0b8d18f":4.5,
 "ru-plant-20261104-d180d18fd0b1d0b8d0bdd0b03ad0b4d0b5d180d0b5d0b2d0be20d180d18fd0b1d0b8d0bdd0b0":5.0,
}
# Category-specific prototypes and exceptions. Other legitimate category members get a provisional typical default.
RULES=[
 ("Мебель","стол|стул|шкаф|диван|кровать","пуф|банкетка","трон"),
 ("Птицы","воробей|голубь|ворона|синица|сорока","пингвин|страус|киви",""),
 ("Грибы","белый гриб|боровик|мухомор|подберёзовик","трутовик",""),
 ("Игрушки","мяч|кукла|кубики|пирамидка|машинка","", ""),
 ("Овощи","морковь|огурец|помидор|картофель|капуста","", "арбуз|дыня"),
 ("Фрукты","яблоко|груша|банан|апельсин","", "арбуз|дыня|виноград"),
 ("Ягоды","клубника|малина|смородина|черника","", "арбуз|дыня|виноград"),
 ("Детёныши","котёнок|щенок|утёнок|цыплёнок|поросёнок|телёнок","", ""),
 ("Части тела","рука|нога|голова|нос|глаз|ухо|рот","", ""),
 ("Деревья","берёза|дуб|сосна|ель","", ""),
 ("Домашние животные","кошка|собака|корова|лошадь|свинья","", ""),
 ("Дикие животные","медведь|волк|лиса|заяц|ёж","", ""),
 ("Насекомые","бабочка|муравей|пчела|жук","", ""),
 ("Рыбы","щука|карась|окунь","", ""),
 ("Посуда и кухонные принадлежности","чашка|кружка|тарелка|ложка|вилка|кастрюля","", ""),
 ("Одежда","футболка|брюки|платье|шапка","", ""),
 ("Транспорт и специальная техника","машина|автобус|поезд|автомобиль","воздушный шар",""),
]
RULES=[(k,split(p),split(a),split(c)) for k,p,a,c in RULES]
LOW_IMAGE=split("помнить|знать|вчера|завтра|причина|позже|становиться|забывать")
MID_IMAGE=split("лоб|карман|запястье|горлышко|спинка|ножка|ручка|носик|кисть|кружка|пуф|дверца|ресницы|пупок")
LOW_CONTEXT=split("тяжёлый|далеко|помогать|ждать|обижаться|приглашать|вверху|внутри")
# Actual images are not evaluated by this offline job. Store a clearly preliminary concept estimate only.
def imageability(e):
    w=norm(e["lemma"]); p=paths(e); pos=e.get("part_of_speech") or ((e.get("legacy_source") or {}).get("raw") or {}).get("part_of_speech")
    if w in LOW_IMAGE:return "very_low"
    if w in LOW_CONTEXT:return "low"
    if w in MID_IMAGE or any("Части " in x for x in p):return "medium"
    if pos in {"verb","adjective","adverb","preposition"} or any(x.startswith(("Действия/","Признаки/","Наречия/")) for x in p):return "medium"
    if any(x.startswith(("Время и календарь/","Математические представления/","Обобщающие понятия")) for x in p):return "medium"
    if any(x.startswith(("Животный мир/","Растительный мир и грибы/","Дом и быт/","Еда и напитки/","Игры, творчество и увлечения/")) for x in p):return "high"
    return "medium"

def main():
    parser=argparse.ArgumentParser(); parser.add_argument("--output",type=pathlib.Path,required=True); a=parser.parse_args()
    out=a.output.resolve(); out.mkdir(parents=True,exist_ok=False)
    db=imp.load_library(); old=copy.deepcopy(db)
    by={e["id"]:e for e in db["entries"]}
    words=[e for e in db["entries"] if e.get("language")=="ru" and e.get("kind")=="word" and not e.get("same_lexical_meaning_as")]
    groups=collections.defaultdict(list)
    for e in words:groups[fold(e["lemma"])].append(e)
    # Strict source refresh: preserve original components; alternative spelling only if unique.
    source_error=None
    try:
        expanded,_=imp.read_expanded_aoa(); norare,_=imp.read_norare()
        aoa,src=imp.merge_aoa_sources(expanded,norare)
    except Exception as exc:
        aoa,src={},{}; source_error=str(exc)
    folded=collections.defaultdict(list)
    for k,v in aoa.items(): folded[fold(k)].append((k,v))
    anchors=collections.defaultdict(list); global_anchors=[]
    for e in words:
        f=e.get("selection",{}).get("familiarity",{})
        av=metric(e,"aoa").get("value"); s=f.get("familiarity_score")
        if number(av) and number(s):
            global_anchors.append((av,s))
            for p in paths(e):
                while p:
                    anchors[p].append((av,s))
                    p=p.rpartition("/")[0]
    def reference(e):
        for p in sorted(paths(e),key=lambda p:-p.count("/")):
            while p:
                if len(anchors[p])>=5:return anchors[p],p
                p=p.rpartition("/")[0]
        return global_anchors,"all_ru_words"
    def estimate(e):
        pool,p=reference(e)
        return (round(statistics.median(x[0] for x in pool),1),round(statistics.median(x[1] for x in pool),2),p)
    report={"revision":REV,"external_source_error":source_error,"weights":[],"excluded_pending_removal":[],"form_weights_removed":0,"typicality":{},"characteristic":{},"imageability":{},"unresolved_families":[]}
    def setweight(e,w,method,age=None,**meta):
        s=e["selection"]; oldw=s.get("base_weight"); w=rounded(w)
        s["base_weight"]=w
        s["familiarity_resolution"]={"revision":REV,"method":method,"weight":w,**({"estimated_aoa":age} if age is not None else {}),**meta}
        report["weights"].append({"id":e["id"],"lemma":e["lemma"],"meaning":e.get("meaning"),"old":oldw,"new":w,**s["familiarity_resolution"]})
    for e in words:
        w=norm(e["lemma"]); sel=e["selection"]; f=sel.get("familiarity")
        if f and f.get("forms") and f.get("status")=="suggested_external_norms":
            report["form_weights_removed"]+=len(f["forms"]); f["forms"]={}
        if w in REMOVE:
            # Exclusion is reversible; destructive removal also needs media registry and reference audit.
            setweight(e,0,"author_excluded_pending_removal");report["excluded_pending_removal"].append(e["id"]);continue
        if f and number(f.get("familiarity_score")):continue
        if f and f.get("status") not in {"suggested_external_norms",None}:continue
        ambiguous=len(groups[fold(w)])>1 or metric(e,"aoa").get("status")=="ambiguous_lemma_not_matched"
        av=metric(e,"aoa").get("value"); zv=metric(e,"zipf").get("value")
        if not ambiguous and not number(av):
            candidates=folded[fold(w)]
            key=w if w in aoa else candidates[0][0] if len(candidates)==1 else None
            if key is not None:
                av=aoa[key]
                info=imp.AOA_SOURCE_INFO[src[key]]
                f=f or {"schema_version":1,"status":"suggested_external_norms","familiarity_score":None,"components":{"aoa":{"status":"unavailable"},"zipf":{"status":"unavailable"}},"age_bands":{"up_to_3_years":None,"up_to_5_years":None,"up_to_7_years":None,"up_to_12_years":None,"unrestricted":True},"forms":{}}
                f["components"]["aoa"]=imp.component(av,info["source"],info["license"],score=round(imp.aoa_part(av),2))
                sel["familiarity"]=f
        # wordfreq's multiword approximation is NOT an observed phrase frequency.
        if not number(zv) and imp.allowed_word(w):
            z=zipf_frequency(w,"ru",wordlist="best")
            match=w
            if z<=0 and "ё" in w and len(groups[fold(w)])==1:
                match=fold(w);z=zipf_frequency(match,"ru",wordlist="best")
            if z>0:
                zv=z
                f=f or {"schema_version":1,"status":"suggested_external_norms","familiarity_score":None,"components":{"aoa":{"status":"unavailable"},"zipf":{"status":"unavailable"}},"age_bands":{"up_to_3_years":None,"up_to_5_years":None,"up_to_7_years":None,"up_to_12_years":None,"unrestricted":True},"forms":{}}
                f["components"]["zipf"]=imp.component(zv,imp.ZIPF_SOURCE,imp.LICENSE_URLS["zipf"],score=round(imp.zipf_part(zv),2))
                sel["familiarity"]=f
        if not ambiguous and number(av) and number(zv):
            s=score(av,zv);f["familiarity_score"]=s
            f["age_bands"]={**{f"up_to_{age}_years":av<=age for age in (3,5,7,12)},"unrestricted":True}
            setweight(e,s,"external_recovered");continue
        ref_age,ref_weight,ref=estimate(e)
        age=SENSE_AGE.get(e["id"],AGES.get(w,ref_age))
        curated=e["id"] in SENSE_AGE or w in AGES
        if ambiguous:
            # Common corpus frequency is not a sense frequency. Anchor separately to category & editorial age.
            val=0.6*imp.aoa_part(age)+0.4*ref_weight
            setweight(e,val,"editorial_sense_estimate" if curated else "category_sense_estimate",age,reference_category=ref,review_required=not curated,shared_zipf_not_used=True)
        elif number(zv):
            setweight(e,score(age,zv),"estimated_aoa_plus_external_zipf",age,reference_category=ref,review_required=not curated)
        elif number(av):
            setweight(e,0.6*imp.aoa_part(av)+0.4*ref_weight,"external_aoa_plus_category_estimate",reference_category=ref,review_required=True)
        else:
            setweight(e,0.6*imp.aoa_part(age)+0.4*ref_weight,"editorial_estimate" if curated else "category_estimate",age,reference_category=ref,review_required=not curated)
    # Verified animal family graph; prefer the generic adult where explicitly present, else a conventional adult label.
    adult_labels=split("кошка|собака|корова|лошадь|свинья|овца|коза|утка|курица|гусь|медведь|волк|лиса|заяц|олень|лось|лев|тигр|слон|обезьяна|бобр|ёж|верблюд|осёл|кролик|кабан|ворона|воробей|голубь|аист|лебедь|журавль|сова|орёл|сокол|страус|пингвин|ласточка|скворец|грач|стриж|кукушка|индюк|перепёлка")
    for r in db["relations"]:
        if r["type"]!="animal_family" or r.get("status")!="editorial_verified":continue
        child=by.get((r.get("offspring") or {}).get("id"))
        adults=[by.get((r.get(k) or {}).get("id")) for k in ("adult","parent","male","female")]
        adults=[e for e in adults if e and number(weight(e)) and weight(e)>0]
        if not child or child.get("language")!="ru" or child.get("kind")!="word":continue
        if not adults:
            report["unresolved_families"].append(r["id"]);continue
        parent=sorted(adults,key=lambda e:(norm(e["lemma"]) in adult_labels,weight(e)),reverse=True)[0]
        setweight(child,0.8*weight(parent),"offspring_80_percent",parent_id=parent["id"],relation_id=r["id"])
    for e in words:
        if norm(e["lemma"]) in REMOVE:continue
        w=norm(e["lemma"])
        for c in e.get("categories",[]):
            if "typicality" in c:continue
            parts=c["path"].split("/")
            # Hidden structural groupings, parts of speech and abstract grammar are not lexical categories.
            if parts[0] in {"Действия","Признаки","Наречия","Математические представления","Обобщающие понятия","Расширенный словарь"} or parts[-1]=="Вспомогательные":continue
            status="typical";method="default_membership_estimate"
            for name,proto,atyp,conditional in RULES:
                if name not in parts:continue
                if w in conditional:status="conditional";method="category_editorial_rule";break
                if w in atyp:status="atypical";method="category_editorial_rule";break
                if w in proto:status="prototype";method="category_editorial_rule";break
            c["typicality"]=status
            c["typicality_origin"]={"revision":REV,"method":method}
            report["typicality"][status]=report["typicality"].get(status,0)+1
        if "imageability" not in e:
            level=imageability(e)
            e["imageability"]={"level":level,"origin":"preliminary_concept_estimate","revision":REV,"artwork_reviewed":False}
            report["imageability"][level]=report["imageability"].get(level,0)+1
    characteristic={"typically_has_property","typically_does","typical_voice","typically_contains","animal_family","antonym","synonym"}
    allowed={"possibly_has_property","possibly_does","part_of","has_part","made_of","used_for","is_a","instance_of"}
    for r in db["relations"]:
        if "characteristicness" in r:continue
        t=r["type"]
        if t in characteristic:status="characteristic"
        elif t in allowed:status="allowed"
        else:continue
        r["characteristicness"]=status
        r["characteristicness_origin"]={"revision":REV,"method":"existing_relation_type","review_required":t in allowed and not t.startswith("possibly_")}
        report["characteristic"][status]=report["characteristic"].get(status,0)+1
    report["remaining_without_operational_weight"]=[e["id"] for e in words if not number(weight(e)) or (weight(e)==0 and norm(e["lemma"]) not in REMOVE)]
    report["input_entries"]=len(old["entries"]);report["output_entries"]=len(db["entries"])
    # Preserve identity and all existing illustration bytes, category paths and endpoints.
    assert [e["id"] for e in old["entries"]]==[e["id"] for e in db["entries"]]
    for before,after in zip(old["entries"],db["entries"]):
        assert before.get("illustrations")==after.get("illustrations")
        assert before.get("legacy_source")==after.get("legacy_source")
        assert paths(before)==paths(after)
    for before,after in zip(old["relations"],db["relations"]):
        assert all(after[k]==v for k,v in before.items())
    (out/"candidate.json").write_text(json.dumps(db,ensure_ascii=False),encoding="utf-8")
    (out/"report.json").write_text(json.dumps(report,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    print(json.dumps({k:v if not isinstance(v,list) else len(v) for k,v in report.items()},ensure_ascii=False,indent=2))
if __name__=="__main__":main()
