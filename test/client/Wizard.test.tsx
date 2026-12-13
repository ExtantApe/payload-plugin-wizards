// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { Wizard } from '../../src/client/index.js'
import type { WizardSlot } from '../../src/client/index.js'
import type { Step } from '../../src/types.js'

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

const step = (over: Partial<Step> & { key: string }): Step => ({
  group: 'safety',
  kind: 'gate',
  question: `Question ${over.key}?`,
  body: `Body ${over.key}.`,
  video: null,
  options: [],
  stopMessage: `Stop ${over.key}.`,
  hash: `hash-${over.key}`,
  ...over,
})

const gateA = step({ key: 'a' })
const gateB = step({ key: 'b' })
const info = step({ key: 'i', kind: 'info' })
const choice = step({
  key: 'c',
  kind: 'choice',
  options: [
    { value: 'held', label: 'Still holding it', stops: true },
    { value: 'down', label: 'Put it down', stops: false },
  ],
})

const btn = (name: string) => screen.getByRole('button', { name: new RegExp(`^${name}`) })
const heading = () => screen.getByRole('heading', { level: 2 })

describe('<Wizard>', () => {
  it('leaves focus outside the wizard on first render', () => {
    const view = render(<div><button type="button">Open the wizard</button></div>)
    const opener = btn('Open the wizard')
    opener.focus()
    view.rerender(
      <div>
        <button type="button">Open the wizard</button>
        <Wizard slots={[{ step: gateA }]} renderCode={{}} onFinish={() => {}} />
      </div>,
    )
    expect(heading().textContent).toBe('Question a?')
    expect(document.activeElement).toBe(opener)
  })

  it('shows one question per screen and moves focus to the heading', () => {
    render(<Wizard slots={[{ step: gateA }, { step: gateB }]} renderCode={{}} onFinish={() => {}} />)
    expect(screen.getAllByRole('heading')).toHaveLength(1)
    expect(heading().textContent).toBe('Question a?')
    expect(screen.queryByText('Question b?')).toBeNull()
    expect(heading().getAttribute('tabindex')).toBe('-1')

    fireEvent.click(btn('Yes'))
    expect(screen.getAllByRole('heading')).toHaveLength(1)
    expect(heading().textContent).toBe('Question b?')
    expect(document.activeElement).toBe(heading())
  })

  it('shows "Step N of M" and ties it to the heading', () => {
    render(<Wizard slots={[{ step: gateA }, { step: gateB }, { code: 'x' }]} renderCode={{ x: () => null }} onFinish={() => {}} />)
    const progress = screen.getByText('Step 1 of 3')
    expect(heading().getAttribute('aria-describedby')).toBe(progress.id)
    fireEvent.click(btn('Yes'))
    expect(screen.getByText('Step 2 of 3')).toBeTruthy()
  })

  it('uses translated labels', () => {
    render(
      <Wizard
        slots={[{ step: gateA }]}
        renderCode={{}}
        onFinish={() => {}}
        labels={{ yes: 'Sí', no: 'No', stepOf: (n, m) => `Paso ${n} de ${m}` }}
      />,
    )
    expect(btn('Sí')).toBeTruthy()
    expect(screen.getByText('Paso 1 de 1')).toBeTruthy()
  })

  it('No keeps the step, announces the stop message and records nothing', () => {
    const onFinish = vi.fn()
    render(<Wizard slots={[{ step: gateA }]} renderCode={{}} onFinish={onFinish} />)
    const status = screen.getByRole('status')
    expect(status.textContent).toBe('')
    fireEvent.click(btn('No'))
    expect(heading().textContent).toBe('Question a?')
    expect(status.textContent).toBe('Stop a.')
    expect(status.getAttribute('aria-live')).toBe('polite')
    expect(onFinish).not.toHaveBeenCalled()
  })

  it('Yes goes on and records the hash', async () => {
    const onFinish = vi.fn()
    render(<Wizard slots={[{ step: gateA }, { step: gateB }]} renderCode={{}} onFinish={onFinish} />)
    fireEvent.click(btn('Yes'))
    expect(heading().textContent).toBe('Question b?')
    await act(async () => {
      fireEvent.click(btn('Yes'))
    })
    expect(onFinish).toHaveBeenCalledWith({
      answers: [
        { key: 'a', hash: 'hash-a', value: 'yes' },
        { key: 'b', hash: 'hash-b', value: 'yes' },
      ],
      values: {},
    })
  })

  it('has no Back on the first step; Back keeps answers and answering again replaces them', async () => {
    const onFinish = vi.fn()
    render(<Wizard slots={[{ step: choice }, { step: gateB }]} renderCode={{}} onFinish={onFinish} />)
    expect(screen.queryByRole('button', { name: 'Back' })).toBeNull()

    fireEvent.click(btn('Put it down'))
    fireEvent.click(btn('Back'))
    expect(heading().textContent).toBe('Question c?')
    expect(document.activeElement).toBe(heading())
    // The earlier answer is kept, and shown as chosen in text, not only by color.
    expect(btn('Put it down').getAttribute('aria-pressed')).toBe('true')
    expect(btn('Put it down').textContent).toContain('(chosen)')

    fireEvent.click(btn('Put it down'))
    await act(async () => {
      fireEvent.click(btn('Yes'))
    })
    expect(onFinish).toHaveBeenCalledTimes(1)
    expect(onFinish.mock.calls[0]![0].answers).toEqual([
      { key: 'c', hash: 'hash-c', value: 'down' },
      { key: 'b', hash: 'hash-b', value: 'yes' },
    ])
  })

  it('No after Back withdraws the earlier Yes: no longer pressed or marked chosen', () => {
    render(<Wizard slots={[{ step: gateA }, { step: gateB }]} renderCode={{}} onFinish={() => {}} />)
    fireEvent.click(btn('Yes'))
    fireEvent.click(btn('Back'))
    expect(btn('Yes').getAttribute('aria-pressed')).toBe('true')
    fireEvent.click(btn('No'))
    expect(btn('Yes').getAttribute('aria-pressed')).toBe('false')
    expect(btn('Yes').textContent).not.toContain('(chosen)')
  })

  it('No, or a stopping option, after Back removes the earlier answer from what the flow holds', () => {
    for (const [safety, first, withdraw] of [[gateA, 'Yes', 'No'], [choice, 'Put it down', 'Still holding it']] as const) {
      const seen: unknown[] = []
      render(
        <Wizard
          slots={[{ code: 'look' }, { step: safety }, { step: gateB }]}
          renderCode={{ look: (ctx) => { seen.push(ctx.answers); return <button type="button" onClick={() => ctx.next()}>Go</button> } }}
          onFinish={() => {}}
        />,
      )
      fireEvent.click(btn('Go'))
      fireEvent.click(btn(first))
      fireEvent.click(btn('Back'))
      fireEvent.click(btn(withdraw))
      expect(heading().textContent).toBe(`Question ${safety.key}?`)
      fireEvent.click(btn('Back'))
      expect(seen.at(-1), withdraw).toEqual([])
      cleanup()
    }
  })

  it('changing an answer after Back replaces it rather than adding one', async () => {
    const onFinish = vi.fn()
    const twoOk = step({
      key: 'c2',
      kind: 'choice',
      options: [
        { value: 'one', label: 'One', stops: false },
        { value: 'two', label: 'Two', stops: false },
      ],
    })
    render(<Wizard slots={[{ step: twoOk }, { step: gateB }]} renderCode={{}} onFinish={onFinish} />)
    fireEvent.click(btn('One'))
    fireEvent.click(btn('Back'))
    fireEvent.click(btn('Two'))
    await act(async () => {
      fireEvent.click(btn('Yes'))
    })
    expect(onFinish.mock.calls[0]![0].answers).toEqual([
      { key: 'c2', hash: 'hash-c2', value: 'two' },
      { key: 'b', hash: 'hash-b', value: 'yes' },
    ])
  })

  it('choice: a stopping option stays and announces; a normal option records and goes on', () => {
    render(<Wizard slots={[{ step: choice }, { step: gateB }]} renderCode={{}} onFinish={() => {}} />)
    fireEvent.click(btn('Still holding it'))
    expect(heading().textContent).toBe('Question c?')
    expect(screen.getByRole('status').textContent).toBe('Stop c.')
    fireEvent.click(btn('Put it down'))
    expect(heading().textContent).toBe('Question b?')
    expect(screen.getByRole('status').textContent).toBe('')
  })

  it('info: Next records "seen"', async () => {
    const onFinish = vi.fn()
    render(<Wizard slots={[{ step: info }]} renderCode={{}} onFinish={onFinish} />)
    await act(async () => {
      fireEvent.click(btn('Next'))
    })
    expect(onFinish.mock.calls[0]![0].answers).toEqual([{ key: 'i', hash: 'hash-i', value: 'seen' }])
  })

  it('a video has a captions track, controls, and no autoplay; the text stays on the page', () => {
    const withVideo = step({ key: 'v', video: { url: '/v.mp4', captionsUrl: '/v.vtt' } })
    const { container } = render(<Wizard slots={[{ step: withVideo }]} renderCode={{}} onFinish={() => {}} />)
    const video = container.querySelector('video')!
    expect(video).toBeTruthy()
    expect(video.hasAttribute('controls')).toBe(true)
    expect(video.hasAttribute('autoplay')).toBe(false)
    expect(video.autoplay).toBe(false)
    expect(video.getAttribute('preload')).toBe('none')
    const track = video.querySelector('track')!
    expect(track.getAttribute('kind')).toBe('captions')
    expect(track.hasAttribute('default')).toBe(true)
    expect(track.getAttribute('src')).toBe('/v.vtt')
    expect(screen.getByText('Body v.')).toBeTruthy()
  })

  it('without a video, shows the body and no video element', () => {
    const { container } = render(<Wizard slots={[{ step: gateA }]} renderCode={{}} onFinish={() => {}} />)
    expect(container.querySelector('video')).toBeNull()
    expect(screen.getByText('Body a.')).toBeTruthy()
  })

  it("a code slot's ctx.next stores the value; ctx.back goes back", async () => {
    const onFinish = vi.fn()
    const slots: WizardSlot[] = [{ step: gateA }, { code: 'find-kit' }, { step: gateB }]
    const seen: unknown[] = []
    render(
      <Wizard
        slots={slots}
        renderCode={{
          'find-kit': (ctx) => {
            seen.push(ctx.answers)
            return (
              <div>
                <button type="button" onClick={() => ctx.next({ kitId: 'K1' })}>
                  Found it
                </button>
                <button type="button" onClick={ctx.back}>
                  Go back
                </button>
              </div>
            )
          },
        }}
        onFinish={onFinish}
      />,
    )
    fireEvent.click(btn('Yes'))
    expect(seen.at(-1)).toEqual([{ key: 'a', hash: 'hash-a', value: 'yes' }])
    fireEvent.click(btn('Go back'))
    expect(heading().textContent).toBe('Question a?')
    fireEvent.click(btn('Yes'))
    fireEvent.click(btn('Found it'))
    expect(heading().textContent).toBe('Question b?')
    await act(async () => {
      fireEvent.click(btn('Yes'))
    })
    expect(onFinish).toHaveBeenCalledWith({
      answers: [
        { key: 'a', hash: 'hash-a', value: 'yes' },
        { key: 'b', hash: 'hash-b', value: 'yes' },
      ],
      values: { 'find-kit': { kitId: 'K1' } },
    })
  })

  it('a code slot with no renderer shows a message instead of crashing', () => {
    render(<Wizard slots={[{ code: 'nope' }]} renderCode={{}} onFinish={() => {}} />)
    expect(screen.getByText(/can't be shown/)).toBeTruthy()
  })

  it('calls onFinish once, in slot order, with buttons disabled while it runs', async () => {
    let resolve!: () => void
    const onFinish = vi.fn(() => new Promise<void>((r) => (resolve = r)))
    render(<Wizard slots={[{ step: info }, { step: gateA }]} renderCode={{}} onFinish={onFinish} />)
    fireEvent.click(btn('Next'))
    await act(async () => {
      fireEvent.click(btn('Yes'))
    })
    expect(btn('Yes')).toHaveProperty('disabled', true)
    expect(btn('Back')).toHaveProperty('disabled', true)
    fireEvent.click(btn('Yes'))
    await act(async () => resolve())
    expect(onFinish).toHaveBeenCalledTimes(1)
    expect(onFinish.mock.calls[0]).toEqual([
      {
        answers: [
          { key: 'i', hash: 'hash-i', value: 'seen' },
          { key: 'a', hash: 'hash-a', value: 'yes' },
        ],
        values: {},
      },
    ])
  })

  it('if onFinish fails, says so and lets the person try again', async () => {
    const onFinish = vi.fn().mockRejectedValueOnce(new Error('down')).mockResolvedValueOnce(undefined)
    render(<Wizard slots={[{ step: gateA }]} renderCode={{}} onFinish={onFinish} />)
    await act(async () => {
      fireEvent.click(btn('Yes'))
    })
    expect(screen.getByRole('alert').textContent).toMatch(/try again/)
    expect(btn('Yes')).toHaveProperty('disabled', false)
    await act(async () => {
      fireEvent.click(btn('Yes'))
    })
    expect(onFinish).toHaveBeenCalledTimes(2)
  })

  it('every button is type="button" with a visible label and a 44px minimum height', () => {
    render(<Wizard slots={[{ step: gateA }, { step: choice }]} renderCode={{}} onFinish={() => {}} />)
    fireEvent.click(btn('Yes'))
    for (const b of screen.getAllByRole('button')) {
      expect(b.getAttribute('type')).toBe('button')
      expect(b.textContent?.trim()).not.toBe('')
      expect(b.style.minHeight).toBe('44px')
    }
  })

  it('uses no web storage or cookies, and sends nothing itself', async () => {
    const setItem = vi.spyOn(Storage.prototype, 'setItem')
    const sent = vi.fn()
    vi.stubGlobal('fetch', sent)
    const beacon = vi.fn()
    Object.defineProperty(navigator, 'sendBeacon', { value: beacon, configurable: true })
    const cookieBefore = document.cookie
    render(
      <Wizard
        slots={[{ step: gateA }, { code: 'x' }, { step: choice }]}
        renderCode={{ x: (ctx) => <button type="button" onClick={() => ctx.next(1)}>Go</button> }}
        onFinish={() => {}}
      />,
    )
    fireEvent.click(btn('No'))
    fireEvent.click(btn('Yes'))
    fireEvent.click(btn('Go'))
    await act(async () => {
      fireEvent.click(btn('Put it down'))
    })
    expect(setItem).not.toHaveBeenCalled()
    expect(document.cookie).toBe(cookieBefore)
    // Answers leave the page only through onFinish.
    expect(sent).not.toHaveBeenCalled()
    expect(beacon).not.toHaveBeenCalled()
    vi.unstubAllGlobals()
    delete (navigator as { sendBeacon?: unknown }).sendBeacon
  })
})

describe('<Wizard> refuses a step with a blank question or stop message', () => {
  const blanks: [string, Step][] = [
    ['an empty question', step({ key: 'q', question: '' })],
    ['a question of spaces', step({ key: 'q', question: '  \n ' })],
    ['a missing question', step({ key: 'q', question: undefined as never })],
    ['an empty stop message on a gate', step({ key: 's', stopMessage: '' })],
    ['a stop message of spaces on a choice', { ...choice, stopMessage: '   ' }],
    ['a choice option with no label', { ...choice, options: [choice.options[0]!, { value: 'down', label: ' ', stops: false }] }],
    ['an info step with no title', step({ key: 'i', kind: 'info', question: ' ' })],
    ['a zero-width question', step({ key: 'q', question: '\u200b\u200d' })],
    ['a Hangul filler stop message', step({ key: 's', stopMessage: '\u3164' })],
    ['a braille blank option label', { ...choice, options: [choice.options[0]!, { value: 'down', label: '\u2800', stops: false }] }],
  ]
  for (const [label, blank] of blanks) {
    it(`shows an alert and no way to answer for ${label}, and never finishes`, () => {
      const onFinish = vi.fn()
      render(<Wizard slots={[{ step: blank }]} renderCode={{}} onFinish={onFinish} />)
      expect(screen.getByRole('alert').textContent).toMatch(/can't be shown/)
      for (const name of ['Yes', 'No', 'Next', 'Put it down', 'Still holding it']) expect(screen.queryByRole('button', { name: new RegExp(`^${name}`) }), name).toBeNull()
      expect(onFinish).not.toHaveBeenCalled()
    })
  }

  it('keeps Back on a blank step after a good one, and lets an info step go without a stop message', () => {
    render(<Wizard slots={[{ step: step({ key: 'i', kind: 'info', stopMessage: '' }) }, { step: step({ key: 'q', question: ' ' }) }]} renderCode={{}} onFinish={() => {}} />)
    fireEvent.click(btn('Next'))
    expect(screen.getByRole('alert').textContent).toMatch(/can't be shown/)
    fireEvent.click(btn('Back'))
    expect(heading().textContent).toBe('Question i?')
  })
})

it('<Wizard> shows a step whose text is emoji, non-Latin or has a joiner', () => {
  render(<Wizard slots={[{ step: step({ key: 'e', question: '👩\u200d🔬 火?', stopMessage: '😀' }) }]} renderCode={{}} onFinish={() => {}} />)
  expect(heading().textContent).toBe('👩\u200d🔬 火?')
  expect(btn('Yes')).toBeTruthy()
})

describe('<Wizard> Next and Back labels', () => {
  const i1 = step({ key: 'i1', kind: 'info', question: 'Check the box' })
  const i2 = step({ key: 'i2', kind: 'info', question: 'Register your kit' })
  const i3 = step({ key: 'i3', kind: 'info', question: 'Send it back' })
  const slots: WizardSlot[] = [{ step: i1 }, { step: i2 }, { step: i3 }]
  const title = (slot: WizardSlot | undefined) => (slot && 'step' in slot ? slot.step.question : undefined)
  const exact = (name: string) => screen.getByRole('button', { name })

  it('keeps Next and Back as Next and Back by default', () => {
    render(<Wizard slots={slots} renderCode={{}} onFinish={() => {}} />)
    expect(exact('Next')).toBeTruthy()
    fireEvent.click(exact('Next'))
    expect(exact('Back')).toBeTruthy()
  })

  it('uses a string label unchanged', () => {
    render(<Wizard slots={slots} renderCode={{}} onFinish={() => {}} labels={{ next: 'Continue', back: 'Previous' }} />)
    fireEvent.click(exact('Continue'))
    expect(exact('Previous')).toBeTruthy()
  })

  it('calls a function label with the target on the first, middle and last step', async () => {
    const next = vi.fn((ctx: { target?: WizardSlot }) => (ctx.target ? `Next: ${title(ctx.target)}` : 'Finish'))
    const back = vi.fn((ctx: { target?: WizardSlot }) => `Back to ${title(ctx.target)}`)
    const onFinish = vi.fn()
    render(<Wizard slots={slots} renderCode={{}} onFinish={onFinish} labels={{ next, back }} />)

    // First step: Next names the second, no Back button.
    expect(exact('Next: Register your kit').textContent).toBe('Next: Register your kit')
    expect(screen.queryByRole('button', { name: /^Back/ })).toBeNull()
    expect(next).toHaveBeenLastCalledWith(expect.objectContaining({ index: 0, total: 3, current: { step: i1 }, target: { step: i2 } }))

    // Middle step: both name their neighbors.
    fireEvent.click(exact('Next: Register your kit'))
    expect(exact('Next: Send it back')).toBeTruthy()
    expect(exact('Back to Check the box')).toBeTruthy()
    expect(next).toHaveBeenLastCalledWith(expect.objectContaining({ index: 1, current: { step: i2 }, target: { step: i3 } }))
    expect(back).toHaveBeenLastCalledWith(expect.objectContaining({ index: 1, total: 3, current: { step: i2 }, target: { step: i1 } }))

    // Last step: Next has no target and says Finish; Back names the middle.
    fireEvent.click(exact('Next: Send it back'))
    expect(exact('Back to Register your kit')).toBeTruthy()
    expect(next).toHaveBeenLastCalledWith(expect.objectContaining({ index: 2, current: { step: i3 }, target: undefined }))
    await act(async () => {
      fireEvent.click(exact('Finish'))
    })
    expect(onFinish).toHaveBeenCalledTimes(1)
  })

  it('goes back to the slot the label named', () => {
    render(<Wizard slots={slots} renderCode={{}} onFinish={() => {}} labels={{ back: (ctx) => `Back to ${title(ctx.target)}` }} />)
    fireEvent.click(exact('Next'))
    fireEvent.click(exact('Back to Check the box'))
    expect(heading().textContent).toBe('Check the box')
  })

  it('gives Back a code slot as its target', () => {
    const mixed: WizardSlot[] = [{ code: 'find-kit' }, { step: i1 }]
    render(
      <Wizard
        slots={mixed}
        renderCode={{ 'find-kit': (ctx) => <button onClick={() => ctx.next()}>Found</button> }}
        onFinish={() => {}}
        labels={{ back: (ctx) => (ctx.target && 'code' in ctx.target ? `Back to ${ctx.target.code}` : 'Back') }}
      />,
    )
    fireEvent.click(exact('Found'))
    expect(exact('Back to find-kit')).toBeTruthy()
  })

  it('names a code target on Next and lets that code screen supply its own controls', () => {
    const mixed: WizardSlot[] = [{ step: i1 }, { code: 'find-kit' }]
    const next = vi.fn(({ target }: { target?: WizardSlot }) => (target && 'code' in target ? `Next: ${target.code}` : 'Finish'))
    render(
      <Wizard
        slots={mixed}
        renderCode={{ 'find-kit': (ctx) => <button onClick={() => ctx.next()}>Found</button> }}
        onFinish={() => {}}
        labels={{ next }}
      />,
    )
    expect(exact('Next: find-kit').textContent).toBe('Next: find-kit')
    expect(next).toHaveBeenLastCalledWith({ index: 0, total: 2, current: mixed[0], target: mixed[1] })
    next.mockClear()
    fireEvent.click(exact('Next: find-kit'))
    expect(screen.getAllByRole('button').map((b) => b.textContent)).toEqual(['Found', 'Back'])
    expect(next).not.toHaveBeenCalled()
  })
})
