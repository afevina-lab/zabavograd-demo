#!/usr/bin/env python3
"""Independent name paradigms; exact stress supplied by editorial seed.
Dictionary confirmation is preferred. Productive hypocoristics not present
in the dictionary are admitted only for ordinary, explicitly described
declensions. No guessed stress or unrelated common-noun homonym is used."""
import json,sys,importlib.util
from pathlib import Path
from collections import Counter
import pymorphy3
root=Path(__file__).resolve().parent
spec=importlib.util.spec_from_file_location('analyzer',root/'analyze-pending-words.py')
a=importlib.util.module_from_spec(spec);spec.loader.exec_module(a)
accentor,transcriber=a.g2p_components()
if not accentor or not transcriber: raise RuntimeError('G2P not initialized')
morph=pymorphy3.MorphAnalyzer()
seed=json.loads(Path(sys.argv[1]).read_text(encoding='utf8'))
vowels=set('аеёиоуыэюя'); phonv=set('аоуыэи')
cases=('nomn','gent','datv','accs','ablt','loct')
def declension(label,gender):
    s=label.lower()
    if s.endswith('а'):
        stem=s[:-1]; return [s,stem+('и' if stem[-1] in 'гкхжчшщ' else 'ы'),stem+'е',stem+'у',stem+('ей' if stem[-1] in 'жчшщц' else 'ой'),stem+'е']
    if s.endswith('я'):
        stem=s[:-1]
        if s.endswith('ия'): return [s,stem+'и',stem+'и',stem+'ю',stem+'ей',stem+'и']
        return [s,stem+'и',stem+'е',stem+'ю',stem+'ей',stem+'е']
    if gender!='masc': return None
    if s.endswith('ий'):
        stem=s[:-1];return [s,stem+'я',stem+'ю',stem+'я',stem+'ем',stem+'и']
    if s.endswith(('й','ь')):
        stem=s[:-1];return [s,stem+'я',stem+'ю',stem+'я',stem+'ем',stem+'е']
    if s[-1] not in vowels and s[-1] not in 'ъь':
        return [s,s+'а',s+'у',s+'а',s+'ом',s+'е']
    return None
# The seed deliberately avoids names with mobile stress or nonproductive
# declensions. These two terminal-stress names need stressed case endings.
special={'Илья':['илья+','ильи+','илье+','илью+','ильё+й','илье+'],
         'Андрей':['андре+й','андре+я','андре+ю','андре+я','андре+ем','андре+е'],
         'Сергей':['серге+й','серге+я','серге+ю','серге+я','серге+ем','серге+е'],
         'Матвей':['матве+й','матве+я','матве+ю','матве+я','матве+ем','матве+е']}
def add_accent(s,ordinal):
    n=0
    for i,c in enumerate(s):
        if c in vowels:
            n+=1
            if n==ordinal:return s[:i+1]+'+'+s[i+1:]
    return None
def profile(label,accent):
    p=a.g2p_proposal(label.lower(),accentor,transcriber,explicit_accent=accent)
    t=p.get('sound_tokens') or [];vs=[x for x in t if x in phonv];stress=p.get('stress_syllable',0)
    if p.get('status')!='candidate_needs_review' or not t or 'V' in t or not 1<=stress<=len(vs) or len(vs)!=p.get('syllables'):return None,p.get('reason') or 'invalid_analysis'
    return {'form_label':label,'sound_tokens':t,'stress_syllable':stress,'syllable_count':len(vs),'stressed_vowel':vs[stress-1],'accented':accent,'source':'nsu-ai/russian_g2p_with_editorial_name_stress','status':'automatic_candidate_needs_review'},None
out=[];issues=[];stats=Counter()
for r in seed:
    label=r['accent'].replace('+','')
    ordinal=sum(c in vowels for c in r['accent'].lower().split('+')[0])
    forms=declension(label,r['gender'])
    if forms is None:
        issues.append({'name':label,'family':r['family'],'reason':'unsupported_declension'});continue
    if label in special:forms=[s.replace('+','') for s in special[label]]
    # Exact proper-name readings only; never choose a generic noun parse.
    readings=[p for p in morph.parse(label.lower()) if p.normal_form==label.lower() and 'Name' in p.tag and p.tag.gender==r['gender']]
    dictionary=[]
    for p in readings:
        fs=[p.inflect({c,'sing'}) for c in cases]
        if all(fs): dictionary.append([x.word for x in fs])
    if dictionary and forms not in dictionary:
        issues.append({'name':label,'family':r['family'],'reason':'declension_disagreement','dictionary':dictionary,'editorial':forms});continue
    # In absence of a dictionary reading, the independently authored
    # regular name paradigm remains a candidate, not an external fact.
    status='dictionary_confirmed' if dictionary else 'editorial_regular_declension'
    profiles={};labels={};bad=[]
    for i,(case,s) in enumerate(zip(cases,forms)):
        role=case+'_sing';surface=s.capitalize()
        accent=special[label][i] if label in special else add_accent(s,ordinal)
        if not accent:bad.append({'role':role,'reason':'stress_not_available'});continue
        p,reason=profile(surface,accent)
        labels[role]=surface
        if p:profiles[role]=p
        else:bad.append({'role':role,'reason':reason})
    if bad:issues.append({'name':label,'family':r['family'],'reason':'phonetics_incomplete','forms':bad})
    if 'nomn_sing' not in profiles:continue
    stats[status]+=1;stats['profiles']+=len(profiles);stats['forms']+=len(labels)
    out.append({**r,'lemma':label,'forms':labels,'profiles':profiles,'morphology_source':status})
report={'requested':len(seed),'prepared':len(out),'stats':dict(stats),'issues':issues,'entries':out}
Path(sys.argv[2]).write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf8')
print(json.dumps({k:v for k,v in report.items() if k not in ('entries','issues')},ensure_ascii=False))
