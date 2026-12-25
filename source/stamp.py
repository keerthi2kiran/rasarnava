# Run before publishing: python source/stamp.py
# Marks the banner, style.css and the scripts with their content, so that browsers never keep an old copy.
import hashlib,pathlib,re
root=pathlib.Path(__file__).resolve().parent.parent
page=root/"index.html"; s=page.read_text(encoding="utf-8")
for f in("img/banner.svg","style.css","bar.js","collection.js","sea.js"):
    h=hashlib.sha1((root/f).read_bytes().replace(b"\r\n",b"\n")).hexdigest()[:8]
    s,n=re.subn(r'"'+re.escape(f)+r'(\?v=\w+)?"',f'"{f}?v={h}"',s); assert n==1,f
page.write_bytes(s.encode("utf-8"))
