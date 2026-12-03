
import api from './api'
import { API_ENDPOINTS } from '../constants/apiEndpoints'

export const createBoardView = async ({ boardId, data = {} }) => {
    const response = await api.post(API_ENDPOINTS.BOARD_VIEWS.CREATE(boardId), data)

    return response.data
}

export const updateBoardView = async ({ viewId, data = {} }) => {
    const response = await api.patch(API_ENDPOINTS.BOARD_VIEWS.UPDATE(viewId), data)

    return response.data
}

export const deleteBoardView = async (viewId) => {
    const response = await api.delete(API_ENDPOINTS.BOARD_VIEWS.DELETE(viewId))

    return response.data
}

export const moveBoardView = async ({ viewId, newOrder }) => {
    const response = await api.patch(API_ENDPOINTS.BOARD_VIEWS.MOVE(viewId), {
        new_order: newOrder
    })

    return response.data
}
