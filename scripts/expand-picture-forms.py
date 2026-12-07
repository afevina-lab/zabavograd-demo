#!/usr/bin/env python3
"""Fill illustrated nouns from independently agreeing dictionary paradigms and explicit diminutive relations."""
import sys,json,gzip,re,hashlib,unicodedata
from pathlib import Path
from collections import defaultdict,Counter
import pymorphy3
from wordfreq import zipf_frequency
src,en_path,ru_path,dest,report=map(Path,sys.argv[1:6])
db=json.loads(src.read_text())
morph=pymorphy3.MorphAnalyzer()
def norm(s): return unicodedata.normalize('NFC',str(s or '')).lower().replace('\u0301','').strip()
def pictured(e): return any(v.get('src') for s in (e.get('illustrations') or {}).get('senses',[]) or [] for v in (s.get('variants') or []))
def noun(e): return (e.get('part_of_speech') or ((e.get('legacy_source') or {}).get('raw') or {}).get('part_of_speech') or (((e.get('morphology') or {}).get('data') or {}).get('automatic_proposal') or {}).get('part_of_speech')) in ('noun','NOUN')
def protected(e): return e.get('same_lexical_meaning_as') or (e.get('editorial') or {}).get('disputed') or (e.get('editorial') or {}).get('status') in ('rejected','disputed')
def rejected(r): return (r or {}).get('disputed') or (r or {}).get('status') in ('rejected','disputed')
scope=[e for e in db['entries'] if e.get('language')=='ru' and e.get('kind')=='word' and noun(e) and pictured(e) and not protected(e)]
bases=defaultdict(list)
for e in db['entries']:
    if e.get('language')=='ru' and noun(e) and not e.get('same_lexical_meaning_as'): bases[norm(e['lemma'])].append(e)
target={norm(e['lemma']) for e in scope}
evidence=defaultdict(lambda:defaultdict(set)); reverse=defaultdict(set); hashes={}; stats=Counter(); details=[]
bad={'derogatory','pejorative','offensive','vulgar','obsolete','archaic','dialectal','rare','slang','ironic','humorous'}
bad_ru=re.compile(r'устар|бран|пренебр|уничиж|вульг|обсцен|диалект|редк\.|жаргон|иронич|шутлив',re.I)
explicit_ru=re.compile(r'^(?:уменьшительно[- ]ласкательное|уменьшительное|ласкательное|уменьш\.?[- ]ласк\.?|уменьш\.?|ласк\.?)\s+(?:форма\s+)?(?:к|от)\s+([а-яё́-]+)\s*[.;]?$' ,re.I)
valid=re.compile(r'^[а-яё]+(?:-[а-яё]+)*$')
for lang,path in [('en',en_path),('ru',ru_path)]:
    h=hashlib.sha256()
    with path.open('rb') as raw:
        for chunk in iter(lambda:raw.read(1024*1024),b''): h.update(chunk)
    hashes[lang]=h.hexdigest()
    op=gzip.open if path.suffix=='.gz' else open
    with op(path,'rt',encoding='utf-8') as stream:
        for line in stream:
            row=json.loads(line)
            if row.get('lang_code')!='ru' or row.get('pos')!='noun': continue
            child=norm(row.get('word'))
            if not valid.fullmatch(child): continue
            for sense in (row.get('senses') or []):
                tags=set((sense.get('tags') or []))
                glosses=(sense.get('glosses') or [])
                if tags&bad or any(bad_ru.search(x) for x in (sense.get('raw_tags') or [])+glosses): continue
                parents=set()
                if tags&{'diminutive','endearing','affectionate','hypocoristic'}:
                    parents.update(norm(x.get('word')) for x in (sense.get('form_of') or []))
                if lang=='ru':
                    for gloss in glosses:
                        match=explicit_ru.fullmatch(gloss.strip())
                        if match: parents.add(norm(match.group(1)))
                    if any(re.match(r'^(уменьш|ласкат)',x,re.I) for x in (sense.get('raw_tags') or [])):
                        parents.update(norm(x.get('word')) for x in (sense.get('form_of') or []))
                for base in parents:
                    if not valid.fullmatch(base) or base==child: continue
                    reverse[child].add(base)
                    if base in target: evidence[base][child].add(lang);stats['dictionary_links_'+lang]+=1
    if not stats['dictionary_links_'+lang]: print('WARNING: no explicit diminutive links from '+lang, file=sys.stderr)
for e in scope:
    lemma=norm(e['lemma']); m=e.get('morphology') or {'status':'automatic_candidate_needs_review','data':{}}; e['morphology']=m
    if m.get('data') is None: m['data']={}
    data=m['data']; row={'id':e['id'],'lemma':e['lemma']}
    # Consensus by individual case, not by entire paradigm: no new value on conflicting parses.
    parses=[p for p in morph.parse(lemma) if p.is_known and p.normal_form==lemma and p.tag.POS=='NOUN' and 'nomn' in p.tag and 'sing' in p.tag and not set(p.tag.grammemes)&{'Name','Surn','Patr','Geox','Sgtm','Pltm','Abst','Coll'}]
    # Do not silently drop an alternative with a different lexical number/animacy.
    all_exact=[p for p in morph.parse(lemma) if p.is_known and p.normal_form==lemma and p.tag.POS=='NOUN' and 'nomn' in p.tag]
    if parses and len(parses)==len(all_exact):
        forms={}
        for key,req in [('nomn_sing',{'nomn','sing'}),('nomn_plur',{'nomn','plur'}),('gent_sing',{'gent','sing'}),('gent_plur',{'gent','plur'})]:
            values=[p.inflect(req) for p in parses]
            if all(values) and len({v.word for v in values})==1 and not rejected((data.get('form_reviews') or {}).get(key,{})):
                forms[key]=values[0].word
        genders={p.tag.gender for p in parses}
        gram='NOUN'+(','+next(iter(genders)) if len(genders)==1 and None not in genders else '')
        if len(forms)>1 and not rejected(data.get('automatic_proposal',{})):
            candidate={'status':'machine_checked','source':'pymorphy3_2.0.6','method':'unanimous_exact_dictionary_noun_parses_per_case','forms':forms,'grammemes':gram}
            if data.get('picture_form_consensus')!=candidate:
                data['picture_form_consensus']=candidate;stats['morphology_consensus']+=1
            row['consensus']=forms
    else: row['morphology_reason']='no_unambiguous_dictionary_number'
    if not data.get('diminutive') and not data.get('external_diminutive') and not rejected((data.get('form_reviews') or {}).get('diminutive',{})):
        choices=[c for c in evidence[lemma] if reverse[c]=={lemma} and len(bases[lemma])==1]
        # Lexical attestation is mandatory; corpus frequency ranks real alternatives only.
        ranked=sorted(choices,key=lambda c:(-zipf_frequency(c,'ru'),-len(evidence[lemma][c]),len(c),c))
        if ranked:
            child=ranked[0]; langs=sorted(evidence[lemma][child]); lang='ru' if 'ru' in langs else 'en'
            data['external_diminutive']={'value':child,'status':'machine_checked','source':'Wiktionary contributors via Kaikki/Wiktextract','source_page':'https://'+lang+'.wiktionary.org/wiki/'+__import__('urllib.parse',fromlist=['quote']).quote(child),'source_sha256':hashes[lang],'license':'https://creativecommons.org/licenses/by-sa/4.0/','method':'explicit_diminutive_relation_ranked_by_wordfreq','alternatives':ranked[1:],'zipf':zipf_frequency(child,'ru')}
            stats['diminutives_added']+=1;row['diminutive']=child
        else: row['diminutive_reason']='no_explicit_unique_base_link' if not evidence[lemma] else 'ambiguous_base_or_relation'
    details.append(row)
dest.write_text(json.dumps(db,ensure_ascii=False),encoding='utf-8')
report.write_text(json.dumps({'scope':len(scope),'stats':dict(stats),'rows':details,'source_sha256':hashes},ensure_ascii=False,indent=2),encoding='utf-8')
print(json.dumps({'scope':len(scope),**stats},ensure_ascii=False))
