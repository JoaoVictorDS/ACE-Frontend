import { syncVisibleColumns, syncColumnUpdate } from './syncHandlers/columnSyncHandlers'
import { syncItemUpdates, syncComments } from './syncHandlers/activitySyncHandlers'
import { syncBoardViews } from './syncHandlers/boardViewSyncHandlers'

export const BOARD_CHANGE_SYNC_REGISTRY = {
    COLUMN: {
        MOVE: syncVisibleColumns,
        DELETE: syncVisibleColumns,
        UPDATE: syncColumnUpdate
    },

    COLUMN_RESTRICTION: {
        UPDATE: syncVisibleColumns
    },

    ITEM_UPDATE: {
        CREATE: syncItemUpdates,
        UPDATE: syncItemUpdates,
        DELETE: syncItemUpdates
    },

    COMMENT: {
        CREATE: syncComments,
        UPDATE: syncComments,
        DELETE: syncComments
    },

    BOARD_VIEW: {
        CREATE: syncBoardViews,
        UPDATE: syncBoardViews,
        DELETE: syncBoardViews,
        MOVE: syncBoardViews
    }
}