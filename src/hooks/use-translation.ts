import { useCallback } from 'react'

import { useUIStore } from '@/store/useUIStore'
import { translate } from '@/lib/i18n'

export function useTranslation() {
  const language = useUIStore((s) => s.language)
  const t = useCallback(
    (key: string, vars?: Record<string, string | number>) => translate(language, key, vars),
    [language],
  )
  return { t, language }
}
