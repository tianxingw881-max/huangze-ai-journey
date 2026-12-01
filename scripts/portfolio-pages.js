import { readFileSync } from 'node:fs'

const configUrl = new URL('../portfolio.json', import.meta.url)
const htmlEscapes = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }
const escape = value => String(value ?? '').replace(/[&<>"']/g, character => htmlEscapes[character])

function links(items) {
    return items.map(item => `<a href="${escape(item.url)}" rel="noreferrer">${escape(item.name)}</a>`).join(' ')
}

function skillDetails(project) {
    if (!project.download) return ''
    const samples = project.gallery.map(sample => {
        const path = `./projects/images/${escape(sample.src)}`
        return `<figure><a href="${path}"><img loading="lazy" src="${path}" alt="${escape(sample.title)}，查看大图"></a><figcaption>${escape(sample.title)}</figcaption></figure>`
    }).join('')
    return `<p class="skill-example"><strong>试试这句</strong><br>${escape(project.example)}</p>
        <p class="skill-links"><a href="./projects/skills/${escape(project.download)}" download>下载 Skill（ZIP）</a>
        ${project.repository ? links([{ name: 'GitHub 仓库', url: project.repository }]) : ''}</p>
        <details><summary>看单张作品（${project.gallery.length}）</summary><div class="skill-gallery">${samples}</div></details>`
}

function macDownload(project) {
    if (!project?.macDownload) return ''
    const directory = process.env.PORTFOLIO_APP_DOWNLOAD_BASE || './projects/apps'
    return `<a class="journal-link" href="${escape(directory)}/${escape(project.macDownload)}" download>下载荒泽桌宠（Mac · Apple 芯片，257 MB）</a>`
}

function projectCard(project) {
    const images = project.images?.length ? project.images : ['island.webp']
    const cover = `./projects/images/${escape(images[0])}`
    const media = project.video
        ? `<video controls playsinline preload="none" poster="${cover}" aria-label="${escape(project.videoLabel || project.title)}" width="720" height="405"><source src="./projects/clips/${escape(project.video)}" type="video/webm"></video>`
        : `<img src="${cover}" alt="${escape(project.title)}封面" width="720" height="405">`
    return `<article id="${escape(project.id)}">
        ${media}
        <div><small>${escape(project.category)}</small><h2>${escape(project.title)}</h2>
        <p>${escape(project.description)}</p>${project.url ? links([{ name: '查看项目', url: project.url }]) : ''}
        ${macDownload(project)}
        ${skillDetails(project)}
        ${images.length > 1 ? '<details><summary>更多图片</summary>' + images.slice(1).map(image => `<img loading="lazy" src="./projects/images/${escape(image)}" alt="${escape(project.title)}项目图片">`).join('') + '</details>' : ''}</div></article>`
}

function exhibit(project) {
    const image = project.images?.[0] || 'island.webp'
    return `<a class="work-card" href="./guide.html#${escape(project.id)}">
        <img src="./projects/images/${escape(image)}" width="480" height="300" alt="">
        <strong>${escape(project.title)}</strong><small>${escape(project.category)}</small></a>`
}

function note(entry) {
    const photo = entry.photo ? `<img src="./projects/images/${escape(entry.photo)}" alt="${escape(entry.alt || entry.title)}" loading="lazy">` : ''
    const link = entry.project ? `<a href="./guide.html#${escape(entry.project)}">${escape(entry.link)}</a>` : ''
    return `<article>${photo}<h3>${escape(entry.title)}</h3><p>${escape(entry.text)}</p>${link}</article>`
}

export function portfolioPages() {
    return {
        name: 'personal-portfolio-pages',
        transformIndexHtml: {
            order: 'pre',
            handler(html) {
                const profile = JSON.parse(readFileSync(configUrl, 'utf8'))
                const fields = {
                    COMPANION: `<button class="site-pet" type="button" aria-label="和桌宠荒泽互动" lang="zh-CN">
                        <img src="./projects/companion/rest.webp" width="286" height="253" alt="">
                        <span class="site-pet-hint" aria-hidden="true">点点荒泽</span>
                    </button><script type="module" src="./site-pet.js"></script>`,
                    PET_DOWNLOAD: macDownload(profile.projects.find(project => project.id === 'huangze-pet')),
                    NAME: escape(profile.name), ROLE: escape(profile.role), BIO: escape(profile.bio),
                    EXHIBITS: profile.projects.map(exhibit).join(''), NOTES: (profile.notes || []).map(note).join(''),
                    CONTACTS: links(profile.contacts), PROJECTS: profile.projects.map(projectCard).join('\n')
                }
                return html.replace(/@@(COMPANION|PET_DOWNLOAD|NAME|ROLE|BIO|CONTACTS|PROJECTS|EXHIBITS|NOTES)@@/g, (_, name) => fields[name])
            }
        }
    }
}
