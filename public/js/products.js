let productoSeleccionado = null;

// Imágenes locales incluidas en public/images
function obtenerImagenProducto(producto) {
    const imagenBD = String(producto.imagen || '').trim();

    if (imagenBD) {
        const nombreArchivo = imagenBD.split('/').pop().toLowerCase();
        const ruta = `/images/${nombreArchivo}`;

        // Se normaliza a /images/ para evitar rutas antiguas incorrectas.
        if (['teclado.jpg', 'audifonos.jpg', 'laptop.jpg', 'producto-default.jpg'].includes(nombreArchivo)) {
            return ruta;
        }
    }

    const nombre = String(producto.nombre || '').toLowerCase();

    if (nombre.includes('teclado')) return '/images/teclado.jpg';
    if (nombre.includes('audifono') || nombre.includes('auricular')) return '/images/audifonos.jpg';
    if (nombre.includes('laptop') || nombre.includes('computadora')) return '/images/laptop.jpg';

    return '/images/producto-default.jpg';
}

// ==========================================
// CARGAR PRODUCTOS DESDE MYSQL
// ==========================================

async function cargarProductos() {
    const contenedor = document.getElementById('productList');

    if (!contenedor) {
        console.error('No se encontró el contenedor de productos.');
        return;
    }

    contenedor.innerHTML = '<p>Cargando productos...</p>';

    try {
        const respuesta = await fetch('/api/products');

        if (!respuesta.ok) {
            throw new Error('Error al cargar productos');
        }

        const productos = await respuesta.json();
        contenedor.innerHTML = '';

        if (!Array.isArray(productos) || productos.length === 0) {
            contenedor.textContent = 'No hay productos disponibles.';
            return;
        }

        productos.forEach(producto => {
            const tarjeta = document.createElement('article');
            tarjeta.className = 'product';

            const imagen = document.createElement('img');
            imagen.src = obtenerImagenProducto(producto);
            imagen.alt = producto.nombre || 'Producto tecnológico';
            imagen.loading = 'lazy';
            imagen.onerror = function () {
                this.onerror = null;
                this.src = '/images/producto-default.jpg';
            };

            const nombre = document.createElement('h3');
            nombre.textContent = producto.nombre || 'Producto';

            const descripcion = document.createElement('p');
            descripcion.textContent = producto.descripcion || '';

            const precio = document.createElement('h3');
            const precioNumero = Number(producto.precio);
            precio.textContent = Number.isFinite(precioNumero)
                ? `$${precioNumero.toFixed(2)} MXN`
                : 'Precio no disponible';

            const existencias = document.createElement('p');
            existencias.textContent = `Existencias: ${Number(producto.stock) || 0}`;

            const boton = document.createElement('button');
            boton.type = 'button';
            boton.textContent = 'Seleccionar producto';

            if (Number(producto.stock) <= 0 || !Number.isFinite(precioNumero) || precioNumero <= 0) {
                boton.disabled = true;
                boton.textContent = Number(producto.stock) <= 0 ? 'Agotado' : 'No disponible';
            } else {
                boton.addEventListener('click', () => seleccionarProducto(producto.id));
            }

            tarjeta.append(imagen, nombre, descripcion, precio, existencias, boton);
            contenedor.appendChild(tarjeta);
        });

    } catch (error) {
        console.error('Error cargando productos:', error);
        contenedor.textContent = 'No se pudieron cargar los productos. Comprueba la conexión con el servidor.';
    }
}

// ==========================================
// SELECCIONAR PRODUCTO
// ==========================================

async function seleccionarProducto(id) {
    const mensaje = document.getElementById('paymentMessage');
    const contenedorPayPal = document.getElementById('paypal-button-container');

    if (!id || !mensaje || !contenedorPayPal) {
        console.error('No se pudo seleccionar el producto: faltan datos o elementos.');
        return;
    }

    productoSeleccionado = Number(id);
    contenedorPayPal.innerHTML = '';
    mensaje.textContent = 'Producto seleccionado. Preparando PayPal...';

    if (typeof window.configurarPayPal !== 'function') {
        console.error('No se encontró window.configurarPayPal().');
        mensaje.textContent = 'No se pudo conectar con PayPal. Comprueba que paypal.js esté cargado.';
        return;
    }

    try {
        await window.configurarPayPal(productoSeleccionado);
    } catch (error) {
        console.error('Error al configurar PayPal:', error);
        mensaje.textContent = error.message || 'No se pudieron preparar los métodos de pago.';
    }
}

function obtenerProductoSeleccionado() {
    return productoSeleccionado;
}
