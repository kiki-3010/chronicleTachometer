const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const tachCanvas = document.getElementById("tach");
const tach = tachCanvas.getContext("2d");

const ui = {
  speed: document.getElementById("speed"),
  gear: document.getElementById("gear"),
  rpm: document.getElementById("rpm"),
  shaftStatus: document.getElementById("shaftStatus"),
  redlineStatus: document.getElementById("redlineStatus"),
  timer: document.getElementById("timer"),
  lap: document.getElementById("lapLabel"),
  nitro: document.getElementById("nitroFill"),
  startPanel: document.getElementById("startPanel"),
  gameOver: document.getElementById("gameOver"),
  finalDistance: document.getElementById("finalDistance"),
  topSpeed: document.getElementById("topSpeed"),
  outcomeEyebrow: document.getElementById("outcomeEyebrow"),
  outcomeTitle: document.getElementById("outcomeTitle"),
  outcomeMessage: document.getElementById("outcomeMessage"),
  tutorialCard: document.getElementById("tutorialCard"),
  tutorialStep: document.getElementById("tutorialStep"),
  tutorialTitle: document.getElementById("tutorialTitle"),
  tutorialText: document.getElementById("tutorialText"),
  tutorialProgress: document.getElementById("tutorialProgress"),
  level2Button: document.getElementById("level2Button"),
  targetAStatus: document.getElementById("targetAStatus"),
  targetBStatus: document.getElementById("targetBStatus"),
  targetAFill: document.getElementById("targetAFill"),
  targetBFill: document.getElementById("targetBFill"),
  challengeTimer: document.getElementById("challengeTimer"),
  countdown: document.getElementById("countdown")
};

let width = 0;
let height = 0;
let dpr = 1;
let lastTime = performance.now();
let running = false;
let elapsed = 0;
let roadOffset = 0;
let distance = 0;
let topSpeed = 0;
let nitro = 100;
let spawnTimer = 0;
let roadsideTimer = 0;
let shake = 0;
let flash = 0;
let roadPulse = 0;
let shaftRpm = 1200;
let flywheelAngle = 0;
let currentGear = 1;
let flywheelAngleA = 0;
let flywheelAngleB = 0;
let flywheelRatioA = 1;
let flywheelRatioB = 1;
let flywheelsCoupled = true;
let flywheelRpmA = 1200;
let flywheelRpmB = 1200;
const SHAFT_REDLINE_RPM = 7000;
const SHAFT_SAFE_RPM = 6500;
const VEHICLE_REDLINE_SPEED = 220;
const gearRingAngles = [0, 0, 0];
const gearRingPositions = [0, 0, 0];
let previousLane = "CENTER";
let laneMomentum = 0;
let tutorialStage = 0;
let tutorialComplete = false;
let tutorialHoldTime = 0;
let currentLevel = 1;
let level2Stage = 0;
let challengeRemaining = 45;
let prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const keys = new Set();
const mouse = {
  buttons: new Set(),
  x: null,
  active: false
};
const traffic = [];
const roadside = [];

const car = {
  x: 0,
  y: 0,
  width: 58,
  height: 112,
  speed: 0,
  steerVisual: 0
};

const colors = ["#e6e2d3", "#bb332c", "#2d4f63", "#d9b53f", "#343434"];

function resize() {
  dpr = Math.min(window.devicePixelRatio || 1, window.innerWidth < 760 ? 1.25 : 1.75);
  width = window.innerWidth;
  height = window.innerHeight;
  canvas.width = Math.round(width * dpr);
  canvas.height = Math.round(height * dpr);
  canvas.style.width = width + "px";
  canvas.style.height = height + "px";
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  car.y = height * 0.74;
  if (!car.x) car.x = width / 2;
}

function roadBoundsAt(y) {
  const horizon = height * 0.22;
  const t = Math.max(0, Math.min(1, (y - horizon) / (height - horizon)));
  const topHalf = width * 0.09;
  const bottomHalf = Math.min(width * 0.34, width * 0.36);
  const half = topHalf + (bottomHalf - topHalf) * t * t;
  return { left: width / 2 - half, right: width / 2 + half, half };
}

function resetGame(resetLevel = 1) {
  traffic.length = 0;
  roadside.length = 0;
  car.x = width / 2;
  car.speed = 0;
  elapsed = 0;
  distance = 0;
  topSpeed = 0;
  nitro = 100;
  shaftRpm = 1200;
  flywheelAngle = 0;
  flywheelAngleA = 0;
  flywheelAngleB = 0;
  flywheelRpmA = 1200;
  flywheelRpmB = 1200;
  gearRingPositions.fill(0);
  gearRingAngles.fill(0);
  previousLane = "CENTER";
  laneMomentum = 0;
  currentLevel = resetLevel;
  flywheelRatioA = 1;
  flywheelRatioB = 1;
  flywheelsCoupled = true;
  keys.clear();
  mouse.buttons.clear();
  mouse.active = false;
  mouse.x = null;
  tutorialStage = 0;
  tutorialComplete = false;
  tutorialHoldTime = 0;
  level2Stage = 0;
  challengeRemaining = 45;
  ui.level2Button.hidden = true;
  currentGear = 1;
  spawnTimer = 0.8;
  roadsideTimer = 0;
  shake = 0;
  running = true;
  ui.gameOver.hidden = true;
  ui.startPanel.style.display = "none";
  ui.tutorialCard.classList.add("visible");
  ui.challengeTimer.hidden = true;
  ui.challengeTimer.classList.remove("danger");
  ui.countdown.textContent = "00:45.0";
  ui.outcomeEyebrow.textContent = "THE CHRONICLE CLOSES";
  ui.outcomeTitle.innerHTML = "THE ROAD<br />CLAIMS THEE";
  ui.outcomeMessage.textContent = "A carriage has ended the journey.";
  const flywheelAInput = document.getElementById("flywheelA");
  const flywheelBInput = document.getElementById("flywheelB");
  const flywheelAValue = document.getElementById("flywheelAValue");
  const flywheelBValue = document.getElementById("flywheelBValue");
  const couplingButton = document.getElementById("couplingButton");
  const couplingStatus = document.getElementById("couplingStatus");
  if (flywheelAInput) flywheelAInput.value = "100";
  if (flywheelBInput) flywheelBInput.value = "100";
  if (flywheelAValue) flywheelAValue.textContent = "1.00×";
  if (flywheelBValue) flywheelBValue.textContent = "1.00×";
  if (couplingButton) {
    couplingButton.textContent = "DECOUPLE";
    couplingButton.setAttribute("aria-pressed", "true");
  }
  if (couplingStatus) couplingStatus.textContent = "LOCKED";
  lastTime = performance.now();
}

function endGame(reason = "collision") {
  running = false;
  shake = 12;
  flash = 1;
  ui.tutorialCard.classList.remove("visible");
  ui.finalDistance.textContent = (distance / 1000).toFixed(1) + " km";
  ui.topSpeed.textContent = Math.round(topSpeed) + " km/h";

  if (reason === "timeout") {
    ui.outcomeEyebrow.textContent = "THE SANDS RUN OUT";
    ui.outcomeTitle.innerHTML = "TIME<br />EXPIRED";
    ui.outcomeMessage.textContent = "The Level II targets were not aligned before the bell.";
  } else if (reason === "win") {
    ui.outcomeEyebrow.textContent = "THE CHRONICLE IS SEALED";
    ui.outcomeTitle.innerHTML = "LEVEL II<br />VICTORY";
    ui.outcomeMessage.textContent = "Both lanes and both flywheels were mastered.";
  } else if (reason === "redline") {
    ui.outcomeEyebrow.textContent = "THE SHAFT OVERREACHED";
    ui.outcomeTitle.innerHTML = "REDLINE<br />BREACH";
    ui.outcomeMessage.textContent = "A flywheel crossed its safe mechanical limit.";
  } else {
    ui.outcomeEyebrow.textContent = "THE CHRONICLE CLOSES";
    ui.outcomeTitle.innerHTML = "THE ROAD<br />CLAIMS THEE";
    ui.outcomeMessage.textContent = "A carriage has ended the journey.";
  }

  setTimeout(() => { ui.gameOver.hidden = false; }, 500);
}

function laneX(lane, y) {
  const bounds = roadBoundsAt(y);
  return bounds.left + ((lane + 0.5) / 4) * (bounds.right - bounds.left);
}

function spawnTraffic() {
  const lane = Math.floor(Math.random() * 4);
  const y = height * 0.19;
  const types = ["sedan", "sedan", "truck"];
  traffic.push({
    lane,
    y,
    x: laneX(lane, y),
    type: types[Math.floor(Math.random() * types.length)],
    color: colors[Math.floor(Math.random() * colors.length)],
    passed: false
  });
}

function spawnRoadside() {
  const side = Math.random() > 0.5 ? 1 : -1;
  roadside.push({
    side,
    y: height * 0.2,
    type: Math.random() > 0.68 ? "flywheel" : (Math.random() > 0.55 ? "post" : "tree"),
    offset: 0
  });
}

function updateLevel2(dt) {
  if (!tutorialComplete) {
    challengeRemaining = Math.max(0, challengeRemaining - dt);
    if (challengeRemaining <= 0) {
      endGame("timeout");
      ui.tutorialCard.classList.remove("visible");
      return;
    }
  }

  const onLeftLane = car.x < width / 2;
  const inPaceBand = car.speed >= 115 && car.speed <= 145;
  const flywheelsSafe = flywheelRpmA < SHAFT_SAFE_RPM && flywheelRpmB < SHAFT_SAFE_RPM;

  if (level2Stage === 0) {
    ui.tutorialStep.textContent = "DUAL TARGET 1";
    ui.tutorialTitle.textContent = "Hold the Left Split";
    ui.tutorialText.textContent = "Steer left, hold pace 115–145, and keep both flywheels below 6.5.";
    ui.tutorialProgress.style.width = (onLeftLane && inPaceBand && flywheelsSafe ? 100 : 25) + "%";
    if (onLeftLane && inPaceBand && flywheelsSafe) {
      tutorialHoldTime += dt;
      if (tutorialHoldTime >= 2) {
        level2Stage = 1;
        tutorialHoldTime = 0;
      }
    } else {
      tutorialHoldTime = 0;
    }
  } else if (level2Stage === 1) {
    ui.tutorialStep.textContent = "DUAL TARGET 2";
    ui.tutorialTitle.textContent = "Cross the Right Split";
    ui.tutorialText.textContent = "Steer right, hold pace 115–145, and maintain shaft alignment.";
    ui.tutorialProgress.style.width = (!onLeftLane && inPaceBand && flywheelsSafe ? 100 : 25) + "%";
    if (!onLeftLane && inPaceBand && flywheelsSafe) {
      tutorialHoldTime += dt;
      if (tutorialHoldTime >= 2) {
        level2Stage = 2;
        tutorialHoldTime = 0;
      }
    } else {
      tutorialHoldTime = 0;
    }
  } else {
    ui.tutorialStep.textContent = "DUAL TARGET 3";
    ui.tutorialTitle.textContent = "Balance the Rings";
    ui.tutorialText.textContent = "Hold pace 130–140, align RPM 5.0–5.8, and stay on any split lane.";
    const inRpmBand = shaftRpm >= 5000 && shaftRpm <= 5800;
    const splitLane = Math.abs(car.x - width / 2) > width * 0.055;
    const ready = car.speed >= 130 && car.speed <= 140 && inRpmBand && splitLane && flywheelsSafe;
    ui.tutorialProgress.style.width = ready ? "100%" : "25%";
    if (ready) {
      tutorialHoldTime += dt;
      if (tutorialHoldTime >= 3) {
        tutorialComplete = true;
        ui.tutorialStep.textContent = "LEVEL II COMPLETE";
        ui.tutorialTitle.textContent = "Split Mastery";
        ui.tutorialText.textContent = "Both lane targets and dual tachometer rings are aligned.";
        ui.tutorialProgress.style.width = "100%";
        endGame("win");
      }
    } else {
      tutorialHoldTime = 0;
    }
  }
}

function updateTutorial(dt) {
  if (!running || tutorialComplete) return;

  if (currentLevel === 2) {
    updateLevel2(dt);
    return;
  }

  if (tutorialStage === 0) {
    ui.tutorialStep.textContent = "1 / 3";
    ui.tutorialTitle.textContent = "Raise the Pace";
    ui.tutorialText.textContent = "Hold W or left mouse until the pace reaches 40.";
    ui.tutorialProgress.style.width = Math.min(100, car.speed / 40 * 100) + "%";
    if (car.speed >= 40) {
      tutorialHoldTime += dt;
      if (tutorialHoldTime >= 1) {
        tutorialStage = 1;
        tutorialHoldTime = 0;
      }
    } else {
      tutorialHoldTime = 0;
    }
  } else if (tutorialStage === 1) {
    ui.tutorialStep.textContent = "2 / 3";
    ui.tutorialTitle.textContent = "Ease the Bridle";
    ui.tutorialText.textContent = "Hold S or right mouse and reduce the pace below 25.";
    ui.tutorialProgress.style.width = Math.max(0, 100 - car.speed / 25 * 100) + "%";
    if (car.speed <= 25) {
      tutorialHoldTime += dt;
      if (tutorialHoldTime >= 1) {
        tutorialStage = 2;
        tutorialHoldTime = 0;
      }
    } else {
      tutorialHoldTime = 0;
    }
  } else {
    ui.tutorialStep.textContent = "3 / 3";
    ui.tutorialTitle.textContent = "Align the Tachometer";
    ui.tutorialText.textContent = "Hold pace 70–90, align 3.5–4.5, and keep both flywheels below 6.5.";
    const inSpeedBand = car.speed >= 70 && car.speed <= 90;
    const inRpmBand = shaftRpm >= 3500 && shaftRpm <= 4500;
    const flywheelsSafe = flywheelRpmA < SHAFT_SAFE_RPM && flywheelRpmB < SHAFT_SAFE_RPM;
    const readyToComplete = inSpeedBand && inRpmBand && flywheelsSafe;
    ui.tutorialProgress.style.width = (readyToComplete ? 100 : (inSpeedBand && inRpmBand ? 65 : 35)) + "%";
    if (!flywheelsSafe) {
      ui.tutorialText.textContent =
        `REDLINE! Flywheel A ${(flywheelRpmA / 1000).toFixed(1)} / B ${(flywheelRpmB / 1000).toFixed(1)}. Lower the ratios.`;
    }
    if (readyToComplete) {
      tutorialHoldTime += dt;
      if (tutorialHoldTime >= 2) {
        tutorialComplete = true;
        ui.tutorialStep.textContent = "COMPLETE";
        ui.tutorialTitle.textContent = "Lesson Complete";
        ui.tutorialText.textContent = "Tachometer aligned. All flywheels remained below redline.";
        ui.tutorialProgress.style.width = "100%";
        ui.level2Button.hidden = false;
      }
    } else {
      tutorialHoldTime = 0;
    }
  }
}

function update(dt) {
  if (!running) {
    shake *= 0.88;
    flash *= 0.9;
    return;
  }

  elapsed += dt;
  updateTutorial(dt);
  if (!running) return;
  currentGear = getCurrentGear(car.speed);
  const governorActive = car.speed >= VEHICLE_REDLINE_SPEED || shaftRpm >= SHAFT_REDLINE_RPM;
  const targetShaftRpm = Math.min(
    SHAFT_REDLINE_RPM,
    calculateShaftRpm(Math.min(car.speed, VEHICLE_REDLINE_SPEED), currentGear)
  );
  const rpmResponse = targetShaftRpm > shaftRpm ? 5.8 : 7.5;
  shaftRpm += (targetShaftRpm - shaftRpm) * Math.min(1, rpmResponse * dt);
  shaftRpm = Math.min(SHAFT_REDLINE_RPM, Math.max(1200, shaftRpm));
  const governedShaftRpm = Math.min(SHAFT_SAFE_RPM, shaftRpm);
  const shaftRotation = (governedShaftRpm / 60) * Math.PI * 2 * dt;
  const flywheelARotation = (
    Math.min(SHAFT_SAFE_RPM, governedShaftRpm * flywheelRatioA) / 60
  ) * Math.PI * 2 * dt;
  const flywheelBRotation = (
    Math.min(SHAFT_SAFE_RPM, governedShaftRpm * flywheelRatioB) / 60
  ) * Math.PI * 2 * dt;
  flywheelRpmA = Math.min(SHAFT_REDLINE_RPM, governedShaftRpm * flywheelRatioA);
  flywheelRpmB = Math.min(
    SHAFT_REDLINE_RPM,
    governedShaftRpm * flywheelRatioB * (flywheelsCoupled ? 1 : 0.35)
  );
  if (flywheelRpmA >= SHAFT_REDLINE_RPM || flywheelRpmB >= SHAFT_REDLINE_RPM) {
    endGame("redline");
  }
  flywheelAngle += shaftRotation;
  flywheelAngleA += flywheelARotation;
  flywheelAngleB += flywheelsCoupled
    ? flywheelBRotation
    : flywheelBRotation * 0.35;

  const gearMeshCount = getGearMeshCount();
  const transfer = gearMeshCount > 0 ? gearMeshCount / 2 : 0;
  gearRingAngles[0] += shaftRotation * 0.72 * transfer;
  gearRingAngles[1] -= shaftRotation * (0.72 * 1.25) * transfer;
  gearRingAngles[2] += shaftRotation * (0.72 * 0.88) * transfer;
  const accelerating = keys.has("ArrowUp") || keys.has("KeyW") || mouse.buttons.has("left");
  const braking = keys.has("ArrowDown") || keys.has("KeyS") || mouse.buttons.has("right");
  const nitroActive = (keys.has("ShiftLeft") || keys.has("ShiftRight") || mouse.buttons.has("middle")) &&
                      nitro > 2 && accelerating && !governorActive;

  if (accelerating && !governorActive) car.speed += (nitroActive ? 48 : 34) * dt;
  else car.speed -= 16 * dt;
  if (braking) car.speed -= 46 * dt;
  car.speed = Math.max(0, Math.min(nitroActive ? 260 : (tutorialComplete ? 220 : 100), car.speed));

  if (nitroActive) nitro = Math.max(0, nitro - 24 * dt);
  else nitro = Math.min(100, nitro + 8 * dt);

  let steer = (keys.has("ArrowLeft") || keys.has("KeyA") ? -1 : 0) +
              (keys.has("ArrowRight") || keys.has("KeyD") ? 1 : 0);
  if (mouse.active && mouse.x !== null) {
    const pointerOffset = (mouse.x - car.x) / Math.max(180, width * 0.28);
    if (Math.abs(pointerOffset) > 0.12) steer = Math.max(-1, Math.min(1, pointerOffset));
  }
  car.steerVisual += (steer - car.steerVisual) * Math.min(1, dt * 9);

  const speedFactor = 0.35 + car.speed / 220;
  car.x += steer * (260 * speedFactor) * dt;
  const playerBounds = roadBoundsAt(car.y);
  car.x = Math.max(playerBounds.left + car.width * 0.55, Math.min(playerBounds.right - car.width * 0.55, car.x));

  if (currentLevel === 2) {
    const laneThreshold = width * 0.055;
    const laneOffset = car.x - width / 2;
    const currentLane = laneOffset < -laneThreshold ? "LEFT" : laneOffset > laneThreshold ? "RIGHT" : "CENTER";
    if (currentLane !== previousLane) {
      laneMomentum = currentLane === "CENTER" ? 0 : (currentLane === "LEFT" ? -1 : 1);
      gearRingPositions[0] = (gearRingPositions[0] + (laneMomentum < 0 ? 5 : 1)) % 6;
      gearRingPositions[2] = (gearRingPositions[2] + (laneMomentum > 0 ? 5 : 1)) % 6;
      gearRingAngles[0] += laneMomentum * Math.PI / 3;
      gearRingAngles[1] -= laneMomentum * Math.PI / 2;
      gearRingAngles[2] += laneMomentum * Math.PI / 3;
      previousLane = currentLane;
    }

    laneMomentum *= 0.985;
    gearRingAngles[0] += laneMomentum * shaftRotation * 0.45;
    gearRingAngles[1] -= laneMomentum * shaftRotation * 0.28;
    gearRingAngles[2] += laneMomentum * shaftRotation * 0.45;

    const laneStatus = document.getElementById("splitLaneStatus");
    if (laneStatus) laneStatus.textContent = currentLane;
  }

  roadOffset += car.speed * dt * 0.75;
  distance += car.speed * dt * 0.27;
  topSpeed = Math.max(topSpeed, car.speed);
  roadPulse += dt * car.speed * 0.025;

  spawnTimer -= dt;
  if (spawnTimer <= 0) {
    spawnTraffic();
    const difficulty = Math.max(0.48, 1.05 - elapsed * 0.012);
    const levelDelay = currentLevel === 2 ? 0.75 : 2.2;
    spawnTimer = (tutorialComplete || currentLevel === 2 ? difficulty : levelDelay) + Math.random() * 0.55;
  }

  roadsideTimer -= dt;
  if (roadsideTimer <= 0) {
    spawnRoadside();
    roadsideTimer = 0.09;
  }

  for (let i = traffic.length - 1; i >= 0; i--) {
    const v = traffic[i];
    const perspective = 0.025 + car.speed / 9000;
    v.y += (120 + car.speed * 0.85) * perspective * dt * 55;
    v.x = laneX(v.lane, v.y);

    const dx = v.x - car.x;
    const dy = v.y - car.y;
    if (Math.abs(dx) < 48 && Math.abs(dy) < 88) {
      endGame("collision");
    }

    if (v.y > height + 150) traffic.splice(i, 1);
  }

  for (let i = roadside.length - 1; i >= 0; i--) {
    roadside[i].y += car.speed * dt * 0.86;
    if (roadside[i].y > height + 100) roadside.splice(i, 1);
  }

  if (nitroActive) shake = 2;
  else shake *= 0.8;
}

function drawSky() {
  const sky = ctx.createLinearGradient(0, 0, 0, height * 0.58);
  sky.addColorStop(0, "#8f9a86");
  sky.addColorStop(0.55, "#b9ad82");
  sky.addColorStop(1, "#6f755c");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, height);

  ctx.fillStyle = "#9b9068";
  ctx.fillRect(0, height * 0.16, width, height * 0.08);
  ctx.fillStyle = "#74796f";
  for (let i = 0; i < 12; i++) {
    const x = (i * 181 - roadOffset * 0.08) % (width + 180) - 100;
    const bh = 35 + (i % 4) * 18;
    ctx.fillRect(x, height * 0.18 - bh, 85 + (i % 3) * 35, bh);
  }
  ctx.fillStyle = "#303331";
  ctx.beginPath();
  ctx.moveTo(0, height * 0.22);
  ctx.lineTo(width, height * 0.22);
  ctx.lineTo(width, height * 0.255);
  ctx.lineTo(0, height * 0.255);
  ctx.fill();
}

function drawRoad() {
  const horizon = height * 0.22;
  const topLeft = width / 2 - width * 0.09;
  const topRight = width / 2 + width * 0.09;
  const bottomLeft = width / 2 - Math.min(width * 0.34, width * 0.36);
  const bottomRight = width / 2 + Math.min(width * 0.34, width * 0.36);

  ctx.fillStyle = "#9d9270";
  ctx.beginPath();
  ctx.moveTo(topLeft - 30, horizon);
  ctx.lineTo(topRight + 30, horizon);
  ctx.lineTo(bottomRight + 160, height);
  ctx.lineTo(bottomLeft - 160, height);
  ctx.fill();

  ctx.fillStyle = "#4a4634";
  ctx.beginPath();
  ctx.moveTo(topLeft, horizon);
  ctx.lineTo(topRight, horizon);
  ctx.lineTo(bottomRight, height);
  ctx.lineTo(bottomLeft, height);
  ctx.fill();

  ctx.fillStyle = "#d8c99a";
  ctx.beginPath();
  ctx.moveTo(topLeft - 9, horizon);
  ctx.lineTo(topLeft - 2, horizon);
  ctx.lineTo(bottomLeft - 22, height);
  ctx.lineTo(bottomLeft - 40, height);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(topRight + 2, horizon);
  ctx.lineTo(topRight + 9, horizon);
  ctx.lineTo(bottomRight + 40, height);
  ctx.lineTo(bottomRight + 22, height);
  ctx.fill();

  if (currentLevel === 2) {
    ctx.save();
    ctx.setLineDash([18, 14]);
    ctx.strokeStyle = "rgba(215,187,117,.82)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(width / 2, horizon);
    ctx.lineTo(width / 2, height);
    ctx.stroke();

    ctx.setLineDash([]);
    ctx.fillStyle = "rgba(215,187,117,.14)";
    ctx.beginPath();
    ctx.moveTo(topLeft, horizon);
    ctx.lineTo(width / 2, horizon);
    ctx.lineTo(width / 2, height);
    ctx.lineTo(bottomLeft, height);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(width / 2, horizon);
    ctx.lineTo(topRight, horizon);
    ctx.lineTo(bottomRight, height);
    ctx.lineTo(width / 2, height);
    ctx.fill();

    ctx.fillStyle = "rgba(238,218,170,.78)";
    ctx.font = "700 12px Cinzel, serif";
    ctx.textAlign = "center";
    ctx.fillText("LÆFT", width / 2 - Math.min(width * 0.15, 150), height * 0.58);
    ctx.fillText("RIGHT", width / 2 + Math.min(width * 0.15, 150), height * 0.58);
    ctx.restore();
  }

  const segmentHeight = 65;
  const scroll = (roadOffset * 0.7) % segmentHeight;
  for (let y = horizon - segmentHeight + scroll; y < height + segmentHeight; y += segmentHeight) {
    const t1 = (y - horizon) / (height - horizon);
    const t2 = (y + segmentHeight * 0.42 - horizon) / (height - horizon);
    if (y < horizon) continue;
    const b1 = roadBoundsAt(Math.max(horizon, y));
    const b2 = roadBoundsAt(Math.max(horizon, y + segmentHeight * 0.42));
    ctx.fillStyle = "rgba(238,234,216,.68)";
    for (let lane = 1; lane < 4; lane++) {
      const x11 = b1.left + (b1.right - b1.left) * lane / 4;
      const x12 = b2.left + (b2.right - b2.left) * lane / 4;
      ctx.beginPath();
      ctx.moveTo(x11 - 1 - t1 * 4, y);
      ctx.lineTo(x11 + 1 + t1 * 4, y);
      ctx.lineTo(x12 + 1 + t2 * 5, y + segmentHeight * 0.42);
      ctx.lineTo(x12 - 1 - t2 * 5, y + segmentHeight * 0.42);
      ctx.fill();
    }
  }
}

function drawFlywheel(x, y, radius, angle) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = "#7b5d35";
  ctx.strokeStyle = "#c3a866";
  ctx.lineWidth = Math.max(1, radius * 0.07);
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.42, 0, Math.PI * 2);
  ctx.fillStyle = "#4a4634";
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#c3a866";
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4;
    ctx.save();
    ctx.rotate(a);
    ctx.fillRect(-radius * 0.08, -radius * 0.92, radius * 0.16, radius * 0.42);
    ctx.restore();
  }
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.12, 0, Math.PI * 2);
  ctx.fillStyle = "#d7c58d";
  ctx.fill();
  ctx.restore();
}

function drawManuscriptFrame() {
  ctx.save();
  ctx.strokeStyle = "rgba(109,74,45,.72)";
  ctx.lineWidth = 2;
  ctx.strokeRect(34, 34, width - 68, height - 68);
  ctx.strokeStyle = "rgba(221,192,115,.58)";
  ctx.lineWidth = 1;
  ctx.strokeRect(42, 42, width - 84, height - 84);

  const corners = [
    [34, 34, 1, 1],
    [width - 34, 34, -1, 1],
    [34, height - 34, 1, -1],
    [width - 34, height - 34, -1, -1]
  ];
  for (const [x, y, sx, sy] of corners) {
    ctx.fillStyle = "#7d2e20";
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.bezierCurveTo(x + sx * 34, y, x + sx * 34, y + sy * 34, x, y + sy * 34);
    ctx.bezierCurveTo(x + sx * 12, y + sy * 20, x + sx * 20, y + sy * 12, x, y);
    ctx.fill();
    ctx.fillStyle = "#d1b568";
    ctx.beginPath();
    ctx.arc(x + sx * 12, y + sy * 12, 3, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = "rgba(76,32,23,.86)";
  ctx.fillRect(width / 2 - 38, 24, 76, 20);
  ctx.fillStyle = "#dcc887";
  ctx.font = "700 8px Cinzel, serif";
  ctx.textAlign = "center";
  ctx.fillText("FOLIO IX", width / 2, 38);
  ctx.restore();
}

function drawRoadside() {
  for (const item of roadside) {
    const t = (item.y - height * 0.22) / (height * 0.78);
    const scale = 0.15 + Math.max(0, t) * 1.15;
    const bounds = roadBoundsAt(item.y);
    const x = item.side > 0 ? bounds.right + 30 + t * 40 : bounds.left - 30 - t * 40;
    if (item.type === "flywheel") {
      drawFlywheel(x, item.y - 30 * scale, 24 * scale, roadPulse + (item.side > 0 ? 0.6 : 0));
      ctx.strokeStyle = "#5d4934";
      ctx.lineWidth = 4 * scale;
      ctx.beginPath();
      ctx.moveTo(x, item.y - 7 * scale);
      ctx.lineTo(x, item.y + 32 * scale);
      ctx.stroke();
    } else if (item.type === "post") {
      ctx.fillStyle = "#eee6d4";
      ctx.fillRect(x - 3 * scale, item.y - 22 * scale, 6 * scale, 30 * scale);
      ctx.fillStyle = "#df3328";
      ctx.fillRect(x - 5 * scale, item.y - 22 * scale, 10 * scale, 7 * scale);
    } else {
      ctx.fillStyle = "#59604f";
      ctx.beginPath();
      ctx.arc(x, item.y - 20 * scale, 20 * scale, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#41483b";
      ctx.fillRect(x - 3 * scale, item.y - 5 * scale, 6 * scale, 18 * scale);
    }
  }
}

function drawTraffic(v) {
  const t = (v.y - height * 0.22) / (height * 0.78);
  const scale = 0.18 + Math.max(0, t) * 0.82;
  const w = (v.type === "truck" ? 70 : 58) * scale;
  const h = (v.type === "truck" ? 145 : 112) * scale;

  ctx.save();
  ctx.translate(v.x, v.y);
  ctx.shadowColor = "rgba(0,0,0,.35)";
  ctx.shadowBlur = 12 * scale;
  ctx.shadowOffsetY = 6 * scale;

  ctx.fillStyle = "#161713";
  ctx.fillRect(-w * 0.56, -h * 0.3, w * 0.18, h * 0.45);
  ctx.fillRect(w * 0.38, -h * 0.3, w * 0.18, h * 0.45);
  ctx.fillStyle = v.color;
  ctx.beginPath();
  ctx.moveTo(-w * 0.42, h * 0.5);
  ctx.lineTo(-w * 0.5, -h * 0.28);
  ctx.lineTo(-w * 0.32, -h * 0.5);
  ctx.lineTo(w * 0.32, -h * 0.5);
  ctx.lineTo(w * 0.5, -h * 0.28);
  ctx.lineTo(w * 0.42, h * 0.5);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "#202621";
  ctx.beginPath();
  ctx.moveTo(-w * 0.31, -h * 0.22);
  ctx.lineTo(-w * 0.22, -h * 0.42);
  ctx.lineTo(w * 0.22, -h * 0.42);
  ctx.lineTo(w * 0.31, -h * 0.22);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "#f0e8b3";
  ctx.fillRect(-w * 0.34, h * 0.34, w * 0.18, h * 0.08);
  ctx.fillRect(w * 0.16, h * 0.34, w * 0.18, h * 0.08);
  ctx.restore();
}

function drawPlayer() {
  ctx.save();
  ctx.translate(car.x, car.y);
  ctx.rotate(car.steerVisual * 0.055);

  ctx.fillStyle = "rgba(0,0,0,.28)";
  ctx.beginPath();
  ctx.ellipse(0, 45, 42, 70, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#111";
  ctx.fillRect(-35, -28, 12, 42);
  ctx.fillRect(23, -28, 12, 42);
  ctx.fillRect(-35, 38, 12, 36);
  ctx.fillRect(23, 38, 12, 36);

  const body = ctx.createLinearGradient(-30, 0, 30, 0);
  body.addColorStop(0, "#bde1d3");
  body.addColorStop(0.42, "#d9f0e5");
  body.addColorStop(0.58, "#9bbdb0");
  body.addColorStop(1, "#6f9386");
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(-28, 55);
  ctx.lineTo(-38, 20);
  ctx.lineTo(-30, -35);
  ctx.lineTo(-20, -52);
  ctx.lineTo(20, -52);
  ctx.lineTo(30, -35);
  ctx.lineTo(38, 20);
  ctx.lineTo(28, 55);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "#202725";
  ctx.beginPath();
  ctx.moveTo(-21, -34);
  ctx.lineTo(-15, -44);
  ctx.lineTo(15, -44);
  ctx.lineTo(21, -34);
  ctx.lineTo(25, -8);
  ctx.lineTo(-25, -8);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "#dfe9df";
  ctx.fillRect(-22, 37, 44, 7);
  ctx.fillStyle = "#f13a2d";
  ctx.fillRect(-27, 49, 15, 6);
  ctx.fillRect(12, 49, 15, 6);

  const boosting = (keys.has("ShiftLeft") || keys.has("ShiftRight") || mouse.buttons.has("middle")) &&
                   (keys.has("ArrowUp") || keys.has("KeyW") || mouse.buttons.has("left")) &&
                   nitro > 2;
  if (boosting) {
    ctx.fillStyle = "#dbe54c";
    ctx.beginPath();
    ctx.moveTo(-8, 55);
    ctx.lineTo(-4, 86 + Math.random() * 16);
    ctx.lineTo(0, 55);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(8, 55);
    ctx.lineTo(4, 86 + Math.random() * 16);
    ctx.lineTo(0, 55);
    ctx.fill();
  }
  ctx.restore();
}

function drawSpeedLines() {
  if (car.speed < 170) return;
  ctx.save();
  ctx.strokeStyle = `rgba(237,234,223,${Math.min(.35, (car.speed - 170) / 300)})`;
  ctx.lineWidth = 1;
  for (let i = 0; i < 16; i++) {
    const seed = (i * 83 + roadPulse * 400) % (height + 200);
    const y = seed - 100;
    const side = i % 2 ? 1 : -1;
    const x = width / 2 + side * (width * .25 + (i % 5) * 35);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + side * 18, y + 80);
    ctx.stroke();
  }
  ctx.restore();
}

function drawTachometer() {
  const cx = tachCanvas.width / 2;
  const cy = tachCanvas.height / 2;
  tach.clearRect(0, 0, tachCanvas.width, tachCanvas.height);

  tach.fillStyle = "rgba(55,34,21,.88)";
  tach.beginPath();
  tach.arc(cx, cy, 132, 0, Math.PI * 2);
  tach.fill();

  tach.fillStyle = "rgba(109,74,45,.9)";
  tach.strokeStyle = "#c3a866";
  tach.lineWidth = 2;
  tach.beginPath();
  tach.arc(68, 210, 18, 0, Math.PI * 2);
  tach.fill();
  tach.stroke();
  tach.beginPath();
  tach.arc(212, 210, 18, 0, Math.PI * 2);
  tach.fill();
  tach.stroke();
  tach.save();
  tach.translate(68, 210);
  tach.rotate(flywheelAngleA);
  for (let i = 0; i < 6; i++) {
    tach.rotate(Math.PI / 3);
    tach.fillStyle = "#c3a866";
    tach.fillRect(-2, -25, 4, 10);
  }
  tach.restore();
  tach.save();
  tach.translate(212, 210);
  tach.rotate(flywheelsCoupled ? -flywheelAngleB : flywheelAngleB);
  for (let i = 0; i < 6; i++) {
    tach.rotate(Math.PI / 3);
    tach.fillStyle = "#c3a866";
    tach.fillRect(-2, -25, 4, 10);
  }
  tach.restore();

  tach.strokeStyle = "rgba(220,190,116,.55)";
  tach.lineWidth = 1;
  tach.beginPath();
  tach.arc(cx, cy, 112, 2.42, 7.05);
  tach.stroke();

  const rpm = Math.min(1, shaftRpm / 8000);
  const start = 2.42;
  const end = start + rpm * 4.63;

  tach.lineCap = "round";
  tach.strokeStyle = "#b8a85d";
  tach.lineWidth = 7;
  tach.beginPath();
  tach.arc(cx, cy, 112, start, end);
  tach.stroke();

  if (rpm > 0.82) {
    tach.strokeStyle = "#f13a2d";
    tach.beginPath();
    tach.arc(cx, cy, 112, start + 3.8, 7.05);
    tach.stroke();
  }

  tach.save();
  tach.translate(cx, cy);
  tach.fillStyle = "rgba(237,234,223,.82)";
  tach.font = "500 10px DM Mono";
  tach.textAlign = "center";
  tach.textBaseline = "middle";
  for (let i = 0; i <= 8; i++) {
    const a = start + (i / 8) * 4.63;
    const r1 = i % 2 ? 99 : 94;
    tach.beginPath();
    tach.moveTo(Math.cos(a) * r1, Math.sin(a) * r1);
    tach.lineTo(Math.cos(a) * 112, Math.sin(a) * 112);
    tach.strokeStyle = "rgba(237,234,223,.75)";
    tach.lineWidth = i % 2 ? 1 : 2;
    tach.stroke();
    tach.fillText(String(i), Math.cos(a) * 82, Math.sin(a) * 82);
  }
  tach.restore();

  tach.strokeStyle = "#edeadf";
  tach.lineWidth = 3;
  tach.beginPath();
  tach.moveTo(cx, cy);
  tach.lineTo(cx + Math.cos(end) * 70, cy + Math.sin(end) * 70);
  tach.stroke();
  tach.fillStyle = "#edeadf";
  tach.beginPath();
  tach.arc(cx, cy, 6, 0, Math.PI * 2);
  tach.fill();
}

function updateDualTargetDisplay() {
  const targets = [
    [flywheelRpmA, ui.targetAStatus, ui.targetAFill],
    [flywheelRpmB, ui.targetBStatus, ui.targetBFill]
  ];

  targets.forEach(([rpm, status, fill]) => {
    const safe = rpm < SHAFT_SAFE_RPM;
    const nearLimit = rpm >= SHAFT_SAFE_RPM && rpm < SHAFT_REDLINE_RPM;
    const percent = Math.min(100, rpm / SHAFT_REDLINE_RPM * 100);
    status.textContent = safe ? "SAFE" : nearLimit ? "HIGH" : "LIMIT";
    status.className = safe ? "" : "warning";
    fill.style.width = percent.toFixed(1) + "%";
    fill.className = safe ? "" : "warning";
  });
}

function updateUI() {
  const kmh = Math.round(car.speed);
  ui.speed.textContent = String(kmh).padStart(3, "0");
  ui.rpm.textContent = (shaftRpm / 1000).toFixed(1);
  ui.gear.textContent = currentGear;
  const atRedline = shaftRpm >= SHAFT_REDLINE_RPM;
  const nearRedline = shaftRpm >= SHAFT_SAFE_RPM;
  ui.shaftStatus.textContent = atRedline ? "GOVERNOR LIMIT" : nearRedline ? "HIGH SHAFT" : shaftRpm >= 2000 ? "SHAFT DRIVEN" : "SHAFT IDLE";
  ui.shaftStatus.className = atRedline ? "redline" : "";
  ui.redlineStatus.textContent = atRedline ? "GOVERNOR ACTIVE" : "LIMIT 7.0";
  ui.redlineStatus.className = atRedline ? "redline-status active" : "redline-status";
  updateDualTargetDisplay();
  ui.nitro.style.width = nitro + "%";
  if (currentLevel === 2) {
    const tenths = Math.floor(challengeRemaining * 10);
    const seconds = Math.floor(tenths / 10);
    const decimal = tenths % 10;
    ui.countdown.textContent =
      String(Math.floor(seconds / 60)).padStart(2, "0") + ":" +
      String(seconds % 60).padStart(2, "0") + "." +
      decimal;
    ui.challengeTimer.classList.toggle("danger", challengeRemaining <= 10);
  } else {
    ui.challengeTimer.hidden = true;
  }

  const minutes = Math.floor(elapsed / 60);
  const seconds = Math.floor(elapsed % 60);
  const milliseconds = Math.floor((elapsed % 1) * 1000);
  ui.timer.textContent =
    String(minutes).padStart(2, "0") + ":" +
    String(seconds).padStart(2, "0") + "." +
    String(milliseconds).padStart(3, "0");
  ui.lap.textContent = "LEG " + String(Math.floor(elapsed / 45) + 1).padStart(2, "0");
  drawTachometer();
  syncGearPuzzleUI();
}

function getCurrentGear(speed) {
  if (speed > 198) return 6;
  if (speed > 158) return 5;
  if (speed > 118) return 4;
  if (speed > 78) return 3;
  if (speed > 42) return 2;
  return 1;
}

function calculateShaftRpm(speed, gear) {
  if (speed < 1) return 1200;

  const gearLimits = [0, 42, 78, 118, 158, 198, 260];
  const gearRatios = [0, 3.9, 3.1, 2.45, 1.95, 1.55, 1.25];
  const low = gearLimits[gear - 1];
  const high = gearLimits[gear];
  const progress = Math.max(0, Math.min(1, (speed - low) / (high - low)));
  const wheelRpm = speed * 18;
  const ratioRpm = wheelRpm * gearRatios[gear];
  return Math.min(8000, Math.max(1200, ratioRpm + progress * 280));
}

function getGearMeshCount() {
  let meshCount = 0;
  for (let i = 0; i < gearRingPositions.length - 1; i++) {
    if (gearRingPositions[i] % 6 === gearRingPositions[i + 1] % 6) meshCount++;
  }
  return meshCount;
}

function draw() {
  ctx.save();
  if (!prefersReducedMotion && shake > 0.1) {
    ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
  }
  drawSky();
  drawRoad();
  drawRoadside();
  for (const v of traffic) drawTraffic(v);
  drawPlayer();
  drawSpeedLines();
  ctx.restore();
  drawManuscriptFrame();

  if (flash > 0.02) {
    ctx.fillStyle = `rgba(241,58,45,${flash * 0.35})`;
    ctx.fillRect(0, 0, width, height);
  }
  updateUI();
}

function loop(now) {
  const dt = Math.min(0.033, (now - lastTime) / 1000);
  lastTime = now;
  update(dt);
  draw();
  requestAnimationFrame(loop);
}

window.addEventListener("resize", resize);
window.addEventListener("keydown", (event) => {
  if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "ShiftLeft", "ShiftRight"].includes(event.code)) event.preventDefault();
  if (event.code === "KeyR" && !event.repeat) resetGame();
  keys.add(event.code);
});
window.addEventListener("keyup", (event) => keys.delete(event.code));

function pointerButtonName(button) {
  return button === 0 ? "left" : button === 1 ? "middle" : "right";
}

canvas.addEventListener("pointermove", (event) => {
  const rect = canvas.getBoundingClientRect();
  mouse.x = event.clientX - rect.left;
  mouse.active = true;
});

canvas.addEventListener("pointerdown", (event) => {
  event.preventDefault();
  canvas.setPointerCapture?.(event.pointerId);
  mouse.active = true;
  mouse.buttons.add(pointerButtonName(event.button));
  const rect = canvas.getBoundingClientRect();
  mouse.x = event.clientX - rect.left;
});

canvas.addEventListener("pointerup", (event) => {
  mouse.buttons.delete(pointerButtonName(event.button));
  if (event.pointerType !== "mouse") mouse.active = false;
});

canvas.addEventListener("pointercancel", () => {
  mouse.buttons.clear();
  mouse.active = false;
});

canvas.addEventListener("pointerleave", (event) => {
  if (event.pointerType === "mouse" && mouse.buttons.size === 0) {
    mouse.active = false;
  }
});

canvas.addEventListener("contextmenu", (event) => event.preventDefault());

window.addEventListener("blur", () => {
  keys.clear();
  mouse.buttons.clear();
  mouse.active = false;
});

document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    keys.clear();
    mouse.buttons.clear();
    mouse.active = false;
  }
  lastTime = performance.now();
});

const flywheelAInput = document.getElementById("flywheelA");
const flywheelBInput = document.getElementById("flywheelB");
const flywheelAValue = document.getElementById("flywheelAValue");
const flywheelBValue = document.getElementById("flywheelBValue");
const couplingButton = document.getElementById("couplingButton");
const couplingStatus = document.getElementById("couplingStatus");

function setFlywheelRatio(input, output, setter) {
  input.addEventListener("input", () => {
    const ratio = Number(input.value) / 100;
    setter(ratio);
    output.textContent = ratio.toFixed(2) + "×";
  });
}

setFlywheelRatio(flywheelAInput, flywheelAValue, (ratio) => { flywheelRatioA = ratio; });
setFlywheelRatio(flywheelBInput, flywheelBValue, (ratio) => { flywheelRatioB = ratio; });

couplingButton.addEventListener("click", () => {
  flywheelsCoupled = !flywheelsCoupled;
  couplingButton.textContent = flywheelsCoupled ? "DECOUPLE" : "COUPLE";
  couplingButton.setAttribute("aria-pressed", String(flywheelsCoupled));
  couplingStatus.textContent = flywheelsCoupled ? "LOCKED" : "FREE";
});

ui.level2Button.addEventListener("click", () => {
  resetGame(2);
  challengeRemaining = 45;
  ui.challengeTimer.hidden = false;
  ui.tutorialStep.textContent = "DUAL TARGET 1";
  ui.tutorialTitle.textContent = "Hold the Left Split";
  ui.tutorialText.textContent = "Steer left, hold pace 115–145, and keep both flywheels below 6.5.";
});

const gearRingButtons = [...document.querySelectorAll(".gear-ring")];
const gearChainStatus = document.getElementById("gearChainStatus");

function syncGearPuzzleUI() {
  const meshCount = getGearMeshCount();
  gearChainStatus.textContent = "MESH " + meshCount;

  gearRingButtons.forEach((ring, index) => {
    const position = gearRingPositions[index];
    const continuousAngle = gearRingAngles[index] * 180 / Math.PI;
    ring.style.transform = `rotate(${position * 60 + continuousAngle}deg)`;

    const meshedLeft = index > 0 &&
      gearRingPositions[index - 1] % 6 === gearRingPositions[index] % 6;
    const meshedRight = index < gearRingPositions.length - 1 &&
      gearRingPositions[index] % 6 === gearRingPositions[index + 1] % 6;
    ring.classList.toggle("mesh-active", meshedLeft || meshedRight);
  });
}

gearRingButtons.forEach((ring) => {
  ring.addEventListener("click", () => {
    const index = Number(ring.dataset.ring);
    gearRingPositions[index] = (gearRingPositions[index] + 1) % 6;
    gearRingAngles[index] += Math.PI / 3;
    syncGearPuzzleUI();
  });
});

document.getElementById("gearReset").addEventListener("click", () => {
  gearRingPositions.fill(0);
  gearRingAngles.fill(0);
  syncGearPuzzleUI();
});

document.getElementById("startButton").addEventListener("click", resetGame);
document.getElementById("restartButton").addEventListener("click", resetGame);
document.getElementById("quickRestart").addEventListener("click", resetGame);

resize();
draw();
requestAnimationFrame(loop);
