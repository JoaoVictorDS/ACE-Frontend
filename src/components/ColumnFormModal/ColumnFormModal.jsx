import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { Columns3, Search, X } from 'lucide-react'
import { UserAvatar } from '../UserAvatar/UserAvatar'
import { normalizeText } from '../../utils/text'
import { Button } from '../Button/Button'
import { FormFeedback } from '../FormFeedback/FormFeedback'
import { getErrorMessage } from '../../utils/error'
import './ColumnFormModal.css'

const COLUMN_TYPES = [
    { value: 'TEXT', label: 'Texto' },
    { value: 'LONG_TEXT', label: 'Texto longo' },
    { value: 'NUMBER', label: 'Número' },
    { value: 'DATE', label: 'Data' },
    { value: 'DEADLINE', label: 'Prazo' },
    { value: 'STATUS', label: 'Status' },
    { value: 'SELECT', label: 'Seleção' },
    { value: 'USER', label: 'Usuário' },
    { value: 'FORMULA', label: 'Fórmula' },
]

const NUMBER_DEFAULT_PATTERNS = {
    INTEGER: /^-?\d+$/,
    DECIMAL: /^-?\d+(?:\.\d+)?$/
}

const STATUS_DEFAULT_OPTIONS = [
    { value: 'NOT_STARTED', label: 'Não iniciado' },
    { value: 'IN_PROGRESS', label: 'Em andamento' },
    { value: 'WAITING', label: 'Aguardando' },
    { value: 'BLOCKED', label: 'Bloqueado' },
    { value: 'COMPLETED', label: 'Concluído' },
    { value: 'CANCELED', label: 'Cancelado' }
]

const DEADLINE_HOLIDAY_OPTIONS = [
    { value: 'NATIONAL', label: 'Feriados nacionais' },
    { value: 'STATE', label: 'Feriados estaduais' },
    { value: 'CUSTOM', label: 'Feriados personalizados', disabled: true }
]

export const ColumnFormModal = ({ column = null, columns = [], boardMembers = [], onSubmit, onClose }) => {
    const dialogRef = useRef(null)
    const nameInputRef = useRef(null)

    const titleId = useId()
    const nameId = useId()
    const dataTypeId = useId()
    const optionsId = useId()
    const formulaId = useId()
    const descriptionId = useId()
    const defaultValueId = useId()
    const numberFormatId = useId()
    const dateModeId = useId()
    const statusColumnIdId = useId()
    const deadlineNumberColumnIdId = useId()
    const deadlineStatusColumnIdId = useId()
    const includeStartDateId = useId()
    const countWeekendsId = useId()
    const holidaySourcesId = useId()
    const userDefaultValueId = useId()
    const userDefaultSearchId = useId()
    const userDefaultLabelId = useId()

    const [name, setName] = useState(column?.name ?? '')
    const [dataType, setDataType] = useState(column?.data_type ?? 'TEXT')
    const [optionsText, setOptionsText] = useState(column?.options?.join('\n') ?? '')
    const [formulaExpression, setFormulaExpression] = useState(column?.formula_expression ?? '')
    const [statusColumnId, setStatusColumnId] = useState(column?.settings?.date?.status_column_id != null ? String(column.settings.date.status_column_id) : '')
    const [deadlineNumberColumnId, setDeadlineNumberColumnId] = useState(column?.settings?.deadline?.number_column_id != null ? String(column.settings.deadline.number_column_id) : '')
    const [deadlineStatusColumnId, setDeadlineStatusColumnId] = useState(column?.settings?.deadline?.status_column_id != null ? String(column.settings.deadline.status_column_id) : '')
    const [includeStartDate, setIncludeStartDate] = useState(column?.settings?.deadline?.include_start_date ?? false)
    const [countWeekends, setCountWeekends] = useState(column?.settings?.deadline?.count_weekends ?? false)
    const [holidaySources, setHolidaySources] = useState(() => (Array.isArray(column?.settings?.deadline?.holiday_sources) ? column.settings.deadline.holiday_sources : []))
    const [userSearch, setUserSearch] = useState('')

    const [isSubmitting, setIsSubmitting] = useState(false)
    const [submitError, setSubmitError] = useState(null)

    const [defaultValue, setDefaultValue] = useState(() => {
        if (column?.data_type === 'TEXT') {
            return column.settings?.text?.default_value ?? ''
        }

        if (column?.data_type === 'LONG_TEXT') {
            return column.settings?.long_text?.default_value ?? ''
        }

        if (column?.data_type === 'SELECT') {
            return column.settings?.select?.default_value ?? ''
        }

        if (column?.data_type === 'NUMBER') {
            return column.settings?.number?.default_value ?? ''
        }

        if (column?.data_type === 'DATE') {
            return column.settings?.date?.default_value?.slice(0, 10) ?? ''
        }

        if (column?.data_type === 'STATUS') {
            return column.settings?.status?.default_value ?? ''
        }

        return ''
    })
    const [defaultUserIds, setDefaultUserIds] = useState(() => {
        const userIds = column?.settings?.user?.default_value

        return Array.isArray(userIds)
            ? userIds.map(String)
            : []
    })

    const [numberFormat, setNumberFormat] = useState(column?.settings?.number?.format ?? 'DECIMAL')
    const [dateMode, setDateMode] = useState(column?.settings?.date?.mode ?? 'MANUAL')

    const normalizedOptions = optionsText
        .split('\n')
        .map((option) => option.trim())
        .filter(Boolean)

    const filteredBoardMembers = useMemo(() => {
        const normalizedSearch = normalizeText(userSearch.trim())

        if (!normalizedSearch) {
            return boardMembers
        }

        return boardMembers.filter((member) => {
            const searchableText = normalizeText(`${member.user?.name ?? ''} ${member.user?.email ?? ''}`)

            return searchableText.includes(normalizedSearch)
        })
    }, [boardMembers, userSearch])

    const statusColumns = columns.filter(({ data_type, deleted_at }) => data_type === 'STATUS' && !deleted_at)
    const integerNumberColumns = columns.filter(({ data_type, deleted_at, settings }) => (data_type === 'NUMBER' && !deleted_at && settings?.number?.format === 'INTEGER'))

    const isEditing = Boolean(column)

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

    const handleSubmit = async (event) => {
        event.preventDefault()

        if (isSubmitting) {
            return
        }

        const normalizedName = name.trim()

        if (!normalizedName) {
            nameInputRef.current?.setCustomValidity('Informe o nome da coluna.')
            nameInputRef.current?.reportValidity()
            nameInputRef.current?.setCustomValidity('')
            return
        }

        const options = normalizedOptions

        if (dataType === 'SELECT' && options.length === 0) {
            setSubmitError('Informe pelo menos uma opção para a coluna de seleção.')
            return
        }

        const normalizedFormula = formulaExpression.trim()

        if (dataType === 'FORMULA' && !normalizedFormula) {
            setSubmitError('Informe a expressão da fórmula.')
            return
        }

        const normalizedDefaultValue = defaultValue.trim()

        if (dataType === 'NUMBER' && normalizedDefaultValue && !NUMBER_DEFAULT_PATTERNS[numberFormat].test(normalizedDefaultValue)) {
            setSubmitError(
                numberFormat === 'INTEGER'
                    ? 'O valor padrão precisa ser um número inteiro válido.'
                    : 'O valor padrão precisa ser um número decimal válido.'
            )
            return
        }

        if (dataType === 'SELECT' && normalizedDefaultValue && !options.includes(normalizedDefaultValue)) {
            setSubmitError('O valor padrão precisa corresponder a uma das opções cadastradas.')
            return
        }

        if (dataType === 'DATE' && dateMode === 'COMPLETION_DATE') {
            const isValidStatusColumn = statusColumns.some(({ id }) => String(id) === statusColumnId)

            if (!isValidStatusColumn) {
                setSubmitError('Selecione uma coluna STATUS válida para associar à data de conclusão.')
                return
            }
        }

        if (dataType === 'DEADLINE') {
            if (deadlineNumberColumnId && !integerNumberColumns.some(({ id }) => String(id) === deadlineNumberColumnId)) {
                setSubmitError('Selecione uma coluna NUMBER ativa configurada como INTEGER.')
                return
            }

            if (deadlineStatusColumnId && !statusColumns.some(({ id }) => String(id) === deadlineStatusColumnId)) {
                setSubmitError('Selecione uma coluna STATUS válida para associar ao prazo.')
                return
            }
        }

        let settings

        if (dataType === 'TEXT') {
            settings = normalizedDefaultValue
                ? {
                    version: 1,
                    text: {
                        default_value: normalizedDefaultValue
                    }
                }
                : null
        } else if (dataType === 'LONG_TEXT') {
            settings = normalizedDefaultValue
                ? {
                    version: 1,
                    long_text: {
                        default_value: normalizedDefaultValue
                    }
                }
                : null
        } else if (dataType === 'SELECT') {
            settings = normalizedDefaultValue
                ? {
                    version: 1,
                    select: {
                        default_value: normalizedDefaultValue
                    }
                }
                : null
        } else if (dataType === 'NUMBER') {
            settings = {
                version: 1,
                number: {
                    format: numberFormat,
                    ...(normalizedDefaultValue
                        ? { default_value: normalizedDefaultValue }
                        : {})
                }
            }
        } else if (dataType === 'DATE') {
            settings = {
                version: 1,
                date: {
                    mode: dateMode,
                    ...(dateMode === 'MANUAL' && normalizedDefaultValue
                        ? { default_value: `${normalizedDefaultValue}T00:00:00.000Z` }
                        : {}),
                    ...(dateMode === 'COMPLETION_DATE'
                        ? { status_column_id: Number(statusColumnId) }
                        : {})
                }
            }
        } else if (dataType === 'DEADLINE') {
            settings = {
                version: 1,
                deadline: {
                    ...(deadlineNumberColumnId
                        ? { number_column_id: Number(deadlineNumberColumnId) }
                        : {}),
                    ...(deadlineStatusColumnId
                        ? { status_column_id: Number(deadlineStatusColumnId) }
                        : {}),
                    include_start_date: includeStartDate,
                    count_weekends: countWeekends,
                    holiday_sources: holidaySources
                }
            }
        } else if (dataType === 'STATUS') {
            settings = normalizedDefaultValue
                ? {
                    version: 1,
                    status: {
                        default_value: normalizedDefaultValue
                    }
                }
                : null
        } else if (dataType === 'USER') {
            settings = defaultUserIds.length > 0
                ? {
                    version: 1,
                    user: {
                        default_value: defaultUserIds.map(Number)
                    }
                }
                : null
        }

        setIsSubmitting(true)
        setSubmitError(null)

        try {
            await onSubmit({
                column_id: column ? column.id : undefined,
                name: normalizedName,
                data_type: dataType,
                options: dataType === 'SELECT' ? options : undefined,
                formula_expression: dataType === 'FORMULA'
                    ? normalizedFormula
                    : undefined,
                ...(dataType === 'TEXT' ||
                    dataType === 'LONG_TEXT' ||
                    dataType === 'SELECT' ||
                    dataType === 'NUMBER' ||
                    dataType === 'DATE' ||
                    dataType === 'DEADLINE' ||
                    dataType === 'STATUS' ||
                    dataType === 'USER'
                    ? { settings }
                    : {})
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
            className="column-form-modal"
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
            <div className="column-form-modal-content">
                <header className="column-form-modal-header">
                    <div className="column-form-modal-heading">
                        <div className="column-form-modal-icon">
                            <Columns3 size={20} strokeWidth={1.9} />
                        </div>

                        <div>
                            <h2 id={titleId}>
                                {isEditing ? 'Configurar coluna' : 'Nova coluna'}
                            </h2>

                            <p aria-describedby={descriptionId}>
                                {isEditing
                                    ? 'Altere as propriedades desta coluna.'
                                    : 'Defina o nome e o tipo de dado da nova coluna.'}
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
                    className="column-form-modal-form"
                    onSubmit={handleSubmit}
                >
                    <div className="column-form-modal-body">
                        <div className="column-form-modal-field">
                            <label htmlFor={nameId}>
                                Nome da coluna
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
                                placeholder="Ex.: Data"
                                maxLength={100}
                                required
                                disabled={isSubmitting}
                                autoFocus
                            />
                        </div>

                        <div className="column-form-modal-field">
                            <label htmlFor={dataTypeId}>
                                Tipo de dado
                            </label>

                            <select
                                id={dataTypeId}
                                value={dataType}
                                onChange={(event) => {
                                    const nextDataType = event.target.value

                                    if (nextDataType !== dataType) {
                                        setDefaultValue('')
                                        setDefaultUserIds([])

                                        if (nextDataType === 'NUMBER') {
                                            setNumberFormat('DECIMAL')
                                        }

                                        if (nextDataType === 'DATE') {
                                            setDateMode('MANUAL')
                                        }
                                    }

                                    setDataType(nextDataType)
                                    setSubmitError(null)
                                }}
                                disabled={isSubmitting}
                                required
                            >
                                {COLUMN_TYPES.map((type) => (
                                    <option
                                        key={type.value}
                                        value={type.value}
                                    >
                                        {type.label}
                                    </option>
                                ))}
                            </select>

                            <span className="column-form-modal-field-hint">
                                Alterar o tipo pode afetar a interpretação dos valores existentes.
                            </span>
                        </div>

                        {(dataType === 'TEXT' || dataType === 'LONG_TEXT') && (
                            <div className="column-form-modal-field">
                                <label htmlFor={defaultValueId}>
                                    Valor padrão (opcional)
                                </label>

                                {dataType === 'TEXT' ? (
                                    <input
                                        id={defaultValueId}
                                        type="text"
                                        value={defaultValue}
                                        onChange={(event) => {
                                            setDefaultValue(event.target.value)
                                            setSubmitError(null)
                                        }}
                                        placeholder="Informe um texto padrão"
                                        disabled={isSubmitting}
                                    />
                                ) : (
                                    <textarea
                                        id={defaultValueId}
                                        value={defaultValue}
                                        onChange={(event) => {
                                            setDefaultValue(event.target.value)
                                            setSubmitError(null)
                                        }}
                                        placeholder="Informe uma descrição padrão"
                                        rows={4}
                                        disabled={isSubmitting}
                                    />
                                )}

                                <span className="column-form-modal-field-hint">
                                    Aplicado somente aos novos itens. Cada item poderá ter seu próprio valor.
                                </span>
                            </div>
                        )}

                        {dataType === 'NUMBER' && (
                            <>
                                <div className="column-form-modal-field">
                                    <label htmlFor={numberFormatId}>
                                        Formato numérico
                                    </label>

                                    <select
                                        id={numberFormatId}
                                        value={numberFormat}
                                        onChange={(event) => {
                                            setNumberFormat(event.target.value)
                                            setSubmitError(null)
                                        }}
                                        disabled={isSubmitting}
                                        required
                                    >
                                        <option value="INTEGER">
                                            Inteiro
                                        </option>

                                        <option value="DECIMAL">
                                            Decimal
                                        </option>
                                    </select>

                                    <span className="column-form-modal-field-hint">
                                        {numberFormat === 'INTEGER'
                                            ? 'Aceita somente números inteiros.'
                                            : 'Aceita números inteiros ou decimais. Utilize ponto como separador decimal.'}
                                    </span>
                                </div>

                                <div className="column-form-modal-field">
                                    <label htmlFor={defaultValueId}>
                                        Valor padrão (opcional)
                                    </label>

                                    <input
                                        id={defaultValueId}
                                        type="text"
                                        inputMode={numberFormat === 'INTEGER' ? 'numeric' : 'decimal'}
                                        value={defaultValue}
                                        onChange={(event) => {
                                            setDefaultValue(event.target.value)
                                            setSubmitError(null)
                                        }}
                                        placeholder="Ex.: 150 ou 150.50"
                                        disabled={isSubmitting}
                                    />

                                    <span className="column-form-modal-field-hint">
                                        Aplicado somente aos novos itens. Cada item poderá ter seu próprio valor.
                                    </span>
                                </div>
                            </>
                        )}

                        {dataType === 'DATE' && (
                            <>
                                <div className="column-form-modal-field">
                                    <label htmlFor={dateModeId}>
                                        Comportamento da data
                                    </label>

                                    <select
                                        id={dateModeId}
                                        value={dateMode}
                                        onChange={(event) => {
                                            const nextMode = event.target.value

                                            if (nextMode !== 'MANUAL') {
                                                setDefaultValue('')
                                            }

                                            setDateMode(nextMode)
                                            setSubmitError(null)
                                        }}
                                        disabled={isSubmitting}
                                        required
                                    >
                                        <option value="MANUAL">
                                            Data manual
                                        </option>

                                        <option value="ITEM_CREATED_AT">
                                            Data de criação do item
                                        </option>

                                        <option value="TODAY_ON_CREATE">
                                            Data de hoje na criação do item
                                        </option>

                                        <option value="COMPLETION_DATE">
                                            Data de conclusão
                                        </option>
                                    </select>

                                    <span className="column-form-modal-field-hint">
                                        {dateMode === 'MANUAL'
                                            ? 'A data será informada manualmente em cada item.'
                                            : dateMode === 'TODAY_ON_CREATE'
                                                ? 'A data será preenchida automaticamente com o dia da criação do item, mas poderá ser alterada posteriormente.'
                                                : dateMode === 'ITEM_CREATED_AT'
                                                    ? 'A data será obtida automaticamente a partir da criação do item e não poderá ser editada.'
                                                    : 'A data será preenchida automaticamente quando o item entrar no status Concluído da coluna STATUS selecionada.'
                                        }
                                    </span>
                                </div>

                                {dateMode === 'MANUAL' ? (
                                    <div className="column-form-modal-field">
                                        <label htmlFor={defaultValueId}>
                                            Data padrão (opcional)
                                        </label>

                                        <input
                                            id={defaultValueId}
                                            type="date"
                                            value={defaultValue}
                                            onChange={(event) => {
                                                setDefaultValue(event.target.value)
                                                setSubmitError(null)
                                            }}
                                            disabled={isSubmitting}
                                        />

                                        <span className="column-form-modal-field-hint">
                                            Aplicada somente aos novos itens. Cada item poderá ter sua própria data.
                                        </span>
                                    </div>
                                ) : dateMode === 'TODAY_ON_CREATE' ? (
                                    <span className="column-form-modal-field-hint">
                                        Cada item receberá inicialmente a data do dia em que for criado. Depois, você poderá alterar essa data normalmente.
                                    </span>
                                ) : dateMode === 'COMPLETION_DATE' ? (
                                    <div className="column-form-modal-field">
                                        <label htmlFor={statusColumnIdId}>
                                            Coluna STATUS associada
                                        </label>

                                        <select
                                            id={statusColumnIdId}
                                            value={statusColumnId}
                                            onChange={(event) => {
                                                setStatusColumnId(event.target.value)
                                                setSubmitError(null)
                                            }}
                                            disabled={isSubmitting || statusColumns.length === 0}
                                            required
                                        >
                                            <option value="">
                                                Selecione uma coluna STATUS
                                            </option>

                                            {statusColumns.map((statusColumn) => (
                                                <option
                                                    key={statusColumn.id}
                                                    value={statusColumn.id}
                                                >
                                                    {statusColumn.name}
                                                </option>
                                            ))}
                                        </select>

                                        <span className="column-form-modal-field-hint">
                                            A data será atualizada automaticamente quando o item entrar em Concluído nessa coluna. Se sair e entrar novamente, uma nova data será registrada.
                                        </span>

                                        {statusColumns.length === 0 && (
                                            <span className="column-form-modal-field-hint">
                                                Crie primeiro uma coluna STATUS neste quadro.
                                            </span>
                                        )}
                                    </div>
                                ) : (
                                    <span className="column-form-modal-field-hint">
                                        A data de criação é automática e não poderá ser editada.
                                    </span>
                                )}
                            </>
                        )}

                        {dataType === 'DEADLINE' && (
                            <>
                                <div className="column-form-modal-field">
                                    <label htmlFor={deadlineNumberColumnIdId}>
                                        Coluna NUMBER (inteiro) associada (opcional)
                                    </label>

                                    <select
                                        id={deadlineNumberColumnIdId}
                                        value={deadlineNumberColumnId}
                                        onChange={(event) => {
                                            setDeadlineNumberColumnId(event.target.value)
                                            setSubmitError(null)
                                        }}
                                        disabled={isSubmitting}
                                    >
                                        <option value="">
                                            Sem associação
                                        </option>

                                        {integerNumberColumns.map((numberColumn) => (
                                            <option
                                                key={numberColumn.id}
                                                value={numberColumn.id}
                                            >
                                                {numberColumn.name}
                                            </option>
                                        ))}
                                    </select>

                                    <span className="column-form-modal-field-hint">
                                        Quando associada, a quantidade de dias poderá calcular o prazo.
                                        Alterações manuais nas datas também atualizarão o INTEGER.
                                    </span>

                                    {integerNumberColumns.length === 0 && (
                                        <span className="column-form-modal-field-hint">
                                            Crie primeiro uma coluna NUMBER com formato inteiro.
                                        </span>
                                    )}
                                </div>

                                <div className="column-form-modal-field">
                                    <label htmlFor={deadlineStatusColumnIdId}>
                                        Coluna STATUS associada (opcional)
                                    </label>

                                    <select
                                        id={deadlineStatusColumnIdId}
                                        value={deadlineStatusColumnId}
                                        onChange={(event) => {
                                            setDeadlineStatusColumnId(event.target.value)
                                            setSubmitError(null)
                                        }}
                                        disabled={isSubmitting}
                                    >
                                        <option value="">
                                            Sem associação
                                        </option>

                                        {statusColumns.map((statusColumn) => (
                                            <option
                                                key={statusColumn.id}
                                                value={statusColumn.id}
                                            >
                                                {statusColumn.name}
                                            </option>
                                        ))}
                                    </select>

                                    <span className="column-form-modal-field-hint">
                                        Ao associar uma coluna STATUS, o sistema acompanhará
                                        automaticamente o início e a conclusão da execução.
                                    </span>

                                    {statusColumns.length === 0 && (
                                        <span className="column-form-modal-field-hint">
                                            Crie primeiro uma coluna STATUS neste quadro.
                                        </span>
                                    )}
                                </div>

                                <div className="column-form-modal-field">
                                    <span className="column-form-modal-field-label">
                                        Regras de contagem
                                    </span>

                                    <label
                                        className="column-form-modal-checkbox"
                                        htmlFor={includeStartDateId}
                                    >
                                        <input
                                            id={includeStartDateId}
                                            type="checkbox"
                                            checked={includeStartDate}
                                            onChange={(event) => {
                                                setIncludeStartDate(event.target.checked)
                                                setSubmitError(null)
                                            }}
                                            disabled={isSubmitting}
                                        />

                                        <span>Contar o dia atual no início automático do prazo</span>
                                    </label>

                                    <span className="column-form-modal-field-hint">
                                        Define se o dia atual entra na contagem quando o sistema
                                        gera automaticamente o início do prazo.
                                    </span>

                                    <label
                                        className="column-form-modal-checkbox"
                                        htmlFor={countWeekendsId}
                                    >
                                        <input
                                            id={countWeekendsId}
                                            type="checkbox"
                                            checked={countWeekends}
                                            onChange={(event) => {
                                                setCountWeekends(event.target.checked)
                                                setSubmitError(null)
                                            }}
                                            disabled={isSubmitting}
                                        />

                                        <span>Contar sábados e domingos</span>
                                    </label>
                                </div>

                                <div className="column-form-modal-field">
                                    <span className="column-form-modal-field-label">
                                        Feriados que não entram na contagem
                                    </span>

                                    {DEADLINE_HOLIDAY_OPTIONS.map((source) => {
                                        const inputId = `${holidaySourcesId}-${source.value}`

                                        return (
                                            <label
                                                key={source.value}
                                                className="column-form-modal-checkbox"
                                                htmlFor={inputId}
                                            >
                                                <input
                                                    id={inputId}
                                                    type="checkbox"
                                                    checked={holidaySources.includes(source.value)}
                                                    disabled={isSubmitting || source.disabled}
                                                    onChange={(event) => {
                                                        setHolidaySources((currentSources) => (
                                                            event.target.checked
                                                                ? [...currentSources, source.value]
                                                                : currentSources.filter(
                                                                    value => value !== source.value
                                                                )
                                                        ))

                                                        setSubmitError(null)
                                                    }}
                                                />

                                                <span>{source.label}</span>
                                            </label>
                                        )
                                    })}

                                    <span className="column-form-modal-field-hint">
                                        As fontes selecionadas serão tratadas como dias não úteis.
                                        Calendários personalizados serão disponibilizados futuramente.
                                    </span>
                                </div>
                            </>
                        )}

                        {dataType === 'STATUS' && (
                            <div className="column-form-modal-field">
                                <label htmlFor={defaultValueId}>
                                    Valor inicial (opcional)
                                </label>

                                <select
                                    id={defaultValueId}
                                    value={defaultValue}
                                    onChange={(event) => {
                                        setDefaultValue(event.target.value)
                                        setSubmitError(null)
                                    }}
                                    disabled={isSubmitting}
                                >
                                    <option value="">
                                        Sem valor inicial
                                    </option>

                                    {STATUS_DEFAULT_OPTIONS.map((status) => (
                                        <option
                                            key={status.value}
                                            value={status.value}
                                        >
                                            {status.label}
                                        </option>
                                    ))}
                                </select>

                                <span className="column-form-modal-field-hint">
                                    Aplicado somente aos novos itens. Cada item poderá ter seu próprio status.
                                </span>
                            </div>
                        )}

                        {dataType === 'USER' && (
                            <div className="column-form-modal-user-field">
                                <span
                                    id={userDefaultLabelId}
                                    className="column-form-modal-field-label"
                                >
                                    Responsáveis iniciais (opcional)
                                </span>

                                <div className="column-form-modal-user-search">
                                    <Search size={17} strokeWidth={2} />

                                    <input
                                        id={userDefaultSearchId}
                                        type="search"
                                        value={userSearch}
                                        onChange={(event) => setUserSearch(event.target.value)}
                                        placeholder="Buscar por nome ou e-mail..."
                                        aria-label="Buscar responsáveis por nome ou e-mail"
                                        disabled={isSubmitting || boardMembers.length === 0}
                                    />
                                </div>

                                <div
                                    className="column-form-modal-user-list"
                                    role="group"
                                    aria-labelledby={userDefaultLabelId}
                                >
                                    {boardMembers.length === 0 && (
                                        <div className="column-form-modal-user-state">
                                            Não há membros disponíveis neste quadro.
                                        </div>
                                    )}

                                    {boardMembers.length > 0 && filteredBoardMembers.length === 0 && (
                                        <div className="column-form-modal-user-state">
                                            Nenhum usuário encontrado para essa busca.
                                        </div>
                                    )}

                                    {filteredBoardMembers.map((member) => {
                                        const userId = String(member.user_id)
                                        const isSelected = defaultUserIds.includes(userId)

                                        const user = member.user ?? {
                                            id: member.user_id,
                                            name: `Usuário ${member.user_id}`
                                        }

                                        return (
                                            <label
                                                key={member.user_id}
                                                className={`column-form-modal-user ${isSelected
                                                    ? 'column-form-modal-user-selected'
                                                    : ''
                                                    }`}
                                            >
                                                <input
                                                    type="checkbox"
                                                    checked={isSelected}
                                                    onChange={(event) => {
                                                        setDefaultUserIds((currentIds) => (
                                                            event.target.checked
                                                                ? currentIds.includes(userId)
                                                                    ? currentIds
                                                                    : [...currentIds, userId]
                                                                : currentIds.filter(id => id !== userId)
                                                        ))

                                                        setSubmitError(null)
                                                    }}
                                                    disabled={isSubmitting}
                                                />

                                                <UserAvatar user={user} />

                                                <span className="column-form-modal-user-info">
                                                    <strong>
                                                        {member.user?.name || 'Usuário sem nome'}
                                                    </strong>

                                                    <span>
                                                        {member.user?.email || 'Sem e-mail'}
                                                    </span>
                                                </span>

                                                <span
                                                    className="column-form-modal-user-check"
                                                    aria-hidden="true"
                                                />
                                            </label>
                                        )
                                    })}
                                </div>

                                <span className="column-form-modal-field-hint">
                                    {defaultUserIds.length === 0
                                        ? 'Nenhum responsável selecionado.'
                                        : `${defaultUserIds.length} ${defaultUserIds.length === 1
                                            ? 'responsável selecionado'
                                            : 'responsáveis selecionados'
                                        }.`
                                    }
                                </span>

                                <span className="column-form-modal-field-hint">
                                    Os usuários selecionados serão atribuídos automaticamente
                                    aos novos itens. Cada item poderá ter seus próprios responsáveis.
                                </span>
                            </div>
                        )}

                        {dataType === 'SELECT' && (
                            <>
                                <div className="column-form-modal-field">
                                    <label htmlFor={optionsId}>
                                        Opções
                                    </label>

                                    <textarea
                                        id={optionsId}
                                        value={optionsText}
                                        onChange={(event) => {
                                            setOptionsText(event.target.value)
                                            setSubmitError(null)
                                        }}
                                        placeholder={'Reunião\nAtendimento\nRelatório'}
                                        rows={4}
                                        disabled={isSubmitting}
                                        required
                                    />

                                    <span className="column-form-modal-field-hint">
                                        Informe uma opção por linha.
                                    </span>
                                </div>

                                <div className="column-form-modal-field">
                                    <label htmlFor={defaultValueId}>
                                        Valor padrão (opcional)
                                    </label>

                                    <select
                                        id={defaultValueId}
                                        value={
                                            normalizedOptions.includes(defaultValue.trim())
                                                ? defaultValue.trim()
                                                : defaultValue.trim() || ''
                                        }
                                        onChange={(event) => {
                                            setDefaultValue(event.target.value)
                                            setSubmitError(null)
                                        }}
                                        disabled={isSubmitting || normalizedOptions.length === 0}
                                    >
                                        <option value="">
                                            Sem valor padrão
                                        </option>

                                        {normalizedOptions.map((option, index) => (
                                            <option
                                                key={`${option}-${index}`}
                                                value={option}
                                            >
                                                {option}
                                            </option>
                                        ))}

                                        {defaultValue.trim() &&
                                            !normalizedOptions.includes(defaultValue.trim()) && (
                                                <option
                                                    value={defaultValue.trim()}
                                                    disabled
                                                >
                                                    {defaultValue.trim()} (opção não cadastrada)
                                                </option>
                                            )}
                                    </select>

                                    <span className="column-form-modal-field-hint">
                                        Aplicado somente aos novos itens. O valor padrão precisa corresponder a uma das opções cadastradas.
                                    </span>
                                </div>
                            </>
                        )}

                        {dataType === 'FORMULA' && (
                            <div className="column-form-modal-field">
                                <label htmlFor={formulaId}>
                                    Expressão da fórmula
                                </label>

                                <textarea
                                    id={formulaId}
                                    value={formulaExpression}
                                    onChange={(event) => {
                                        setFormulaExpression(event.target.value)
                                        setSubmitError(null)
                                    }}
                                    placeholder="Informe a expressão da fórmula"
                                    rows={4}
                                    disabled={isSubmitting}
                                    required
                                />
                            </div>
                        )}
                    </div>

                    <footer className="column-form-modal-footer">
                        {submitError && (
                            <div className="column-form-modal-feedback">
                                <FormFeedback type="error">
                                    {submitError}
                                </FormFeedback>
                            </div>
                        )}

                        <div className="column-form-modal-actions">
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
                                        : 'Criar coluna'}
                            </Button>
                        </div>
                    </footer>
                </form>
            </div>
        </dialog>
    )
}