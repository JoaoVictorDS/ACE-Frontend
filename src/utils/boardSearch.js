
const STATUS_LABELS = Object.freeze({
    NOT_STARTED: 'Não iniciado',
    IN_PROGRESS: 'Em andamento',
    WAITING: 'Aguardando',
    BLOCKED: 'Bloqueado',
    COMPLETED: 'Concluído',
    CANCELED: 'Cancelado'
})

const normalizeSearchText = (value) => {
    return String(value ?? '')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLocaleLowerCase('pt-BR')
        .trim()
}

const getSearchableValues = (value) => {
    if (value === null || value === undefined) {
        return []
    }

    if (Array.isArray(value)) {
        return value.flatMap(getSearchableValues)
    }

    if (typeof value === 'object') {
        return Object.values(value).flatMap(getSearchableValues)
    }

    const text = String(value)

    const dateMatch = text.match(/^(\d{4})-(\d{2})-(\d{2})/)

    if (dateMatch) {
        const [, year, month, day] = dateMatch

        return [
            text,
            `${day}/${month}/${year}`
        ]
    }

    return [text]
}

const getUserSearchableValues = (value, usersById) => {
    if (value === null || value === undefined) {
        return []
    }

    const ids = (Array.isArray(value) ? value : String(value).split(','))
        .map(id => String(id).trim())
        .filter(Boolean)

    return ids.flatMap(id => {
        const user = usersById.get(id)

        if (!user) return []

        return [
            user.name,
            user.email
        ].filter(Boolean)
    })
}

const getStatusSearchableValues = (value) => {
    const status = String(value ?? '').trim()

    return [
        status,
        STATUS_LABELS[status]
    ].filter(Boolean)
}

const createUsersMap = (users) => {
    return new Map(
        users.map(member => {
            const user = member.user ?? member
            const userId = member.user_id ?? user.id

            return [String(userId), user]
        })
    )
}

export const applyBoardSearch = (board, searchTerm, users = []) => {
    if (!board || !Array.isArray(board.sections)) {
        return board
    }

    const normalizedSearch = normalizeSearchText(searchTerm)

    if (!normalizedSearch) {
        return board
    }

    const searchTerms = normalizedSearch.split(/\s+/)
    const usersById = createUsersMap(users)

    const visibleColumns = (board.columns ?? [])
        .filter(column => !column.deleted_at)

    return {
        ...board,

        sections: board.sections
            .map(section => {
                const matchingItems = (section.items ?? []).filter(item => {
                    const searchableValues = [item.title ?? '']

                    const itemValuesByColumnId = new Map(
                        (item.item_values ?? []).map(itemValue => [
                            Number(itemValue.column_id),
                            itemValue.value
                        ])
                    )

                    for (const column of visibleColumns) {
                        const columnId = Number(column.id)

                        if (!itemValuesByColumnId.has(columnId)) {
                            continue
                        }

                        const value = itemValuesByColumnId.get(columnId)

                        if (column.data_type === 'USER') {
                            searchableValues.push(...getUserSearchableValues(value, usersById))

                            continue
                        }

                        if (column.data_type === 'STATUS') {
                            searchableValues.push(...getStatusSearchableValues(value))

                            continue
                        }

                        searchableValues.push(...getSearchableValues(value))
                    }

                    const searchableText = normalizeSearchText(searchableValues.join(' '))

                    return searchTerms.every(term => searchableText.includes(term))
                })

                return {
                    ...section,
                    items: matchingItems
                }
            })
            .filter(section => section.items.length > 0)
    }
}
