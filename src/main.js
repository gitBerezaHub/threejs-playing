import * as THREE from 'three'
import {OrbitControls, GLTFLoader} from "three/addons";


const renderer = new THREE.WebGLRenderer({
    antialias: true
})

renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))

renderer.setSize(window.innerWidth, window.innerHeight)

renderer.shadowMap.enabled = true

document.body.appendChild(renderer.domElement)

const scene = new THREE.Scene()
scene.background = new THREE.Color(0x202025)

const camera = new THREE.PerspectiveCamera(
    75,
    window.innerWidth / window.innerHeight,
    0.1,
    1000
)

camera.position.z = 7

const controls = new OrbitControls(camera, renderer.domElement)

controls.target.set(0, 0, 0)
controls.update()
controls.enableDamping = true

const light = new THREE.DirectionalLight(0xffffff, 1)
light.position.set(5, 5, 5)
light.castShadow = true
scene.add(light)

const ambientLight = new THREE.AmbientLight(0xffffff, 0.3)
scene.add(ambientLight)

const pointLight = new THREE.PointLight(0xffffff, 2)
pointLight.position.set(-5, 3, 5)
scene.add(pointLight)

const hemiLight = new THREE.HemisphereLight(0xffffff, 0x080820, 0.5)
scene.add(hemiLight)

const geometry = new THREE.BoxGeometry()
const materialStandard = new THREE.MeshStandardMaterial({
    color: 0x44aa88,
    metalness: 0.5,
    roughness: 0.5
})

const cube = new THREE.Mesh(geometry, materialStandard)
cube.castShadow = true
cube.receiveShadow = true
cube.position.x = 2
scene.add(cube)

const planeGeometry = new THREE.PlaneGeometry(10, 10)
const planeMaterial = new THREE.MeshStandardMaterial({
    color: 0x999999
})
const plane = new THREE.Mesh(planeGeometry, planeMaterial)
plane.rotation.x = -Math.PI / 2
plane.position.y = -1.5
plane.receiveShadow = true
scene.add(plane)

const loader = new GLTFLoader();

loader.load(
    'public/models/ToyCar.glb',
    function(gltf) {
        const model = gltf.scene;
        const scaleLevel = 70
        model.position.x = -2
        model.scale.set(scaleLevel, scaleLevel, scaleLevel)

        model.traverse((child) => {
            if (child.isMesh) {
                child.castShadow = true
                child.receiveShadow = true
            }
        })

        scene.add(model);
    },
    function(xhr) {
        console.log((xhr.loaded / xhr.total * 100) + '% loaded');
    },
    function(error) {
        console.log('An error happened: ', error);
    }
);


const raycaster = new THREE.Raycaster()

const mouse = new THREE.Vector2()

let isHovered = false

const clock = new THREE.Clock()

function animate() {
    requestAnimationFrame(animate)

    const delta = clock.getDelta()

    cube.rotation.x += delta
    cube.rotation.y += delta

    controls.update()

    raycaster.setFromCamera(mouse, camera)

    const intersects = raycaster.intersectObjects([cube])
    if (intersects.length > 0) {
        if (!isHovered) {
            cube.material.color.set(0xff0000)
            document.body.style.cursor = "pointer"
            isHovered = true
        }
    } else {
        if (isHovered) {
            cube.material.color.set(0x44aa88)
            document.body.style.cursor = "default"
            isHovered = false
        }
    }

    renderer.render(scene, camera)
}

animate()

window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight
    camera.updateProjectionMatrix()

    renderer.setSize(window.innerWidth, window.innerHeight)
    renderer.setPixelRatio(window.devicePixelRatio)
})

window.addEventListener('mousemove', (event) => {
    mouse.x = (event.clientX / window.innerWidth) * 2 - 1
    mouse.y = -(event.clientY / window.innerHeight) * 2 + 1
})