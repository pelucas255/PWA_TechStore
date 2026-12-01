
// ==========================================
// TECHSTORE - NAVEGACIÓN PRINCIPAL
// ==========================================


// ==========================================
// OCULTAR TODAS LAS SECCIONES
// ==========================================

function ocultarSecciones() {

    const secciones = [
        'registro',
        'login',
        'inicio',
        'productos',
        'acerca'
    ];

    secciones.forEach(id => {

        const elemento = document.getElementById(id);

        if (elemento) {
            elemento.hidden = true;
        }

    });

}


// ==========================================
// MOSTRAR UNA SECCIÓN
// ==========================================

function mostrarSeccion(id) {

    ocultarSecciones();

    const seccion = document.getElementById(id);

    if (!seccion) {
        console.error('No existe la sección:', id);
        return;
    }

    seccion.hidden = false;

    // CARGAR PRODUCTOS
    if (id === 'productos') {

        cargarProductos();

    }

    // CARGAR MAPA
    if (id === 'acerca') {

        setTimeout(() => {
            inicializarMapa();
        }, 200);

    }

}


// ==========================================
// MOSTRAR REGISTRO
// ==========================================

function mostrarRegistro() {

    mostrarSeccion('registro');

}


// ==========================================
// MOSTRAR LOGIN
// ==========================================

function mostrarAcceso() {

    mostrarSeccion('login');

}


// ==========================================
// INICIAR APLICACIÓN
// ==========================================

function iniciarAplicacion() {

    const token = sessionStorage.getItem('token');

    const usuarioGuardado = sessionStorage.getItem('usuario');

    if (!token || !usuarioGuardado) {

        document.getElementById('menu').hidden = true;

        mostrarRegistro();

        return;

    }

    try {

        const usuario = JSON.parse(usuarioGuardado);

        // MOSTRAR MENÚ
        document.getElementById('menu').hidden = false;

        // MOSTRAR BIENVENIDA
        mostrarSeccion('inicio');

        const titulo = document.querySelector('#inicio h2');

        if (titulo) {

            titulo.textContent =
                `¡Bienvenido a TechStore, ${usuario.nombre}!`;

        }

        // SOLICITAR UBICACIÓN Y CLIMA
        obtenerUbicacion();

        console.log('TechStore iniciado correctamente');

    } catch (error) {

        console.error('Error al iniciar aplicación:', error);

        cerrarSesion();

    }

}


// ==========================================
// CERRAR SESIÓN
// ==========================================

function cerrarSesion() {

    sessionStorage.removeItem('token');

    sessionStorage.removeItem('usuario');

    document.getElementById('menu').hidden = true;

    mostrarAcceso();

    console.log('Sesión cerrada');

}


// ==========================================
// MAPA CON OPENSTREETMAP
// ==========================================

let mapaInicializado = false;

function inicializarMapa() {

    const contenedor = document.getElementById('map');

    if (!contenedor) {
        return;
    }

    if (mapaInicializado) {
        return;
    }

    if (typeof L === 'undefined') {

        console.error('Leaflet no está cargado');

        contenedor.textContent = 'No se pudo cargar el mapa.';

        return;

    }

    // UBICACIÓN DE REFERENCIA: CIUDAD JUÁREZ
    const latitud = 31.6904;

    const longitud = -106.4245;

    const mapa = L.map('map').setView(
        [latitud, longitud],
        13
    );

    // CAPA DE OPENSTREETMAP
    L.tileLayer(
        'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
        {
            attribution: '&copy; OpenStreetMap contributors'
        }
    ).addTo(mapa);

    // MARCADOR
    L.marker([latitud, longitud])
        .addTo(mapa)
        .bindPopup('TechStore - Ubicación de referencia')
        .openPopup();

    mapaInicializado = true;

    // ACTUALIZAR TAMAÑO DEL MAPA
    setTimeout(() => {
        mapa.invalidateSize();
    }, 300);

}


// ==========================================
// ESTADO DE CONEXIÓN
// ==========================================

function actualizarConexion() {

    const estado = document.getElementById('connectionStatus');

    if (!estado) {
        return;
    }

    if (navigator.onLine) {

        estado.textContent = 'Conectado a Internet';

    } else {

        estado.textContent = 'Modo sin conexión';

    }

}

window.addEventListener('online', actualizarConexion);

window.addEventListener('offline', actualizarConexion);


// ==========================================
// REGISTRO DEL SERVICE WORKER
// ==========================================

if ('serviceWorker' in navigator) {

    window.addEventListener('load', () => {

        navigator.serviceWorker.register('/sw.js')

            .then(registration => {

                console.log(
                    'Service Worker registrado:',
                    registration.scope
                );

            })

            .catch(error => {

                console.error(
                    'Error al registrar Service Worker:',
                    error
                );

            });

    });

}


// ==========================================
// COMPROBAR SESIÓN AL CARGAR LA PÁGINA
// ==========================================

document.addEventListener('DOMContentLoaded', () => {

    actualizarConexion();

    const token = sessionStorage.getItem('token');

    if (token) {

        iniciarAplicacion();

    } else {

        document.getElementById('menu').hidden = true;

        mostrarRegistro();

    }

});
