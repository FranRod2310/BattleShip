import { resetCameraView, resizeWindow } from './Setup.js';
import { letters, numbers, gridBoard, NUMBOATS, NUMTEAMS, gameState, fireButton, 
    confirmButton, nextButton, sectorDisplay, backToHomeButton, resetCameraButton, 
    canvas, hit, empty, gameOverRestartButton, gameOverHomeButton, ownBoatSunkAlertBox, 
    enemyBoatSunkAlertBox, eliminateButton } from './Constants.js';
import { confirmBoatPlacement, bothplacementsComplete, isPlacingBoats, fire, switchTurn,
        nextState, isPlaying, gameOver, eliminateBoatPlacement } from './gamefunctions.js';
import { cameraNotOnDefaultView } from './Setup.js';

let interfaceGrid = [];
for (let r = 0; r < numbers.length; r++) {
    interfaceGrid[r] = [];
    for (let c = 0; c < letters.length; c++) {
        interfaceGrid[r][c] = null;
    }
}

function setupEventHandlers(camera, renderer, container){
  backToHomeButton.addEventListener('click', () => {
    window.location.href = '../InitialPage/initialPage.html'; // navigate back to main menu
  });
      
  window.addEventListener('resize', () => resizeWindow(camera, renderer, container));

  // Ensure the DOM is ready before running
  document.addEventListener('DOMContentLoaded', () => {
    if (!gridBoard) return;

    let isMouseDown = false;
    let anchorRow = null;
    let anchorCol = null;
    let dragging = false;
    let firedThisTurn = false;

    canvas.addEventListener('mousedown', () => {
        dragging = true;
    });
    canvas.addEventListener('mouseup', () => {
        dragging = false;
    });
    canvas.addEventListener('mousemove', () => {
        if (dragging && cameraNotOnDefaultView()) {
            resetCameraButton.classList.remove('hidden-button');
        } else if (dragging) {
            resetCameraButton.classList.add('hidden-button');
        }
    });

    gameOverRestartButton.addEventListener('click', () => {
        window.location.reload();
    });

    gameOverHomeButton.addEventListener('click', () => {
        window.location.href = '../InitialPage/initialPage.html'; // navigate back to main menu
    });

    resetCameraButton.addEventListener('click', () => {
        resetCameraView();
        resetCameraButton.classList.add('hidden-button');
    });

    fireButton.addEventListener('click', () => {
        if (firedThisTurn) return;
        let selectedCells = document.querySelectorAll('.cell.selected');
        if (selectedCells.length === 0) return;
        let col = parseInt(selectedCells[0].dataset.col);
        let row = numbers.length - 1 - parseInt(selectedCells[0].dataset.row);
        let hitResult = fire(col, row);
        if (hitResult == empty) return;
        selectedCells[0].classList.add(hitResult == hit ? 'hit' : 'miss');
        selectedCells[0].classList.remove('selected');
        fireButton.disabled = true;
        nextButton.disabled = false;
        nextButton.classList.add('pulse-active');
        firedThisTurn = true;
    });


    nextButton.addEventListener('click', async () => {
        if (gameOver()) return;
        ownBoatSunkAlertBox.classList.add('hidden');
        enemyBoatSunkAlertBox.classList.add('hidden');
        await switchTurn();
        if (isPlacingBoats()){
            if (bothplacementsComplete()){
                nextState();
                confirmButton.classList.add('hidden-button');
                fireButton.classList.remove('hidden-button');   
                fireButton.disabled = true;
            }        
        } else if (isPlaying()) {
            firedThisTurn = false;
            fireButton.disabled = true;
        }
        nextButton.disabled = true;
        nextButton.classList.remove('pulse-active');
        document.querySelectorAll('.cell.selected').forEach(c => c.classList.remove('selected'));
        document.querySelectorAll('.cell.confirmed').forEach(c => c.classList.remove('confirmed'));
        document.querySelectorAll('.cell.eraseBoat').forEach(c => c.classList.remove('eraseBoat'));
        for (let cell of interfaceGrid.flat()){
            cell.boat = null;
        }
        sectorDisplay.textContent = `Sector: --`;
    });

    confirmButton.addEventListener('click', () => {
      let placed = confirmBoatPlacement(Array.from(gridBoard.querySelectorAll('.cell.selected')));
      if(placed.success) {
        if (placed.lastPosition){
            const { start, end } = placed.lastPosition;
            
            // Calculate steps to find all cells between start and end
            let stepX = Math.sign(end.x - start.x);
            let stepZ = Math.sign(end.z - start.z);
            let dist = Math.max(Math.abs(end.x - start.x), Math.abs(end.z - start.z));

            for (let i = 0; i <= dist; i++) {
                let currX = start.x + (i * stepX);
                let currZ = start.z + (i * stepZ);

                // Convert game coordinates back to grid attributes
                // col = x - 1 (since letters start at 1)
                // row = numbers.length - z
                const targetCol = currX - 1;
                const targetRow = numbers.length - currZ;

                const oldCell = gridBoard.querySelector(`[data-row="${targetRow}"][data-col="${targetCol}"]`);
                if (oldCell) {
                    oldCell.classList.remove('confirmed');
                    oldCell.boat = null;
                }
            }
        }

        document.querySelectorAll('.cell.selected').forEach(c => {c.classList.add('confirmed'); c.boat = placed.boat;});
        // UI Reset
        document.querySelectorAll('.cell.selected').forEach(c => c.classList.remove('selected'));
        let everyBoatPlaced = true;
        for (let i = 0; i < NUMBOATS * NUMTEAMS; i++) {
            if (!gameState.boats[i].placed && gameState.boats[i].team === gameState.turn)
                everyBoatPlaced = false;
        }    
        if (everyBoatPlaced){
            nextButton.disabled = false;
            nextButton.classList.add('pulse-active');
        }
    }
      
    });

    eliminateButton.addEventListener('click', () => {
        let boatToEliminate = Array.from(gridBoard.querySelectorAll('.cell.eraseBoat'))[0]?.boat;
        if (!boatToEliminate) return;
        let result = eliminateBoatPlacement(boatToEliminate);
        if (!result) return;
        document.querySelectorAll('.cell.eraseBoat').forEach(c => {
            c.classList.remove('eraseBoat');
            c.boat = null;
        });
        eliminateButton.disabled = true;
        nextButton.disabled = true;
        nextButton.classList.remove('pulse-active');
    });

    gridBoard.addEventListener('click', (e) => {
        if((!isPlaying() || firedThisTurn) && !isPlacingBoats()) return;
        if (e.target.classList.contains('cell')) {
            const row = parseInt(e.target.dataset.row);
            const col = parseInt(e.target.dataset.col);
            if (isPlaying()) {
                let selectedCells = document.querySelectorAll('.cell.selected');
                let alreadyShottedCells = document.querySelectorAll('.cell.hit, .cell.miss');
                if (selectedCells.length > 0 && parseInt(selectedCells[0].dataset.row) === row && parseInt(selectedCells[0].dataset.col) === col) {
                    // Deselect if the same cell is clicked 
                    e.target.classList.remove('selected');
                    sectorDisplay.textContent = `Sector: --`;
                    fireButton.disabled = true;
                } else if (!Array.from(alreadyShottedCells).includes(e.target)) {
                    sectorDisplay.textContent = `Sector: ${letters[col]}${numbers.length - row}`;
                    document.querySelectorAll('.cell.selected').forEach(c => c.classList.remove('selected'));
                    e.target.classList.add('selected');
                    fireButton.disabled = false;
                }
            } else if (isPlacingBoats()) {
                let isEraseMode = interfaceGrid[row][col].classList.contains('eraseBoat');
                let isConfirmMode = interfaceGrid[row][col].classList.contains('confirmed');
                
                if (isEraseMode)
                    eliminateButton.disabled = true;
                else if (isConfirmMode)
                    eliminateButton.disabled = false;
                
                if(isConfirmMode || isEraseMode){
                    for (let r = 0; r < numbers.length; r++) {
                        for (let c = 0; c < letters.length; c++) {
                            if (interfaceGrid[r][c].classList.contains('eraseBoat')){
                                interfaceGrid[r][c].classList.add('confirmed');
                                interfaceGrid[r][c].classList.remove('eraseBoat');
                            }
                            if(interfaceGrid[r][c].boat === interfaceGrid[row][col].boat){
                                if (isConfirmMode){
                                    interfaceGrid[r][c].classList.add('eraseBoat');
                                    interfaceGrid[r][c].classList.remove('confirmed');
                                }
                            }
                        }
                    }
                } 
            }
        }
    });

    gridBoard.addEventListener('mousedown', (e) => {
        if(!isPlacingBoats()) return;
        e.preventDefault();
        // Start selection only if a cell is clicked
        if (e.target.classList.contains('cell')) {
            isMouseDown = true;
            anchorRow = parseInt(e.target.dataset.row);
            anchorCol = parseInt(e.target.dataset.col);
            // Reset UI for new selection
            document.querySelectorAll('.cell.selected').forEach(c => c.classList.remove('selected'));
            e.target.classList.add('selected');
        }
    });

    window.addEventListener('mouseup', () => {
        if (!isPlacingBoats()) return;
        if (isMouseDown) {
            const selectedCount = document.querySelectorAll('.cell.selected').length;
            // Validate 2-5 cell requirement
            if (selectedCount < 2 || selectedCount > 5) {
                document.querySelectorAll('.cell.selected').forEach(c => c.classList.remove('selected'));
            }
        }
        isMouseDown = false;
    });

    // Generate Grid
    gridBoard.innerHTML = '';
    gridBoard.style.display = 'grid';
    gridBoard.style.gridTemplateColumns = 'repeat(11, 1fr)';

    const corner = document.createElement('div');
    corner.classList.add('grid-label');
    gridBoard.appendChild(corner);

    // Create the Letter Headers (A-J)
    for (let i = 0; i < 10; i++) {
        const label = document.createElement('div');
        label.classList.add('grid-label', 'letter-label');
        label.textContent = letters[i];
        gridBoard.appendChild(label);
    }

    // Create the Rows (Number + 10 Cells)
    for (let row = 0; row < 10; row++) {
        // Add the Number Label for the start of the row
        const numLabel = document.createElement('div');
        numLabel.classList.add('grid-label', 'number-label');
        // Using numbers.length - row to match your coordinate logic (Top = 10, Bottom = 1)
        numLabel.textContent = numbers.length - row;
        gridBoard.appendChild(numLabel);

        // Add the 10 interactive cells
        for (let col = 0; col < 10; col++) {
            const cell = document.createElement('div');
            cell.classList.add('cell');
            cell.dataset.row = row;
            cell.dataset.col = col;

            // Re-attach mouseenter listener
            cell.addEventListener('mouseenter', () => {
                if(!isPlacingBoats()) return;
                const currentRow = parseInt(cell.dataset.row);
                const currentCol = parseInt(cell.dataset.col);
                sectorDisplay.textContent = `Sector: ${letters[currentCol]}${numbers.length - currentRow}`;
                
                if (isMouseDown) {
                    const diffRow = currentRow - anchorRow;
                    const diffCol = currentCol - anchorCol;
                    const dist = Math.max(Math.abs(diffRow), Math.abs(diffCol));

                    if ((diffRow === 0 || diffCol === 0) && dist >= 1 && dist <= 4) {
                        document.querySelectorAll('.cell.selected').forEach(c => c.classList.remove('selected'));
                        const rowStep = diffRow === 0 ? 0 : Math.sign(diffRow);
                        const colStep = diffCol === 0 ? 0 : Math.sign(diffCol);

                        for (let j = 0; j <= dist; j++) {
                            const tr = anchorRow + (j * rowStep);
                            const tc = anchorCol + (j * colStep);
                            const target = gridBoard.querySelector(`[data-row="${tr}"][data-col="${tc}"]`);
                            if (target) target.classList.add('selected');
                        }
                    }
                }
            });
            interfaceGrid[row][col] = cell;
            gridBoard.appendChild(cell);
        }
    }
    });
}

export {setupEventHandlers};