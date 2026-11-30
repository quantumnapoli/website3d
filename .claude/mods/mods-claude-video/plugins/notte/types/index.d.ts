export type Stato = 'running' | 'pausing' | 'paused' | 'stopping' | 'stopped' | 'done' | 'failed'

export type Lavoro = {
  id: string
  goal: string
  stop: string
  repo: string
  log: string
  gnhf: string
  path: string
  weekCap: number
  fiveCap: number
  weekStart: number | null
  week: number | null
  five: number | null
  weekResets: string
  fiveResets: string
  usageAt: number
  baseSha: string
  branch: string
  commits: number
  pid: number
  startedAt: number
  endedAt: number
  resumeAt: string
  launches: number
  status: Stato
  reason: string
  summaryShown: boolean
}

declare module 'claude-code' {
  interface PluginState {
    notte: { lavoro: Shaped<Lavoro | null>; demo: boolean }
  }
}
