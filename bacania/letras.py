# Requiere shapely. Uso: python3 bacania/letras.py y luego node bacania/build.mjs
# Letras propias de bacanía: un solo módulo (aro + asta), todos los remates con el ángulo de la tilde
import json
S=190; X=620; R=X/2; r=R-S*.94; T=.5774  # grosor, altura x, radios, tan30
cy=X/2
if __name__=='__main__':
    from shapely.geometry import Point,Polygon,box
    from shapely.ops import unary_union
    from shapely import affinity
    D=lambda x,y,q:Point(x,y).buffer(q,128)
    def bowl(x): return D(x+R,cy,R), D(x+R,cy,r)
    c30=S*T
    letras=[];x=0;G=62
    def asta(x,top,bot=X,corte=True):
        # remate superior cortado con el ángulo de la tilde
        return Polygon([(x,top+ (c30 if corte else 0)),(x+S,top),(x+S,bot),(x,bot)])
    alto=-250
    # b
    o,i=bowl(x+20); letras.append(unary_union([o.difference(i),asta(x,alto)])); x+=20+2*R+G*.7
    def a(x):
        o,i=bowl(x); s=Polygon([(x+2*R+20-S,0),(x+2*R+20,0),(x+2*R+20,X-c30*0),(x+2*R+20-S,X)])
        return unary_union([o.difference(i),s])
    letras.append(a(x)); x+=2*R+20+G
    # c: aro abierto con corte en el ángulo de la tilde
    o,i=bowl(x); q=o.difference(i); L=900
    boca=Polygon([(x+R+40,cy),(x+R+40+L*T*.0+ 330,cy-330/ T *.55),(x+R+900,cy-520*.55),(x+R+900,cy+520*.55),(x+R+40+330,cy+330/T*.55)])
    q=q.difference(boca); letras.append(q); x+=2*R*.93+G*.55
    letras.append(a(x)); x+=2*R+20+G
    # n
    w=2*R-40; o=D(x+w/2+10,w/2,w/2); 
    arco=unary_union([D(x+w/2+10,w/2,w/2),box(x+10,w/2,x+w+10,X)]).difference(unary_union([D(x+w/2+10,w/2,w/2-S),box(x+10+S,w/2,x+w+10-S,X+5)]))
    letras.append(unary_union([arco,box(x,0,x+S,X)])); x+=w+10+G
    ix=x; letras.append(box(x,0,x+S,X)); x+=S+G*.9
    letras.append(a(x)); x+=2*R+20
    ancho=x
    h1=-60;h0=-400; dx=(h1-h0)*T
    # tilde en cuña: angosta abajo, ancha arriba
    tilde=Polygon([(ix,h1),(ix+S*.86,h1),(ix+S*.86+dx+S*.62,h0),(ix+dx,h0)])
    def path(g):
        out=''
        for pol in (g.geoms if hasattr(g,'geoms') else [g]):
            for ring in [pol.exterior,*pol.interiors]:
                pts=list(ring.simplify(.35).coords)[:-1]; out+='M'+'L'.join(f'{a:.1f} {b:.1f}' for a,b in pts)+'Z'
        return out
    P=[path(l) for l in letras]; Tl=path(tilde)
    json.dump(dict(letras=P,tilde=Tl,ix=ix,S=S,ancho=ancho),open(__file__.replace('letras.py','logo-trazos.json'),'w'))
