import { expect, test } from 'claude-code/testing'

const BAND = {
  plugin: 'model-badge',
  component: 'AbovePrompt',
  props: {
    hasSurvey: false,
    isCollapsed: false,
    isWorking: true,
    maxRows: 10,
    bodyColumns: 100,
    scroll: { offset: 0, bodyRows: 9 },
    view: {},
  },
} as const

const STEP = { turnId: 't', index: 0, messageCount: 1 }

test('shows branch, model and effort for each running loop', async ($, on) => {
  on('session.cwd', () => ({ value: '/repo' }))
  on('agent.list', () => ({
    value: [{ id: 'a1', cwd: '/worktree', description: 'Find configs' }] as never,
  }))
  on('vcs.detect', (_, e) => ({
    vcs: 'git',
    root: e.path,
    mainRoot: e.path,
    revision: 'abc',
    branch: e.path === '/repo' ? 'feat/x' : 'fix/y',
    defaultBranch: null,
    remote: null,
  }))
  on('turn.step', async function* (_, e) {
    return { turnId: e.turnId, index: e.index, answer: '', toolUses: [] } as never
  })
  on('turn.complete', () => ({ text: '' }) as never)

  const drain = async (input: object) => {
    const stream = $.turn.step({ ...STEP, ...input } as never)
    for await (const _ of stream) {
    }
  }
  await drain({ model: 'claude-opus-5-5', effort: 'high' })
  await drain({ model: 'claude-haiku-5-5', effort: 'low', agentId: 'a1' })

  for (const surface of ['terminal', 'desktop'] as const) {
    const ui = await $.ui.mount({ ...BAND, surface })
    expect(await ui.find({ type: 'Text', text: /feat\/x - opus-5-5 @ high/ })).toBeDefined()
    expect(await ui.find({ type: 'Text', text: /fix\/y - haiku-5-5 @ low\s+Find configs/ })).toBeDefined()
    expect((await ui.find({ type: 'Text', text: /^opus-5-5 @ high$/ }))?.props.color).toBe('yellow')
    expect((await ui.find({ type: 'Text', text: /^haiku-5-5 @ low$/ }))?.props.color).toBe('green')
    await ui.unmount()
  }

  await $.turn.complete({ turnId: 't', agentId: 'a1', reason: 'answer', answer: '', text: '' } as never)

  const ui = await $.ui.mount({ ...BAND, surface: 'terminal' })
  expect(await ui.find({ type: 'Text', text: /haiku/ })).toBeUndefined()
  await ui.unmount()
})

test('outside a repository shows only model and effort', async ($, on) => {
  on('session.cwd', () => ({ value: '/tmp' }))
  on('vcs.detect', () => null as never)
  on('turn.step', async function* (_, e) {
    return { turnId: e.turnId, index: e.index, answer: '', toolUses: [] } as never
  })

  for await (const _ of $.turn.step({ ...STEP, model: 'claude-opus-5-5', effort: 'high' } as never)) {
  }

  const ui = await $.ui.mount({ ...BAND, surface: 'terminal' })
  expect(await ui.find({ type: 'Text', text: /^opus-5-5 @ high$/ })).toBeDefined()
  await ui.unmount()
})

test('a run that ends while its row is being built leaves none', async ($, on) => {
  on('agent.list', () => ({ value: [{ id: 'a1', cwd: '/w', description: 'd' }] as never }))
  on('turn.complete', () => ({ text: '' }) as never)
  on('vcs.detect', async () => {
    await $.turn.complete({ turnId: 't', agentId: 'a1', reason: 'aborted', answer: '', text: '' } as never)
    return null as never
  })
  on('turn.step', async function* (_, e) {
    return { turnId: e.turnId, index: e.index, answer: '', toolUses: [] } as never
  })
  on('ui.render', ($, e) => {
    const { Text } = $.ui.resolve(e)
    return <Text>engine</Text>
  })

  for await (const _ of $.turn.step({ ...STEP, model: 'claude-haiku-5-5', agentId: 'a1' } as never)) {
  }

  const ui = await $.ui.mount({ ...BAND, surface: 'terminal' })
  expect(await ui.find({ type: 'Text', text: /haiku/ })).toBeUndefined()
  await ui.unmount()
})

test('a long branch is shortened so model and effort stay visible', async ($, on) => {
  on('session.cwd', () => ({ value: '/repo' }))
  on('vcs.detect', () => ({
    vcs: 'git',
    root: '/repo',
    mainRoot: '/repo',
    revision: 'abc',
    branch: 'feature/a-very-long-branch-name-that-does-not-fit',
    defaultBranch: null,
    remote: null,
  }))
  on('turn.step', async function* (_, e) {
    return { turnId: e.turnId, index: e.index, answer: '', toolUses: [] } as never
  })

  const model = 'us.anthropic.claude-opus-5-5'
  for await (const _ of $.turn.step({ ...STEP, model, effort: 'high' } as never)) {
  }

  const ui = await $.ui.mount({ ...BAND, props: { ...BAND.props, bodyColumns: 30 }, surface: 'terminal' })
  expect((await ui.find({ type: 'Text', text: /@ high/ }))?.text).toBe('feature/a-v… - opus-5-5 @ high')
  await ui.unmount()
})
