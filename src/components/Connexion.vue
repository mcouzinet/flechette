<template>
  <div class="cx">
    <div class="cx-card">
      <div class="cx-brand">
        <div class="chalk-target w-9 h-9"><svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="19" fill="currentColor" opacity=".25"/><circle cx="20" cy="20" r="13" fill="var(--chalk-bg, #142019)"/><circle cx="20" cy="20" r="8" fill="currentColor" opacity=".25"/><circle cx="20" cy="20" r="3" fill="currentColor"/></svg></div>
        <h1 class="cx-title">STONK</h1>
      </div>
      <p class="cx-hook">Lance tes fléchettes, Stonk compte les points.</p>
      <p v-if="lead" class="cx-lead">{{ lead }}</p>
      <p v-if="!invited" class="cx-about">Le tableau de score gratuit pour jouer entre amis : Cricket, 301, 501, Killer et d'autres jeux, autour de la même cible ou chacun chez soi.</p>

      <template v-if="trial">
        <button class="cx-go cx-try" @click="$emit('guest')">Jouer sans compte</button>
        <p class="cx-or">ou connecte-toi pour garder tes scores</p>
      </template>

      <!-- Fournisseurs configurés sur le serveur seulement (lus dans auth-methods). -->
      <div v-if="providers.length" class="cx-providers">
        <button v-for="p in providers" :key="p" class="cx-btn" :class="'cx-' + p" :disabled="busy"
          @click="withProvider(p)">{{ LABELS[p] || p }}</button>
        <p class="cx-or">ou par email</p>
      </div>

      <div v-if="!otpId" class="cx-pane">
        <label for="cx-email" class="sr-only">Ton adresse email</label>
        <input id="cx-email" v-model="email" type="email" placeholder="ton adresse email" @keyup.enter="sendCode"
          autocapitalize="none" autocorrect="off" spellcheck="false" autocomplete="email" enterkeyhint="send" class="cx-input" />
        <button class="cx-go" :disabled="!email.trim() || busy" @click="sendCode">
          {{ busy ? 'Envoi en cours…' : 'Recevoir un code' }}</button>
      </div>

      <div v-else class="cx-pane">
        <p class="cx-note">Code envoyé à {{ email }}.</p>
        <label for="cx-code" class="sr-only">Code reçu par email</label>
        <input id="cx-code" v-model="code" placeholder="code à 6 chiffres" @keyup.enter="checkCode"
          inputmode="numeric" autocomplete="one-time-code" maxlength="6" enterkeyhint="go" class="cx-input cx-code" />
        <button class="cx-go" :disabled="code.trim().length < 6 || busy" @click="checkCode">
          {{ busy ? 'Vérification…' : 'Se connecter' }}</button>
        <button class="cx-link" @click="otpId = null; code = ''; error = ''">changer d'adresse</button>
      </div>

      <p v-if="error" class="cx-error" role="alert">{{ error }}</p>
      <p class="cx-help">Pas de mot de passe : tu reçois un code à 6 chiffres par email. La première fois, ton compte se crée tout seul.</p>
    </div>

    <div class="cx-more">
      <section>
        <h2>Comment ça marche</h2>
        <ol class="cx-steps">
          <li><b>Note les joueurs</b>Écris les noms sur la feuille, à partir de deux.</li>
          <li><b>Choisis un jeu</b>Dix jeux au choix, avec les règles à portée de main pendant la partie.</li>
          <li><b>Note chaque fléchette</b>Touche ce qui vient d'être marqué. Stonk fait les calculs et annonce le gagnant. Une erreur ? Tu annules le dernier coup.</li>
        </ol>
        <img class="cx-shot" src="/apercu-cricket.webp" width="780" height="980" loading="lazy"
          alt="Une partie de Cricket dans Stonk : la grille des zones et le score de chaque joueur." />
      </section>

      <section>
        <h2>Pourquoi un compte ?</h2>
        <dl class="cx-why">
          <dt>Garder tes scores</dt>
          <dd>Tes victoires sont enregistrées et tu les retrouves sur tous tes appareils. Celle de ta partie sans compte s'y ajoute.</dd>
          <dt>Jouer à distance</dt>
          <dd>Tu envoies un lien, et chacun note ses fléchettes sur son téléphone. Tout le monde voit le même tableau.</dd>
          <dt>Et mon adresse email ?</dt>
          <dd>Elle sert à te connecter. Tu restes connecté ensuite, sans redemander un code à chaque partie.</dd>
        </dl>
      </section>

      <section>
        <h2>Les 10 jeux</h2>
        <ul class="cx-games">
          <li v-for="p in PAGES" :key="p.id"><a v-if="!native" :href="`/regles/${p.slug}/`">{{ p.name }}</a><span v-else>{{ p.name }}</span></li>
        </ul>
        <p v-if="!native" class="cx-help">Touche un jeu pour lire ses règles, ou <a href="/regles/">parcours les dix</a>.</p>
      </section>
    </div>
  </div>
</template>

<script>
import { requestCode, verifyCode, signInWithProvider, listProviders } from '../services/account.js'
import { friendlyError } from '../services/errors.js'
import { PAGES } from '../../scripts/seo.js'

export default {
  name: 'Connexion',
  props: {
    invited: { type: Boolean, default: false },
    trial: { type: Boolean, default: false }, // une première partie sans compte est encore possible
    played: { type: Boolean, default: false }, // des victoires attendent dans ce navigateur
  },
  emits: ['connected', 'guest'],
  data() {
    return {
      PAGES,
      native: !!window.Capacitor?.isNativePlatform?.(), // les pages de règles ne vivent que sur le web
      LABELS: { google: 'Continuer avec Google', discord: 'Continuer avec Discord', apple: ' Continuer avec Apple' },
      providers: [], email: '', code: '', otpId: null, busy: false, error: '',
    }
  },
  computed: {
    lead() {
      if (this.invited) return 'Connecte-toi pour rejoindre la partie.'
      if (this.played) return 'Ta partie est gardée sur cet appareil. Connecte-toi pour l\'ajouter à tes scores et continuer à jouer.'
      return ''
    },
  },
  async mounted() {
    this.providers = await listProviders()
  },
  methods: {
    // Pas d'await avant signInWithProvider : la fenêtre du fournisseur doit
    // s'ouvrir dans le geste du clic (Safari iOS bloque sinon).
    withProvider(p) {
      this.busy = true
      this.error = ''
      signInWithProvider(p)
        .then((u) => { if (u) this.$emit('connected', u) })
        .catch((e) => { console.error('Connexion ' + p + ' :', e); this.error = friendlyError(e, 'La connexion a échoué. Réessaie ou passe par l\'email.') })
        .finally(() => { this.busy = false })
    },
    async sendCode() {
      if (!this.email.trim()) return
      this.busy = true
      this.error = ''
      try {
        this.otpId = await requestCode(this.email)
        this.code = ''
      } catch (e) {
        console.error('Envoi du code :', e)
        this.error = friendlyError(e, e && e.status === 400 ? 'Adresse email invalide. Vérifie-la.' : 'Le code n\'a pas pu partir. Réessaie dans un instant.')
      } finally {
        this.busy = false
      }
    },
    async checkCode() {
      this.busy = true
      this.error = ''
      try {
        const u = await verifyCode(this.otpId, this.code)
        if (u) this.$emit('connected', u)
      } catch (e) {
        console.error('Vérification du code :', e)
        this.error = friendlyError(e, 'Code invalide ou expiré.')
      } finally {
        this.busy = false
      }
    },
  },
}
</script>

<style scoped>
.cx {
  min-height: 100%; display: flex; flex-direction: column; align-items: center; gap: 56px;
  padding: calc(32px + env(safe-area-inset-top)) 26px calc(40px + env(safe-area-inset-bottom));
}
.cx-card { width: 100%; max-width: 400px; display: flex; flex-direction: column; gap: 14px; color: var(--chalk-cream); }
.cx-brand { display: flex; align-items: center; gap: 12px; }
.cx-title { font-family: var(--font-display); font-size: 40px; letter-spacing: 2px; margin: 0; text-shadow: 0 1px 0 rgba(0,0,0,.3); }
.cx-hook { margin: 4px 0 8px; font-family: var(--font-hand); font-weight: 700; font-size: 34px; line-height: 1.1; color: var(--chalk-gold); text-wrap: balance; }
.cx-lead { font-family: var(--font-hand); font-weight: 600; font-size: 21px; color: var(--chalk-cream); margin: 0 0 8px; line-height: 1.25; }
.cx-about { margin: 0 0 8px; font-size: 16px; line-height: 1.5; color: var(--chalk-faint); }
.cx-help { margin: 0; font-size: 15px; line-height: 1.5; color: var(--chalk-faint); }
.cx-help a, .cx-games a { color: var(--chalk-gold); text-decoration: underline; text-underline-offset: 3px; }
.cx-more { width: 100%; max-width: 400px; display: flex; flex-direction: column; gap: 48px; color: var(--chalk-cream); font-size: 16px; line-height: 1.5; }
.cx-more h2 { margin: 0 0 14px; font-family: var(--font-display); font-weight: 400; font-size: 26px; line-height: 1.2; letter-spacing: .5px; }
.cx-steps { list-style: none; counter-reset: s; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 16px; }
.cx-steps li { counter-increment: s; position: relative; padding-left: 40px; color: var(--chalk-faint); }
.cx-steps li::before { content: counter(s) "."; position: absolute; left: 4px; top: 0; font-family: var(--font-hand); font-weight: 700; font-size: 26px; line-height: 1.1; color: var(--chalk-red); }
.cx-steps b, .cx-why dt { display: block; font-family: var(--font-hand); font-weight: 600; font-size: 23px; line-height: 1.2; color: var(--chalk-gold); }
.cx-shot { display: block; width: 100%; max-width: 300px; height: auto; margin: 28px auto 0; border: 2px solid var(--chalk-line); border-radius: 18px; }
.cx-why { margin: 0; }
.cx-why dd { margin: 2px 0 16px; color: var(--chalk-faint); }
.cx-games { list-style: none; margin: 0 0 8px; padding: 0; display: grid; grid-template-columns: 1fr 1fr; column-gap: 20px; }
.cx-games li { font-family: var(--font-hand); font-weight: 600; font-size: 21px; line-height: 1.2; }
.cx-games a, .cx-games span { display: flex; align-items: center; min-height: 44px; }
/* Grand écran : la connexion reste en vue pendant qu'on lit à côté. */
@media (min-width: 900px) {
  .cx { flex-direction: row; align-items: flex-start; justify-content: center; gap: 88px; padding-top: 72px; padding-bottom: 72px; }
  .cx-card { position: sticky; top: 72px; }
  .cx-more { max-width: 480px; }
}
.cx-providers { display: flex; flex-direction: column; gap: 10px; }
.cx-btn {
  min-height: 48px; border: 2px solid currentColor; border-radius: 14px; background: transparent; cursor: pointer;
  font-family: var(--font-hand); font-weight: 600; font-size: 21px; color: var(--chalk-cream);
}
.cx-google { color: var(--chalk-gold); }
.cx-discord { color: var(--chalk-blue); }
.cx-btn:disabled, .cx-go:disabled { opacity: 0.4; }
.cx-or { text-align: center; margin: 4px 0 0; font-family: var(--font-hand); font-weight: 600; font-size: 17px; color: var(--chalk-faint2); }
.cx-pane { display: flex; flex-direction: column; gap: 12px; }
.cx-input {
  min-height: 48px; background: transparent; border: none; border-bottom: 2px solid var(--chalk-line); border-radius: 0;
  padding: 8px 4px; color: var(--chalk-cream); font-family: var(--font-ui); font-size: 17px; -webkit-appearance: none;
}
.cx-code { text-align: center; font-family: var(--font-display); font-size: 28px; letter-spacing: 0.4em; color: var(--chalk-gold); }
.cx-note { margin: 0; text-align: center; font-family: var(--font-hand); font-weight: 600; font-size: 17px; color: var(--chalk-faint); }
.cx-go {
  min-height: 52px; border: 2px solid var(--chalk-red); border-radius: 16px; background: transparent; cursor: pointer;
  color: var(--chalk-red); font-family: var(--font-hand); font-weight: 600; font-size: 26px;
}
.cx-try { border-color: var(--chalk-green); color: var(--chalk-green); }
.cx-link { min-height: 44px; background: transparent; border: none; cursor: pointer; font-family: var(--font-hand); font-size: 16px; color: var(--chalk-faint2); }
.cx-error { margin: 0; text-align: center; font-family: var(--font-hand); font-weight: 600; font-size: 18px; color: var(--chalk-red); }
</style>
