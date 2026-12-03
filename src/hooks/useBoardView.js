
import { useMutation } from '@tanstack/react-query'
import { createBoardView, updateBoardView, deleteBoardView, moveBoardView } from '../services/boardViewService'

export const useCreateBoardView = () => {
    const createBoardViewMutation = useMutation({
        mutationFn: createBoardView
    })

    return {
        createBoardView: createBoardViewMutation.mutateAsync,
        creatingBoardView: createBoardViewMutation.isPending,
        createBoardViewError: createBoardViewMutation.error,
        resetCreateBoardView: createBoardViewMutation.reset
    }
}

export const useUpdateBoardView = () => {
    const updateBoardViewMutation = useMutation({
        mutationFn: updateBoardView
    })

    return {
        updateBoardView: updateBoardViewMutation.mutateAsync,
        updatingBoardView: updateBoardViewMutation.isPending,
        updateBoardViewError: updateBoardViewMutation.error,
        resetUpdateBoardView: updateBoardViewMutation.reset
    }
}

export const useDeleteBoardView = () => {
    const deleteBoardViewMutation = useMutation({
        mutationFn: deleteBoardView
    })

    return {
        deleteBoardView: deleteBoardViewMutation.mutateAsync,
        deletingBoardView: deleteBoardViewMutation.isPending,
        deleteBoardViewError: deleteBoardViewMutation.error,
        resetDeleteBoardView: deleteBoardViewMutation.reset
    }
}

export const useMoveBoardView = () => {
    const moveBoardViewMutation = useMutation({
        mutationFn: moveBoardView
    })

    return {
        moveBoardView: moveBoardViewMutation.mutateAsync,
        movingBoardView: moveBoardViewMutation.isPending,
        moveBoardViewError: moveBoardViewMutation.error,
        resetMoveBoardView: moveBoardViewMutation.reset
    }
}
