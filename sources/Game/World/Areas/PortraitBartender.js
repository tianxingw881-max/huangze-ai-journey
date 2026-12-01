import * as THREE from 'three/webgpu'
import { color, mix, positionWorld, texture, vec4 } from 'three/tsl'

const width = 320, height = 724
const unit = 3.75 / height
const grip = { x: 164, y: 249 }

function canvas(w, h) {
    const el = document.createElement('canvas')
    el.width = w
    el.height = h
    return el
}

function portraitMaterial(image, lighting) {
    const map = new THREE.CanvasTexture(image)
    map.colorSpace = THREE.SRGBColorSpace
    const ink = texture(map)
    const material = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false })
    material.colorNode = vec4(ink.rgb.mul(lighting), ink.a)
    material.maskShadowNode = ink.a.greaterThan(0.45)
    material.shadowSide = THREE.DoubleSide
    return material
}

// Trace the porcelain outline in the original serving pose. Fingers stay in front of the metal.
const cup = new Path2D('M139 227 Q156 223 187 227 L184 250 Q181 257 173 261 L171 267 L156 267 L154 262 Q148 258 143 251 Z')

function shakerArt() {
    const art = canvas(72, 94)
    const pen = art.getContext('2d')
    const silver = pen.createLinearGradient(10, 0, 63, 0)
    for (const [offset, value] of [[0,'#596e78'],[0.16,'#cad9db'],[0.33,'#fff8e6'],
        [0.51,'#b2c0c1'],[0.74,'#738991'],[0.91,'#e0e6df'],[1,'#647b83']]) {
        silver.addColorStop(offset, value)
    }
    pen.fillStyle = silver
    pen.strokeStyle = '#617178'
    pen.lineWidth = 1.2
    const silhouette = new Path2D('M18 11 Q36 7 50 11 L51 21 Q59 24 61 36 L55 79 Q54 86 48 87 L24 87 Q19 86 18 81 L11 36 Q13 25 20 22 Z')
    pen.fill(silhouette)
    pen.stroke(silhouette)
    for (const [y,rx] of [[12,16],[22,15],[36,25],[81,17]]) {
        pen.beginPath()
        pen.ellipse(36,y,rx,2,0,0,Math.PI)
        pen.stroke()
    }
    return art
}

export function addPortraitBartender(game, bar, glass) {
    const actor = new THREE.Group()
    actor.name = '荒泽 · 桌宠原画'
    actor.position.set(0.32, 2.10, 0.55)
    bar.add(actor)

    // Keep the studio detail, but illuminate every layer with the same island light.
    const daylight = game.lighting.colorUniform.mul(game.lighting.intensityUniform.sqrt()).min(1.35)
    const counterFill = color('#ffdbbc')
    const aboveRim = positionWorld.y.smoothstep(1.25, 2.1)
    const lighting = mix(counterFill, daylight, 0.72).mul(aboveRim.mul(0.18).add(0.82))

    new THREE.ImageLoader().load('./projects/companion/bartender.webp', image => {
        const body = canvas(width, height)
        const pen = body.getContext('2d')
        pen.drawImage(image, 0, 0)
        pen.save()
        pen.clip(cup)
        pen.drawImage(image, 145, 270, 39, 21, 137, 223, 53, 47)
        pen.restore()

        const geometry = new THREE.PlaneGeometry(width*unit, height*unit, 24, 56)
        geometry.translate((width/2-grip.x)*unit, (grip.y-height/2)*unit, 0)
        const portrait = new THREE.Mesh(geometry, portraitMaterial(body, lighting))
        portrait.castShadow = true
        actor.add(portrait)

        const fingers = canvas(118, 66)
        const fp = fingers.getContext('2d')
        fp.translate(-105,-224)
        fp.clip(new Path2D('M112 254 Q116 245 128 241 Q134 228 139 233 L144 248 Q153 252 154 257 L156 263 Q152 274 138 280 Q124 285 116 277 Z M184 237 Q189 229 195 238 Q209 245 214 254 Q219 269 207 278 Q195 287 180 278 L169 269 L172 260 L179 254 Z'))
        fp.drawImage(image,0,0)
        fp.globalCompositeOperation = 'destination-out'
        fp.fill(cup)
        const handLayer = new THREE.Mesh(new THREE.PlaneGeometry(118*unit,66*unit),portraitMaterial(fingers, lighting))
        handLayer.renderOrder = 2
        actor.add(handLayer)

        const shaker = new THREE.Mesh(new THREE.PlaneGeometry(72*unit,94*unit),portraitMaterial(shakerArt(), lighting))
        // Grip is 61 pixels down the shaker illustration.
        shaker.geometry.translate(0,14*unit,0)
        shaker.renderOrder = 1
        actor.add(shaker)

        const liquid = new THREE.MeshBasicNodeMaterial()
        liquid.colorNode = color('#f9ad89').mul(lighting)
        const stream = new THREE.Mesh(new THREE.CylinderGeometry(0.014,0.019,1,8), liquid)
        stream.visible = false
        bar.add(stream)
        const spout = new THREE.Vector3(), direction = new THREE.Vector3()
        const up = new THREE.Vector3(0,1,0)
        const cameraRotation = new THREE.Quaternion()
        const parentRotation = new THREE.Quaternion()
        bar.getWorldQuaternion(parentRotation).invert()

        const positions = geometry.attributes.position
        const original = positions.array.slice()
        const weights = []
        const drape = []
        const lean = []
        for (let i=0; i<positions.count; i++) {
            const y = grip.y - positions.getY(i)/unit
            lean.push(1 - THREE.MathUtils.smoothstep(y,177,226))
            drape.push(THREE.MathUtils.smoothstep(y,300,505))
            weights.push(THREE.MathUtils.smoothstep(y,177,226) * (1-THREE.MathUtils.smoothstep(y,290,490)))
        }
        const reduce = matchMedia('(prefers-reduced-motion: reduce)')
        const pose = () => {
            if (game.view.focusPoint.position.distanceToSquared(bar.position) > 40*40) return
            game.view.camera.getWorldQuaternion(cameraRotation)
            actor.quaternion.copy(parentRotation).multiply(cameraRotation)
            // The face stays square to the viewer while the lower robe hangs behind the counter.
            const pitch = Math.asin(THREE.MathUtils.clamp(game.view.camera.matrixWorld.elements[9], -1, 1))
            const vertical = Math.cos(pitch) * 0.79
            const depth = Math.sin(pitch) * 0.79
            const t = reduce.matches ? 0 : game.ticker.elapsed % 5.8
            const shake = Math.sin(t*13) * THREE.MathUtils.smoothstep(t,0,0.38)
                * (1-THREE.MathUtils.smoothstep(t,2.3,2.8))
            const pour = THREE.MathUtils.smoothstep(t,2.8,3.7)*(1-THREE.MathUtils.smoothstep(t,4.7,5.7))
            actor.rotateZ(-0.025*pour + 0.004*shake)
            const dx = (7*shake+57*pour)*unit
            const dy = (4*shake-12*pour)*unit
            for (let i=0; i<positions.count; i++) {
                const y = original[3*i+1]
                positions.setXYZ(i, original[3*i]+weights[i]*dx+lean[i]*pour*38*unit,
                    y*(1+drape[i]*(vertical-1))+weights[i]*dy, y*drape[i]*depth)
            }
            positions.needsUpdate = true
            shaker.position.set(dx,dy,0.025)
            shaker.rotation.z = -0.11*shake-1.90*pour
            handLayer.position.set(dx,(grip.y-257)*unit+dy,0.032)
            stream.visible = pour > 0.98
            if (stream.visible) {
                // Convert the illustrated lip to the same coordinate space as the 3D glass.
                spout.set(0,49*unit,0)
                shaker.localToWorld(spout)
                bar.worldToLocal(spout)
                direction.copy(spout).sub(glass)
                stream.position.copy(glass).lerp(spout,0.5)
                stream.scale.y = direction.length()
                stream.quaternion.setFromUnitVectors(up,direction.normalize())
            }
        }
        pose()
        game.ticker.events.on('tick', pose, 10)
    })
}
