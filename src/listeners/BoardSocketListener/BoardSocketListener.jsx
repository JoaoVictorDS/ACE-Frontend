import { useEffect } from 'react'
import { useSocket } from '../../hooks/useSocket'
import { useQueryClient } from '@tanstack/react-query'
import { dispatchBoardChange } from './BoardChangeDispatcher'

export const BoardSocketListener = ({ boardId }) => {
    const queryClient = useQueryClient()

    const { socket } = useSocket()

    useEffect(() => {
        if (!socket || !boardId) {
            return
        }

        const handleConnect = () => {
            socket.emit('board:join', boardId)

            void queryClient.invalidateQueries({
                queryKey: ['board', boardId],
                exact: true
            })
        }

        const handleDomainChanged = (event) => {
            void dispatchBoardChange({
                queryClient,
                boardId,
                event
            }).catch(() => {
                void queryClient.invalidateQueries({
                    queryKey: ['board', boardId],
                    exact: true
                })
            })
        }

        socket.on('connect', handleConnect)
        socket.on('domain:changed', handleDomainChanged)

        if (socket.connected) {
            handleConnect()
        }

        return () => {
            socket.off('connect', handleConnect)
            socket.off('domain:changed', handleDomainChanged)

            if (socket.connected) {
                socket.emit('board:leave', boardId)
            }
        }
    }, [socket, boardId, queryClient])

    return null
}