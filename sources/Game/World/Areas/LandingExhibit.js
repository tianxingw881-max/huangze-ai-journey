import * as THREE from 'three/webgpu'
import { InteractivePoints } from '../../InteractivePoints.js'
import profile from '../../../../portfolio.json'

export function addLandingExhibit(game) {
    const spawn = game.respawns.getByName('landing').position
    const board = new THREE.Group()
    board.name = '荒泽的个人展厅'
    board.position.set(spawn.x + 1.25, 0, spawn.z - 4.0)
    board.rotation.y = Math.PI / 4
    game.scene.add(board)

    const timber = new THREE.MeshStandardMaterial({ color: '#744333', roughness: 0.9 })
    const box = (width, height, depth, x, y) => {
        const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), timber)
        mesh.position.set(x, y, 0)
        mesh.castShadow = true
        board.add(mesh)
    }
    box(4.5, 2.65, 0.19, 0, 2.1)
    for (const x of [-1.72, 1.72]) box(0.16, 1.5, 0.17, x, 0.65)

    const canvas = document.createElement('canvas')
    canvas.width = 960
    canvas.height = 550
    const ctx = canvas.getContext('2d')
    ctx.fillStyle = '#f1e4cf'
    ctx.fillRect(0, 0, 960, 550)
    ctx.fillStyle = '#492921'
    ctx.font = 'bold 64px "Songti SC", serif'
    ctx.fillText(profile.name, 37, 85, 890)
    const texture = new THREE.CanvasTexture(canvas)
    texture.colorSpace = THREE.SRGBColorSpace
    const face = new THREE.Mesh(new THREE.PlaneGeometry(4.37, 2.52), new THREE.MeshBasicMaterial({ map: texture }))
    face.position.set(0, 2.1, 0.101)
    board.add(face)

    const prints = profile.projects.filter(project => project.images?.length).slice(0, 4)
    const slot = 894 / Math.max(1, prints.length)
    prints.forEach((project, index) => {
        const picture = new Image()
        const x = 34 + index * slot
        ctx.font = '26px "PingFang SC", sans-serif'
        ctx.fillText(project.title, x, 495, slot - 12)
        picture.onload = () => {
            const width = slot - 14
            const height = 316
            const scale = Math.max(width / picture.width, height / picture.height)
            const sw = width / scale, sh = height / scale
            ctx.drawImage(picture, (picture.width - sw) / 2, (picture.height - sh) / 2, sw, sh, x, 135, width, height)
            texture.needsUpdate = true
        }
        picture.src = './projects/images/' + (project.gallery?.[0]?.src || project.images[0])
    })

    const enter = () => { window.location.href = './#works' }
    board.updateMatrixWorld(true)
    game.rayCursor.addIntersect({ active: true, shape: face, onClick: enter })
    const position = board.localToWorld(new THREE.Vector3(0, 1, 1.2))
    const buttons = game.inputs.interactiveButtons
    game.interactivePoints.create(position, '看我的作品', InteractivePoints.ALIGN_RIGHT,
        InteractivePoints.STATE_CONCEALED, enter,
        () => buttons.addItems(['interact']), () => buttons.removeItems(['interact']),
        () => buttons.removeItems(['interact']))
}

// Keep each original rigid body so the name tiles still react to the car.
export function letterTheLanding(references) {
    const letters = '荒泽的AI岛·作品集'
    const sorted = [...references].sort((a, b) => a.position.x - b.position.x)
    const wood = new THREE.MeshStandardMaterial({ color: '#744333', roughness: 0.85 })
    sorted.forEach((reference, index) => {
        const item = reference.userData.object
        const half = item.physical.colliders[0].halfExtents()
        const model = item.visual.object3D
        model.traverse(child => {
            if (child.isMesh) child.material = new THREE.MeshBasicMaterial({ visible: false })
        })
        const canvas = document.createElement('canvas')
        canvas.width = Math.round(256 * half.x / half.y)
        canvas.height = 256
        const ctx = canvas.getContext('2d')
        ctx.fillStyle = index < 2 ? '#743a31' : '#e4d4be'
        ctx.fillRect(0, 0, canvas.width, canvas.height)
        ctx.fillStyle = index < 2 ? '#fff6db' : '#462923'
        ctx.font = 'bold 173px "Songti SC", Georgia, serif'
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.fillText(letters[index] || '', canvas.width / 2, 134, canvas.width * 0.87)
        const texture = new THREE.CanvasTexture(canvas)
        texture.colorSpace = THREE.SRGBColorSpace
        const front = new THREE.MeshBasicMaterial({ map: texture })
        const tile = new THREE.Mesh(new THREE.BoxGeometry(half.x * 1.94, half.y * 2, half.z * 2),
            [wood, wood, wood, wood, front, wood])
        tile.castShadow = true
        model.add(tile)
    })
}
