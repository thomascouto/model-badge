export type Loop = {
  branch: string | null
  model: string
  effort: string | null
  task: string | null
}

declare module 'claude-code' {
  interface PluginState {
    'model-badge': { loops: Record<string, Loop> }
  }
}
