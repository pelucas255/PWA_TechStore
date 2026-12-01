
document.getElementById('formLogin').addEventListener('submit', async (e) => {
    e.preventDefault();

    const datos = {
        correo: document.getElementById('loginCorreo').value.trim(),
        password: document.getElementById('loginPassword').value
    };

    let resultado;

    try {
        const respuesta = await fetch('/api/login', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(datos)
        });

        resultado = await respuesta.json();

        if (!respuesta.ok) {
            alert(resultado.message || 'Credenciales incorrectas');
            return;
        }

    } catch (error) {
        console.error('Error de conexión:', error);
        alert('No se pudo conectar con el servidor.');
        return;
    }

    // GUARDAR SESIÓN
    sessionStorage.setItem('token', resultado.token);

    sessionStorage.setItem(
        'usuario',
        JSON.stringify(resultado.usuario)
    );

    console.log('Usuario autenticado:', resultado.usuario);

    // ABRIR APLICACIÓN
    try {
        if (typeof iniciarAplicacion === 'function') {
            iniciarAplicacion();
        } else {
            throw new Error('La función iniciarAplicacion no está disponible. Revisa app.js');
        }

    } catch (error) {
        console.error('Error al abrir TechStore:', error);
        alert('El acceso fue correcto, pero ocurrió un error al abrir la aplicación. Revisa la consola.');
    }
});
