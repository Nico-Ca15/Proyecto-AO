# Entre letras

Un ahorcado para dos: elijan una categoría, propongan una palabra para el otro y compitan por cometer menos errores. Las rondas son ilimitadas y quien gane cada ronda suma un punto.

## Carrera de descubrimientos

Al entrar el segundo jugador, quien creó la sala elige entre ahorcado y carrera. En la carrera ambos parten de Agua, Fuego, Tierra y Aire y combinan dos elementos para descubrir otros. El primero que encuentre el objetivo gana un punto. Hay más de 400 recetas y elementos alcanzables, con rutas de naturaleza, evolución humana, civilizaciones, tecnología y fantasía; el orden de los ingredientes no importa. Las recetas simplifican procesos reales para hacerlos jugables y no son una representación científica exacta de la evolución.

El creador elige al empezar una dificultad para toda la partida: **Explorador** (profundidad 5–7), **Experto** (8–10) o **Maratón** (11 o más). La profundidad mide la cadena más larga de una ruta más corta, no el número total de combinaciones; los objetivos más avanzados pueden requerir muchas mezclas. Cada jugador puede revelar hasta tres pistas progresivas: tema y profundidad de un ingrediente, un ingrediente y, finalmente, una receta completa. Las pistas son locales y no restan puntos.

Al avanzar a la siguiente ronda se reinicia la colección de cada jugador, pero se conserva el marcador. Hay rendición individual y una votación para saltar un objetivo sin puntos. Los objetivos no se repiten hasta agotar los disponibles para la dificultad elegida. El tiempo mostrado se calcula con los relojes de los dispositivos y es orientativo. Para evitar incompatibilidades tras una actualización, ambos jugadores deben recargar la página y crear una sala nueva.

El creador elige el juego al empezar una sala; para cambiar de juego hay que finalizar y crear otra. Como el ahorcado, la carrera está pensada para partidas amistosas: las recetas y los descubrimientos se pueden inspeccionar en el navegador.

## Reglas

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
