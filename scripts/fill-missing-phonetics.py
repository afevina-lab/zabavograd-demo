#!/usr/bin/env python3
"""Fill only missing usable phonetic data; leave editorial and existing analyses unchanged."""
import json,sys,importlib.util,re
from pathlib import Path
from collections import Counter
from library_source import read_snapshot
root=Path(__file__).resolve().parent
spec=importlib.util.spec_from_file_location('analyzer',root/'analyze-pending-words.py')
a=importlib.util.module_from_spec(spec);spec.loader.exec_module(a)
db,source=read_snapshot()
accentor,transcriber=a.g2p_components()
if accentor is None or transcriber is None:raise RuntimeError('G2P not initialized')
vowels=set('аоуыэи')
known=json.loads((root.parent/'editorial/priority-stress.json').read_text(encoding='utf8'))['accents']
# Independently checked stresses for familiar, illustrated single words.
known.update(dict(zip(
'вода дорога ложка кроссовки белка ворота змея лиса коробка кружка носок радио утка вилка бургер сорока полка ворона пояс остров пушка сеть суши духи гамбургер каштан стрела шайба желе бочка снеговик клубок магнит кенгуру круассан жвачка шоссе зефир ведьмочка пиджак перчатка колпак точилка копилка берет мошка мята шиповник пингвинёнок пастушка шашлык батут каска тушканчик косынка боксёр лукошко канарейка шип джип шпага киви водолазка шахта шаман катапульта скрепка драже косатка инжир'.split(),
'вода+ доро+га ло+жка кроссо+вки бе+лка воро+та змея+ лиса+ коро+бка кру+жка носо+к ра+дио у+тка ви+лка бу+ргер соро+ка по+лка воро+на по+яс о+стров пу+шка се+ть су+ши духи+ га+мбургер кашта+н стрела+ ша+йба желе+ бо+чка снегови+к клубо+к магни+т кенгуру+ круасса+н жва+чка шоссе+ зефи+р ве+дьмочка пиджа+к перча+тка колпа+к точи+лка копи+лка бере+т мо+шка мя+та шипо+вник пингвинё+нок пасту+шка шашлы+к бату+т ка+ска тушканчи+к косы+нка боксё+р луко+шко канаре+йка ши+п джи+п шпа+га ки+ви водола+зка ша+хта шама+н катапу+льта скре+пка драже+ коса+тка инжи+р'.split())))
known.update(json.loads((root.parent/'editorial/remaining-stress-20261210.json').read_text(encoding='utf8'))['accents'])
# These spellings have different stress by sense; do not guess.
ambiguous=set('замок мука атлас ирис орган плачу плакать духи дорога уже потом парить стрелки белки полки кружки кружка берет хлопок гвоздики косы остриё'.split())
entries=[e for e in db['entries'] if e.get('language')=='ru' and e.get('kind')=='word' and not e.get('same_lexical_meaning_as') and not (e.get('editorial') or {}).get('disputed') and (e.get('editorial') or {}).get('status') not in ('disputed','rejected')]
def pictured(e):return any(v.get('src') for s in (e.get('illustrations') or {}).get('senses',[]) for v in s.get('variants',[]))
def usable(e):
 h=e.get('phonetic_tags') or {}; d=h.get('data') or {}
 return h.get('status') in ('filled_with_explicit_extended_cases','automatic_candidate_needs_review') and bool(d.get('sound_tokens') or (e.get('machine_analysis') or {}).get('phonetic',{}).get('sound_tokens'))
rows=[];issues=[];stats=Counter()
for e in sorted(entries,key=lambda e:(not pictured(e),-((e.get('selection') or {}).get('base_weight') or 0),e['id'])):
 if usable(e):continue
 lemma=e['lemma'].lower();h=e.get('phonetic_tags') or {}
 # Do not overwrite any protected or already explicitly rejected phonetic data.
 if h.get('status')=='filled_with_explicit_extended_cases' or h.get('review_proposal') or (h.get('data') or {}).get('review_status') in ('disputed','rejected'):
  issues.append({'id':e['id'],'lemma':lemma,'reason':'protected_existing_data','pictured':pictured(e)});continue
 if lemma in ambiguous:
  meaning=(e.get('meaning') or '').lower()
  accent=None
  if lemma=='замок':
   if 'крепост' in meaning or 'дворец' in meaning:accent='за+мок'
   elif 'запира' in meaning or 'двер' in meaning:accent='замо+к'
  if lemma=='мука' and any(c['path'].startswith('Еда и напитки') for c in e['categories']):accent='мука+'
  if lemma=='духи' and any(c['path'].startswith('Человек/Уход за собой') for c in e['categories']):accent='духи+'
  if lemma=='берет' and any('Головные уборы' in c['path'] for c in e['categories']):accent='бере+т'
  if lemma=='кружка' and e.get('part_of_speech')=='noun':accent='кру+жка'
  if lemma=='дорога' and e.get('part_of_speech')=='noun':accent='доро+га'
  if not accent:issues.append({'id':e['id'],'lemma':lemma,'reason':'homograph_requires_sense','pictured':pictured(e)});continue
 else:accent=known.get(lemma)
 if accent and (accent.replace('+','')!=lemma or accent.count('+')!=1):accent=None
 p=a.g2p_proposal(e['lemma'],accentor,transcriber,accent)
 if p.get('status')!='candidate_needs_review':
  issues.append({'id':e['id'],'lemma':lemma,'reason':p.get('reason'),'pictured':pictured(e)});continue
 vs=[t for t in p['sound_tokens'] if t in vowels]
 stress=p.get('stress_syllable',0)
 if not (1<=stress<=len(vs)) or len(vs)!=p.get('syllables'):
  issues.append({'id':e['id'],'lemma':lemma,'reason':'invalid_stress_or_syllables','pictured':pictured(e)});continue
 p['stressed_vowel']=vs[stress-1]
 rows.append({'id':e['id'],'lemma':e['lemma'],'meaning':e.get('meaning'),'kind':e['kind'],'phonetic':p,'morphology':{'status':'already_filled'}})
 stats['candidate']+=1
 if pictured(e):stats['pictured_candidate']+=1
 if accent:stats['explicit_accent']+=1
report={'selected':len(rows),'statistics':dict(stats),'issues':issues,'reasons':dict(Counter(x['reason'] for x in issues))}
Path(sys.argv[1]).write_text(json.dumps({'schema_version':1,'status':'DRAFT_ONLY_NOT_APPROVED','source':source,'scope':{'domain':'phonetics'},'entries':rows},ensure_ascii=False),encoding='utf8')
Path(sys.argv[2]).write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf8')
print('PHONETIC_CANDIDATES '+json.dumps({**report,'issues':len(issues)},ensure_ascii=False))
