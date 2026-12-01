
let paypalCargado = false;
let ultimoProductoPayPal = null;
let cargandoSDKPayPal = null;

// ==========================================
// CARGAR SDK DE PAYPAL
// ==========================================

async function cargarSDKPayPal(clientId) {

    if (window.paypal) {
        return;
    }

    if (cargandoSDKPayPal) {
        return cargandoSDKPayPal;
    }

    cargandoSDKPayPal = new Promise((resolve, reject) => {

        const script = document.createElement('script');

        script.src =
            `https://www.paypal.com/sdk/js?client-id=${encodeURIComponent(clientId)}&currency=MXN&intent=capture`;

        script.onload = () => {
            if (window.paypal) {
                resolve();
            } else {
                reject(new Error('El SDK de PayPal no se inicializó.'));
            }
        };

        script.onerror = () => {
            reject(new Error('No se pudo descargar el SDK de PayPal.'));
        };

        document.head.appendChild(script);
    });

    try {
        await cargandoSDKPayPal;
    } catch (error) {
        cargandoSDKPayPal = null;
        throw error;
    }
}

// ==========================================
// SESIÓN EXPIRADA
// ==========================================

function manejarSesionExpirada(mensaje) {

    sessionStorage.removeItem('token');

    sessionStorage.removeItem('usuario');

    if (mensaje) {
        mensaje.textContent =
            'Tu sesión expiró. Inicia sesión de nuevo para pagar.';
    }

    alert('Tu sesión expiró. Inicia sesión de nuevo para pagar.');

    if (typeof mostrarAcceso === 'function') {
        mostrarAcceso();
    }
}

// ==========================================
// CONFIGURAR PAYPAL
// ==========================================

window.configurarPayPal = async function(productId) {

    const mensaje = document.getElementById('paymentMessage');
    const contenedor = document.getElementById('paypal-button-container');

    if (!mensaje || !contenedor) {
        console.error('No se encontraron los elementos de PayPal.');
        return;
    }

    if (!productId) {
        mensaje.textContent = 'Selecciona un producto.';
        return;
    }

    // Solo se reutiliza lo ya renderizado si los botones siguen
    // visibles (products.js limpia el contenedor al seleccionar).
    if (
        paypalCargado &&
        ultimoProductoPayPal === String(productId) &&
        contenedor.childElementCount > 0
    ) {
        mensaje.textContent = 'Selecciona tu método de pago.';
        return;
    }

    paypalCargado = false;
    ultimoProductoPayPal = null;

    contenedor.innerHTML = '';
    mensaje.textContent = 'Conectando con PayPal...';

    try {

        // Obtener Client ID del servidor
        const configRespuesta = await fetch('/api/paypal/config');

        const config = await configRespuesta.json();

        if (!configRespuesta.ok || !config.clientId) {
            throw new Error(
                config.message || 'No se pudo obtener el Client ID.'
            );
        }

        // Cargar SDK
        await cargarSDKPayPal(config.clientId);

        // Mostrar botones
        await renderizarBotonesPayPal(productId);

    } catch (error) {

        console.error('Error configurando PayPal:', error);

        mensaje.textContent = error.message;

        contenedor.innerHTML = '';

        throw error;
    }
};

// ==========================================
// MOSTRAR BOTONES DE PAYPAL
// ==========================================

async function renderizarBotonesPayPal(productId) {

    const contenedor = document.getElementById('paypal-button-container');
    const mensaje = document.getElementById('paymentMessage');

    contenedor.innerHTML = '';

    if (!window.paypal || !window.paypal.Buttons) {
        throw new Error('Los botones de PayPal no están disponibles.');
    }

    const botones = window.paypal.Buttons({

        // CREAR ORDEN
        createOrder: async function() {

            mensaje.textContent = 'Creando orden de pago...';

            const token = sessionStorage.getItem('token');

            if (!token) {
                throw new Error('Debes iniciar sesión para comprar.');
            }

            const respuesta = await fetch('/api/paypal/create-order', {
                method: 'POST',

                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': 'Bearer ' + token
                },

                body: JSON.stringify({
                    productId: Number(productId)
                })
            });

            if (respuesta.status === 401) {
                manejarSesionExpirada(mensaje);

                throw new Error(
                    'Tu sesión expiró. Inicia sesión de nuevo para pagar.'
                );
            }

            const orden = await respuesta.json();

            if (!respuesta.ok) {
                throw new Error(
                    orden.message || 'No se pudo crear la orden.'
                );
            }

            if (!orden.id) {
                throw new Error('PayPal no devolvió el ID de la orden.');
            }

            mensaje.textContent =
                'Completa el pago en la ventana de PayPal...';

            return orden.id;
        },

        // CAPTURAR PAGO
        onApprove: async function(data) {

            mensaje.textContent = 'Procesando pago...';

            const token = sessionStorage.getItem('token');

            const respuesta = await fetch('/api/paypal/capture-order', {
                method: 'POST',

                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': 'Bearer ' + token
                },

                body: JSON.stringify({
                    orderID: data.orderID
                })
            });

            if (respuesta.status === 401) {
                manejarSesionExpirada(mensaje);

                throw new Error(
                    'Tu sesión expiró. Inicia sesión de nuevo para pagar.'
                );
            }

            const resultado = await respuesta.json();

            if (!respuesta.ok) {
                throw new Error(
                    resultado.message || 'No se pudo completar el pago.'
                );
            }

            if (resultado.status !== 'COMPLETED') {
                throw new Error('El pago no fue completado.');
            }

            mensaje.textContent =
                '¡Pago de prueba completado correctamente!';

            console.log('Pago completado:', resultado);
        },

        // CANCELAR
        onCancel: function() {

            mensaje.textContent = 'El pago fue cancelado.';

        },

        // ERRORES
        onError: function(error) {

            console.error('Error de PayPal:', error);

            mensaje.textContent =
                error.message || 'Error al procesar el pago.';
        }

    });

    await botones.render('#paypal-button-container');

    paypalCargado = true;
    ultimoProductoPayPal = String(productId);

    mensaje.textContent = 'Selecciona tu método de pago.';
}
