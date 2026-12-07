#!/usr/bin/env python3
"""Add dictionary-backed lexical features, paradigms and translations without replacing editorial data."""
import sys,json,re,gzip,hashlib,unicodedata,importlib.util
from pathlib import Path
from collections import Counter,defaultdict
from urllib.parse import quote
import pymorphy3
from wordfreq import zipf_frequency
src,ru_path,en_path,dest,report=map(Path,sys.argv[1:6])
db=json.loads(src.read_text(encoding='utf-8'))
assert pymorphy3.__version__=='2.0.6'
morph=pymorphy3.MorphAnalyzer()
spec=importlib.util.spec_from_file_location('extension',Path(__file__).with_name('extend-morphology-20261123.py'))
ext=importlib.util.module_from_spec(spec);spec.loader.exec_module(ext)
POS={'NOUN':'noun','ADJF':'adjective','ADJS':'adjective','COMP':'adjective','INFN':'verb','VERB':'verb','PRTF':'participle','PRTS':'participle','GRND':'gerund','ADVB':'adverb','NPRO':'pronoun','NUMR':'numeral','PRED':'predicative','PREP':'preposition','CONJ':'conjunction','PRCL':'particle','INTJ':'interjection'}
WPOS={'noun':'noun','name':'proper_noun','adj':'adjective','verb':'verb','adv':'adverb','pron':'pronoun','num':'numeral','prep':'preposition','conj':'conjunction','particle':'particle','intj':'interjection'}
LANGS=('en','fr','es','de')
bad={'archaic','obsolete','rare','dialectal','vulgar','offensive','derogatory','slang','dated','pejorative'}
def norm(s): return unicodedata.normalize('NFC',str(s or '')).lower().replace('\u0301','').strip()
def reject(x): return (x or {}).get('disputed') or (x or {}).get('status') in ('rejected','disputed')
def pos(e): return e.get('part_of_speech') or ((e.get('legacy_source') or {}).get('raw') or {}).get('part_of_speech')
def canon_pos(x): return POS.get(x,x)
def known_pos(x): return canon_pos(x) in set(POS.values())|{'proper_noun'}
def pictured(e): return any(v.get('src') for s in ((e.get('illustrations') or {}).get('senses') or []) for v in (s.get('variants') or []))
def age(e):
    s=e.get('selection') or {}
    return (s.get('familiarity_resolution') or {}).get('estimated_aoa') or (((s.get('familiarity') or {}).get('components') or {}).get('aoa') or {}).get('value')
def weight(e): return (e.get('selection') or {}).get('base_weight') or 0
def common(values):
    values=set(values)
    return next(iter(values)) if len(values)==1 and None not in values else None
def records(path):
    op=gzip.open if path.suffix=='.gz' else open
    with op(path,'rt',encoding='utf-8') as stream:
        for line in stream:
            if line.strip(): yield json.loads(line)
def digest(path):
    h=hashlib.sha256()
    with path.open('rb') as f:
        for chunk in iter(lambda:f.read(1024*1024),b''): h.update(chunk)
    return h.hexdigest()
stats=Counter(); issues=[]; eligible=[]
for e in db['entries']:
    if e.get('language')!='ru' or e.get('kind')!='word' or e.get('same_lexical_meaning_as') or reject(e.get('editorial')): continue
    eligible.append(e)
    lemma=norm(e['lemma'])
    if not re.fullmatch(r'[а-яё]+(?:-[а-яё]+)*',lemma):
        stats['non_single_word']+=1; continue
    m=e.get('morphology') or {'status':'automatic_candidate_needs_review','data':{}}
    data=m.get('data') or {}
    if reject(data.get('automatic_proposal')) or reject(data.get('part_of_speech_review')): continue
    parses=[p for p in morph.parse(lemma) if p.is_known and p.normal_form==lemma]
    hint=canon_pos(pos(e))
    candidates=[p for p in parses if POS.get(p.tag.POS)==hint] if known_pos(hint) else parses
    if not candidates or not common(POS.get(p.tag.POS) for p in candidates):
        stats['pos_unresolved']+=1
        issues.append({'id':e['id'],'lemma':e['lemma'],'reason':'no_consensus_part_of_speech','candidates':sorted({str(p.tag) for p in parses})});continue
    part=common(POS.get(p.tag.POS) for p in candidates)
    if not known_pos(pos(e)):
        e['part_of_speech']=part;stats['pos_filled']+=1
    elif not e.get('part_of_speech') and known_pos(hint):
        e['part_of_speech']=hint;stats['pos_filled_from_legacy']+=1
    if part=='noun':
        nom=[p for p in candidates if p.tag.case=='nomn']
        if nom: candidates=nom
    fields={}
    for attr in ('animacy','gender','aspect','transitivity','number','person','tense','mood','voice','case'):
        v=common(getattr(p.tag,attr,None) for p in candidates)
        if v is not None: fields[attr]=v
    # Inherent features vs inflected surface features are kept distinct.
    features={k:v for k,v in fields.items() if k in ('animacy','gender','aspect','transitivity')}
    surface={k:v for k,v in fields.items() if k not in features}
    alltags=set.intersection(*(set(p.tag.grammemes) for p in candidates))
    if part=='noun':
        if 'Sgtm' in alltags: features['number_class']='singular_only'
        if 'Pltm' in alltags: features['number_class']='plural_only'
        if 'Abst' in alltags or 'Coll' in alltags: features['semantic_class']='abstract' if 'Abst' in alltags else 'collective'
        if data.get('counting_enabled') is True: features['countability']='countable'
        elif 'Abst' in alltags or 'Sgtm' in alltags: features['countability']='not_regularly_countable'
        # Plural morphology alone does not establish semantic countability.
    if part=='verb':
        features['reflexive']=lemma.endswith(('ся','сь'))
    paradigms=[ext.all_forms(p) for p in candidates]
    forms={}
    if paradigms:
        for k in set.intersection(*(set(p) for p in paradigms)):
            v=common(p[k] for p in paradigms)
            if v and not reject((data.get('form_reviews') or {}).get(k)): forms[k]=v
    if part=='noun':
        if 'Sgtm' in alltags: forms={k:v for k,v in forms.items() if not k.endswith('_plur')}
        if 'Pltm' in alltags: forms={k:v for k,v in forms.items() if not k.endswith('_sing')}
    if part=='verb' and features.get('aspect')=='impf' and all(p.tag.POS=='INFN' for p in candidates):
        for k,aux in {'future_1sg':'буду','future_2sg':'будешь','future_3sg':'будет','future_1pl':'будем','future_2pl':'будете','future_3pl':'будут'}.items():
            if k not in forms and not reject((data.get('form_reviews') or {}).get(k)): forms[k]=aux+' '+lemma
    grammar={'part_of_speech':part,'features':features,'surface_features':surface,'grammemes':sorted(alltags),'forms':dict(sorted(forms.items())),'status':'machine_checked','source':'pymorphy3_2.0.6','method':'exact_dictionary_lemma_feature_and_case_consensus'}
    if data.get('lexical_consensus')!=grammar:
        data['lexical_consensus']=grammar; m['data']=data;e['morphology']=m;stats['lexical_entries_enriched']+=1;stats['paradigm_values']+=len(forms)
        for k in features:stats['feature_'+k]+=1
# Translation selection: all illustrated words and high-priority familiar vocabulary.
priority=sorted(eligible,key=lambda e:(not pictured(e),-weight(e),e['id']))
main=[e for i,e in enumerate(priority) if pictured(e) or i<600 or (isinstance(age(e),(int,float)) and age(e)<=7)]
by_key=defaultdict(list)
for e in main:
    p=canon_pos(pos(e))
    if known_pos(p):by_key[(norm(e['lemma']),p)].append(e)
# Need translation sense labels and POS; keep ambiguous candidates for review.
evidence=defaultdict(lambda:defaultdict(dict)); senses=defaultdict(set); hashes={'ru':digest(ru_path),'en':digest(en_path)}
def add(key,lang,word,source,sense,tags):
    text=unicodedata.normalize('NFC',str(word or '')).strip()
    if not text or len(text)>80 or not re.fullmatch(r"[A-Za-zÀ-ÖØ-öø-ÿĀ-žŒœß’' -]+",text):return
    if set(tags)&bad:return
    q=evidence[key][lang].setdefault(text,{'text':text,'sources':set(),'senses':set(),'tags':set()})
    q['sources'].add(source);q['senses'].add(sense or '');q['tags'].update(tags)
for edition,path in [('ru',ru_path),('en',en_path)]:
    for row in records(path):
        if row.get('lang_code')!='ru':continue
        key=(norm(row.get('word')),WPOS.get(row.get('pos')))
        if key not in by_key:continue
        real=[s for s in (row.get('senses') or []) if not (set(s.get('tags') or [])&bad) and not s.get('form_of') and not s.get('alt_of') and s.get('glosses')]
        for ss in real:
            senses[(key,edition)].add(' / '.join(ss.get('glosses') or []))
        for tr in (row.get('translations') or []):
            l=tr.get('lang_code') or tr.get('code')
            if l in LANGS:add(key,l,tr.get('word'),edition,str(tr.get('sense') or tr.get('sense_index') or ''),tr.get('tags') or [])
        # English edition gives English glosses even when no translation table exists.
        if edition=='en' and len(real)==1:
            for gloss in real[0].get('glosses') or []:
                if re.fullmatch(r"[A-Za-z][A-Za-z' -]{0,35}",gloss) and len(gloss.split())<=3:
                    add(key,'en',gloss,'en',' / '.join(real[0].get('glosses') or []),real[0].get('tags') or [])
# Foreign entry metadata (gender, countability, number, IPA) from native Russian dump where present.
needed={(l,norm(w)) for key,langs in evidence.items() for l,choices in langs.items() for w in choices}
foreign=defaultdict(list)
for row in records(ru_path):
    k=(row.get('lang_code'),norm(row.get('word')))
    if k not in needed:continue
    tags=set(row.get('tags') or [])
    for s in row.get('senses') or []:tags.update(s.get('tags') or [])
    sounds=[x.get('ipa') for x in row.get('sounds') or [] if x.get('ipa')]
    foreign[k].append({'pos':row.get('pos'),'tags':tags,'ipa':sounds})
def metadata(lang,word,part,source_tags):
    rows=[r for r in foreign[(lang,norm(word))] if WPOS.get(r['pos'])==part]
    tags=set(source_tags)| (set.intersection(*(r['tags'] for r in rows)) if rows else set())
    out={'part_of_speech':part}
    genders=tags&{'masculine','feminine','neuter'}
    if len(genders)==1:out['gender']=next(iter(genders))
    if 'uncountable' in tags and 'countable' not in tags:out['countable']=False
    if 'countable' in tags and 'uncountable' not in tags:out['countable']=True
    if 'plural' in tags and 'singular' not in tags:out['number']='plural'
    if 'singular' in tags and 'plural' not in tags:out['number']='singular'
    ipa={p for r in rows for p in r['ipa']}
    if len(ipa)==1:out['ipa']=next(iter(ipa))
    if part=='noun' and out.get('countable') is True and out.get('number')!='plural':
        g=out.get('gender')
        if lang=='fr' and g in ('masculine','feminine'):out['article']='un' if g=='masculine' else 'une'
        if lang=='es' and g in ('masculine','feminine'):out['article']='un' if g=='masculine' else 'una'
        if lang=='de' and g in ('masculine','feminine','neuter'):out['article']='eine' if g=='feminine' else 'ein'
        if lang=='en' and out.get('ipa'):
            first=out['ipa'].strip('/[]ˈˌ ')[0:1]
            if first:out['article']='an' if first in 'aeiouæɑɒɔəɛɜɪʊʌ' else 'a'
    return out
for key,entries in by_key.items():
    for e in entries:
        tr=e.get('translations') or {}
        if not isinstance(tr,dict):continue
        proposals=e.get('translation_candidates') or {}
        if not isinstance(proposals,dict):continue
        for lang in LANGS:
            if tr.get(lang):continue
            choices=evidence[key][lang]
            ranked=sorted(choices.values(),key=lambda x:(-len(x['sources']),-zipf_frequency(x['text'],lang),x['text']))
            if not ranked:continue
            clean=[{'text':x['text'],'sources':sorted(x['sources']),'senses':sorted(x['senses']),'tags':sorted(x['tags'])} for x in ranked[:20]]
            unique_sense=all(len(senses[(key,edition)])<=1 for edition in ('en','ru'))
            same_entry=len(entries)==1
            single_group=all(len({s for x in ranked if edition in x['sources'] for s in x['senses'] if s})<=1 for edition in ('en','ru'))
            # A unique target or corroborated synonym within a single lexical meaning.
            chosen=ranked[0]
            supported=len(chosen['sources'])>1 or len(ranked)==1
            if same_entry and unique_sense and single_group and supported:
                item={'text':chosen['text'],**metadata(lang,chosen['text'],key[1],chosen['tags']),'status':'machine_checked','source':'Wiktionary via Kaikki/Wiktextract','source_pages':['https://'+s+'.wiktionary.org/wiki/'+quote(e['lemma']) for s in sorted(chosen['sources'])],'source_sha256':{s:hashes[s] for s in sorted(chosen['sources'])},'license':'https://creativecommons.org/licenses/by-sa/4.0/'}
                tr[lang]=item;stats['translation_'+lang]+=1
            else:
                proposals[lang]={'status':'needs_review','candidates':clean,'source':'Wiktionary via Kaikki/Wiktextract','source_sha256':hashes,'license':'https://creativecommons.org/licenses/by-sa/4.0/'}
                stats['translation_review_'+lang]+=1
        if tr:e['translations']=tr
        if proposals:e['translation_candidates']=proposals
dest.write_text(json.dumps(db,ensure_ascii=False),encoding='utf-8')
out={'entries':len(eligible),'translation_priority':len(main),'statistics':dict(stats),'issues':issues,'source_sha256':hashes}
report.write_text(json.dumps(out,ensure_ascii=False,indent=2),encoding='utf-8')
print(json.dumps({k:v for k,v in out.items() if k!='issues'},ensure_ascii=False))
