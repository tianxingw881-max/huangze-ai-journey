import './site-pet.css'

const pet = document.querySelector('.site-pet')
const sprite = pet.querySelector('img')
const hint = pet.querySelector('.site-pet-hint')
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)')
const directory = new URL('./', sprite.src)
const actions = [
    { clip: 'smile', label: '探头偷笑', duration: 1417 },
    { clip: 'tea', label: '请你喝茶', duration: 4500 },
    { clip: 'greet', label: '作揖问好', duration: 3500 }
]
let nextAction = 0
let sequence = 0
let timer
let drag
let suppressClick = false
const positionKey = 'huangze-pet-position'

// Fractions of the available travel keep the pet on screen after a resize.
function place(x, y) {
    pet.style.left = x * 100 + '%'
    pet.style.top = y * 100 + '%'
    pet.style.right = 'auto'
    pet.style.bottom = 'auto'
    pet.style.transform = `translate(${-100 * x}%, ${-100 * y}%)`
    pet.classList.toggle('hint-below', y < 0.15)
}

try {
    const saved = JSON.parse(sessionStorage.getItem(positionKey))
    if (Array.isArray(saved) && saved.length === 2 && saved.every(n => Number.isFinite(n) && n >= 0 && n <= 1)) {
        place(...saved)
    }
} catch { /* Positioning still works when browser storage is unavailable. */ }

pet.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0 || drag) return
    const rect = pet.getBoundingClientRect()
    drag = {
        id: event.pointerId, startX: event.clientX, startY: event.clientY,
        offsetX: event.clientX - rect.left, offsetY: event.clientY - rect.top
    }
    suppressClick = false
    pet.setPointerCapture(event.pointerId)
})

pet.addEventListener('pointermove', event => {
    if (event.pointerId !== drag?.id) return
    if (!drag.position && Math.hypot(event.clientX - drag.startX, event.clientY - drag.startY) < 6) return
    const rect = pet.getBoundingClientRect()
    const spaceX = Math.max(1, document.documentElement.clientWidth - rect.width)
    const spaceY = Math.max(1, document.documentElement.clientHeight - rect.height)
    const x = Math.min(1, Math.max(0, (event.clientX - drag.offsetX) / spaceX))
    const y = Math.min(1, Math.max(0, (event.clientY - drag.offsetY) / spaceY))
    drag.position = [x, y]
    pet.dataset.dragging = ''
    place(x, y)
})

function finishDrag(event) {
    if (event.pointerId !== drag?.id) return
    if (drag.position) {
        suppressClick = true
        try {
            sessionStorage.setItem(positionKey, JSON.stringify(drag.position))
        } catch { /* The current page retains its position. */ }
    }
    delete pet.dataset.dragging
    drag = undefined
}

pet.addEventListener('pointerup', finishDrag)
pet.addEventListener('pointercancel', finishDrag)
pet.addEventListener('lostpointercapture', finishDrag)

function rest() {
    sequence++
    clearTimeout(timer)
    delete pet.dataset.playing
    sprite.src = new URL(reducedMotion.matches ? 'rest.webp' : 'idle.webp', directory)
    hint.textContent = '点点荒泽'
}

pet.addEventListener('click', async event => {
    if (suppressClick && event.detail > 0) return
    const request = ++sequence
    const action = actions[nextAction]
    nextAction = (nextAction + 1) % actions.length
    clearTimeout(timer)
    const frame = new Image()
    frame.src = new URL(action.clip + '.webp', directory)
    try {
        await frame.decode()
    } catch {
        if (request === sequence) rest()
        return
    }
    if (request !== sequence) return
    sprite.src = frame.src
    hint.textContent = action.label
    pet.dataset.playing = ''
    timer = setTimeout(rest, action.duration)
})

reducedMotion.addEventListener('change', rest)
rest()
