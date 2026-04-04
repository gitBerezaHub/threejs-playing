import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { PointerLockControls } from 'three/addons/controls/PointerLockControls.js';

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x111122);
scene.fog = new THREE.FogExp2(0x111122, 0.008);

const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);

const controls = new PointerLockControls(camera, renderer.domElement);
scene.add(controls.object);

const minHeight = 0.45

controls.object.position.set(0, minHeight, 1.5);

document.addEventListener('click', () => {
    controls.lock();
});

const dirLight = new THREE.DirectionalLight(0xffffff, 1.2);
dirLight.position.set(5, 10, 7);
dirLight.castShadow = true;
dirLight.receiveShadow = true;
scene.add(dirLight);

const ambientLight = new THREE.AmbientLight(0x404060, 0.6);
scene.add(ambientLight);

const backLight = new THREE.PointLight(0x8866ff, 0.5);
backLight.position.set(-3, 5, -5);
scene.add(backLight);

const fillLight = new THREE.PointLight(0xffaa66, 0.4);
fillLight.position.set(0, -2, 0);
scene.add(fillLight);

const world = new THREE.Group();
scene.add(world);

let mixer
const clock = new THREE.Clock()
const loader = new GLTFLoader();
loader.load('/models/scene.gltf',
    (gltf) => {
        const model = gltf.scene;
        model.scale.set(0.05, 0.05, 0.05);
        model.rotation.y = Math.PI;
        model.position.set(0, 0, 0);

        model.traverse((child) => {
            if (child.isMesh) {
                child.castShadow = true;
                child.receiveShadow = true;
            }
        });

        world.add(model);

        if (gltf.animations.length) {
            mixer = new THREE.AnimationMixer(gltf.scene)

            const action = mixer.clipAction(gltf.animations[0])
            action.play()
        }
    }
);

const keyState = {
    KeyW: false, KeyS: false,
    KeyA: false, KeyD: false,
    Space: false, ShiftLeft: false
};

document.addEventListener('keydown', (e) => {
    if (keyState.hasOwnProperty(e.code)) keyState[e.code] = true;
});
document.addEventListener('keyup', (e) => {
    if (keyState.hasOwnProperty(e.code)) keyState[e.code] = false;
});

const moveSpeed = 0.5;
const lookSpeed = 0.002;

let previousTime = performance.now();

function animate() {
    const now = performance.now();
    let delta = Math.min(0.033, (now - previousTime) / 1000);
    previousTime = now;

    if (mixer) mixer.update(delta)

    if (controls.isLocked) {
        const actualMove = new THREE.Vector3(0, 0, 0);

        if (keyState.KeyW) actualMove.z += 1;
        if (keyState.KeyS) actualMove.z -= 1;
        if (keyState.KeyA) actualMove.x -= 1;
        if (keyState.KeyD) actualMove.x += 1;
        if (keyState.Space) actualMove.y += 1;
        if (keyState.ShiftLeft) actualMove.y -= 1;

        actualMove.normalize();

        const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
        const right = new THREE.Vector3(1, 0, 0).applyQuaternion(camera.quaternion);
        const up = new THREE.Vector3(0, 1, 0);

        let moveDelta = new THREE.Vector3(0, 0, 0);
        moveDelta.addScaledVector(forward, actualMove.z);
        moveDelta.addScaledVector(right, actualMove.x);
        moveDelta.addScaledVector(up, actualMove.y);

        moveDelta.multiplyScalar(moveSpeed * delta);
        controls.object.position.add(moveDelta);
    }

    fillLight.position.copy(controls.object.position);
    fillLight.position.y -= 1;

    renderer.render(scene, camera);
    requestAnimationFrame(animate);
}

animate();

window.addEventListener('resize', onWindowResize, false);
function onWindowResize() {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
}
