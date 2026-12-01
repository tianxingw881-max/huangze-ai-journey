import portfolio from '../../portfolio.json'

const entries = portfolio.projects.length ? portfolio.projects : [{
    id: 'about', title: portfolio.name, category: portfolio.role, images: ['island.webp']
}]

export default entries.map(project => ({
    title: project.title,
    titleSmall: project.title,
    attributes: { role: project.category },
    distinctions: [],
    url: project.url || './guide.html#' + encodeURIComponent(project.id),
    linkLabel: project.url ? undefined : '作品手册',
    images: project.images?.length ? project.images : ['island.webp']
}))
