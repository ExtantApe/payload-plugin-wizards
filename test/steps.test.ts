import type { Config, Payload } from 'payload'
import { describe, expect, it, vi } from 'vitest'

import { wizardsPlugin } from '../src/plugin.js'
import { assertGuarded, flowsOf, guardDb, stepsCollection } from '../src/steps.js'
import type { FlowRegistration, Resolved } from '../src/types.js'

const options: Resolved = { slug: 'guided-steps', flows: {}, edit: () => true, media: 'media', adminGroup: 'Wizards' }

describe('flow registration', () => {
  const flow = { slots: [{ code: 'intro' }] }
  const registered = (wizardFlows: FlowRegistration[]) =>
    flowsOf({ config: { custom: { wizards: options, wizardFlows } } } as unknown as Payload)

  it.each([
    { label: 'empty', owner: '', expected: 'a plugin' },
    { label: 'whitespace-only', owner: '   ', expected: 'a plugin' },
    { label: 'named', owner: 'onboarding', expected: 'onboarding' },
  ])('refuses a duplicate flow after an $label owner and names both registrants', ({ owner, expected }) => {
    expect(() => registered([
      { owner, flows: { welcome: flow } },
      { owner: 'events', flows: { welcome: flow } },
    ])).toThrow(`the flow "welcome" is registered by both ${expected} and events.`)
  })

  it('accepts a distinct flow from an empty owner', () => {
    expect(registered([
      { owner: 'events', flows: { checkIn: flow } },
      { owner: '', flows: { welcome: flow } },
    ])).toEqual({ checkIn: flow, welcome: flow })
  })
})

describe('captions uploads', () => {
  const beforeChange = stepsCollection(options).hooks!.beforeChange![0]!
  const data = { kind: 'info', question: 'Welcome', captions: 'captions-id' }

  it.each([
    { mimeType: 'text/vtt', filename: 'captions.vtt', valid: true },
    { mimeType: 'text/plain', filename: 'a.VTT', valid: true },
    { mimeType: 'text/plain', filename: 'notes.txt', valid: false },
    { mimeType: 'image/png', filename: 'image.vtt', valid: false },
  ])('validates $mimeType captions named $filename', async ({ mimeType, filename, valid }) => {
    const findByID = vi.fn().mockResolvedValue({ mimeType, filename })
    const req = { payload: { findByID } }
    const result = beforeChange({ data, req } as unknown as Parameters<typeof beforeChange>[0])

    if (valid) {
      await expect(result).resolves.toBe(data)
    } else {
      await expect(result).rejects.toThrow('The captions need to be a WebVTT (.vtt) file.')
    }
    expect(findByID).toHaveBeenCalledExactlyOnceWith({
      collection: 'media', id: 'captions-id', depth: 0, overrideAccess: true, req,
    })
  })
})

describe('scoped adapter start-up', () => {
  const scoped: Resolved = { ...options, scope: { where: () => ({ site: { equals: 'a' } }) } }
  const wrappedAdapter = () => {
    const fn = async () => ({})
    const adapter = { find: fn, create: fn, updateOne: fn, deleteOne: fn, deleteMany: fn, updateMany: fn, upsert: fn }
    const db = guardDb(scoped, { init: () => adapter } as unknown as Config['db'])
    return db.init({} as Parameters<typeof db.init>[0]) as unknown as Partial<typeof adapter>
  }
  const payloadWith = (db: ReturnType<typeof wrappedAdapter>) =>
    ({ db, config: { collections: [] } }) as unknown as Payload

  it.each(['create', 'find'] as const)('refuses a wrapped adapter missing %s', (name) => {
    const db = wrappedAdapter()
    delete db[name]
    expect(() => assertGuarded(scoped, payloadWith(db))).toThrow(new RegExp(`no ${name}`))
  })

  it.each(['updateMany', 'upsert'] as const)('accepts a wrapped adapter with no %s, since there is nothing to bypass', (name) => {
    const db = wrappedAdapter()
    delete db[name]
    expect(() => assertGuarded(scoped, payloadWith(db))).not.toThrow()
  })

  it('accepts a complete wrapped adapter', () => {
    expect(() => assertGuarded(scoped, payloadWith(wrappedAdapter()))).not.toThrow()
  })
})

describe('start-up order', () => {
  it('sees a replacement made by an earlier plugin’s start-up code', async () => {
    const fn = async () => ({})
    const raw = { find: fn, create: fn, updateOne: fn, deleteOne: fn, deleteMany: fn, updateMany: fn, upsert: fn }
    const db = { init: () => raw } as unknown as Config['db']
    const earlier = {
      db,
      collections: [{ slug: 'media', upload: true, fields: [] }],
      onInit: async (p: Payload) => { (p.db as unknown as Record<string, unknown>).create = fn },
    } as unknown as Config
    const out = wizardsPlugin({ flows: {}, access: { edit: () => true }, scope: { where: () => ({ site: { equals: 'a' } }) } })(earlier) as Config
    const adapter = (out.db.init as (a: unknown) => unknown)({}) as Record<string, unknown>
    const payload = { db: adapter, config: { custom: out.custom, collections: out.collections }, logger: { warn: () => {} } } as unknown as Payload
    await expect(out.onInit!(payload)).rejects.toThrow(/not the one this plugin wrapped/)
  })
})
