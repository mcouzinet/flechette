/* Partie locale qui ne se perd plus : son état est gardé dans le navigateur à
   chaque coup, et l'accueil propose « Reprendre la partie » après un retour, un
   rechargement ou un onglet fermé par iOS. L'écran reste allumé pendant le jeu.
   Seule la dernière partie est gardée ; elle s'efface quand elle est gagnée. */
export const SAVE_KEY = 'flechette-partie-en-cours'

// Fenêtres et réglages d'affichage : rien à reprendre.
const transient = (k) => /^(show|pending)/.test(k) || ['rules', 'errorMessage', 'isFullscreen'].includes(k)
const signature = (players) => (players || []).map((p) => `${p.id}:${p.name}`).join('|')

export function readSavedGame() {
  try { return JSON.parse(localStorage.getItem(SAVE_KEY)) } catch (_) { return null }
}
export { signature }

export function clearSavedGame() {
  try { localStorage.removeItem(SAVE_KEY) } catch (_) { /* stockage bloqué */ }
}

export default {
  props: { resume: { type: Boolean, default: false } },
  // Garde-fou commun : sendVictory ne part qu'une fois par partie. Il retombe
  // quand l'historique se vide (« Relancer », changement de règle).
  data() { return { victorySent: false } },
  watch: {
    'history.length'(n) { if (n === 0) this.victorySent = false },
  },
  mounted() {
    // Après le mounted du jeu, qui pose son état de départ.
    this.$nextTick(() => {
      const saved = readSavedGame()
      if (this.resume && saved && saved.game === this.$options.name && saved.players === signature(this.players)) {
        for (const [k, v] of Object.entries(saved.data || {})) if (k in this.$data) this.$data[k] = v
        this.relinkPlayers()
      }
      this._unwatchSave = this.$watch('$data', () => this.saveGame(), { deep: true })
      this.saveGame()
    })
    this.keepAwake()
    this._onVisible = () => { if (document.visibilityState === 'visible') this.keepAwake() }
    document.addEventListener('visibilitychange', this._onVisible)
  },
  beforeUnmount() {
    this._unwatchSave?.()
    document.removeEventListener('visibilitychange', this._onVisible)
    this._wakeLock?.release?.().catch(() => {})
  },
  methods: {
    // Le JSON relu donne des copies : l'historique et les champs comme `winner`
    // ne pointent plus sur les joueurs affichés, et Annuler modifiait une copie.
    // On rebranche tout objet joueur (reconnu par son id) sur le vrai.
    relinkPlayers() {
      const live = new Map()
      for (const list of [this.$data.gamePlayers, this.$data.participants]) {
        if (Array.isArray(list)) for (const p of list) if (p && p.id != null) live.set(p.id, p)
      }
      const link = (v) => (v && typeof v === 'object' && !Array.isArray(v) && live.has(v.id) && live.get(v.id) !== v ? live.get(v.id) : v)
      for (const k of Object.keys(this.$data)) {
        if (k !== 'gamePlayers' && k !== 'participants') this.$data[k] = link(this.$data[k])
      }
      if (Array.isArray(this.$data.history)) {
        for (const entry of this.$data.history) {
          if (entry && typeof entry === 'object') for (const k of Object.keys(entry)) entry[k] = link(entry[k])
        }
      }
    },
    saveGame() {
      if (this.$data.gameFinished) return clearSavedGame()
      const data = {}
      for (const [k, v] of Object.entries(this.$data)) if (!transient(k)) data[k] = v
      try {
        localStorage.setItem(SAVE_KEY, JSON.stringify({ game: this.$options.name, players: signature(this.players), playerList: this.players, at: Date.now(), data }))
      } catch (_) { /* stockage plein ou bloqué : on joue quand même */ }
    },
    // Le téléphone posé sur la table ne doit pas se mettre en veille. Le verrou
    // tombe quand l'onglet passe en arrière-plan : on le redemande au retour.
    async keepAwake() {
      try { this._wakeLock = await navigator.wakeLock?.request('screen') } catch (_) { /* non pris en charge ou refusé */ }
    },
  },
}
