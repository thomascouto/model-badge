import { atom, read, update } from 'claude-code'
import type { Register } from 'claude-code'

import type { Loop } from '../types'

const MAIN = 'main'
const loops = atom({ plugin: 'model-badge', key: 'loops' } as const, {})
const EFFORT_COLORS: Record<string, string> = {
  low: 'green',
  medium: 'cyan',
  high: 'yellow',
  xhigh: 'magenta',
  max: 'red',
}

const clip = (text: string, width: number) =>
  text.length <= width ? text : `${text.slice(0, Math.max(width - 1, 0))}…`

export const register: Register = on => {
  const ended = new Set<string>()

  on('turn.step', async function* ($, e, next) {
    const id = e.agentId ?? MAIN
    const info = e.agentId
      ? (await $.agent.list()).find(agent => agent.id === e.agentId)
      : undefined
    const path = info?.cwd ?? (await $.session.cwd())
    // detect rejects where the session's files are on another machine
    const copy = await $.vcs.detect({ path }).catch(() => null)
    const loop: Loop = {
      branch: copy?.branch ?? null,
      model: e.model.replace(/^.*?claude-/, ''),
      effort: e.effort === undefined ? null : String(e.effort),
      task: info?.description ?? null,
    }
    // an interrupted run can complete while the lookups above are still pending
    await update($, loops, all => (ended.has(e.turnId) ? all : { ...all, [id]: loop }))

    return yield* next(e)
  })

  on('turn.complete', async ($, e, next) => {
    const { agentId } = e

    if (agentId) {
      ended.add(e.turnId)
      await update($, loops, all =>
        Object.fromEntries(Object.entries(all).filter(([id]) => id !== agentId)),
      )
    }

    return next(e)
  })

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    const rows = Object.entries(await read($, loops)).sort(
      ([a], [b]) => Number(b === MAIN) - Number(a === MAIN),
    )

    if (e.props.hasSurvey || rows.length === 0) {
      return next(e)
    }

    const { Box, Text } = $.ui.resolve(e)

    return (
      <Box flexDirection="column">
        {rows.map(([id, loop]) => {
          const label = `${loop.model} @ ${loop.effort ?? 'n/a'}`
          const room = e.props.bodyColumns - label.length - ' - '.length

          return (
            <Text key={id} wrap="truncate-end">
              {loop.branch ? <Text bold>{`${clip(loop.branch, room)} - `}</Text> : null}
              <Text bold color={EFFORT_COLORS[loop.effort ?? '']}>
                {label}
              </Text>
              {loop.task ? <Text dimColor>{`  ${loop.task}`}</Text> : null}
            </Text>
          )
        })}
      </Box>
    )
  })
}
