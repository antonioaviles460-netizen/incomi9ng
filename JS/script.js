// Constante global para la meta mensual de NP
const META_NP = 12;

// Función principal para registrar una operación
function registrarOperacion() {
    // Obtener valores del formulario
    const ref = document.getElementById("ref").value.trim();
    const sortedora = document.getElementById("sortedora").value.trim() || "N/A";
    const turno = document.getElementById("turno").value;
    const auth = parseInt(document.getElementById("cantAuth").value) || 0;
    const sort = parseInt(document.getElementById("cantSort").value) || 0;
    const rech = parseInt(document.getElementById("cantRech").value) || 0;
    const tipo = document.getElementById("tipo").value;
    const estatus = document.getElementById("estatus").value;
    const nota = document.getElementById("nota").value.trim() || "Sin notas";

    // Validación
    if (!ref) {
        alert("❌ Ingresa el Número de Parte");
        document.getElementById("ref").focus();
        return;
    }

    if (auth < 0 || sort < 0 || rech < 0) {
        alert("❌ Los valores no pueden ser negativos");
        return;
    }

    // Crear objeto de datos con ID de Versigent
    const data = {
        ref: ref,
        sortedora: sortedora,
        turno: turno,
        auth: auth,
        sort: sort,
        rech: rech,
        tipo: tipo,
        estatus: estatus,
        nota: nota,
        fecha: new Date().toLocaleString("es-MX", { 
            day: "2-digit", 
            month: "2-digit", 
            year: "2-digit", 
            hour: "2-digit", 
            minute: "2-digit" 
        }),
        timestamp: Date.now(),
        versigent_id: 'VGT-' + Math.random().toString(36).substr(2, 9).toUpperCase()
    };

    // Guardar en localStorage
    let historial = JSON.parse(localStorage.getItem("plant33_master")) || [];
    historial.push(data);
    localStorage.setItem("plant33_master", JSON.stringify(historial));

    // Resetear campos
    document.getElementById("ref").value = "";
    document.getElementById("cantAuth").value = "0";
    document.getElementById("cantSort").value = "0";
    document.getElementById("cantRech").value = "0";
    document.getElementById("nota").value = "";

    // Actualizar interfaz
    actualizarInterfaz();

    // Feedback visual en botón
    const btn = event.currentTarget;
    const originalHTML = btn.innerHTML;
    btn.innerHTML = '<i class="fas fa-check"></i> GUARDADO EN VERSIGENT';
    btn.classList.remove('from-blue-700', 'to-blue-800');
    btn.classList.add('from-green-600', 'to-green-700');
    
    setTimeout(() => {
        btn.innerHTML = originalHTML;
        btn.classList.remove('from-green-600', 'to-green-700');
        btn.classList.add('from-blue-700', 'to-blue-800');
    }, 1500);

    // Enviar a Excel (placeholder para Power Automate)
    enviarAExcel(data);
    
    // Mostrar notificación
    mostrarNotificacion('Registro guardado en Versigent Cloud');
}

// Función para actualizar toda la interfaz
function actualizarInterfaz() {
    const DB = JSON.parse(localStorage.getItem("plant33_master")) || [];
    const tabla = document.getElementById("cuerpoTabla");
    
    // Ordenar por timestamp descendente (más reciente primero)
    DB.sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));

    // Calcular KPIs
    let npsInspeccionados = DB.filter(i => i.tipo === "NP_Inspeccion").length;
    let bloqueosActivos = DB.filter(i => i.estatus === "Bloqueado").length;
    
    // Calcular eficiencia promedio
    let totalEficiencia = 0;
    let countEficiencia = 0;
    DB.forEach(item => {
        if (item.auth > 0) {
            totalEficiencia += (item.sort / item.auth) * 100;
            countEficiencia++;
        }
    });
    let eficienciaPromedio = countEficiencia > 0 ? (totalEficiencia / countEficiencia).toFixed(1) : 0;

    // Actualizar KPIs
    document.getElementById("txtProgreso").innerText = `${npsInspeccionados}/${META_NP}`;
    
    const metaDisplay = document.getElementById("metaDisplay");
    if (metaDisplay) metaDisplay.innerText = `${npsInspeccionados}/${META_NP} NP`;
    
    const barraProgreso = document.getElementById("barraProgreso");
    if (barraProgreso) {
        barraProgreso.style.width = `${Math.min((npsInspeccionados / META_NP) * 100, 100)}%`;
    }
    
    document.getElementById("countBloqueos").innerText = bloqueosActivos;
    document.getElementById("avgEficiencia").innerText = eficienciaPromedio + '%';
    
    // Actualizar contadores
    const totalRegistrosSpan = document.getElementById("totalRegistros");
    if (totalRegistrosSpan) totalRegistrosSpan.innerText = DB.length;
    
    const registroCountSpan = document.getElementById("registroCount");
    if (registroCountSpan) registroCountSpan.innerText = DB.length + ' registros';

    // Renderizar tabla
    if (!tabla) return;
    
    if (DB.length === 0) {
        tabla.innerHTML = `<tr><td colspan="4" class="text-center p-8 text-slate-400">
            <i class="fas fa-cube text-slate-300 text-3xl mb-2 block"></i>
            No hay registros en Versigent. Agrega uno nuevo.
        </td></tr>`;
    } else {
        tabla.innerHTML = "";
        // Mostrar solo los últimos 10 registros para mejor rendimiento
        DB.slice(0, 10).forEach(item => {
            let eficiencia = item.auth > 0 ? ((item.sort / item.auth) * 100).toFixed(1) : 0;
            
            // Determinar color de badge según estatus
            let badgeColor = '';
            if (item.estatus === 'Bloqueado') badgeColor = 'bg-red-600 text-white';
            else if (item.estatus === 'Liberado') badgeColor = 'bg-green-600 text-white';
            else badgeColor = 'bg-blue-600 text-white';
            
            // Color de eficiencia
            let eficienciaColor = parseFloat(eficiencia) >= 90 ? 'text-green-600' : 
                                 (parseFloat(eficiencia) >= 70 ? 'text-amber-600' : 'text-red-600');

            // Traducir tipo
            let tipoDisplay = item.tipo === 'NP_Inspeccion' ? '📦 INSPECCIÓN' : 
                             (item.tipo === 'RMA' ? '⚠️ RMA' : '🔍 AUDITORÍA');

            const fila = document.createElement('tr');
            fila.className = 'hover:bg-slate-50 transition-colors';
            fila.innerHTML = `
                <td class="p-3 sm:p-4">
                    <div class="font-mono font-bold text-sm flex items-center gap-1">
                        ${item.ref}
                        <span class="text-[0.45rem] bg-blue-100 text-blue-700 px-1 py-0.5 rounded-full">VGT</span>
                    </div>
                    <div class="flex flex-wrap items-center gap-1 mt-1">
                        <span class="text-[0.55rem] bg-slate-100 px-1.5 py-0.5 rounded-full font-medium">${tipoDisplay}</span>
                        <span class="text-[0.55rem] text-slate-400"><i class="far fa-clock"></i> ${item.fecha || ''}</span>
                    </div>
                </td>
                <td class="p-3 sm:p-4">
                    <div class="flex flex-col">
                        <div class="flex gap-2 text-xs">
                            <span class="text-blue-700 font-bold">A:${item.auth}</span>
                            <span class="text-green-600">S:${item.sort}</span>
                            <span class="text-red-600">R:${item.rech}</span>
                        </div>
                        <span class="text-[0.6rem] text-slate-500 mt-1">
                            <i class="fas fa-user"></i> ${item.sortedora} | T${item.turno}
                        </span>
                    </div>
                </td>
                <td class="p-3 sm:p-4">
                    <div class="font-black ${eficienciaColor}">${eficiencia}%</div>
                    <div class="w-16 bg-slate-100 h-1.5 rounded-full mt-1">
                        <div class="bg-blue-500 h-1.5 rounded-full" style="inline-size: ${Math.min(eficiencia, 100)}%"></div>
                    </div>
                </td>
                <td class="p-3 sm:p-4">
                    <span class="px-2 py-1 rounded-full text-[0.55rem] font-black uppercase ${badgeColor}">${item.estatus}</span>
                    <p class="text-[0.65rem] text-slate-600 mt-1 line-clamp-2" title="${item.nota}">${item.nota}</p>
                </td>
            `;
            tabla.appendChild(fila);
        });
    }

    // Actualizar timestamp
    const ultimaActualizacion = document.getElementById("ultimaActualizacion");
    if (ultimaActualizacion) {
        ultimaActualizacion.innerText = new Date().toLocaleTimeString();
    }
}

// Función para enviar a Excel (placeholder para Power Automate)
function enviarAExcel(data) {
    console.log("📊 Versigent → Power Automate:", data);
    // Aquí puedes implementar fetch a tu webhook de Power Automate
    /* 
    fetch('URL_DE_TU_WEBHOOK', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
    })
    .then(res => console.log('✅ Enviado a Excel'))
    .catch(err => console.error('❌ Error:', err));
    */
}

// Función para limpiar campos del formulario
function limpiarCampos() {
    document.getElementById("ref").value = "";
    document.getElementById("sortedora").value = "Quality";
    document.getElementById("turno").value = "2";
    document.getElementById("cantAuth").value = "0";
    document.getElementById("cantSort").value = "0";
    document.getElementById("cantRech").value = "0";
    document.getElementById("tipo").value = "NP_Inspeccion";
    document.getElementById("estatus").value = "Proceso";
    document.getElementById("nota").value = "";
}

// Función para cargar datos de ejemplo
function cargarDatosEjemplo() {
    document.getElementById("ref").value = "PN-33" + Math.floor(Math.random() * 1000);
    document.getElementById("cantAuth").value = Math.floor(Math.random() * 200 + 50);
    document.getElementById("cantSort").value = Math.floor(Math.random() * 150 + 30);
    document.getElementById("cantRech").value = Math.floor(Math.random() * 20);
    document.getElementById("nota").value = "Cargado desde Versigent";
}

// Función para mostrar notificación
function mostrarNotificacion(mensaje) {
    const notif = document.createElement('div');
    notif.className = 'fixed bottom-4 right-4 bg-blue-600 text-white px-4 py-2 rounded-xl shadow-lg z-50 animate-bounce flex items-center gap-2';
    notif.innerHTML = `<i class="fas fa-cube"></i> ${mensaje}`;
    document.body.appendChild(notif);
    setTimeout(() => notif.remove(), 3000);
}

// Función para exportar datos a JSON
function exportarDatos() {
    const DB = JSON.parse(localStorage.getItem("plant33_master")) || [];
    const dataStr = JSON.stringify(DB, null, 2);
    const blob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `versigent_plant33_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    mostrarNotificacion('Datos exportados desde Versigent');
}

// Función para eliminar todos los datos (útil para pruebas)
function limpiarTodo() {
    if (confirm('¿Eliminar todos los registros de Versigent?')) {
        localStorage.removeItem("plant33_master");
        actualizarInterfaz();
        mostrarNotificacion('Datos eliminados');
    }
}

// Función para inicializar datos de ejemplo
function inicializarDatos() {
    let DB = JSON.parse(localStorage.getItem("plant33_master"));
    if (!DB || DB.length === 0) {
        const ejemplos = [
            { 
                ref: 'PN-33001', 
                sortedora: 'María G.', 
                turno: '2', 
                auth: 150, 
                sort: 140, 
                rech: 10, 
                tipo: 'NP_Inspeccion', 
                estatus: 'Liberado', 
                nota: 'Todo correcto - Versigent OK', 
                fecha: '15/03/24 14:30', 
                timestamp: Date.now() - 86400000,
                versigent_id: 'VGT-001A'
            },
            { 
                ref: 'PN-33005', 
                sortedora: 'Carlos R.', 
                turno: '1', 
                auth: 200, 
                sort: 180, 
                rech: 20, 
                tipo: 'RMA', 
                estatus: 'Bloqueado', 
                nota: 'Revisar calidad - Alerta Versigent', 
                fecha: '15/03/24 09:15', 
                timestamp: Date.now() - 172800000,
                versigent_id: 'VGT-002B'
            },
            { 
                ref: 'PN-33012', 
                sortedora: 'Laura F.', 
                turno: '3', 
                auth: 90, 
                sort: 85, 
                rech: 5, 
                tipo: 'Audit', 
                estatus: 'Proceso', 
                nota: 'En espera - Versigent tracking', 
                fecha: '14/03/24 22:10', 
                timestamp: Date.now() - 259200000,
                versigent_id: 'VGT-003C'
            }
        ];
        localStorage.setItem("plant33_master", JSON.stringify(ejemplos));
    }
    actualizarInterfaz();
}

// Inicializar cuando el DOM esté listo
document.addEventListener('DOMContentLoaded', function() {
    inicializarDatos();
});