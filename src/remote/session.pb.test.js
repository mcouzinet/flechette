/* Test d'intégration de session.js contre un vrai PocketBase.
   Lancé seulement si PB_TEST_URL est défini (npm run test:pb démarre une
   instance locale vierge avec le schéma de stonk-api) ; sinon ignoré. */
import { describe, it, expect, beforeAll } from 'vitest'
import { EventSource } from 'eventsource'

const URL = process.env.PB_TEST_URL
const run = URL ? describe : describe.skip

run('session.js sur PocketBase', () => {
  let S
  beforeAll(async () => {
    globalThis.EventSource = EventSource
    import.meta.env.VITE_PB_URL = URL
    S = await import('./session.js')
    // La connexion est obligatoire et sans mot de passe : un compte de test créé
    // puis ouvert par le superutilisateur local (scripts/test-pb.sh).
    const { pb } = await import('../pocketbase.js')
    const { default: PocketBase } = await import('pocketbase')
    const admin = new PocketBase(URL)
    await admin.collection('_superusers').authWithPassword('test@example.com', 'motdepasse-de-test')
    const password = 'motdepasse-de-test'
    const user = await admin.collection('users').create({ email: `test-${Date.now()}@example.com`, password, passwordConfirm: password })
    const as = await admin.collection('users').impersonate(user.id, 3600)
    pb.authStore.save(as.authStore.token, as.authStore.record)
  })

  it('refuse tout à un visiteur sans compte', async () => {
    const { default: PocketBase } = await import('pocketbase')
    const anon = new PocketBase(URL)
    await expect(anon.collection('sessions').create({ id: 'zzzzz2', gameId: 'cricket', players: [] })).rejects.toMatchObject({ status: 400 })
    const code = await S.createSession({ gameId: 'cricket', players })
    await expect(anon.collection('sessions').getOne(code.toLowerCase())).rejects.toMatchObject({ status: 404 })
  })

  const players = [{ id: 'a', name: 'Alice' }, { id: 'b', name: 'Bob' }]
  const MARK = (player, zone) => ({ player, zone })

  it('crée, rejoint, lit : le code est le seul accès', async () => {
    const code = await S.createSession({ gameId: 'cricket', players, hostName: 'Alice' })
    expect(code).toMatch(/^[A-Z2-9]{6}$/)
    const peek = await S.peekSession(code.toLowerCase())
    expect(peek.players.map((p) => p.name)).toEqual(['Alice', 'Bob'])
    await expect(S.peekSession('ZZZZZZ')).rejects.toThrow('Session introuvable')
  })

  it('le temps réel livre les tirs, l’annulation et la réinitialisation', async () => {
    const code = await S.createSession({ gameId: 'cricket', players })
    const seen = []
    const unsub = S.subscribe(code, (s) => seen.push(s.actions.length))
    const until = async (n) => { for (let i = 0; i < 50 && seen.at(-1) !== n; i++) await new Promise((r) => setTimeout(r, 100)) }
    await until(0)
    expect(await S.throwDart(code, MARK('a', 1))).toBe(true)
    await S.throwDart(code, MARK('b', 2))
    await until(2)
    await S.undoLast(code)
    await until(1)
    await S.resetGame(code)
    await until(0)
    unsub()
    expect(seen.at(-1)).toBe(0)
    expect(seen).toContain(2)
  })

  it('après une coupure du temps réel, relit les tirs manqués', async () => {
    const { pb } = await import('../pocketbase.js')
    const code = await S.createSession({ gameId: 'cricket', players })
    const seen = []
    const unsub = S.subscribe(code, (s) => seen.push(s.actions.length))
    const until = async (n) => { for (let i = 0; i < 50 && seen.at(-1) !== n; i++) await new Promise((r) => setTimeout(r, 100)) }
    await until(0)
    // Coupure simulée : le SDK ferme le flux et se reconnecte après 200 ms. Le
    // tir passe pendant ce temps : aucun événement ne le livre.
    pb.realtime.connectErrorHandler(new Error('coupure'))
    await S.throwDart(code, MARK('a', 1))
    await until(1)
    unsub()
    expect(seen.at(-1)).toBe(1)
  })

  it("une partie ne revient pas à une ancienne manche, l'hôte est figé", async () => {
    const { pb } = await import('../pocketbase.js')
    const code = await S.createSession({ gameId: 'cricket', players, hostName: 'Alice' })
    await S.resetGame(code)
    const id = code.toLowerCase()
    await expect(pb.collection('sessions').update(id, { epoch: 0 })).rejects.toMatchObject({ status: 404 })
    await expect(pb.collection('sessions').update(id, { hostName: 'Mallory' })).rejects.toMatchObject({ status: 404 })
    await S.joinSession(code, 'Bob') // la présence reste libre
  })

  it('seul un compte de `admins` lit les victoires des autres, et nul ne s\'y ajoute', async () => {
    const { default: PocketBase } = await import('pocketbase')
    const admin = new PocketBase(URL)
    await admin.collection('_superusers').authWithPassword('test@example.com', 'motdepasse-de-test')
    const account = async (n) => {
      const password = 'motdepasse-de-test'
      const u = await admin.collection('users').create({ email: `${n}-${Date.now()}@example.com`, password, passwordConfirm: password })
      return { id: u.id, pb: await admin.collection('users').impersonate(u.id, 3600) }
    }
    const boss = await account('boss'), ami = await account('ami')
    await ami.pb.collection('game_results').create({ jeu: 'Cricket', user: ami.id, joueurs: ['Dim'], vainqueur: 'Dim' })
    const seen = async (a) => (await a.pb.collection('game_results').getFullList()).filter((r) => r.user === ami.id).length
    expect(await seen(boss)).toBe(0)
    await expect(boss.pb.collection('admins').create({ user: boss.id })).rejects.toMatchObject({ status: 403 })
    await admin.collection('admins').create({ user: boss.id })
    expect(await seen(boss)).toBe(1)
    expect(await seen(ami)).toBe(1)
    expect((await ami.pb.collection('admins').getList(1, 1)).totalItems).toBe(0)
    expect((await new PocketBase(URL).collection('game_results').getFullList())).toHaveLength(0)
  })

  it('deux appareils qui tirent en même temps : aucun tir perdu, aucun doublon', async () => {
    const code = await S.createSession({ gameId: 'cricket', players })
    await Promise.all(Array.from({ length: 6 }, (_, i) => S.throwDart(code, MARK(i % 2 ? 'a' : 'b', i % 7))))
    let last
    const unsub = S.subscribe(code, (s) => { last = s })
    for (let i = 0; i < 50 && !last; i++) await new Promise((r) => setTimeout(r, 100))
    unsub()
    expect(last.actions).toHaveLength(6)
  })

  it('refuse un tir invalide et ignore les tirs après la victoire', async () => {
    const code = await S.createSession({ gameId: 'cricket', players })
    await expect(S.throwDart(code, { player: 'a', zone: 99 })).rejects.toThrow('Tir invalide')
    for (let z = 0; z < 7; z++) for (let n = 0; n < 3; n++) await S.throwDart(code, MARK('a', z))
    expect(await S.throwDart(code, MARK('b', 1))).toBe(false)
  })
})
