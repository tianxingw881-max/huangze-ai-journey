import portfolio from '../../portfolio.json'

export default [
    { name: '作品手册', url: './guide.html', align: 'right' },
    ...portfolio.contacts.map((contact, index) => ({
        ...contact, align: index % 2 ? 'right' : 'left'
    }))
]
