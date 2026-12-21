"""Build the digital reader and the library's on-demand indexes from public data."""
from collections import Counter, defaultdict
from hashlib import sha256
from pathlib import Path
import gzip
import json
import lzma
import re
import shutil

SOURCE = Path(__file__).resolve().parents[1]/"data"/"reader"


def sha(path):
    return sha256(path.read_bytes()).hexdigest()


def check(ok, message):
    if not ok:
        raise ValueError(message)


def obj(path, key):
    markup = path.read_text()
    prefix = "volumes["+json.dumps(key)+"]="
    check(markup.startswith(prefix) and markup.endswith(";\n"), path)
    return json.loads(markup[len(prefix):-2])


def compact(data):
    return json.dumps(data,ensure_ascii=False,separators=(",",":"))


def prepare_catalog(web,library):
    assets=web/"assets"
    (assets/"pointers").mkdir(exist_ok=True)
    catalog=[]
    search={}
    for row in library["roots"]:
        slug=row["id"]
        basic={k:row[k] for k in ("id","letters","title","subtitle","forms","order")}
        catalog.append(dict(basic,referenceCount=len(row["references"])))
        search[slug]=" ".join(s["title"]+" "+re.sub("<[^>]*>"," ",s["html"]) for s in row["sections"])
        path="assets/pointers/"+slug+".json"
        (web/path).write_text(compact({k:row[k] for k in ("references","referenceLinks")}))
    (assets/"catalog.json").write_text(compact({"roots":catalog}))
    plain=compact(search).encode()
    (assets/"search.json").write_bytes(plain)
    (assets/"search.bin").write_bytes(gzip.compress(plain,compresslevel=6,mtime=0))


def save(path,key,data):
    path.write_text("volumes["+json.dumps(key)+"]="+compact(data)+";\n")


def indexes(reader):
    split=[]
    (reader/"lines").mkdir(exist_ok=True)
    (reader/"parts").mkdir(exist_ok=True)
    for file in sorted((reader/"chapters").glob("*.js")):
        if file.stat().st_size<=160000: continue
        ch=file.stem
        split.append(ch)
        data=obj(file,"chapter/"+ch)
        lines={}
        group={}
        idx=1
        count=0
        for n,v in data.items():
            if count>=180:
                save(reader/f"parts/{ch}-{idx}.js",f"parts/{ch}-{idx}",group)
                group={}
                count=0
                idx+=1
            pieces=[]
            for word in v["pieces"]:
                if isinstance(word,str):
                    pieces.append(word)
                else:
                    flag=any(p.get("study") or p.get("branches") for p in word["parts"])
                    pieces.append([word["id"].rsplit(":",1)[1],word["surface"],int(flag)])
                    count+=1
            group[n]=v
            lines[n]=dict(p=pieces,g=idx)
            if "note" in v: lines[n]["note"]=v["note"]
        save(reader/f"parts/{ch}-{idx}.js",f"parts/{ch}-{idx}",group)
        save(reader/f"lines/{ch}.js","lines/"+ch,lines)
    return split


def links(reader,library,counts):
    directory=obj(reader/"directory.js","directory")
    items={x["id"]:x for x in library["roots"]}
    check(set(items)==set(directory["studies"]) and len(items)==len(library["roots"]),"Root inventory")
    all_words={}
    passages=set()
    expected=Counter()
    for chapter in directory["chapters"]:
        data=obj(reader/("chapters/"+chapter+".js"),"chapter/"+chapter)
        for number,verse in data.items():
            ref=chapter+":"+number
            passages.add(ref)
            for piece in verse["pieces"]:
                if isinstance(piece,str):
                    continue
                w=piece["id"]
                check(w.startswith("quran-hafs:"+ref+":") and w not in all_words,w)
                all_words[w]=piece["surface"]
                for p in piece["parts"]:
                    if p.get("study") and number!="opening":
                        expected[p["study"],w,p["id"],p["base"],p["form"],p["scope"]]+=1

    count=Counter(studies=len(items),words=len(all_words),legacy_verses=len(library["verses"]))
    single={}
    by_kind=Counter()
    for slug,r in items.items():
        check(re.fullmatch("[a-z0-9-]+",slug),slug)
        study=obj(reader/("studies/"+slug+".js"),"study/"+slug)
        article=obj(reader/("articles/"+slug+".js"),"article/"+slug)
        check(study["letters"]==r["letters"]==directory["studies"][slug]["letters"],slug)
        check(r["sections"]==article,"Rebuild approved reader for "+slug)
        locations=defaultdict(list)
        for o in study["occurrences"]:
            w=o["word"]
            check(o["text"]==all_words[w] and o["base"] in study["entries"],w)
            expected[slug,w,o["component"],o["base"],o["form"],o["scope"]]-=1
            ref,pos=w.removeprefix("quran-hafs:").rsplit(":",1)
            check(re.fullmatch(r"[1-9]\d*(?:\+[1-9]\d*)?",pos),w)
            locations[ref].append(pos)
            count["occurrences"]+=1
        refs=set(r["references"])
        ctx=set(study["context"])
        check(not ctx.intersection(locations) and len(ctx)==len(study["context"]),slug)
        check(ctx | set(locations)==refs==set(r["referenceLinks"]) and refs <= passages,slug)
        check(len(refs)==len(r["references"]),slug)
        check(all(r["referenceLinks"][ref].get("fa") for ref in refs),slug)
        quoted=re.findall(r'<blockquote\b[^>]*\bdata-reference="([^"]+)"',"\n".join(s["html"] for s in article))
        check(ctx<=set(quoted)<=refs,slug)
        count["references"]+=len(refs)
        count["context"]+=len(ctx)
        by_kind["quotes"]+=len(quoted)
        # No ranking of analyses: when there is more than one target, open the verse.
        single[slug]={ref:positions[0] for ref,positions in locations.items() if len(positions)==1}
        by_kind["word_targets"]+=len(single[slug])
        by_kind["multiple_positions"]+=len(locations)-len(single[slug])
    check(not any(expected.values()),"Reader occurrence mismatch")
    check(dict(count,**by_kind)==counts,dict(count))
    return single,dict(count,**by_kind)


def build_reader(web):
    library=json.loads((web/"assets/data.json").read_bytes())
    manifest=json.loads((SOURCE/"manifest.json").read_bytes())
    check(sha(SOURCE/"directory.json")==manifest["directory"],"Directory integrity")
    directory=json.loads((SOURCE/"directory.json").read_bytes())
    reader=web/"quran"
    for name in ["chapters","studies","articles","lines","parts"]:
        dest=reader/name
        dest.mkdir(exist_ok=True)
        for old in dest.glob("*.js"):
            old.unlink()
    shutil.copytree(web/"assets/fonts",reader/"fonts",dirs_exist_ok=True)
    save(reader/"directory.js","directory",directory)
    chapters=set()
    studies={}
    for name,digest in manifest["packs"].items():
        check(re.fullmatch(r"(?:studies|chapters-[0-9]{3}-[0-9]{3})[.]json[.]xz",name),name)
        path=SOURCE/name
        check(sha(path)==digest,name)
        records=json.loads(lzma.decompress(path.read_bytes()))
        if name=="studies.json.xz":
            studies=records
            continue
        for n,data in records.items():
            check(n in directory["chapters"] and n not in chapters,n)
            check({k for k in data if k!="opening"}=={str(i+1) for i in range(directory["chapters"][n]["count"])},n)
            chapters.add(n)
            save(reader/"chapters"/(n+".js"),"chapter/"+n,data)
    check(chapters==set(directory["chapters"])=={str(i+1) for i in range(114)},"Chapter inventory")
    check(set(studies)==set(directory["studies"])==set(manifest["articles"]),"Study inventory")
    verified=[]
    for root in library["roots"]:
        slug=root["id"]
        check(re.fullmatch("[a-z0-9-]+",slug),slug)
        save(reader/"articles"/(slug+".js"),"article/"+slug,root["sections"])
        if slug in studies:
            check(sha256(compact(root["sections"]).encode()).hexdigest()==manifest["articles"][slug],
                  "Update the reader for the revised article "+slug)
            verified.append(root)
            save(reader/"studies"/(slug+".js"),"study/"+slug,studies[slug])
    # Additions to the library can link to verses immediately. Word-level links
    # are generated only for the independently checked digital studies.
    single,stats=links(reader,dict(library,roots=verified),manifest["counts"])
    check(stats==manifest["counts"],stats)
    (web/"assets/quran-links.js").write_text("export const single="+json.dumps(single,sort_keys=True,separators=(",",":"))+";\n")
    prepare_catalog(web,library)
    split=indexes(reader)
    script=reader/"reader.js"
    script.write_text(script.read_text().replace("SPLIT_CHAPTERS",compact(split)))
    check("const splitChapters=new Set("+compact(split)+");" in script.read_text(),"Reader index")
    print("Verified reader",stats)
