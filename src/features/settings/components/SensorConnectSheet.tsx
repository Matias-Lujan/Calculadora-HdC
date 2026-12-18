import { ChevronLeft } from 'lucide-react'
import {
  useEffect,
  useId,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from 'react'
import { flushSync } from 'react-dom'
import { Notice } from '../../../components/Notice.tsx'
import { Sheet } from '../../../components/Sheet.tsx'
import { backLink, button, press } from '../../../components/styles.ts'
import {
  GlucoseError,
  NIGHTSCOUT_KEY_REQUIRED_MESSAGE,
  NIGHTSCOUT_NEW_KEY_TITLE,
  libreConnectErrorMessage,
  nightscoutAddressErrorMessage,
  nightscoutConnectErrorMessage,
  nightscoutNewKeyHelp,
} from '../../../lib/errors.ts'
import { useGlucoseOrigin, useLatestGlucose } from '../../../lib/glucose.ts'
import type { GlucoseSource } from '../../../../supabase/functions/glucose-latest/contract.ts'
import {
  parseSiteAddress,
  type SiteAddressError,
} from '../../../../supabase/functions/glucose-latest/siteAddress.ts'
import { useConnectLibre, useConnectNightscout } from '../queries.ts'
import {
  connectSteps,
  embeddedKey,
  libreFieldErrors,
  nightscoutAddressError,
  nightscoutErrorStep,
  sensorStatus,
  type ConnectStep,
  type LibreField,
  type LibreFieldErrors,
} from '../sensor.ts'
import { ConnectDone } from './ConnectDone.tsx'
import { ConnectingStep } from './ConnectingStep.tsx'
import { LibreAccountStep } from './LibreAccountStep.tsx'
import { LibreShareStep } from './LibreShareStep.tsx'
import { NightscoutAddressStep } from './NightscoutAddressStep.tsx'
import { NightscoutKeyStep } from './NightscoutKeyStep.tsx'
import { NightscoutNeedsKeyStep } from './NightscoutNeedsKeyStep.tsx'
import { SourceStep } from './SourceStep.tsx'

/**
 * Where the sheet starts (UX-219): at step 1, with the sensor connected now
 * marked when it is changed (null to connect the first one); or only the
 * key of the Nightscout site connected now ("Volver a conectar"), with its
 * address (as glucose-latest needs it) and its name (for the help); or
 * only the account of LibreLink ("Volver a conectar", with empty fields).
 */
export type SensorSheetStart =
  | { step: 'source'; current: GlucoseSource | null }
  | { step: 'key'; address: string; site: string }
  | { step: 'account' }

type Props = {
  start: SensorSheetStart
  /** ✕, Escape, a tap outside, or the end: nothing is kept. */
  onClose: () => void
}

/** What the server said, in the step to fix (null: above the button). */
type ServerError = { step: 'address' | 'key' | null; message: string }

/** "Seguir" on the address with a key inside it, not moved (UX-213). */
type AddressShown = SiteAddressError | 'EMBEDDED_KEY' | null

/**
 * While connecting (UX-216): the name shown, and whether the other sensor
 * was saved when it started (connecting deletes it).
 */
type Connecting = { name: string; removes: boolean }

/** The end of connecting (UX-216). */
type Done = { source: GlucoseSource; actionNeeded: boolean; removed: boolean }

const NO_LIBRE_ERRORS: LibreFieldErrors = { email: null, password: null }

const KEY_TITLE = 'Pegá la clave'
const KEY_HELP =
  'Mejor una de solo lectura (token). También sirve la principal del sitio (API_SECRET).'

/**
 * The sheet that connects a sensor (UX-211 to UX-217), one question per
 * step. Everything chosen and typed is local state: "Atrás" and "Seguir"
 * keep it, and closing drops it (nothing was saved). The key and the
 * password are in the variables of the mutation only while it runs: each
 * result calls `reset()`, and the end empties them here too. While it
 * connects, the sheet does not close.
 */
export function SensorConnectSheet({ start, onClose }: Props) {
  const single = start.step !== 'source'
  const [step, setStep] = useState<ConnectStep>(start.step)
  const [source, setSource] = useState<GlucoseSource | null>(
    start.step === 'source'
      ? start.current
      : start.step === 'key'
        ? 'nightscout'
        : 'librelink',
  )
  const [needsKey, setNeedsKey] = useState<boolean | null>(
    start.step === 'key' ? true : null,
  )
  const [address, setAddress] = useState(
    start.step === 'key' ? start.address : '',
  )
  const [key, setKey] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  // The fields of the account left at least once; the errors shown are the
  // ones found the last time a field was left (or on "Conectar").
  const [libreLeft, setLibreLeft] = useState<ReadonlySet<LibreField>>(new Set())
  const [libreShown, setLibreShown] = useState(NO_LIBRE_ERRORS)
  const [keyTaken, setKeyTaken] = useState(false)
  const [optionError, setOptionError] = useState<ConnectStep | null>(null)
  const [addressShown, setAddressShown] = useState<AddressShown>(null)
  const [keyShown, setKeyShown] = useState(false)
  const [serverError, setServerError] = useState<ServerError | null>(null)
  const [connecting, setConnecting] = useState<Connecting | null>(null)
  const [done, setDone] = useState<Done | null>(null)

  const connectNightscout = useConnectNightscout()
  const connectLibre = useConnectLibre()
  const pending = connecting !== null

  // Connecting one sensor deletes the other one saved.
  const origin = useGlucoseOrigin()
  const latest = useLatestGlucose({ live: false })
  const status = sensorStatus(latest.data, latest.error)
  const otherSaved =
    (status === 'connected' || status === 'review') &&
    origin.source !== null &&
    source !== null &&
    origin.source !== source

  const id = useId()
  const titleId = `${id}-title`
  const helpId = `${id}-help`
  const titleRef = useRef<HTMLHeadingElement>(null)
  const fieldRef = useRef<HTMLInputElement>(null)
  const passwordRef = useRef<HTMLInputElement>(null)
  const optionRef = useRef<HTMLButtonElement>(null)

  const steps: ConnectStep[] = single
    ? [start.step]
    : connectSteps(source ?? 'nightscout', needsKey ?? true)
  const index = steps.indexOf(step)
  const last = index === steps.length - 1

  /** The field of the step if it has one (the keyboard opens), else its title. */
  function focusStep() {
    ;(fieldRef.current ?? titleRef.current)?.focus()
  }

  useEffect(() => {
    ;(fieldRef.current ?? titleRef.current)?.focus()
  }, [])

  // "Conectando…" and the end take the place of the form: the focus goes
  // to their title. A failure goes back to a step, which moves it itself.
  const view =
    done !== null ? 'done' : connecting !== null ? 'connecting' : 'form'
  useEffect(() => {
    if (view !== 'form') titleRef.current?.focus()
  }, [view])

  /** Goes to `next` and moves the focus there, inside the same tap. */
  function goTo(next: ConnectStep | undefined, change?: () => void) {
    if (next === undefined) return
    flushSync(() => {
      change?.()
      setStep(next)
    })
    focusStep()
  }

  function clearServerError() {
    if (serverError !== null) setServerError(null)
  }

  function chooseOption(change: () => void) {
    change()
    setOptionError(null)
    clearServerError()
  }

  function showOptionError() {
    flushSync(() => setOptionError(step))
    optionRef.current?.focus()
  }

  function addressCheck(): AddressShown {
    return embeddedKey(address) !== null
      ? null
      : nightscoutAddressError(address)
  }

  function takeKey() {
    const found = embeddedKey(address)
    if (found === null) return
    flushSync(() => {
      setAddress(found.address)
      setKey(found.key)
      setKeyTaken(true)
      setNeedsKey(true)
      setAddressShown(null)
      setKeyShown(false)
      setServerError(null)
    })
    // The strip and its button are gone: the focus goes back to the field.
    fieldRef.current?.focus()
  }

  /**
   * "Conectando…" in place of the form. Whether the other sensor was saved
   * is taken now: connecting deletes it and reads the glucose again.
   */
  function beginConnect(name: string): boolean {
    const removes = otherSaved
    setServerError(null)
    setConnecting({ name, removes })
    return removes
  }

  /** The end: the key and the password are not kept any more. */
  function finishConnect(
    chosen: GlucoseSource,
    removed: boolean,
    actionNeeded: boolean,
  ) {
    setConnecting(null)
    setKey('')
    setPassword('')
    setDone({ source: chosen, actionNeeded, removed })
  }

  /** A failure above the button of the last step, with its focus. */
  function failAboveButton(message: string) {
    flushSync(() => {
      setConnecting(null)
      setServerError({ step: null, message })
    })
    focusStep()
  }

  function startNightscout() {
    const secret = needsKey === true ? key : ''
    const hadKey = secret !== ''
    const parsed = parseSiteAddress(address)
    const removes = beginConnect(
      start.step === 'key'
        ? start.site
        : parsed.ok
          ? parsed.host
          : address.trim(),
    )
    connectNightscout.mutate(
      { url: address, secret },
      {
        onSuccess: () => {
          connectNightscout.reset()
          finishConnect('nightscout', removes, false)
        },
        onError: (error) => {
          connectNightscout.reset()
          const message = nightscoutConnectErrorMessage(error, hadKey)
          const place = nightscoutErrorStep(error)
          if (place === 'key') {
            // Said "No" and the site asks for one: the step of the key is
            // added, with the field empty (UX-217).
            goTo('key', () => {
              setConnecting(null)
              if (!hadKey) {
                setNeedsKey(true)
                setKey('')
                setKeyTaken(false)
              }
              setServerError({ step: 'key', message })
            })
          } else if (place === 'address' && !single) {
            goTo('address', () => {
              setConnecting(null)
              setServerError({ step: 'address', message })
            })
          } else {
            failAboveButton(message)
          }
        },
      },
    )
  }

  function startLibre() {
    const removes = beginConnect(email.trim())
    connectLibre.mutate(
      { email, password },
      {
        onSuccess: () => {
          connectLibre.reset()
          finishConnect('librelink', removes, false)
        },
        onError: (error) => {
          connectLibre.reset()
          // The account is right and saved, with a step left in LibreLinkUp.
          if (
            error instanceof GlucoseError &&
            error.code === 'GLUCOSE_ACTION_NEEDED'
          ) {
            finishConnect('librelink', removes, true)
          } else {
            failAboveButton(libreConnectErrorMessage(error))
          }
        },
      },
    )
  }

  function leaveLibreField(name: LibreField) {
    const errors = libreFieldErrors(email, password)
    const left = new Set(libreLeft).add(name)
    setLibreLeft(left)
    setLibreShown({
      email: left.has('email') ? errors.email : null,
      password: left.has('password') ? errors.password : null,
    })
  }

  function editLibreField(name: LibreField, value: string) {
    if (name === 'email') setEmail(value)
    else setPassword(value)
    clearServerError()
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending) return
    switch (step) {
      case 'source':
        if (source === null) showOptionError()
        else goTo(steps[index + 1])
        return
      case 'address': {
        if (embeddedKey(address) !== null) {
          flushSync(() => setAddressShown('EMBEDDED_KEY'))
          fieldRef.current?.focus()
          return
        }
        const error = nightscoutAddressError(address)
        if (error !== null) {
          flushSync(() => setAddressShown(error))
          fieldRef.current?.focus()
          return
        }
        setAddressShown(null)
        goTo(steps[index + 1])
        return
      }
      case 'needsKey':
        if (needsKey === null) showOptionError()
        else if (last) startNightscout()
        else goTo(steps[index + 1])
        return
      case 'key':
        if (key === '') {
          flushSync(() => setKeyShown(true))
          fieldRef.current?.focus()
          return
        }
        startNightscout()
        return
      case 'share':
        goTo(steps[index + 1])
        return
      case 'account': {
        const errors = libreFieldErrors(email, password)
        if (errors.email !== null || errors.password !== null) {
          flushSync(() => {
            setLibreLeft(new Set<LibreField>(['email', 'password']))
            setLibreShown(errors)
          })
          ;(errors.email !== null
            ? fieldRef.current
            : passwordRef.current
          )?.focus()
          return
        }
        startLibre()
        return
      }
    }
  }

  if (done !== null) {
    return (
      <Sheet labelledBy={titleId} onClose={onClose}>
        <ConnectDone
          titleId={titleId}
          titleRef={titleRef}
          source={done.source}
          actionNeeded={done.actionNeeded}
          removed={done.removed}
          onClose={onClose}
        />
      </Sheet>
    )
  }

  if (connecting !== null) {
    // The request already left: no "Atrás", ✕, Escape nor tap outside.
    return (
      <Sheet labelledBy={titleId}>
        <ConnectingStep
          titleId={titleId}
          titleRef={titleRef}
          name={connecting.name}
        />
      </Sheet>
    )
  }

  const ids = { titleId, helpId, titleRef }
  const hasField = step === 'address' || step === 'key' || step === 'account'
  const serverMessage = (place: 'address' | 'key') =>
    serverError?.step === place ? serverError.message : null
  const addressError =
    serverMessage('address') ??
    (addressShown !== null && addressShown !== 'EMBEDDED_KEY'
      ? nightscoutAddressErrorMessage(addressShown)
      : null)
  const keyError =
    serverMessage('key') ?? (keyShown ? NIGHTSCOUT_KEY_REQUIRED_MESSAGE : null)

  const bar: readonly [ReactNode, ReactNode] | undefined = single
    ? undefined
    : [
        index > 0 && (
          <button
            key="back"
            type="button"
            className={`${backLink} min-w-11 disabled:opacity-60 ${press}`}
            disabled={pending}
            onClick={() => goTo(steps[index - 1])}
          >
            <ChevronLeft aria-hidden="true" className="size-5" />
            Atrás
          </button>
        ),
        <p key="count" aria-live="polite" className="text-sm text-ink-soft">
          Paso {index + 1} de {steps.length}
        </p>,
      ]

  return (
    <Sheet
      labelledBy={titleId}
      onClose={onClose}
      bar={bar}
      header={
        single ? undefined : (
          <div aria-hidden="true" className="flex justify-center gap-1.5">
            {steps.map((name, position) => (
              <span
                key={name}
                className={`h-1 w-7 rounded-full ${
                  position <= index ? 'bg-accent' : 'bg-line'
                }`}
              />
            ))}
          </div>
        )
      }
    >
      <form
        className="flex flex-1 flex-col"
        noValidate
        autoComplete="off"
        onSubmit={handleSubmit}
      >
        {step === 'source' && (
          <SourceStep
            {...ids}
            value={source}
            current={start.step === 'source' ? start.current : null}
            error={optionError === 'source'}
            disabled={pending}
            firstOptionRef={optionRef}
            onChange={(value) => chooseOption(() => setSource(value))}
          />
        )}
        {step === 'address' && (
          <NightscoutAddressStep
            {...ids}
            fieldRef={fieldRef}
            value={address}
            readOnly={pending}
            error={addressError}
            embedded={embeddedKey(address) !== null}
            embeddedError={addressShown === 'EMBEDDED_KEY'}
            onChange={(value) => {
              setAddress(value)
              clearServerError()
            }}
            onBlur={() => setAddressShown(addressCheck())}
            onTakeKey={takeKey}
          />
        )}
        {step === 'needsKey' && (
          <NightscoutNeedsKeyStep
            {...ids}
            value={needsKey}
            error={optionError === 'needsKey'}
            disabled={pending}
            firstOptionRef={optionRef}
            onChange={(value) => chooseOption(() => setNeedsKey(value))}
          />
        )}
        {step === 'key' && (
          <NightscoutKeyStep
            {...ids}
            fieldRef={fieldRef}
            title={single ? NIGHTSCOUT_NEW_KEY_TITLE : KEY_TITLE}
            help={
              start.step === 'key' ? nightscoutNewKeyHelp(start.site) : KEY_HELP
            }
            value={key}
            readOnly={pending}
            error={keyError}
            taken={keyTaken}
            reconnect={single}
            onChange={(value) => {
              setKey(value)
              setKeyTaken(false)
              clearServerError()
            }}
            onBlur={() => setKeyShown(key === '')}
          />
        )}
        {step === 'share' && <LibreShareStep {...ids} />}
        {step === 'account' && (
          <LibreAccountStep
            {...ids}
            emailRef={fieldRef}
            passwordRef={passwordRef}
            email={email}
            password={password}
            errors={libreShown}
            reconnect={single}
            onChange={editLibreField}
            onBlur={leaveLibreField}
          />
        )}

        <div className={hasField ? 'mt-6' : 'mt-auto pt-6'}>
          {last && serverError?.step === null && (
            <div className="mb-4">
              <Notice tone="error" role="alert">
                <p>{serverError.message}</p>
              </Notice>
            </div>
          )}
          {last && otherSaved && (
            <p className="mb-3 text-center text-sm text-ink">
              {source === 'nightscout'
                ? 'Al conectar, se borra la cuenta de LibreLink guardada.'
                : 'Al conectar, se borra el sitio de Nightscout guardado.'}
            </p>
          )}
          <button type="submit" className={`${button.primary} w-full`}>
            {step === 'share' ? 'Ya lo hice' : last ? 'Conectar' : 'Seguir'}
          </button>
        </div>
      </form>
    </Sheet>
  )
}
