import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { CalendarDays, ChevronLeft, ChevronRight, Check, X, Clock3, CircleCheck, History } from 'lucide-react'
import { EmptyCell } from './EmptyCell'
import './DeadlineCell.css'

const WEEKDAYS = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom']

const getDateOnly = (value) => {
    return typeof value === 'string' ? value.slice(0, 10) : ''
}

const formatDateForDisplay = (value) => {
    if (!value) return 'Selecionar'

    const [year, month, day] = value.split('-')

    return `${day}/${month}/${year}`
}

const formatTimestamp = (value) => {
    if (typeof value !== 'string' || !value) return null

    const date = new Date(value)

    if (Number.isNaN(date.getTime())) return null

    return {
        date: new Intl.DateTimeFormat('pt-BR', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric'
        }).format(date),

        time: new Intl.DateTimeFormat('pt-BR', {
            hour: '2-digit',
            minute: '2-digit'
        }).format(date)
    }
}

const getMonthReference = (value) => {
    const today = new Date()

    const dateValue = value || [
        today.getFullYear(),
        String(today.getMonth() + 1).padStart(2, '0'),
        String(today.getDate()).padStart(2, '0')
    ].join('-')

    const date = new Date(`${dateValue}T00:00:00.000Z`)

    return {
        year: date.getUTCFullYear(),
        month: date.getUTCMonth()
    }
}

const getMonthDays = ({ year, month }) => {
    const firstWeekday = new Date(Date.UTC(year, month, 1)).getUTCDay()
    const leadingDays = (firstWeekday + 6) % 7
    const totalDays = new Date(Date.UTC(year, month + 1, 0)).getUTCDate()

    return [
        ...Array(leadingDays).fill(null),
        ...Array.from({ length: totalDays }, (_, index) => index + 1)
    ]
}

const getDateValue = (date) => {
    return date || null
}

export const DeadlineCell = ({ initialValue, editing, saving, column, handleStartEditing,
    handleCommit, handleCancel }) => {
    const anchorRef = useRef(null)
    const calendarRef = useRef(null)
    const startDateInputRef = useRef(null)
    const detailsAnchorRef = useRef(null)
    const detailsPopoverRef = useRef(null)
    const detailsOpenTimerRef = useRef(null)
    const detailsCloseTimerRef = useRef(null)

    const [showDeadlineDetails, setShowDeadlineDetails] = useState(false)
    const [detailsPosition, setDetailsPosition] = useState(null)
    const [calendarPosition, setCalendarPosition] = useState(null)

    const initialStartDate = getDateOnly(initialValue?.start_date)
    const initialDueDate = getDateOnly(initialValue?.due_date)
    const startedAt = formatTimestamp(initialValue?.started_at)
    const completedAt = formatTimestamp(initialValue?.completed_at)

    const hasInitialDates = Boolean(initialStartDate || initialDueDate)
    const hasExecutionInfo = Boolean(startedAt || completedAt)
    const hasDeadlineDetails = hasInitialDates || hasExecutionInfo

    const clearDetailsOpenTimer = () => {
        if (detailsOpenTimerRef.current === null) return

        window.clearTimeout(detailsOpenTimerRef.current)
        detailsOpenTimerRef.current = null
    }

    const clearDetailsCloseTimer = () => {
        if (detailsCloseTimerRef.current === null) return

        window.clearTimeout(detailsCloseTimerRef.current)
        detailsCloseTimerRef.current = null
    }

    const handleDetailsPointerEnter = (event) => {
        if (!hasDeadlineDetails || editing || event.pointerType === 'touch') return

        clearDetailsOpenTimer()
        clearDetailsCloseTimer()

        if (showDeadlineDetails) return

        detailsOpenTimerRef.current = window.setTimeout(() => {
            setShowDeadlineDetails(true)
            detailsOpenTimerRef.current = null
        }, 300)
    }

    const scheduleDetailsClose = (event) => {
        if (!hasDeadlineDetails || event?.pointerType === 'touch') return

        clearDetailsOpenTimer()
        clearDetailsCloseTimer()

        detailsCloseTimerRef.current = window.setTimeout(() => {
            setShowDeadlineDetails(false)
            detailsCloseTimerRef.current = null
        }, 180)
    }

    const handleDetailsFocus = () => {
        if (!hasDeadlineDetails || editing) return

        clearDetailsOpenTimer()
        clearDetailsCloseTimer()
        setShowDeadlineDetails(true)
    }

    const handleDetailsBlur = (event) => {
        const nextTarget = event.relatedTarget
        const focusRemainsInside = (
            detailsAnchorRef.current?.contains(nextTarget) ||
            detailsPopoverRef.current?.contains(nextTarget)
        )

        if (!focusRemainsInside) {
            scheduleDetailsClose()
        }
    }

    const handleStartEditingFromCell = () => {
        clearDetailsOpenTimer()
        clearDetailsCloseTimer()
        setShowDeadlineDetails(false)
        handleStartEditing()
    }

    const [draftStartDate, setDraftStartDate] = useState(initialStartDate)
    const [draftDueDate, setDraftDueDate] = useState(initialDueDate)
    const [visibleMonth, setVisibleMonth] = useState(() => getMonthReference(initialStartDate || initialDueDate))

    const isCalendarPositioned = calendarPosition !== null

    useEffect(() => {
        if (!editing) return

        setDraftStartDate(initialStartDate)
        setDraftDueDate(initialDueDate)

        setVisibleMonth(
            getMonthReference(initialStartDate || initialDueDate)
        )
    }, [editing, initialStartDate, initialDueDate])

    useEffect(() => {
        if (!editing && hasDeadlineDetails) return

        if (detailsOpenTimerRef.current !== null) {
            window.clearTimeout(detailsOpenTimerRef.current)
            detailsOpenTimerRef.current = null
        }

        if (detailsCloseTimerRef.current !== null) {
            window.clearTimeout(detailsCloseTimerRef.current)
            detailsCloseTimerRef.current = null
        }

        setShowDeadlineDetails(false)
    }, [editing, hasDeadlineDetails])

    useEffect(() => {
        return () => {
            if (detailsOpenTimerRef.current !== null) {
                window.clearTimeout(detailsOpenTimerRef.current)
            }

            if (detailsCloseTimerRef.current !== null) {
                window.clearTimeout(detailsCloseTimerRef.current)
            }
        }
    }, [])

    useEffect(() => {
        if (!editing) return

        const handleOutsideClick = (event) => {
            const clickedAnchor = anchorRef.current?.contains(event.target)
            const clickedCalendar = calendarRef.current?.contains(event.target)

            if (!clickedAnchor && !clickedCalendar) {
                handleCancel()
            }
        }

        const handleEscapeKey = (event) => {
            if (event.key !== 'Escape') return

            event.preventDefault()
            event.stopPropagation()
            handleCancel()
        }

        document.addEventListener('pointerdown', handleOutsideClick)
        document.addEventListener('keydown', handleEscapeKey, true)

        return () => {
            document.removeEventListener('pointerdown', handleOutsideClick)
            document.removeEventListener('keydown', handleEscapeKey, true)
        }
    }, [editing, handleCancel])

    useLayoutEffect(() => {
        if (!editing) {
            setCalendarPosition(null)
            return
        }

        const updateCalendarPosition = () => {
            const anchor = anchorRef.current
            const calendar = calendarRef.current

            if (!anchor || !calendar) return

            const anchorRect = anchor.getBoundingClientRect()
            const calendarRect = calendar.getBoundingClientRect()

            const viewportPadding = 8
            const gap = 6

            const spaceBelow = Math.max(0, window.innerHeight - anchorRect.bottom - viewportPadding - gap)
            const spaceAbove = Math.max(0, anchorRect.top - viewportPadding - gap)

            const calendarHeight = calendar.scrollHeight
            const openAbove = (calendarHeight > spaceBelow && spaceAbove > spaceBelow)
            const availableHeight = Math.max(0, openAbove ? spaceAbove : spaceBelow)
            const visibleHeight = Math.min(calendarHeight, availableHeight)
            const top = openAbove ? anchorRect.top - gap - visibleHeight : anchorRect.bottom + gap
            const left = Math.max(viewportPadding, Math.min(anchorRect.left, window.innerWidth - calendarRect.width - viewportPadding))

            setCalendarPosition({
                top,
                left,
                maxHeight: availableHeight
            })
        }

        updateCalendarPosition()

        window.addEventListener('resize', updateCalendarPosition)
        document.addEventListener('scroll', updateCalendarPosition, true)

        return () => {
            window.removeEventListener('resize', updateCalendarPosition)
            document.removeEventListener('scroll', updateCalendarPosition, true)
        }
    }, [editing, visibleMonth.year, visibleMonth.month])

    useLayoutEffect(() => {
        if (!editing || !isCalendarPositioned) return

        startDateInputRef.current?.focus()
    }, [editing, isCalendarPositioned])

    useEffect(() => {
        if (!showDeadlineDetails || editing) return

        const handleEscapeKey = (event) => {
            if (event.key !== 'Escape') return

            event.preventDefault()
            event.stopPropagation()

            if (detailsOpenTimerRef.current !== null) {
                window.clearTimeout(detailsOpenTimerRef.current)
                detailsOpenTimerRef.current = null
            }

            if (detailsCloseTimerRef.current !== null) {
                window.clearTimeout(detailsCloseTimerRef.current)
                detailsCloseTimerRef.current = null
            }

            setShowDeadlineDetails(false)
        }

        document.addEventListener('keydown', handleEscapeKey, true)

        return () => {
            document.removeEventListener('keydown', handleEscapeKey, true)
        }
    }, [showDeadlineDetails, editing])

    useLayoutEffect(() => {
        if (!showDeadlineDetails || editing) {
            setDetailsPosition(null)
            return
        }

        const updatePosition = () => {
            const anchor = detailsAnchorRef.current
            const popover = detailsPopoverRef.current

            if (!anchor || !popover) return

            const anchorRect = anchor.getBoundingClientRect()
            const popoverRect = popover.getBoundingClientRect()
            const viewportPadding = 8
            const gap = 6
            const spaceBelow = window.innerHeight - anchorRect.bottom - viewportPadding - gap
            const spaceAbove = anchorRect.top - viewportPadding - gap
            const popoverHeight = popover.scrollHeight
            const openAbove = (spaceBelow < popoverHeight && spaceAbove > spaceBelow)

            const availableHeight = Math.max(0, openAbove ? spaceAbove : spaceBelow)
            const visibleHeight = Math.min(popoverHeight, availableHeight)
            const top = openAbove ? anchorRect.top - gap - visibleHeight : anchorRect.bottom + gap
            const left = Math.max(viewportPadding, Math.min(anchorRect.left, window.innerWidth - popoverRect.width - viewportPadding))

            setDetailsPosition({
                top,
                left,
                maxHeight: availableHeight
            })
        }

        updatePosition()

        window.addEventListener('resize', updatePosition)
        document.addEventListener('scroll', updatePosition, true)

        return () => {
            window.removeEventListener('resize', updatePosition)
            document.removeEventListener('scroll', updatePosition, true)
        }
    }, [showDeadlineDetails, editing, hasInitialDates, hasExecutionInfo, initialStartDate, initialDueDate, initialValue?.started_at, initialValue?.completed_at])

    const calendarDays = useMemo(() => {
        return getMonthDays(visibleMonth)
    }, [visibleMonth])

    const monthLabel = new Intl.DateTimeFormat('pt-BR', {
        month: 'long',
        year: 'numeric',
        timeZone: 'UTC'
    }).format(new Date(Date.UTC(visibleMonth.year, visibleMonth.month, 1)))

    const hasChanges = (draftStartDate !== initialStartDate || draftDueDate !== initialDueDate)
    const hasInvalidRange = (draftStartDate && draftDueDate && draftDueDate < draftStartDate)

    const handleNavigateMonth = (amount) => {
        const nextMonth = new Date(Date.UTC(visibleMonth.year, visibleMonth.month + amount, 1))

        setVisibleMonth({
            year: nextMonth.getUTCFullYear(),
            month: nextMonth.getUTCMonth()
        })
    }

    const handleStartDateChange = (event) => {
        const nextDate = event.target.value

        setDraftStartDate(nextDate)

        if (nextDate && draftDueDate && draftDueDate < nextDate) {
            setDraftDueDate('')
        }

        if (nextDate) {
            setVisibleMonth(getMonthReference(nextDate))
        }
    }

    const handleDueDateChange = (event) => {
        const nextDate = event.target.value

        if (nextDate && draftStartDate && nextDate < draftStartDate) {
            return
        }

        setDraftDueDate(nextDate)

        if (nextDate) {
            setVisibleMonth(getMonthReference(nextDate))
        }
    }

    const handleSelectDate = (date) => {
        if (!draftStartDate || draftDueDate) {
            setDraftStartDate(date)
            setDraftDueDate('')
            return
        }

        if (date < draftStartDate) {
            setDraftStartDate(date)
            setDraftDueDate('')
            return
        }

        setDraftDueDate(date)
    }

    const handleClearStartDate = () => {
        setDraftStartDate('')

        if (draftDueDate) {
            setVisibleMonth(getMonthReference(draftDueDate))
        }
    }

    const handleClearDueDate = () => {
        setDraftDueDate('')
    }

    const handleClear = () => {
        setDraftStartDate('')
        setDraftDueDate('')
    }

    const handleApply = () => {
        if (hasInvalidRange) return

        handleCommit({
            start_date: getDateValue(draftStartDate),
            due_date: getDateValue(draftDueDate)
        })
    }

    if (!editing) {
        if (!hasInitialDates && !hasExecutionInfo) {
            return (
                <EmptyCell
                    column={column}
                    onClick={handleStartEditing}
                />
            )
        }

        return (
            <div
                ref={detailsAnchorRef}
                className="board-cell-deadline-display"
                onPointerEnter={handleDetailsPointerEnter}
                onPointerLeave={scheduleDetailsClose}
                onFocusCapture={handleDetailsFocus}
                onBlurCapture={handleDetailsBlur}
            >
                {hasInitialDates ? (
                    <button
                        type="button"
                        className="board-cell-deadline"
                        onClick={handleStartEditingFromCell}
                        aria-label={`Editar prazo: ${initialStartDate ? formatDateForDisplay(initialStartDate) : 'sem início definido'}; ${initialDueDate ? formatDateForDisplay(initialDueDate) : 'sem vencimento definido'}`}
                    >
                        <CalendarDays size={14} strokeWidth={2} />

                        <span className="board-cell-deadline-text">
                            {initialStartDate && initialDueDate
                                ? `${formatDateForDisplay(initialStartDate)} → ${formatDateForDisplay(initialDueDate)}`
                                : initialStartDate
                                    ? `Início: ${formatDateForDisplay(initialStartDate)}`
                                    : `Vencimento: ${formatDateForDisplay(initialDueDate)}`
                            }
                        </span>
                    </button>
                ) : (
                    <EmptyCell
                        column={column}
                        onClick={handleStartEditingFromCell}
                    />
                )}

                {showDeadlineDetails && createPortal(
                    <div
                        ref={detailsPopoverRef}
                        className="board-cell-deadline-info-popover"
                        style={{
                            top: detailsPosition?.top ?? 0,
                            left: detailsPosition?.left ?? 0,
                            maxHeight: detailsPosition?.maxHeight ?? 'calc(100vh - 16px)',
                            visibility: detailsPosition ? 'visible' : 'hidden'
                        }}
                        onPointerEnter={clearDetailsCloseTimer}
                        onPointerLeave={scheduleDetailsClose}
                        role="tooltip"
                    >
                        <header className="board-cell-deadline-info-header">
                            <div>
                                <CalendarDays size={15} />
                                <strong>Detalhes do prazo</strong>
                            </div>
                        </header>

                        {hasInitialDates && (
                            <>
                                <div className="board-cell-deadline-info-section-title">
                                    Prazo planejado
                                </div>

                                <div className="board-cell-deadline-info-item planned">
                                    <div className="board-cell-deadline-info-label">
                                        <CalendarDays size={14} />
                                        <span>Início previsto</span>
                                    </div>

                                    <div className="board-cell-deadline-info-value">
                                        <strong>
                                            {initialStartDate
                                                ? formatDateForDisplay(initialStartDate)
                                                : 'Não definida'
                                            }
                                        </strong>
                                    </div>
                                </div>

                                <div className="board-cell-deadline-info-item planned">
                                    <div className="board-cell-deadline-info-label">
                                        <CalendarDays size={14} />
                                        <span>Vencimento previsto</span>
                                    </div>

                                    <div className="board-cell-deadline-info-value">
                                        <strong>
                                            {initialDueDate
                                                ? formatDateForDisplay(initialDueDate)
                                                : 'Não definido'
                                            }
                                        </strong>
                                    </div>
                                </div>
                            </>
                        )}

                        {hasExecutionInfo && (
                            <>
                                {hasInitialDates && (
                                    <div className="board-cell-deadline-info-divider" />
                                )}

                                <div className="board-cell-deadline-info-section-title">
                                    <History size={13} />
                                    Execução
                                </div>

                                <div className="board-cell-deadline-info-item">
                                    <div className="board-cell-deadline-info-label">
                                        <Clock3 size={14} />
                                        <span>Iniciado em</span>
                                    </div>

                                    {startedAt ? (
                                        <div className="board-cell-deadline-info-value">
                                            <strong>{startedAt.date}</strong>
                                            <span>{startedAt.time}</span>
                                        </div>
                                    ) : (
                                        <span className="board-cell-deadline-info-empty">
                                            Ainda não iniciado
                                        </span>
                                    )}
                                </div>

                                <div className="board-cell-deadline-info-divider" />

                                <div className="board-cell-deadline-info-item completed">
                                    <div className="board-cell-deadline-info-label">
                                        <CircleCheck size={14} />
                                        <span>Concluído em</span>
                                    </div>

                                    {completedAt ? (
                                        <div className="board-cell-deadline-info-value">
                                            <strong>{completedAt.date}</strong>
                                            <span>{completedAt.time}</span>
                                        </div>
                                    ) : (
                                        <span className="board-cell-deadline-info-empty">
                                            Ainda não concluído
                                        </span>
                                    )}
                                </div>

                                <p className="board-cell-deadline-info-hint">
                                    Informações de execução registradas automaticamente pelo status.
                                </p>
                            </>
                        )}
                    </div>,
                    document.body
                )}
            </div>
        )
    }

    return (
        <>
            <button
                ref={anchorRef}
                type="button"
                className="board-cell board-cell-deadline-editing"
                aria-label={`Fechar edição de ${column.name}`}
                aria-haspopup="dialog"
                aria-expanded="true"
                onClick={handleCancel}
            />

            {createPortal(
                <div
                    ref={calendarRef}
                    className="board-cell-deadline-calendar"
                    style={{
                        top: calendarPosition?.top ?? 0,
                        left: calendarPosition?.left ?? 0,
                        maxHeight: calendarPosition?.maxHeight ?? 'calc(100vh - 16px)',
                        visibility: calendarPosition ? 'visible' : 'hidden'
                    }}
                    role="dialog"
                    aria-label={`Selecionar intervalo de ${column.name}`}
                >
                    <header className="board-cell-deadline-calendar-header">
                        <span>Selecionar período</span>

                        <button
                            type="button"
                            className="board-cell-deadline-icon-button"
                            onClick={handleCancel}
                            disabled={saving}
                            aria-label="Cancelar edição"
                        >
                            <X size={16} />
                        </button>
                    </header>

                    <div className="board-cell-deadline-selection">
                        <div className="board-cell-deadline-selection-field">
                            <label htmlFor={`deadline-start-${column.id}`}>
                                Início
                            </label>

                            <div className="board-cell-deadline-selection-value">
                                <input
                                    ref={startDateInputRef}
                                    id={`deadline-start-${column.id}`}
                                    type="date"
                                    lang="pt-BR"
                                    value={draftStartDate}
                                    onChange={handleStartDateChange}
                                    disabled={saving}
                                    aria-label="Data de início"
                                />

                                {draftStartDate && (
                                    <button
                                        type="button"
                                        onClick={handleClearStartDate}
                                        disabled={saving}
                                        aria-label="Limpar data inicial"
                                    >
                                        <X size={12} />
                                    </button>
                                )}
                            </div>
                        </div>

                        <div className="board-cell-deadline-selection-field">
                            <label htmlFor={`deadline-due-${column.id}`}>
                                Vencimento
                            </label>

                            <div className="board-cell-deadline-selection-value">
                                <input
                                    id={`deadline-due-${column.id}`}
                                    type="date"
                                    lang="pt-BR"
                                    value={draftDueDate}
                                    min={draftStartDate || undefined}
                                    onChange={handleDueDateChange}
                                    disabled={saving}
                                    aria-label="Data de vencimento"
                                />

                                {draftDueDate && (
                                    <button
                                        type="button"
                                        onClick={handleClearDueDate}
                                        disabled={saving}
                                        aria-label="Limpar data final"
                                    >
                                        <X size={12} />
                                    </button>
                                )}
                            </div>
                        </div>
                    </div>

                    <div className="board-cell-deadline-month-navigation">
                        <button
                            type="button"
                            className="board-cell-deadline-icon-button"
                            onClick={() => handleNavigateMonth(-1)}
                            disabled={saving}
                            aria-label="Mês anterior"
                        >
                            <ChevronLeft size={17} />
                        </button>

                        <strong>
                            {monthLabel.charAt(0).toUpperCase() + monthLabel.slice(1)}
                        </strong>

                        <button
                            type="button"
                            className="board-cell-deadline-icon-button"
                            onClick={() => handleNavigateMonth(1)}
                            disabled={saving}
                            aria-label="Próximo mês"
                        >
                            <ChevronRight size={17} />
                        </button>
                    </div>

                    <div className="board-cell-deadline-calendar-grid">
                        {WEEKDAYS.map((weekday) => (
                            <span
                                key={weekday}
                                className="board-cell-deadline-weekday"
                            >
                                {weekday}
                            </span>
                        ))}

                        {calendarDays.map((day, index) => {
                            if (day === null) {
                                return (
                                    <span
                                        key={`empty-${index}`}
                                        className="board-cell-deadline-calendar-empty"
                                    />
                                )
                            }

                            const date = [
                                visibleMonth.year,
                                String(visibleMonth.month + 1).padStart(2, '0'),
                                String(day).padStart(2, '0')
                            ].join('-')

                            const isStart = date === draftStartDate
                            const isEnd = date === draftDueDate

                            const isInRange = (
                                draftStartDate &&
                                draftDueDate &&
                                date > draftStartDate &&
                                date < draftDueDate
                            )

                            const classes = [
                                'board-cell-deadline-day',
                                isStart && 'is-start',
                                isEnd && 'is-end',
                                isInRange && 'is-in-range'
                            ].filter(Boolean).join(' ')

                            return (
                                <button
                                    key={date}
                                    type="button"
                                    className={classes}
                                    onClick={() => handleSelectDate(date)}
                                    disabled={saving}
                                    aria-pressed={isStart || isEnd}
                                    aria-label={`Selecionar ${formatDateForDisplay(date)}`}
                                >
                                    {day}
                                </button>
                            )
                        })}
                    </div>

                    <p className="board-cell-deadline-hint" aria-live="polite">
                        {!draftStartDate
                            ? 'Selecione a data inicial.'
                            : !draftDueDate
                                ? 'Agora selecione a data de vencimento. Você também pode manter somente a data inicial.'
                                : 'Período selecionado.'
                        }
                    </p>

                    <footer className="board-cell-deadline-calendar-footer">
                        <button
                            type="button"
                            className="board-cell-deadline-clear-button"
                            onClick={handleClear}
                            disabled={saving || (!draftStartDate && !draftDueDate)}
                        >
                            Limpar datas
                        </button>

                        <div className="board-cell-deadline-actions">
                            <button
                                type="button"
                                className="board-cell-deadline-cancel-button"
                                onClick={handleCancel}
                                disabled={saving}
                            >
                                Cancelar
                            </button>

                            <button
                                type="button"
                                className="board-cell-deadline-confirm-button"
                                onClick={handleApply}
                                disabled={saving || !hasChanges || hasInvalidRange}
                            >
                                <Check size={14} />
                                {saving ? 'Salvando...' : 'Aplicar'}
                            </button>
                        </div>
                    </footer>
                </div>,
                document.body
            )}
        </>
    )
}
