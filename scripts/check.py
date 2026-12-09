"""Validate the publishable snapshot, citation resolution, and safe rendered markup."""
import json,re
from pathlib import Path
from html.parser import HTMLParser
base=Path(__file__).resolve().parent.parent
site=base/'dist'
d=json.loads((site/'assets/data.json').read_text())
assert d['roots']
assert len({r['id'] for r in d['roots']})==len(d['roots'])

SECTION_ORDER = (
    'معرفی ریشه',
    'پیشینه زبانی و تاریخی',
    'ساختار و مشتقات قرآنی',
    'دایره معنایی',
    'کاربردهای قرآنی',
    'نکات دستوری و اختلاف خوانش',
    'منابع',
)
OPTIONAL_SECTIONS = {SECTION_ORDER[1], SECTION_ORDER[5]}


class Check(HTMLParser):
 def __init__(self):
  super().__init__()
  self.headings = []
  self.heading_text = None

 def handle_starttag(self,tag,attrs):
  assert tag not in {'script','iframe','style','object','form'},tag
  assert tag != 'h1', 'The study title is rendered by the site'
  if tag == 'h2':
   assert self.heading_text is None, 'Nested top-level headings'
   self.heading_text = []
  for k,v in attrs:
   assert not k.startswith('on'),k
   if k=='href':assert v.startswith(('https://','http://','#/root/')) or re.fullmatch(r'#[A-Za-z][A-Za-z0-9_-]*',v),v
   if k=='data-verse':assert v in d['verses'],v

 def handle_data(self, text):
  if self.heading_text is not None:
   self.heading_text.append(text)

 def handle_endtag(self, tag):
  if tag == 'h2':
   assert self.heading_text is not None, 'Unmatched top-level heading'
   self.headings.append(''.join(self.heading_text))
   self.heading_text = None

for r in d['roots']:
 assert len(r['letters'].split())==len(r['id'].split('-')),r['id']
 assert r['sections']
 headings = [s['title'] for s in r['sections']]
 expected = [title for title in SECTION_ORDER if title not in OPTIONAL_SECTIONS or title in headings]
 assert headings == expected, (r['id'], 'top-level section order', headings)
 for s in r['sections']:
  parser = Check()
  parser.feed(s['html'])
  parser.close()
  assert parser.heading_text is None and parser.headings == [s['title']], (r['id'], s['title'], parser.headings)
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
print(f"PASS: {len(d['roots'])} roots, {len(d['verses'])} verses, shared headings, citation integrity, safe markup, and deployment assets")
