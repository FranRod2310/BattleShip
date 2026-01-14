import * as THREE from 'https://esm.sh/three@0.160.0';
import { initBoard } from './InitBoard.js';
import { TEAM1, PointLight, DirectionalLight, camera, gameState, controls, lights,
    cameraEyeDefaultT1, cameraEyeDefaultT2, errorToleranceCameraDefaultView, zoomMaxDistance,
    zoomMinDistance, zoomSpeed } from './Constants.js';

function initBoardSetup(scene, firstTurn) {
    initBoard(scene, firstTurn);
}

function addLightToScene(x, y, z, type, scene, intensity) {
    let light;
    switch (type) {
        case PointLight : light =  new THREE.PointLight(0xFFFFFF); break;
        case DirectionalLight : light = new THREE.DirectionalLight(0xFFFFFF); break;
        default : light = new THREE.PointLight(0xFFFFFF);
    };
    light.intensity = intensity;
    light.position.set(x, y, z);
    light.castShadow = true;
    light.shadow.mapSize.width = 512; // Shadow map size
    light.shadow.mapSize.height = 512;
    light.shadow.camera.near = 0.5;
    light.shadow.camera.far = 50;
    lights.push(light);
    scene.add(light);
}

// Camera position
function resizeWindow(camera, renderer, container) {
    // Update camera
    camera.aspect = container.clientWidth / container.clientHeight;
    camera.updateProjectionMatrix();

    // Update renderer
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
};

function setDefaultZoomSettings(controls) {
    controls.zoomSpeed = zoomSpeed;
    // optional limits
    controls.minDistance = zoomMinDistance;
    controls.maxDistance = zoomMaxDistance;
}

function setZoomLimits(controls, minDistance, maxDistance) {
    controls.minDistance = minDistance;
    controls.maxDistance = maxDistance;
}

function fullBoardrotation() {
    resetCameraView(3000, true);
}

function switchTurnRotation() {
    resetCameraView();
}

/**
 * Resets the camera to a default position with a smooth animation
 */
function resetCameraView(duration = 1500, fullRotation = false) {
    let targetPos = (gameState.turn === TEAM1) ? cameraEyeDefaultT1 : cameraEyeDefaultT2;
    
    // 1. Capture Start & End Polar States
    const startAngle = Math.atan2(camera.position.x, camera.position.z);
    const startRadius = Math.sqrt(camera.position.x ** 2 + camera.position.z ** 2);
    const startHeight = camera.position.y;

    const targetAngle = Math.atan2(targetPos.x, targetPos.z);
    const targetRadius = Math.sqrt(targetPos.x ** 2 + targetPos.z ** 2);
    const targetHeight = targetPos.y;

    // 2. SHORT-PATH LOGIC: Prevent the camera from doing extra spins
    let angleDiff;
    if (fullRotation)
        angleDiff = 2 * Math.PI;
    else{
        angleDiff = targetAngle - startAngle;
        if (angleDiff > Math.PI) angleDiff -= Math.PI * 2;
        if (angleDiff < -Math.PI) angleDiff += Math.PI * 2;
    }

    // 3. Epsilon Check (Simplified)
    const distance = camera.position.distanceTo(targetPos);
    if (distance < errorToleranceCameraDefaultView && !fullRotation) {
        camera.position.copy(targetPos);
        controls.update();
        return;
    }

    const startTime = performance.now();

    function update(currentTime) {
        const elapsed = currentTime - startTime;
        const progress = Math.min(elapsed / duration, 1);

        const ease = progress < 0.5 
            ? 2 * progress * progress 
            : 1 - Math.pow(-2 * progress + 2, 2) / 2;

        // Apply Short Path Angle
        const currentAngle = startAngle + (angleDiff * ease);
        const currentRadius = startRadius + (targetRadius - startRadius) * ease;
        const currentHeight = startHeight + (targetHeight - startHeight) * ease;

        camera.position.x = currentRadius * Math.sin(currentAngle);
        camera.position.z = currentRadius * Math.cos(currentAngle);
        camera.position.y = currentHeight;

        camera.lookAt(0, 0, 0);
        controls.update();

        if (progress < 1) {
            requestAnimationFrame(update);
        } else {
            controls.enabled = true;
        }
    }

    controls.enabled = false;
    requestAnimationFrame(update);
}

function cameraNotOnDefaultView() {
    let targetPos = (gameState.turn === TEAM1) ? cameraEyeDefaultT1 : cameraEyeDefaultT2;
    const distance = camera.position.distanceTo(targetPos);
    return distance >= errorToleranceCameraDefaultView;
}

export { addLightToScene, resizeWindow, initBoardSetup, setDefaultZoomSettings, 
    setZoomLimits, fullBoardrotation, switchTurnRotation, resetCameraView, cameraNotOnDefaultView };