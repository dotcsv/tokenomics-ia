# Diapositivas web

Presentaciones hechas de animaciones web con estados. Sin dependencias ni build: sirve esta carpeta (`python3 -m http.server 8123`) y abre la presentación que quieras desde el índice.

## Estructura

```
core/                         el sistema, común a todas las presentaciones
  js/    anim.js (Anim, SVG, Tpl) · sound.js (Sfx) · engine.js (Deck) · nav.js (Nav)
  css/   base.css (lienzo, transiciones, fragmentos, tipografía, gráficas, HUD) · ui.css (índice del presentador)
  slides/ hola.js · fin.js   diapositivas comunes («Hola, soy Carlos» y «¡Eso es todo!»), con css/carlos.css y assets/carlos/
tokenomics/                   «Tokenomics de la IA»
indistinguible-de-la-magia/   «Indistinguible de la magia»
index.html                    índice de presentaciones
```

Cada presentación tiene la misma forma: `index.html` (carga `../core/` y luego lo suyo), `css/slides.css` (sus estilos y, si quiere, su tema redefiniendo las variables de `:root`), `js/slides/` (una diapositiva por archivo) y `assets/`. Las rutas a `assets/` son relativas a la carpeta de la presentación.

Para empezar una presentación nueva: copia `indistinguible-de-la-magia/` como plantilla, cambia el título en su `index.html` y añádela al índice.

## Controles
- `→` / `Espacio` / clic: siguiente paso · `←` / `Shift+clic`: paso anterior
- `Shift+→` / `Shift+←`: diapositiva siguiente / anterior
- `M` o el botón de la esquina superior izquierda (aparece al pasar el ratón): índice lateral (clic en un titular salta al inicio de esa diapositiva; clic en una pastilla salta a ese paso). `Esc` lo cierra
- `1`–`9`: ir a la diapositiva · `Inicio` / `Fin` · `F`: pantalla completa
- La URL guarda la posición: `#/2/3` = diapositiva 2, paso 3

## Cómo funciona
Cada diapositiva es un archivo en el `js/slides/` de su presentación que llama a `Deck.register({...})`:

- `steps`: número de pasos.
- `html`: el marcado. Cualquier elemento con `data-in="n"` (y opcional `data-out="m"`) aparece mientras `n ≤ paso < m`. `--d` en el `style` le da retardo.
- `data-split` en un titular lo revela letra a letra; `data-scramble` descifra el texto al aparecer.
- `setup(root)`: construye la gráfica y devuelve un `ctx`.
- `go(ctx, paso, {instant})`: declara el **estado objetivo** de cada paso. `Anim` interpola desde el valor actual, así que avanzar, retroceder o interrumpir siempre se ve suave.

El paso `-1` es el estado vacío: al entrar hacia delante se parte de él y se anima hasta el paso 0. Al volver hacia atrás, la diapositiva aparece ya construida en su último paso.

Para añadir una diapositiva: crea `js/slides/04-loquesea.js` en la presentación e inclúyelo en su `index.html`.

## Interfaz del presentador
El índice lateral (`core/js/nav.js` + `core/css/ui.css`) es independiente del tema de las diapositivas: no usa variables, fuentes ni colores de `base.css`, solo sus propios tokens `--ui-*`. Puedes cambiar el estilo de la presentación sin tocarlo.
