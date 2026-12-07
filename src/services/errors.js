// Message lisible pour le joueur. Les erreurs du SDK arrivent en anglais
// (« Something went wrong. ») : on ne les montre jamais telles quelles.
export function friendlyError(e, fallback) {
  const offline = typeof navigator !== 'undefined' && navigator.onLine === false
  if (offline || (e && e.status === 0 && !e.isAbort)) return 'Pas de connexion. Vérifie le réseau et réessaie.'
  if (e && e.status === 429) return 'Trop d\'essais d\'affilée. Attends un instant et réessaie.'
  return fallback
}
