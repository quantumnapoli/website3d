import { expect, test } from 'claude-code/testing'

import { leggiArgomenti } from '../hooks/argomenti'
import { leggiRateLimit, cinqueOreFinte } from '../hooks/register'

const PANE = {
  plugin: 'notte',
  component: 'Pane',
  requestId: 'notte',
  props: { title: 'Notte', isFocused: false, bodyColumns: 60, placement: 'dock', scroll: { offset: 0, bodyRows: 30 }, view: {} },
} as const

test('legge obiettivo, tetti e condizione di stop', async () => {
  expect(leggiArgomenti('"scrivi i test del CRM" settimana 15% 5ore 80% stop "quando ogni percorso ha un test"')).toEqual({
    goal: 'scrivi i test del CRM', stop: 'quando ogni percorso ha un test', weekCap: 15, fiveCap: 80,
  })
  expect(leggiArgomenti('«rifai il README» settimana 7,5')).toEqual({ goal: 'rifai il README', stop: '', weekCap: 7.5, fiveCap: 80 })
  expect(typeof leggiArgomenti('"x"')).toBe('string')
  expect(typeof leggiArgomenti('2e76 settimana 8%')).toBe('string')
  expect(leggiArgomenti('"rifai i test"')).toEqual({ goal: 'rifai i test', stop: '', weekCap: 15, fiveCap: 80 })
  expect(typeof leggiArgomenti('settimana 10%')).toBe('string')
  expect(leggiArgomenti("Sistema la routine della SEO. Voglio che consumi al massimo il 5% del limite settimanale e l'80% di tutte le sessioni di 5 ore.")).toEqual({ goal: 'Sistema la routine della SEO.', stop: '', weekCap: 5, fiveCap: 80 })
  expect(typeof leggiArgomenti('"x" settimana 0')).toBe('string')
})

test('il pannello senza lavoro dice come partire', async ($) => {
  for (const surface of ['terminal', 'desktop'] as const) {
    const ui = await $.ui.mount({ ...PANE, surface })
    expect((await ui.find({ type: 'Text', text: /Nessun lavoro/ }))?.text).toBe('Nessun lavoro. Avvia con:')
    await ui.unmount()
  }
})

test('il pannello mostra un lavoro in corso', async ($, on) => {
  const l = {
    id: 'a', goal: 'scrivi i test del CRM', stop: '', repo: '/r', log: '/l.log', gnhf: '/g', path: '/p',
    weekCap: 15, fiveCap: 80, weekStart: 52, week: 58, five: 40, weekResets: '2026-11-25T16:00:00Z', fiveResets: '2026-11-21T03:10:00Z',
    usageAt: 1, baseSha: 'abcdef1234', branch: 'gnhf/test-crm', commits: 3, pid: 9, startedAt: 1, endedAt: 0,
    resumeAt: '', launches: 1, status: 'running', reason: '', summaryShown: false,
  }
  on('state.get', () => ({ value: { value: { shape: 'lavoro-1', value: l }, version: 1 } }))
  for (const surface of ['terminal', 'desktop'] as const) {
    const ui = await $.ui.mount({ ...PANE, surface })
    expect((await ui.find({ type: 'Text', text: /scrivi i test/ }))?.text).toContain('scrivi i test del CRM')
    expect((await ui.find({ type: 'Text', text: /commit/ }))?.text).toBe('3 commit sul ramo gnhf/test-crm')
    expect((await ui.find({ type: 'Text', text: /usati/ }))?.text).toContain('usati 6.0 su 15 punti')
    await ui.unmount()
  }
})

test('la quota letta dalla CLI, anche senza finestra da 5 ore', async () => {
  const solo7 = '{"type":"system"}\n{"type":"rate_limit_event","rate_limit_info":{"status":"allowed","resetsAt":1795622400,"rateLimitType":"seven_day","unifiedWindows":{"seven_day":{"utilization":0.47,"resetsAt":1795622400,"status":"allowed"}}}}'
  expect(leggiRateLimit(solo7)).toEqual({ week: 47, five: null, weekResets: '2026-11-25T16:00:00.000Z', fiveResets: '' })
  const tutte = '{"type":"rate_limit_event","rate_limit_info":{"unifiedWindows":{"seven_day":{"utilization":0.2,"resetsAt":1795622400},"five_hour":{"utilization":0.655,"resetsAt":1795622400}}}}'
  expect(leggiRateLimit(tutte).five).toBe(65.5)
  expect(leggiRateLimit('niente').week).toBe(null)
})

test('la finestra delle 5 ore finta della modalita demo', async () => {
  const f = cinqueOreFinte({ week: 49, weekStart: 47, startedAt: Date.parse('2026-11-20T18:00:00Z') })
  expect(f.five).toBe(30)
  expect(f.fiveResets).toBe('2026-11-20T22:12:00.000Z')
})
