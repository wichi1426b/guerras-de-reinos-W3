# Guerra de Reinos — Edición Mejorada 3D

Juego de estrategia en tiempo real (RTS) en **3D** para navegador, **Humanos contra Orcos**, construido con **Three.js (r128)**, **JavaScript puro**, **Web Audio API** y simulación determinista con soporte para partidas contra IA, **Campaña de 4 misiones**, **Escaramuza hasta 4v4** y multijugador en sala en vivo.

> **Repositorio:** Este proyecto corresponde a la versión mejorada e independiente almacenada en [`https://github.com/wichi1426b/juego-mejorado-W3ue`](https://github.com/wichi1426b/juego-mejorado-W3ue), pensada para conservar todas las mejoras de mapas, modelos 3D, campaña, escaramuza, gráficos, audio y rendimiento sin sobrescribir el repositorio original.

---

## Características principales

- **6 campos de batalla** con biomas diferenciados (`forest`, `snow`, `desert`, `highland`, `volcanic`), texturas procedurales, cielo con gradiente dinámico, agua animada con espuma en las orillas, árboles con balanceo al viento, puentes 3D y estructuras escénicas.
- **56 modelos 3D mejorados** (25 variantes humanas, 25 variantes orcas y 6 monstruos/neutrales), visibles tanto en el **escaparate giratorio del menú principal** como en la **Galería 3D** a pantalla completa (`Todos girando` e `Individual`).
- **Campaña de 4 misiones** con bases enemigas fortificadas, cuenta regresiva de preparación (`prepSec`), guardias por sector, reposición gradual de tropas caídas, soldados cautivos rescatables y victoria por destrucción total de edificios enemigos.
- **Escaramuza avanzada (hasta 4v4)** con temporizador de gracia de **4:00 (240 s)** para reconstruir el edificio principal destruido, continuidad del equipo aunque caiga un aliado, **modo espectador** (`Seguir mirando`) y **transferencia de recursos solo entre aliados**.
- **Gráficos y rendimiento ajustables** (`Alta`, `Media`, `Baja` y `Auto`) con detección de aceleración GPU vs software, escala de resolución (`50%–100%`), límite de FPS y panel de diagnóstico con `F3` para evitar lentitud en distintos navegadores (Chrome/Edge).
- **Audio sintético Web Audio** por capas con música adaptada al bioma, efectos de combate, impactos, alertas y voces sintéticas configurables.
- **HUD táctico mejorado** con iconos SVG, retrato en bronce, indicadores de postura y carga, barra de grupos (`Ctrl+1..9`), barras de progreso de construcción/entrenamiento, atajos personalizables (`gdr-hk`) y modo `autoheal`.

---

## Mapas (6 campos de batalla)

Todos los mapas son de `128 × 128` casillas, con conectividad verificada mediante BFS entre bases y minas, además de caminos, campamentos neutrales y tiendas:

| ID | Mapa | Bioma | Descripción y estructuras |
| --- | --- | --- | --- |
| `0` | **Valle del Bosque** | `forest` | Bosque clásico con pueblo antiguo central, plaza empedrada, fuente de dos niveles y casas alrededor. |
| `1` | **Tundra Helada** | `snow` | Llanuras nevadas con fortaleza/castillo vacío central, murallas parciales, torreones y puertas anchas. |
| `2` | **Dunas Rojas** | `desert` | Cañón rojizo con cresta diagonal, tres pasos y aldea desierta con oasis, pozo-fuente y casas de adobe. |
| `3` | **Bosque del Crepúsculo** | `highland` | Tierras altas otoñales, lagos gemelos, tres puentes 3D y ruinas rituales con fuente rúnica y obeliscos. |
| `4` | **Garganta de Basalto** | `volcanic` | Desfiladero de obsidiana con caldera central y ciudadela oscura amurallada. |
| `5` | **Ciudadela Real** *(nuevo)* | `forest` | **Enorme ciudad medieval amurallada de `48 × 48` casillas** (`x: 40–87, z: 40–87`) que protege toda la urbe en su interior: murallas altas almenadas, 4 grandes torreones de esquina, 8 torres de vigilancia, **4 puertas monumentales con arco elevado de 8 casillas de ancho**, gran plaza central con **Fuente Real**, puestos de mercado, faroles, avenidas en cruz, **4 edificios gigantes** (**Catedral Gótica**, **Fortaleza Real**, **Gran Salón del Gremio y Mercado** y **Academia Arcana**) y **16 casas y tiendas pequeñas** con entramado de madera. |

### Diseño técnico de *Ciudadela Real*
- Las murallas exteriores, los 4 grandes edificios, las 16 viviendas y la base `2×2` de la fuente usan bloqueo sólido real (`g = 2`) para el pathfinding y la colocación de edificios.
- La máscara `noRock` evita que el motor genere rocas sueltas o desniveles sobre las estructuras arquitectónicas y permite que el minimapa dibuje mampostería clara para distinguir murallas y manzanas.
- Las 4 puertas abiertas (`8` casillas) y las avenidas interiores permiten el paso fluido de ejércitos completos de un extremo al otro del mapa sin atascos.

---

## Unidades, héroes, edificios y monstruos (56 modelos 3D)

Los 48 tipos base definidos en `public/data.js` más las 8 variantes de galería/mejora en `public/game.js` suman los **56 modelos 3D** inspeccionables desde el menú o la **Galería 3D**:

### Humanos (21 base + 4 variantes)
- **Héroes:** Paladín (`hpa`), Hechicera (`hso`), Montaraz (`hrg`).
- **Unidades:** Campesino (`hpe`), Soldado (`hft`), Ballestero (`hcb`), Caballero (`hkn`), Jinete de águila (`hea`), Catapulta (`hca`), Sacerdote (`hpr`), Mago de batalla (`hmg`), Elemental de agua (`swe`, invocación).
- **Edificios:** Ayuntamiento (`hth`), Granja (`hfa`), Cuartel (`hba`), Herrería (`hbs`), Altar de héroes (`hal`), Aguilera (`hav`), Torre de guardia (`hto`), Mercado (`hmk`), Taller de asedio (`hwk`).
- **Variantes 3D adicionales:** Campesino (oro), Campesino (madera), Torreón (`hth_2`), Castillo (`hth_3`).

### Orcos (21 base + 4 variantes)
- **Héroes:** Maestro de hachas (`obm`), Chamán (`osh`), Brujo (`obr`).
- **Unidades:** Peón (`ope`), Guerrero orco (`ogr`), Lancero (`osp`), Jinete de lobo (`owr`), Jinete de buitre (`ovr`), Lanzarrocas (`oca`), Curandero (`opr`), Berserker (`obk`), Lobo espiritual (`swo`, invocación).
- **Edificios:** Fortaleza (`oth`), Madriguera (`ofa`), Campamento de guerra (`oba`), Forja de guerra (`obs`), Altar de héroes (`oal`), Nido de buitres (`oav`), Torre de vigía orca (`oto`), Bazar (`omk`), Taller de asedio orco (`owk`).
- **Variantes 3D adicionales:** Peón (oro), Peón (madera), Bastión (`oth_2`), Ciudadela (`oth_3`).

### Neutrales y monstruos (6)
- Bandido (`nbd`), Araña gigante (`nsp`), Ogro (`nog`), Gólem de roca (`ngo`), Tienda del mercader (`nsh`), Mina de oro (`mine`).

---

## Modos de juego

### Campaña (4 misiones)
1. **1. Primeras Defensas** — Mapa `Valle del Bosque` · Humanos · Preparación: `120 s`.
2. **2. Cruce de Hielo** — Mapa `Tundra Helada` · Humanos · Preparación: `105 s`.
3. **3. La Horda Despierta** — Mapa `Dunas Rojas` · Orcos · Preparación: `95 s`.
4. **4. Bastión de Ceniza** — Mapa `Garganta de Basalto` · Humanos · Preparación: `90 s`.

Cada misión incluye bases enemigas fortificadas, patrullas y defensores por sector, reposición gradual de bajas enemigas, grupos neutrales de cautivos rescatables y victoria al destruir todos los edificios rivales.

### Escaramuza y partidas en equipo
- **Plazo de reconstrucción (4:00):** si un jugador pierde su edificio principal, dispone de `240 s` para levantar otro antes de quedar derrotado.
- **Continuidad y espectador:** si cae un jugador en un equipo, sus aliados siguen luchando y el jugador eliminado puede levantar la niebla de guerra en modo **Seguir mirando**.
- **Transferencia de recursos entre aliados:** envío de oro y madera únicamente a compañeros de equipo (nunca al bando enemigo).

---

## Rendimiento y gráficos

Desde **Sonido y gráficos** en el menú principal (o durante la partida) se puede ajustar:

- **Calidad gráfica:** `Alta` (sombras suaves `2048/1024`, mayor resolución), `Media` (equilibrada), `Baja` (sin sombras ni efectos pesados) o `Auto` (detecta renderizado por software y baja automáticamente la carga).
- **Escala de resolución:** ajuste manual entre `50%` y `100%` (`gdr-res`).
- **Límite de FPS:** configurable (`gdr-fpscap`) para mantener fluidez y menor uso de CPU en navegadores como Chrome y Edge.
- **Diagnóstico (`F3`):** muestra FPS, tiempo de frame, resolución, nivel gráfico y nombre del adaptador GPU o renderizador por software.

---

## Controles principales

| Acción | Control (PC) |
| --- | --- |
| Seleccionar / caja de selección | Clic izquierdo / arrastrar |
| Orden inteligente (mover, atacar, recolectar) | Clic derecho |
| Encadenar órdenes | `Mayús` + orden |
| Mover cámara | Flechas / borde de pantalla |
| Acercar / alejar | Rueda del ratón |
| Mover / Atacar / Detener / Mantener / Patrullar | `M` / `A` / `S` / `H` / `P` |
| Cambiar postura / Reparar / Construir | `T` / `R` / `B` |
| Habilidades de héroe | `Q`, `W`, `E` |
| Grupos de control | `Ctrl + 1..9` / `1..9` |
| Señal al equipo | `Alt + clic` (mapa o minimapa) |
| Última alerta | `Espacio` (sin selección) o `Retroceso` |
| Diagnóstico de rendimiento | `F3` |
| Cancelar acción | `Esc` |

> En móvil y tableta hay soporte táctil completo (arrastrar cámara, pellizcar zoom, botón **Grupo** y doble toque para elegir todas las unidades del mismo tipo).

---

## Correcciones recientes incluidas

- **Bloqueo en modo campaña corregido:** se corrigió una declaración `var` faltante (`ha`, `hb`, `d`) en `handleFx` dentro de `public/game.js` en modo estricto (`'use strict'`), que detenía la actualización de la partida y el movimiento de unidades al dispararse el primer proyectil. Verificado en las 4 misiones y en los efectos visuales `1..14`.
- **Nuevo mapa *Ciudadela Real* (`id: 5`):** ciudad amurallada gigante (`48 × 48` casillas) con murallas sólidas, 4 puertas amplias, 4 edificios emblemáticos enormes, 16 casas pequeñas, plaza real, fuente, puestos y minimapa con mampostería arquitectónica.

---

## Estructura del proyecto

```text
├── index.html          # Interfaz, pantallas, menú, Galería 3D, HUD y estilos
├── public/
│   ├── data.js         # Constantes, 6 mapas, 48 tipos base, mejoras, objetos e IA
│   ├── sim.js          # Motor RTS determinista, pathfinding, campaña, gracia y tributo
│   ├── models.js       # Constructores 3D de las 56 unidades, héroes, edificios y monstruos
│   ├── render.js       # Escena Three.js, biomas, agua/cielo shaders, puentes, Ciudadela Real y gráficos
│   ├── game.js         # Entrada, HUD, audio Web Audio, escaparate 3D, Galería 3D y campaña
│   ├── net.js          # Sincronización de sala y comandos online
│   └── three.min.js    # Three.js r128
├── test.cjs            # Pruebas de conectividad BFS y simulación IA en todos los mapas
├── fuzz.cjs            # Pruebas de estrés sobre el motor de simulación
├── package.json        # Scripts de desarrollo, compilación y lint
└── vite.config.ts      # Configuración de Vite (puerto 3000)
```

---

## Ejecución local y pruebas

Requisitos: **Node.js 18+**.

```bash
# Instalar dependencias
npm install

# Servidor de desarrollo (http://localhost:3000)
npm run dev

# Verificar sintaxis de los módulos del juego
for f in public/data.js public/sim.js public/models.js public/render.js public/net.js public/game.js; do node --check "$f"; done

# Pruebas de conectividad y simulación 4v4 en los 6 mapas
node test.cjs

# Comprobar tipos y compilar para producción
npm run lint
npm run build
```

---

## Publicación en GitHub

Este repositorio está preparado para sincronizarse en:
**`https://github.com/wichi1426b/juego-mejorado-W3ue`**

Antes de subir los cambios, `npm run lint`, `npm run build` y las verificaciones de los 6 mapas pasan sin errores.
