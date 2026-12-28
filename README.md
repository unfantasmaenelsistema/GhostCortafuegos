# FIREWALL UNO

Juego de cartas **UNO** temático de ciberseguridad **100% client-side** (sin backend ni API keys), diseñado con estética **Cyber-Tabletop**, efectos de sonido sintetizados con **Web Audio API**, guardado automático en `localStorage` y listo para desplegar directamente en **GitHub Pages** (`base: './'` en `vite.config.ts`).

---

## Características principales

- **Baraja oficial exacta de 108 cartas** con los 4 colores clásicos asociados a protocolos de red.
- **2 a 4 jugadores** en modo **Humano (Pass & Play local con pantalla de privacidad)** o contra **bots IA estratégicos**.
- **Modos de partida**: *Ronda única* o *Torneo oficial a 500 puntos*.
- **Reglas configurables**:
  - **Acumulación (*Stacking*)**: encadena `+2` sobre `+2` y `+4` sobre `+4`.
  - **Robo de mazo**: *Regla oficial* (robas 1 y puedes jugarla al instante si sirve) o *Robar hasta poder jugar*.
  - **Regla 7–0** (opcional): el `7` intercambia manos con un rival; el `0` rota todas las manos en el sentido de juego.
- **Reglas oficiales obligatorias**:
  - Reparto inicial de 7 cartas y 1 carta inicial en el descarte (si sale un `DDOS +4` se devuelve al mazo y se rebaraja).
  - En partidas de **2 jugadores**, `REVERSE PROXY` actúa exactamente igual que un `DROP` (repites turno).
  - **Rebarajado automático** del descarte cuando se agota el mazo de robo (conservando la carta superior visible).
  - **Botón `¡UNO!` y `¡PILLADO!`**: si un jugador baja a 1 carta sin cantar `¡UNO!`, cualquier rival puede pulsar `¡PILLADO!` para penalizarle con `+2` cartas.
  - **Auditoría oficial del `DDOS +4`**: el afectado puede aceptar el `+4` o **Auditar** si el lanzador tenía alguna carta del color anterior en mano (si hizo trampa roba 4 el lanzador; si era legal roba 6 el desafiante).
- **Audio sintetizado** (sin archivos externos) con botón de silencio persistente.
- **Persistencia local**: la partida en curso se guarda automáticamente en `localStorage` y ofrece el botón **Continuar partida** al recargar.

---

## La baraja oficial de 108 cartas

### 4 colores / protocolos (25 cartas × 4 = 100)

| Color | Protocolo | Etiqueta | Descripción |
| :--- | :--- | :--- | :--- |
| **Rojo** | Firewall | `HTTP` | Alertas y filtrado de tráfico web |
| **Azul** | TCP | `BLUE` | Defensa y control de sesiones |
| **Verde** | SSH | `CRYPT` | Acceso remoto y cifrado |
| **Amarillo** | DNS | `ROUTE` | Resolución y enrutamiento |

Por cada color:
- **1** carta del número `0`
- **2** cartas de cada número del `1` al `9` (18 cartas)
- **2** cartas **DROP** (Salta turno · `20 pts`)
- **2** cartas **REVERSE PROXY** (Cambio de sentido · `20 pts`)
- **2** cartas **SYN FLOOD +2** (El siguiente roba 2 y pierde turno · `20 pts`)

### Comodines negros (8 cartas)

- **4** cartas **NAT SWITCH** (Comodín: elige el nuevo color/protocolo · `50 pts`)
- **4** cartas **DDOS +4** (Comodín Roba 4: elige color y el siguiente roba 4 o audita · `50 pts`)

---

## Cómo jugar

1. En la pantalla inicial pulsa **Jugar ahora** para empezar al instante (tú contra 3 bots en Torneo a 500 pts) o **Configurar mesa** para elegir jugadores, nombres, modo y reglas.
2. Si existe una partida guardada en el navegador, aparecerá el botón **Continuar partida**.
3. En tu turno, haz clic en una carta **resaltada** de tu mano para jugarla. Las cartas atenuadas no son válidas para el color/valor/ataque actual.
4. Si no puedes o no quieres jugar, pulsa el **mazo central** para robar.
5. Cuando juegues un comodín (`NAT SWITCH` o `DDOS +4`), selecciona el nuevo color/protocolo en el selector radial o con las teclas **`1`–`4`**.
6. Cuando te queden **2 cartas** y vayas a tirar una (o justo al quedarte con 1), pulsa **`¡UNO!`** (o la tecla **`U`**).
7. Si un bot se olvida de cantar `¡UNO!`, pulsa el botón **`¡PILLADO! (+2)`** que aparecerá bajo su avatar.

### Puntuación (Modo Torneo a 500 puntos)

Al terminar cada ronda, el ganador suma el valor de todas las cartas que quedaron en las manos de los rivales:
- **Números (`0`–`9`)**: su valor nominal.
- **`DROP` / `REVERSE PROXY` / `SYN FLOOD +2`**: `20` puntos.
- **`NAT SWITCH` / `DDOS +4`**: `50` puntos.

El primero en alcanzar o superar **500 puntos** gana el torneo.

---

## Controles y atajos de teclado

| Tecla | Acción |
| :--- | :--- |
| `Enter` / `Espacio` | Iniciar partida desde la pantalla de título |
| `1` / `2` / `3` / `4` | Elegir color en el selector radial (Rojo / Azul / Amarillo / Verde) |
| `U` | Cantar `¡UNO!` |
| `M` | Silenciar / activar efectos de sonido |
| `Esc` / `P` | Pausar o reanudar la partida |

---

## Instalación y desarrollo local

Requisitos: **Node.js 18+** y `npm`.

```bash
# 1. Instalar dependencias
npm install

# 2. Arrancar servidor de desarrollo
npm run dev

# 3. Comprobar tipos TypeScript
npm run lint

# 4. Ejecutar pruebas unitarias de reglas y baraja
npx tsx --test src/game/rules.test.ts

# 5. Compilar versión de producción (genera /dist con rutas relativas './')
npm run build

# 6. Previsualizar la compilación local
npm run preview
```

---

## Despliegue en GitHub Pages

El proyecto ya tiene configurado `base: './'` en `vite.config.ts`, por lo que todos los recursos usan rutas relativas.

### Opción A: GitHub Actions (recomendada)

Crea `.github/workflows/deploy.yml` en tu repositorio:

```yaml
name: Deploy to GitHub Pages

on:
  push:
    branches: [main]

permissions:
  contents: read
  pages: write
  id-token: write

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 20
      - run: npm ci
      - run: npm run build
      - uses: actions/upload-pages-artifact@v3
        with:
          path: dist

  deploy:
    needs: build
    runs-on: ubuntu-latest
    environment:
      name: github-pages
      url: ${{ steps.deployment.outputs.page_url }}
    steps:
      - id: deployment
        uses: actions/deploy-pages@v4
```

Luego en **Settings → Pages** del repositorio, selecciona **Source: GitHub Actions**.

### Opción B: Carpeta `/dist` manual

Ejecuta `npm run build` y publica el contenido de la carpeta `dist/` en la rama `gh-pages`.

---

## Estructura del proyecto

```text
├── vite.config.ts             # Configuración Vite con base: './'
├── index.html                 # Punto de entrada y fuentes tipográficas
└── src/
    ├── index.css              # Tema Cyber-Tabletop y animaciones CSS
    ├── App.tsx                # Orquestador de mesa, IA, atajos y persistencia
    ├── game/
    │   ├── types.ts           # Tipos, estados, perfiles IA y metadatos
    │   ├── deck.ts            # Baraja oficial de 108 cartas y puntuación
    │   ├── education.ts       # Tips, enciclopedia de cartas y banco de preguntas
    │   ├── rules.ts           # Motor puro de reglas, auditoría +4, mitigación e IA
    │   ├── rules.test.ts      # Pruebas unitarias (node:test)
    │   ├── sound.ts           # Sintetizador de audio (Web Audio API)
    │   └── storage.ts         # Guardado y lectura en localStorage
    └── components/
        ├── TitleScreen.tsx    # Pantalla principal con emblema SVG y cartas
        ├── SetupModal.tsx     # Configuración de jugadores, modo y reglas
        ├── UnoCard.tsx        # Cartas UNO y dorso en SVG/CSS
        ├── RadialColorPicker.tsx  # Selector radial de 4 protocolos
        ├── TableHUD.tsx       # Avatares rivales, ¡PILLADO! e indicador activo
        └── GameModals.tsx     # Desafío +4, Regla 7, Pass & Play, Pausa y Resumen
```

---

## Licencia

Uso libre educativo y personal.
