const elementosChecklist = [
  "🔧 Inspección pre-vuelo",
  "⛽ Cargando combustible",
  "🛞 Revisando llantas",
  "🧳 Cargando equipaje",
  "🍽️ Abasteciendo comida",
  "💺 Limpieza de cabina",
  "🔌 Sistemas eléctricos",
  "📡 Prueba de comunicaciones",
  "🧭 Calibrando instrumentos",
  "🚪 Verificando puertas",
  "🛡️ Chequeo de seguridad",
  "📋 Revisión de documentos",
  "👥 Abordaje de pasajeros",
  "🎒 Equipaje de mano",
  "💨 Sistema de presurización",
];

let procesos = [];
let estaEjecutando = false;
let tiempoActual = 0;
let indiceProcesoActivo = 0;
let temporizadorRafaga = 0;
let intervalo = null;

const posicionesPuerta = [
  { x: 380, y: 100 },
  { x: 380, y: 160 },
  { x: 380, y: 220 },
  { x: 380, y: 280 },
  { x: 380, y: 340 },
  { x: 380, y: 400 },
  { x: 380, y: 460 },
  { x: 380, y: 520 },
  { x: 380, y: 580 },
  { x: 380, y: 640 },
];

const colores = [
  "#ef4444",
  "#f97316",
  "#f59e0b",
  "#84cc16",
  "#10b981",
  "#06b6d4",
  "#3b82f6",
  "#6366f1",
  "#8b5cf6",
  "#ec4899",
];

function mezclar(arreglo) {
  const arr = [...arreglo];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

// Esta función inicializa los procesos con sus respectivos tiempos de ráfaga y checklist
function inicializarProcesos() {
  procesos = [];
  for (let i = 0; i < 10; i++) {
    const totalRafagas = Math.floor(Math.random() * 6) + 5;
    const checklist = mezclar(elementosChecklist).slice(0, totalRafagas);
    const tiemposRafaga = Array.from(
      { length: totalRafagas },
      () => Math.floor(Math.random() * 10) + 1
    );

    procesos.push({
      id: i + 1,
      nombre: `FL${String(i + 1).padStart(3, "0")}`,
      totalRafagas,
      rafagaActual: 0,
      checklist,
      tiemposRafaga,
      tiempoRestanteRafagaActual: tiemposRafaga[0],
      tiempoEspera: 0,
      tiempoEjecucion: 0,
      tiempoRestante: tiemposRafaga.reduce((a, b) => a + b, 0),
      estado: "esperando",
      posicionPuerta: { ...posicionesPuerta[i] },
      posicionActual: { ...posicionesPuerta[i] },
      faseTaxeo: 0,
      color: colores[i],
    });
  }

  tiempoActual = 0;
  indiceProcesoActivo = 0;
  temporizadorRafaga = procesos[0].tiemposRafaga[0];

  renderizarAeropuerto();
  renderizarPanelInfo();
  actualizarEncabezado();
}

function renderizarAeropuerto() {
  const vistaAeropuerto = document.getElementById("vistaAeropuerto");

  const elementosExistentes = vistaAeropuerto.querySelectorAll(
    ".puerta, .calle-rodaje, .avion, .estado-avion"
  );
  elementosExistentes.forEach((el) => el.remove());

  const pista = document.getElementById("pista");
  pista.innerHTML = "";
  for (let i = 0; i < 14; i++) {
    const linea = document.createElement("div");
    linea.className = "linea-pista";
    linea.style.marginTop = i === 0 ? "20px" : "30px";
    pista.appendChild(linea);
  }

  procesos.forEach((proceso, idx) => {
    const puerta = document.createElement("div");
    puerta.className = "puerta";
    puerta.style.left = proceso.posicionPuerta.x + "px";
    puerta.style.top = proceso.posicionPuerta.y + "px";
    puerta.textContent = idx + 1;
    vistaAeropuerto.appendChild(puerta);

    const calleRodaje = document.createElement("div");
    calleRodaje.className = "calle-rodaje";
    calleRodaje.style.left = proceso.posicionPuerta.x - 130 + "px";
    calleRodaje.style.top = proceso.posicionPuerta.y + 20 + "px";
    calleRodaje.style.width = "130px";
    vistaAeropuerto.appendChild(calleRodaje);

    if (proceso.estado !== "despegando" || proceso.posicionActual.y < 800) {
      const avion = document.createElement("div");
      avion.className = "avion";
      if (proceso.estado === "ejecutando") avion.classList.add("ejecutando");
      avion.style.left = proceso.posicionActual.x + "px";
      avion.style.top = proceso.posicionActual.y + "px";

      let rotacion = 0;
      if (proceso.estado === "despegando") rotacion = 90;
      else if (proceso.estado === "taxeando") rotacion = 45;
      avion.style.transform = `rotate(${rotacion}deg)`;

      avion.innerHTML = `
                <svg width="40" height="40" viewBox="0 0 40 40">
                    <path d="M20 5 L25 20 L35 22 L25 24 L20 35 L15 24 L5 22 L15 20 Z" 
                          fill="${proceso.color}" stroke="#000" stroke-width="1.5"/>
                </svg>
                <div class="etiqueta-avion">${proceso.nombre}</div>
            `;

      if (proceso.estado === "ejecutando") {
        const resplandor = document.createElement("div");
        resplandor.className = "resplandor-avion";
        resplandor.style.left = "-10px";
        resplandor.style.top = "-10px";
        avion.appendChild(resplandor);
      }

      vistaAeropuerto.appendChild(avion);

      const estado = document.createElement("div");
      estado.className = "estado-avion";
      estado.style.left = proceso.posicionActual.x - 200 + "px";
      estado.style.top = proceso.posicionActual.y + "px";

      let textoEstado = "";
      if (proceso.estado === "ejecutando") {
        textoEstado = `⚙️ ${proceso.checklist[proceso.rafagaActual]} (${
          proceso.tiempoRestanteRafagaActual
        }s)`;
      } else if (proceso.estado === "taxeando") {
        textoEstado = "Taxeando a pista";
      } else if (proceso.estado === "despegando") {
        textoEstado = "Despegando";
      } else {
        textoEstado = "⏳ En espera";
      }
      estado.textContent = textoEstado;

      vistaAeropuerto.appendChild(estado);
    }
  });
}

function renderizarPanelInfo() {
  const panel = document.getElementById("panelInfo");
  panel.innerHTML = "";

  // cambiamos el icono dependiendo de lo que está pasando con el proceso

  procesos.forEach((proceso, indice) => {
    const tarjeta = document.createElement("div");
    tarjeta.className = "tarjeta-proceso";
    tarjeta.style.borderColor = proceso.color;

    let claseInsignia = "insignia-esperando";
    let textoInsignia = "⏳ ESP";

    if (proceso.estado === "ejecutando") {
      claseInsignia = "insignia-ejecutando";
      textoInsignia = "🔄 CPU";
    } else if (proceso.estado === "taxeando") {
      claseInsignia = "insignia-taxeando";
      textoInsignia = "TAXI";
    } else if (proceso.estado === "despegando") {
      claseInsignia = "insignia-despegando";
      textoInsignia = "DESP";
    }

    const porcentajeProgreso =
      (proceso.rafagaActual / proceso.totalRafagas) * 100;

    let htmlChecklist = "";
    proceso.checklist.forEach((item, i) => {
      let claseItem = "pendiente";
      let icono = "○";
      if (i < proceso.rafagaActual) {
        claseItem = "completado";
        icono = "✓";
      } else if (
        i === proceso.rafagaActual &&
        proceso.estado === "ejecutando"
      ) {
        claseItem = "activo";
        icono = "⏳";
      }

      const textoTiempo =
        i === proceso.rafagaActual && proceso.estado === "ejecutando"
          ? ` (${proceso.tiempoRestanteRafagaActual}s)`
          : "";

      htmlChecklist += `
                <div class="item-checklist ${claseItem}">
                    <span style="font-weight: bold; width: 16px;">${icono}</span>
                    <span>${item}${textoTiempo}</span>
                </div>
            `;
    });

    tarjeta.innerHTML = `
            <div class="encabezado-proceso">
                <span class="nombre-proceso">${proceso.nombre}</span>
                <span class="insignia-estado ${claseInsignia}">${textoInsignia}</span>
            </div>
            <div style="margin-bottom: 8px;">
                <div style="display: flex; justify-content: space-between; font-size: 11px; color: #9ca3af; margin-bottom: 4px;">
                    <span>Progreso</span>
                    <span>${proceso.rafagaActual}/${proceso.totalRafagas}</span>
                </div>
                <div class="barra-progreso">
                    <div class="relleno-progreso" style="width: ${porcentajeProgreso}%; background: ${proceso.color};"></div>
                </div>
            </div>
            <div class="checklist">${htmlChecklist}</div>
            <div class="estadisticas">
                <div class="caja-estadistica estadistica-espera">
                    <div class="etiqueta-estadistica">Espera</div>
                    <div class="valor-estadistica">${proceso.tiempoEspera}s</div>
                </div>
                <div class="caja-estadistica estadistica-ejecucion">
                    <div class="etiqueta-estadistica">Ejecución</div>
                    <div class="valor-estadistica">${proceso.tiempoEjecucion}s</div>
                </div>
                <div class="caja-estadistica estadistica-restante">
                    <div class="etiqueta-estadistica">Restante</div>
                    <div class="valor-estadistica">${proceso.tiempoRestante}s</div>
                </div>
            </div>
        `;

    panel.appendChild(tarjeta);
  });
}

function actualizarEncabezado() {
  document.getElementById("tiempo").textContent = tiempoActual + "s";

  const procesoEjecutando = procesos[indiceProcesoActivo];
  let textoEstado = "Proceso ejecutando: Ninguno";
  if (procesoEjecutando && procesoEjecutando.estado === "ejecutando") {
    textoEstado = `Proceso ejecutando: ${procesoEjecutando.nombre} (${temporizadorRafaga}s restantes en ráfaga)`;
  }
  document.getElementById("estado").textContent = textoEstado;
}

function actualizar() {
  tiempoActual++;

  procesos.forEach((proceso) => {
    if (proceso.estado === "ejecutando") {
      proceso.estado = "esperando";
    }
  });

  // acá actualizamos el estado de los procesos que están taxeando o despegando
  procesos.forEach((proceso) => {
    if (proceso.estado === "taxeando") {
      if (proceso.faseTaxeo === 0) {
        if (proceso.posicionActual.x > 250) {
          proceso.posicionActual.x -= 8;
        } else {
          proceso.faseTaxeo = 1;
        }
      } else if (proceso.faseTaxeo === 1) {
        if (proceso.posicionActual.y < 600) {
          proceso.posicionActual.y += 8;
        } else {
          proceso.faseTaxeo = 2;
        }
      } else if (proceso.faseTaxeo === 2) {
        if (proceso.posicionActual.x > 150) {
          proceso.posicionActual.x -= 8;
        } else {
          proceso.faseTaxeo = 3;
          proceso.estado = "despegando";
        }
      }
    } else if (proceso.estado === "despegando") {
      proceso.posicionActual.y += 8;
    }
  });

  procesos.forEach((proceso) => {
    if (proceso.estado === "esperando") {
      proceso.tiempoEspera++;
    }
  });

  while (
    indiceProcesoActivo < procesos.length &&
    procesos[indiceProcesoActivo].estado !== "esperando"
  ) {
    indiceProcesoActivo++;
  }

  if (indiceProcesoActivo >= procesos.length) {
    indiceProcesoActivo = 0;
    while (
      indiceProcesoActivo < procesos.length &&
      procesos[indiceProcesoActivo].estado !== "esperando"
    ) {
      indiceProcesoActivo++;
    }
  }

  if (indiceProcesoActivo >= procesos.length) {
    renderizarAeropuerto();
    renderizarPanelInfo();
    actualizarEncabezado();
    return;
  }

  const procesoActual = procesos[indiceProcesoActivo];
  procesoActual.estado = "ejecutando";
  procesoActual.tiempoEspera--;

  procesoActual.tiempoRestanteRafagaActual--;
  temporizadorRafaga = procesoActual.tiempoRestanteRafagaActual;

  // si el tiempo restante de la ráfaga es 0, pasamos a la siguiente ráfaga

  if (procesoActual.tiempoRestanteRafagaActual <= 0) {
    const tiempoRafagaCompletada =
      procesoActual.tiemposRafaga[procesoActual.rafagaActual];
    procesoActual.rafagaActual++;
    procesoActual.tiempoEjecucion += tiempoRafagaCompletada;

    procesoActual.tiempoRestante = procesoActual.tiemposRafaga
      .slice(procesoActual.rafagaActual)
      .reduce((a, b) => a + b, 0);

    if (procesoActual.rafagaActual >= procesoActual.totalRafagas) {
      procesoActual.estado = "taxeando";
      procesoActual.tiempoRestante = 0;
      procesoActual.faseTaxeo = 0;
    } else {
      procesoActual.estado = "esperando";
      procesoActual.tiempoRestanteRafagaActual =
        procesoActual.tiemposRafaga[procesoActual.rafagaActual];
    }

    indiceProcesoActivo++;
  }

  renderizarAeropuerto();
  renderizarPanelInfo();
  actualizarEncabezado();
}

document.getElementById("btnIniciar").addEventListener("click", () => {
  estaEjecutando = !estaEjecutando;
  const btn = document.getElementById("btnIniciar");

  if (estaEjecutando) {
    btn.textContent = "Pausar";
    btn.className = "btn-iniciar";
    btn.style.background = "#dc2626";
    intervalo = setInterval(actualizar, 1000);
  } else {
    btn.textContent = "Iniciar";
    btn.style.background = "#16a34a";
    clearInterval(intervalo);
  }
});

document.getElementById("btnReiniciar").addEventListener("click", () => {
  estaEjecutando = false;
  clearInterval(intervalo);
  const btn = document.getElementById("btnIniciar");
  btn.textContent = "Iniciar";
  btn.style.background = "#16a34a";
  inicializarProcesos();
});

inicializarProcesos();
