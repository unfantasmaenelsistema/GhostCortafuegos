<p align="center"><img src="public/logo.png" alt="Un Fantasma en el Sistema" width="110"></p>

# GhostCortafuegos

Juego de cartas para aprender puertos y servicios de red. Cada carta es un servicio real, con su puerto y un sello que dice si va cifrado, en claro o si no debe salir de la red interna. De 2 a 4 participantes en la misma pantalla; todos menos el primero pueden ser la CPU.

**[Jugar en el navegador](https://unfantasmaenelsistema.github.io/GhostCortafuegos/)** · sin instalar nada y sin registro

![Mesa con cuatro equipos](docs/screenshots/juego.png)

| Un ataque | Pregunta de defensa | Móvil |
| --- | --- | --- |
| ![Ataque de phishing y formas de responder](docs/screenshots/ataque.png) | ![Pregunta sobre ransomware](docs/screenshots/pregunta.png) | ![Partida en un móvil](docs/screenshots/movil.png) |

## Cómo se juega

El objetivo es quedarse sin cartas antes que nadie.

- **Juega una carta que coincida** con la que está a la vista en familia (web, correo, acceso remoto o datos) o en sello. Si no, roba una.
- **Migra:** sobre un servicio en claro, pon su sustituto cifrado (SSH sobre Telnet) y juegas otra vez.
- **Ataca** a quien elijas. Cada ataque se para con su defensa: phishing con doble factor, ransomware con copias 3-2-1, fuerza bruta con límite de intentos y DDoS con filtrado.
- **Las defensas valen para dos cosas:** guardarlas para un ataque o jugarlas en tu turno para cambiar de familia.
- **La última carta no puede ser un servicio en claro.**

Al cerrar la ronda, cada carta que queda en la mano suma riesgo. La partida termina cuando alguien llega al límite, y gana quien tenga menos.

**Consejo** propone una jugada. Con varias personas, cada una descubre sus cartas al llegar su turno. La partida se guarda sola en el navegador.

## Qué se aprende

- **Puertos:** 24 servicios con su número y una explicación breve.
- **Cifrado:** qué sustituye a Telnet, FTP, HTTP, LDAP y otros servicios en claro.
- **Exposición:** qué servicios no se publican en Internet.
- **Defensa:** qué medida para cada ataque.
- **Repaso:** 16 preguntas con explicación. Aparecen al recibir un ataque, y acertar reduce el daño.

## Límites

- Es una simplificación: cada servicio lleva un solo sello, aunque en la práctica muchos admiten varias configuraciones.
- Se juega en un solo dispositivo; no hay partidas en red.

## Desarrollo

Hace falta [Bun](https://bun.sh/).

```bash
bun install
bun run dev      # http://localhost:3000
bun run lint     # tipos
bun run test     # reglas, CPU y partidas completas
bun run build
```

React, TypeScript, Vite y Tailwind. Sin servidor propio.

## Licencia

[MIT](LICENSE).

Proyecto educativo independiente de [Un Fantasma en el Sistema](https://www.unfantasmaenelsistema.com/), sin relación con los fabricantes de otros juegos de cartas.
