---
name: "testigo-biblia-visual"
description: "Fijar y aplicar el estilo de dibujo, la paleta y las fichas de personajes y lugares de Testigo del Pasado para que todos los planos sean consistentes; usar antes de generar cualquier imagen."
---

# Director de arte · Testigo del Pasado

**Desde el 12-dic-2026 (decisión de Luis):** el camino normal de producción es el **motor propio** (`kit/motor3d/` + `kit/ARQUITECTURA_PRODUCCION.md` del repo hyperframes): Testigo 2D dibujado en código dentro de un mundo 3D en miniatura, con cara, 15+ expresiones y manos que tocan los objetos (`kit/BIBLIA_DIRECCION.md`). Las reglas marcadas **«solo IA»** abajo valen únicamente para imágenes y clips generados con IA (Higgsfield, Seedance…), que quedan para 1-2 planos de lujo por vídeo como mucho.

Biblia de producción: https://claude.ai/artifact/FZxpy4Hv3EpQjyFF7pWPRv (secciones «Estilo visual», «Fichas», «Reglas de imagen y animación»).

## Estilo fijo del canal
Desde el 5-dic-2026 el canal es dibujo animado, no realista. El estilo concreto lo elige Luis entre 5 (manuscrito medieval, acuarela y tinta, novela gráfica, 2D clásico, recortes de papel). Cuando lo elija, guarda en `/mnt/project-files/fichas/estilo/`:
- `estilo.png`: imagen de estilo maestra aprobada por Luis.
- `estilo.txt`: frase de estilo fija, que se copia palabra por palabra al principio de cada prompt.
- Paleta de 5 colores, con el dorado de marca #D6B26E.

## Fichas de personajes y lugares
Todo personaje o lugar que sale en más de un plano necesita ficha aprobada por Luis antes de producir. Carpeta `/mnt/project-files/fichas/<nombre>/` con: frente, perfil, cuerpo entero (en el estilo fijo), `ficha.txt` (descripción en una frase + ropa + lista «nunca»). **Solo IA:** en imágenes generadas el Testigo no enseña la cara (la IA la deforma). En el motor propio enseña la cara siempre y actúa con la biblioteca de expresiones.

## Cada prompt de imagen, en este orden
1. Frase de estilo fija.
2. Ficha del personaje o lugar, copiada tal cual.
3. La escena en una frase.
4. Prohibidos de la época (de testigo-rigor-historico) como «sin …».
5. «Sin texto».
Pasa siempre como referencia la imagen de estilo y la ficha del personaje.

## Animación de clips generados con IA (solo IA)
En el motor propio no se aplica esta lista: allí las manos agarran, giran y sueltan objetos con contacto real, y las expresiones cambian con fuerza (biblia de dirección, partes 5 y 8).
- Permitido: cámara lenta (acercar, alejar, panear), tela al viento, fuego, velas, humo, agua, nubes, respiración, parpadeo.
- Prohibido: manos que cogen o sueltan cosas, gente que entra o sale, caminar hacia cámara, animales en primer plano, multitudes en movimiento, cambios fuertes de expresión, maniquíes.
- Clips de 6 s. El prompt termina con «mantener todo exactamente como en la imagen, sin objetos ni personas nuevos».
- Primero 2-3 clips de prueba revisados con testigo-control-calidad; solo entonces el resto.

## Coste
Antes de cada tanda, estimar coste y comprobar que cabe en el tope aprobado por Luis (testigo-produccion-higgsfield). Si no cabe, parar y preguntar.