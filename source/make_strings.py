# Draws img/strings.svg: seven veena strings as waves. The drawing repeats sideways without a seam.
import math,sys
W=1440; C=["#f0d9b0","#ecd0a0","#e8c78f","#e3bb7a","#deb067","#d8a354","#cf9440"]
def y(x,i): return 9+i*8.2+(3.2+i*.35)*math.sin(2*math.pi*x/480+.5+i*.38)*(.72+.28*math.cos(2*math.pi*x/W+i*.2))
p="".join(f'<path d="M'+" L".join(f"{x} {y(x,i):.2f}" for x in range(-12,W+13,12))+f'" fill="none" stroke="{c}" stroke-width="{.8+i*.17:.2f}"/>' for i,c in enumerate(C))
open(sys.argv[1],"w",encoding="utf8",newline="\n").write(f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="68" viewBox="0 0 {W} 68">{p}</svg>\n')
