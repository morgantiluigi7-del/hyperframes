import json,os
# Rutas relativas al propio script (antes apuntaba a /mnt/project-files/...).
HERE=os.path.dirname(os.path.abspath(__file__))
V=os.path.join(HERE,'..','voces')+'/'
N=json.load(open(V+'elevenlabs-narracion.json'))['media'];P=json.load(open(V+'elevenlabs-personajes.json'))['media']
nn=['n01','n02','n03','n04','n05','n06','n07','n08','n09','n10','n11','n12','n13','n14']
pn=['p01','p02','p03','p04','p05','p06','p07','p08','p09','p10','p11']
fn={**{k:f for k,f in zip(nn,['n01-cola','n02-madrid','n03-dinero','n04-obra','n05-rey','n06-apertura','n07-chamberi','n08-final','n09-precedentes','n10-coste','n11-palacios','n12-saltos','n13-clases','n14-despues'])},
    **{k:f for k,f in zip(pn,['p01-mujer-corre','p02-mujer-telodije','p03-cobrador','p04-ingeniero','p05-oficinista','p06-obrero-pala','p07-obrero-puro','p08-conductor','p09-senora','p10-sombrero-gris','p11-taquillera'])}}
W={**{k:m['words'] for k,m in zip(nn,N)},**{k:m['words'] for k,m in zip(pn,P)}}
D={**{k:m['duration_secs'] for k,m in zip(nn,N)},**{k:m['duration_secs'] for k,m in zip(pn,P)}}
def segs(k):
  ws=W[k];out=[[]]
  for w in ws:
    if w['text']=='[pause]':out.append([]);continue
    out[-1].append(w)
  return [s for s in out if any(not x['text'].startswith('[') for x in s)]
SP={'p01':'MUJER','p02':'MUJER','p03':'COBRADOR','p04':'INGENIERO','p05':'OFICINISTA','p06':'OBRERO','p07':'OBRERO','p08':'CONDUCTOR','p09':'SEÑORA','p10':'EL HOMBRE DEL SOMBRERO GRIS','p11':'TAQUILLERA'}
# (source, segs or None, plano, on-screen text)
B=[('p01',None,'1','MADRID, 1919'),('n01',[0],'2',''),('n01',[1],'3','8 estaciones'),('n01',[2],'4','1917'),
('n02',[0],'5','+500.000 habitantes'),('p03',None,'6',''),('p04',None,'7',''),('n02',[1],'8','23 abril 1917'),('n09',[0,1],'8a','1886 → 1914 → 1917'),('n09',[2],'8b','3,48 km · 8 estaciones'),('n02',[2],'9','¿Y el dinero?'),('n10',[0],'9a','8 millones'),
('n03',[0],'10','4 millones'),('n10',[1,2],'10a','19 enero 1917'),('n03',[1],'11',''),('p05',None,'12',''),('n03',[2],'13',''),
('n04',[0],'14',''),('n04',[1],'15','1914-1918'),('p06',None,'16',''),('n11',[0,1],'16a','Antonio Palacios'),('n04',[2],'17','Jornada de 8 horas'),('n04',[3],'18','1.200 obreros'),('p07',None,'19',''),('n04',[4],'20',''),
('n05',[0],'21','17 OCTUBRE 1919'),('n05',[1],'22',''),('n05',[2],'23',''),('n12',[0],'23a','40 s · 45 s'),('p08',None,'24',''),('n05',[3],'25',''),('n05',[4],'26','< 8 minutos'),('n12',[1],'26a',''),('n12',[2],'26b',''),('n12',[3],'26c','12 marzo 1920'),('n05',[5],'27',''),
('p02',None,'28',''),('n06',[0],'28',''),('n06',[1],'29','Antonio Palacios'),('p11',None,'30','15 céntimos'),('n13',[0,1],'30a','1ª: 20 cts · 2ª: 15 cts · 6 billetes'),('n06',[2],'31',''),('n13',[2],'31a','Cada 6 minutos'),('n06',[3],'32','<10 min vs 30 min'),('n13',[3],'32a','6:20 - 2:00'),('p09',None,'33',''),('n06',[4],'34','+56.000 viajeros'),('n14',[0],'34a','43.000 al día'),('n14',[1],'34b','1924'),('n14',[2],'34c','1936'),
('n07',[0],'35','CHAMBERÍ'),('n07',[1],'36','60 m → 90 m'),('n07',[2],'37','22 MAYO 1966'),('n07',[3],'38',''),('n07',[4],'39','Andén 0'),
('n08',[0],'40',''),('p10',None,'41',''),('n08',[1],'42','TESTIGO DEL PASADO')]
# Recortes de audio que antes se hacían a mano en timeline.json. p08 trae la frase
# «Que no frene de golpe» dos veces (ElevenLabs); se corta tras la primera, pero el
# tiempo sigue avanzando la duración completa, como en la v1 (hueco de 2,27 s).
CUT={'p08':4.82}
GAP=0.45;t=0.6;beats=[]
for src,sg,pl,txt in B:
  if sg is None:
    a,b=0,D[src];words=[w for w in W[src]]
    adv=b-a
    if src in CUT:b=CUT[src]
  else:
    S=segs(src);words=[w for i in sg for w in S[i]];real=[w for w in words if not w['text'].startswith('[')]
    a=max(0,real[0]['start']-0.08);b=min(D[src],real[-1]['end']+0.12);adv=b-a
  real=[{'w':w['text'],'s':round(t+w['start']-a,3),'e':round(t+w['end']-a,3)} for w in words if not w['text'].startswith('[') and w['start']>=a-0.01 and w['end']<=b+0.2]
  dur=b-a;beats.append({'src':src,'file':fn[src],'pl':pl,'t0':round(t,3),'t1':round(t+dur,3),'a':round(a,3),'txt':txt,'who':SP.get(src,'NARRADOR'),'words':real})
  t+=adv+GAP
total=t+2.5
json.dump({'total':round(total,2),'beats':beats},open(os.path.join(HERE,'timeline.json'),'w'),ensure_ascii=False)
print('total',round(total,1),'s =',round(total/60,2),'min; beats',len(beats))
for b in beats[:12]:print(b['pl'],b['t0'],b['t1'],b['who'],' '.join(w['w'] for w in b['words'])[:70])
