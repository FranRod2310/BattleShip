import { addLightToScene, resizeWindow, initBoardSetup, setDefaultZoomSettings, fullBoardrotation } from './Setup.js';
import { gameState, PointLight, DirectionalLight, camera, controls, scene, renderer, container } from './Constants.js';
import { setupEventHandlers } from './EventHandlers.js';
function setupScene() {
    camera.position.set(0, 15, 16);
    controls.target.set(0, 0, 0);
    controls.update();
    setDefaultZoomSettings(controls);

    addLightToScene(8, 14, -16, DirectionalLight, scene, 0.5);
    addLightToScene(8, 14, 16, DirectionalLight, scene, 0.5);
    //addLightToScene(0, 4, 1, PointLight, scene,2);
    fullBoardrotation();
    setupEventHandlers(camera, renderer, container);

    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setClearColor(0xC2C2C2);// Set background color to white
    renderer.shadowMap.enabled = true;
    document.body.appendChild(renderer.domElement);
    initBoardSetup(scene, gameState.turn);
}

setupScene();

function animate() {
    requestAnimationFrame(animate);
    renderer.render(scene, camera);
    
}

animate();