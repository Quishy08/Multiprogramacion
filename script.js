const checklistItems = [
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

let processes = [];
let isRunning = false;
let currentTime = 0;
let activeProcessIndex = 0;
let burstTimer = 0;
let interval = null;

const gatePositions = [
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

const colors = [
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

function shuffle(array) {
  const arr = [...array];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}
// Esta función inicializa los procesos con sus respectivos tiempos de burst y checklist
function initializeProcesses() {
  processes = [];
  for (let i = 0; i < 10; i++) {
    const totalBursts = Math.floor(Math.random() * 6) + 5;
    const checklist = shuffle(checklistItems).slice(0, totalBursts);
    const burstTimes = Array.from(
      { length: totalBursts },
      () => Math.floor(Math.random() * 10) + 1
    );

    processes.push({
      id: i + 1,
      name: `FL${String(i + 1).padStart(3, "0")}`,
      totalBursts,
      currentBurst: 0,
      checklist,
      burstTimes,
      currentBurstTimeLeft: burstTimes[0],
      waitTime: 0,
      executionTime: 0,
      remainingTime: burstTimes.reduce((a, b) => a + b, 0),
      status: "waiting",
      gatePosition: { ...gatePositions[i] },
      currentPosition: { ...gatePositions[i] },
      taxiPhase: 0,
      color: colors[i],
    });
  }

  currentTime = 0;
  activeProcessIndex = 0;
  burstTimer = processes[0].burstTimes[0];

  renderAirport();
  renderInfoPanel();
  updateHeader();
}

function renderAirport() {
  const airportView = document.getElementById("airportView");

  const existingElements = airportView.querySelectorAll(
    ".gate, .taxiway, .plane, .plane-status"
  );
  existingElements.forEach((el) => el.remove());

  const runway = document.getElementById("runway");
  runway.innerHTML = "";
  for (let i = 0; i < 14; i++) {
    const line = document.createElement("div");
    line.className = "runway-line";
    line.style.marginTop = i === 0 ? "20px" : "30px";
    runway.appendChild(line);
  }

  processes.forEach((process, idx) => {
    const gate = document.createElement("div");
    gate.className = "gate";
    gate.style.left = process.gatePosition.x + "px";
    gate.style.top = process.gatePosition.y + "px";
    gate.textContent = idx + 1;
    airportView.appendChild(gate);

    const taxiway = document.createElement("div");
    taxiway.className = "taxiway";
    taxiway.style.left = process.gatePosition.x - 130 + "px";
    taxiway.style.top = process.gatePosition.y + 20 + "px";
    taxiway.style.width = "130px";
    airportView.appendChild(taxiway);

    if (process.status !== "takeoff" || process.currentPosition.y < 800) {
      const plane = document.createElement("div");
      plane.className = "plane";
      if (process.status === "executing") plane.classList.add("executing");
      plane.style.left = process.currentPosition.x + "px";
      plane.style.top = process.currentPosition.y + "px";

      let rotation = 0;
      if (process.status === "takeoff") rotation = 90;
      else if (process.status === "taxiing") rotation = 45;
      plane.style.transform = `rotate(${rotation}deg)`;

      plane.innerHTML = `
                <svg width="40" height="40" viewBox="0 0 40 40">
                    <path d="M20 5 L25 20 L35 22 L25 24 L20 35 L15 24 L5 22 L15 20 Z" 
                          fill="${process.color}" stroke="#000" stroke-width="1.5"/>
                </svg>
                <div class="plane-label">${process.name}</div>
            `;

      if (process.status === "executing") {
        const glow = document.createElement("div");
        glow.className = "plane-glow";
        glow.style.left = "-10px";
        glow.style.top = "-10px";
        plane.appendChild(glow);
      }

      airportView.appendChild(plane);

      const status = document.createElement("div");
      status.className = "plane-status";
      status.style.left = process.currentPosition.x - 200 + "px";
      status.style.top = process.currentPosition.y + "px";

      let statusText = "";
      if (process.status === "executing") {
        statusText = `⚙️ ${process.checklist[process.currentBurst]} (${
          process.currentBurstTimeLeft
        }s)`;
      } else if (process.status === "taxiing") {
        statusText = "Taxeando a pista";
      } else if (process.status === "takeoff") {
        statusText = "Despegando";
      } else {
        statusText = "⏳ En espera";
      }
      status.textContent = statusText;

      airportView.appendChild(status);
    }
  });
}

function renderInfoPanel() {
  const panel = document.getElementById("infoPanel");
  panel.innerHTML = "";

  // cambiamos el icono dependiendo de lo que esta pasando con el proceso

  processes.forEach((process, index) => {
    const card = document.createElement("div");
    card.className = "process-card";
    card.style.borderColor = process.color;

    let badgeClass = "badge-waiting";
    let badgeText = "⏳ ESP";

    if (process.status === "executing") {
      badgeClass = "badge-executing";
      badgeText = "🔄 CPU";
    } else if (process.status === "taxiing") {
      badgeClass = "badge-taxiing";
      badgeText = "TAXI";
    } else if (process.status === "takeoff") {
      badgeClass = "badge-takeoff";
      badgeText = "DESP";
    }

    const progressPercent = (process.currentBurst / process.totalBursts) * 100;

    let checklistHTML = "";
    process.checklist.forEach((item, i) => {
      let itemClass = "pending";
      let icon = "○";
      if (i < process.currentBurst) {
        itemClass = "completed";
        icon = "✓";
      } else if (i === process.currentBurst && process.status === "executing") {
        itemClass = "active";
        icon = "⏳";
      }

      const timeText =
        i === process.currentBurst && process.status === "executing"
          ? ` (${process.currentBurstTimeLeft}s)`
          : "";

      checklistHTML += `
                <div class="checklist-item ${itemClass}">
                    <span style="font-weight: bold; width: 16px;">${icon}</span>
                    <span>${item}${timeText}</span>
                </div>
            `;
    });

    card.innerHTML = `
            <div class="process-header">
                <span class="process-name">${process.name}</span>
                <span class="status-badge ${badgeClass}">${badgeText}</span>
            </div>
            <div style="margin-bottom: 8px;">
                <div style="display: flex; justify-content: space-between; font-size: 11px; color: #9ca3af; margin-bottom: 4px;">
                    <span>Progreso</span>
                    <span>${process.currentBurst}/${process.totalBursts}</span>
                </div>
                <div class="progress-bar">
                    <div class="progress-fill" style="width: ${progressPercent}%; background: ${process.color};"></div>
                </div>
            </div>
            <div class="checklist">${checklistHTML}</div>
            <div class="stats">
                <div class="stat-box stat-wait">
                    <div class="stat-label">Espera</div>
                    <div class="stat-value">${process.waitTime}s</div>
                </div>
                <div class="stat-box stat-exec">
                    <div class="stat-label">Ejecución</div>
                    <div class="stat-value">${process.executionTime}s</div>
                </div>
                <div class="stat-box stat-remain">
                    <div class="stat-label">Restante</div>
                    <div class="stat-value">${process.remainingTime}s</div>
                </div>
            </div>
        `;

    panel.appendChild(card);
  });
}

function updateHeader() {
  document.getElementById("time").textContent = currentTime + "s";

  const executingProcess = processes[activeProcessIndex];
  let statusText = "Proceso ejecutando: Ninguno";
  if (executingProcess && executingProcess.status === "executing") {
    statusText = `Proceso ejecutando: ${executingProcess.name} (${burstTimer}s restantes en burst)`;
  }
  document.getElementById("status").textContent = statusText;
}

function update() {
  currentTime++;

  processes.forEach((process) => {
    if (process.status === "executing") {
      process.status = "waiting";
    }
  });
  // aca actualizamos el estado de los procesos que estan taxiando o despegando
  processes.forEach((process) => {
    if (process.status === "taxiing") {
      if (process.taxiPhase === 0) {
        if (process.currentPosition.x > 250) {
          process.currentPosition.x -= 8;
        } else {
          process.taxiPhase = 1;
        }
      } else if (process.taxiPhase === 1) {
        if (process.currentPosition.y < 600) {
          process.currentPosition.y += 8;
        } else {
          process.taxiPhase = 2;
        }
      } else if (process.taxiPhase === 2) {
        if (process.currentPosition.x > 150) {
          process.currentPosition.x -= 8;
        } else {
          process.taxiPhase = 3;
          process.status = "takeoff";
        }
      }
    } else if (process.status === "takeoff") {
      process.currentPosition.y += 8;
    }
  });

  processes.forEach((process) => {
    if (process.status === "waiting") {
      process.waitTime++;
    }
  });

  while (
    activeProcessIndex < processes.length &&
    processes[activeProcessIndex].status !== "waiting"
  ) {
    activeProcessIndex++;
  }

  if (activeProcessIndex >= processes.length) {
    activeProcessIndex = 0;
    while (
      activeProcessIndex < processes.length &&
      processes[activeProcessIndex].status !== "waiting"
    ) {
      activeProcessIndex++;
    }
  }

  if (activeProcessIndex >= processes.length) {
    renderAirport();
    renderInfoPanel();
    updateHeader();
    return;
  }

  const currentProcess = processes[activeProcessIndex];
  currentProcess.status = "executing";
  currentProcess.waitTime--;

  currentProcess.currentBurstTimeLeft--;
  burstTimer = currentProcess.currentBurstTimeLeft;

  // si el tiempo restante del burst es 0, pasamos al siguiente burst

  if (currentProcess.currentBurstTimeLeft <= 0) {
    const completedBurstTime =
      currentProcess.burstTimes[currentProcess.currentBurst];
    currentProcess.currentBurst++;
    currentProcess.executionTime += completedBurstTime;

    currentProcess.remainingTime = currentProcess.burstTimes
      .slice(currentProcess.currentBurst)
      .reduce((a, b) => a + b, 0);

    if (currentProcess.currentBurst >= currentProcess.totalBursts) {
      currentProcess.status = "taxiing";
      currentProcess.remainingTime = 0;
      currentProcess.taxiPhase = 0;
    } else {
      currentProcess.status = "waiting";
      currentProcess.currentBurstTimeLeft =
        currentProcess.burstTimes[currentProcess.currentBurst];
    }

    activeProcessIndex++;
  }

  renderAirport();
  renderInfoPanel();
  updateHeader();
}

document.getElementById("btnStart").addEventListener("click", () => {
  isRunning = !isRunning;
  const btn = document.getElementById("btnStart");

  if (isRunning) {
    btn.textContent = "Pausar";
    btn.className = "btn-start";
    btn.style.background = "#dc2626";
    interval = setInterval(update, 1000);
  } else {
    btn.textContent = "Iniciar";
    btn.style.background = "#16a34a";
    clearInterval(interval);
  }
});

document.getElementById("btnReset").addEventListener("click", () => {
  isRunning = false;
  clearInterval(interval);
  const btn = document.getElementById("btnStart");
  btn.textContent = "Iniciar";
  btn.style.background = "#16a34a";
  initializeProcesses();
});

initializeProcesses();
