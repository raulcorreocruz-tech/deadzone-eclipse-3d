# UndeadZone — preparación del lanzamiento

El objetivo es publicar una versión estable del juego existente, no reemplazarla por una demo. Este documento registra qué incorpora esta entrega y qué falta demostrar antes de anunciarla al público.

## Escenario 3D

Cuatro tipos de malla descargados y convertidos a GLB local: farola, barrera de obra, palé roto e hidrante. El navegador los solicita después del inicio y reutiliza las mallas entre copias. Las piezas procedurales permanecen como alternativa si falla una descarga. Los cuatro archivos suman aproximadamente 101 KiB.

Los modelos corresponden a **Zombie Apocalypse Kit, de Quaternius**, licencia **CC0**: https://quaternius.com/packs/zombieapocalypsekit.html. Fuente de descarga de los glTF originales: https://github.com/agentkaerf/FreeModels/tree/main/Zombie%20Apocalypse%20Kit%20-%20March%202024. Conversión a contenedor GLB sin modificar la geometría ni los materiales. Estas piezas son decorativas; no se han añadido colisiones con el jugador ni con la IA.

## Verificación imprescindible antes de publicar

| Área | Prueba y objetivo |
| --- | --- |
| Android de gama media | Chrome y APK en un teléfono físico. Arranque en frío, tres oleadas o 15 minutos, sin cierre ni pantalla negra. En calidad Baja: objetivo de 30 FPS sostenidos en oleadas, registrando caídas, temperatura y dispositivo. |
| iOS y equipos modestos | Safari en un iPhone y otro Android modesto: dos dedos para moverse y disparar, giro de pantalla, volver de segundo plano, ajustes persistentes. |
| PC y cooperativo | Dos jugadores reales, uno en móvil: iniciar, abrir puerta una vez, ver los mismos efectos y vehículos, reconectar tras un cambio de red y cerrar la partida sin perder progreso. |
| Datos y publicación | Verificar copia de seguridad, punto de retorno y compatibilidad de partidas guardadas. El despliegue automático de Render se habilita mediante la actualización de la rama solo después de validar la compilación. |
| APK | El proyecto tiene dos envoltorios, con URL de arranque distinta. Verificar qué APK se distribuye, su origen de arranque, la firma y la actualización desde la versión que ya usa el jugador. |
| Assets y marcas | Auditar los recursos antiguos por separado. El inventario incluye skins y jefes basados en franquicias de terceros; conservar en la edición pública solo material propio, autorizado o con licencia acreditada. |
| Realismo y mapas | Validar sensación de movimiento y combate en juego real. Los efectos de arma son de videojuego; la simulación física integral y mapas adicionales no forman parte de esta entrega. |

Un resultado de navegador emulado comprueba la interacción, no el rendimiento en un móvil físico.

## Abrir la copia de desarrollo

1. Extraer el ZIP en una carpeta nueva e instalar Node.js 20 o posterior.
2. En la carpeta del juego, ejecutar `npm install` y luego `node rescue-gateway.cjs`.
3. Abrir http://localhost:10000 en el navegador y usar **JUGAR** para probar en individual.

Esta revisión, identificada como 5.25.30, actualiza el cliente web y no incluye un APK nuevo. No usar la copia de desarrollo para crear salas con datos reales: el entorno puede seguir apuntando a servicios del juego en producción.

## Comprobaciones de esta copia

- Chromium: arranque en modo escritorio y Android simulado, carga de cuatro archivos GLB y sustitución de once elementos del escenario; si se bloquean los archivos, se conservan los objetos procedurales.
- Chromium: zombi cercano con cadera y rodillas animadas. La geometría agrupada pasa de 94 a 29 partes por modelo detallado; en calidad Baja móvil se utiliza el modelo ligero.
- Un disparo válido desencadena un destello y los impactos reutilizan efectos. Se conservan las reglas de disparo y red existentes.
- La batería de pruebas de la pasarela y el cooperativo simuló creación y entrada en salas, comienzo de partida, incorporación tardía y sincronización de efectos y puertas. No equivale a una partida real de principio a fin.
