import * as THREE from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {PointerLockControls} from 'three/addons/controls/PointerLockControls.js'
import RAPIER from '@dimforge/rapier3d-compat'

const renderer = new THREE.WebGLRenderer({antialias: true})
renderer.setSize(window.innerWidth, window.innerHeight)
renderer.shadowMap.enabled = true
document.body.appendChild(renderer.domElement)

const scene = new THREE.Scene()
scene.background = new THREE.Color(0xcfecf7)
scene.fog = new THREE.FogExp2(0x111122, 0.008)

const camera = new THREE.PerspectiveCamera(
    90,
    window.innerWidth / window.innerHeight,
    0.1,
    1000
)

const controls = new PointerLockControls(camera, renderer.domElement)
scene.add(controls.object)

document.addEventListener('click', () => controls.lock())

scene.add(new THREE.AmbientLight(0x404060, 10))

const dirLight = new THREE.DirectionalLight(0xffffff, 1.2)
dirLight.position.set(5, 10, 7)
dirLight.castShadow = true
scene.add(dirLight)

const fillLight = new THREE.PointLight(0xffaa66, 0.4)
scene.add(fillLight)

const keyState = {
    KeyW: false, KeyS: false,
    KeyA: false, KeyD: false,
}

document.addEventListener('keydown', e => {
    if (e.code in keyState) keyState[e.code] = true
})

document.addEventListener('keyup', e => {
    if (e.code in keyState) keyState[e.code] = false
})

let physicsWorld
let playerBody
let mixer

async function initPhysics() {

    await RAPIER.init()

    physicsWorld = new RAPIER.World({x: 0, y: -9.81, z: 0})

    const bodyDesc = RAPIER.RigidBodyDesc
        .dynamic()
        .setTranslation(1, 5, 15)

    playerBody = physicsWorld.createRigidBody(bodyDesc)

    playerBody.lockRotations(true, true)

    const colliderDesc =
        RAPIER.ColliderDesc.capsule(1, 0.2)

    physicsWorld.createCollider(colliderDesc, playerBody)
}


async function loadLevel() {

    const loader = new GLTFLoader()

    loader.load('/models/scene.gltf', (gltf) => {

        console.log(gltf)

        const model = gltf.scene
        model.scale.setScalar(1)
        model.rotation.y = Math.PI

        model.updateMatrixWorld(true)

        model.traverse(child => {

            if (!child.isMesh) return

            child.castShadow = true
            child.receiveShadow = true

            const geo = child.geometry.clone()
            geo.applyMatrix4(child.matrixWorld)

            const vertices = geo.attributes.position.array
            const indices = geo.index.array

            const collider =
                RAPIER.ColliderDesc.trimesh(vertices, indices)

            physicsWorld.createCollider(collider)
        })

        scene.add(model)

        if (gltf.animations.length) {
            mixer = new THREE.AnimationMixer(model)
            mixer.clipAction(gltf.animations[0]).play()
        }
    })
}

const tempVec = new THREE.Vector3()

function updatePlayer() {

    if (!controls.isLocked) return

    const velocity = playerBody.linvel()

    let move = new THREE.Vector3()

    if (keyState.KeyW) move.z += 1
    if (keyState.KeyS) move.z -= 1
    if (keyState.KeyA) move.x -= 1
    if (keyState.KeyD) move.x += 1

    move.normalize()

    const forward = tempVec.set(0, 0, -1)
        .applyQuaternion(camera.quaternion)

    const right = new THREE.Vector3(1, 0, 0)
        .applyQuaternion(camera.quaternion)

    const direction = new THREE.Vector3()
        .addScaledVector(forward, move.z)
        .addScaledVector(right, move.x)

    direction.normalize()

    const SPEED = 5

    playerBody.setLinvel({
        x: direction.x * SPEED,
        y: velocity.y,
        z: direction.z * SPEED
    }, true)
}

const clock = new THREE.Clock()

function animate() {

    requestAnimationFrame(animate)

    const delta = clock.getDelta()

    if (mixer) mixer.update(delta)

    updatePlayer()

    physicsWorld.step()

    const pos = playerBody.translation()

    controls.object.position.set(
        pos.x,
        pos.y,
        pos.z
    )

    fillLight.position.copy(controls.object.position)
    fillLight.position.y -= 1

    renderer.render(scene, camera)
}

async function start() {

    await initPhysics()
    await loadLevel()
    animate()

}

start()


window.addEventListener('resize', () => {

    camera.aspect = window.innerWidth / window.innerHeight
    camera.updateProjectionMatrix()
    renderer.setSize(window.innerWidth, window.innerHeight)

})