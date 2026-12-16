# Changelog

Cambios relevantes según [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/) y [SemVer](https://semver.org/lang/es/). Las versiones publicadas indican su fecha; las propuestas aún no son releases.

## [Sin publicar]

- No hay cambios funcionales posteriores a `v0.3.0` pendientes de publicación.

## [v1.0.0] — Propuesta no publicada

### Alcance de la entrega estable
- Aplicación Angular con presentación pública, catálogo de habitaciones, consulta de disponibilidad y reservas; incluye autenticación de huéspedes y áreas de recepción y administración.
- API NestJS para inventario, disponibilidad y reservas, autenticación y permisos por roles, operaciones de recepción, suministros e indicadores administrativos; incluye los endpoints `/health`, `/version` y `/metrics`.
- Despliegue del frontend en GitHub Pages y del backend en Render mediante imágenes GHCR identificadas por SHA, con CI, comprobaciones de despliegue y workflows manuales de deploy y rollback.
- Releases empaquetadas en ZIP con checksum SHA-256.
- Se conserva el diseño visual actual; esta versión no incluye el rediseño cancelado.

## [v0.3.0] — 2026-12-16

### Añadido
- Publicación de la imagen del backend en GHCR y despliegue de Render por SHA.
- Workflow manual de rollback a una imagen identificada por SHA o etiqueta SemVer.
- Ejecución manual del despliegue del backend.

### Corregido
- Codificación del parámetro `imgURL` enviado al Deploy Hook de Render.
- Build y publicación de Pages usando la URL pública configurada del backend.
- Smoke tests que comprueban estado de la base de datos y SHA desplegado; el rollback comprueba también la existencia de la imagen en GHCR.

## [v0.2.0] — 2026-12-16

### Añadido
- Cliente Angular, catálogo, disponibilidad y flujo de reserva.
- CI del frontend, visualización de versiones y simulación local para ensayos.

## [v0.1.0] — 2026-12-15

### Añadido
- Estructura inicial, backend con inventario, reservas, disponibilidad y catálogo.
- Automatización de releases mediante etiqueta, ZIP y suma SHA256.

[v0.1.0]: https://github.com/Daniel-Hoyos2004/Hotel_Bahia-DS2/tree/v0.1.0
