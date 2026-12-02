# Evidencia PA / Guía de preservación digital

## Qué se entrega

Este proyecto desarrolla dos recursos educativos para primeros intervinientes y peritos de criminalística de campo en la provincia y el distrito de Colón, Panamá:

**Herramienta educativa digital:** micrositio editable con guía rápida basada en la preservación inicial de evidencia digital, checklist interactivo, simulador contextualizado a lluvia y ausencia de bolsa Faraday, formatos de acta y biblioteca audiovisual.

**Serie de cápsulas audiovisuales:** cuatro videos de motion graphics sobre embalaje, bolsa Faraday, contingencia climática en Colón y transferencia de cadena de custodia. Se entregan junto con guiones, storyboard, ficha JSON y renderizador editable.

## Abrir la herramienta

El proyecto se sirve como sitio estático. En desarrollo:

```bash
python3 -m http.server 3000
```

La herramienta incluye un botón **Editar contenido**. Los textos marcados pueden adaptarse a la unidad, institución o docente y se guardan en el navegador mediante `localStorage`. El botón **Restablecer contenido local** devuelve la versión base.

## Editar la serie de videos

Los textos, colores, títulos y tiempos están en `video-source/series.json`. El storyboard y los guiones se encuentran en `storyboard.md` y `guiones-capsulas.md`. Para volver a renderizar:

```bash
python3 video-source/render_series.py
```

Los MP4 aparecen en `videos/`. El render es reproducible, no depende de servicios externos y se exporta a 1280 × 720, 24 fps y sin audio, con texto legible y estética uniforme.

## Enfoque visual

La identidad utiliza azul navy de expediente, cyan de trazabilidad, rojo de alerta y detalles ámbar para contingencias. La retícula, los códigos `ED-CO-001`, las rutas escena → bodega → laboratorio y los sellos visuales aluden a criminalística sin mostrar datos personales, rostros ni contenido real de dispositivos.

## Alcance técnico y jurídico

La herramienta y los videos son materiales educativos y de simulación. La referencia ISO/IEC 27037 orienta identificación, recolección, adquisición y preservación de evidencia digital, pero no sustituye los manuales vigentes del Instituto de Medicina Legal y Ciencias Forenses, del Ministerio Público, de la Policía Nacional, las órdenes judiciales, las instrucciones de fabricantes ni la valoración de la autoridad competente. Las opciones de contingencia deben validarse institucionalmente antes de incorporarse a un procedimiento operativo.
