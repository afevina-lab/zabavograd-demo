import csv,json,sys
from pathlib import Path
report=Path(sys.argv[1]);out=Path(sys.argv[2])
data=json.loads(report.read_text(encoding="utf-8"));rows=data["frequency_candidates"]
out.parent.mkdir(parents=True,exist_ok=True)
with out.open("w",encoding="utf-8-sig",newline="") as f:
    w=csv.writer(f,delimiter=";");w.writerow(["№","Слово","Возраст усвоения (AoA)","Zipf","Часть речи","Вес"])
    pos={"NOUN":"существительное","INFN":"глагол","ADJF":"прилагательное","ADVB":"наречие"}
    for i,r in enumerate(rows,1):w.writerow([i,r["lemma"],round(r["aoa"],2),r["zipf"],pos.get(r["part_of_speech"],r["part_of_speech"]),r["score"]])
print("Candidate rows:",len(rows))
