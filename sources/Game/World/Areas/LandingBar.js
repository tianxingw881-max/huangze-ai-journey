import { addPortraitBartender } from './PortraitBartender.js'
import * as THREE from 'three/webgpu'
import { attribute, color, normalWorld, vec4 } from 'three/tsl'
import { MeshDefaultMaterial } from '../../Materials/MeshDefaultMaterial.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

// Batch the painted pieces into one mesh per moving part.
function paintedPart(build) {
    const pieces = []
    function add(geometry, color, x, y, z, tilt = 0) {
        const piece = geometry.index ? geometry.toNonIndexed() : geometry
        piece.rotateZ(tilt).translate(x, y, z)
        const rgb = new THREE.Color(color)
        const colors = new Float32Array(piece.attributes.position.count * 3)
        for (let i = 0; i < colors.length; i += 3) rgb.toArray(colors, i)
        piece.setAttribute('color', new THREE.BufferAttribute(colors, 3))
        pieces.push(piece)
    }
    const oval = (color, x, y, z, rx, ry, rz, tilt = 0) =>
        add(new THREE.SphereGeometry(1, 16, 12).scale(rx, ry, rz), color, x, y, z, tilt)
    const cylinder = (color, x, y, z, top, bottom, height, tilt = 0) =>
        add(new THREE.CylinderGeometry(top, bottom, height, 24), color, x, y, z, tilt)
    build({ add, oval, cylinder })
    const paint = attribute('color', 'vec3')
    const material = new MeshDefaultMaterial({ colorNode: paint, hasWater: false, hasLightBounce: false })
    // Warm counter light keeps the painted face and apron legible after sunset.
    const litPaint = paint.mul(color('#ffdfbc')).mul(normalWorld.y.mul(0.12).add(0.30))
    material.outputNode = vec4(material.outputNode.rgb.add(litPaint), 1)
    const part = new THREE.Mesh(mergeGeometries(pieces), material)
    part.castShadow = part.receiveShadow = true
    return part
}

// A bevelled half-ring with a working space inside and two finished end caps.
function halfRing(outer, inner, height, bevel) {
    const profile = new THREE.Shape()
    profile.absarc(0, 0, outer, 0, Math.PI, false)
    profile.lineTo(-inner, 0)
    profile.absarc(0, 0, inner, Math.PI, 0, true)
    profile.closePath()
    return new THREE.ExtrudeGeometry(profile, {
        depth: height, curveSegments: 20, bevelEnabled: true,
        bevelSegments: 3, bevelSize: bevel, bevelThickness: bevel
    }).rotateX(Math.PI / 2)
}

export function addLandingBar(game) {
    const spawn = game.respawns.getByName('landing').position
    const bar = new THREE.Group()
    bar.name = '荒泽的半圆吧台'
    bar.position.set(spawn.x + 7.55, 0, spawn.z - 0.40)
    bar.rotation.y = 0.58
    game.scene.add(bar)
    const body = game.physics.world.createRigidBody(game.RAPIER.RigidBodyDesc.fixed()
        .setTranslation(bar.position.x, 0.63, bar.position.z))
    game.physics.world.createCollider(game.RAPIER.ColliderDesc.cylinder(0.63, 1.77)
        .setCollisionGroups(game.physics.categories.object), body)

    const gold = '#e5ad4d', wood = '#9a5339', teal = '#286c69'
    bar.add(paintedPart(({ add, oval, cylinder }) => {
        cylinder('#976b48', 0, 0.10, 0, 2.09, 2.16, 0.20)
        add(halfRing(1.79, 1.23, 0.88, 0.04), teal, 0, 1.12, 0)
        add(halfRing(1.83, 1.21, 0.08, 0.02), '#cc924e', 0, 0.32, 0)
        for (let i = 1; i < 18; i++) {
            const a = Math.PI * i / 18
            cylinder('#48938a', 1.79*Math.cos(a), 0.71, 1.79*Math.sin(a), 0.028, 0.028, 0.68)
        }
        add(halfRing(1.91, 1.12, 0.13, 0.045), wood, 0, 1.25, 0)
        add(halfRing(1.90, 1.13, 0.05, 0.035), '#eec08a', 0, 1.31, 0)

        // Peach blossom inlay on the curved apron.
        for (let i = 0; i < 5; i++) {
            const a = i * 2 * Math.PI / 5
            oval('#efb8a2', 0.12*Math.sin(a), 0.76+0.12*Math.cos(a), 1.83,
                0.085, 0.125, 0.034, -a)
        }
        oval(gold, 0, 0.76, 1.86, 0.065, 0.065, 0.035)
        // Bottles on one end, and a stemmed peach cocktail with an orange peel.
        for (const [x,z,c,h] of [[-1.52,0.16,'#437e56',0.32],[-1.4,0.42,'#c9693c',0.25]]) {
            cylinder(c,x,1.36+h/2,z,0.10,0.12,h)
            cylinder(c,x,1.40+h,z,0.045,0.095,0.11)
            cylinder(gold,x,1.49+h,z,0.048,0.048,0.075)
            cylinder('#f9deb0',x,1.45,z,0.12,0.12,0.08)
        }
        cylinder('#f6d3a3', 1.03,1.37,0.86,0.11,0.14,0.035)
        cylinder('#f2cd9d', 1.03,1.46,0.86,0.035,0.04,0.17)
        cylinder('#f19a85', 1.03,1.61,0.86,0.20,0.06,0.19)
        oval('#db6677',1.03,1.71,0.86,0.17,0.012,0.17)
        oval('#ffa93d',1.19,1.75,0.86,0.045,0.10,0.035,-0.45)
    }))

    addPortraitBartender(game, bar, new THREE.Vector3(1.03, 1.71, 0.86))
}
