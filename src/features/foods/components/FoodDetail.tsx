import { Plus } from 'lucide-react'
import { Link, useNavigate } from 'react-router'
import { InfoTip } from '../../../components/InfoTip.tsx'
import { MissingFactorBadge } from '../../../components/MissingFactorBadge.tsx'
import { button, pageTitle } from '../../../components/styles.ts'
import { needsCookingFactor } from '../../../domain/dose/index.ts'
import type { Food } from '../../../lib/foods.ts'
import { tableOf } from '../../../lib/foodText.ts'
import { REFERENCE_TABLE_TEXTS } from '../../../lib/referenceTables.ts'
import { addToMealState } from '../../../lib/mealHandoff.ts'
import { foodDetailMainAction, foodDetailRows } from '../foodDetail.ts'
import { ArchiveFoodSection } from './ArchiveFoodSection.tsx'
import { FoodPhoto } from './FoodPhoto.tsx'

type Props = {
  food: Food
}

/**
 * The detail of a food (spec §6.5, UX-17, UX-68), in plain words (§14 #52):
 * the name, a card with its data (the carbs every 100 g, how it is eaten,
 * its unit with its carbs and its note; "Al cocinarlo" with the "Falta
 * cuánto rinde" mark when it is missing), "Usar en una comida" and, at the
 * end, "Archivar alimento". "Editar" is at the top, in FoodDetailPage. It
 * does not show the source, the reference code or the original description.
 * Only a copy from the reference table says where it came from.
 */
export function FoodDetail({ food }: Props) {
  const navigate = useNavigate()
  const action = foodDetailMainAction(food)
  const table = tableOf(food)

  return (
    <article className="flex flex-col gap-4">
      <header className="flex flex-col gap-1">
        <h1 className={pageTitle}>{food.name}</h1>
        {food.brand !== null && <p className="text-ink-soft">{food.brand}</p>}
        {food.archived_at !== null && (
          <span className="self-start rounded-full bg-sunken px-2 py-0.5 text-xs font-medium text-ink-soft">
            Archivado
          </span>
        )}
        {table !== null && (
          <div className="flex flex-wrap items-center gap-x-1.5">
            <p className="text-sm text-ink-soft">
              {REFERENCE_TABLE_TEXTS[table].detail}
            </p>
            <InfoTip text={REFERENCE_TABLE_TEXTS[table].info} />
          </div>
        )}
      </header>

      <dl className="flex flex-col divide-y divide-line rounded-card border border-line bg-surface px-4">
        {foodDetailRows(food).map((row) => (
          <div
            key={row.label}
            className="flex min-h-11 items-center justify-between gap-4 py-2"
          >
            <dt className="shrink-0 text-sm text-ink-soft">{row.label}</dt>
            <dd
              className={`min-w-0 text-right text-base tabular-nums break-words ${row.strong ? 'font-semibold' : ''}`}
            >
              {row.value ?? <MissingFactorBadge />}
            </dd>
          </div>
        ))}
      </dl>

      {needsCookingFactor(food.state, food.cooking_factor) && (
        <p className="text-sm">
          Cargá cuánto rinde al cocinarlo para poder usarlo en una comida.
        </p>
      )}

      {action === 'use' && (
        // Comida adds the food at the end of the meal in progress and
        // puts the focus in its quantity (spec §6.6), as after the photo.
        <button
          type="button"
          className={button.primary}
          onClick={() =>
            void navigate('/meal', { state: addToMealState(food) })
          }
        >
          <Plus aria-hidden="true" className="shrink-0" />
          Usar en una comida
        </button>
      )}
      {action === 'load-yield' && (
        <Link to={`/foods/${food.id}/edit`} className={button.primary}>
          Cargar cuánto rinde
        </Link>
      )}

      {food.photo_path !== null && <FoodPhoto path={food.photo_path} />}

      {food.archived_at === null && <ArchiveFoodSection food={food} />}
    </article>
  )
}
