document.addEventListener("DOMContentLoaded", () => {

    cargarResumen();
});

/* ==========================
   RESUMEN CARRITO
========================== */

function cargarResumen(){

    const carrito = obtenerCarrito();

    const cont = document.getElementById("resumenCarrito");

    cont.innerHTML = "";

    let total = 0;

    carrito.forEach(p => {

        total += p.precio * p.cantidad;

        cont.innerHTML += `
            <p>${p.nombre} x${p.cantidad} - S/ ${p.precio}</p>
        `;
    });

    document.getElementById("total").textContent = total.toFixed(2);
}

/* ==========================
   REALIZAR PEDIDO (PRO)
========================== */

function realizarPedido(){

    const usuario = JSON.parse(localStorage.getItem("usuarioActivo"));
    const carrito = obtenerCarrito();

    const direccion = document.getElementById("direccion").value;
    const metodoPago = document.getElementById("metodoPago").value;

    if(!direccion){
        alert("Ingresa dirección");
        return;
    }

    const total = carrito.reduce((acc, p) =>
        acc + (p.precio * p.cantidad), 0
    );

    let estadoPago = "PENDIENTE";

    // 💳 SIMULACIÓN DE PAGOS
    if(metodoPago === "TARJETA"){
        estadoPago = "APROBADO";
    }

    if(metodoPago === "YAPE"){
        estadoPago = "PENDIENTE";
    }

    if(metodoPago === "EFECTIVO"){
        estadoPago = "EN ENTREGA";
    }

    const nuevoPedido = {
        id: Date.now(),
        cliente: usuario.nombres,
        productos: carrito,
        total: total,

        direccion: direccion,
        metodoPago: metodoPago,

        estadoPago: estadoPago,

        pagado: estadoPago === "APROBADO",

        estado: "Pendiente",

        fecha: new Date().toISOString(),

        nuevo: true
    };

    let pedidos = obtenerPedidos();
    pedidos.push(nuevoPedido);
    guardarPedidos(pedidos);

    guardarCarrito([]);

    mostrarSimulacionPago(nuevoPedido);
}
function mostrarSimulacionPago(pedido){

    const modal = document.getElementById("modalPago");

    const titulo = document.getElementById("tituloPago");
    const detalle = document.getElementById("detallePago");

    if(pedido.metodoPago === "TARJETA"){

        titulo.textContent = "💳 Pago con Tarjeta Aprobado";
        detalle.textContent = "Tu pago fue procesado correctamente.";

    }

    if(pedido.metodoPago === "YAPE"){

        titulo.textContent = "🟣 Pago con Yape Pendiente";
        detalle.textContent = "El pago será verificado manualmente.";

    }

    if(pedido.metodoPago === "EFECTIVO"){

        titulo.textContent = "💵 Pago en Entrega";
        detalle.textContent = "Pagarás cuando recibas el pedido.";

    }

    modal.classList.remove("oculto");

    setTimeout(() => {
        modal.classList.add("oculto");
        window.location.href = "../../index.html";
    }, 3000);
}

    // guardar pedido
    let pedidos = obtenerPedidos();
    pedidos.push(nuevoPedido);
    guardarPedidos(pedidos);

    // limpiar carrito
    guardarCarrito([]);

    alert("Pedido realizado correctamente");

    window.location.href = "../../index.html";
