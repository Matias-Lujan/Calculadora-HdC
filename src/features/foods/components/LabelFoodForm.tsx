import { ChevronLeft, Plus } from 'lucide-react'
import {
  useLayoutEffect,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from 'react'
import { flushSync } from 'react-dom'
import { DiscardChangesSheet } from '../../../components/DiscardChangesSheet.tsx'
import { FieldMessage } from '../../../components/FieldMessage.tsx'
import { Notice } from '../../../components/Notice.tsx'
import { NumberInput } from '../../../components/NumberInput.tsx'
import { focusFirstInvalid } from '../../../components/focusProblem.ts'
import {
  backLink,
  button,
  card,
  pageTitle,
  press,
} from '../../../components/styles.ts'
import type { FoodFieldError, RequiredFoodField } from '../../../lib/errors.ts'
import { SAVE_ERROR_MESSAGE } from '../../../lib/errors.ts'
import type { Food } from '../../../lib/foods.ts'
import {
  carbsLabel,
  hasMoreOptionsErrors,
  needsFactorConfirmation,
  unusualYieldText,
} from '../foodForm.ts'
import {
  asksBasis,
  asksColumn,
  carbsLine,
  chooseColumn,
  chosenColumn,
  columnOptions,
  continueFromNumbers,
  ENERGY_CONFIRMATION_TEXT,
  energyWarning,
  fiberNote,
  fieldNote,
  initialLabelFormTexts,
  nameNote,
  NUMBERS_FIELDS,
  toNewLabelFood,
  unitOffer,
  validateLabelForm,
} from '../labelForm.ts'
import { useCreateFood } from '../queries.ts'
import type { Transcription } from '../transcription.ts'
import type { FoodFormValues } from '../types.ts'
import { useDiscardChanges } from '../useDiscardChanges.ts'
import { useFoodFormState } from '../useFoodFormState.ts'
import { FoodFields } from './FoodFields.tsx'
import { FieldError, RadioGroup } from './FormControls.tsx'
import { LabelPhoto } from './LabelPhoto.tsx'
import { UnusualYieldConfirmation } from './UnusualYieldConfirmation.tsx'

type Props = {
  /** The link out of the screen ("‹ Alimentos"), above the numbers. */
  back: ReactNode
  /** The photo to compare with (a local URL of the uploaded JPEG). */
  photoUrl: string
  photoPath: string
  /** null when loaded by hand (the reading failed, spec §9.4). */
  transcription: Transcription | null
  /** The user leaves without saving, after "Descartar cambios". */
  onDiscard: () => void
  /** Where to go once the food is saved (it depends on where the screen was opened from). */
  onSaved: (food: Food) => void
}

/** "Revisá los números", with the photo, and then the rest of the food. */
type Step = 'numbers' | 'food'

type NumberField = 'portion' | 'labelCarbs' | 'fiber'

const BASIS_OPTIONS = [
  { value: 'per_portion', label: 'De una porción' },
  { value: 'per_100g', label: 'Cada 100 g' },
] as const

/**
 * The confirmation of a food from the photo of its label (spec §6.1),
 * always before saving, in two screens (UX-250): the numbers next to the
 * photo, and then the same form as by hand. Validation and the values to
 * save come from labelForm.ts; this component only holds the state, one for
 * both, so going back loses nothing. Leaving always asks first, even with
 * nothing typed: the photo that was read is lost (UX-241).
 */
export function LabelFoodForm({
  back,
  photoUrl,
  photoPath,
  transcription,
  onDiscard,
  onSaved,
}: Props) {
  const createFood = useCreateFood()
  const [step, setStep] = useState<Step>('numbers')

  const form = useFoodFormState({
    initialTexts: () => initialLabelFormTexts(transcription),
    // A brand read from the photo is seen before saving it (UX-250).
    initialMoreOptionsOpen: initialLabelFormTexts(transcription).brand !== '',
    validate: (texts) => validateLabelForm(texts, transcription),
  })
  const { texts, update, result, shownErrors, showErrorsOf, hideErrorsOf } =
    form
  const leaving = useDiscardChanges({
    changed: true,
    saving: createFood.isPending,
    onDiscard,
    onStepBack: step === 'food' ? () => goTo('numbers') : undefined,
  })
  const titleRef = useRef<HTMLHeadingElement>(null)
  // "Continuar" or "Guardar", whichever is on screen.
  const submitButtonRef = useRef<HTMLButtonElement>(null)
  const formRef = useRef<HTMLFormElement>(null)
  const carbsRowRef = useRef<HTMLDivElement>(null)

  const columns = transcription?.columns ?? []
  const column = chosenColumn(texts, transcription)
  const fiber = fiberNote(transcription)
  const line = carbsLine(texts, transcription)
  const energy = energyWarning(texts, transcription)
  const offer = unitOffer(texts, transcription)
  const observations = transcription?.observations?.trim() ?? ''

  // The other screen opens at the top, with the focus on its title.
  const seenStepRef = useRef(step)
  useLayoutEffect(() => {
    if (seenStepRef.current === step) return
    seenStepRef.current = step
    window.scrollTo(0, 0)
    titleRef.current?.focus({ preventScroll: true })
  }, [step])

  function goTo(next: Step) {
    form.setConfirmingFactor(false)
    setStep(next)
  }

  function handleContinue() {
    const outcome = continueFromNumbers(texts, transcription)
    // Rendered right away, to take the user to the first error (UX-14).
    flushSync(() => showErrorsOf(...NUMBERS_FIELDS))
    switch (outcome) {
      case 'errors':
        focusFirstInvalid(formRef.current)
        return
      case 'confirm':
        // Rendered right away: the box scrolls itself into view, and then
        // the carbs have the last word.
        flushSync(() => form.setConfirmingFactor(true))
        showCarbsRow()
        return
      case 'continue':
        goTo('food')
    }
  }

  function save(values: FoodFormValues) {
    form.setConfirmingFactor(false)
    createFood.mutate(toNewLabelFood(values, photoPath, transcription), {
      onSuccess: (food) => {
        leaving.letGo()
        onSaved(food)
      },
    })
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (step === 'numbers') handleContinue()
    else handleSave()
  }

  function handleSave() {
    // Rendered right away, to take the user to the first error (UX-14).
    flushSync(() => {
      form.setShownErrors(result.errors)
      if (hasMoreOptionsErrors(result.errors)) form.setMoreOptionsOpen(true)
    })
    if (result.values === null) {
      focusFirstInvalid(formRef.current)
      return
    }
    // The calories were confirmed on "Continuar", the only way here.
    if (needsFactorConfirmation(result.values)) {
      form.setConfirmingFactor(true)
      return
    }
    save(result.values)
  }

  // "Revisar" closes the confirmation and gives the focus back to "Continuar"
  // or "Guardar", which comes back in its place.
  function review() {
    flushSync(() => form.setConfirmingFactor(false))
    submitButtonRef.current?.focus()
    showCarbsRow()
  }

  // The number the calories question is about, in sight below the photo
  // (UX-253). Only in "Revisá los números".
  function showCarbsRow() {
    carbsRowRef.current?.scrollIntoView({ block: 'nearest' })
  }

  // A row of the box: the name on the left and the field on the right. With
  // large text, the field goes to a line of its own. With something to look
  // at (`note`, or `warning`, which can show up while typing), the whole row
  // is amber and says it below. One message at a time: an error takes the
  // place of the others (UX-251), except of the fiber's, which says what the
  // field is for.
  function numberField(
    field: NumberField,
    label: string,
    note: string | null,
    warning: string | null = null,
  ) {
    const id = `label-${field}`
    const error: FoodFieldError | undefined = shownErrors[field]
    const noteId = `${id}-note`
    const warningId = `${id}-warning`
    const errorId = `${id}-error`
    const shownWarning = error === undefined ? warning : null
    const shownNote =
      field === 'fiber' || (error === undefined && warning === null)
        ? note
        : null
    const describedBy = [
      shownNote !== null ? noteId : null,
      shownWarning !== null ? warningId : null,
      error !== undefined ? errorId : null,
    ]
      .filter((value) => value !== null)
      .join(' ')
    return (
      <div
        ref={field === 'labelCarbs' ? carbsRowRef : undefined}
        className={`scroll-mt-[calc(36svh+env(safe-area-inset-top))] py-1 ${
          note !== null || warning !== null ? '-mx-4 bg-warning-soft px-4' : ''
        }`}
      >
        <div className="flex min-h-12 flex-wrap content-center items-center justify-between gap-x-3">
          <label htmlFor={id} className="text-base">
            {label}
            {/* "g" is written inside the field, only seen. */}
            <span className="sr-only">, en gramos</span>
          </label>
          <NumberInput
            id={id}
            name={field}
            value={texts[field]}
            onValueChange={(value) => update({ [field]: value })}
            onBlur={() => showErrorsOf(field)}
            invalid={error !== undefined}
            describedBy={describedBy === '' ? undefined : describedBy}
            className="text-xl! font-semibold"
            suffix="g"
            boxClassName="w-32 max-w-full"
            noticeClassName="basis-full text-ink-soft"
          />
        </div>
        {shownNote !== null && (
          <div className="pb-2">
            <FieldMessage id={noteId} tone="warning">
              {shownNote}
            </FieldMessage>
          </div>
        )}
        {/* Always in the page, so the warning is announced when it shows. */}
        <div aria-live="polite">
          {shownWarning !== null && (
            <div className="pb-2">
              <FieldMessage id={warningId} tone="warning">
                {shownWarning}
              </FieldMessage>
            </div>
          )}
        </div>
        {error !== undefined && (
          <div className="pb-2">
            <FieldError
              id={errorId}
              error={error}
              field={requiredField(field)}
            />
          </div>
        )}
      </div>
    )
  }

  // What an empty field says, in the words of its label (UX-14). The fiber
  // is optional: it is never empty-and-required.
  function requiredField(field: NumberField): RequiredFoodField | undefined {
    switch (field) {
      case 'portion':
        return 'portion'
      case 'labelCarbs':
        return texts.basis === 'per_portion' ? 'portionCarbs' : 'carbsPer100g'
      case 'fiber':
        return undefined
    }
  }

  // How much it yields, when it is not the usual.
  const factor = result.values?.cooking_factor ?? null
  const yieldText =
    step === 'food' && form.confirmingFactor && factor !== null
      ? unusualYieldText(factor)
      : null

  return (
    <>
      {step === 'numbers' ? (
        back
      ) : (
        <button
          type="button"
          className={`${backLink} min-w-11 ${press}`}
          disabled={createFood.isPending}
          onClick={() => goTo('numbers')}
        >
          <ChevronLeft aria-hidden="true" className="shrink-0" />
          Atrás
        </button>
      )}

      {/* What gets the focus scrolls into view below the photo, which stays
          stuck to the top in "Revisá los números". */}
      <form
        ref={formRef}
        className={`flex flex-col ${
          step === 'numbers'
            ? 'gap-4 [&_:is(input,button,select,textarea)]:scroll-mt-[calc(36svh+1rem+env(safe-area-inset-top))]'
            : 'gap-6'
        }`}
        onSubmit={handleSubmit}
        noValidate
      >
        <h1
          ref={titleRef}
          tabIndex={-1}
          className={`${pageTitle} outline-none`}
        >
          {step === 'numbers' ? 'Revisá los números' : 'Nuevo alimento'}
        </h1>

        {step === 'numbers' && (
          <>
            <div className="sticky top-[env(safe-area-inset-top)] z-10">
              <LabelPhoto url={photoUrl} />
            </div>

            {observations !== '' && (
              <p className="text-sm text-ink">{`Al leer la foto: ${observations}`}</p>
            )}

            {asksColumn(transcription) && (
              <RadioGroup
                name="label-column"
                legend="¿Qué columna usás?"
                options={columnOptions(columns).map((option, index) => ({
                  value: String(index),
                  label: option.title,
                  detail: option.detail,
                  amount: option.value,
                }))}
                value={texts.column === null ? null : String(texts.column)}
                onChange={(value) => {
                  const index = Number(value)
                  const chosen = columns[index]
                  if (chosen === undefined) return
                  update(chooseColumn(chosen, index))
                  hideErrorsOf(...NUMBERS_FIELDS)
                }}
                error={shownErrors.column}
              />
            )}

            {asksBasis(texts, transcription) &&
              (!asksColumn(transcription) || texts.column !== null) && (
                <RadioGroup
                  name="label-basis"
                  legend="¿Los HC de la etiqueta son de una porción o cada 100 g?"
                  options={BASIS_OPTIONS}
                  segmented
                  value={texts.basis}
                  onChange={(basis) => {
                    update({ basis })
                    hideErrorsOf('basis', 'portion', 'labelCarbs', 'fiber')
                  }}
                  error={shownErrors.basis}
                />
              )}

            {texts.basis !== null && (
              // The portion and the carbs, together and alone, to compare
              // them with the photo: the only real safeguard against a
              // misread (spec §6.1).
              <section className={`${card} overflow-hidden py-0`}>
                <div className="divide-y divide-line">
                  {texts.basis === 'per_portion' &&
                    numberField(
                      'portion',
                      'Porción',
                      column === null ? null : fieldNote(column.portion_size_g),
                    )}
                  {numberField(
                    'labelCarbs',
                    texts.basis === 'per_portion'
                      ? 'HC en la porción'
                      : carbsLabel(texts.state),
                    column === null ? null : fieldNote(column.carbohydrates_g),
                    energy,
                  )}
                  {fiber !== null &&
                    numberField('fiber', 'Fibra (opcional)', fiber)}
                </div>
                <div aria-live="polite" aria-atomic="true">
                  {line !== null && line.math !== null && (
                    <div className="flex min-h-14 flex-wrap items-center justify-between gap-x-3 border-t border-line py-1">
                      <p>
                        {carbsLabel(texts.state)}
                        <span className="block text-xs text-ink-soft tabular-nums">
                          {line.math}
                        </span>
                      </p>
                      <p className="font-semibold tabular-nums">
                        {line.result}
                      </p>
                    </div>
                  )}
                </div>
              </section>
            )}

            {/* The calories are confirmed here, with the numbers in sight.
                It takes the place of "Continuar"; any change closes it. */}
            {form.confirmingFactor ? (
              <UnusualYieldConfirmation
                text={ENERGY_CONFIRMATION_TEXT}
                confirmLabel="Continuar igual"
                disabled={false}
                onConfirm={() => goTo('food')}
                onReview={review}
              />
            ) : (
              <button
                ref={submitButtonRef}
                type="submit"
                className={button.primary}
              >
                Continuar
              </button>
            )}
          </>
        )}

        {step === 'food' && (
          <>
            {line !== null && (
              // Already checked: only to be seen.
              <p className="flex min-h-13 flex-wrap items-center justify-between gap-x-3 rounded-card border border-line bg-surface px-4 py-2.5">
                <span>{carbsLabel(texts.state)}</span>{' '}
                <span className="font-semibold tabular-nums">
                  {line.result}
                </span>
              </p>
            )}

            <FoodFields
              texts={texts}
              shownErrors={shownErrors}
              update={update}
              showErrorsOf={showErrorsOf}
              hideErrorsOf={hideErrorsOf}
              moreOptionsOpen={form.moreOptionsOpen}
              setMoreOptionsOpen={form.setMoreOptionsOpen}
              savedCookingFactor={null}
              nameNote={nameNote(transcription)}
              underCooked={
                offer !== null && (
                  <button
                    type="button"
                    className={button.soft}
                    onClick={() => {
                      update({
                        unitWeight: offer.weightText,
                        unitLabel: offer.label,
                      })
                      hideErrorsOf('unitWeight')
                      form.setMoreOptionsOpen(true)
                    }}
                  >
                    <Plus aria-hidden="true" />
                    {`Guardar también 1 ${offer.label} = ${offer.weightText} g`}
                  </button>
                )
              }
            />

            {/* The confirmation takes the place of "Guardar" (spec §6.4).
                Without a submit button, the form is not sent with Enter; any
                change closes it and brings "Guardar" back. */}
            {yieldText !== null ? (
              <UnusualYieldConfirmation
                text={yieldText}
                disabled={createFood.isPending}
                onConfirm={() => {
                  if (result.values !== null) save(result.values)
                }}
                onReview={review}
              />
            ) : (
              <>
                {createFood.isError && (
                  <Notice tone="error" role="alert">
                    <p>{SAVE_ERROR_MESSAGE}</p>
                  </Notice>
                )}
                <button
                  ref={submitButtonRef}
                  type="submit"
                  className={button.primary}
                  disabled={createFood.isPending}
                >
                  {createFood.isPending ? 'Guardando…' : 'Guardar'}
                </button>
              </>
            )}
          </>
        )}

        {leaving.asking && (
          <DiscardChangesSheet
            onDiscard={leaving.discard}
            onKeep={leaving.keepEditing}
          />
        )}
      </form>
    </>
  )
}
