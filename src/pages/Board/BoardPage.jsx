import { useEffect, useMemo, useRef, useState } from 'react'
import { useParams } from 'react-router-dom'
import { useBoard } from '../../hooks/useBoard'
import { useUpdateItemTitle, useCreateItem, useDeleteItem, useMoveItem } from '../../hooks/useItem'
import { useUpsertItemValue } from '../../hooks/useItemValue'
import { useBoardMembers, useUpdateBoardMemberPreferences } from '../../hooks/useBoardMember'
import { useUser } from '../../hooks/useUser'
import { useCreateSection, useUpdateSectionName, useMoveSection, useDeleteSection } from '../../hooks/useSection'
import { useCreateColumn, useDeleteColumn, useMoveColumn, useUpdateColumn, useUpdateColumnRestrictions } from '../../hooks/useColumn'
import { useCreateBoardView, useUpdateBoardView, useMoveBoardView, useDeleteBoardView } from '../../hooks/useBoardView'
import { useToast } from '../../hooks/useToast'
import { BoardSocketListener } from '../../listeners/BoardSocketListener/BoardSocketListener'
import { LoadingScreen } from '../../components/LoadingScreen/LoadingScreen'
import { AlertCircle, Ellipsis, LayoutGrid, RefreshCcw } from 'lucide-react'
import { BoardViewTabs } from '../../components/BoardViewTabs/BoardViewTabs'
import { BoardToolbar } from '../../components/BoardToolbar/BoardToolbar'
import { BoardTable } from '../../components/BoardTable/BoardTable'
import { ItemDetailsPanel } from '../../components/ItemDetailsPanel/ItemDetailsPanel'
import { ColumnFormModal } from '../../components/ColumnFormModal/ColumnFormModal'
import { ColumnRestrictionsModal } from '../../components/ColumnRestrictionsModal/ColumnRestrictionsModal'
import { BoardViewFormModal } from '../../components/BoardViewFormModal/BoardViewFormModal'
import { FeedbackState } from '../../components/FeedbackState/FeedbackState'
import { Button } from '../../components/Button/Button'
import { ConfirmDialog } from '../../components/ConfirmDialog/ConfirmDialog'
import { getErrorMessage } from '../../utils/error'
import { applyBoardViewFilters, hasHiddenBoardItems } from '../../utils/boardViewFilters'
import { applyBoardSearch } from '../../utils/boardSearch'
import { getEffectiveBoardRole, checkCanMoveBoardStructure, checkCanManageColumns, checkCanCreateItemUpdate, checkCanCreateComment, checkCanMoveBoardViews } from '../../policies/boardPolicy'
import './BoardPage.css'

export const BoardPage = () => {
    const { boardId } = useParams()

    const { data: board = {}, isLoading: boardLoading, error: boardError, refetch: refetchBoard } = useBoard(boardId)
    const { data: boardMembers = [] } = useBoardMembers(boardId)
    const { data: user } = useUser()

    const { updateItemTitle } = useUpdateItemTitle()
    const { createItem } = useCreateItem(boardId)
    const { deleteItem } = useDeleteItem()
    const { moveItem } = useMoveItem()

    const { upsertItemValue } = useUpsertItemValue()

    const { createSection } = useCreateSection()
    const { updateSectionName } = useUpdateSectionName()
    const { moveSection } = useMoveSection()
    const { deleteSection, deletingSection, resetDeleteSection } = useDeleteSection()

    const { createColumn } = useCreateColumn()
    const { updateColumn, updatingColumn, resetUpdateColumn } = useUpdateColumn()
    const { moveColumn } = useMoveColumn()
    const { deleteColumn, deletingColumn, resetDeleteColumn } = useDeleteColumn()
    const { updateColumnRestrictions } = useUpdateColumnRestrictions()

    const { createBoardView, resetCreateBoardView } = useCreateBoardView()
    const { updateBoardView, resetUpdateBoardView } = useUpdateBoardView()
    const { moveBoardView } = useMoveBoardView()
    const { deleteBoardView, deletingBoardView, resetDeleteBoardView } = useDeleteBoardView()

    const { updateBoardMemberPreferences } = useUpdateBoardMemberPreferences(boardId)

    const { error, success } = useToast()

    const [searchQuery, setSearchQuery] = useState('')

    const [selectedBoardViewId, setSelectedBoardViewId] = useState(null)
    const [boardViewPendingDelete, setBoardViewPendingDelete] = useState(null)

    const [isBoardViewFormModalOpen, setIsBoardViewFormModalOpen] = useState(false)
    const [boardViewBeingEdited, setBoardViewBeingEdited] = useState(null)

    const [isColumnFormModalOpen, setIsColumnFormModalOpen] = useState(false)
    const [columnBeingEdited, setColumnBeingEdited] = useState(null)
    const [columnPendingDelete, setColumnPendingDelete] = useState(null)
    const [columnPendingDataTypeChange, setColumnPendingDataTypeChange] = useState(null)

    const [columnBeingConfiguredRestrictions, setColumnBeingConfiguredRestrictions] = useState(null)

    const [addItemSectionId, setAddItemSectionId] = useState(null)
    const [addSectionOpen, setAddSectionOpen] = useState(false)
    const [selectedItemIds, setSelectedItemIds] = useState([])
    const [sectionPendingDelete, setSectionPendingDelete] = useState(null)
    const [selectedItemState, setSelectedItemState] = useState(null)

    const selectedBoardView = board.board_views?.find((view) => view.id === selectedBoardViewId) ?? null
    const previousBoardViewsRef = useRef(board.board_views)

    const boardFilteredByView = useMemo(() => {
        if (!selectedBoardView) return board

        return applyBoardViewFilters(board, selectedBoardView.filters)
    }, [board, selectedBoardView])

    const displayedBoard = useMemo(() => {
        return applyBoardSearch(boardFilteredByView, searchQuery, boardMembers)
    }, [boardFilteredByView, searchQuery, boardMembers])

    const hasHiddenItems = hasHiddenBoardItems(board, displayedBoard)

    useEffect(() => {
        setSelectedItemState(null)
        setSelectedBoardViewId(null)
        setSearchQuery('')
        setSelectedItemIds([])
    }, [boardId])

    useEffect(() => {
        const boardViewsChanged = previousBoardViewsRef.current !== board.board_views

        previousBoardViewsRef.current = board.board_views

        if (!boardViewsChanged || selectedBoardViewId == null || !board.board_views) {
            return
        }

        const selectedViewExists = board.board_views.some((view) => view.id === selectedBoardViewId)

        if (selectedViewExists) return

        setSelectedBoardViewId(null)
        setSelectedItemState(null)
        setSelectedItemIds([])
    }, [board.board_views, selectedBoardViewId])

    if (boardLoading) {
        return <LoadingScreen />
    }

    if (boardError) {
        return (
            <FeedbackState
                icon={<AlertCircle size={22} strokeWidth={2} />}
                title="Não foi possível carregar o board"
                message={getErrorMessage(boardError)}
                action={
                    <Button
                        variant="secondary"
                        type="button"
                        onClick={() => refetchBoard()}
                    >
                        <RefreshCcw size={16} />
                        Tentar novamente
                    </Button>
                }
            />
        )
    }

    const selectedItem = selectedItemState?.boardId === boardId ? selectedItemState.item : null

    const totalItems = board.sections.reduce((total, section) => total + section.items.length, 0)
    const visibleItemIds = displayedBoard.sections?.flatMap((section) => section.items.filter((item) => !item.deleted_at).map((item) => item.id)) ?? []
    const selectedVisibleItemIds = selectedItemIds.filter((itemId) => visibleItemIds.includes(itemId))
    const allItemsSelected = visibleItemIds.length > 0 && visibleItemIds.every((itemId) => selectedItemIds.includes(itemId))
    const someItemsSelected = selectedVisibleItemIds.length > 0 && !allItemsSelected

    const currentBoardMember = boardMembers.find((member) => member.user_id === user?.id)
    const currentBoardRole = getEffectiveBoardRole({ user, boardCreatorId: board.creator_id, boardMemberRole: currentBoardMember?.role })

    const canMoveBoardStructure = checkCanMoveBoardStructure(currentBoardRole)
    const canMoveBoardViews = checkCanMoveBoardViews(currentBoardRole)
    const canManageColumns = checkCanManageColumns(currentBoardRole)
    const canCreateItemUpdate = checkCanCreateItemUpdate(currentBoardRole)
    const canCreateComment = checkCanCreateComment(currentBoardRole)

    const handleBoardSearchChange = (value) => {
        setSearchQuery(value)

        setSelectedItemIds([])
    }

    const handleOpenAddItem = (sectionId) => {
        setAddItemSectionId(sectionId)
    }

    const handleCloseAddItem = () => {
        setAddItemSectionId(null)
    }

    const handleOpenAddSection = () => {
        setAddSectionOpen(true)
    }

    const handleCloseAddSection = () => {
        setAddSectionOpen(false)
    }

    const handleCloseColumnModal = () => {
        setIsColumnFormModalOpen(false)
        setColumnBeingEdited(null)
    }

    const handleOpenItemDetails = (item) => {
        setSelectedItemState({ boardId, item })
    }

    const handleCloseItemDetails = () => {
        setSelectedItemState(null)
    }

    const handleCellCommit = async ({ item, column, value }) => {
        try {
            await upsertItemValue({
                itemId: item.id,
                columnId: column.id,
                value
            })
        } catch (err) {
            error({
                title: 'Erro ao salvar dados',
                message: getErrorMessage(err)
            })
        }
    }

    const handleItemTitleCommit = async ({ item, title }) => {
        try {
            await updateItemTitle({
                itemId: item.id,
                title
            })

            setSelectedItemState((current) => current?.boardId === boardId && current.item.id === item.id
                ? { ...current, item: { ...current.item, title } }
                : current
            )
        } catch (err) {
            error({
                title: 'Erro ao salvar o título do item',
                message: getErrorMessage(err)
            })

            throw err
        }
    }

    const handleCreateItem = async ({ sectionId, title }) => {
        try {
            await createItem({
                sectionId,
                title
            })
        } catch (err) {
            error({
                title: 'Erro ao criar o item',
                message: getErrorMessage(err)
            })
        }
    }

    const handleDeleteItem = async (item) => {
        try {
            await deleteItem(item.id)

            setSelectedItemState((current) => current?.boardId === boardId && current.item.id === item.id
                ? null
                : current
            )

            setSelectedItemIds((current) => current.filter((id) => id !== item.id))
        } catch (err) {
            error({
                title: 'Erro ao deletar o item',
                message: getErrorMessage(err)
            })
        }
    }

    const handleMoveItem = async (payload) => {
        if (hasHiddenItems) return

        try {
            await moveItem(payload)
        } catch (err) {
            error({
                title: 'Erro ao mover o item',
                message: getErrorMessage(err)
            })
        }
    }

    const handleCreateSection = async (name) => {
        try {
            await createSection({
                boardId,
                name
            })
        } catch (err) {
            error({
                title: 'Erro ao criar a seção',
                message: getErrorMessage(err)
            })
        }
    }

    const handleSectionNameCommit = async ({ section, name }) => {
        try {
            await updateSectionName({
                sectionId: section.id,
                name
            })
        } catch (err) {
            error({
                title: 'Erro ao salvar o nome da seção',
                message: getErrorMessage(err)
            })
        }
    }

    const handleMoveSection = async ({ sectionId, newOrder }) => {
        try {
            await moveSection({
                sectionId,
                newOrder
            })

        } catch (err) {
            error({
                title: 'Erro ao mover a seção',
                message: getErrorMessage(err)
            })
        }
    }

    const handleDeleteSection = (section) => {
        resetDeleteSection()
        setSectionPendingDelete(section)
    }

    const handleConfirmDeleteSection = async () => {
        if (!sectionPendingDelete || deletingSection) {
            return
        }

        const section = sectionPendingDelete

        try {
            await deleteSection(section.id)

            const deletedItemIds = new Set((section.items ?? []).map((item) => String(item.id)))

            setSelectedItemIds((current) => (current.filter((itemId) => (!deletedItemIds.has(String(itemId))))))
        } catch (err) {
            error({
                title: 'Erro ao excluir a seção',
                message: getErrorMessage(err)
            })
        } finally {
            setSectionPendingDelete(null)
        }
    }

    const handleCancelDeleteSection = () => {
        setSectionPendingDelete(null)
    }

    const handleCreateColumn = () => {
        setColumnBeingEdited(null)
        setIsColumnFormModalOpen(true)
    }

    const handleEditColumn = (column) => {
        setColumnBeingEdited(column)
        setIsColumnFormModalOpen(true)
    }

    const handleSubmitColumn = async (payload) => {
        const { column_id } = payload

        if (column_id) {
            const hasDataTypeChanged = columnBeingEdited?.id === column_id && payload.data_type != null && payload.data_type !== columnBeingEdited.data_type

            if (hasDataTypeChanged) {
                resetUpdateColumn()

                setColumnPendingDataTypeChange({
                    column: columnBeingEdited,
                    payload,
                })

                return
            }

            await updateColumn({
                columnId: column_id,
                data: payload,
            })

            return
        }

        await createColumn({
            boardId,
            data: payload,
        })
    }

    const handleConfirmColumnDataTypeChange = async () => {
        if (!columnPendingDataTypeChange || updatingColumn) {
            return
        }

        const { column, payload } = columnPendingDataTypeChange

        try {
            await updateColumn({
                columnId: column.id,
                data: payload,
            })
        } catch (err) {
            error({
                title: 'Erro ao atualizar o tipo da coluna',
                message: getErrorMessage(err),
            })
        } finally {
            setColumnPendingDataTypeChange(null)
        }
    }

    const handleCancelColumnDataTypeChange = () => {
        if (updatingColumn) {
            return
        }

        setColumnPendingDataTypeChange(null)
    }

    const handleColumnNameCommit = async ({ column, name }) => {
        try {
            await updateColumn({
                columnId: column.id,
                data: { name }
            })
        } catch (err) {
            error({
                title: 'Erro ao salvar o nome da coluna',
                message: getErrorMessage(err)
            })
        }
    }

    const handleConfigureColumnRestrictions = (column) => {
        setColumnBeingConfiguredRestrictions(column)
    }

    const handleSaveColumnRestrictions = async ({ columnId, restrictions }) => {
        await updateColumnRestrictions({ columnId, restrictions })

        success({
            title: 'Restrições de coluna alteradas',
            message: 'As restrições de coluna foram alteradas com sucesso.'
        })
    }

    const handleCloseColumnRestrictions = () => {
        setColumnBeingConfiguredRestrictions(null)
    }

    const handleMoveColumn = async (payload) => {
        try {
            await moveColumn(payload)
        } catch (err) {
            error({
                title: 'Erro ao mover a coluna',
                message: getErrorMessage(err)
            })
        }
    }

    const handleDeleteColumn = (column) => {
        resetDeleteColumn()
        setColumnPendingDelete(column)
    }

    const handleConfirmDeleteColumn = async () => {
        if (!columnPendingDelete || deletingColumn) {
            return
        }

        try {
            await deleteColumn({
                columnId: columnPendingDelete.id,
                force: true
            })
        } catch (err) {
            error({
                title: 'Erro ao excluir a coluna',
                message: getErrorMessage(err)
            })
        } finally {
            setColumnPendingDelete(null)
        }
    }

    const handleCancelDeleteColumn = () => {
        setColumnPendingDelete(null)
    }

    const handleUpdatePreferences = async (preferences) => {
        try {
            await updateBoardMemberPreferences(preferences)
            return true
        } catch (err) {
            error({
                title: 'Erro ao salvar preferências',
                message: getErrorMessage(err)
            })

            return false
        }
    }

    const handleToggleItemSelection = (itemId) => {
        setSelectedItemIds((current) => {
            if (current.includes(itemId)) {
                return current.filter((id) => id !== itemId)
            }

            return [...current, itemId]
        })
    }

    const handleClearItemSelection = () => {
        setSelectedItemIds([])
    }

    const handleToggleAllItems = () => {
        setSelectedItemIds((current) => {
            if (allItemsSelected) {
                return []
            }

            return visibleItemIds
        })
    }

    const handleToggleSectionSelection = (itemIds) => {
        setSelectedItemIds((current) => {
            const allSelected =
                itemIds.length > 0 &&
                itemIds.every((itemId) => current.includes(itemId))

            if (allSelected) {
                return current.filter((id) => !itemIds.includes(id))
            }

            const newItemIds = itemIds.filter((itemId) => !current.includes(itemId))

            return [...current, ...newItemIds]
        })
    }

    const handleSelectBoardView = (viewId) => {
        setSelectedBoardViewId(viewId)
        setSelectedItemState(null)
        setSelectedItemIds([])
    }

    const handleOpenBoardViewFormModal = (view = null) => {
        resetCreateBoardView()
        resetUpdateBoardView()

        setBoardViewBeingEdited(view)
        setIsBoardViewFormModalOpen(true)
    }

    const handleCloseBoardViewFormModal = () => {
        setIsBoardViewFormModalOpen(false)
        setBoardViewBeingEdited(null)
    }

    const handleCreateBoardView = () => {
        handleOpenBoardViewFormModal()
    }

    const handleSubmitBoardView = async ({ view_id, name, filters }) => {
        const isEditing = Boolean(view_id)

        const savedView = isEditing
            ? await updateBoardView({
                viewId: view_id,
                data: { name, filters }
            })
            : await createBoardView({
                boardId,
                data: { name, filters }
            })

        setSelectedBoardViewId(savedView.id)

        success({
            title: isEditing
                ? 'Visualização atualizada'
                : 'Visualização criada',
            message: isEditing
                ? 'A visualização foi atualizada com sucesso.'
                : 'A visualização foi criada com sucesso.'
        })
    }

    const handleMoveBoardView = async ({ viewId, newOrder }) => {
        try {
            await moveBoardView({
                viewId,
                newOrder
            })
        } catch (err) {
            error({
                title: 'Erro ao reordenar as visualizações',
                message: getErrorMessage(err)
            })
        }
    }

    const handleDeleteBoardView = (view) => {
        resetDeleteBoardView()
        setBoardViewPendingDelete(view)
    }

    const handleConfirmDeleteBoardView = async () => {
        if (!boardViewPendingDelete || deletingBoardView) {
            return
        }

        const view = boardViewPendingDelete

        try {
            await deleteBoardView(view.id)

            if (selectedBoardViewId === view.id) {
                handleSelectBoardView(null)
            }

            success({
                title: 'Visualização excluída',
                message: 'A visualização foi excluída com sucesso.'
            })
        } catch (err) {
            error({
                title: 'Erro ao excluir a visualização',
                message: getErrorMessage(err)
            })
        } finally {
            setBoardViewPendingDelete(null)
        }
    }

    const handleCancelDeleteBoardView = () => {
        setBoardViewPendingDelete(null)
    }

    return (
        <div className="board-page">
            <BoardSocketListener boardId={boardId} />
            <div className="board-page-header">
                <div className="board-page-heading">
                    <div
                        className="board-page-icon"
                        style={{ backgroundColor: board.color ?? '#3b82f6' }}
                    >
                        <LayoutGrid size={20} strokeWidth={2} />
                    </div>

                    <div className="board-page-title-group">
                        <div className="board-page-breadcrumb">
                            Workspace / Boards
                        </div>

                        <div className="board-page-title-row">
                            <h1>{board.name}</h1>

                            <span className="board-page-item-count">
                                {totalItems} {totalItems <= 1 ? board.item_label_singular : board.item_label_plural}
                            </span>
                        </div>
                    </div>
                </div>

                <div className="board-page-actions">
                    <button
                        type="button"
                        className="board-page-more"
                        aria-label="Mais opções do board"
                    >
                        <Ellipsis size={19} />
                    </button>
                </div>
            </div>

            <BoardViewTabs
                boardViews={board.board_views ?? []}
                selectedBoardViewId={selectedBoardView?.id ?? null}
                canMoveBoardViews={canMoveBoardViews}
                onSelectBoardView={handleSelectBoardView}
                onCreateBoardView={handleCreateBoardView}
                onEditBoardView={handleOpenBoardViewFormModal}
                onMoveBoardView={handleMoveBoardView}
                onDeleteBoardView={handleDeleteBoardView}
            />

            <BoardToolbar
                board={board}
                onNewItem={handleOpenAddItem}
                onNewSection={handleOpenAddSection}
                searchValue={searchQuery}
                onSearchChange={handleBoardSearchChange}
            />

            <main className="board-page-content">
                <BoardTable
                    board={displayedBoard}
                    users={boardMembers}
                    searchActive={Boolean(searchQuery.trim())}
                    canMoveBoardStructure={canMoveBoardStructure}
                    canManageColumns={canManageColumns}
                    canMoveItems={!hasHiddenItems}
                    onItemTitleCommit={handleItemTitleCommit}
                    onItemOpen={handleOpenItemDetails}
                    onCellCommit={handleCellCommit}
                    onUpdatePreferences={handleUpdatePreferences}
                    onCreateItem={handleCreateItem}
                    onDeleteItem={handleDeleteItem}
                    addItemSectionId={addItemSectionId}
                    onOpenAddItem={handleOpenAddItem}
                    onCloseAddItem={handleCloseAddItem}
                    selectedItemIds={selectedItemIds}
                    onToggleItemSelection={handleToggleItemSelection}
                    allItemsSelected={allItemsSelected}
                    someItemsSelected={someItemsSelected}
                    onToggleAllItems={handleToggleAllItems}
                    onToggleSectionSelection={handleToggleSectionSelection}
                    onMoveItem={handleMoveItem}
                    addSectionOpen={addSectionOpen}
                    onOpenAddSection={handleOpenAddSection}
                    onCloseAddSection={handleCloseAddSection}
                    onCreateSection={handleCreateSection}
                    onSectionNameCommit={handleSectionNameCommit}
                    onMoveSection={handleMoveSection}
                    onDeleteSection={handleDeleteSection}
                    onCreateColumn={handleCreateColumn}
                    onColumnNameCommit={handleColumnNameCommit}
                    onEditColumn={handleEditColumn}
                    onConfigureColumnRestrictions={handleConfigureColumnRestrictions}
                    onMoveColumn={handleMoveColumn}
                    onDeleteColumn={handleDeleteColumn}
                />
            </main>

            {selectedItem && (
                <ItemDetailsPanel
                    key={selectedItem.id}
                    item={selectedItem}
                    users={boardMembers}
                    user={user}
                    boardCreatorId={board.creator_id}
                    canCreateItemUpdate={canCreateItemUpdate}
                    canCreateComment={canCreateComment}
                    sectionName={board.sections.find((section) => section.id === selectedItem.section_id)?.name}
                    onTitleCommit={handleItemTitleCommit}
                    onClose={handleCloseItemDetails}
                />
            )}

            {sectionPendingDelete && (
                <ConfirmDialog
                    title="Excluir seção?"
                    message={`A seção "${sectionPendingDelete.name}" e todos os itens contidos nela serão excluídos. Esta ação não poderá ser desfeita.`}
                    confirmLabel="Excluir seção"
                    cancelLabel="Cancelar"
                    variant="danger"
                    isPending={deletingSection}
                    onConfirm={handleConfirmDeleteSection}
                    onCancel={handleCancelDeleteSection}
                />
            )}

            {columnPendingDelete && (
                <ConfirmDialog
                    title="Excluir coluna?"
                    message={`A coluna "${columnPendingDelete.name}" será removida do board, e os dados associados a ela serão excluídos permanentemente. Essa ação não poderá ser desfeita. Deseja continuar?`}
                    confirmLabel="Excluir coluna"
                    cancelLabel="Cancelar"
                    variant="danger"
                    isPending={deletingColumn}
                    onConfirm={handleConfirmDeleteColumn}
                    onCancel={handleCancelDeleteColumn}
                />
            )}

            {columnPendingDataTypeChange && (
                <ConfirmDialog
                    title="Alterar o tipo da coluna?"
                    message={`Alterar o tipo da coluna "${columnPendingDataTypeChange.column.name}" excluirá permanentemente os dados associados a ela, incluindo itens, valores, atualizações e comentários. Essa ação não poderá ser desfeita. Deseja continuar?`}
                    confirmLabel="Alterar tipo"
                    cancelLabel="Cancelar"
                    variant="danger"
                    isPending={updatingColumn}
                    onConfirm={handleConfirmColumnDataTypeChange}
                    onCancel={handleCancelColumnDataTypeChange}
                />
            )}

            {isColumnFormModalOpen && (
                <ColumnFormModal
                    key={columnBeingEdited?.id ?? 'new-column'}
                    column={columnBeingEdited}
                    columns={board.columns ?? []}
                    boardMembers={boardMembers}
                    onSubmit={handleSubmitColumn}
                    onClose={handleCloseColumnModal}
                />
            )}

            {columnBeingConfiguredRestrictions && (
                <ColumnRestrictionsModal
                    key={columnBeingConfiguredRestrictions.id}
                    column={columnBeingConfiguredRestrictions}
                    boardMembers={boardMembers}
                    onSubmit={handleSaveColumnRestrictions}
                    onClose={handleCloseColumnRestrictions}
                />
            )}

            {isBoardViewFormModalOpen && (
                <BoardViewFormModal
                    key={boardViewBeingEdited?.id ?? 'new-board-view'}
                    view={boardViewBeingEdited}
                    columns={board.columns ?? []}
                    boardMembers={boardMembers}
                    onSubmit={handleSubmitBoardView}
                    onClose={handleCloseBoardViewFormModal}
                />
            )}

            {boardViewPendingDelete && (
                <ConfirmDialog
                    title="Excluir visualização?"
                    message={`A visualização "${boardViewPendingDelete.name}" será excluída permanentemente. Essa ação não poderá ser desfeita. Deseja continuar?`}
                    confirmLabel="Excluir visualização"
                    cancelLabel="Cancelar"
                    variant="danger"
                    isPending={deletingBoardView}
                    onConfirm={handleConfirmDeleteBoardView}
                    onCancel={handleCancelDeleteBoardView}
                />
            )}
        </div>
    )
}