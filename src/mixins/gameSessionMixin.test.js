// @vitest-environment happy-dom
/* Reprise d'une partie locale : l'état relu du navigateur doit rester jouable,
   Annuler compris. Les jeux gardent des références aux joueurs dans leur
   historique ; relues en JSON, ce seraient des copies que rien n'affiche. */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'
import { nextTick } from 'vue'
import Cricket from '../components/Cricket.vue'
import Baseball from '../components/Baseball.vue'
import { SAVE_KEY } from './gameSessionMixin.js'

vi.mock('../services/resultsService.js', () => ({ default: { sendGameVictory: vi.fn(), prepareGameData: vi.fn() } }))
const players = [{ id: 1, name: 'Mika' }, { id: 2, name: 'Julien' }]
const open = async (C, resume) => { const w = shallowMount(C, { props: { players, resume } }); await nextTick(); await flushPromises(); return w.vm }

describe('reprise de partie', () => {
  beforeEach(() => localStorage.clear())

  it('Cricket : la partie revient, et Annuler retire bien la touche', async () => {
    let vm = await open(Cricket, false)
    vm.score(1, 0); vm.score(1, 0); await nextTick()
    expect(JSON.parse(localStorage.getItem(SAVE_KEY)).game).toBe('Cricket')
    vm = await open(Cricket, true)
    const mika = vm.participants.find((p) => p.id === 1)
    expect(mika.state[0]).toBe(2)
    vm.cancel()
    expect(mika.state[0]).toBe(1)
  })

  it('Baseball : Annuler après reprise rend les points au joueur affiché', async () => {
    let vm = await open(Baseball, false)
    vm.addRuns(3); await nextTick()
    vm = await open(Baseball, true)
    expect(vm.gamePlayers[0].totalScore).toBe(3)
    vm.undo()
    expect(vm.gamePlayers[0].totalScore).toBe(0)
  })

  it('sans « Reprendre », un nouveau lancement repart de zéro', async () => {
    let vm = await open(Cricket, false)
    vm.score(1, 0); await nextTick()
    vm = await open(Cricket, false)
    expect(vm.history).toHaveLength(0)
  })
})
