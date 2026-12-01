# PVPC RPG — 11 nov 2026

Estilo: **RPG de píxeles de 16 bits** (`pixel-rpg`). Vertical 1080×1920 (framebuffer nativo 180×320, ×6 vecino más próximo), 24 fps, ~52 s.
Sin voz: los cuadros de diálogo son los subtítulos (texto que se escribe con *blips*). Idioma: español.
Datos: `data/pvpc_2026-11-11.csv` del proyecto (último día descargado). La página lee `content.json`, generado del CSV, así que el mismo vídeo sirve para cualquier día.

Cifras del día (€/kWh): mínimo **0,150 a las 03:00**, máximo **0,300 a las 10:00** (el doble), media 0,230.
Tramos: madrugada 00–06 < 0,19 · mañana 10–13 ≈ 0,30 · tregua 14–17 ≈ 0,23 · tarde 18–21 ≈ 0,29 · noche 23:00 0,164.
Hora diurna más barata: 17:00 (0,228).

## Cambios tras la primera entrega

- **Apertura nueva (0,0–3,0 s)**: el héroe cae y aterriza sobre la hoja de un calendario de taco con el día de los datos (mes, número y día de la semana salen de `content.json`). Polvo, temblor y la esquina de la hoja que se levanta; un rayo del PICO cruza el cielo y un destello blanco corta al combate. Todo lo demás se retrasa 3 s (duración total 59,4 s).
- **Contraataque láser (≈50,0–51,6 s)**: tras parar el rayo con el escudo, el héroe saca una pistola láser y dispara tres veces (cian protegido); el PICO destella blanco con cada impacto, revienta en ráfagas de explosiones, parpadea KO y desaparece antes de «¡No te afecta! Pagas la mitad.».
- **Héroe al doble de escala** (56 px nativos) en combate y en el recorrido del día, para que se lea en el móvil.

## 1. Tres estructuras

1. **Un viaje por el día** (side-scroll): el terreno es la curva de precios; el héroe camina de 00 a 23 y sube a los picos. Claro, pero sin conflicto.
2. **La tienda de horas**: un menú de tienda donde cada hora tiene precio y se "compran" horas para cada electrodoméstico. Muy de juego, pero estático.
3. **Duelo con revancha**: arranca en mitad de un combate contra el PICO de las 10:00 y el héroe huye; recorre el día para aprender dónde está barato; vuelve al combate con un plan y gana.

**Elijo la 3, con la 1 dentro** como el recorrido de aprendizaje. Da gancho en el primer segundo (combate ya empezado, la factura bajando), un giro (el plan) y un final que repite el principio pero bien hecho. El viaje por el día es la información; el combate es la emoción.

## 2. Logline y arco

Un vecino pierde contra el pico de precio de las 10:00, recorre las 24 horas del 11 de noviembre para encontrar las horas baratas y vuelve con un plan que le deja pagar la mitad.

- Planteamiento: combate perdido, huida.
- Giro: el mapa del día; la madrugada a 0,150 es la mitad que el pico.
- Final: revancha; el pico ataca y "no te afecta"; se guarda la partida.

## 3. Referencia

Los RPG de consola de mediados de los 90 como sistema (combates laterales, ventanas de menú, objetos obtenidos, pantalla de guardado) y los mapas de "progreso del día" de los juegos de granja.
- Aprender: lectura inmediata del combate en vertical, ventanas que deslizan, la paleta como reloj del día, el silencio antes de la elección.
- No tomar: personajes, marcos de interfaz, fuentes, melodías, efectos o nombres de ningún juego.

## 4. Lista de planos (180×320 nativo)

| # | t | Plano | Encuadre / cámara | Por qué |
|---|---|---|---|---|
| 1 | 0,0–8,0 | Combate frío | Vista lateral fija: PICO arriba-izquierda, héroe abajo-derecha. Temblor 3-2-1 px al golpe; ventana de menú desliza | Gancho: conflicto ya en marcha, la factura (HP) baja |
| 2 | 8,0–12,5 | Título | Remolino de encuentro invertido → tarjeta de título con fundido Bayer | Respiro y contexto: qué día, qué es |
| 3 | 12,5–33,0 | El día | Side-scroll con paralaje (estrellas / colinas / terreno de precios) siguiendo al héroe; inclinación entera hacia arriba al llegar al muro de las 10:00; la paleta cambia por hora | El precio se vuelve geografía: subir cuesta |
| 4 | 33,0–36,5 | Mapa del día | Zoom por mosaico hacia atrás: el terreno recorrido se ve entero como gráfica de 24 columnas | **Plano firma**: el camino era la gráfica |
| 5 | 36,5–42,5 | Plan | Ventana de menú "PLAN" encima del mapa; tres objetos entran uno a uno | La decisión, legible a tamaño miniatura |
| 6 | 42,5–49,0 | Revancha | Mosaico de vuelta al combate, mismo encuadre que el plano 1; cursor duda, elige OBJETO | El final repite el principio, bien hecho |
| 7 | 49,0–53,0 | Guardar | Pantalla de guardado; la ranura se escribe | Cierre de juego; "mañana, nueva partida" |

Movimientos: temblor, side-scroll con paralaje, inclinación vertical, zoom por mosaico, ventanas que deslizan.

## 5. Beat sheet

- 0,0 Combate en marcha. Ventana superior: «¡El PICO de las 10:00 ataca!».
- 1,5 Golpe: temblor, destello de paleta, barra FACTURA baja de 100 a 40.
- 2,0 Ventana superior: «0,300 €/kWh. ¡Duele!».
- 4,5 Menú LUCHAR / OBJETO / HUIR. El cursor baja a HUIR.
- 5,5 Selección. «Huyes... a estudiar el día.» (hasta 7,8).
- 8,0 Remolino → título «PVPC · 11 NOV» + «el precio de la luz, hora a hora». Fundido Bayer.
- 12,5 Noche (paleta azul). Héroe sale de 00:00 caminando. Reloj HUD arriba: hora y precio.
- 14,0 Llega a las 03:00 (valle). Se para. Fanfarria de objeto: «¡Hora más barata! 03:00 · 0,150 €».
- 17,5 Amanece por pasos de paleta. Sube las 06–09.
- 19,5 El muro de las 10:00: inclinación arriba. «Pico: 0,300 €. El doble que de madrugada.»
- 23,0 Baja a la tregua de la tarde. A las 17:00: «Tregua: 0,228 € a las 17:00.»
- 26,5 Atardecer, segundo muro 18–21 (pasa por encima sin parar, música tensa).
- 29,0 Noche, baja a las 23:00: «A las 23:00 vuelve a bajar: 0,164 €.»
- 33,0 Mosaico hacia atrás: el día entero como gráfica; la columna 03:00 brilla cian.
- 36,5 Ventana PLAN: LAVADORA 03:00 · LAVAVAJILLAS 23:00 · HORNO 17:00.
- 42,0 Silencio real (0,5 s).
- 42,5 Mosaico al combate. «¡El PICO vuelve!»
- 44,5 Menú; el cursor duda (se para) y elige OBJETO → «Usas PLAN DEL DÍA».
- 46,0 El PICO ataca: golpe que rebota. «¡No te afecta!»
- 47,5 Victoria: fanfarria. «Pagas la mitad.»
- 49,0 Pantalla GUARDAR: «11 NOV · GUARDADO». «Mañana, nueva partida.» Hasta 53,0.

## 6. Mapa de cues

120 bpm (0,5 s por pulso, compás 4/4 = 2 s). Cortes y golpes en pulsos:
- Combate: La menor, pulsos cuadrados 12,5 % + bajo triangular + ruido. Golpe en el pulso 3 (1,5 s). Selección HUIR en el pulso 11 (5,5 s).
- Título 8,0 (compás 5): acorde de cierre + eco.
- Día 12,5: Do mayor; noche = solo triangular y arpegio suave con eco; amanecer añade bajo; día completo con batería; muro del pico (19,5) cambia a tensión (cromatismo); tarde vuelve; noche final se apaga capa a capa.
- Mapa 33,0: arpegio sostenido sobre la dominante (sin resolver).
- Plan 36,5: cada objeto en un pulso con blip; la frase se queda en la dominante.
- Silencio total 42,0–42,5 (incluida la cola de eco).
- Revancha 42,5: tema de combate otra vez, más lleno; duda del cursor = la música se detiene 1 pulso (44,5–45,0).
- Victoria 47,5: fanfarria en Do mayor, resuelve la dominante pendiente.
- Guardar 49,0: el tema del día, solo pulso con eco, ticks de guardado.

## 7. Diseño de sonido

| Sección | Ambiente | Foley | Música |
|---|---|---|---|
| Combate | — | golpe + temblor, tick de HP bajando, cursor, selección, huida (sweep) | combate |
| Título | — | remolino (barrido) | acorde de cierre |
| Día | grillos de noche (ruido filtrado, 8 bits) / pájaro chip al amanecer | pasos con eco, salto de escalón, fanfarria de objeto, blips de texto | día por capas |
| Mapa | — | barrido de mosaico, destello cian | dominante |
| Plan | — | blips de menú por objeto | suave |
| Revancha | — | cursor, error de duda (no suena, silencio), golpe que rebota (metal), victoria | combate → fanfarria |
| Guardar | — | ticks de guardado, campanilla | tema del día en pulso |

Silencios: 42,0–42,5 antes de la revancha y el pulso parado de la duda (44,5–45,0). Transiciones de sonido: el grillo de la noche entra antes del corte al día (J-cut); el eco de la fanfarria pasa por encima del corte a guardar (L-cut).

## 8. Texto

- Cuadro de diálogo = subtítulo, en el cuarto inferior del framebuffer: marco redondeado en capas (tinta / crema / lila), relleno oscuro con trama, retrato 32×32 del héroe a la izquierda cuando habla él. Se escribe a ~38 car./s con blips; ▼ parpadea al terminar.
- Ventana fina arriba para mensajes de combate y sistema.
- Fuente de píxeles propia dibujada en código (mayúsculas, minúsculas, acentos, ñ, ¿¡, €, cifras), altura de mayúscula 7 px, sombra de 1 px.
- Título en la misma fuente a 2×, contorno de 8 vecinos, degradado por filas, fundido Bayer.
- Paleta maestra: la del proyecto (fondo #1b1530, paneles morados, crema #f3e9d2, cian #5ee6eb, ámbar #ffb454, magenta #ff5fa2) ampliada con rampas de cielo, piel, pelo y verdes. **Color protegido: el cian** de la hora barata, que ningún cambio de paleta toca; enlaza la columna 03:00 del mapa, el objeto LAVADORA del plan y el escudo de la revancha.
