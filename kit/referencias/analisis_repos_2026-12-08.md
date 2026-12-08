# Análisis de repositorios de estilo (8-dic-2026)

Leídos como texto; no se ejecutó ningún script de ellos. Las capturas de vídeos de Rick's Clips que traen esos repositorios son material privado de estudio: nunca se usan en nuestros vídeos.

| Repositorio | Qué es | ¿Sirve con Higgsfield? |
|---|---|---|
| ricksclips-animation-skill (V1.1) | Estudio completo en three.js para un usuario concreto: 150 personajes dibujados en código, 42 controles, gráfica del PC, voz Fish Audio | El sistema no. Sus **mediciones** de 20-24 vídeos de Rick's Clips sí |
| RicksClips_Animation_Skill_V1.2 | Versión "ligera" del mismo sistema + biblioteca de 27 movimientos de cámara | Igual: ideas y números, no el sistema |
| lemo-opuscar | 99 estilos de película hechos con código (grabado, iluminación medieval, ukiyo-e, noticiario…) | Sus descripciones de estilo sirven como base de prompts por época |
| graphify | Mapa de código para programadores | No |

## Mediciones de Rick's Clips que adoptamos
- **Color**: luz mediana 0,43-0,57; sombras violeta (b* ≈ −6), luz principal cálida; muy saturado. Nuestro búnker medía luz 0,31 y sombras marrones (b* +13). → opción `"grado": "rick"` del motor (luz 0,43, sombras b* +1) y prompts con «cool blue-violet shadows, bright exposure».
- **La luz cambia con la historia**: mediodía → atardecer → noche azul en la explicación.
- **Cámara baja**, a la altura de los ojos del personaje (82 % de los planos); planos inclinados en caídas y momentos dramáticos.
- **Temblor de impacto**: cambia de lado cada fotograma, ~3 px a 720p, se apaga en 6-8 fotogramas, con un poco de giro. → motor actualizado.
- **Voz**: 3,6 palabras/s en inglés, casi sin pausas; −14 LUFS. Nuestro búnker iba a 2,6 palabras/s. → guion de 185-200 palabras para 60-66 s.
- **Guion**: la primera frase ES el acto raro con un detalle exacto (mediana 14 palabras); presente desde la segunda frase; el objeto se describe sin nombrarlo hasta el final; un burlón con un chiste; una regla con número; escalada en pasos fechados; la explicación («Verás…») o pronto (4-11 %) o al final (65-94 %), nunca en medio; última frase = respuesta y nada más (bucle).
- **Transiciones**: casi sin cortes secos; la cámara sigue un objeto de un sujeto al siguiente, barridos con desenfoque o un fundido de 6-8 fotogramas al cambiar de sitio.

## No adoptamos
- Contar sin nombres ni fechas (Rick lo hace como fábula): nosotros somos un canal de historia; fechas y lugares son nuestra marca. Pocos, pero sí.
- Su sistema three.js entero (requiere su PC, su reparto de 150 muñecos y semanas de trabajo).

## Estilos de lemo-opuscar útiles por época (para 2-3 planos «documento» por vídeo, nunca el vídeo entero)
| Época | Estilo | Uso |
|---|---|---|
| Edad Media | gilded-illumination (manuscrito con pan de oro) | flashback, «lo que cuentan las crónicas» |
| Florencia / Leonardo | engraving (grabado a buril, color a mano después) + boceto en sepia | inventos, planos, retratos sin cara real |
| Japón | ukiyoe | si se hace algún vídeo de Japón |
| Guerras, fronteras | comic-history (mapa impreso con muñecos de papel) | quién gana qué territorio |
| Rutas, viajes | map-explainer | trayectos (Colón, calzadas romanas) |
| Siglo XX | newsreel / halftone-dossier | titulares, informes secretos |
| Grecia, Egipto | sin estilo directo en la librería: crear el nuestro (cerámica de figuras negras; papiro pintado) | |
El cuerpo del vídeo sigue siendo nuestro diorama con el Testigo: es la marca del canal.
