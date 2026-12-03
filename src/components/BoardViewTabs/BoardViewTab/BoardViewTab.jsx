
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useSortable } from '@dnd-kit/react/sortable'
import { Ellipsis, Settings2, Trash2 } from 'lucide-react'
import './BoardViewTab.css'

const MENU_GAP = 6
const VIEWPORT_PADDING = 8

export const BoardViewTab = ({ view, index, isSelected, canMoveBoardViews, onSelect, onEdit, onDelete }) => {
    const [menuOpen, setMenuOpen] = useState(false)
    const [anchor, setAnchor] = useState(null)
    const [position, setPosition] = useState(null)

    const menuRef = useRef(null)
    const menuTriggerRef = useRef(null)

    const { ref, handleRef, isDragging } = useSortable({
        id: `board-view-${view.id}`,
        index,
        type: 'board-view',
        accept: ['board-view'],
        group: 'board-views',
        disabled: {
            draggable: !canMoveBoardViews
        },
        data: {
            viewId: view.id
        }
    })

    useEffect(() => {
        if (!menuOpen) return

        const handlePointerDown = (event) => {
            if (menuRef.current?.contains(event.target) || menuTriggerRef.current?.contains(event.target)) {
                return
            }

            handleCloseMenu()
        }

        const handleKeyDown = (event) => {
            if (event.key === 'Escape') {
                handleCloseMenu()
            }
        }

        const handleScroll = () => {
            handleCloseMenu()
        }

        document.addEventListener('pointerdown', handlePointerDown)
        document.addEventListener('keydown', handleKeyDown)
        window.addEventListener('scroll', handleScroll, true)

        return () => {
            document.removeEventListener('pointerdown', handlePointerDown)
            document.removeEventListener('keydown', handleKeyDown)
            window.removeEventListener('scroll', handleScroll, true)
        }
    }, [menuOpen])

    useLayoutEffect(() => {
        if (!menuOpen || !anchor || !menuRef.current) return

        const rect = menuRef.current.getBoundingClientRect()

        let left = anchor.x - rect.width
        let top = anchor.y

        if (top + rect.height > window.innerHeight - VIEWPORT_PADDING) {
            top = anchor.buttonTop - rect.height - MENU_GAP
        }

        left = Math.max(VIEWPORT_PADDING, Math.min(left, window.innerWidth - rect.width - VIEWPORT_PADDING))
        top = Math.max(VIEWPORT_PADDING, Math.min(top, window.innerHeight - rect.height - VIEWPORT_PADDING))

        setPosition((current) => {
            if (current?.top === top && current?.left === left) {
                return current
            }

            return { top, left }
        })
    }, [menuOpen, anchor])

    const handleCloseMenu = () => {
        setMenuOpen(false)
        setAnchor(null)
        setPosition(null)
    }

    const handleMenuButtonClick = (event) => {
        event.stopPropagation()

        if (menuOpen) {
            handleCloseMenu()
            return
        }

        const rect = event.currentTarget.getBoundingClientRect()

        setAnchor({
            x: rect.right,
            y: rect.bottom + MENU_GAP,
            buttonTop: rect.top
        })

        setPosition({
            top: rect.bottom + MENU_GAP,
            left: rect.right
        })

        setMenuOpen(true)
    }

    const handleAction = (callback) => {
        handleCloseMenu()
        callback?.(view)
    }

    return (
        <>
            <div
                ref={ref}
                className={[
                    'board-view-tab-item',
                    isSelected && 'board-view-tab-item-active',
                    isDragging && 'is-dragging'
                ].filter(Boolean).join(' ')}
            >
                <button
                    ref={handleRef}
                    type="button"
                    className="board-view-tab"
                    title={view.name}
                    aria-pressed={isSelected}
                    onClick={() => onSelect(view.id)}
                >
                    {view.name}
                </button>

                <div className="board-view-tab-menu">
                    <button
                        ref={menuTriggerRef}
                        type="button"
                        className="board-view-tab-menu-trigger"
                        data-no-drag="true"
                        title="Configurações da visualização"
                        aria-label={`Configurações da visualização ${view.name}`}
                        aria-haspopup="menu"
                        aria-expanded={menuOpen}
                        onClick={handleMenuButtonClick}
                    >
                        <Ellipsis size={17} />
                    </button>
                </div>
            </div>

            {menuOpen && position && createPortal(
                <div
                    ref={menuRef}
                    className="board-view-tab-menu-dropdown"
                    role="menu"
                    style={{
                        top: position.top,
                        left: position.left
                    }}
                >
                    <button
                        type="button"
                        className="board-view-tab-menu-option"
                        data-no-drag="true"
                        role="menuitem"
                        onClick={() => handleAction(onEdit)}
                    >
                        <Settings2 size={14} />
                        Configurar visualização
                    </button>

                    <button
                        type="button"
                        className="board-view-tab-menu-option board-view-tab-menu-option-danger"
                        data-no-drag="true"
                        role="menuitem"
                        onClick={() => handleAction(onDelete)}
                    >
                        <Trash2 size={14} />
                        Excluir visualização
                    </button>
                </div>,
                document.body
            )}
        </>
    )
}
