import { TEAM1, TEAM2, letters, numbers, DESTROYER, CARRIER, SUBMARINE, PATROL_BOAT,
  BATTLESHIP, HORIZONTAL, VERTICAL, gridBoard, boardSize, gameState, NUMBOATS, NUMTEAMS,
  hitBoardHitColor, hitBoardMissColor, empty, hit, miss, switchTurnMessage, switchTurnOverlay,
  readyButton, gameStateConstants, player1, player2, ownBoatSunkAlertBox, ownBoatSunkNameDisplay,
  enemyBoatSunkAlertBox, enemyBoatSunkNameDisplay, gameOverOverlay, gameOverWinnerNameElement } from './Constants.js';
import { switchTurnRotation } from './Setup.js';

let boatSunkLastTurn = null;

function translateLetterToCoordinates(letter) {
  return letters.indexOf(letter.toUpperCase()) + 1;
}

function getBoardCoordinates(x, z, team) {
  let sign = team === TEAM1 ? 1 : -1;
  return {
    x: sign * ((x - 6) + 0.5),
    y: 0.1,
    z: sign * 11 - sign * z + sign * 0.5
  };
}

/**
 * Gets a team, boat name, and target coordinates, 
 * where targetX is a letter (A-J) and targetZ is a number (1-10).
 * Sets the boat's position on the board accordingly with its rotation.
 */
function checkBoatPosition(team, boatName, targetX, targetZ, placing, orientation) {
  let xCoor = translateLetterToCoordinates(targetX);
  let boat = gameState.boats.find(b => b.name === boatName && b.team === team);
  if (!boat || !boat.object) return;
  if (boat.boardInitPosition && boat.boardEndPosition && placing) {
    let startX = boat.boardInitPosition.x;
    let startZ = boat.boardInitPosition.z;
    let endX = boat.boardEndPosition.x;
    let endZ = boat.boardEndPosition.z;
    
    // Calculate steps: 0 if same, 1 if increasing, -1 if decreasing
    let stepX = Math.sign(endX - startX);
    let stepZ = Math.sign(endZ - startZ);

    for (let i = 0; i < boat.size; i++) {
      let currX = startX + (i * stepX);
      let currZ = startZ + (i * stepZ);
      // Ensure we stay within bounds [0-9]
      if (gameState.gameGrid[team][currX - 1] && gameState.gameGrid[team][currX - 1][currZ - 1]) {
        gameState.gameGrid[team][currX - 1][currZ - 1].hasBoat = false;
        gameState.gameGrid[team][currX - 1][currZ - 1].boat = null;
      }
    }
  }
  let heading = orientation === VERTICAL ? 0 : -Math.PI / 2;
  // Use Math.round to avoid floating point issues with sin/cos
  let stepX = Math.round(-Math.sin(heading));
  let stepZ = Math.round(-Math.cos(heading));
  let startCoord = { x: xCoor, z: targetZ };
  let endCoord = {
      x: xCoor + (boat.size - 1) * stepX,
      z: targetZ + (boat.size - 1) * stepZ
    };
  if (placing) {
    boat.boardInitPosition = startCoord;
    boat.boardEndPosition = endCoord;
  }

  // Check each cell the boat would occupy and update gameGrid
  for (let i = 0; i < boat.size; i++) {
    let currX = startCoord.x + (i * stepX);
    let currZ = startCoord.z + (i * stepZ);
    //just in case out of bounds
    if (currX < 1 || currX > 10 || currZ < 1 || currZ > 10)
      return false;
    let cell = gameState.gameGrid[team][currX - 1][currZ - 1];
    if (cell) {
      if(placing){
        cell.hasBoat = true;
        cell.boat = boat;
      } //else if (cell.hasBoat && cell.boat !== boat){
          //return false;
      else { //check surrounding cells
        // Check all 8 surrounding cells
        for (let dx = -1; dx <= 1; dx++) {
          for (let dz = -1; dz <= 1; dz++) {
            let neighborX = currX - 1 + dx;
            let neighborZ = currZ - 1 + dz;
            if (neighborX >= 0 && neighborX < boardSize && neighborZ >= 0 && neighborZ < boardSize) {
              let neighborCell = gameState.gameGrid[team][neighborX][neighborZ];
              if (neighborCell.hasBoat && neighborCell.boat !== boat) {
                return false;
              }
            }
          }
        }
      }
    }
  }
  if (!placing)
    return true;

  let sign = team === TEAM1 ? 1 : -1;
  let boardPositions = getBoardCoordinates(xCoor, targetZ, team);
  const centerOffset = (boat.size - 1) / 2;

  // Use rotation.z since that is your working axis
  // Note: We use boat.object.rotation.z - boat.rotation.z to get the current 'heading'

  const offsetX = centerOffset * Math.sin(heading);
  const offsetZ = centerOffset * Math.cos(heading);

  boat.object.position.set(
    boardPositions.x + boat.initPosition.x - (sign * offsetX),
    boardPositions.y + boat.initPosition.y,
    boardPositions.z + (sign * boat.initPosition.z) + (sign * offsetZ)
  );
  setRotationBoat(team, boatName, orientation);
  return true;
}

function setBoatPosition(team, boatName, targetX, targetZ, orientation) {
  return checkBoatPosition(team, boatName, targetX, targetZ, true, orientation);
}

function setRotationBoat(team, boatName, orientation) {
  let rotation = orientation === VERTICAL ? 0 : -Math.PI / 2;
  let boat = gameState.boats.find(b => b.name === boatName && b.team === team);
  boat.object.rotation.z = rotation + boat.rotation.z;
}

function showTurnTransition(playerName) {
    return new Promise((resolve) => {
        switchTurnMessage.innerText = `${playerName.toUpperCase()}'S TURN`;
        switchTurnOverlay.classList.remove('hidden');
        readyButton.onclick = () => {
            switchTurnOverlay.classList.add('hidden');
            resolve(); // This tells the "await" to finish
        };
    });
}

async function switchTurn() {
  hideTeamBoats(gameState.turn);
  gameState.turn = gameState.turn === TEAM1 ? TEAM2 : TEAM1;
  hideGridDetails();
  switchTurnRotation();
  await showTurnTransition(gameState.turn === TEAM1 ? "Player 1" : "Player 2");
  loadGridDetails();
  updateBoard();
  if (boatSunkLastTurn) {
    ownBoatSunkAnimation(boatSunkLastTurn);
    boatSunkLastTurn = null;
  }
}

function updateBoard() {
  gameState.boats.forEach(boat => {
    if (boat.object && boat.team === gameState.turn)
      boat.object.visible = true;
  });
}

function getBoatName(size) {
  switch (size) {
    case 5: return CARRIER;
    case 4: return BATTLESHIP;
    case 3:
      const hasSub = gameState.boats.some(b => b.name === SUBMARINE && b.placed === true && b.team === gameState.turn);
      return hasSub ? DESTROYER : SUBMARINE;
    case 2: return PATROL_BOAT;
    default: return null;
  }
}

function hideGridDetails() {
  gridBoard.querySelectorAll('.cell.hit').forEach(c => c.classList.remove('hit'));
  gridBoard.querySelectorAll('.cell.miss').forEach(c => c.classList.remove('miss'));
  gridBoard.querySelectorAll('.cell.selected').forEach(c => c.classList.remove('selected'));
  gridBoard.querySelectorAll('.cell.confirmed').forEach(c => c.classList.remove('confirmed'));
}

function loadGridDetails() {
  let teamGrid = gameState.gameGrid[gameState.turn === TEAM1 ? TEAM2 : TEAM1];
  for (let x = 0; x < boardSize; x++) {
    for (let z = 0; z < boardSize; z++) {
      let cell = teamGrid[x][z];
      if (cell.isHit !== empty) {
        let row = numbers.length - z - 1;
        let col = x;
        let cellElement = gridBoard.querySelector(`[data-row="${row}"][data-col="${col}"]`);
        if (cell.isHit === hit) {
          cellElement.classList.add('hit');
        } else {
          cellElement.classList.add('miss');
        }
      }
    }
  }
}

function unHideBoat(boatName, team) {
  let boat = gameState.boats.find(b => b.name === boatName && b.team === team);
  if (boat.object)
    boat.object.visible = true;
}

function hideBoat(boatName, team) {
  let boat = gameState.boats.find(b => b.name === boatName && b.team === team);
  if (boat.object)
    boat.object.visible = false;
}


function hideTeamBoats(team) {
  gameState.boats.forEach(boat => {
    if (boat.team === team && boat.object){
      boat.object.visible = false;
    }
  });
}

function checkBoatPlacement(team, boatName, letter, number, orientation) {
  return checkBoatPosition(team, boatName, letter, number, false, orientation);
}

function confirmBoatPlacement(selectedCells) {
  if (selectedCells.length == 0)
    return { success: false, lastPosition: null, boat: null};
  const isHorizontal = selectedCells.every(cell => cell.dataset.row === selectedCells[0].dataset.row);
  // Find the cell with the lowest row and col (the "start" of the ship)
  let smallestCell = selectedCells[0];
  selectedCells.forEach(cell => {
    if (parseInt(cell.dataset.row) < parseInt(smallestCell.dataset.row) ||
      (parseInt(cell.dataset.row) === parseInt(smallestCell.dataset.row) &&
        parseInt(cell.dataset.col) < parseInt(smallestCell.dataset.col))) {
      smallestCell = cell;
    }
  });

  const row = parseInt(smallestCell.dataset.row);
  const col = parseInt(smallestCell.dataset.col); // Use the column index directly

  const letter = letters[col]; // This will give 'A' for col 0
  const number = numbers.length - row; // This gives 1 for the bottom row
  const size = selectedCells.length;

  const boatName = getBoatName(size);
  let lastPosition = null;
  let orientation = isHorizontal ? HORIZONTAL : VERTICAL;
  let boat = gameState.boats.find(b => b.name === boatName && b.team === gameState.turn);
  if (!checkBoatPlacement(gameState.turn, boatName, letter, number, orientation)) {
    return { success: false, lastPosition: null, boat: null};
  }
  if (boat && boat.placed) 
    lastPosition = {start: boat.boardInitPosition, end: boat.boardEndPosition};
  
  // Pass the single letter and number to your function
  if(setBoatPosition(gameState.turn, boatName, letter, number, orientation)) {
    unHideBoat(boatName, gameState.turn);
    boat.placed = true;
  }

  return {success: true, lastPosition: lastPosition, boat: boatName};
}

function eliminateBoatPlacement(boatName) {
  let boat = gameState.boats.find(b => b.name === boatName && b.team === gameState.turn);
  if (!boat || !boat.placed)
    return false;
  boat.placed = false;
  hideBoat(boatName, gameState.turn);
  return true;
}

function bothplacementsComplete() {
  if(gameState.boats.filter(b => b.placed).length < NUMBOATS * NUMTEAMS){
    hideTeamBoats(gameState.turn);
    return false;
  }
  return true;
}

function isPlacingBoats() {
  return gameState.currentState === gameStateConstants.PLACING_BOATS;
}

function isPlaying() {
  return gameState.currentState === gameStateConstants.IN_GAME;
}

function gameOver() {
  return gameState.currentState === gameStateConstants.GAME_OVER;
}

function nextState() {
  if (isPlacingBoats()) {
    gameState.currentState = gameStateConstants.IN_GAME;
  } else if (gameState.currentState === gameStateConstants.IN_GAME) {
    gameState.currentState = gameStateConstants.GAME_OVER;
    gameOverOverlay.classList.remove('hidden');
    let winner = gameState.turn === TEAM1 ? player1 : player2;
    gameOverWinnerNameElement.innerText = `${winner} WINS!`;
  }
}

function setHitBoardColor(targetX, targetZ, isHit) {
  let boatBoard = gameState.boardTiles[gameState.turn];
  let hitBoard = gameState.boardTiles[gameState.turn + NUMTEAMS];
  let row = targetZ + 1;
  let col = targetX + 1;
  let cellMesh = hitBoard.children.find(c => c.row === row && c.col === col);
  let boatCellMesh = boatBoard.children.find(c => c.row === row && c.col === col);
  
  if (cellMesh && boatCellMesh) {
    if (isHit) {
      boatCellMesh.material.color.setHex(hitBoardHitColor); // Red for hit
      cellMesh.material.color.setHex(hitBoardHitColor); // Red for hit
    } else {
      boatCellMesh.material.color.setHex(hitBoardMissColor); // White for miss
      cellMesh.material.color.setHex(hitBoardMissColor); // White for miss
    }
  }
}

function isGameOver() {
  for (let team = 0; team < NUMTEAMS; team++) {
    let allSunk = gameState.boats
      .filter(boat => boat.team === team)
      .every(boat => boat.sunk);
    if (allSunk)
      return true;
  }
  return false;
}

function ownBoatSunkAnimation(boat) {
    ownBoatSunkNameDisplay.innerText = boat.name.toUpperCase();
    
    // Reset classes to restart animation
    ownBoatSunkAlertBox.classList.remove('hidden', 'animate-sunk');
    void ownBoatSunkAlertBox.offsetWidth; // Force reflow to restart CSS animation
    ownBoatSunkAlertBox.classList.add('animate-sunk');

    // Hide after animation finishes (3 seconds)
    setTimeout(() => {
        ownBoatSunkAlertBox.classList.add('hidden');
    }, 3000);
}

function enemyBoatSunkAnimation(boat) {
    enemyBoatSunkNameDisplay.innerText = boat.name.toUpperCase();
    
    enemyBoatSunkAlertBox.classList.remove('hidden', 'animate-success');
    void enemyBoatSunkAlertBox.offsetWidth; // Reset animation
    enemyBoatSunkAlertBox.classList.add('animate-success');
    setTimeout(() => {
        enemyBoatSunkAlertBox.classList.add('hidden');
    }, 2500);
}


function fire(targetX, targetZ) {
  let cell = gameState.gameGrid[gameState.turn === TEAM1 ? TEAM2 : TEAM1][targetX][targetZ];
  if (!cell || cell.isHit != empty)
    return empty;
  const isHit = cell.hasBoat;
  setHitBoardColor(targetX, targetZ, isHit);
  let hitResult = isHit ? hit : miss;
  cell.isHit = hitResult;
  let boat = cell.boat;
  if (isHit && boat) {
    boat.hits += 1; 
  }
  if (boat && boat.hits >= boat.size) {
    boat.sunk = true;
    boatSunkLastTurn = boat;
    enemyBoatSunkAnimation(boat);
    if(isGameOver()) {
      nextState();
    }
  }
  
  return hitResult;
}

export { setBoatPosition, fire, switchTurn, setRotationBoat, getBoatName, unHideBoat,
   confirmBoatPlacement, bothplacementsComplete, isPlacingBoats, nextState, isPlaying, gameOver,
   eliminateBoatPlacement };