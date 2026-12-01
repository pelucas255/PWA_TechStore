CREATE DATABASE IF NOT EXISTS tienda_pwa
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_unicode_ci;

USE tienda_pwa;

-- Estas tablas coinciden con los campos utilizados por server.js.
-- CREATE TABLE IF NOT EXISTS no modifica tablas que ya existan.

CREATE TABLE IF NOT EXISTS usuarios (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nombre VARCHAR(150) NOT NULL,
    correo VARCHAR(190) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    fecha_registro TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS productos (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nombre VARCHAR(150) NOT NULL,
    descripcion TEXT,
    precio DECIMAL(10,2) NOT NULL,
    imagen VARCHAR(255),
    stock INT NOT NULL DEFAULT 0
);

-- Productos de demostración: se insertan solo si la tabla está vacía.
INSERT INTO productos (nombre, descripcion, precio, imagen, stock)
SELECT 'Teclado Mecánico', 'Teclado mecánico RGB', 1200.00, 'teclado.jpg', 20
WHERE NOT EXISTS (SELECT 1 FROM productos);

INSERT INTO productos (nombre, descripcion, precio, imagen, stock)
SELECT 'Audífonos Gamer', 'Audífonos con sonido envolvente', 850.00, 'audifonos.jpg', 15
WHERE NOT EXISTS (SELECT 1 FROM productos);

INSERT INTO productos (nombre, descripcion, precio, imagen, stock)
SELECT 'Laptop HP', 'Laptop para trabajo y estudio', 12500.00, 'laptop.jpg', 10
WHERE NOT EXISTS (SELECT 1 FROM productos);
