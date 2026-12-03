export const API_ENDPOINTS = {
    AUTH: {
        LOGIN: '/v1/auth/login',
        REFRESH: '/v1/auth/refresh',
        LOGOUT: '/v1/auth/logout',
    },

    USERS: {
        LIST: '/v1/users',
        PROFILE: '/v1/users/me',
        UPDATE: '/v1/users/me',
        UPDATE_PASSWORD: '/v1/users/me/password',
        GET: (userId) => `/v1/users/${userId}`,

        NOTIFICATION_SETTINGS: {
            GET: 'v1/users/me/notification-settings',
            UPDATE: 'v1/users/me/notification-settings'
        },

        ADMIN: {
            CREATE: '/v1/users',
            UPDATE: (userId) => `/v1/users/${userId}`,
            DELETE: (userId) => `/v1/users/${userId}`,
            REACTIVATE: (userId) => `/v1/users/${userId}/reactivate`
        }
    },

    AVAILABILITY: {
        LIST: '/v1/availability',
        UPDATE_STATUS: '/v1/availability/me/status',
        UPSERT_NOTES: '/v1/availability/me/notes',

        ADMIN: {
            GET_DAY: (userId) => `/v1/availability/${userId}/days`,
            GET_MONTH: (userId) => `/v1/availability/${userId}/months`,
            UPDATE_STATUS: (userId) => `/v1/availability/${userId}/status`,
            UPSERT_NOTES: (userId) => `/v1/availability/${userId}/days/notes`,
            UPDATE_PERIODS: (userId) => `/v1/availability/${userId}/days/periods`,
            LOGS: '/v1/availability/logs'
        }
    },

    WORKSPACES: {
        LIST: '/v1/workspaces',
        CREATE: '/v1/workspaces',
        GET: (workspaceId) => `/v1/workspaces/${workspaceId}`,
        UPDATE: (workspaceId) => `/v1/workspaces/${workspaceId}`,
        DELETE: (workspaceId) => `/v1/workspaces/${workspaceId}`,
        MOVE: (workspaceId) => `/v1/workspaces/${workspaceId}/move`,
        LOGS: (workspaceId) => `/v1/workspaces/${workspaceId}/logs`,
        BOARDS: (workspaceId) => `/v1/workspaces/${workspaceId}/boards`,
    },

    WORKSPACE_MEMBERS: {
        GET: (workspaceId) => `/v1/workspaces/${workspaceId}/members`,
        UPSERT: (workspaceId) => `/v1/workspaces/${workspaceId}/members`,
        REMOVE: (workspaceId, memberId) => `/v1/workspaces/${workspaceId}/members/${memberId}`,
    },

    BOARDS: {
        GET: (boardId) => `/v1/boards/${boardId}`,
        CREATE: (workspaceId) => `/v1/workspaces/${workspaceId}/boards`
    },

    BOARD_VIEWS: {
        CREATE: (boardId) => `/v1/boards/${boardId}/views`,
        UPDATE: (viewId) => `/v1/board-views/${viewId}`,
        DELETE: (viewId) => `/v1/board-views/${viewId}`,
        MOVE: (viewId) => `/v1/board-views/${viewId}/move`
    },

    SECTIONS: {
        CREATE: (boardId) => `/v1/boards/${boardId}/sections`,
        UPDATE: (sectionId) => `/v1/sections/${sectionId}`,
        MOVE: (sectionId) => `/v1/sections/${sectionId}/move`,
        DELETE: (sectionId) => `/v1/sections/${sectionId}`
    },

    COLUMNS: {
        GET: (boardId) => `/v1/boards/${boardId}/columns`,
        CREATE: (boardId) => `/v1/boards/${boardId}/columns`,
        UPDATE: (columnId) => `/v1/columns/${columnId}`,
        MOVE: (columnId) => `/v1/columns/${columnId}/move`,
        DELETE: (columnId) => `/v1/columns/${columnId}`,
        UPDATE_RESTRICTIONS: (columnId) => `/v1/columns/${columnId}/restrictions`
    },

    BOARD_MEMBERS: {
        GET: (boardId) => `/v1/boards/${boardId}/members`,
        UPDATE_PREFERENCES: (boardId) => `/v1/boards/${boardId}/preferences`,
        UPSERT: (boardId) => `/v1/boards/${boardId}/members`,
        REMOVE: (boardId, memberId) => `/v1/boards/${boardId}/members/${memberId}`,
    },

    ITEM: {
        UPDATE: (itemId) => `/v1/items/${itemId}`,
        CREATE: (sectionId) => `/v1/sections/${sectionId}/items`,
        DELETE: (itemId) => `/v1/items/${itemId}`,
        MOVE: (itemId) => `/v1/items/${itemId}/move`,
    },

    ITEM_VALUES: {
        UPSERT: (itemId, columnId) => `/v1/items/${itemId}/columns/${columnId}/values`
    },

    ITEM_UPDATES: {
        GET: (itemId) => `/v1/items/${itemId}/updates`,
        CREATE: (itemId) => `/v1/items/${itemId}/updates`,
        UPDATE: (itemUpdateId) => `/v1/item-updates/${itemUpdateId}`,
        DELETE: (itemUpdateId) => `/v1/item-updates/${itemUpdateId}`
    },

    COMMENTS: {
        GET: (itemId) => `/v1/items/${itemId}/comments`,
        CREATE: (itemId) => `/v1/items/${itemId}/comments`,
        UPDATE: (commentId) => `/v1/comments/${commentId}`,
        DELETE: (commentId) => `/v1/comments/${commentId}`,
    },

    NOTIFICATIONS: {
        GET: '/v1/notifications',
        MARK_ALL_AS_READ: '/v1/notifications/read',
        MARK_AS_READ: (notificationId) => `/v1/notifications/${notificationId}/read`,
        MARK_AS_UNREAD: (notificationId) => `/v1/notifications/${notificationId}/unread`,
    }

}