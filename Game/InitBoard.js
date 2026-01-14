import * as THREE from 'https://esm.sh/three@0.160.0';
import { TextGeometry } from 'https://esm.sh/three@0.160.0/examples/jsm/geometries/TextGeometry.js';
import { textLoader, boardDivisions, boatBoardDarkColor, boatBoardLightColor, letters,
    numbers, hitBoardDarkColor, hitBoardLightColor, TEAM1, TEAM2, CARRIER, DESTROYER,
    PATROL_BOAT, BATTLESHIP, SUBMARINE, stlLoader, boardSize, gameState, empty, 
    hit} from './Constants.js';
let boatsLoaded = false;

function createBoat(name, size, color, team, scale, initPosition, rotation) {
    return {
        name: name,
        url: "../boatStls/" + size + "-sized-boat.stl",
        size: size,
        scale: scale,
        initPosition: { x: initPosition.x, y: initPosition.y, z: initPosition.z },
        rotation: { x: rotation.x, y: rotation.y, z: rotation.z },
        boardStartPosition: null,
        boardEndPosition: null,
        team: team,
        placed: false,
        object: null,
        hits: 0,
        sunk: false,
        color: color
    };
}

function createTeamBoatsArray(team) {
    let rotation = team === TEAM1 ? { x: 0, y: 0, z: 0 } : { x: 0, y: 0, z: Math.PI };
    gameState.boats.push(createBoat(CARRIER, 5, 0x8B4513, team, 0.017, { x: 0, y: 0.65, z: 0 }, { x: rotation.x, y: rotation.y, z: rotation.z }));
    gameState.boats.push(createBoat(BATTLESHIP, 4, 0xA0522D, team, 0.5, { x: 0, y: -0.1, z: 0.1 }, { x: rotation.x, y: rotation.y, z: rotation.z + Math.PI }));
    gameState.boats.push(createBoat(DESTROYER, 3, 0xCD853F, team, 0.024, { x: 0, y: 0.3, z: 0.1 }, { x: rotation.x, y: rotation.y, z: rotation.z }));
    gameState.boats.push(createBoat(SUBMARINE, 3, 0xCD853F, team, 0.024, { x: 0, y: 0.3, z: 0.1 }, { x: rotation.x, y: rotation.y, z: rotation.z }));
    gameState.boats.push(createBoat(PATROL_BOAT, 2, 0xD2691E, team, 0.013, { x: 0, y: 0, z: -0.1 }, { x: rotation.x, y: rotation.y, z: rotation.z + Math.PI }));
}

async function loadTeamBoats(scene) {
    const promises = gameState.boats.map(boat =>
        loadSTLModel(boat.url, boat.color, boat.scale, boat.initPosition, boat.rotation, scene)
            .then(mesh => {
                boat.object = mesh;
            })
    );
    await Promise.all(promises);
}

/**
 * Creates a grid board with labels. 
 * Includes vertical height adjustments to ensure labels sit "up" from the surface.
 */
function createUniversalBoard(p1, p2, divisions, color1, color2, font, labelsX, labelsY, includeBorder = true) {
    const boardGroup = new THREE.Group();

    const dx = p2.x - p1.x;
    const dy = p2.y - p1.y;
    const dz = p2.z - p1.z;

    const stepX = dx / divisions;
    const stepY = dy / divisions;
    const stepZ = dz / divisions;

    const isVerticalBoard = Math.abs(dz) < 0.01;
    const isOpponentSide = ((p1.z + p2.z) / 2) < 0;

    // --- 1. OPTIONAL BLACK BORDER ---
    if (includeBorder) {
        const borderOffset = 1;
        const borderThickness = 0.05;
        const totalW = Math.abs(dx) + (borderOffset * 2);
        const totalH = isVerticalBoard ? Math.abs(dy) + (borderOffset * 2) : borderThickness;
        const totalD = isVerticalBoard ? borderThickness : Math.abs(dz) + (borderOffset * 2);

        const borderMesh = new THREE.Mesh(
            new THREE.BoxGeometry(totalW, totalH, totalD),
            new THREE.MeshStandardMaterial({ color: 0x000000 })
        );

        borderMesh.position.set((p1.x + p2.x) / 2, (p1.y + p2.y) / 2, (p1.z + p2.z) / 2);

        if (!isVerticalBoard) borderMesh.position.y -= 0.03; // Lower the board slightly
        else borderMesh.position.z += isOpponentSide ? 0.05 : -0.05;

        boardGroup.add(borderMesh);
    }

    // --- 2. GRID GEOMETRY ---
    const boxW = Math.abs(stepX) || 0.1;
    const boxH = Math.abs(stepY) || 0.1;
    const boxD = Math.abs(stepZ) || 0.1;
    const geometry = new THREE.BoxGeometry(boxW, boxH, boxD);

    for (let i = 0; i < divisions; i++) {
        for (let j = 0; j < divisions; j++) {
            const isEven = (i + j) % 2 === 0;
            const mesh = new THREE.Mesh(geometry, isEven ? new THREE.MeshStandardMaterial({ color: color1 }) : new THREE.MeshStandardMaterial({ color: color2 }));
            let x = p1.x + stepX * (i + 0.5);
            let y = dy !== 0 ? (dx === 0 ? p1.y + stepY * (i + 0.5) : p1.y + stepY * (j + 0.5)) : p1.y;
            let z = p1.z + (dz !== 0 ? stepZ * (j + 0.5) : 0);
            mesh.position.set(x, y, z);
            mesh.col = i + 1;
            mesh.row = j + 1;
            boardGroup.add(mesh);
        }
    }

    // --- 3. COORDINATE LABELS ---
    if (font) {
        const textMat = new THREE.MeshStandardMaterial({ color: 0xFFFFFF });
        const labelOffset = 0.5;
        const yNudge = 0.1; // Lifts horizontal labels "up" from the black surface

        const createLabel = (text, pos) => {
            const textGeo = new TextGeometry(text, { font, size: 0.4, height: 0.05 });
            textGeo.center();
            const textMesh = new THREE.Mesh(textGeo, textMat);

            // Apply yNudge if on horizontal board to prevent Z-fighting or sinking
            const finalPos = pos.clone();
            if (!isVerticalBoard) finalPos.y += yNudge;

            textMesh.position.copy(finalPos);

            if (isVerticalBoard) {
                textMesh.rotation.y = isOpponentSide ? 0 : Math.PI;
            } else {
                textMesh.rotation.x = -Math.PI / 2;
                if (isOpponentSide) textMesh.rotation.z = Math.PI;
            }
            boardGroup.add(textMesh);
        };

        // Letters A-J
        if (labelsX) {
            labelsX.forEach((label, i) => {
                let x = isVerticalBoard ? p2.x - stepX * (i + 0.5) : p1.x + stepX * (i + 0.5);
                // Position letters at the TOP of vertical board or FRONT of horizontal
                let y = isVerticalBoard ? Math.max(p1.y, p2.y) + labelOffset : p1.y;
                let z = isVerticalBoard ? -p1.z : (isOpponentSide ? Math.min(p1.z, p2.z) - labelOffset : Math.max(p1.z, p2.z) + labelOffset);
                createLabel(label, new THREE.Vector3(x, y, z));
            });
        }

        // Numbers 1-10
        if (labelsY) {
            labelsY.forEach((label, i) => {
                let x = isVerticalBoard ? isOpponentSide ? Math.min(p1.x, p2.x) - labelOffset : Math.max(p1.x, p2.x) + labelOffset : isOpponentSide ? Math.max(p1.x, p2.x) + labelOffset : Math.min(p1.x, p2.x) - labelOffset;
                let y = isVerticalBoard ? isOpponentSide ? p1.y + stepY * (i + 0.5) : p1.y + stepY * (i + 0.5) : p1.y;
                let z = isVerticalBoard ? -p1.z : isOpponentSide ? p1.z + stepZ * (i + 0.5) : p1.z + stepZ * (i + 0.5);
                createLabel(label, new THREE.Vector3(x, y, z));
            });
        }
    }

    return boardGroup;
}

function loadSTLModel(url, color, scale, position, rotation, scene) {
    return new Promise((resolve, reject) => {
        stlLoader.load(url, function (geometry) {
            const material = new THREE.MeshStandardMaterial({ color: color });
            const mesh = new THREE.Mesh(geometry, material);
            mesh.scale.set(scale, scale, scale);
            mesh.rotation.x = -Math.PI / 2; // Common adjustment for STL coordinates
            mesh.rotation.set(rotation.x - Math.PI / 2, rotation.y, rotation.z);
            mesh.position.set(position.x, position.y, position.z);
            scene.add(mesh);
            mesh.visible = false;
            resolve(mesh);
        },
            undefined,
            reject
        );
    });
}

function fillGameGrid() {
    for (let t = 0; t < 2; t++) {
        gameState.gameGrid.push([]);
        for (let i = 0; i < boardSize; i++) {
            gameState.gameGrid[t].push([]);
            for (let j = 0; j < boardSize; j++){
                gameState.gameGrid[t][i][j] = { hasBoat: false, isHit: empty, boat: null };
            }
        }
    }
}

async function initBoard(scene) {
    const font = await new Promise(resolve => textLoader.load('https://threejs.org/examples/fonts/helvetiker_regular.typeface.json', resolve));
    let boatBoard1 = createUniversalBoard(new THREE.Vector3(-5, 0, 11), new THREE.Vector3(5, 0, 1), boardDivisions, boatBoardLightColor, boatBoardDarkColor, font, letters, numbers);
    let boatBoard2 = createUniversalBoard(new THREE.Vector3(5, 0, -11), new THREE.Vector3(-5, 0, -1), boardDivisions, boatBoardLightColor, boatBoardDarkColor, font, letters, numbers);
    let hitBoard1 = createUniversalBoard(new THREE.Vector3(-5, 1, 0.05), new THREE.Vector3(5, 11, 0.05), boardDivisions, hitBoardLightColor, hitBoardDarkColor, font, letters, numbers);
    let hitBoard2 = createUniversalBoard(new THREE.Vector3(5, 1, -0.05), new THREE.Vector3(-5, 11, -0.05), boardDivisions, hitBoardLightColor, hitBoardDarkColor, font, letters, numbers);
    scene.add(boatBoard1);
    scene.add(boatBoard2);
    scene.add(hitBoard1);
    scene.add(hitBoard2);
    gameState.boardTiles.push(boatBoard2);
    gameState.boardTiles.push(boatBoard1);
    gameState.boardTiles.push(hitBoard1);
    gameState.boardTiles.push(hitBoard2);
    createTeamBoatsArray(TEAM1);
    createTeamBoatsArray(TEAM2);
    await loadTeamBoats(scene);
    await loadTeamBoats(scene);
    fillGameGrid();
    boatsLoaded = true;
}

export { initBoard, boatsLoaded };