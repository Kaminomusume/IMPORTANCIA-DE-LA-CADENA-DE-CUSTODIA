# Fuente editable de la serie Evidencia PA

La serie se genera con `render_series.py` a partir de `series.json`. El renderizador produce cuatro MP4 en `videos/` con 1280×720, 24 fps y sin audio. Los textos, colores, títulos, tiempos y pasos están separados en JSON para poder editarse sin tocar la lógica de animación.

## Render

```bash
python3 video-source/render_series.py
```

## Archivos

- `series.json`: contenido editable.
- `render_series.py`: composición y animación reproducible.
- `../storyboard.md`: storyboard de lectura y timing.
- `../guiones-capsulas.md`: guiones y texto visible.

El material es educativo. Antes de usarlo en capacitación formal o como protocolo, contrastarlo con la versión vigente de los manuales institucionales panameños y con las instrucciones del fabricante de la bolsa de aislamiento.
