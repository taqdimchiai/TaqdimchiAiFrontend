import { describe, expect, it } from 'vitest'
import { translate, type MessageKey } from '@/i18n'
import { progressText } from './labels'

const t = (key: MessageKey, args?: Record<string, string | number>) => translate('uz', key, args)

describe('progressText', () => {
  it('names the slide being written', () => {
    expect(progressText('step_writing', { step: 'step_writing', slide: 7, slides: 12 }, t)).toBe(
      '7-slayd yozilmoqda · 7/12',
    )
  })

  it('falls back to the step when the slide is not known', () => {
    expect(progressText('step_writing', { step: 'step_writing' }, t)).toBe(
      'Slaydlar matni yozilmoqda',
    )
    expect(progressText('rendering', { step: 'rendering', slides: 12 }, t)).toBe('Fayl yigʻilmoqda')
    expect(progressText(null, null, t)).toBe('Tayyorlanmoqda')
  })
})
