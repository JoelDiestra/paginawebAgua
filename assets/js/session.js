document.addEventListener("DOMContentLoaded", () => {

    mostrarUsuario();

});

function mostrarUsuario(){

    const usuario =
        JSON.parse(
            localStorage.getItem(
                "usuarioActivo"
            )
        );

    const area =
        document.getElementById(
            "usuarioArea"
        );

    if(!area) return;

    if(usuario){

        area.innerHTML = `

        <div class="dropdown">

            <button
                class="btn btn-light dropdown-toggle"
                data-bs-toggle="dropdown">

                👤 ${usuario.nombres || usuario.nombre}

            </button>

            <ul class="dropdown-menu">

                <li>
                    <a class="dropdown-item" href="#">
                        Mi Cuenta
                    </a>
                </li>

                <li>
                    <a class="dropdown-item" href="#">
                        Mis Pedidos
                    </a>
                </li>

                <li>
                    <hr class="dropdown-divider">
                </li>

                <li>
                    <a
                        class="dropdown-item text-danger"
                        href="#"
                        onclick="logout()">
                        Cerrar Sesión
                    </a>
                </li>

            </ul>

        </div>

        `;

    }else{

        area.innerHTML = `

        <a
            href="views/login.html"
            class="btn btn-primary">

            Iniciar Sesión

        </a>

        `;
    }

}