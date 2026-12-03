
import { DragDropProvider } from '@dnd-kit/react'
import { isSortable } from '@dnd-kit/react/sortable'
import { PointerSensor, PointerActivationConstraints } from '@dnd-kit/dom'
import { Plus } from 'lucide-react'
import { BoardViewTab } from './BoardViewTab/BoardViewTab'
import './BoardViewTabs.css'

const boardViewSensors = (defaults) => [
    ...defaults.filter((sensor) => sensor !== PointerSensor),
    PointerSensor.configure({
        activationConstraints: [
            new PointerActivationConstraints.Distance({ value: 6 })
        ],
        preventActivation: (event) => {
            const target = event.target

            if (!(target instanceof Element)) return false

            return Boolean(target.closest('[data-no-drag]'))
        }
    })
]

export const BoardViewTabs = ({ boardViews = [], selectedBoardViewId = null, canMoveBoardViews = false, onSelectBoardView, onCreateBoardView, onEditBoardView, onMoveBoardView, onDeleteBoardView }) => {
    const sortedBoardViews = [...boardViews].sort((a, b) => a.order - b.order || a.id - b.id)

    const handleDragEnd = (event) => {
        const { source, target } = event.operation

        if (event.canceled || !target || !isSortable(source)) {
            return
        }

        if (source.type !== 'board-view' || target.type !== 'board-view') {
            return
        }

        const { index, initialIndex } = source
        const viewId = source.data?.viewId

        if (viewId == null || index === initialIndex) {
            return
        }

        const targetView = sortedBoardViews[index]

        if (!targetView || targetView.id === viewId) {
            return
        }

        onMoveBoardView?.({
            viewId,
            newOrder: targetView.order
        })
    }

    return (
        <div className="board-view-tabs">
            <DragDropProvider
                onDragEnd={handleDragEnd}
                sensors={boardViewSensors}
            >
                <nav
                    className="board-view-tabs-list"
                    aria-label="Visualizações do board"
                >
                    <button
                        type="button"
                        className={`board-view-tab ${selectedBoardViewId == null ? 'board-view-tab-active' : ''}`}
                        aria-pressed={selectedBoardViewId == null}
                        onClick={() => onSelectBoardView?.(null)}
                    >
                        Todos
                    </button>

                    {sortedBoardViews.map((view, index) => (
                        <BoardViewTab
                            key={view.id}
                            view={view}
                            index={index}
                            isSelected={selectedBoardViewId === view.id}
                            canMoveBoardViews={canMoveBoardViews && sortedBoardViews.length > 1}
                            onSelect={onSelectBoardView}
                            onEdit={onEditBoardView}
                            onDelete={onDeleteBoardView}
                        />
                    ))}
                </nav>
            </DragDropProvider>

            <button
                type="button"
                className="board-view-tabs-create"
                onClick={onCreateBoardView}
                title="Criar visualização"
                aria-label="Criar visualização"
            >
                <Plus size={16} />
                <span>Nova visualização</span>
            </button>
        </div>
    )
}
