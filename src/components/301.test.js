// @vitest-environment happy-dom
/* Dépassement au 301 : le joueur revient à son score du début de volée (il
   récupérait avant les points de toute sa partie), et Annuler défait le coup
   en un appui en rendant la main et les fléchettes exactes. */
import { describe, it, expect, vi } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import X01 from './301.vue'

vi.mock('../services/resultsService.js', () => ({ default: { sendGameVictory: vi.fn(), prepareGameData: vi.fn() } }))

const game = () => {
  const w = shallowMount(X01, { props: { players: [{ id: 1, name: 'Mika' }, { id: 2, name: 'Julien' }] } })
  const vm = w.vm
  const dart = (n, type = 'single') => { vm.scoreType = type; vm.selectedScore = n; vm.addScore() }
  return { vm, dart }
}

describe('301 : dépassement', () => {
  it('rend le score du début de volée, pas celui de toute la partie', () => {
    const { vm, dart } = game()
    dart(20, 'triple'); dart(20, 'triple'); dart(20, 'triple') // Mika 121
    dart(1); dart(1); dart(1) // Julien
    dart(20, 'triple'); dart(20, 'triple') // Mika 1
    dart(20, 'triple') // dépasse
    expect(vm.gamePlayers[0].score).toBe(121)
    expect(vm.currentPlayerIndex).toBe(1)
    expect(vm.history.at(-1).type).toBe('bust')
  })

  it('Annuler défait le dépassement en un appui, avec les bonnes fléchettes', () => {
    const { vm, dart } = game()
    dart(20, 'triple'); dart(20, 'triple'); dart(20, 'triple')
    dart(1); dart(1); dart(1)
    dart(20, 'triple'); dart(20, 'triple'); dart(20, 'triple')
    vm.undoLastScore()
    expect(vm.gamePlayers[0].score).toBe(1)
    expect(vm.currentPlayerIndex).toBe(0)
    expect(vm.gamePlayers[0].dartsLeft).toBe(1)
    dart(1) // la dernière fléchette de Mika : il gagne
    expect(vm.gameFinished).toBe(true)
  })

  it("Annuler une fin de volée rend la main au joueur d'avant", () => {
    const { vm, dart } = game()
    dart(5); dart(5); dart(5)
    expect(vm.currentPlayerIndex).toBe(1)
    vm.undoLastScore()
    expect(vm.currentPlayerIndex).toBe(0)
    expect(vm.gamePlayers[0]).toMatchObject({ score: 291, dartsLeft: 1 })
  })
})

describe('301 : saisie et victoire', () => {
  it('Manqué ne vaut que pour une fléchette', () => {
    const { vm } = game()
    vm.selectMiss(); vm.addScore()
    vm.selectScore(20); vm.addScore()
    expect(vm.gamePlayers[0].score).toBe(281)
  })

  it("annuler puis rejouer la fléchette gagnante n'enregistre qu'une victoire", async () => {
    const { default: results } = await import('../services/resultsService.js')
    results.sendGameVictory.mockClear()
    const { vm, dart } = game()
    vm.gamePlayers[0].score = 40; vm.gamePlayers[0].turnStart = 40
    dart(20, 'double')
    vm.undoLastScore()
    dart(20, 'double')
    await Promise.resolve()
    expect(results.sendGameVictory).toHaveBeenCalledTimes(1)
  })
})
