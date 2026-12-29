import { io } from 'socket.io-client'
import { STORAGE_KEYS } from './constants/storageKeys'
import { refreshToken, isCurrentSession } from './services/api'

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL

const URL = import.meta.env.VITE_NODE_ENV === 'production'
    ? undefined
    : SOCKET_URL

const RECONNECT_DELAY = 5000

let handshakeToken = null
let connectionRequested = false
let connectionVersion = 0
let reconnectTimer = null

const socket = io(URL, {
    autoConnect: false,

    auth: (callback) => {
        handshakeToken = localStorage.getItem(STORAGE_KEYS.ACCESS_TOKEN)

        callback({
            token: handshakeToken
        })
    }
})

function isConnectionCurrent(version, token) {
    return (
        connectionRequested &&
        connectionVersion === version &&
        isCurrentSession(token)
    )
}

function scheduleReconnect(version, token) {
    if (!isConnectionCurrent(version, token) || reconnectTimer !== null) {
        return
    }

    reconnectTimer = setTimeout(() => {
        reconnectTimer = null

        if (isConnectionCurrent(version, token) && !socket.active) {
            socket.connect()
        }
    }, RECONNECT_DELAY)
}

socket.on('connect_error', async (error) => {
    if (socket.active || !connectionRequested) {
        return
    }

    const failedToken = handshakeToken
    const version = connectionVersion

    if (!isConnectionCurrent(version, failedToken)) {
        return
    }

    if (error.data?.code === 'INTERNAL_ERROR') {
        scheduleReconnect(version, failedToken)
        return
    }

    if (error.data?.code !== 'TOKEN_EXPIRED') {
        return
    }

    try {
        const token = await refreshToken(failedToken)

        if (token && isConnectionCurrent(version, token) && !socket.active) {
            socket.connect()
        }
    } catch (error) {
        const isTemporaryFailure = !error.response || error.response.status >= 500

        if (isTemporaryFailure) {
            scheduleReconnect(version, failedToken)
        }
    }
})

export const connectSocket = () => {
    const token = localStorage.getItem(STORAGE_KEYS.ACCESS_TOKEN)

    if (!isCurrentSession(token)) return

    connectionRequested = true

    if (socket.disconnected && !socket.active) {
        socket.connect()
    }
}

export const disconnectSocket = () => {
    connectionRequested = false
    connectionVersion++

    clearTimeout(reconnectTimer)
    reconnectTimer = null

    socket.disconnect()
}

export const getSocket = () => socket