
function obtenerUbicacion() {
    const contenedor = document.getElementById('weatherInfo');

    if (!navigator.geolocation) {
        contenedor.textContent = 'Tu navegador no soporta geolocalización.';
        return;
    }

    navigator.geolocation.getCurrentPosition(
        posicion => {
            const lat = posicion.coords.latitude;
            const lon = posicion.coords.longitude;

            consultarClima(lat, lon);
        },
        error => {
            contenedor.textContent =
                'No se pudo obtener la ubicación. Revisa los permisos del navegador.';
        }
    );
}

async function consultarClima(lat, lon) {
    const contenedor = document.getElementById('weatherInfo');
    const pronostico = document.getElementById('forecastInfo');

    try {
        const respuesta = await fetch(
            `/api/weather?lat=${lat}&lon=${lon}`
        );

        const datos = await respuesta.json();

        if (!respuesta.ok) {
            throw new Error(datos.message);
        }

        const clima = datos.actual;
        const condicion = clima.weather[0];

        contenedor.innerHTML = `
            <h3>${clima.name}</h3>
            <img
              src="https://openweathermap.org/img/wn/${condicion.icon}@2x.png"
              alt="${condicion.description}"
            >
            <h2>${Math.round(clima.main.temp)} °C</h2>
            <p>${condicion.description}</p>
            <p>Humedad: ${clima.main.humidity}%</p>
            <p>Sensación térmica: ${Math.round(clima.main.feels_like)} °C</p>
        `;

        pronostico.innerHTML = '<h3>Pronóstico de las próximas horas</h3>';

        datos.pronostico.list.slice(0, 5).forEach(item => {
            const icono = item.weather[0].icon;

            pronostico.innerHTML += `
                <div class="forecast-item">
                    <p>${new Date(item.dt * 1000).toLocaleString('es-MX')}</p>
                    <img
                      src="https://openweathermap.org/img/wn/${icono}.png"
                      alt="${item.weather[0].description}"
                    >
                    <strong>${Math.round(item.main.temp)} °C</strong>
                    <p>${item.weather[0].description}</p>
                </div>
            `;
        });

    } catch (error) {
        contenedor.textContent = 'No fue posible consultar el clima.';
        console.error(error);
    }
}
