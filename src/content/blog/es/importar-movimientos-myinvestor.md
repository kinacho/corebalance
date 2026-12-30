---
title: "Cómo importar tus movimientos de MyInvestor a CoreBalance (CSV)"
description: "Qué archivo descargar de MyInvestor, órdenes o movimientos, y cómo importarlo en CoreBalance con tus traspasos y tu patrimonio de cada mes."
summary:
  - "CoreBalance detecta automáticamente los CSV de movimientos de MyInvestor por sus cabeceras (nombre del fondo, ISIN, participaciones, importe, estado) y calcula tu precio medio ponderado."
  - "El archivo de Órdenes no dice si cada una entra o sale: CoreBalance te propone los traspasos que reconoce y tú confirmas antes de guardar nada."
  - "Los fondos que ya vendiste o traspasaste también entran, para que el gráfico enseñe el patrimonio que tenías entonces. Volver a subir el archivo no duplica nada."
  - "Si la detección automática falla, puedes mapear las columnas manualmente y CoreBalance recuerda ese mapeo para futuros archivos con la misma estructura."
publishDate: "2026-08-01"
updatedDate: "2026-12-30"
author: "kinacho"
tags: [myinvestor, importar, csv, fondos-indexados]
lang: es
canonical: "https://corebalance.app/blog/importar-movimientos-myinvestor"
ogImage: "/blog/og/importar-movimientos-myinvestor.jpg"
slugs: { es: 'importar-movimientos-myinvestor', en: 'import-myinvestor-csv' }
---

Si llevas años haciendo aportaciones mensuales a tus fondos indexados en MyInvestor, reconstruir tu cartera a mano en cualquier herramienta es un suplicio: decenas de suscripciones, algún traspaso, quizá algún reembolso puntual. En esta guía verás cómo **exportar tus movimientos de MyInvestor e importarlos en CoreBalance en un par de minutos**, qué hace exactamente el importador con tu archivo y qué revisar cuando algo no cuadra.

Como siempre en CoreBalance, todo el proceso ocurre **en tu navegador**: el CSV no se sube a ningún servidor.

---

## 1. Por qué importar en lugar de teclear

Podrías limitarte a copiar el valor actual de cada fondo, y para calcular un rebalanceo puntual eso basta. Pero al importar tus movimientos reales ganas dos cosas:

* **Tu precio medio ponderado real.** CoreBalance reconstruye tus posiciones a partir de las operaciones, en orden cronológico, con el mismo método de coste medio que verías en tu bróker.
* **Cero errores de transcripción.** Con 40 o 50 aportaciones acumuladas, un dedo bailado en una cifra pasa desapercibido durante meses.

Si estás montando tu primera cartera indexada, quizá te interese antes la guía de la [cartera Bogleheads para principiantes en España](/blog/cartera-bogle-principiantes-espana).

---

## 2. Cómo exportar tus movimientos desde MyInvestor

MyInvestor no tiene un botón único de "exportar todo", y **su interfaz cambia con cierta frecuencia**, así que toma estos pasos como orientación general:

1. Inicia sesión en la **web** de MyInvestor (desde ordenador suele ser más cómodo que desde la app para descargar archivos).
2. Ve a la sección de **Inversiones > Fondos de inversión** y entra en el detalle de tus posiciones o en el histórico de **órdenes/movimientos**.
3. Busca la opción de **descargar o exportar** el listado, y elige el periodo más largo que te deje: desde tu primera aportación si es posible.
4. Sube el archivo **tal como lo descargas**, sea CSV o Excel. No lo abras y lo guardes antes: al convertirlo es donde se estropean las comas y las fechas.

### ¿Órdenes o movimientos?

Hay dos archivos distintos, y los dos sirven:

| | Órdenes | Movimientos |
|---|---|---|
| Columnas | Fecha de la orden, ISIN, importe estimado, nº de participaciones y estado | Las mismas y, además, el tipo de operación |
| ¿Dice si entra o sale? | **No.** Un reembolso y una suscripción son la misma fila | Sí |
| Qué te pide CoreBalance | Que confirmes cuáles fueron salidas | Nada más |

Si puedes elegir, descarga el que trae el **tipo de operación**.

---

## 3. Importar el CSV en CoreBalance

1. Abre el [dashboard de CoreBalance](/dashboard) y entra en la gestión de activos.
2. Pulsa el botón de **importar CSV** y arrastra tu archivo.
3. Si el archivo es el de **Órdenes**, verás la lista de operaciones para decir cuáles fueron salidas. CoreBalance te propone los traspasos que reconoce —una salida de un fondo y una entrada parecida en otro pocos días después— y tú confirmas. Mientras tanto te enseña cuántas participaciones quedan en cada fondo: **compáralas con las de tu banco**, que es la forma más rápida de saber que está bien.
4. Los ISIN se resuelven automáticamente a tickers con cotización, para que los precios se actualicen solos a partir de ese momento.
5. En la **vista previa** ves lo que tienes ahora y lo que quedará. Desmarca lo que no quieras traer, asigna la categoría y confirma.

### ¿Qué pasa si CoreBalance no reconoce mi archivo?

**Nada grave: entra en juego el mapeo manual de columnas.** Si la detección automática no alcanza confianza suficiente, CoreBalance te muestra las columnas de tu archivo para que indiques tú cuál es el nombre, el ISIN, las participaciones y el precio o importe. Ese mapeo **se guarda en tu navegador asociado a la estructura del archivo**, de modo que la próxima vez que importes un CSV con las mismas columnas se aplica solo. Además, si el detector específico se equivoca y no logra extraer nada, existe un importador genérico de respaldo que intenta interpretar la tabla por heurísticas.

---

## 4. Qué hace exactamente el importador con tu CSV

Esto no es marketing: es lo que hace el código, línea a línea.

* **Detección:** el detector de MyInvestor busca en las cabeceras marcadores como *nombre del fondo, ISIN, participaciones, valor liquidativo, importe, fecha de la orden o estado*. Con tres o más coincidencias, la confianza es alta y se salta el mapeo manual.
* **Filtro por estado:** si el archivo tiene columna **Estado**, solo se procesan las filas **finalizadas o ejecutadas**. Las órdenes pendientes o canceladas se descartan (y se listan como filas omitidas, con su motivo).
* **ISIN obligatorio:** cada fila necesita un ISIN válido. Si no hay columna de ISIN pero el código aparece dentro del nombre del fondo, el importador **lo extrae del propio texto**. Sin ISIN, la fila se omite.
* **Tipos de operación:** se interpretan como *aumento* de posición las filas cuyo tipo contiene **suscripción, compra, aportación o entrada**; y como *disminución* las que contienen **reembolso, venta o salida**. Un traspaso queda cubierto por sus dos patas: "traspaso entrada" y "traspaso salida". Si el archivo no trae el tipo, cada orden se propone como compra y se te pregunta antes de seguir.
* **Precio por participación:** si tu archivo trae una columna de precio o coste medio, se usa; si no, se calcula como **importe ÷ participaciones**. Los formatos numéricos europeos (1.234,56 €) y las fechas DD/MM/AAAA se interpretan correctamente, y el importe se asume en euros.
* **Agregación en coste medio ponderado:** todas las operaciones se ordenan cronológicamente y se reducen a una posición por ISIN. Las compras suman participaciones y coste; las ventas restan participaciones y reducen el coste total **proporcionalmente, sin alterar el precio medio** de lo que queda.
* **Lo que ya no tienes:** un fondo que vendiste o traspasaste entero no cuenta en tu cartera de hoy, pero su historia se guarda. Sin ella, el gráfico diría que en aquellos meses no tenías nada.

El resultado son tus posiciones con su **libro de operaciones**: participaciones, precio medio y la evolución de tu patrimonio desde la primera orden del archivo.

### ¿Puedo volver a subir el archivo el mes que viene?

**Sí. CoreBalance reconoce las operaciones que ya tenías y añade solo las nuevas.** Subir dos veces el mismo archivo no cambia nada. Y si el nuevo solo trae los últimos meses, se conserva lo anterior.

---

## 5. El caso especial de MyInvestor: traspasos entre fondos

Los traspasos son la operación estrella del inversor indexado español, porque permiten [rebalancear en MyInvestor sin pagar impuestos](/blog/rebalanceo-myinvestor-sin-impuestos). Y tienen una peculiaridad al importarlos que conviene entender.

### ¿Cómo trata CoreBalance los traspasos al importar?

**Cada traspaso se procesa por sus dos patas: la salida se resta del fondo de origen y la entrada se suma al fondo de destino, al valor liquidativo de la fecha del traspaso.** Es la forma correcta de reconstruir cuántas participaciones tienes y a qué precio medio *operativo* entraste en cada fondo.

> [!IMPORTANT]
> Ese precio medio es el **operativo**, no el **fiscal**. En España, los [traspasos entre fondos conservan a efectos de Hacienda el precio y la fecha de adquisición originales](/blog/traspasos-fondos-indexados-hacienda); tu bróker es quien custodia ese dato fiscal. CoreBalance es una herramienta de rebalanceo y seguimiento, no un sustituto del informe fiscal de tu entidad.

CoreBalance guarda los dos datos. El precio medio que ves es el mismo que enseña tu banco, y aparte lleva el **valor y la fecha de adquisición originales** para estimar lo que pagarías al vender. Los traspasos que hagas después de importar se apuntan desde el propio fondo, con «Traspasar a otro fondo».

---

## 6. Problemas comunes

* **"Se han omitido varias filas".** Casi siempre son órdenes no finalizadas, filas sin ISIN o filas con cero participaciones. CoreBalance te muestra el detalle de cada fila omitida y el motivo; revísalo antes de asumir que falta algo.
* **Un fondo tiene el doble de participaciones de las que tocan, o de más.** Alguna salida entró como compra. Vuelve a subir el archivo y márcala en la lista de órdenes.
* **El gráfico empieza más tarde de lo que esperabas.** El archivo no llega hasta tu primera aportación. Descarga un periodo más largo y súbelo encima.
* **Detecta otro bróker o no detecta nada.** Usa el mapeo manual de columnas; se recordará para la próxima vez.
* **El precio medio no coincide exactamente con MyInvestor.** Comprueba que el histórico exportado está completo (desde la primera aportación) y recuerda la diferencia entre coste operativo y coste fiscal en fondos con traspasos.
* **Un fondo aparece sin ticker.** Si el ISIN no se resuelve automáticamente, puedes buscarlo y asignarlo a mano desde la propia vista previa.

---

## 7. Después de importar: a rebalancear

Con tus posiciones y tu precio medio cargados, viene lo útil: define el peso objetivo de cada fondo, y cada vez que aportes ahorro nuevo CoreBalance te dirá **cuántos euros meter en cada fondo** para que la cartera vuelva sola a su sitio, sin vender nada. Si aún no tienes clara la mecánica, aquí tienes la guía completa de [cómo rebalancear una cartera indexada](/blog/como-rebalancear-cartera-indexada).

Importar el histórico se hace una vez; la disciplina de aportar y rebalancear es la que hace el resto durante las próximas décadas.
