#!/usr/bin/env python3
"""Candidate analysis of existing surface forms, using the pinned library G2P."""
import json, sys, importlib.util
from pathlib import Path
from collections import Counter
root=Path(__file__).resolve().parent
spec=importlib.util.spec_from_file_location('analyzer',root/'analyze-pending-words.py')
a=importlib.util.module_from_spec(spec);spec.loader.exec_module(a)
accentor,transcriber=a.g2p_components()
if not accentor or not transcriber: raise RuntimeError('G2P not initialized')
source=json.loads(Path(sys.argv[1]).read_text(encoding='utf8'))
cache={}; rows=[]; issues=[]; stats=Counter()
vowels=set('аоуыэи')
def analyze(label):
    if label not in cache:
        p=a.g2p_proposal(label,accentor,transcriber)
        t=p.get('sound_tokens') or []
        vs=[x for x in t if x in vowels]
        stress=p.get('stress_syllable',0)
        if p.get('status')=='candidate_needs_review' and t and 'V' not in t and 1<=stress<=len(vs) and len(vs)==p.get('syllables'):
            cache[label]={'sound_tokens':t,'stress_syllable':stress,'syllable_count':len(vs),'stressed_vowel':vs[stress-1],'accented':p.get('accented'),'source':'nsu-ai/russian_g2p','status':'automatic_candidate_needs_review'}
        else:
            cache[label]={'reason':p.get('reason') or 'invalid_analysis'}
    return cache[label]
for entry in source['entries']:
    for role,label in entry['forms'].items():
        stats['requested']+=1
        stats['requested_'+entry['pos']]+=1
        p=analyze(label)
        if 'reason' in p:
            issues.append({'id':entry['id'],'role':role,'label':label,'reason':p['reason']})
            stats['unresolved']+=1
        else:
            rows.append({'id':entry['id'],'role':role,'label':label,'profile':p})
            stats['calculated']+=1
            stats['calculated_'+entry['pos']]+=1
report={'source_sha256':source['source_sha256'],'statistics':dict(stats),'unique_surface_forms':len(cache),'reasons':dict(Counter(i['reason'] for i in issues)),'issues':issues}
Path(sys.argv[2]).write_text(json.dumps({'source_sha256':source['source_sha256'],'rows':rows},ensure_ascii=False),encoding='utf8')
Path(sys.argv[3]).write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf8')
print(json.dumps({k:v for k,v in report.items() if k!='issues'},ensure_ascii=False))
