/* ==========================
   INICIO
========================== */

document.addEventListener("DOMContentLoaded", () => {

    const loginForm =
        document.getElementById("loginForm");

    if (loginForm) {

        loginForm.addEventListener(
            "submit",
            login
        );

    }

    const registroForm =
        document.getElementById("registroForm");

    if (registroForm) {

        registroForm.addEventListener(
            "submit",
            registrarCliente
        );

    }

});

/* ==========================
   LOGIN
========================== */

function login(e){

    e.preventDefault();

    const email =
        document.getElementById("email").value.trim();

    const password =
        document.getElementById("password").value;

    /* ADMIN */

    if(
        email === "admin@gmail.com" &&
        password === "admin2026"
    ){

        localStorage.setItem(
            "usuarioActivo",
            JSON.stringify({
                tipo:"admin",
                nombre:"Administrador"
            })
        );

        Swal.fire({
            icon: 'success',
            title: '¡BIENVENIDO A AQUANUESTRA!',
            text: 'Inicio de sesión exitoso.',
            confirmButtonColor: '#0d6efd',
            confirmButtonText: 'Continuar'
        }).then(() => {

            window.location.href =
            "dashboard.html";

        });

        return;
    }

    /* CLIENTES */

    const clientes =
        obtenerClientes();

    const cliente =
        clientes.find(c =>
            c.email === email &&
            c.password === password
        );

    if(cliente){

        localStorage.setItem(
            "usuarioActivo",
            JSON.stringify(cliente)
        );

        Swal.fire({
            icon: 'success',
            title: '¡BIENVENIDO A AQUANUESTRA!',
            text: `Hola ${cliente.nombres}, nos alegra verte nuevamente.`,
            confirmButtonColor: '#0d6efd',
            confirmButtonText: 'Continuar'
        }).then(() => {

            window.location.href =
            "../index.html";

        });

        return;
    }

    Swal.fire({
        icon: 'warning',
        title: 'No se pudo iniciar sesión',
        text: 'Verifica que tu correo electrónico y contraseña sean correctos.',
        confirmButtonColor: '#0d6efd',
        confirmButtonText: 'Aceptar'
    });

}

/* ==========================
   LOGOUT
========================== */

function logout(){

    localStorage.removeItem(
        "usuarioActivo"
    );

    window.location.href =
    "../login.html";

}

/* ==========================
   PROTEGER DASHBOARD
========================== */

function verificarAdmin(){

    const usuario =
        JSON.parse(
            localStorage.getItem(
                "usuarioActivo"
            )
        );

    if(
        !usuario ||
        usuario.tipo !== "admin"
    ){

        window.location.href =
        "../login.html";

    }

}

/* ==========================
   REGISTRO
========================== */

function registrarCliente(e){

    e.preventDefault();

    const nombres =
        document.getElementById("nombres").value.trim();

    const apellidos =
        document.getElementById("apellidos").value.trim();

    const email =
        document.getElementById("email").value.trim();

    const celular =
        document.getElementById("celular").value.trim();

    const password =
        document.getElementById("password").value;

    const confirmPassword =
        document.getElementById("confirmPassword").value;

    /* VALIDAR CAMPOS */

    if(
        !nombres ||
        !apellidos ||
        !email ||
        !celular ||
        !password ||
        !confirmPassword
    ){

        Swal.fire({
            icon: 'warning',
            title: 'Campos incompletos',
            text: 'Completa todos los campos para continuar.',
            confirmButtonColor: '#0d6efd'
        });

        return;
    }

    /* VALIDAR CONTRASEÑAS */

    if(password !== confirmPassword){

        Swal.fire({
            icon: 'error',
            title: 'Contraseñas Incorrectas',
            text: 'Las contraseñas ingresadas no coinciden.',
            confirmButtonColor: '#0d6efd',
            confirmButtonText: 'Corregir'
        });

        return;
    }

    /* OBTENER CLIENTES */

    let clientes = obtenerClientes();

    /* VERIFICAR SI EXISTE */

    const existe =
        clientes.find(
            c => c.email === email
        );

    if(existe){

        Swal.fire({
            icon: 'warning',
            title: 'Cuenta ya registrada',
            text: 'Ya existe una cuenta asociada a este correo electrónico.',
            confirmButtonColor: '#0d6efd',
            confirmButtonText: 'Aceptar'
        });

        return;
    }

    /* NUEVO CLIENTE */

    const nuevoCliente = {

        id: generarId(),

        nombres,

        apellidos,

        email,

        celular,

        password,

        fechaRegistro:
            new Date().toLocaleDateString()

    };

    clientes.push(
        nuevoCliente
    );

    guardarClientes(
        clientes
    );

    /* MENSAJE ÉXITO */

    Swal.fire({
        icon: 'success',
        title: '¡Bienvenido a AquaNuestra!',
        text: 'Tu cuenta ha sido registrada exitosamente.',
        confirmButtonColor: '#0d6efd',
        confirmButtonText: 'Iniciar Sesión'
    }).then(() => {

        window.location.href =
        "login.html";

    });

}