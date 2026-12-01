
require('dotenv').config();

const express = require('express');
const path = require('path');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('./config/db');

const app = express();

// ==========================================
// CONFIGURACIÓN GENERAL
// ==========================================

const PORT = process.env.PORT || 3000;

const PAYPAL_BASE_URL =
    process.env.PAYPAL_BASE_URL ||
    'https://api-m.sandbox.paypal.com';

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// ==========================================
// MIDDLEWARE DE AUTENTICACIÓN
// ==========================================

function verificarToken(req, res, next) {
    const authorization = req.headers.authorization;

    if (!authorization || !authorization.startsWith('Bearer ')) {
        return res.status(401).json({
            message: 'No autorizado. Inicia sesión.'
        });
    }

    const token = authorization.split(' ')[1];

    try {
        req.usuario = jwt.verify(
            token,
            process.env.JWT_SECRET
        );

        next();

    } catch (error) {
        return res.status(401).json({
            message: 'Token inválido o expirado'
        });
    }
}

// ==========================================
// REGISTRO DE USUARIOS
// ==========================================

app.post('/api/register', async (req, res) => {
    try {
        const { nombre, correo, password } = req.body;

        if (!nombre || !correo || !password) {
            return res.status(400).json({
                message: 'Todos los campos son obligatorios'
            });
        }

        if (password.length < 8) {
            return res.status(400).json({
                message: 'La contraseña debe tener al menos 8 caracteres'
            });
        }

        const [usuarios] = await db.query(
            'SELECT id FROM usuarios WHERE correo = ?',
            [correo]
        );

        if (usuarios.length > 0) {
            return res.status(409).json({
                message: 'El correo ya está registrado'
            });
        }

        const passwordHash = await bcrypt.hash(password, 10);

        await db.query(
            `INSERT INTO usuarios
            (nombre, correo, password)
            VALUES (?, ?, ?)`,
            [nombre, correo, passwordHash]
        );

        res.status(201).json({
            message: 'Usuario registrado correctamente'
        });

    } catch (error) {
        console.error('Error en registro:', error);

        res.status(500).json({
            message: 'Error al registrar usuario'
        });
    }
});

// ==========================================
// INICIO DE SESIÓN
// ==========================================

app.post('/api/login', async (req, res) => {
    try {
        const { correo, password } = req.body;

        if (!correo || !password) {
            return res.status(400).json({
                message: 'Ingresa tu correo y contraseña'
            });
        }

        const [usuarios] = await db.query(
            'SELECT * FROM usuarios WHERE correo = ?',
            [correo]
        );

        if (usuarios.length === 0) {
            return res.status(401).json({
                message: 'Correo o contraseña incorrectos'
            });
        }

        const usuario = usuarios[0];

        const passwordCorrecta = await bcrypt.compare(
            password,
            usuario.password
        );

        if (!passwordCorrecta) {
            return res.status(401).json({
                message: 'Correo o contraseña incorrectos'
            });
        }

        if (!process.env.JWT_SECRET) {
            throw new Error('JWT_SECRET no está configurado');
        }

        // Sin expiresIn: el token no caduca (la sesión solo termina
        // al cerrar sesión o si cambia JWT_SECRET).
        const token = jwt.sign(
            {
                id: usuario.id,
                correo: usuario.correo
            },
            process.env.JWT_SECRET
        );

        res.json({
            message: 'Inicio de sesión correcto',
            token,
            usuario: {
                id: usuario.id,
                nombre: usuario.nombre,
                correo: usuario.correo
            }
        });

    } catch (error) {
        console.error('Error en login:', error);

        res.status(500).json({
            message: 'Error al iniciar sesión'
        });
    }
});

// ==========================================
// CONSULTAR PERFIL
// ==========================================

app.get('/api/perfil', verificarToken, async (req, res) => {
    try {
        const [usuarios] = await db.query(
            'SELECT id, nombre, correo FROM usuarios WHERE id = ?',
            [req.usuario.id]
        );

        if (usuarios.length === 0) {
            return res.status(404).json({
                message: 'Usuario no encontrado'
            });
        }

        res.json(usuarios[0]);

    } catch (error) {
        console.error('Error al consultar perfil:', error);

        res.status(500).json({
            message: 'Error al consultar perfil'
        });
    }
});

// ==========================================
// CONSULTAR PRODUCTOS
// ==========================================

app.get('/api/products', async (req, res) => {
    try {
        const [productos] = await db.query(
            'SELECT * FROM productos ORDER BY id DESC'
        );

        res.json(productos);

    } catch (error) {
        console.error('Error al consultar productos:', error);

        res.status(500).json({
            message: 'Error al consultar productos'
        });
    }
});

// ==========================================
// CONSULTAR CLIMA CON OPENWEATHER
// ==========================================

app.get('/api/weather', async (req, res) => {
    try {
        const { lat, lon } = req.query;

        if (
            lat === undefined ||
            lon === undefined ||
            !Number.isFinite(Number(lat)) ||
            !Number.isFinite(Number(lon)) ||
            Number(lat) < -90 ||
            Number(lat) > 90 ||
            Number(lon) < -180 ||
            Number(lon) > 180
        ) {
            return res.status(400).json({
                message: 'Coordenadas inválidas'
            });
        }

        if (!process.env.OPENWEATHER_API_KEY) {
            return res.status(500).json({
                message: 'API Key de OpenWeather no configurada'
            });
        }

        const base =
            'https://api.openweathermap.org/data/2.5';

        const parametros = new URLSearchParams({
            lat,
            lon,
            appid: process.env.OPENWEATHER_API_KEY,
            units: 'metric',
            lang: 'es'
        });

        const [actual, pronostico] = await Promise.all([
            fetch(`${base}/weather?${parametros}`),
            fetch(`${base}/forecast?${parametros}`)
        ]);

        if (!actual.ok || !pronostico.ok) {
            const errorActual = actual.ok
                ? null
                : await actual.text();

            const errorPronostico = pronostico.ok
                ? null
                : await pronostico.text();

            console.error('Error OpenWeather:', {
                clima: actual.status,
                errorActual,
                pronostico: pronostico.status,
                errorPronostico
            });

            return res.status(502).json({
                message: 'Error al consultar OpenWeather',
                climaStatus: actual.status,
                pronosticoStatus: pronostico.status
            });
        }

        res.json({
            actual: await actual.json(),
            pronostico: await pronostico.json()
        });

    } catch (error) {
        console.error('Error clima:', error);

        res.status(500).json({
            message: 'Error interno al consultar el clima'
        });
    }
});

// ==========================================
// CONFIGURACIÓN PÚBLICA DE PAYPAL
// ==========================================

app.get('/api/paypal/config', (req, res) => {
    if (!process.env.PAYPAL_CLIENT_ID) {
        return res.status(500).json({
            message: 'Client ID de PayPal no configurado'
        });
    }

    res.json({
        clientId: process.env.PAYPAL_CLIENT_ID
    });
});

// ==========================================
// OBTENER TOKEN DE PAYPAL
// ==========================================

async function obtenerTokenPayPal() {
    const clientId = process.env.PAYPAL_CLIENT_ID;

    // Acepta los dos nombres de variable
    const secret =
        process.env.PAYPAL_CLIENT_SECRET ||
        process.env.PAYPAL_SECRET;

    if (!clientId || !secret) {
        throw new Error(
            'Faltan las credenciales de PayPal en el archivo .env'
        );
    }

    const credenciales = Buffer
        .from(`${clientId}:${secret}`)
        .toString('base64');

    const respuesta = await fetch(
        `${PAYPAL_BASE_URL}/v1/oauth2/token`,
        {
            method: 'POST',
            headers: {
                Authorization: `Basic ${credenciales}`,
                'Content-Type': 'application/x-www-form-urlencoded'
            },
            body: 'grant_type=client_credentials'
        }
    );

    const datos = await respuesta.json();

    if (!respuesta.ok) {
        console.error(
            'Error autenticando PayPal:',
            datos
        );

        throw new Error(
            'No se pudo autenticar con PayPal. Revisa las credenciales Sandbox.'
        );
    }

    return datos.access_token;
}

// ==========================================
// CREAR ORDEN DE PAYPAL
// ==========================================

app.post(
    '/api/paypal/create-order',
    verificarToken,
    async (req, res) => {
        try {
            const { productId } = req.body;

            console.log(
                'Producto recibido por PayPal:',
                productId
            );

            // Validar identificador
            if (
                productId === undefined ||
                !Number.isInteger(Number(productId)) ||
                Number(productId) <= 0
            ) {
                return res.status(400).json({
                    message: 'Identificador de producto inválido'
                });
            }

            // Consultar producto en MySQL
            const [productos] = await db.query(
                `SELECT id, nombre, precio, stock
                 FROM productos
                 WHERE id = ?`,
                [Number(productId)]
            );

            if (productos.length === 0) {
                return res.status(404).json({
                    message: 'Producto no encontrado'
                });
            }

            const producto = productos[0];
            const precio = Number(producto.precio);

            // Validar precio
            if (
                !Number.isFinite(precio) ||
                precio <= 0 ||
                precio > 100000
            ) {
                return res.status(400).json({
                    message: 'El precio del producto no es válido'
                });
            }

            // Validar existencias
            if (Number(producto.stock) <= 0) {
                return res.status(400).json({
                    message: 'Producto sin existencias'
                });
            }

            // Obtener token de PayPal
            const token = await obtenerTokenPayPal();

            // Crear orden de pago
            const respuesta = await fetch(
                `${PAYPAL_BASE_URL}/v2/checkout/orders`,
                {
                    method: 'POST',
                    headers: {
                        Authorization: `Bearer ${token}`,
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({
                        intent: 'CAPTURE',
                        purchase_units: [
                            {
                                description: producto.nombre,
                                custom_id: String(producto.id),
                                amount: {
                                    currency_code: 'MXN',
                                    value: precio.toFixed(2)
                                }
                            }
                        ]
                    })
                }
            );

            const datos = await respuesta.json();

            if (!respuesta.ok) {
                console.error(
                    'Error creando orden PayPal:',
                    datos
                );

                return res.status(502).json({
                    message: 'PayPal rechazó la creación de la orden'
                });
            }

            console.log(
                'Orden PayPal creada:',
                datos.id
            );

            res.status(201).json(datos);

        } catch (error) {
            console.error('Error creando orden:', error);

            res.status(500).json({
                message: error.message
            });
        }
    }
);

// ==========================================
// CAPTURAR PAGO DE PAYPAL
// ==========================================

app.post(
    '/api/paypal/capture-order',
    verificarToken,
    async (req, res) => {
        try {
            const { orderID } = req.body;

            if (
                !orderID ||
                typeof orderID !== 'string'
            ) {
                return res.status(400).json({
                    message: 'Identificador de orden inválido'
                });
            }

            const token = await obtenerTokenPayPal();

            const respuesta = await fetch(
                `${PAYPAL_BASE_URL}/v2/checkout/orders/${encodeURIComponent(orderID)}/capture`,
                {
                    method: 'POST',
                    headers: {
                        Authorization: `Bearer ${token}`,
                        'Content-Type': 'application/json'
                    }
                }
            );

            const datos = await respuesta.json();

            if (!respuesta.ok) {
                console.error(
                    'Error capturando pago PayPal:',
                    datos
                );

                return res.status(502).json({
                    message: 'No se pudo completar el pago'
                });
            }

            if (datos.status !== 'COMPLETED') {
                return res.status(400).json({
                    message: 'El pago no fue completado',
                    status: datos.status
                });
            }

            console.log(
                'Pago PayPal completado:',
                orderID
            );

            res.json(datos);

        } catch (error) {
            console.error('Error capturando pago:', error);

            res.status(500).json({
                message: error.message
            });
        }
    }
);

// ==========================================
// RUTA PRINCIPAL
// ==========================================

app.get('/', (req, res) => {
    res.sendFile(
        path.join(__dirname, 'public', 'index.html')
    );
});

// ==========================================
// RUTAS NO ENCONTRADAS
// ==========================================

app.use((req, res) => {
    res.status(404).json({
        message: 'Ruta no encontrada'
    });
});

// ==========================================
// INICIAR SERVIDOR
// ==========================================

app.listen(PORT, () => {
    console.log('====================================');
    console.log('       TIENDA PWA - TECHSTORE');
    console.log('====================================');
    console.log(`Servidor: http://localhost:${PORT}`);
    console.log('Base de datos: MySQL');
    console.log('Clima: OpenWeather');
    console.log('Pagos: PayPal Sandbox');
    console.log('====================================');
});
