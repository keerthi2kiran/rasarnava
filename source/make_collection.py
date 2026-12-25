# Makes collection.js (one entry per composition) from the published list of the Swara Sahitya site.
# Run again when that site grows:  python source/make_collection.py songs.json collection.js   (songs.json: https://swarasahitya.rasarnava.org/static/songs.json)
import json,sys
r=json.load(open(sys.argv[1],encoding="utf8"))
def top(key,names): return [names.index(s[key]) if s[key] in names else len(names) for s in r]
L=top("l",["Telugu","Kannada","Sanskrit","Tamizh"])
K=top("ty",["Krithis","Keerthanas","Varnams","Nottuswaras","Geethams"])
C=top("c",["Tyagaraja","Annamacharya","Muthuswami Dikshitar","Purandara Dasa","Kanaka Dasa"])
cs=sorted({s["ck"] or s["c"] for s in r}); rs=sorted({s["rk"] or s["r"] for s in r})
rows=[[s["f"][:-5],s["k"] or s["t"],cs.index(s["ck"] or s["c"]),rs.index(s["rk"] or s["r"]),f"{L[i]}{K[i]}{C[i]}{0 if s.get('n') else 1}"] for i,s in enumerate(r)]
open(sys.argv[2],"w",encoding="utf8",newline="\n").write("window.COLLECTION="+json.dumps({"composers":cs,"ragas":rs,"songs":rows},ensure_ascii=False,separators=(",",":"))+";\n")
print(len(rows),"songs,",sum(1 for s in r if s.get("n")),"with notation")
