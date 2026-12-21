"""Build a static reading interface from the preserved Forqan snapshot."""
from pathlib import Path
import json, re, tarfile, shutil, html
import sys
BASE=Path(__file__).resolve().parent.parent
IMP=BASE/'imports/explore-forqan'
OUT=BASE/'dist'
OUT.mkdir(exist_ok=True)
shutil.copytree(BASE/'web', OUT, dirs_exist_ok=True)
def publish_library():
 snapshot=json.loads((BASE/'data/library.json').read_text())
 # Keep editorial provenance in the repository, outside the public payload.
 snapshot={k:v for k,v in snapshot.items() if k in ['roots','verses','attribution']}
 public_fields={'id','letters','title','subtitle','forms','sections','references','referenceLinks','order'}
 snapshot['roots']=[{k:v for k,v in root.items() if k in public_fields} for root in snapshot['roots']]
 (OUT/'assets/data.json').write_text(json.dumps(snapshot,ensure_ascii=False))
if '--refresh-import' not in sys.argv:
 publish_library()
 from reader import build_reader
 build_reader(OUT)
 (OUT/'.nojekyll').touch()
 print('Built static site from versioned library snapshot.')
 sys.exit(0)
from bs4 import BeautifulSoup, NavigableString
sample=json.loads((IMP/'root-structure-review/sample.json').read_text())
reviews={r['id']:r for r in json.loads((IMP/'root-structure-review/chronological-review.json').read_text())['reviews']}
ids={r['id'] for r in sample['roots']}
files={}
with tarfile.open(IMP/'forqan-source.tar.gz') as archive:
 for member in archive:
  if not member.isfile(): continue
  n=member.name
  if (n.startswith('quran-terminology/fa/roots/') and n.split('/')[3] in ids and n.endswith('index.html')) or (n.startswith('quran-reflection/fa/') and n.endswith('.html')):
   files[n]=archive.extractfile(member).read().decode()
  elif n in ['assets/fonts/Vazirmatn-Regular.woff2','assets/fonts/Vazirmatn-Bold.woff2','assets/fonts/AmiriQuran.ttf']:
   dest=OUT/n;dest.parent.mkdir(parents=True,exist_ok=True);dest.write_bytes(archive.extractfile(member).read())
  elif ('license' in n.lower() or 'ofl-' in n.lower()) and 'font' in n.lower():
   dest=OUT/n;dest.parent.mkdir(parents=True,exist_ok=True);dest.write_bytes(archive.extractfile(member).read())
def esc(s):return html.escape(str(s),quote=True)
def refs_from_url(url):
 m=re.search(r'/quran-reflection/(?:fa|en)/(\d+)-[^/]+/#ayah-(\d+)',url)
 return f'{int(m[1])}:{int(m[2])}' if m else None
roots=[]; needed=set()
for record in sample['roots']:
 rid=record['id'];source=files[f'quran-terminology/fa/roots/{rid}/index.html']
 soup=BeautifulSoup(source,'html.parser');rootrefs=set()
 def render(node):
  if isinstance(node,NavigableString):return esc(node)
  if node.name in ['script','style','nav']:return ''
  if node.has_attr('data-quran-verses'):
   refs=re.findall(r'\d+:\d+',node['data-quran-verses']);rootrefs.update(refs)
   return '<div class="verse-links">'+''.join(f'<button class="verse-ref" data-verse="{r}">{r} <span>قرآن</span></button>' for r in refs)+'</div>'
  inner=''.join(render(c) for c in node.children)
  if node.name=='a':
   href=node.get('href','');ref=refs_from_url(href)
   if ref:
    rootrefs.add(ref);return f'<button class="inline-ref" data-verse="{ref}">{inner}</button>'
   url=re.search(r"['\"](/[^'\"]+)['\"]",href)
   if url:href='https://forqan.co'+url[1]
   elif href.startswith('/'):href='https://forqan.co'+href
   local=re.search(r'/quran-terminology/(?:fa|en)/roots/([^/]+)/',href)
   if local and local[1] in ids:return f'<a href="#/root/{esc(local[1])}">{inner}</a>'
   if href.startswith(('https://','http://')):return f'<a href="{esc(href)}" target="_blank" rel="noopener noreferrer">{inner}</a>'
   return inner
  if node.name in ['h2','h3','h4','p','ul','ol','li','strong','em','blockquote','table','thead','tbody','tr','td','th','br','sup']:
   attrs=''
   if node.get('lang') in ['ar','fa','en']:attrs+=f' lang="{node["lang"]}"'
   if node.get('dir') in ['rtl','ltr']:attrs+=f' dir="{node["dir"]}"'
   keep=[c for c in node.get('class',[]) if c in ['arabic-text','translation','root-definition']]
   if keep:attrs+=' class="'+' '.join(keep)+'"'
   return f'<{node.name}{attrs}>{inner}</{node.name}>'
  return inner
 sections=[];pending=[]
 frame=soup.select_one('.root-frame') or soup.select_one('.root-study-page') or soup
 def flush():
  if pending:
   content=''.join(pending)
   if BeautifulSoup(content,'html.parser').get_text(strip=True):
    sections.append({'title':'مقدمه' if not sections else 'یادداشت‌های تکمیلی','html':content})
   pending.clear()
 for sec in frame.children:
  if isinstance(sec,NavigableString):continue
  if sec.name in ['header','nav','style','script','footer']:continue
  if sec.name=='section':
   flush()
   heading=sec.find(['h2','h3']);title=heading.get_text(' ',strip=True) if heading else 'مقدمه'
   content=render(sec)
   if BeautifulSoup(content,'html.parser').get_text(strip=True):sections.append({'title':title,'html':content})
  else:pending.append(render(sec))
 flush()
 # Read explicit verse citations, including Persian/Arabic digits, without
 # inferring occurrences from prose or expanding ambiguous verse ranges.
 for link in soup.select('a[href]'):
  ref=refs_from_url(link['href'])
  if ref:rootrefs.add(ref)
 digits=str.maketrans('۰۱۲۳۴۵۶۷۸۹٠١٢٣٤٥٦٧٨٩','01234567890123456789')
 for citation in soup.select('.verse-ref'):
  for chapter,verse in re.findall(r'(\d+)\s*:\s*(\d+)',citation.get_text().translate(digits)):
   rootrefs.add(f'{int(chapter)}:{int(verse)}')
 forms=[e.get_text(' ',strip=True) for e in soup.select('.morph-form')]
 subtitle=soup.select_one('.root-subtitle, .root-summary')
 letters=re.search(r'(?:ریشه(?:ٔ)?\s*(?:قرآنی)?\s*[«]?)([ء-يکگپچژ\s]+)',record['title'])
 # Root letters are the consecutive single-character tokens in the existing title.
 tokens=re.findall(r'(?<!\S)[أإآء-يکگپچژ](?!\S)',record['title'].replace('«',' ').replace('»',' ').replace('؛',' '))
 letters=' '.join(tokens[:len(rid.split('-'))]) or record['title']
 needed.update(rootrefs)
 roots.append({'id':rid,'letters':letters,'title':record['title'],'subtitle':subtitle.get_text(' ',strip=True) if subtitle else '', 'forms':list(dict.fromkeys(forms)), 'sections':sections,'references':sorted(rootrefs,key=lambda x:tuple(map(int,x.split(':')))), 'summary':reviews[rid]['observed_content'],'requirement':reviews[rid]['structure_requirement'],'order':record['order'],'firstAdded':record['first_added'],'sourceHash':record['sha256']})
verses={}
for path,content in files.items():
 if not re.match(r'quran-reflection/fa/\d+-',path):continue
 chapter=int(path.split('/')[2].split('-')[0])
 if '/units/' in path and f'{chapter}:{int(Path(path).stem)}' not in needed:continue
 soup=BeautifulSoup(content,'html.parser')
 for unit in soup.select('.ayah-block'):
  try:ref=f"{chapter}:{int(unit.get('id','').split('-')[-1])}"
  except ValueError:continue
  if ref not in needed or ref in verses:continue
  ar=unit.find('p',class_='arabic-text',recursive=False);fa=unit.find('p',class_='farsi-verse',recursive=False)
  if ar:
   verses[ref]={'arabic':ar.get_text(' ',strip=True),'farsi':fa.get_text(' ',strip=True) if fa else '', 'status':unit.get('data-translation-status','unspecified'),'url':f'https://forqan.co/fa/quran/{chapter}/','source':'https://forqan.co/'+path.split('/units/')[0]+'/#'+unit['id']}
(OUT/'assets/data.json').write_text(json.dumps({'roots':roots,'verses':verses,'population':sample['population'],'commit':sample['commit']},ensure_ascii=False))
(OUT/'.nojekyll').touch()
(BASE/'data').mkdir(exist_ok=True)
shutil.copy2(OUT/'assets/data.json',BASE/'data/library.json')
shutil.copytree(OUT/'assets/fonts',BASE/'web/assets/fonts',dirs_exist_ok=True)
publish_library()

print(f'Built {len(roots)} roots, {len(verses)} canonical cited verses; {len(needed-set(verses))} references retain external fallback.')
