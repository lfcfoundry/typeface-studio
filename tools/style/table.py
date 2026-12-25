# spread the hand-written groups to the whole vocabulary: each word -> up to 4 groups with weights
import json,numpy as np,re
from enc import enc
L=json.load(open('lex.json'));V=json.load(open('vocab.json'));T=L['tags'];groups=L['mood']+L['topic'];nm=len(L['mood'])
W=[];G=[]
for g,(v,ws) in enumerate(groups):
    for w in ws:W.append(w);G.append(g)
G=np.array(G);vocab=V['words']+V['pairs'];nw=len(V['words'])
A=[(np.load(f'E{i}.npy').astype(np.float32),enc(n,[t.format(w) for w in W],cls=c)) for i,(n,c,t) in enumerate([('bge',1,'a font for {}'),('mpnet',0,'lettering in a {} style')])]
# remove the shared direction, so "nothing special" words sit near zero
S=0
for E,Q in A:
    m=E[:20000].mean(0);E=E-m;Q=Q-m;E/=np.linalg.norm(E,axis=1)[:,None];Q/=np.linalg.norm(Q,axis=1)[:,None];S=S+[E@Q.T/2][0]
seed={}
for w,g in zip(W,G):seed.setdefault(w,[]).append(int(g))
stop=set(re.search(r'STOP = new Set\(`([^`]*)`',open('tools/words/build.mjs').read()).group(1).split())
stop|=set('font fonts name shop store sign signs label labels logo book cover poster_ website site event night day brand company place thing look feel style vibe type kind something people sister brother opening open opens small big large great online sell sells buy trust also just really title text words word letters letter lettering page panel program number numbers'.split())
stop|=set((k:=re.search(r'CARRIER = (.*?);\n',open('tools/words/lexicon.mjs').read(),re.S)) and re.findall(r'[a-z]+',k.group(1)) or [])
stop-=set(W)|set('drip dripping slime scream trust melted'.split())
out={};k=10;top=-np.sort(-S,axis=1)[:,:1].ravel();print('best similarity, words: percentiles',np.percentile(top[:nw],[10,25,50,75,90]).round(2))
lo,hi=.39,.58
for i,w in enumerate(vocab):
    if w in seed:out[w]=[1,[[g,1/len(seed[w])] for g in seed[w]]];continue
    if w in stop or top[i]<lo+.02:continue
    j=np.argpartition(-S[i],k)[:k];s=np.clip(S[i,j]-max(lo-.04,top[i]-.22),0,None)**1.5;
    if s.sum()==0:continue
    v={}
    for a,b in zip(G[j],s):v[int(a)]=v.get(int(a),0)+b
    t=sum(v.values());b=sorted(v.items(),key=lambda x:-x[1])[:4];conf=min(1,(top[i]-lo)/(hi-lo))
    if i>=nw and conf<.45:continue
    out[w]=[round(float(conf),2),[[g,round(float(x/t),2)] for g,x in b if x/t>=.12]]
for w in seed:
    if w not in out:out[w]=[1,[[g,1/len(seed[w])] for g in seed[w]]]
GV=np.zeros((len(groups),len(T)))
for g,(v,_) in enumerate(groups):
    for t in v.split():GV[g,T.index(t[:3])]=float(t[3:])/10
vec=lambda e:e[0]*sum(x*GV[g] for g,x in e[1]) # PAIRCUT
for w in [w for w in out if ' ' in w and w not in seed]:
    p=[vec(out[x]) for x in w.split() if x in out]
    if not p:continue
    a=vec(out[w]);b=sum(p)
    if a@b/(np.linalg.norm(a)*np.linalg.norm(b)+1e-9)>.6 or out[w][0]<.6:del out[w]
print('common words with no style:',' '.join([w for w in vocab[:9000] if w not in out and w not in stop and len(w)>4][::6][:260]));print('unsure ones:',' '.join(w for w in vocab[:12000] if w in out and out[w][0]<.25 )[:1800]);print(len(out),'words and pairs with a style',sum(' ' in w for w in out),'pairs')
json.dump({'tags':T,'mood':nm,'groups':[g[0] for g in groups],'first':[g[1][0] for g in groups],'words':out,'stop':sorted(stop)},open('table.json','w'))
for w in 'plumber mortuary skydiving lullabies dentistry karaoke bookstore physicist submarine ballerina swamp gladiators kombucha origami knitting volcano museum surgeon tango chess hotdog sleepover beekeeper autopsy table running happen number trust jokes'.split():
    if w in out:print(w,out[w][0],[(groups[g][1][0],x) for g,x in out[w][1]])
    else:print(w,'-')
import csv,collections
F=collections.defaultdict(dict)
for r in csv.reader(open('tags.csv')):
    if len(r)>3 and r[2].startswith('/'):F[r[0]][r[2][1:]]=float(r[3])
fam=dict(RobotoFlex='Roboto Flex',Nunito='Nunito',Baloo2='Baloo 2',JosefinSans='Josefin Sans',Oswald='Oswald',Fraunces='Fraunces',PlayfairDisplay='Playfair Display',RobotoSerif='Roboto Serif',RobotoSlab='Roboto Slab',Caveat='Caveat',DancingScript='Dancing Script',HandScript='Great Vibes',HandBrush='Lobster',HandBlade='Creepster')
M=np.array([[f.get(L['names'][t],0) for t in T] for f in F.values()]);mu,sd=M.mean(0),M.std(0)
J=json.load(open('table.json'));J['looks']={k:[round(float(x),2) for x in np.clip((np.array([F[f].get(L['names'][t],0) for t in T])-mu)/sd,-1.5,2.5)] for k,f in fam.items()};json.dump(J,open('table.json','w'))
# the three looks we drew, described by what they look like; Baloo 2 is a bubbly font that Google's list scores low for fun
def hand(**k):return [k.get(t,0) for t in T]
J['looks']['HandBlade']=hand(Rug=.7,Dis=2.4,Awk=2,Vin=.6,Exc=.3,Hap=-1.5,Cut=-1.5,Pla=-1,Cal=-1.5,Sin=-1.2,Sop=-1,Bus=-1.3,Com=-1,Chi=-.8,Med=.8,Bla=.8,Woo=.6)
J['looks']['HandBrush']=hand(Bru=2.2,Inf=1.6,Hap=1.4,Vin=1,Lou=1,Pla=.8,Sin=1,Fan=.6,Art=.8,Sti=-1.2,Bus=-1.2,Fut=-.8,Cal=-.3,Rug=-.2,Tec=-.5)
J['looks']['HandScript']=hand(For=2.5,Fan=2.4,Sop=2,Sin=1.4,Cal=.8,Han=.8,Art=.8,Vin=.6,Rug=-1.5,Lou=-1.2,Wac=-.8,Bus=-.6,Chi=-.8,Sti=-1,Fut=-.8,Inf=-.4)
i=T.index
for t,x in dict(Pla=1.2,Hap=1.4,Cut=1.5,Chi=1.2,Blo=.8,Com=-.2,Bus=-.8,Rug=-1,Fut=-.4).items():J['looks']['Baloo2'][i(t)]=x
for t,x in dict(Woo=1.5,Tus=.8,Vin=.6,Rug=.9).items():J['looks']['RobotoSlab'][i(t)]=x
json.dump(J,open('table.json','w'))
