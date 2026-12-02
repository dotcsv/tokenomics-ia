# Diapositivas web · Tokenomics

Presentación hecha de animaciones web con estados. Sin dependencias ni build: abre `index.html` o sirve la carpeta (`python3 -m http.server 8123`).

## Controles
- `→` / `Espacio` / clic: siguiente paso · `←` / `Shift+clic`: paso anterior
- `Shift+→` / `Shift+←`: diapositiva siguiente / anterior
- `M` o el botón de la esquina superior izquierda (aparece al pasar el ratón): índice lateral (clic en un titular salta al inicio de esa diapositiva; clic en una pastilla salta a ese paso). `Esc` lo cierra
- `1`–`9`: ir a la diapositiva · `Inicio` / `Fin` · `F`: pantalla completa
- La URL guarda la posición: `#/2/3` = diapositiva 2, paso 3

## Cómo funciona
Cada diapositiva es un archivo en `js/slides/` que llama a `Deck.register({...})`:

- `steps`: número de pasos.
- `html`: el marcado. Cualquier elemento con `data-in="n"` (y opcional `data-out="m"`) aparece mientras `n ≤ paso < m`. `--d` en el `style` le da retardo.
- `data-split` en un titular lo revela letra a letra; `data-scramble` descifra el texto al aparecer.
- `setup(root)`: construye la gráfica y devuelve un `ctx`.
- `go(ctx, paso, {instant})`: declara el **estado objetivo** de cada paso. `Anim` interpola desde el valor actual, así que avanzar, retroceder o interrumpir siempre se ve suave.

El paso `-1` es el estado vacío: al entrar hacia delante se parte de él y se anima hasta el paso 0. Al volver hacia atrás, la diapositiva aparece ya construida en su último paso.

Para añadir una diapositiva: crea `js/slides/04-loquesea.js` e inclúyelo en `index.html`.

## Interfaz del presentador
El índice lateral (`js/nav.js` + `css/ui.css`) es independiente del tema de las diapositivas: no usa variables, fuentes ni colores de `style.css`, solo sus propios tokens `--ui-*`. Puedes cambiar el estilo de la presentación sin tocarlo.

## Imágenes de fondo de la apertura

En `assets/flows/`, descargadas de Wikimedia Commons:

- `steam.png` — «SteamEngine Boulton&Watt 1784», grabado de R. H. Thurston. Dominio público.
- `electric.jpg` — «Patent Drawing for T. A. Edison's Incandescent Electric Lamp» (NARA 6277646). Dominio público.
- `internet.png` — «Arpanet logical map, march 1977». Dominio público.
- `ai.svg` — diagrama de red neuronal dibujado para esta presentación (sin licencia de terceros).
