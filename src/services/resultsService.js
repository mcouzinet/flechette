import { track } from './analytics.js'
// Rien de PocketBase n'est importe statiquement : le chemin sans compte n'ecrit
// que dans localStorage et ne doit donc rien telecharger.
const loadAccount = () => import('./account.js')

// Un compte n'existe que si PocketBase a laisse sa trace : on peut le savoir
// sans charger une seule ligne du SDK.
function mayHaveAccount() {
  try {
    return !!localStorage.getItem('pocketbase_auth')
  } catch {
    return false
  }
}

// Identifiant choisi par l'appareil (format PocketBase : 15 caractères
// [a-z0-9]). Une victoire garde le même du premier envoi à l'import : si un
// envoi a réussi sans que la réponse arrive, le renvoi est refusé comme
// doublon au lieu d'enregistrer deux fois la même partie.
const newResultId = () => Array.from(crypto.getRandomValues(new Uint8Array(15)), (b) => 'abcdefghijklmnopqrstuvwxyz0123456789'[b % 36]).join('')
const isDuplicate = (e) => e && e.status === 400 && e.response?.data?.id?.code === 'validation_not_unique'

// Moment où la partie a été jouée. `created` est la date d'enregistrement : pour
// une victoire importée, la vraie date est ailleurs.
export function playedAt(r) {
  if (r.extra?.date) return r.extra.date
  if (r.created && (!r.date || r.created.startsWith(r.date))) return r.created.replace(' ', 'T')
  return r.date || ''
}

class ResultsService {
  async sendGameVictory(gameData) {
    gameData = { ...gameData, id: gameData.id || newResultId() }
    track('Partie terminée', { jeu: gameData.gameType, joueurs: gameData.participants.length, distance: false })
    if (!mayHaveAccount()) {
      this.saveToLocalStorage(gameData)
      return null
    }
    const { currentUser } = await loadAccount()
    const { pb } = await import('../pocketbase.js')
    const user = currentUser()
    if (!user) {
      this.saveToLocalStorage(gameData)
      return null
    }
    try {
      const payload = {
        id: gameData.id,
        jeu: gameData.gameType,
        joueurs: gameData.participants.map(p => p.name),
        scores: gameData.participants.map(p => {
          if (gameData.gameType === 'Shanghai' || gameData.gameType === 'CountUp') {
            return p.totalScore || 0
          } else if (gameData.gameType === 'Cricket') {
            return p.score || 0
          } else if (['Horloge', 'Killer', 'Morpion'].includes(gameData.gameType)) {
            return p.score || p.totalScore || 0
          } else if (['Halve-It', 'Baseball', 'Bobs27'].includes(gameData.gameType)) {
            return p.totalScore ?? p.score ?? 0
          } else {
            const gameRule = parseInt(gameData.gameType)
            return gameRule - (p.score || 0)
          }
        }),
        vainqueur: gameData.winner.name,
        scoreVainqueur: gameData.winner.finalScore,
        totalMoves: gameData.totalMoves,
        date: new Date().toISOString().split('T')[0],
        user: user.id
      }

      return await pb.collection('game_results').create(payload)
    } catch (error) {
      console.error('Erreur d\'enregistrement, sauvegarde locale :', error)
      this.saveToLocalStorage(gameData)
      throw error
    }
  }

  saveToLocalStorage(gameData) {
    try {
      const victories = JSON.parse(localStorage.getItem('dartVictories') || '[]')
      victories.push({
        id: gameData.id,
        date: new Date().toISOString(),
        gameType: gameData.gameType,
        winner: gameData.winner.name,
        score: gameData.winner.finalScore,
        participants: gameData.participants.map(p => p.name),
        totalMoves: gameData.totalMoves
      })
      localStorage.setItem('dartVictories', JSON.stringify(victories))
      console.log('Victoire sauvegardée localement !')
    } catch (error) {
      console.warn('Erreur sauvegarde locale:', error)
    }
  }

  /** Envoie dans le compte les victoires gardées dans ce navigateur avant la
   *  connexion. Chacune quitte le stockage local dès qu'elle est enregistrée
   *  (ou refusée comme doublon grâce à son identifiant) : une coupure en route
   *  ne crée ni perte ni doublon. Une entrée que le serveur refuse pour une
   *  autre raison est écartée au lieu de bloquer toutes les suivantes. */
  async importLocalVictories() {
    const { currentUser } = await loadAccount()
    const { pb } = await import('../pocketbase.js')
    const user = currentUser()
    if (!user) return 0
    let pending = this.getLocalVictories()
    let sent = 0
    while (pending.length) {
      const v = pending[0]
      try {
        await pb.collection('game_results').create({
          ...(v.id ? { id: v.id } : {}),
          jeu: v.gameType,
          joueurs: v.participants || [],
          scores: [],
          vainqueur: v.winner,
          scoreVainqueur: v.score,
          totalMoves: v.totalMoves,
          date: (v.date || '').split('T')[0],
          user: user.id,
          extra: { importeDe: 'navigateur', date: v.date },
        })
        sent++
      } catch (e) {
        if (isDuplicate(e)) { /* déjà enregistrée */ }
        else if (e && e.status === 400) console.warn('Victoire locale écartée, refusée par le serveur :', e.response?.data)
        else throw e // réseau ou serveur : on réessaiera au prochain démarrage
      }
      pending = pending.slice(1)
      localStorage.setItem('dartVictories', JSON.stringify(pending))
    }
    return sent
  }

  getLocalVictories() {
    try {
      return JSON.parse(localStorage.getItem('dartVictories') || '[]')
    } catch {
      return []
    }
  }

  async getGameResults(maxResults = 50) {
    if (!mayHaveAccount()) return []
    const { currentUser } = await loadAccount()
    const { pb } = await import('../pocketbase.js')
    const user = currentUser()
    if (!user) return []

    try {
      const page = await pb.collection('game_results').getList(1, maxResults, {
        filter: pb.filter('user = {:u}', { u: user.id }),
        sort: '-created',
      })
      return page.items
    } catch (error) {
      console.error('Erreur lecture des résultats :', error)
      return []
    }
  }

  /** Vrai si le compte figure dans `admins`. Simple affichage : c'est la règle
   *  du serveur qui décide de ce qu'un compte peut lire. */
  async isAdmin() {
    if (!mayHaveAccount()) return false
    try {
      const { pb } = await import('../pocketbase.js')
      return (await pb.collection('admins').getList(1, 1)).totalItems > 0
    } catch {
      return false
    }
  }

  /** Les victoires de tous les comptes (le serveur n'en rend que les siennes à un non-admin). */
  async getAllResults() {
    const { pb } = await import('../pocketbase.js')
    return pb.collection('game_results').getFullList({ sort: '-created' })
  }

  prepareGameData(winner, participants, history, gameType) {
    let sortedParticipants, scoreDifference, winnerScore

    if (gameType === 'Shanghai') {
      sortedParticipants = [...participants].sort((a, b) => b.totalScore - a.totalScore)
      const secondPlace = sortedParticipants[1]
      scoreDifference = secondPlace ? winner.totalScore - secondPlace.totalScore : 0
      winnerScore = winner.totalScore
    } else if (gameType === 'Cricket') {
      sortedParticipants = [...participants].sort((a, b) => a.score - b.score)
      const secondPlace = sortedParticipants[1]
      scoreDifference = secondPlace ? secondPlace.score - winner.score : 0
      winnerScore = winner.score
    } else if (gameType === 'Horloge') {
      sortedParticipants = [...participants].sort((a, b) => b.currentTarget - a.currentTarget)
      scoreDifference = 0
      winnerScore = 21
    } else if (gameType === 'Killer') {
      sortedParticipants = [...participants].sort((a, b) => {
        if (a.eliminated && !b.eliminated) return 1
        if (!a.eliminated && b.eliminated) return -1
        return b.lives - a.lives
      })
      scoreDifference = 0
      winnerScore = winner.lives
    } else if (gameType === 'Morpion') {
      sortedParticipants = [...participants]
      scoreDifference = 0
      winnerScore = 1
    } else if (gameType === 'CountUp') {
      sortedParticipants = [...participants].sort((a, b) => (b.totalScore || 0) - (a.totalScore || 0))
      const secondPlace = sortedParticipants[1]
      winnerScore = winner.totalScore || 0
      scoreDifference = secondPlace ? winnerScore - (secondPlace.totalScore || 0) : 0
    } else if (gameType === 'Halve-It' || gameType === 'Baseball') {
      sortedParticipants = [...participants].sort((a, b) => (b.totalScore || b.score || 0) - (a.totalScore || a.score || 0))
      const secondPlace = sortedParticipants[1]
      winnerScore = winner.totalScore || winner.score || 0
      scoreDifference = secondPlace ? winnerScore - (secondPlace.totalScore || secondPlace.score || 0) : 0
    } else if (gameType === 'Bobs27') {
      sortedParticipants = [...participants].sort((a, b) => {
        if (a.eliminated && !b.eliminated) return 1
        if (!a.eliminated && b.eliminated) return -1
        return b.score - a.score
      })
      scoreDifference = 0
      winnerScore = winner.score
    } else {
      const gameRule = parseInt(gameType)
      sortedParticipants = [...participants].sort((a, b) => a.score - b.score)
      const secondPlace = sortedParticipants[1]
      scoreDifference = secondPlace ? secondPlace.score - winner.score : 0
      winnerScore = gameRule - winner.score
    }

    return {
      winner: {
        ...winner,
        finalScore: winnerScore
      },
      participants: sortedParticipants,
      scoreDifference,
      totalMoves: history.length,
      gameType: gameType || 'Cricket',
      date: new Date().toISOString()
    }
  }
}

export default new ResultsService()
