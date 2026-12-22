import { PHOTO_LOAD_ERROR_MESSAGE } from '../../../lib/errors.ts'
import { useLabelPhotoUrl } from '../queries.ts'
import { LabelPhoto } from './LabelPhoto.tsx'

type Props = {
  path: string
}

/** The label photo of a food, with a signed URL (spec §6.5, §7.4). */
export function FoodPhoto({ path }: Props) {
  const url = useLabelPhotoUrl(path)

  if (url.data === undefined && url.isError) {
    return <p className="text-sm text-ink-soft">{PHOTO_LOAD_ERROR_MESSAGE}</p>
  }
  return <LabelPhoto url={url.data ?? null} scrollsWithPage />
}
