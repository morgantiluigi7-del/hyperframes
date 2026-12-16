# Plano de cámara · hormigón romano (28 composiciones, ≈2,3 s cada una)

Reglas: entrada rápida de 0,3-0,6 s y deriva lenta bajo la frase · nunca zoom digital · 0-2 cortes duros · tres capas siempre (primer plano que pasa junto a la lente, sujeto, fondo) · escalas alternadas macro / general / cara.
Estado: ✅ ya lo hace el motor · 🔧 hay que construir.

| N.º | Seg. | Escala | Cámara «vengo de → voy a» | Enlace con la siguiente | Mov. |
|---:|---:|---|---|---|---|
| 1 | 0,0 | Macro | Pala pegada a la lente → empujo rápido a la cara del Testigo | El chorro de agua tapa la lente | ✅ empuje |
| 2 | 2,3 | Primer plano | Cara del Testigo → el chorro me pasa pegado y sigo | Primer plano que tapa (foreground wipe) | 🔧 wipe |
| 3 | 4,6 | General | Vuelo pegado a la pared del valle → grúa que revela las dos presas | Fundido en movimiento siguiendo la línea de la obra | ✅ grúa + revelar |
| 4 | 6,9 | Picado | Sigo la tabla hacia fuera → bajo en picado al abismo siguiendo una piedrecita | Sigo al objeto que cae | ✅ seguir |
| 5 | 9,2 | Rasante | Vuelo a ras de suelo entre polvo → empujo a la meta | Fundido en movimiento rasante | ✅ dolly |
| 6 | 11,5 | Medio | Atravieso bajo el cartel → empujo a la cara del contratista | Atravesar el cartel (push through) | 🔧 push through |
| 7 | 13,8 | Medio | Travelling lateral sobre la fila de veteranos → aterrizo en el Testigo | Continuo | ✅ seguir |
| 8 | 16,1 | Macro → cara | Macro del hueco → subo a la cara del capataz | Tilt reveal | 🔧 tilt reveal |
| 9 | 18,4 | Primer plano | Retrocedo del bastón → semicírculo corto frente a él | Órbita 90° | ✅ órbita |
| 10 | 20,7 | Primer plano | Empujo rápido a su cara morada → derivo mientras grita (vapor pegado a la lente) | Continuo | ✅ empuje |
| 11 | 23,0 | Dos plano | Salgo de su cara → travelling corto hasta el dos plano | Fundido lateral | ✅ seguir |
| 12 | 25,3 | Picado | Vuelo en picado sobre la estructura → sigo una pieza hasta su sitio | Seguir a la pieza | ✅ seguir |
| 13 | 27,6 | Macro | Aterrizo de la pieza → empujo sobre la superficie lisa | Empuje macro | 🔧 macro con desenfoque |
| 14 | 29,9 | General | Retrocedo desde la superficie → revelo la obra y la celebración | Pull-back reveal | 🔧 preset revelar |
| 15 | 32,2 | Medio | Atravieso la ventana al silencio → empujo a la copa quieta | Atravesar (push through) | 🔧 push through |
| 16 | 34,5 | Primer plano | Salgo del marco → empujo a la cara del jefe que rebota con cada gota | Barrido con el marco | ✅ barrido |
| 17 | 36,8 | Macro | El pergamino gigante tapa la lente y revela el titular | Objeto-puente | 🔧 wipe |
| 18 | 39,1 | General | Travelling lateral siguiendo a la multitud → derivo sobre el vacío | Continuo | ✅ seguir |
| 19 | 41,4 | Macro | El calendario tapa → aterrizo en las páginas que vuelan | Barrido con primer plano | 🔧 wipe |
| 20 | 43,7 | Medio → macro | Bajo del calendario → empujo a su cara y luego a la grieta | Empuje continuo | ✅ empuje |
| 21 | 46,0 | **Macro** | **Me sumerjo en el bloque** (corte transversal): grieta, agua, cristales | Inmersión | 🔧 cutaway/rayos X |
| 22 | 48,3 | Macro | Sigo la moneda hacia la grieta → rebota y cae | Seguir al objeto | ✅ seguir |
| 23 | 50,6 | Macro | Empujo al calendario de 14 días → la gota se detiene | Empuje macro | ✅ empuje |
| 24 | 52,9 | Dos plano | Empujo al capataz eufórico y al Testigo impasible | Fundido en movimiento | ✅ empuje |
| 25 | 55,2 | General | «Mientras tanto»: vuelo rasante sobre el muro perfecto, el brillo se vuelve amenaza | Vuelo continuo | ✅ dolly |
| 26 | 57,5 | Macro | Sigo la grieta que nace en el bloque liso | Seguir a la grieta | ✅ seguir |
| 27 | 59,8 | General | Retrocedo del chorro y revelo la fuga completa, el contratista empapado | Pull-back reveal | 🔧 preset revelar |
| 28 | 62,1 | Medio → general | Misma pala y humo de cal → fundido en movimiento a la presa de hoy, gente bañándose → **corte seco** | Moving dissolve | 🔧 dissolve |

**Movimientos de la biblia que se usan:** pull-back reveal (3, 14, 27) · tilt reveal (8) · object follow (4, 12, 22, 26) · órbita (9) · foreground wipe (2, 17, 19) · push through (6, 15) · cutaway (21) · moving dissolve (28) · speed whip (16). El «look through» queda libre por si lo necesitamos.
**Que construir en cámara:** foreground wipe, push through, tilt reveal, pull-back reveal como preset, cutaway, moving dissolve y macro con desenfoque. El resto ya está en `kit/motor3d/camara.js`.
