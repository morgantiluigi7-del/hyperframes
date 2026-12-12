# Cómo se hace un vídeo estilo Rick's Clips (análisis del tutorial youtu.be/87qq6Mzz2D8, 12-dic-2026)
Análisis automático (Higgsfield, video_analysis) de un tutorial que vende el método en Skool por 9,99 $.
Lo que dice el vídeo; no está comprobado con el autor del canal.

**La clave: no es IA de vídeo. Es código 3D escrito con Claude + un personaje 2D redibujado encima.**

1. **Personaje (0:56-1:32):** cara blanca pura, *cel shading* en un lado y un filo de luz; la sombra cambia con la luz de la escena 3D.
2. **Expresiones (1:33-2:19):** Claude dibuja cada expresión con hojas de emociones de referencia, sin dibujos fijos; mezcla emociones (sorpresa + preocupación). Transición de ~10 fotogramas: primero cejas, la boca al final; el cambio de ojos se esconde en un parpadeo; la cabeza se aplasta y rebota un poco al cambiar.
3. **Ropa y objetos (2:20-3:25):** la ropa envuelve un cilindro 3D invisible (rayas y corbatas se curvan al girar), con brillos y pliegues según la luz y sombras de árboles o tejados encima. Sombrero y pelo se redibujan según la inclinación de la cabeza. Los objetos (sierra, volante) son modelos 3D que agarran las manos 2D.
4. **Rig y movimiento (3:26-4:32):** esqueleto 3D (cadera, pecho, cabeza, rodillas, codos, manos, pies) que se mueve por el espacio 3D; pies fijos al suelo sin patinar; puede arrodillarse, sentarse, conducir o agacharse. Encima se redibuja el personaje 2D en cada fotograma con líneas limpias pero con perspectiva 3D.
5. **Mundo 3D (4:33-5:38):** Claude programa el mundo pieza a pieza (carreteras, vallas, campos, señales, hierba, vehículos), sin paquetes de modelos. Cada parte se anima (puertas, ruedas, vallas que se doblan). Detalle de superficies y física: grietas, tornillos, chispas, polvo, surcos.
6. **Luz (5:39-6:31):** un sol direccional da luz y sombras en tiempo real; ciclo día-atardecer-noche; faros que iluminan; las caras siguen blancas y limpias.
7. **Cámara y sonido (6:32-7:27):** movimientos lentos y continuos con aceleración suave que siguen al objeto narrado (acercamientos, seguimiento a ras de suelo, vista desde dentro del vehículo). Efectos reales CC0 (BigSoundBank, Kenney, OpenGameArt) sincronizados con cada acción; nada de sonido hecho con IA. La voz manda; música de fondo debajo.
8. **Guion y escena (7:28-7:43):** prompt detallado plano a plano para Claude: trayectoria de cámara, acción exacta del personaje, luz y frase de voz.

Herramientas extra que enseña: guía de prompts, editor de cámara (rutas y suavizado) y selector de música.

## Qué significa para nosotros
- El camino es **nuestro motor de código**, no Higgsfield: 0 créditos por vídeo.
- Nos falta pasar del papel recortado a **mundo 3D procedural + Testigo 2D sobre esqueleto 3D con cel shading**.
- Ya tenemos: caras fluidas con transición, física, render en este servidor, sonidos propios y la fórmula de guion.
