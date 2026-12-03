
const EMPTY_OPERATORS = new Set(['is_empty', 'is_not_empty'])

const TEXT_COLUMN_TYPES = new Set(['TEXT', 'LONG_TEXT', 'FORMULA'])

const isEmptyValue = (value) => {
    if (value === null || value === undefined) return true

    if (Array.isArray(value) && value.length === 0) return true

    const normalizedValue = String(value).trim()

    return (
        normalizedValue === '' ||
        normalizedValue === 'null' ||
        normalizedValue === '[]'
    )
}

const normalizeText = (value) => String(value).trim().toLocaleLowerCase('pt-BR')

const normalizeDate = (value) => {
    if (isEmptyValue(value)) return null

    const date = new Date(value)

    if (Number.isNaN(date.getTime())) return null

    return date.toISOString().slice(0, 10)
}

const parseUserIds = (value) => {
    if (isEmptyValue(value)) return []

    return String(value)
        .split(',')
        .map((id) => Number(id.trim()))
        .filter((id) => Number.isSafeInteger(id) && id > 0)
}

const getItemValue = (item, columnId) => {
    return item.item_values?.find((itemValue) => Number(itemValue.column_id) === Number(columnId))?.value ?? ''
}

const matchesTextCondition = (itemValue, filterValue, operator) => {
    const currentValue = normalizeText(itemValue)
    const expectedValue = normalizeText(filterValue)

    switch (operator) {
        case 'equals':
            return currentValue === expectedValue

        case 'not_equals':
            return currentValue !== expectedValue

        case 'contains':
            return currentValue.includes(expectedValue)

        case 'not_contains':
            return !currentValue.includes(expectedValue)

        default:
            return false
    }
}

const matchesNumberCondition = (itemValue, filterValue, operator) => {
    const currentValue = Number(itemValue)
    const expectedValue = Number(filterValue)

    if (!Number.isFinite(currentValue) || !Number.isFinite(expectedValue)) {
        return false
    }

    switch (operator) {
        case 'equals':
            return currentValue === expectedValue

        case 'not_equals':
            return currentValue !== expectedValue

        case 'greater_than':
            return currentValue > expectedValue

        case 'less_than':
            return currentValue < expectedValue

        default:
            return false
    }
}

const matchesDateCondition = (itemValue, filterValue, operator) => {
    const currentDate = normalizeDate(itemValue)
    const expectedDate = normalizeDate(filterValue)

    if (!currentDate || !expectedDate) return false

    switch (operator) {
        case 'is':
            return currentDate === expectedDate

        case 'before':
            return currentDate < expectedDate

        case 'after':
            return currentDate > expectedDate

        default:
            return false
    }
}

const matchesUserCondition = (itemValue, filterValue, operator) => {
    const currentUserIds = parseUserIds(itemValue)
    const expectedUserId = Number(filterValue)

    if (!Number.isSafeInteger(expectedUserId) || expectedUserId <= 0) {
        return false
    }

    const containsUser = currentUserIds.includes(expectedUserId)

    switch (operator) {
        case 'contains':
            return containsUser

        case 'not_contains':
            return !containsUser

        default:
            return false
    }
}

const matchesFilterCondition = (item, column, condition) => {
    const itemValue = getItemValue(item, column.id)
    const { operator, value } = condition

    if (operator === 'is_empty') {
        return isEmptyValue(itemValue)
    }

    if (operator === 'is_not_empty') {
        return !isEmptyValue(itemValue)
    }

    if (isEmptyValue(itemValue) || isEmptyValue(value)) {
        return false
    }

    if (TEXT_COLUMN_TYPES.has(column.data_type)) {
        return matchesTextCondition(itemValue, value, operator)
    }

    switch (column.data_type) {
        case 'SELECT':
        case 'STATUS': {
            const matches = String(itemValue).trim() === String(value).trim()

            if (operator === 'is') return matches
            if (operator === 'is_not') return !matches

            return false
        }

        case 'NUMBER':
            return matchesNumberCondition(itemValue, value, operator)

        case 'DATE':
            return matchesDateCondition(itemValue, value, operator)

        case 'USER':
            return matchesUserCondition(itemValue, value, operator)

        default:
            return false
    }
}

export const applyBoardViewFilters = (board, filters) => {
    if (!board || !Array.isArray(board.sections)) {
        return board
    }

    if (filters?.version !== 1 || !Array.isArray(filters.conditions)) {
        return board
    }

    const columnsMap = new Map(
        (board.columns ?? []).map((column) => [Number(column.id), column])
    )

    const validConditions = filters.conditions
        .map((condition) => ({
            condition,
            column: columnsMap.get(Number(condition.column_id))
        }))
        .filter(({ column }) => column != null)

    if (validConditions.length === 0) {
        return board
    }

    const logic = filters.logic === 'OR' ? 'OR' : 'AND'

    return {
        ...board,
        sections: board.sections.map((section) => ({
            ...section,
            items: (section.items ?? []).filter((item) => {
                const results = validConditions.map(({ condition, column }) =>
                    matchesFilterCondition(item, column, condition)
                )

                return logic === 'OR'
                    ? results.some(Boolean)
                    : results.every(Boolean)
            })
        }))
    }
}

export const hasHiddenBoardItems = (board, displayedBoard) => {
    const getItemIds = (sourceBoard) => (sourceBoard?.sections ?? [])
        .flatMap((section) => (section.items ?? [])
            .filter((item) => !item.deleted_at)
            .map((item) => item.id))

    const originalIds = getItemIds(board)
    const displayedIds = getItemIds(displayedBoard)

    if (originalIds.length !== displayedIds.length) {
        return true
    }

    const displayedIdSet = new Set(displayedIds)

    return originalIds.some((id) => !displayedIdSet.has(id))
}
