import axios from 'axios'
import { API_ENDPOINTS } from '../constants/apiEndpoints'
import { STORAGE_KEYS } from '../constants/storageKeys'

const api = axios.create({
    baseURL: import.meta.env.VITE_API_URL,
    withCredentials: true,
    headers: { 'Content-Type': 'application/json' },
})

const authApi = axios.create({
    baseURL: import.meta.env.VITE_API_URL,
    withCredentials: true,
    headers: { 'Content-Type': 'application/json' },
})

let refreshPromise = null
let logoutPromise = null

function getAccessToken() {
    return localStorage.getItem(STORAGE_KEYS.ACCESS_TOKEN)
}

function getSessionId(token) {
    if (!token) return null

    try {
        const payload = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')))

        return payload.sid ?? null
    } catch {
        return null
    }
}

function isSameSession(firstToken, secondToken) {
    const sessionId = getSessionId(firstToken)

    return !!sessionId && sessionId === getSessionId(secondToken)
}

export function isCurrentSession(token) {
    return !logoutPromise && isSameSession(token, getAccessToken())
}

function withAuthLock(callback) {
    if (!navigator.locks) {
        return callback()
    }

    return navigator.locks.request('token-refresh', callback)
}

async function performRefresh(tokenBeforeRefresh) {
    if (!refreshPromise) {
        refreshPromise = (async () => {
            try {
                const response = await authApi.post(API_ENDPOINTS.AUTH.REFRESH)

                const { token } = response.data
                const currentToken = getAccessToken()

                if (currentToken !== tokenBeforeRefresh || !isSameSession(tokenBeforeRefresh, token)) {
                    return null
                }

                localStorage.setItem(STORAGE_KEYS.ACCESS_TOKEN, token)

                return token

            } catch (err) {
                if (err.response?.status === 401 && getAccessToken() === tokenBeforeRefresh) {
                    localStorage.removeItem(STORAGE_KEYS.ACCESS_TOKEN)
                    window.dispatchEvent(new Event('auth:session-expired'))
                }

                throw err

            } finally {
                refreshPromise = null
            }
        })()
    }

    return refreshPromise
}

export async function refreshToken(failedToken) {
    if (!failedToken || logoutPromise) return null

    return withAuthLock(async () => {
        if (logoutPromise) return null

        const currentToken = getAccessToken()

        if (!isSameSession(failedToken, currentToken)) {
            return null
        }

        if (currentToken !== failedToken) {
            return currentToken
        }

        return performRefresh(currentToken)
    })
}

export function logoutSession() {
    if (!logoutPromise) {
        const tokenBeforeLogout = getAccessToken()

        logoutPromise = withAuthLock(async () => {
            if (refreshPromise) {
                await refreshPromise.catch(() => { })
            }

            const currentToken = getAccessToken()

            if (currentToken && !isSameSession(tokenBeforeLogout, currentToken)) {
                throw new axios.CanceledError('A sessão foi alterada')
            }

            await authApi.post(API_ENDPOINTS.AUTH.LOGOUT)

            const tokenAfterLogout = getAccessToken()

            if (tokenAfterLogout && !isSameSession(tokenBeforeLogout, tokenAfterLogout)) {
                throw new axios.CanceledError('A sessão foi alterada')
            }

            localStorage.removeItem(STORAGE_KEYS.ACCESS_TOKEN)

        }).finally(() => {
            logoutPromise = null
        })
    }

    return logoutPromise
}

api.interceptors.response.use(
    (response) => response,

    async (error) => {
        const originalRequest = error.config

        const isAuthRoute =
            originalRequest?.url === API_ENDPOINTS.AUTH.LOGIN ||
            originalRequest?.url === API_ENDPOINTS.AUTH.REFRESH ||
            originalRequest?.url === API_ENDPOINTS.AUTH.LOGOUT

        if (!originalRequest || error.response?.status !== 401 || originalRequest._retry || isAuthRoute) {
            return Promise.reject(error)
        }

        const authorization = originalRequest.headers?.get('Authorization')

        const failedToken = typeof authorization === 'string' && authorization.startsWith('Bearer ')
            ? authorization.slice(7)
            : null

        if (!failedToken) {
            return Promise.reject(error)
        }

        originalRequest._retry = true
        originalRequest._sessionId = getSessionId(failedToken)

        const token = await refreshToken(failedToken)

        if (!token || logoutPromise) {
            return Promise.reject(error)
        }

        return api(originalRequest)
    }
)

api.interceptors.request.use((config) => {
    const token = getAccessToken()

    if (config._retry && (!token || logoutPromise || getSessionId(token) !== config._sessionId)) {
        throw new axios.CanceledError('A sessão foi alterada')
    }

    if (token) {
        config.headers.set('Authorization', `Bearer ${token}`)
    } else {
        config.headers.delete('Authorization')
    }

    return config

}, (error) => Promise.reject(error))

export default api