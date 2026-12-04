export const createColumn = (board, event) => {
    const newColumn = {
        ...event.resource.column,
        restrictions: event.resource.column.restrictions ?? []
    }

    const alreadyExists = board.columns.some(column => column.id === newColumn.id)

    if (alreadyExists) {
        return board
    }

    return {
        ...board,
        columns: [...board.columns, newColumn]
    }
}