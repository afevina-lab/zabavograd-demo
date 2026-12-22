import pathlib,re,json,collections,subprocess,hashlib
pathlib.Path('audit').mkdir(exist_ok=True)
root=pathlib.Path('src')
files={str(p):p.read_text(errors='replace') for p in root.rglob('*') if p.suffix in ('.ts','.tsx','.css','.mjs')}
graph={}
findings=[]
for p,s in files.items():
    deps=[]
    for ref in re.findall(r"""(?:from\s*|import\s*(?:\(\s*)?|@import\s*)['"]([^'"]+)['"]""",s):
        if not ref.startswith('.'): continue
        base=pathlib.Path(p).parent/ref
        import os
        for candidate in [base,*[pathlib.Path(str(base)+ext) for ext in ('.ts','.tsx','.css','.mjs')],base/'index.ts',base/'index.tsx']:
            k=os.path.normpath(candidate)
            if k in files:
                deps.append(k);break
    graph[p]=sorted(set(deps))
    for n,line in enumerate(s.splitlines(),1):
        for kind,pattern in [('literal-color',r'#[0-9a-fA-F]{3,8}\b|\brgba?\('),('fixed-geometry',r'\b(?:width|height|gap|padding|margin|font-size|border-radius)\s*:\s*\d+(?:\.\d+)?px'),('inline-style',r'style=\{\{'),('native-button',r'<button\b'),('local-format-list',r"""\[\s*['"](?:image|word|outline|silhouette)['"]\s*,"""),('local-font',r'fontFamily\s*:|font-family\s*:')]:
            if re.search(pattern,line): findings.append(dict(file=p,line=n,kind=kind,excerpt=line.strip()[:240]))
def reach(p):
    seen=set();todo=list(graph.get(p,[]))
    while todo:
        q=todo.pop()
        if q in seen:continue
        seen.add(q);todo.extend(graph.get(q,[]))
    return seen
resources=[p for p in files if re.search(r'foundation/|visual/primitives/|registry\.|compatibility\.|task-catalog\.|task-presets\.|round-plan\.|board-layout\.|material-policy\.|themes\.|motion\.',p)]
consumers=[p for p in files if re.search(r'game-controllers/|phaser/|settings/.*Settings\.tsx|src/(Matching|Sorting|Maze|Sudoku|Conveyor|TaskSearch|MaterialSettings|ExerciseSettings|GameSelect|main)\.tsx',p)]
matrix={p:sorted(reach(p).intersection(resources)) for p in consumers}
reverse={r:[p for p in consumers if r in matrix[p]] for r in resources}
cycles=[p for p in graph if p in reach(p)]
duplicates=collections.defaultdict(list)
for p,s in files.items():
    for name in re.findall(r'--[\w-]+\s*:',s):duplicates[name.rstrip(':').strip()].append(p)
data=dict(source_commit=subprocess.check_output(['git','rev-parse','HEAD'],text=True).strip(),source_sha256=hashlib.sha256(json.dumps(files,sort_keys=True).encode()).hexdigest(),graph=graph,consumer_resources=matrix,resource_consumers=reverse,cycles=cycles,token_definitions={k:sorted(set(v)) for k,v in duplicates.items() if len(set(v))>1},review_candidates=findings)
pathlib.Path('audit/dependencies.json').write_text(json.dumps(data,ensure_ascii=False,indent=2))
report=['# Shared resource audit','Static import reachability is evidence of dependency, not proof of runtime propagation. Literal candidates require review.','',f'Files: {len(files)}; consumers: {len(consumers)}; resources: {len(resources)}; candidates: {len(findings)}','## Consumer matrix']
for p,rs in matrix.items():report += ['### '+p,*['- '+r for r in rs]]
report+=['## Cycles',*cycles,'## Resources without identified consumer',*[r for r,v in reverse.items() if not v],'## Review candidates by type',*[f'- {k}: {v}' for k,v in collections.Counter(f['kind'] for f in findings).items()]]
pathlib.Path('audit/report.md').write_text('\n'.join(report))
print('\n'.join(report[:5]))
