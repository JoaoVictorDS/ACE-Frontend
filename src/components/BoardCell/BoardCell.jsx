import { useEffect, useRef, useState } from 'react'
import { FormulaCell } from './types/FormulaCell'
import { LongTextCell } from './types/LongTextCell'
import { NumberCell } from './types/NumberCell'
import { DateCell } from './types/DateCell'
import { SelectCell } from './types/SelectCell'
import { UserCell } from './types/UserCell'
import { TextCell } from './types/TextCell'
import { StatusCell } from './types/StatusCell'
import { DeadlineCell } from './types/DeadlineCell'
import './BoardCell.css'

const EMPTY_DEADLINE_VALUE = Object.freeze({
    start_date: null,
    due_date: null
})

const normalizeDeadlineDate = (value) => {
    return typeof value === 'string' && value
        ? value.slice(0, 10)
        : null
}

const hasSameDeadlineDates = (first, second) => {
    return (
        normalizeDeadlineDate(first?.start_date) === normalizeDeadlineDate(second?.start_date) &&
        normalizeDeadlineDate(first?.due_date) === normalizeDeadlineDate(second?.due_date)
    )
}

export const BoardCell = ({ column, item, users, onCommit }) => {
    const itemValue = item.item_values?.find((v) => v.column_id === column.id)
    const isItemCreatedAt = (column.data_type === 'DATE' && column.settings?.date?.mode === 'ITEM_CREATED_AT')
    const isDeadline = column.data_type === 'DEADLINE'
    const rawDeadlineValue = itemValue?.value
    const initialValue = isItemCreatedAt
        ? item.created_at ?? ''
        : isDeadline
            ? (
                rawDeadlineValue && typeof rawDeadlineValue === 'object' && !Array.isArray(rawDeadlineValue)
                    ? rawDeadlineValue
                    : EMPTY_DEADLINE_VALUE
            )
            : itemValue?.value ?? ''

    const [editing, setEditing] = useState(false)
    const [value, setValue] = useState(initialValue)
    const [saving, setSaving] = useState(false)

    const inputRef = useRef(null)

    useEffect(() => {
        if (isItemCreatedAt) {
            setEditing(false)
            setValue(initialValue)
            return
        }

        if (!editing) {
            setValue(initialValue)
        }
    }, [initialValue, editing, isItemCreatedAt])

    useEffect(() => {
        if (editing && !isItemCreatedAt) {
            inputRef.current?.focus()

            if (!['SELECT', 'STATUS'].includes(column.data_type)) {
                inputRef.current?.select()
            }
        }
    }, [editing, column.data_type, isItemCreatedAt])

    const handleStartEditing = () => {
        if (saving || column.data_type === 'FORMULA' || isItemCreatedAt) return
        setValue(initialValue)
        setEditing(true)
    }

    const handleCancel = () => {
        setValue(initialValue)
        setEditing(false)
    }

    const handleCommit = async (nextValue = value) => {
        if (saving) return

        const isUnchanged = column.data_type === 'DEADLINE'
            ? hasSameDeadlineDates(nextValue, initialValue)
            : nextValue === initialValue

        if (isUnchanged) {
            setEditing(false)
            return
        }

        try {
            setValue(nextValue)
            setSaving(true)

            await onCommit({ item, column, value: nextValue })

            setEditing(false)
        } catch {
            // Mantém em edição caso falhe
        } finally {
            setSaving(false)
        }
    }

    const handleKeyDown = async (event) => {
        if (event.key === 'Enter') {

            if (event.shiftKey) return
            event.preventDefault()
            await handleCommit()
        }
        if (event.key === 'Escape') {
            event.preventDefault()
            handleCancel()
        }
    }

    const cellProps = {
        value, setValue, initialValue, editing, saving, inputRef, users, column, handleStartEditing, handleCancel, handleCommit, handleKeyDown
    }

    switch (column.data_type) {
        case 'FORMULA': return <FormulaCell {...cellProps} />
        case 'LONG_TEXT': return <LongTextCell {...cellProps} />
        case 'NUMBER': return <NumberCell {...cellProps} />
        case 'DATE': return <DateCell {...cellProps} />
        case 'DEADLINE': return <DeadlineCell {...cellProps} />
        case 'STATUS': return <StatusCell {...cellProps} />
        case 'SELECT': return <SelectCell {...cellProps} />
        case 'USER': return <UserCell {...cellProps} />
        case 'TEXT':
        default: return <TextCell {...cellProps} />
    }
}