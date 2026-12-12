"""Lee audio/words.json y fija los límites de las 15 escenas en la palabra real donde empieza cada una.
Escribe render_config.json (escenas con start/end en segundos y fotogramas, subtítulos palabra a palabra, efectos)
en el proyecto y una copia en kit/motor3d/episodios/ para el motor."""
import json, os, shutil
FPS = 30
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
W = json.load(open(f'{R}/audio/words.json')); P = W['palabras']; DUR = W['duracion']
def idx(texto, n=1):  # n-ésima aparición de la palabra
    c = 0
    for i, w in enumerate(P):
        if w['text'].lower() == texto.lower():
            c += 1
            if c == n: return i
    raise SystemExit(f'falta la palabra {texto}#{n}')
# (id, palabra inicial, aparición, transición de ENTRADA, título)
ESC = [
 (1, 'te', 1, 'HARD_CUT', 'Último día de vacaciones: la puerta del cole'),
 (2, 'Imagina', 1, 'IRIS_WIPE', 'Viaje a diciembre: la calle nevada'),
 (3, 'Papá', 1, 'HARD_CUT', 'Papá Noel convence al Testigo'),
 (4, 'dejando', 1, 'HARD_CUT', 'Los zapatos de Reyes, abandonados'),
 (5, 'mientras', 1, 'PUSH_THROUGH', 'Estrena los regalos bajo el árbol'),
 (6, 'con', 1, 'HARD_CUT', 'Dos semanas de vacaciones por delante'),
 (7, 'Aquí', 1, 'HARD_CUT', 'Papá Noel: «Aquí se acaba todo»'),
 (8, 'Disfruta', 1, 'HARD_CUT', 'Papá Noel se despide'),
 (9, 'Y', 1, 'CROSS_DISSOLVE', '«Buah»: el paraíso'),
 (10, 'Luego', 1, 'MATCH_CUT_ZOOM', 'Llega enero: el barrio con cajas gigantes'),
 (11, 'Tú', 1, 'HARD_CUT', 'Mira sus zapatos con lupa'),
 (12, 'y', 1, 'HARD_CUT', 'El regalo estrella era para Reyes'),
 (13, 'Cada', 1, 'IRIS_WIPE', 'Los Reyes asoman la cabeza'),
 (14, 'para', 1, 'HARD_CUT', '«¿Qué tal con el gordo de rojo?»'),
 (15, 'Pero', 1, 'CROSS_DISSOLVE', 'Los Reyes llegan el 6… y el 7, cole'),
]
def tras(texto, desde):  # primera aparición de la palabra después del índice desde
    for i in range(desde, len(P)):
        if P[i]['text'].lower() == texto.lower(): return i
    raise SystemExit(f'falta {texto}')
starts, pos = [0.0], 0
for _, w, n, _, _ in ESC[1:]:
    pos = tras(w, pos + 1); starts.append(round(P[pos]['start'] - 0.03, 3))
escenas = []
for k, (i, w, n, tr, tit) in enumerate(ESC):
    s, e = starts[k], (starts[k + 1] if k + 1 < len(ESC) else DUR)
    escenas.append(dict(id=i, titulo=tit, transicion_entrada=tr, start_sec=s, end_sec=round(e, 3),
                        start_frame=round(s * FPS), end_frame=round(e * FPS) - 1))
subs = [dict(text=w['text'].lower(), start_sec=w['start'], end_sec=w['end'], start_frame=round(w['start'] * FPS)) for w in P]
# efectos: [palabra, aparición, desfase s, archivo, volumen]
SFX = [('te',1,0,'campana_cole',0.5), ('Imagina',1,0,'whoosh',0.5), ('Papá',1,.1,'cascabeles',0.6), ('abrir',1,.05,'papel_rasgado',0.7),
       ('dejando',1,0,'whoosh',0.4), ('mientras',1,0,'whoosh',0.5), ('estrenas',1,0,'papel_rasgado',0.8), ('regalos',1,.1,'pop',0.6),
       ('Aquí',1,0,'jojo',0.6), ('Disfruta',1,.2,'cascabeles',0.5), ('Buah',1,0,'tada',0.6), ('paraíso',1,0,'brillo',0.5),
       ('Luego',1,0,'golpe_grave',0.8), ('cajas',1,0,'pasos_pesados',0.7), ('lupa',1,0,'lupa',0.6), ('Reyes',2,0,'golpe_suspense',0.8),
       ('asoman',1,0,'asomar',0.6), ('sonrisa',2,0,'brillo',0.4), ('rojo',1,0,'golpe_comico',0.7), ('Pero',1,0,'whoosh',0.4), ('enero',2,.2,'campana_cole',0.5)]
sfx = []
for w, n, off, f, v in SFX:
    t = round(P[idx(w, n)]['start'] + off, 3); sfx.append(dict(t=t, frame=round(t * FPS), sonido=f, volumen=v))
cfg = dict(fps=FPS, size=[1080, 1920], duracion=DUR, total_frames=round(DUR * FPS), voz='audio/voz.wav',
           cambio_musica_sec=escenas[9]['start_sec'], escenas=escenas, subtitulos=subs, sfx=sfx)
json.dump(cfg, open(f'{R}/render_config.json', 'w'), ensure_ascii=False, indent=1)
json.dump(cfg, open(f'{R}/../../kit/motor3d/episodios/papa_noel_config.json', 'w'), ensure_ascii=False)
for e in escenas: print(f"{e['id']:2d} {e['start_sec']:6.2f}-{e['end_sec']:6.2f}  f{e['start_frame']:4d}-{e['end_frame']:4d}  {e['transicion_entrada']:15s} {e['titulo']}")
