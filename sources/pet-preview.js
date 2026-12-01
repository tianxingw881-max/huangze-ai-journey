const stage = document.querySelector('.pet-stage')
const video = stage.querySelector('video')
const status = document.querySelector('.pet-status')
let playback = 0

async function perform(button) {
    const request = ++playback
    video.src = button.dataset.clip
    video.setAttribute('aria-label', button.dataset.action)
    status.textContent = button.dataset.action
    try {
        await video.play()
    } catch {
        if (request === playback) status.textContent = '动作播放失败，可以再点一次。'
    }
}

for (const button of document.querySelectorAll('[data-clip]')) {
    button.addEventListener('click', () => perform(button))
}
