# 🎮 GameWiki: La Enciclopedia del Gaming

¡Bienvenido a **GameWiki**, una enciclopedia interactiva de videojuegos rápida, bilingüe y visual diseñada para entusiastas del gaming! 🚀

Combina fichas curadas con un catálogo vivo conectado a **RAWG**, **Wikipedia** y **Steam/CheapShark**, todo sin exponer claves ni requerir cuentas.

---

## ✨ Características Principales

* **🔍 Búsqueda Avanzada en Vivo**: Filtra por género, año o desarrollador con resultados locales e instantáneos desde RAWG, historial y navegación completa por teclado (`/`, flechas, `Enter`, `Esc`).
* **📖 Wikis Enriquecidas estilo Wikipedia**: Paneles laterales fijos al hacer scroll, controles de lectura (*Texto* y *Ancho*), galería de capturas (*lightbox*), tráilers, logros, requisitos de PC, DLCs, juegos relacionados y resúmenes reales en español/inglés desde Wikipedia.
* **🎲 Descubrimiento Diario**: *Juego del Día*, *Frase del Día*, selector de orden (*Populares*, *Mejor puntuados*, *Más recientes*), botón *Aleatorio* y catálogo completo por estudio.
* **💰 Ofertas en Moneda Local (LatAm)**: Comparativa de precios en Steam (proxy regional propio) y tiendas como GOG, Epic o Humble convertidas automáticamente a `USD`, `MXN`, `COP`, `CLP`, `PEN`, `UYU`, `CRC` o `BRL`.
* **📓 Perfil, Colecciones y Diario Gamer**: Organiza juegos en *Favoritos*, *Quiero Jugar*, *Jugando* y *Completados*; guarda tu calificación personal (1–5 ★) y notas privadas; desbloquea logros y exporta/importa tu colección en JSON.
* **🌓 Tema Claro/Oscuro & PWA**: Detección automática del tema del sistema, soporte offline mediante Service Worker e instalable como app.

---

## 🛠️ Arquitectura y Tecnologías

* **Frontend**: HTML5 Semántico, CSS3 con variables modernas y JavaScript ES6+ modularizado sin frameworks.
* **APIs y Proxies Serverless**: Proxies propios para **RAWG** y **Steam Store** (`netlify/functions/` y `api/` para Vercel) + **Wikipedia REST API**, **CheapShark** y tasas de cambio diarias.
* **Despliegue**: Listo para **Netlify** y **Vercel** (configura `RAWG_API_KEY` en variables de entorno).

---

## 🚀 Desarrollo local

1. Crea un archivo `.env` en la raíz con `RAWG_API_KEY=tu_clave_de_rawg`.
2. Inicia el entorno local con `npx netlify dev`.
3. Visita la web en producción: https://gamewiki-enciclopedia.netlify.app/

---
Hecho con ❤️ por [Akiyama93-INF](https://github.com/Akiyama93-INF)
