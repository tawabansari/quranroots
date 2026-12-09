"""Validate the publishable snapshot, citation resolution, and safe rendered markup."""
import json,re
from pathlib import Path
from html.parser import HTMLParser
base=Path(__file__).resolve().parent.parent
site=base/'dist'
d=json.loads((site/'assets/data.json').read_text())
assert d['roots']
assert len({r['id'] for r in d['roots']})==len(d['roots'])
class Check(HTMLParser):
 def handle_starttag(self,tag,attrs):
  assert tag not in {'script','iframe','style','object','form'},tag
  for k,v in attrs:
   assert not k.startswith('on'),k
   if k=='href':assert v.startswith(('https://','http://','#/root/')) or re.fullmatch(r'#[A-Za-z][A-Za-z0-9_-]*',v),v
   if k=='data-verse':assert v in d['verses'],v
for r in d['roots']:
 assert len(r['letters'].split())==len(r['id'].split('-')),r['id']
 assert r['sections']
 for s in r['sections']:Check().feed(s['html'])
 for ref in r['references']:assert re.fullmatch(r'[1-9]\d{0,2}:[1-9]\d{0,2}',ref),ref
 if 'referenceLinks' in r:
  assert set(r['referenceLinks'])==set(r['references']),r['id']
  for ref,links in r['referenceLinks'].items():
   chapter,verse=map(int,ref.split(':'))
   for lang,url in links.items():
    assert lang in {'fa','en'} and re.fullmatch(r'https://forqan\.co/quran-reflection/'+lang+f'/{chapter:03d}'+r'-[^/]+/#ayah-'+f'{verse:03d}',url),url
  markup=''.join(s['html'] for s in r['sections'])
  ids=re.findall(r'\bid="([^"]+)"',markup)
  assert len(ids)==len(set(ids)),r['id']
  for target in re.findall(r'href="#([^/][^"]*)"',markup):assert target in ids,target
for v in d['verses'].values():
 assert v['arabic'] and v['source'].startswith('https://forqan.co/')
for p in ['index.html','assets/app.js','assets/style.css','assets/mark.svg','assets/fonts/Vazirmatn-Regular.woff2','assets/fonts/AmiriQuran.ttf','TANZIL-LICENSE.txt','.nojekyll']:assert (site/p).is_file(),p
assert not list(site.glob('**/*.tar.gz'))
assert not list(site.glob('**/conversation.json'))
print(f"PASS: {len(d['roots'])} roots, {len(d['verses'])} verses, citation integrity, safe markup, and deployment assets")
