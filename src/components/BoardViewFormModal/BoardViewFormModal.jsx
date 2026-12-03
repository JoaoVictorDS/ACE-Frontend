
import { useEffect, useId, useRef, useState } from 'react'
import { Filter, Plus, Trash2, X } from 'lucide-react'
import { Button } from '../Button/Button'
import { FormFeedback } from '../FormFeedback/FormFeedback'
import { getErrorMessage } from '../../utils/error'
import './BoardViewFormModal.css'

const FILTER_OPERATORS = Object.freeze({
    TEXT: [
        { value: 'equals', label: 'É igual a' },
        { value: 'not_equals', label: 'Não é igual a' },
        { value: 'contains', label: 'Contém' },
        { value: 'not_contains', label: 'Não contém' },
        { value: 'is_empty', label: 'Está vazio' },
        { value: 'is_not_empty', label: 'Não está vazio' }
    ],
    LONG_TEXT: [
        { value: 'equals', label: 'É igual a' },
        { value: 'not_equals', label: 'Não é igual a' },
        { value: 'contains', label: 'Contém' },
        { value: 'not_contains', label: 'Não contém' },
        { value: 'is_empty', label: 'Está vazio' },
        { value: 'is_not_empty', label: 'Não está vazio' }
    ],
    FORMULA: [
        { value: 'equals', label: 'É igual a' },
        { value: 'not_equals', label: 'Não é igual a' },
        { value: 'contains', label: 'Contém' },
        { value: 'not_contains', label: 'Não contém' },
        { value: 'is_empty', label: 'Está vazio' },
        { value: 'is_not_empty', label: 'Não está vazio' }
    ],
    SELECT: [
        { value: 'is', label: 'É' },
        { value: 'is_not', label: 'Não é' },
        { value: 'is_empty', label: 'Está vazio' },
        { value: 'is_not_empty', label: 'Não está vazio' }
    ],
    STATUS: [
        { value: 'is', label: 'É' },
        { value: 'is_not', label: 'Não é' },
        { value: 'is_empty', label: 'Está vazio' },
        { value: 'is_not_empty', label: 'Não está vazio' }
    ],
    NUMBER: [
        { value: 'equals', label: 'É igual a' },
        { value: 'not_equals', label: 'Não é igual a' },
        { value: 'greater_than', label: 'Maior que' },
        { value: 'less_than', label: 'Menor que' },
        { value: 'is_empty', label: 'Está vazio' },
        { value: 'is_not_empty', label: 'Não está vazio' }
    ],
    DATE: [
        { value: 'is', label: 'É' },
        { value: 'before', label: 'É anterior a' },
        { value: 'after', label: 'É posterior a' },
        { value: 'is_empty', label: 'Está vazia' },
        { value: 'is_not_empty', label: 'Não está vazia' }
    ],
    USER: [
        { value: 'contains', label: 'Contém' },
        { value: 'not_contains', label: 'Não contém' },
        { value: 'is_empty', label: 'Está vazio' },
        { value: 'is_not_empty', label: 'Não está vazio' }
    ]
})

const STATUS_OPTIONS = [
    { value: 'NOT_STARTED', label: 'Não iniciado' },
    { value: 'IN_PROGRESS', label: 'Em andamento' },
    { value: 'WAITING', label: 'Aguardando' },
    { value: 'BLOCKED', label: 'Bloqueado' },
    { value: 'COMPLETED', label: 'Concluído' },
    { value: 'CANCELED', label: 'Cancelado' }
]

const EMPTY_OPERATORS = new Set([
    'is_empty',
    'is_not_empty'
])

const getInitialOperator = (dataType) => {
    return FILTER_OPERATORS[dataType]?.[0]?.value ?? ''
}

export const BoardViewFormModal = ({ view = null, columns = [], boardMembers = [], onSubmit, onClose }) => {
    const dialogRef = useRef(null)
    const nameInputRef = useRef(null)
    const nextConditionIdRef = useRef(0)

    const titleId = useId()
    const descriptionId = useId()
    const nameId = useId()
    const logicId = useId()

    const [name, setName] = useState(view?.name ?? '')
    const [logic, setLogic] = useState(view?.filters?.logic === 'OR' ? 'OR' : 'AND')

    const [conditions, setConditions] = useState(() => {
        if (!Array.isArray(view?.filters?.conditions)) return []

        return view.filters.conditions.map((condition) => ({
            ...condition,
            value: condition.value == null ? '' : String(condition.value),
            _key: nextConditionIdRef.current++
        }))
    })

    const [isSubmitting, setIsSubmitting] = useState(false)
    const [submitError, setSubmitError] = useState(null)

    const isEditing = Boolean(view)

    const availableColumns = [...columns]
        .filter((column) => !column.deleted_at)
        .sort((a, b) => a.order - b.order || a.id - b.id)

    const columnsMap = new Map(availableColumns.map((column) => [Number(column.id), column]))

    useEffect(() => {
        const dialog = dialogRef.current

        if (dialog && !dialog.open) {
            dialog.showModal()
        }

        return () => {
            if (dialog?.open) {
                dialog.close()
            }
        }
    }, [])

    const handleClose = () => {
        if (!isSubmitting) {
            onClose()
        }
    }

    const handleAddCondition = () => {
        const firstColumn = availableColumns[0]

        if (!firstColumn) {
            setSubmitError('Não há colunas disponíveis para criar filtros.')
            return
        }

        setConditions((current) => [
            ...current,
            {
                _key: nextConditionIdRef.current++,
                column_id: firstColumn.id,
                operator: getInitialOperator(firstColumn.data_type),
                value: ''
            }
        ])

        setSubmitError(null)
    }

    const handleRemoveCondition = (conditionKey) => {
        setConditions((current) => current.filter((condition) => condition._key !== conditionKey))

        setSubmitError(null)
    }

    const handleColumnChange = (conditionKey, columnId) => {
        const column = columnsMap.get(Number(columnId))

        if (!column) return

        setConditions((current) => current.map((condition) => condition._key === conditionKey
            ? {
                ...condition,
                column_id: column.id,
                operator: getInitialOperator(column.data_type),
                value: ''
            }
            : condition
        ))

        setSubmitError(null)
    }

    const handleOperatorChange = (conditionKey, operator) => {
        setConditions((current) => current.map((condition) => condition._key === conditionKey
            ? { ...condition, operator, value: '' }
            : condition
        ))

        setSubmitError(null)
    }

    const handleValueChange = (conditionKey, value) => {
        setConditions((current) => current.map((condition) => condition._key === conditionKey
            ? { ...condition, value }
            : condition
        ))

        setSubmitError(null)
    }

    const renderValueInput = (condition, column) => {
        const inputId = `${nameId}-value-${condition._key}`

        if (condition.operator === 'is_empty' ||
            condition.operator === 'is_not_empty') {
            return null
        }

        if (column.data_type === 'SELECT' || column.data_type === 'STATUS' || column.data_type === 'USER') {
            let options = []

            if (column.data_type === 'SELECT') {
                options = (column.options ?? []).map((option) => ({
                    value: option,
                    label: option
                }))
            }

            if (column.data_type === 'STATUS') {
                options = STATUS_OPTIONS
            }

            if (column.data_type === 'USER') {
                options = boardMembers.map((member) => ({
                    value: String(member.user_id),
                    label: `${member.user?.name ?? `Usuário #${member.user_id}`} · ${member.role}`
                }))
            }

            return (
                <select
                    id={inputId}
                    value={condition.value}
                    onChange={(event) => handleValueChange(condition._key, event.target.value)}
                    disabled={isSubmitting}
                    required
                >
                    <option value="">Selecione um valor</option>

                    {options.map((option) => (
                        <option key={option.value} value={option.value}>
                            {option.label}
                        </option>
                    ))}
                </select>
            )
        }

        return (
            <input
                id={inputId}
                type={
                    column.data_type === 'NUMBER'
                        ? 'number'
                        : column.data_type === 'DATE'
                            ? 'date'
                            : 'text'
                }
                step={column.data_type === 'NUMBER' ? 'any' : undefined}
                value={condition.value}
                onChange={(event) => handleValueChange(condition._key, event.target.value)}
                placeholder={
                    column.data_type === 'NUMBER'
                        ? 'Informe um número'
                        : column.data_type === 'DATE'
                            ? undefined
                            : 'Informe um valor'
                }
                disabled={isSubmitting}
                required
            />
        )
    }

    const handleSubmit = async (event) => {
        event.preventDefault()

        if (isSubmitting) return

        const normalizedName = name.trim()

        if (!normalizedName) {
            nameInputRef.current?.setCustomValidity(
                'Informe o nome da visualização.'
            )
            nameInputRef.current?.reportValidity()
            nameInputRef.current?.setCustomValidity('')
            return
        }

        for (const condition of conditions) {
            const column = columnsMap.get(Number(condition.column_id))

            if (!column || !FILTER_OPERATORS[column.data_type]?.some(
                (operator) => operator.value === condition.operator
            )) {
                setSubmitError('Uma das condições possui uma coluna ou operador inválido.')
                return
            }

            if (
                !EMPTY_OPERATORS.has(condition.operator) &&
                !String(condition.value ?? '').trim()
            ) {
                setSubmitError(`Informe um valor para a coluna "${column.name}".`)
                return
            }
        }

        const normalizedConditions = conditions.map((condition) => {
            const normalizedCondition = {
                column_id: Number(condition.column_id),
                operator: condition.operator
            }

            if (!EMPTY_OPERATORS.has(condition.operator)) {
                normalizedCondition.value = String(condition.value).trim()
            }

            return normalizedCondition
        })

        const filters = {
            version: 1,
            logic,
            conditions: normalizedConditions
        }

        setIsSubmitting(true)
        setSubmitError(null)

        try {
            await onSubmit({
                view_id: view ? view.id : undefined,
                name: normalizedName,
                filters
            })

            onClose()
        } catch (err) {
            setSubmitError(getErrorMessage(err))
        } finally {
            setIsSubmitting(false)
        }
    }

    return (
        <dialog
            ref={dialogRef}
            className="board-view-form-modal"
            aria-labelledby={titleId}
            aria-describedby={descriptionId}
            onCancel={(event) => {
                event.preventDefault()
                handleClose()
            }}
            onClick={(event) => {
                if (event.target === event.currentTarget) {
                    handleClose()
                }
            }}
        >
            <div className="board-view-form-modal-content">
                <header className="board-view-form-modal-header">
                    <div className="board-view-form-modal-heading">
                        <div className="board-view-form-modal-icon">
                            <Filter size={20} strokeWidth={1.9} />
                        </div>

                        <div>
                            <h2 id={titleId}>
                                {isEditing ? 'Configurar visualização' : 'Nova visualização'}
                            </h2>

                            <p id={descriptionId}>
                                {isEditing
                                    ? 'Altere o nome e os filtros desta visualização.'
                                    : 'Crie uma visualização personalizada para este board.'}
                            </p>
                        </div>
                    </div>

                    <Button
                        type="button"
                        variant="secondary"
                        onClick={handleClose}
                        disabled={isSubmitting}
                        aria-label="Fechar modal"
                    >
                        <X size={18} />
                    </Button>
                </header>

                <form
                    className="board-view-form-modal-form"
                    onSubmit={handleSubmit}
                >
                    <div className="board-view-form-modal-body">
                        <div className="board-view-form-modal-field">
                            <label htmlFor={nameId}>
                                Nome da visualização
                            </label>

                            <input
                                ref={nameInputRef}
                                id={nameId}
                                type="text"
                                value={name}
                                onChange={(event) => {
                                    setName(event.target.value)
                                    setSubmitError(null)
                                }}
                                placeholder="Ex.: Processos em andamento"
                                maxLength={100}
                                required
                                disabled={isSubmitting}
                                autoFocus
                            />
                        </div>

                        <section className="board-view-form-modal-filters">
                            <div className="board-view-form-modal-section-heading">
                                <div>
                                    <h3>Filtros</h3>
                                    <p>
                                        Defina quais itens devem aparecer nesta visualização.
                                    </p>
                                </div>

                                <Button
                                    type="button"
                                    variant="secondary"
                                    onClick={handleAddCondition}
                                    disabled={isSubmitting || availableColumns.length === 0}
                                >
                                    <Plus size={15} />
                                    Adicionar filtro
                                </Button>
                            </div>

                            {conditions.length === 0 ? (
                                <div className="board-view-form-modal-empty">
                                    <Filter size={24} strokeWidth={1.6} />

                                    <strong>Nenhum filtro adicionado</strong>

                                    <span>
                                        Esta visualização exibirá todos os itens do board.
                                    </span>
                                </div>
                            ) : (
                                <>
                                    <div className="board-view-form-modal-logic">
                                        <label id={logicId}>
                                            Aplicar condições com
                                        </label>

                                        <div
                                            className="board-view-form-modal-logic-options"
                                            role="group"
                                            aria-labelledby={logicId}
                                        >
                                            <button
                                                type="button"
                                                className={logic === 'AND' ? 'is-active' : ''}
                                                onClick={() => setLogic('AND')}
                                                disabled={isSubmitting}
                                                aria-pressed={logic === 'AND'}
                                            >
                                                Todas (E)
                                            </button>

                                            <button
                                                type="button"
                                                className={logic === 'OR' ? 'is-active' : ''}
                                                onClick={() => setLogic('OR')}
                                                disabled={isSubmitting}
                                                aria-pressed={logic === 'OR'}
                                            >
                                                Qualquer (OU)
                                            </button>
                                        </div>
                                    </div>

                                    <div className="board-view-form-modal-condition-list">
                                        {conditions.map((condition, index) => {
                                            const column = columnsMap.get(Number(condition.column_id))
                                            const operators = column
                                                ? FILTER_OPERATORS[column.data_type] ?? []
                                                : []

                                            return (
                                                <div
                                                    key={condition._key}
                                                    className="board-view-form-modal-condition"
                                                >
                                                    <div className="board-view-form-modal-condition-heading">
                                                        <span>
                                                            Condição {index + 1}
                                                        </span>

                                                        <button
                                                            type="button"
                                                            className="board-view-form-modal-remove"
                                                            onClick={() => handleRemoveCondition(condition._key)}
                                                            disabled={isSubmitting}
                                                            title="Remover filtro"
                                                            aria-label={`Remover condição ${index + 1}`}
                                                        >
                                                            <Trash2 size={15} />
                                                        </button>
                                                    </div>

                                                    <div className="board-view-form-modal-condition-fields">
                                                        <div className="board-view-form-modal-field">
                                                            <label htmlFor={`${nameId}-column-${condition._key}`}>
                                                                Coluna
                                                            </label>

                                                            <select
                                                                id={`${nameId}-column-${condition._key}`}
                                                                value={String(condition.column_id)}
                                                                onChange={(event) => handleColumnChange(condition._key, event.target.value)}
                                                                disabled={isSubmitting}
                                                                required
                                                            >
                                                                {availableColumns.map((item) => (
                                                                    <option key={item.id} value={item.id}>
                                                                        {item.name}
                                                                    </option>
                                                                ))}
                                                            </select>
                                                        </div>

                                                        <div className="board-view-form-modal-field">
                                                            <label htmlFor={`${nameId}-operator-${condition._key}`}>
                                                                Condição
                                                            </label>

                                                            <select
                                                                id={`${nameId}-operator-${condition._key}`}
                                                                value={condition.operator}
                                                                onChange={(event) => handleOperatorChange(condition._key, event.target.value)}
                                                                disabled={isSubmitting || operators.length === 0}
                                                                required
                                                            >
                                                                {operators.map((operator) => (
                                                                    <option key={operator.value} value={operator.value}>
                                                                        {operator.label}
                                                                    </option>
                                                                ))}
                                                            </select>
                                                        </div>

                                                        {column && !EMPTY_OPERATORS.has(condition.operator) && (
                                                            <div className="board-view-form-modal-field board-view-form-modal-value-field">
                                                                <label htmlFor={`${nameId}-value-${condition._key}`}>
                                                                    Valor
                                                                </label>

                                                                {renderValueInput(condition, column)}
                                                            </div>
                                                        )}

                                                        {!column && (
                                                            <span className="board-view-form-modal-field-hint">
                                                                A coluna desta condição não está disponível.
                                                            </span>
                                                        )}
                                                    </div>
                                                </div>
                                            )
                                        })}
                                    </div>
                                </>
                            )}
                        </section>
                    </div>

                    <footer className="board-view-form-modal-footer">
                        {submitError && (
                            <FormFeedback type="error">
                                {submitError}
                            </FormFeedback>
                        )}

                        <div className="board-view-form-modal-actions">
                            <Button
                                type="button"
                                variant="secondary"
                                onClick={handleClose}
                                disabled={isSubmitting}
                            >
                                Cancelar
                            </Button>

                            <Button
                                type="submit"
                                variant="primary"
                                disabled={isSubmitting}
                            >
                                {isSubmitting
                                    ? 'Salvando...'
                                    : isEditing
                                        ? 'Salvar alterações'
                                        : 'Criar visualização'
                                }
                            </Button>
                        </div>
                    </footer>
                </form>
            </div>
        </dialog>
    )
}
