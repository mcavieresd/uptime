# UPTIME — sitio web

Landing responsive de UPTIME, lista para publicar como **Static Site** en
DigitalOcean App Platform (gratis, con CDN, sin servidor).

El sitio es un export "standalone" (un único `.html` autocontenido: HTML + CSS +
JS + fuentes embebidas). No necesita build ni servidor: se sirve tal cual. Ya es
**responsive** — en pantallas ≤ 760 px cambia solo al menú móvil.

## Estructura

```
.
├── index.html          ← lo que se publica (generado, NO editar a mano)
├── favicon.svg         ← marca de UPTIME
├── robots.txt
├── .do/app.yaml        ← spec de DigitalOcean App Platform (Static Site)
├── scripts/deai.mjs    ← genera index.html desde el original + retoques
└── source/             ← exports originales intactos (referencia, no se publican)
    ├── Uptime - Sitio Web (standalone).html      ← fuente de index.html
    └── Uptime - Vista Movil (standalone).html    ← maqueta de presentación
```

## Cómo se generó `index.html`

`index.html` se produce con un script de reemplazos sobre el original, para que
el sitio no se vea "generado por IA", con cambios mínimos y reproducibles:

```bash
node scripts/deai.mjs
```

Retoques que aplica (ver y ajustar en [`scripts/deai.mjs`](scripts/deai.mjs)):

- **Color:** suaviza el verde neón `#00D451` → `#22B36B` (y sus variantes).
- **Secciones:** quita la numeración robótica (`01 / CAPACIDADES` → `CAPACIDADES`, etc.).
- **Tagline:** unifica el mantra en inglés (`CONTENT ALWAYS ON — ALWAYS LIVE`) a
  español (`Siempre al aire — siempre transmitiendo`).
- **`<head>`:** título real, `meta description`, Open Graph, `theme-color`,
  `lang="es"` y favicon; quita el `Bundled Page` / `Unpacking…` de relleno.

Para cambiar el verde o el tagline, edita las constantes al inicio del script y
vuelve a correr `node scripts/deai.mjs`. El script aborta si algún texto
esperado no aparece (no rompe el bundle en silencio).

## Previsualizar en local

```bash
node scripts/deai.mjs            # regenerar si hace falta
python3 -m http.server 8080      # o:  npx serve .
# abrir http://localhost:8080
```

Revisa: carga sin "Unpacking…", verde más sobrio, secciones sin numeración,
tagline en español, título correcto en la pestaña. En DevTools, modo móvil
(≤ 760 px) debe mostrar el menú hamburguesa; sin scroll horizontal.

## Desplegar en DigitalOcean App Platform

### Opción A — Dashboard (recomendado)

1. Sube este proyecto a un repo de GitHub:
   ```bash
   git init && git add . && git commit -m "UPTIME site"
   git branch -M main
   git remote add origin git@github.com:TU_USUARIO/uptime-site.git
   git push -u origin main
   ```
2. En **DigitalOcean → Apps → Create App → GitHub**, elige el repo y la rama `main`.
3. App Platform detecta un **Static Site** (sin build, output `/`). Confírmalo y crea.
4. Queda publicado en una URL `https://<algo>.ondigitalocean.app` con CDN, gratis.

> Cada `git push` a `main` vuelve a desplegar automáticamente
> (`deploy_on_push`). Para actualizar el sitio: edita en `source/` o las
> constantes del script, corre `node scripts/deai.mjs`, commitea y push.

### Opción B — CLI (`doctl`)

1. Edita `repo:` en [`.do/app.yaml`](.do/app.yaml) con tu `usuario/repo`.
2. ```bash
   doctl apps create --spec .do/app.yaml
   ```

### Dominio propio (opcional)

En **App → Settings → Domains** agrega tu dominio y crea el registro CNAME que
indique DigitalOcean.

## Notas

- Los originales en `source/` no se tocan; siempre puedes revertir o re-exportar.
- Static Sites en App Platform: 3 gratis. Este sitio no necesita servidor ni
  costo mensual.
- Para una imagen de previsualización en redes (OG image 1200×630), agrega un
  `og.png` y referencia `og:image` en `scripts/deai.mjs`.
