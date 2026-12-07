# CHRONO WORLD — Biblioteca de assets

Todos los assets son **procedurales** (geometría y texturas generadas en código, sin descargas): no hay archivos binarios que mantener y el resultado es determinista. Se usan igual desde el editor (panel _Biblioteca_, arrastrar al visor) y desde la IA (`assetId` en `createBuilding`, `createStreet`, `createRoom`, `createTerrain`, `createObject`, `createCharacter`). Las plantillas de mundos (`npm run world -- templates`) muestran casi todos en contexto.

```bash
npm run world -- assets                 # lista completa
npm run world -- assets --kind object   # filtrar por tipo
curl -H "Authorization: Bearer $(cat .chrono/token)" http://127.0.0.1:4317/api/catalog
```

## Nivel de detalle

- **Edificios** (`src/world/render/buildingDetail.ts`): fachada con huecos rehundidos; ventanas con hojas, junquillos, cortinas y persianas; recercados con orejetas, guardapolvos y frontones; balcones de forja con balaustres y macetas; toldos a rayas; portales con puertas de cuarterones, montante, aldaba, número y farol; comercios con rótulo dorado, escaparate, estantes con género y mostrador; impostas, sillares en esquina, pilastras, cornisa con dentículos y modillones, canalón y bajantes; mansardas con buhardillas y chimeneas; balaustradas con jarrones; fábricas con lucernario y chimenea; búnker con terraplén y sacos terreros.
- **Calles** (`streetDetail.ts`): adoquinado con charcos, rigolas, bordillo de granito achaflanado, losas en acera, imbornales, tapas de alcantarilla con relieve, vías de tranvía con carril de garganta y catenaria con postes, hojas y papeles.
- **Materiales PBR** (`materials.ts`): color, mapa de normales y rugosidad procedurales por superficie (yeso, piedra, ladrillo, adoquín, losa, granito, teja, madera, madera pintada, hormigón, asfalto, tierra, hierba, metal, zinc) con proyección planar en metros; suciedad y chorreones por shader.
- **Atrezo** (`props.ts`, `propsWorld.ts`): farola fernandina, árboles con hojas, tranvía 1919 con librea, ventanillas, trole y rótulos; fuente de piedra con agua que cae, monumento con estatua de bronce, pozo con tejadillo y torno, puesto de mercado con toldo y fruta, almiar, cercas, postes de telégrafo con aisladores, rocas, arbustos, setos y pinos; alambrada con concertina, cañón de campaña con ruedas de radios, tienda de campaña, parapetos de tierra y pasarelas; bote de remos, embarcadero sobre pilotes, muro de muelle de sillería, grúa portuaria de celosía y vapor costero de 40 m.
- **Personajes** (`characterArt.ts`): figuras pintadas con volumen, rostro, sombrero de época y vestuario por tipo (caballero, señora, obrero, niño, soldado, oficial).
- **Entorno** (`atmosphere.ts`, `skyline.ts`): cielo físico con nubes, iluminación por imagen y alrededores por escena (`environment.backdrop`): ciudad lejana con torres, cúpulas y ventanas encendidas de noche; campo con granjas, choperas, sotos y un pueblo con campanario; costa con mar abierto hasta el horizonte; colinas y perspectiva aérea.
- **Agua** (`materials.ts`): superficie `water` con trenes de olas y rizado procedurales, para terrenos (mar, río, dársena) y estanques de fuentes y pozos.
- **Imágenes propias**: cualquier PNG/JPG/WebP se convierte en entidad `image` (recorte, panel o calcomanía) arrastrándolo al visor o con `createImage`; ver `API_DOCUMENTATION.md` §9.

## Añadir un asset

1. Añade la entrada a `ASSET_CATALOG` en `src/world/assets.ts` (id único, categoría, `kind`, tamaño y valores por defecto).
2. Si es un objeto, añade su constructor en `src/world/render/props.ts` (usa `Kit` + `pbr()` para que se fusione por material).
3. Ejecuta `npm test`: la suite comprueba que todos los assets del catálogo se pueden crear.

## Catálogo

### Arquitectura

| id                     | Tipo     | Nombre                  | Tamaño (m)   | Descripción                                                           |
| ---------------------- | -------- | ----------------------- | ------------ | --------------------------------------------------------------------- |
| `building_madrid_1919` | building | Edificio madrileño 1919 | 14 × 15 × 12 | Fachada de 4 plantas con balcones de forja, cornisa y bajo comercial. |
| `building_classical`   | building | Edificio clásico        | 18 × 20 × 14 | Edificio noble de piedra, 5 plantas, sin comercio.                    |
| `building_modest`      | building | Casa modesta            | 8 × 7 × 8    | Vivienda popular de 2 plantas con revoco.                             |
| `building_industrial`  | building | Nave industrial         | 24 × 10 × 16 | Fábrica de ladrillo con ventanales.                                   |

### Calles y terreno

| id                   | Tipo   | Nombre            | Tamaño (m)    | Descripción                                |
| -------------------- | ------ | ----------------- | ------------- | ------------------------------------------ |
| `street_cobblestone` | street | Calle adoquinada  | 12 × 0.2 × 60 | Calzada de adoquín con aceras y bordillos. |
| `street_tram`        | street | Calle con tranvía | 14 × 0.2 × 80 | Calzada de adoquín con vías de tranvía.    |
| `street_dirt`        | street | Camino de tierra  | 6 × 0.1 × 50  | Camino rural sin aceras.                   |

### Interiores

| id              | Tipo | Nombre         | Tamaño (m)     | Descripción                                  |
| --------------- | ---- | -------------- | -------------- | -------------------------------------------- |
| `room_bunker`   | room | Sala de búnker | 8 × 3 × 6      | Sala de hormigón con techo y puerta.         |
| `room_corridor` | room | Pasillo        | 2.4 × 2.6 × 14 | Pasillo estrecho abierto por ambos extremos. |
| `room_parlor`   | room | Salón de época | 7 × 3.4 × 6    | Sala con papel pintado y suelo de madera.    |

### Mobiliario urbano

| id                | Tipo   | Nombre                | Tamaño (m)      | Descripción                                                     |
| ----------------- | ------ | --------------------- | --------------- | --------------------------------------------------------------- |
| `lamp_post_1919`  | object | Farola de forja       | 0.6 × 4.4 × 0.6 | Farola de hierro fundido con farol de gas.                      |
| `bench`           | object | Banco                 | 1.8 × 0.9 × 0.6 | Banco de madera y hierro.                                       |
| `kiosk`           | object | Quiosco de prensa     | 2.4 × 3.2 × 2.4 | Quiosco octogonal de prensa.                                    |
| `poster_column`   | object | Columna de anuncios   | 1.1 × 3 × 1.1   | Columna Morris con carteles.                                    |
| `fountain`        | object | Fuente de piedra      | 4.4 × 2.7 × 4.4 | Fuente octogonal con pilón moldurado, dos tazas y agua cayendo. |
| `statue_monument` | object | Monumento con estatua | 2.4 × 5.6 × 2.4 | Pedestal de granito escalonado con placa y figura de bronce.    |
| `telegraph_pole`  | object | Poste de telégrafo    | 1.6 × 7.2 × 0.3 | Poste de madera con crucetas y aisladores de porcelana.         |

### Vehículos de época

| id           | Tipo   | Nombre            | Tamaño (m)      | Descripción                    |
| ------------ | ------ | ----------------- | --------------- | ------------------------------ |
| `tram_1919`  | object | Tranvía 1919      | 2.3 × 3.4 × 9   | Tranvía eléctrico de dos ejes. |
| `car_1919`   | object | Automóvil 1919    | 1.7 × 1.9 × 3.8 | Turismo de época con capota.   |
| `horse_cart` | object | Carro de caballos | 1.6 × 2 × 5     | Carro de reparto con caballo.  |

### Muebles y atrezo

| id             | Tipo   | Nombre           | Tamaño (m)       | Descripción                                       |
| -------------- | ------ | ---------------- | ---------------- | ------------------------------------------------- |
| `crate`        | object | Caja de madera   | 0.8 × 0.8 × 0.8  | Caja de madera para mercancías.                   |
| `barrel`       | object | Barril           | 0.7 × 1 × 0.7    | Barril de roble con aros.                         |
| `table`        | object | Mesa             | 1.6 × 0.78 × 0.9 | Mesa de madera.                                   |
| `map_table`    | object | Mesa con mapa    | 2.2 × 0.85 × 1.4 | Mesa de mando con mapa desplegado.                |
| `chair`        | object | Silla            | 0.5 × 0.95 × 0.5 | Silla de madera.                                  |
| `desk_lamp`    | object | Lámpara de mesa  | 0.3 × 0.5 × 0.3  | Lámpara de flexo que ilumina de verdad.           |
| `hanging_lamp` | object | Lámpara colgante | 0.5 × 0.8 × 0.5  | Bombilla con pantalla metálica, cuelga del techo. |
| `wall_map`     | object | Mapa mural       | 2 × 1.4 × 0.05   | Mapa de operaciones colgado en la pared.          |

### Militar

| id                | Tipo     | Nombre             | Tamaño (m)       | Descripción                                                   |
| ----------------- | -------- | ------------------ | ---------------- | ------------------------------------------------------------- |
| `building_bunker` | building | Bloque de búnker   | 10 × 3 × 8       | Bloque de hormigón semienterrado con aspilleras.              |
| `radio`           | object   | Radio de campaña   | 0.6 × 0.5 × 0.4  | Equipo de radio militar.                                      |
| `bunk_bed`        | object   | Litera             | 2 × 1.8 × 0.9    | Litera metálica.                                              |
| `sandbags`        | object   | Sacos terreros     | 3 × 1.1 × 0.8    | Parapeto de sacos de arena.                                   |
| `barbed_wire`     | object   | Alambrada          | 4 × 1.1 × 1      | Caballetes de madera con alambre de espino y concertina, 4 m. |
| `field_gun`       | object   | Cañón de campaña   | 1.8 × 1.6 × 4.4  | Pieza de artillería con escudo, ruedas de radios y mástil.    |
| `army_tent`       | object   | Tienda de campaña  | 4.8 × 2.2 × 5.2  | Tienda militar de lona con vientos y vara.                    |
| `earth_berm`      | object   | Parapeto de tierra | 4 × 1.35 × 2.2   | Parapeto de tierra de 4 m para trincheras y nidos.            |
| `duckboard`       | object   | Pasarela de tablas | 0.8 × 0.12 × 3.1 | Tablones sobre largueros para el fondo de la trinchera.       |

### Naturaleza

| id      | Tipo   | Nombre  | Tamaño (m)      | Descripción                      |
| ------- | ------ | ------- | --------------- | -------------------------------- |
| `tree`  | object | Árbol   | 3.5 × 7 × 3.5   | Árbol de alineación urbano.      |
| `rock`  | object | Roca    | 1.5 × 0.9 × 1.3 | Roca irregular de piedra caliza. |
| `bush`  | object | Arbusto | 1.3 × 1.3 × 1.3 | Arbusto redondeado de hojas.     |
| `hedge` | object | Seto    | 3 × 1.3 × 0.9   | Seto de 3 m de largo.            |
| `pine`  | object | Pino    | 3.4 × 9.5 × 3.4 | Pino de copa cónica, 9 m.        |

### Campo y pueblo

| id             | Tipo   | Nombre            | Tamaño (m)       | Descripción                                           |
| -------------- | ------ | ----------------- | ---------------- | ----------------------------------------------------- |
| `well`         | object | Pozo              | 1.9 × 2.6 × 1.8  | Brocal de piedra con tejadillo, torno, cuerda y cubo. |
| `wooden_fence` | object | Cerca de madera   | 3.1 × 1.15 × 0.2 | Tramo de 3 m de cerca con postes y dos largueros.     |
| `haystack`     | object | Almiar            | 2.3 × 2.3 × 2.3  | Montón de heno con palo central.                      |
| `market_stall` | object | Puesto de mercado | 2.8 × 2.5 × 1.6  | Puesto con toldo de rayas y cajas de fruta y verdura. |

### Puerto y mar

| id             | Tipo   | Nombre         | Tamaño (m)      | Descripción                                                                                         |
| -------------- | ------ | -------------- | --------------- | --------------------------------------------------------------------------------------------------- |
| `rowboat`      | object | Bote de remos  | 1.5 × 0.7 × 4   | Bote de madera pintado con bancadas y remos.                                                        |
| `quay_wall`    | object | Muro de muelle | 10 × 1.4 × 1.6  | 10 m de muelle de sillería de granito con albardilla, argollas y escalerilla. Cara al mar hacia +Z. |
| `pier`         | object | Embarcadero    | 4 × 1.35 × 10   | Muelle de madera de 4 × 10 m sobre pilotes, con bolardos.                                           |
| `harbor_crane` | object | Grúa portuaria | 3.6 × 13.3 × 12 | Grúa de celosía de acero con cabina y pluma, 13 m.                                                  |
| `steamship`    | object | Vapor costero  | 7.5 × 19 × 41   | Barco de vapor de 40 m: casco negro, superestructura blanca, chimenea y mástiles.                   |

### Personajes 2D

| id                 | Tipo      | Nombre              | Tamaño (m)        | Descripción                                   |
| ------------------ | --------- | ------------------- | ----------------- | --------------------------------------------- |
| `man_suit_1919`    | character | Caballero con traje | 0.6 × 1.75 × 0.3  | Hombre con traje y sombrero.                  |
| `woman_dress_1919` | character | Señora con vestido  | 0.6 × 1.65 × 0.3  | Mujer con vestido largo y sombrero.           |
| `worker_1919`      | character | Obrero              | 0.6 × 1.72 × 0.3  | Obrero con gorra y blusón.                    |
| `child_1919`       | character | Niño                | 0.45 × 1.25 × 0.3 | Niño con gorra.                               |
| `soldier_1936`     | character | Soldado 1936        | 0.6 × 1.78 × 0.3  | Soldado con casco y fusil.                    |
| `officer_1936`     | character | Oficial 1936        | 0.6 × 1.8 × 0.3   | Oficial con gorra de plato.                   |
| `soldier_1916`     | character | Soldado 1916        | 0.6 × 1.76 × 0.3  | Soldado de la Gran Guerra con casco y capote. |
| `worker_farmer`    | character | Campesino           | 0.6 × 1.7 × 0.3   | Campesino con blusa y sombrero.               |
| `worker_sailor`    | character | Marinero            | 0.6 × 1.74 × 0.3  | Marinero del puerto con jersey.               |
| `woman_peasant`    | character | Campesina           | 0.6 × 1.6 × 0.3   | Mujer de pueblo con pañuelo y falda larga.    |
