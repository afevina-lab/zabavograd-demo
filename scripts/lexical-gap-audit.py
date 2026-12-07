#!/usr/bin/env python3
"""Compare age/frequency norms with the canonical bank and stage explicitly selected text entries."""
import sys,json,hashlib,importlib.util,re
from pathlib import Path
from collections import defaultdict,Counter
import pymorphy3
from wordfreq import zipf_frequency
src,dest,report=map(Path,sys.argv[1:4])
root=Path(__file__).resolve().parents[1]
plan=json.loads((root/'editorial/core-lexical-audit.json').read_text())
db=json.loads(src.read_text())
spec=importlib.util.spec_from_file_location('familiarity',Path(__file__).with_name('import-familiarity.py'))
f=importlib.util.module_from_spec(spec);spec.loader.exec_module(f)
aoa,meta=f.read_expanded_aoa()
# This is the preferred licensed dataset. Missing AoA remains unknown rather than invented.
morph=pymorphy3.MorphAnalyzer()
def norm(s):return str(s).strip().lower().replace('ё','е')
def haspic(e):return any(v.get('src') for s in ((e.get('illustrations') or {}).get('senses') or []) for v in (s.get('variants') or []))
def pos(e):return e.get('part_of_speech') or ((e.get('legacy_source') or {}).get('raw') or {}).get('part_of_speech')
index=defaultdict(list)
for e in db['entries']:index[norm(e['lemma'])].append(e)
catset={c['path'] for c in db['categories']}
added=[]; conflicts=[]; counts=Counter()
def ensure_category(path):
    if path in catset:return
    parent=path.rsplit('/',1)[0] if '/' in path else None
    if parent:ensure_category(parent)
    db['categories'].append({'path':path,'parent_paths':[parent] if parent else []});catset.add(path)
for part,group in plan['functionWords'].items():
    for lemma,feature in group['rows'].items():
        existing=index[norm(lemma)]
        # Keep identical spellings with explicitly different grammatical roles separate.
        # Unknown existing word entries are reviewed rather than duplicated.
        same=[e for e in existing if e.get('kind')=='word' and pos(e)==part and not e.get('same_lexical_meaning_as')]
        if same:counts['already_present_'+part]+=1;continue
        if any(e.get('kind')=='word' and not pos(e) for e in existing):
            conflicts.append({'lemma':lemma,'pos':part,'reason':'existing_unclassified_entry'});continue
        if existing and part not in ('preposition','conjunction','pronoun','particle','numeral','adverb'):
            conflicts.append({'lemma':lemma,'pos':part,'reason':'existing_spelling'});continue
        path=group['path'];ensure_category(path)
        key=lemma.lower();av=aoa.get(key);zv=zipf_frequency(lemma,'ru');zv=zv if zv>0 else None
        score=f.familiarity(av,zv)
        metrics={'schema_version':1,'status':'suggested_external_norms','familiarity_score':score,'components':{
          'aoa':f.component(av,f.EXPANDED_AOA_SOURCE,f.AOA_SOURCE_INFO['expanded']['license'],source_sha256=meta.get('sha256') or f.EXPANDED_AOA_FILE_SHA256),
          'zipf':f.component(zv,f.ZIPF_SOURCE,f.LICENSE_URLS['zipf'])},
          'age_bands':{**{'up_to_'+str(a)+'_years':av<=a if score is not None else None for a in (3,5,7,12)},'unrestricted':True},'forms':{}}
        features={}
        if part=='preposition':features['governs_cases']=feature.split(',')
        else:features['subtype']=feature
        parses=[p for p in morph.parse(key) if p.is_known and p.normal_form==key]
        expected={'preposition':{'PREP'},'conjunction':{'CONJ'},'pronoun':{'NPRO','ADJF','NUMR'},'particle':{'PRCL'},'numeral':{'NUMR','ADJF','NOUN'},'adverb':{'ADVB'}}[part]
        matches=[p for p in parses if p.tag.POS in expected]
        for attr in ('person','gender','number'):
            values={getattr(p.tag,attr,None) for p in matches}
            if len(values)==1 and None not in values:features[attr]=next(iter(values))
        # Word-level POS and explicitly curated grammatical functions are separate from dictionary candidates.
        grammar={'status':'machine_checked','source':'editorial_core_grammatical_inventory+pymorphy3_2.0.6','method':'curated_function_and_exact_dictionary_features','part_of_speech':part,'features':features,'surface_features':{},'grammemes':[],'forms':{}}
        # Pronoun/numeral case forms only when the exact dictionary parses agree.
        if part in ('pronoun','numeral') and matches:
            for case in ('nomn','gent','datv','accs','ablt','loct'):
                for number in ('sing','plur'):
                    vals=[]
                    for p in matches:
                        q=p.inflect({case,number})
                        vals.append(q.word if q else None)
                    if len(set(vals))==1 and vals[0]:grammar['forms'][case+'_'+number]=vals[0]
        id='core-lex-'+hashlib.sha256((part+'\0'+key).encode()).hexdigest()[:24]
        e={'id':id,'lemma':lemma,'meaning':None,'language':'ru','kind':'word','part_of_speech':part,
           'selection':{'base_weight':score if score is not None else 50,'scope':'general','weight_source':'aoa_zipf' if score is not None else 'curated_core_reserve_without_age_norm','familiarity':metrics},
           'lexical_eligible_by_default':False,'categories':[{'path':path,'default_selection':True}],
           'morphology':{'status':'automatic_candidate_needs_review','data':{'lexical_consensus':grammar}},
           'phonetic_tags':{'status':'pending_automatic_analysis','data':{}},
           'illustrations':{'policy':'text_only','planned_variants':0,'art_status':'not_required','senses':[]},
           'editorial':{'source':'core-lexical-audit-20261207','status':'machine_checked','note':'Core grammatical vocabulary; text-only; no invented phonetic or age data.'}}
        db['entries'].append(e);index[norm(lemma)].append(e);added.append({'id':id,'lemma':lemma,'part_of_speech':part});counts['added_'+part]+=1
# Report lexical absence versus picture and thematic membership gaps.
topics=[]
for path,lemmas in plan['topicAnchors'].items():
    row={'topic':path,'anchors':len(lemmas),'absent':[],'no_image':[],'wrong_or_missing_theme':[]}
    for lemma in lemmas:
        found=[e for e in index[norm(lemma)] if e.get('kind')=='word' and not e.get('same_lexical_meaning_as')]
        if not found:row['absent'].append(lemma);continue
        if not any(haspic(e) for e in found):row['no_image'].append(lemma)
        if not any(c.get('path')==path or c.get('path','').startswith(path+'/') for e in found for c in e.get('categories',[])):row['wrong_or_missing_theme'].append(lemma)
    topics.append(row)
# Distinguish missing lemmas from missing inflected forms. Prioritize preschool AoA then corpus frequency.
candidates=[]
for lemma,av in aoa.items():
    if av>7 or norm(lemma) in index or not re.fullmatch(r'[а-яё]+(?:-[а-яё]+)*',lemma):continue
    z=zipf_frequency(lemma,'ru')
    if z<3.0:continue
    parses=[p for p in morph.parse(lemma) if p.is_known and p.normal_form==lemma and p.tag.POS in ('NOUN','INFN','ADJF','ADVB')]
    posset={p.tag.POS for p in parses}
    if not parses or len(posset)!=1 or all('Name' in p.tag or 'Surn' in p.tag or 'Patr' in p.tag or 'Geox' in p.tag for p in parses):continue
    candidates.append({'lemma':lemma,'aoa':av,'zipf':z,'part_of_speech':next(iter(posset)),'score':f.familiarity(av,z)})
candidates.sort(key=lambda x:(-x['score'],x['aoa'],x['lemma']))
dest.write_text(json.dumps(db,ensure_ascii=False),encoding='utf-8')
out={'added':added,'statistics':dict(counts),'conflicts':conflicts,'topics':topics,'frequency_candidates':candidates,'aoa_source':meta}
report.write_text(json.dumps(out,ensure_ascii=False,indent=2),encoding='utf-8')
print(json.dumps({'statistics':dict(counts),'conflicts':len(conflicts),'frequency_candidates':len(candidates),'top_missing':candidates[:35]},ensure_ascii=False))
