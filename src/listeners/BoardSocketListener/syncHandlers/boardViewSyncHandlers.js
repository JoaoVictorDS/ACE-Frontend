export const syncBoardViews = ({ queryClient, boardId }) => {
    return queryClient.invalidateQueries({
        queryKey: ['board', boardId],
        exact: true
    })
}
