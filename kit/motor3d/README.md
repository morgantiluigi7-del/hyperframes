# Motor 3D · Testigo del Pasado

Cinco kits para hacer los planos con código, sin créditos: mundo 3D en cel shading con personajes planos de tinta que viven dentro (la técnica de los Shorts tipo Rick's Clips). Todo es función de `t`, así que cada fotograma sale igual cada vez y se puede renderizar en paralelo.

| Kit | Archivo | Qué hace |
|---|---|---|
| Esqueleto | `esqueleto.js` | 23 poses, mezcla suave con acción superpuesta (cadera → brazos +0,05 s → cabeza +0,09 s), andar y correr con pies plantados que no patinan, giros en el sitio con pasitos, saltos con anticipación y rebote, mirar a un punto o a cámara, respiración y balanceo. `combina('sentado', 'hablar')` junta piernas de una pose y brazos de otra. |
| Expresiones | `caras.js` | 24 caras como números. Cambian escalonadas (cejas → ojos → boca, ~10 fotogramas, cejas con rebote), parpadeo que esconde los cambios de ojo, parpadeos y microsacadas automáticos, boca que habla con los tiempos de la voz (`words.json`), y rasgos pegados a una esfera: al girar la cabeza se desplazan y se estrechan. |
| Cámara | `camara.js` | `MOV.fijo · dolly · empuje · seguir · grua · orbita · vertigo · cenital`, planos con `corte` o `barrido` (giro rápido con desenfoque real de 6 subfotogramas), temblor de mano por plano e impactos amortiguados. `distanciaPara(alto, fracción, fov)` para respetar «personaje ≤ 1/3 de pantalla». |
| Escenario | `escenario.js` | Calle con adoquines y aceras, casas por piezas (vivienda, tienda con escaparate y toldo, portal), balcones de forja con macetas, persianas, puertas que se abren, farolas con luz, bancos, árboles, barriles, carro, puesto de castañas, fuente, siluetas de fondo, nieve o lluvia, humo de chimeneas, ventanas que se encienden de noche. Misma semilla = misma calle. |
| Luz | `luz.js` | Hora del día de 0 a 24: color y dirección del sol, cielo, niebla, luz ambiente, estrellas, luna y farolas que se encienden solas. `luz.en(p)` dice qué luces tocan un punto: la cara se ilumina píxel a píxel con 3 tonos de cel shading, filo de luz, rebote del suelo, luz de farolas y la sombra del ala del sombrero. |
| Personaje | `personaje.js` | Dibuja al personaje sobre su esqueleto (cuerpo de tinta, guantes con 3 formas de mano, zapatos, pajarita, sombrero con inercia) y lo mete en el mundo como una lámina a su profundidad: lo tapan farolas y bancos y le cae la niebla. Estilos: `sombrero: bombin · boina · gorro_noel · corona · panuelo`, `ropa: abrigo · vestido · tunica`, `barba`. Proyecta sombra real. |

## Uso
```bash
cd kit/motor3d && npm install            # three 0.170 + playwright-core (o enlazar node_modules existente)
node render.mjs hoja_caras salida.png    # hoja de las 24 expresiones
node render.mjs hoja_poses salida.png    # hoja de las 23 poses
node render.mjs demo salida.mp4 30 3     # vídeo, 30 fps, 3 navegadores en paralelo
node render.mjs demo foto.png 30 1 "t=12.5"   # un fotograma suelto para revisar
```
Un plano nuevo es un módulo como `demo.js`: crea `Luz`, `Escenario`, uno o varios `Personaje` con su `anim` (camino, poses, expr, voz, giros, mira, saltos) y una `Camara` con su lista de planos; define `window.DUR` y `window.render(t)`.

Render en este servidor (sin tarjeta gráfica): ~0,5-1 s por fotograma y navegador; con 3 en paralelo, un Short de 60 s tarda unos 15-20 min.

## Para llevarlo a otro proyecto
- Necesita Node 18+, `ffmpeg` en el PATH y un Chromium. Con `npm install` se instala `playwright-core`; el navegador se instala con `npx playwright install chromium` o se indica con la variable `CHROMIUM_PATH=/ruta/a/chrome`.
- Con tarjeta gráfica real se puede quitar `--use-angle=swiftshader` de `render.mjs` y `hoja.mjs`: va mucho más rápido.
- `hoja.mjs` saca hojas de contactos: `node hoja.mjs episodios/loteria_gancho hoja.jpg 0.5,1,2,3`.
- Los episodios de `episodios/` son ejemplos completos (guion con tiempos de voz, cámaras, transiciones, subtítulos). `loteria_gancho.js` es el más corto y el mejor punto de partida.
- La fuente `fuentes/Montserrat-Black.woff2` es de código abierto (licencia OFL incluida). three.js es MIT.
- Para un episodio nuevo: copia `episodios/loteria_gancho.js`, cambia el escenario, el reparto y los tiempos de las palabras (`PAL`).
