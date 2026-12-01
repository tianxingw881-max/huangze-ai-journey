import * as THREE from 'three/webgpu'
import { InteractivePoints } from '../../InteractivePoints.js'

const constructionPhotos = [
    ['timber', '先把长木条和两只红凳摆到店门口。'],
    ['stools', '两只红凳搭成了临时工作台。'],
    ['measuring', '铺开木条，量好尺寸。'],
    ['bracing', '扶起长木条，开始加斜撑。'],
    ['frame', '加上横撑，树的轮廓立起来了。'],
    ['standing', '从侧面看看木架的形状。'],
    ['shop', '退后几步，看看它在店门口的样子。'],
    ['wrapped', '裹上透明薄膜，还看得清里面的木条。']
]

export function addChristmasTreeFrame(game) {
    const spawn = game.respawns.getByName('landing').position
    const group = new THREE.Group()
    group.name = '圣诞树施工木架'
    group.position.set(spawn.x + 3.75, 0, spawn.z - 0.45)
    group.rotation.y = 0.18
    game.scene.add(group)

    const boards = []
    const up = new THREE.Vector3(0, 1, 0)
    function plank(start, end, width, depth, color) {
        const offset = end.clone().sub(start)
        const matrix = new THREE.Matrix4().compose(
            start.clone().lerp(end, 0.5),
            new THREE.Quaternion().setFromUnitVectors(up, offset.clone().normalize()),
            new THREE.Vector3(width, offset.length(), depth)
        )
        boards.push({ matrix, color })
    }

    const height = 3.35
    const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]]
    function postPoint(index, y) {
        const halfWidth = THREE.MathUtils.lerp(0.88, 0.06, y / height)
        const [x, z] = corners[index]
        return new THREE.Vector3(x * halfWidth, y, z * halfWidth)
    }
    for (let i = 0; i < 4; i++) {
        const next = (i + 1) % 4
        plank(postPoint(i, 0), postPoint(i, height), 0.085, 0.07, '#e6be87')
        plank(postPoint(i, 0.55), postPoint(next, 0.55), 0.07, 0.055, '#bf915d')
        plank(postPoint(i, 0.55), postPoint(next, 1.87), 0.065, 0.055, '#d6aa70')
    }

    const vec = (x, y, z) => new THREE.Vector3(x, y, z)
    // One of the red work stools, with two loose battens beside the frame.
    plank(vec(-1.06, 0.38, 0.56), vec(-1.06, 0.47, 0.56), 0.44, 0.38, '#c23b32')
    for (const [x, z] of corners) {
        plank(vec(-1.06 + 0.20*x, 0, 0.56 + 0.17*z),
            vec(-1.06 + 0.15*x, 0.41, 0.56 + 0.12*z), 0.085, 0.08, '#aa302c')
    }
    for (const z of [1.02, 1.14]) {
        plank(vec(-0.95, 0.045, z), vec(0.78, 0.045, z + 0.04), 0.09, 0.065, '#dfb785')
    }

    const frame = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1),
        new THREE.MeshStandardMaterial({ roughness: 0.95 }), boards.length)
    boards.forEach(({ matrix, color }, i) => {
        frame.setMatrixAt(i, matrix)
        frame.setColorAt(i, new THREE.Color(color))
    })
    frame.castShadow = true
    frame.receiveShadow = true
    group.add(frame)
    group.updateMatrixWorld(true)

    const modal = game.modals.items.get('tree-construction')
    const photo = modal.element.querySelector('img')
    const caption = modal.element.querySelector('figcaption')
    const previous = modal.element.querySelector('[data-previous]')
    const next = modal.element.querySelector('[data-next]')
    let index = 0
    function showPhoto(i) {
        index = i
        const [file, description] = constructionPhotos[i]
        photo.alt = description
        photo.src = './journal/tree-' + file + '.webp'
        caption.textContent = (i + 1) + ' / ' + constructionPhotos.length + '　' + description
        previous.disabled = i === 0
        next.disabled = i === constructionPhotos.length - 1
    }
    previous.addEventListener('click', () => showPhoto(index - 1))
    next.addEventListener('click', () => showPhoto(index + 1))
    modal.events.on('open', () => showPhoto(0))
    const open = () => game.modals.open('tree-construction')

    // A solid pick volume makes the spaces between the thin battens tappable.
    const hit = new THREE.Mesh(new THREE.ConeGeometry(1.28, height, 4),
        new THREE.MeshBasicMaterial({ visible: false }))
    hit.position.y = height / 2
    hit.rotation.y = Math.PI / 4
    group.add(hit)
    hit.updateWorldMatrix(true, false)
    game.rayCursor.addIntersect({ active: true, shape: hit, onClick: open })
    const buttons = game.inputs.interactiveButtons
    game.interactivePoints.create(group.localToWorld(vec(-0.4, 0.9, 0.7)), '圣诞树施工照',
        InteractivePoints.ALIGN_RIGHT, InteractivePoints.STATE_CONCEALED, open,
        () => buttons.addItems(['interact']), () => buttons.removeItems(['interact']),
        () => buttons.removeItems(['interact']))
}
