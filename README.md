# Web Lite Optimizer

Extensión modular de navegador (Manifest V3) escrita en **Vanilla HTML/CSS/JS** sin dependencias externas, diseñada para reducir el consumo de RAM, GPU y CPU al usar aplicaciones web pesadas en equipos modestos (2–4 GB de RAM, procesadores Celeron/Atom).

No pretende reemplazar a un bloqueador de anuncios o rastreadores como uBlock Origin: se enfoca en redirecciones ligeras, control de renderizado CSS, limpieza de bloatware visual y bloqueo de reproducción automática de medios.

## Plataformas soportadas (7/7)

- **Reddit:**
  - Redirección automática (`declarativeNetRequest` + `webNavigation`) de `www.reddit.com` / `reddit.com` a `old.reddit.com`, excluyendo rutas incompatibles (`/login`, `/oauth`, `/gallery`, `/media`, `/poll`, `/chat`, `/settings`, `/submit`, enlaces `/s/`).
  - Tema oscuro ligero en CSS puro (desactiva estilos personalizados de subreddits cuando está activo).
  - Visor lightbox GPU (`ampliar`, `ampliar (N)`, `ampliar video`) con zoom por rueda/botones y arrastre, reescritura de títulos multimedia hacia el hilo en `old.reddit.com`, y botón **Copiar www**.
- **X (Twitter):**
  - Eliminación de `backdrop-filter`, animaciones y transiciones; `content-visibility: auto` en tweets.
  - Ocultación de paneles promocionales (Premium, Tendencias, A quién seguir), dock flotante de Grok/Chat, pestañas extra en `/home` y menú izquierdo auto-ocultable.
  - Bloqueo de autoplay en vídeos hasta hacer clic y pausa al salir de pantalla.
- **Pinterest:**
  - Tema oscuro ligero sin invertir fotos, eliminación de `backdrop-filter`, `box-shadow`, `will-change` y animaciones.
  - `loading="lazy"` + `decoding="async"` en imágenes, bloqueo de autoplay en vídeos y botón rápido **Descargar**.
- **Discord Web:**
  - Eliminación de `backdrop-filter`, sombras, animaciones y `will-change`; `content-visibility: auto` en mensajes.
  - Ocultación de enlaces de Nitro/Tienda/Misiones y decoraciones animadas; conversión de emojis/iconos animados a PNG estático y bloqueo de autoplay en vídeos.
- **Facebook:**
  - Eliminación de `backdrop-filter`, animaciones y sombras; ocultación de barras laterales, carrusel de Historias, Reels y *Personas que quizá conozcas*.
  - `loading="lazy"` + `decoding="async"` en imágenes y bloqueo de autoplay en vídeos.
- **Instagram:**
  - Eliminación de `backdrop-filter`, animaciones y sombras; ocultación del panel de *Sugerencias para ti*.
  - `loading="lazy"` + `decoding="async"` en imágenes y bloqueo de autoplay en Reels/vídeos.
- **TikTok:**
  - Eliminación de `backdrop-filter`, animaciones y sombras; ocultación de secciones promocionales (`Live`, `Short Drama`, `Monedas`).
  - `loading="lazy"` + `decoding="async"` en imágenes y bloqueo de autoplay en vídeos hasta hacer clic.

## Limitaciones conocidas

Esta extensión **no hace milagros** ni puede acelerar el hardware físico:

- **Tiempos de carga inicial:** plataformas como Facebook, X, Instagram, Pinterest o TikTok son SPAs pesadas construidas sobre React/MSE. Aunque tengas fibra óptica, el parseo inicial de su JavaScript y la decodificación de decenas de imágenes/vídeos siguen dependiendo de tu CPU y RAM.
- **No sustituye a uBlock Origin:** el enfoque aquí es reducir carga de renderizado (blur, animaciones, capas GPU), autoplay de medios y bloatware visual; para bloqueo general de anuncios y rastreadores conviene seguir usando uBlock Origin.
- **Cambios frecuentes de interfaz:** las redes sociales modifican su estructura HTML/CSS con frecuencia, por lo que algún selector de limpieza visual puede requerir ajustes futuros.

## Instalación local (Brave / Chromium)

1. Abre `brave://extensions` o `chrome://extensions`.
2. Activa **Modo de desarrollador** (esquina superior derecha).
3. Pulsa **Cargar descomprimida** y selecciona la carpeta `web-lite-optimizer`.

## Créditos

Creado por **Kenny Waddell** — [GitHub](https://github.com/KennyWaddell/)

## Licencia

Distribuido bajo licencia **GNU General Public License v3.0 (GPLv3)**. Consulta el archivo [LICENSE](LICENSE).
