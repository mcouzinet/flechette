// @vitest-environment happy-dom
// Essai sans compte : une première partie sur place, puis la connexion.
import { describe, it, expect, beforeEach, vi } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import App from './App.vue'

// Écrans chargés à la demande : inutile de charger les vrais ici.
vi.mock('./components/Connexion.vue', () => ({ __esModule: true, default: { render: () => null } }))
vi.mock('./components/Cricket.vue', () => ({ __esModule: true, default: { render: () => null } }))

const open = async () => {
  const w = mount(App)
  await flushPromises()
  return w
}

describe('essai sans compte', () => {
  beforeEach(() => {
    localStorage.clear()
    window.history.replaceState({}, '', '/')
    vi.stubGlobal('scrollTo', () => {})
  })

  it("s'ouvre, survit au rechargement et s'arrête après une victoire", async () => {
    const w = await open()
    expect(w.vm.screen).toBe('login')
    w.vm.startTrial()
    expect(w.vm.screen).toBe('home')

    const again = await open()
    expect(again.vm.screen).toBe('home')
    again.vm.currentComponent = 'Cricket'
    await flushPromises()
    localStorage.setItem('dartVictories', JSON.stringify([{ winner: 'Léa' }]))
    expect(again.vm.screen).toBe('local-game') // on reste sur l'écran de victoire
    again.vm.currentComponent = null
    await flushPromises()
    expect(again.vm.screen).toBe('login')
    expect((await open()).vm.screen).toBe('login')
  })

  it('ne donne pas accès au jeu à distance', async () => {
    const w = await open()
    w.vm.startTrial()
    w.vm.openJoin()
    expect(w.vm.screen).toBe('login')
    w.vm.startTrial()
    w.vm.players = [{ id: 1, name: 'A' }, { id: 2, name: 'B' }]
    w.vm.remotePlay = true
    await w.vm.launchSelectedGame()
    expect(w.vm.screen).toBe('login')
  })

  it("un lien d'invitation demande un compte, même pendant l'essai", async () => {
    localStorage.setItem('stonk-essai', '1')
    window.history.replaceState({}, '', '/?partie=ABC123')
    const w = await open()
    expect(w.vm.screen).toBe('login')
    expect(w.vm.joinCode).toBe('ABC123')
  })
})
