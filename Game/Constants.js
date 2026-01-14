import { STLLoader } from 'https://esm.sh/three@0.160.0/examples/jsm/loaders/STLLoader.js';
import { FontLoader } from 'https://esm.sh/three@0.160.0/examples/jsm/loaders/FontLoader.js';
import * as THREE from 'https://esm.sh/three@0.160.0';
import { OrbitControls } from 'https://esm.sh/three@0.160.0/examples/jsm/controls/OrbitControls.js';

// DOM Elements
const gridBoard = document.getElementById('grid-board');
const sectorDisplay = document.getElementById('coord-display');
const resetCameraButton = document.getElementById('resetViewButton');
const fireButton = document.getElementById('fireButton');
const confirmButton = document.getElementById('confirmButton');
const nextButton = document.getElementById('nextButton');
const eliminateButton = document.getElementById('eliminateButton');
const backToHomeButton = document.getElementById('backButton');
const container = document.getElementById('gameContainer');
const canvas = document.getElementById('gameCanvas');
const switchTurnOverlay = document.getElementById('turn-overlay');
const switchTurnMessage = document.getElementById('turn-message');
const readyButton = document.getElementById('ready-button');
const gameOverOverlay = document.getElementById('gameover-overlay');
const gameOverWinnerNameElement = document.getElementById('winner-name');
const gameOverRestartButton = document.getElementById('restart-button');
const gameOverHomeButton = document.getElementById('menu-button');
const ownBoatSunkAlertBox = document.getElementById('sunk-notification');
const ownBoatSunkNameDisplay = document.getElementById('sunk-boat-name');
const enemyBoatSunkAlertBox = document.getElementById('success-notification');
const enemyBoatSunkNameDisplay = document.getElementById('success-boat-name');

// Game Constants
const player1 = "Player 1";
const player2 = "Player 2";
const TEAM1 = 0;
const TEAM2 = 1;
const NUMTEAMS = 2;
const NUMBOATS = 5;
const DESTROYER = "Destroyer";
const SUBMARINE = "Submarine";
const PATROL_BOAT = "Patrol Boat";
const BATTLESHIP = "Battleship";
const CARRIER = "Carrier";
const boardSize = 10;
const boardDivisions = 10;
const letters = ["A", "B", "C", "D", "E", "F", "G", "H", "I", "J"];
const numbers = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "10"];
const HORIZONTAL = "HORIZONTAL";
const VERTICAL = "VERTICAL";
const gameStateConstants = {
  PLACING_BOATS: 'PLACING_BOATS',
  IN_GAME: 'IN_GAME',
  GAME_OVER: 'GAME_OVER'
};
const gameState = {
  turn: TEAM1,
  boats: [],
  gameGrid: [],
  boardTiles: [],
  currentState: gameStateConstants.PLACING_BOATS
};

const empty = 0;
const miss = 1;
const hit = 2;

// Board Colors
const hitBoardHitColor = 0xFF3D00; // Dark Red
const hitBoardMissColor = 0xFFFFFF; // Light Red
const hitBoardLightColor = 0x039BE5; // Red
const hitBoardDarkColor = 0x0D47A1; // Dark Red
const boatBoardLightColor = 0x039BE5; // Gray
const boatBoardDarkColor = 0x0D47A1; // Dark Gray
const letterColor = 0xFFFFFF;

// loaders
const stlLoader = new STLLoader();
const textLoader = new FontLoader();

// scene
const renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true });
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
const cameraEyeDefaultT1 = new THREE.Vector3(0, 15, 16);
const cameraEyeDefaultT2 = new THREE.Vector3(0, 15, -16);
const errorToleranceCameraDefaultView = 2.05;
const controls = new OrbitControls(camera, renderer.domElement);
const zoomMaxDistance = 25;
const zoomMinDistance = 10;
const zoomSpeed = 0.7;
const PointLight = "PointLight";
const DirectionalLight = "DirectionalLight";
const lights = [];

const delay = (ms) => new Promise(resolve => setTimeout(resolve, ms));


export { TEAM1, TEAM2, DESTROYER, SUBMARINE, PATROL_BOAT, 
  BATTLESHIP, CARRIER, boardSize, boardDivisions, hitBoardLightColor,
  hitBoardDarkColor, boatBoardLightColor, boatBoardDarkColor, letters,
  numbers, letterColor, gridBoard, fireButton, HORIZONTAL, VERTICAL,
  container, canvas, renderer, scene, camera, controls, PointLight,
  DirectionalLight, stlLoader, textLoader, gameState, NUMBOATS, NUMTEAMS, 
  lights, confirmButton, nextButton, sectorDisplay, backToHomeButton,
  resetCameraButton, cameraEyeDefaultT1, cameraEyeDefaultT2, errorToleranceCameraDefaultView,
  empty, miss, hit, hitBoardHitColor, hitBoardMissColor, delay, switchTurnOverlay, switchTurnMessage,
  readyButton, gameStateConstants, gameOverOverlay, gameOverWinnerNameElement, gameOverRestartButton,
  gameOverHomeButton, player1, player2, ownBoatSunkAlertBox, ownBoatSunkNameDisplay,
  enemyBoatSunkAlertBox, enemyBoatSunkNameDisplay, zoomMaxDistance, zoomMinDistance, 
  zoomSpeed, eliminateButton };