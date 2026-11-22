import { render, screen, within } from '@testing-library/react'
import { I18nProvider, translate } from '@/i18n'
import { FlowSteps } from './flow-steps'

const uz = (key: Parameters<typeof translate>[1]) => translate('uz', key)

describe('FlowSteps', () => {
  it('lists four steps and marks only the current one', () => {
    render(
      <I18nProvider>
        <FlowSteps step={3} />
      </I18nProvider>,
    )
    const list = screen.getByRole('list', { name: uz('flow.steps') })
    const items = within(list).getAllByRole('listitem')
    expect(items).toHaveLength(4)
    expect(items.map((item) => item.getAttribute('aria-current'))).toEqual([
      null,
      null,
      'step',
      null,
    ])
    expect(items[2]).toHaveTextContent(uz('flow.stepDesign'))
    expect(items[3]).toHaveTextContent(uz('flow.stepReady'))
  })
})
