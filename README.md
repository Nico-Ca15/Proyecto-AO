# Entre letras

Un ahorcado para dos: elijan una categoría, propongan una palabra para el otro y compitan por cometer menos errores. Las rondas son ilimitadas y quien gane cada ronda suma un punto.

## Carrera de descubrimientos

Al entrar el segundo jugador, quien creó la sala elige entre ahorcado y carrera. En la carrera ambos parten de Agua, Fuego, Tierra y Aire y combinan dos elementos para descubrir otros. El primero que encuentre el objetivo gana un punto. Hay más de 400 recetas y elementos alcanzables, con rutas de naturaleza, evolución humana, civilizaciones, tecnología y fantasía; el orden de los ingredientes no importa. Las recetas simplifican procesos reales para hacerlos jugables y no son una representación científica exacta de la evolución.

El creador elige al empezar una dificultad para toda la partida: **Explorador** (profundidad 5–7), **Experto** (8–10) o **Maratón** (11 o más). La profundidad mide la cadena más larga de una ruta más corta, no el número total de combinaciones; los objetivos más avanzados pueden requerir muchas mezclas. Cada jugador puede revelar hasta tres pistas progresivas: tema y profundidad de un ingrediente, un ingrediente y, finalmente, una receta completa. Las pistas son locales y no restan puntos.

Al avanzar a la siguiente ronda se reinicia la colección de cada jugador, pero se conserva el marcador. Hay rendición individual y una votación para saltar un objetivo sin puntos. Los objetivos no se repiten hasta agotar los disponibles para la dificultad elegida. El tiempo mostrado se calcula con los relojes de los dispositivos y es orientativo. Para evitar incompatibilidades tras una actualización, ambos jugadores deben recargar la página y crear una sala nueva.

El creador elige el juego al empezar una sala; para cambiar de juego hay que finalizar y crear otra. Como el ahorcado, la carrera está pensada para partidas amistosas: las recetas y los descubrimientos se pueden inspeccionar en el navegador.

## Duelo de bombas

El creador elige Duelo de bombas y la dificultad. Los dos jugadores deben confirmar que están listos: tras una cuenta de preparación de tres segundos, cada uno resuelve sus módulos. Ambos reciben los mismos tipos de módulos, las mismas reglas y el mismo número de pasos, pero con datos diferentes. Cada módulo tiene sus instrucciones en «Cómo funciona». El orden es libre y un error reinicia solo la secuencia del módulo correspondiente.

- **Principiante:** 3 módulos, 8 minutos y 5 errores máximos.
- **Intermedio:** 4 módulos, 6 minutos y 3 errores máximos.
- **Experto:** 6 módulos, 5 minutos y 2 errores máximos.

El primero que complete sus módulos gana un punto. Al llegar al límite de errores la bomba individual explota y el rival puede continuar. Si ambas explotan o se agota el tiempo antes de que alguien complete su bomba, nadie gana puntos. Tras cada ronda, ambos confirman para generar nuevas bombas y luego vuelven a confirmar que están listos. Las rondas son ilimitadas.

El temporizador utiliza una hora límite compartida y la estimación de desfase de Firebase (`.info/serverTimeOffset`). La conexión y la latencia pueden afectar la precisión: el ganador es la primera victoria aceptada en la transacción, no necesariamente la primera pulsación física. El reloj y las reglas se ejecutan en el navegador, por lo que esta versión no es resistente a trampas ni garantiza un arbitraje autoritativo. No hay detección automática de abandono; si alguien sale, el otro puede finalizar la partida.

## Duelo de dardos

Juego de arena para dos computadores y teclado físico. El creador selecciona 5 puntos, 10 puntos o sin límite y decide si habrá potenciadores. Ambos eligen clase y confirman para comenzar. Controles: **W/S** avanzar o retroceder, **A/D** girar, **Espacio** disparar y **E** activar la habilidad. Al perder el foco de la ventana se sueltan las teclas y la partida se pausa.

Cada jugador tiene un dardo. Si golpea una pared o cobertura queda allí y su propietario puede recogerlo acercándose. Un dardo abandonado durante 35 segundos vuelve automáticamente para evitar bloqueos. Un impacto sin protección da un punto y comienza una ronda con cuenta atrás. Explorador tiene un impulso; Guardián, un escudo temporal. Si se activan potenciadores aparecen periódicamente velocidad, recuperación del dardo o escudo. Al alcanzar el objetivo ambos pueden pedir revancha; para el modo sin límite se usa «Finalizar partida».

El navegador del creador simula la partida y Firebase sincroniza controles, presencia y estados aproximadamente cada 120 ms. El invitado usa interpolación visual. **Es una primera versión para partidas amistosas**, no un servidor autoritativo: la latencia puede afectar los impactos y favorecer al anfitrión, y un participante puede manipular el juego. Si uno pierde conexión o deja de tener activa la ventana, ambos deben esperar a que regrese; la simulación se reanuda desde el último estado disponible. Si el anfitrión se recarga o desconecta abruptamente, se recupera desde la última instantánea publicada y pueden perderse unos instantes de partida. No hay cambio automático de anfitrión.

Las actualizaciones en tiempo real producen más lecturas y escrituras en Realtime Database que los juegos por turnos; revisa los límites y costos de tu plan. La sala puede conservar datos temporales de la arena hasta que se elimine o se inicie una revancha. No requiere cambiar las reglas de Firebase existentes.

## Imperio Colombiano

Juego de propiedades para dos, con tablero propio de 24 casillas inspirado en Colombia y dinero ficticio. El creador elige partida clásica (hasta una bancarrota) o un límite de 20 o 40 turnos **totales entre ambos**. Los lanzamientos adicionales por dobles forman parte del mismo turno.

La banca entrega $1.500.000 a cada jugador y paga $200.000 al cruzar la salida. Al caer en una propiedad libre se puede comprar o subastar. En la subasta los jugadores ofertan por turnos en múltiplos de $10.000; si nadie oferta, la propiedad queda libre. Transportes y servicios calculan el alquiler según la cantidad del mismo tipo que posee el propietario y, en los servicios, los dados.

Los cinco grupos de propiedades tienen dos casillas. Un grupo completo y sin hipotecas cobra el doble de renta base sin construir. Se pueden comprar hasta cinco niveles por propiedad (el quinto representa un hotel), construyendo y vendiendo de manera equilibrada. Con 1–5 niveles la renta es 5, 10, 15, 20 o 30 veces la renta base. Una mejora se vende por la mitad de su costo. Para hipotecar un grupo, primero se venden todas sus construcciones; la hipoteca paga el 50 % del precio y cancelarla cuesta el 55 %. Una propiedad hipotecada no cobra renta.

Una oferta puede incluir dinero y hasta una propiedad por cada lado; las propiedades deben estar libres de hipotecas y de construcciones en su grupo. El destinatario acepta o rechaza, y el proponente puede retirar la oferta. Las seis cartas de evento se sortean con reposición y producen cobros o pagos.

Si falta dinero para pagar una deuda, el jugador puede vender mejoras o hipotecar activos. Solo puede declararse en bancarrota si incluso liquidando todo no alcanza para cubrirla. Cuando la deuda es con el otro jugador, este recibe el saldo, la mitad del costo de las mejoras y las propiedades, conservando sus hipotecas; con una deuda al banco, las propiedades regresan al banco.

Para salir de detención se puede pagar $50.000 antes de lanzar o intentar dobles. Tras tres intentos fallidos se paga obligatoriamente y termina el movimiento de ese turno. Tres dobles seguidos llevan a detención. En una partida por turnos, al alcanzar el límite gana el mayor patrimonio: saldo más precio de compra de propiedades libres, mitad del precio de las hipotecadas y costo de construcciones. La finalización anticipada no declara ganador.

Las acciones se aplican mediante transacciones y la sala se recupera al recargar con el mismo navegador. El juego no detecta automáticamente el abandono ni elimina salas antiguas. Los dados, eventos, reglas y saldos se procesan en los clientes: no se deben usar para apuestas reales ni para partidas donde haga falta protección contra trampas.

## Reglas del ahorcado

- El turno de elegir categoría alterna en cada ronda.
- Cada jugador propone una palabra de 3 a 20 letras para su rival. La categoría se respeta por confianza.
- Ambos adivinan simultáneamente con un máximo de seis errores.
- Si ambos aciertan, gana quien cometa menos errores; si solo uno acierta, gana ese jugador. Los empates y las derrotas de ambos no dan puntos.
- La Ñ es distinta de la N. Las vocales con tilde y la Ü se adivinan con su letra sin tilde.
- Ambos deben confirmar para comenzar la siguiente ronda. Cualquiera puede terminar la partida.

## Configurar Firebase

GitHub Pages solo aloja archivos estáticos. Para sincronizar la partida se necesita un proyecto de Firebase con Realtime Database. Consulta los límites y condiciones vigentes del plan gratuito antes de usarlo.

1. Crea un proyecto en [Firebase Console](https://console.firebase.google.com/).
2. En **Authentication → Sign-in method**, activa **Anonymous**.
3. Crea una **Realtime Database** y elige su región. No dejes activas reglas de prueba abiertas.
4. En la pestaña **Rules** de Realtime Database, copia y publica el contenido de `database.rules.json`.
5. En la configuración del proyecto, registra una aplicación web y copia su configuración en `js/firebase-config.js`. Incluye `databaseURL`: puedes obtenerla en la pantalla de Realtime Database si no aparece en el fragmento generado.
6. En **Authentication → Settings → Authorized domains**, añade el dominio de tu página de GitHub Pages (por ejemplo, `usuario.github.io`) y el dominio local que uses para las pruebas, si es necesario.

La configuración web de Firebase no es una contraseña: se publica junto con la página. La seguridad depende de las reglas de la base de datos.

## Ejecutar localmente

Sirve la carpeta con un servidor HTTP, por ejemplo:

```sh
python -m http.server 8000
```

Abre `http://localhost:8000` en dos navegadores o perfiles separados. Un jugador crea una sala y comparte el código con el otro. No abras el archivo directamente con `file://`.

La sesión anónima y el código de sala se guardan en el navegador para intentar recuperar la partida después de recargar. Dos pestañas del mismo perfil comparten identidad: para probar dos jugadores usa perfiles o navegadores distintos.

## Publicar en GitHub Pages

1. Crea un repositorio en GitHub y sube estos archivos, incluida tu configuración de Firebase.
2. En **Settings → Pages**, selecciona **Deploy from a branch**, la rama principal y la carpeta `/ (root)`.
3. Abre la URL que proporcione GitHub y compártela. Ambos jugadores usan esa misma página y se unen con el código de sala.

## Privacidad y límites de esta versión

Este proyecto está pensado para partidas amistosas, no para competiciones ni información sensible. Las reglas requieren autenticación anónima y limitan quién puede escribir en una sala, pero **cualquier usuario autenticado que conozca un código puede leer sus datos**, incluidas las palabras. Además, un participante con conocimientos técnicos puede inspeccionar o manipular los datos de su sala. Ocultar palabras y validar cada jugada de forma fiable requiere lógica confiable en un servidor y reglas más estrictas.

Las salas no caducan ni se eliminan automáticamente. Puedes borrarlas manualmente desde Firebase Console; una limpieza automática requeriría añadir un servicio de backend. El juego no detecta en tiempo real si un jugador cierra el navegador: el otro puede esperar o finalizar la partida.
