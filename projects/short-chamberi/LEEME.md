# Short «La estación que Madrid tapió… con todo dentro»

Primer Short con la fórmula del kit (`kit/BIBLIA_PRODUCCION.md`): monigote 2D sobre maqueta 3D, física en cada choque, corte cada 1-2 s y subtítulo palabra a palabra.

- `GUION_v2.md`: guion aprobado (17 planos). Los datos vienen del guion verificado del documental.
- `planos/pNN.png`: fotograma inicial de cada plano (Higgsfield, gpt_image_2_6, con la hoja del personaje como referencia).
- `clips/cNN.mp4`: plano animado (Seedance 2.0 Mini, 5 s, 720p, 9:16, 5 créditos cada uno). `c13` es la prueba de física.
- `audio/voz.mp3` + `audio/words.json`: voz de ElevenLabs (Enzo) y sus tiempos palabra a palabra (Scribe).
- `impactos.json`: segundos de la voz donde suena un golpe (medidos fotograma a fotograma).
- `montar.py`: monta todo y genera `salida/short-chamberi.mp4`, en 1080x1920 a 30 fps.

Rigor: el metro de 1919 era eléctrico. Por eso el plano 3 se corta para saltarse un soplo de vapor que inventó el modelo, y los andenes no llevan línea amarilla (planos 05, 07, 08 y 10 regenerados).

Coste aproximado: 21 imágenes × 0,75 + 18 clips × 5 ≈ 106 créditos.
