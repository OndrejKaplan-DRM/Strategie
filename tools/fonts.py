# Z písem (OFL) vybere jen znaky, které hra používá, a zapíše je jako CSS s vloženými daty.
import base64, subprocess, os
R='/home/claude/svetlolom'; N=R+'/node_modules/'; out=[]
chars="".join(chr(c) for c in range(0x20,0x7f))+"áčďéěíňóřšťúůýžÁČĎÉĚÍŇÓŘŠŤÚŮÝŽäöüÄÖÜôľĺŕ„“‚‘’”–—…×·•←→↑↓°½±≈≤≥§©\u00a0\u202f"
uni=",".join("U+%04X"%ord(c) for c in sorted(set(chars)))
faces=[("Grenze Gotisch","100 900",N+"@fontsource-variable/grenze-gotisch/files/grenze-gotisch-%s-wght-normal.woff2")]
for w in ("500","700","800"): faces.append(("Alegreya Sans",w,N+"@fontsource/alegreya-sans/files/alegreya-sans-%s-"+w+"-normal.woff2"))
faces.append(("Alegreya Sans","500i",N+"@fontsource/alegreya-sans/files/alegreya-sans-%s-500-italic.woff2"))
RNG={"latin":"U+0000-00FF,U+2000-206F,U+2190-2193,U+2212,U+2248,U+2264-2265","latin-ext":"U+0100-02BA,U+1E00-1E9F"}
tot=0
for fam,w,p in faces:
    for sub in ("latin","latin-ext"):
        o=f"{R}/assets/fonts/{fam.replace(' ','')}-{w.replace(' ','_')}-{sub}.woff2"
        subprocess.run(["pyftsubset",p%sub,"--unicodes="+uni,"--flavor=woff2","--layout-features=*","--output-file="+o],check=True)
        d=open(o,'rb').read(); tot+=len(d); it=w.endswith('i')
        out.append(f"@font-face{{font-family:'{fam}';font-weight:{w.rstrip('i')};font-style:{'italic' if it else 'normal'};font-display:block;src:url(data:font/woff2;base64,{base64.b64encode(d).decode()}) format('woff2');unicode-range:{RNG[sub]}}}")
open(R+"/src/ui/fonts.css","w").write("\n".join(out)); print("písma",tot,"B")
