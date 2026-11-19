import { translate } from '@/i18n'
import { ApiError, errorMessage, NetworkError } from './errors'

const t = (key: Parameters<typeof translate>[1]) => translate('uz', key)

describe('ApiError', () => {
  it('reads a refusal key', () => {
    const error = new ApiError(402, 'POST /decks', { detail: 'no_funds' })
    expect(error.refusal).toBe('no_funds')
    expect(errorMessage(error, t)).toBe(translate('uz', 'refusal.no_funds'))
  })

  it('ignores an unknown detail string', () => {
    const error = new ApiError(404, 'GET /library/x/file', { detail: 'no such deck' })
    expect(error.refusal).toBeNull()
    expect(errorMessage(error, t)).toBe(translate('uz', 'error.generic'))
  })

  it('reads FastAPI field errors', () => {
    const error = new ApiError(422, 'POST /decks', {
      detail: [
        { loc: ['body', 'topic'], msg: 'too short', type: 'string_too_short' },
        { loc: ['body', 'topic'], msg: 'second', type: 'x' },
      ],
    })
    expect(error.fieldErrors).toEqual({ topic: 'too short' })
    expect(errorMessage(error, t)).toBe(translate('uz', 'error.validation'))
  })

  it('reads the text editor path refusal', () => {
    const error = new ApiError(422, 'PUT text', { detail: { path: 'slides.2.title' } })
    expect(error.path).toBe('slides.2.title')
    expect(errorMessage(error, t)).toBe(translate('uz', 'error.textPath'))
  })

  it('words 429 and network failures', () => {
    expect(errorMessage(new ApiError(429, 'x', null), t)).toBe(translate('uz', 'error.tooFast'))
    expect(errorMessage(new NetworkError(null), t)).toBe(translate('uz', 'error.network'))
    expect(errorMessage(new Error('boom'), t)).toBe(translate('uz', 'error.generic'))
  })
})
