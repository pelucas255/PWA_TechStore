# TechStore PWA — versión con diseño adaptable

## Qué cambió
- Rediseño visual completo con estilo tecnológico profesional.
- Diseño responsive para escritorio, tabletas y teléfonos.
- Se conservaron los identificadores y formularios usados por `auth.js`, `products.js`, `weather.js`, `paypal.js` y `app.js`.
- Se conserva el mapa Leaflet, el clima, el catálogo y el flujo PayPal Sandbox.
- Se actualizó el nombre de caché del Service Worker a `techstore-v3` para forzar la actualización.
- Se mejoró la presentación de la página sin conexión.
- Se añadió `id` al manifest.

## Instalación
1. Extrae el ZIP.
2. Crea un archivo `.env` a partir de `.env.example`.
3. Introduce tus credenciales nuevas y privadas en `.env`.
4. Ejecuta `npm install`.
5. Ejecuta `npm run dev`.
6. Abre `http://localhost:3000`.

## Importante
- No se incluye `.env`, `node_modules` ni credenciales.
- No subas `.env` a GitHub.
- Mantén PayPal en Sandbox para pruebas.
- El marcador del mapa sigue siendo una ubicación de referencia; cambia las coordenadas si tienes una ubicación comercial real autorizada.
- El modo offline conserva la estructura y los archivos precargados; los servicios de API, PayPal y el clima requieren Internet.

## Prueba responsive
En DevTools activa el modo dispositivo (`Ctrl + Shift + M`) y revisa anchuras de 360 px, 390 px, 768 px y 1280 px.
