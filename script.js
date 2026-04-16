const field = document.getElementById("field");
const cube1 = document.getElementById("cube1");
const cube2 = document.getElementById("cube2");
const disconnectbtn = document.getElementById("disconnectbtn");
const colorPicker = document.getElementById("color-pick");
const colorOptions = colorPicker.querySelectorAll(".color-opt");
const cubes = [cube1, cube2];

const CUBE_SIZE = 100;
const FIELD_SIZE = 800;
const MAX_POSITION = FIELD_SIZE - CUBE_SIZE;
const MIN_DISTANCE = 150;
const CONNECT_THRESHOLD = 60;
const SEPARATION_DISTANCE = 150;
const MOVE_THRESHOLD = 5;
const COLOR_MAP = { red: "red", blue: "blue", black: "black" };

let selectedCube = null;
let activeCube = null;
let isDragging = false;
let isConnected = false;
let shiftX = 0;
let shiftY = 0;
let connectionOffsetX = 0;
let connectionOffsetY = 0;

function init() {
  const pos1 = getRandomPosition();
  let pos2 = getRandomPosition();

  let attempts = 0;
  while (
    getDistance(pos1.x, pos1.y, pos2.x, pos2.y) < MIN_DISTANCE &&
    attempts < 50
  ) {
    pos2 = getRandomPosition();
    attempts++;
  }

  cubes.forEach((cube) => {
    cube.style.position = "absolute";
    cube.style.float = "none";
  });

  setCubePosition(cube1, pos1.x, pos1.y);
  setCubePosition(cube2, pos2.x, pos2.y);
}

function getRandomPosition() {
  return {
    x: Math.random() * MAX_POSITION,
    y: Math.random() * MAX_POSITION,
  };
}

function setCubePosition(cube, x, y) {
  cube.style.left = Math.round(x) + "px";
  cube.style.top = Math.round(y) + "px";
}

function getCubePosition(cube) {
  return {
    x: parseInt(cube.style.left) || 0,
    y: parseInt(cube.style.top) || 0,
  };
}

function clamp(value, min = 0, max = MAX_POSITION) {
  return Math.max(min, Math.min(value, max));
}

function getDistance(x1, y1, x2, y2) {
  return Math.sqrt(Math.pow(x2 - x1, 2) + Math.pow(y2 - y1, 2));
}

function showColorPicker(cube) {
  selectedCube = cube;
  disconnectbtn.style.display = "none";
  colorPicker.style.display = "flex";

  const pos = getCubePosition(cube);
  colorPicker.style.left = pos.x + CUBE_SIZE / 2 + "px";
  colorPicker.style.top = pos.y + CUBE_SIZE / 2 + "px";
}

function showDisconnectButton() {
  const pos1 = getCubePosition(cube1);
  const pos2 = getCubePosition(cube2);

  disconnectbtn.style.left = (pos1.x + pos2.x + CUBE_SIZE) / 2 + "px";
  disconnectbtn.style.top = Math.min(pos1.y, pos2.y) - 15 + "px";
  disconnectbtn.style.display = "block";
}

function separateCubes() {
  isConnected = false;
  disconnectbtn.style.display = "none";

  const pos1 = getCubePosition(cube1);
  const pos2 = getCubePosition(cube2);

  const dx = pos2.x - pos1.x;
  const dy = pos2.y - pos1.y;
  const dist = getDistance(0, 0, dx, dy) || 1;

  const moveX = (dx / dist) * (SEPARATION_DISTANCE / 2);
  const moveY = (dy / dist) * (SEPARATION_DISTANCE / 2);

  const newPos1 = {
    x: clamp(pos1.x - moveX),
    y: clamp(pos1.y - moveY),
  };
  const newPos2 = {
    x: clamp(pos2.x + moveX),
    y: clamp(pos2.y + moveY),
  };

  setCubePosition(cube1, newPos1.x, newPos1.y);
  setCubePosition(cube2, newPos2.x, newPos2.y);
}

function handleCubeDrag(e, target) {
  e.preventDefault();

  activeCube = target;
  isDragging = true;
  colorPicker.style.display = "none";

  const fieldRect = field.getBoundingClientRect();
  const elRect = target.getBoundingClientRect();

  shiftX = e.clientX - elRect.left;
  shiftY = e.clientY - elRect.top;

  const startX = e.clientX;
  const startY = e.clientY;
  let hasMoved = false;

  function onMouseMove(event) {
    if (!isDragging) return;

    if (!hasMoved) {
      const dx = event.clientX - startX;
      const dy = event.clientY - startY;
      if (dx * dx + dy * dy > MOVE_THRESHOLD * MOVE_THRESHOLD) {
        hasMoved = true;
      }
    }

    const fieldRect = field.getBoundingClientRect();
    let newX = event.clientX - fieldRect.left - shiftX;
    let newY = event.clientY - fieldRect.top - shiftY;

    newX = clamp(newX);
    newY = clamp(newY);

    const otherCube = target === cube1 ? cube2 : cube1;
    const otherPos = getCubePosition(otherCube);

    if (isConnected) {
      let cube1X, cube1Y, cube2X, cube2Y;

      if (target === cube1) {
        cube1X = newX;
        cube1Y = newY;
        cube2X = newX + connectionOffsetX;
        cube2Y = newY + connectionOffsetY;
      } else {
        cube2X = newX;
        cube2Y = newY;
        cube1X = newX - connectionOffsetX;
        cube1Y = newY - connectionOffsetY;
      }

      const groupMinX = Math.min(cube1X, cube2X);
      const groupMaxX = Math.max(cube1X + CUBE_SIZE, cube2X + CUBE_SIZE);
      const groupMinY = Math.min(cube1Y, cube2Y);
      const groupMaxY = Math.max(cube1Y + CUBE_SIZE, cube2Y + CUBE_SIZE);

      let shiftGroupX = 0;
      let shiftGroupY = 0;

      if (groupMinX < 0) shiftGroupX = -groupMinX;
      if (groupMaxX > FIELD_SIZE) shiftGroupX = FIELD_SIZE - groupMaxX;
      if (groupMinY < 0) shiftGroupY = -groupMinY;
      if (groupMaxY > FIELD_SIZE) shiftGroupY = FIELD_SIZE - groupMaxY;

      setCubePosition(cube1, cube1X + shiftGroupX, cube1Y + shiftGroupY);
      setCubePosition(cube2, cube2X + shiftGroupX, cube2Y + shiftGroupY);
    } else {
      const center1X = newX + CUBE_SIZE / 2;
      const center1Y = newY + CUBE_SIZE / 2;
      const center2X = otherPos.x + CUBE_SIZE / 2;
      const center2Y = otherPos.y + CUBE_SIZE / 2;

      const dist = getDistance(center1X, center1Y, center2X, center2Y);

      if (dist < CONNECT_THRESHOLD) {
        const dx = center1X - center2X;
        const dy = center1Y - center2Y;

        let snapX, snapY;
        if (Math.abs(dx) > Math.abs(dy)) {
          snapX = dx > 0 ? otherPos.x + CUBE_SIZE : otherPos.x - CUBE_SIZE;
          snapY = otherPos.y;
        } else {
          snapX = otherPos.x;
          snapY = dy > 0 ? otherPos.y + CUBE_SIZE : otherPos.y - CUBE_SIZE;
        }

        newX = clamp(snapX);
        newY = clamp(snapY);

        isConnected = true;
        const pos1 = getCubePosition(cube1);
        const pos2 = getCubePosition(cube2);
        connectionOffsetX = pos2.x - pos1.x;
        connectionOffsetY = pos2.y - pos1.y;
      } else {
        const overlapX =
          Math.min(newX + CUBE_SIZE, otherPos.x + CUBE_SIZE) -
          Math.max(newX, otherPos.x);
        const overlapY =
          Math.min(newY + CUBE_SIZE, otherPos.y + CUBE_SIZE) -
          Math.max(newY, otherPos.y);

        if (overlapX > 0 && overlapY > 0) {
          const pushX = newX < otherPos.x ? -overlapX : overlapX;
          const pushY = newY < otherPos.y ? -overlapY : overlapY;

          if (Math.abs(pushX) < Math.abs(pushY)) {
            newX += pushX;
          } else {
            newY += pushY;
          }
        }
      }

      setCubePosition(target, newX, newY);
    }
  }

  function onMouseUp() {
    isDragging = false;
    document.removeEventListener("mousemove", onMouseMove);
    document.removeEventListener("mouseup", onMouseUp);

    if (!hasMoved) {
      showColorPicker(target);
    } else if (isConnected) {
      showDisconnectButton();
    }
  }

  document.addEventListener("mousemove", onMouseMove);
  document.addEventListener("mouseup", onMouseUp);
}

document.addEventListener("mousedown", (e) => {
  const target = e.target.closest(".cube");
  if (target) {
    handleCubeDrag(e, target);
  }

  if (
    colorPicker.style.display === "flex" &&
    !colorPicker.contains(e.target) &&
    !e.target.closest(".cube")
  ) {
    colorPicker.style.display = "none";
  }
});

colorOptions.forEach((opt) => {
  opt.addEventListener("click", (e) => {
    e.stopPropagation();
    if (selectedCube) {
      selectedCube.style.backgroundColor = COLOR_MAP[opt.id];
    }
    colorPicker.style.display = "none";
  });
});

disconnectbtn.addEventListener("click", separateCubes);

init();
