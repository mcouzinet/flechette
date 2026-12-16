/* Pages lisibles par les moteurs de recherche. L'app demande un compte : sans
   elles, Google ne verrait qu'un écran de connexion. Au build, ce plugin écrit
   une page de règles par jeu (textes de src/rules.js, les mêmes que dans l'app),
   leur sommaire, sitemap.xml et robots.txt. */
import { RULES } from '../src/rules.js'

export const SITE = 'https://stonk.tolarianstudio.com'

// `title` et `description` sont ce que Google affiche ; `intro` ouvre la page.
export const PAGES = [
  { id: 'cricket', slug: 'cricket', name: 'Cricket', title: 'Règles du Cricket aux fléchettes',
    description: 'Les règles du Cricket aux fléchettes : fermer les zones de 20 à 15 et la bulle, donner des points aux adversaires, et comment on gagne.',
    intro: 'Le Cricket se joue sur sept zones seulement : du 20 au 15, plus la bulle. Voici la variante où les points vont aux adversaires (on l\'appelle aussi « cut-throat ») : ici, marquer des points, c\'est mauvais signe.' },
  { id: 'x01', slug: '301-501', name: '301 et 501', title: 'Règles du 301 et du 501 aux fléchettes',
    description: 'Les règles du 301 et du 501 aux fléchettes : descendre à zéro pile, compter les doubles et les triples, et ce qui se passe quand on dépasse.',
    intro: 'Le 501 est le jeu des compétitions, le 301 sa version courte. Le principe est le même : on part d\'un score et on descend jusqu\'à zéro pile. Dans Stonk, on peut finir sur n\'importe quelle zone, sans double obligatoire.' },
  { id: 'killer', slug: 'killer', name: 'Killer', title: 'Règles du Killer aux fléchettes',
    description: 'Les règles du Killer aux fléchettes : obtenir son numéro, devenir Killer avec un double, puis éliminer les autres joueurs.',
    intro: 'Le Killer est le jeu d\'élimination : chacun défend son numéro et attaque celui des autres. Plus on est nombreux, plus les alliances sont douteuses.' },
  { id: 'shanghai', slug: 'shanghai', name: 'Shanghai', title: 'Règles du Shanghai aux fléchettes',
    description: 'Les règles du Shanghai aux fléchettes : un numéro par manche, et une victoire immédiate avec simple, double et triple.',
    intro: 'Au Shanghai, tout le monde vise le même numéro à chaque manche. On peut mener toute la partie et la perdre sur une seule volée.' },
  { id: 'horloge', slug: 'autour-de-l-horloge', name: 'Autour de l\'horloge', title: 'Autour de l\'horloge : règles du jeu de fléchettes',
    description: 'Les règles du tour de l\'horloge aux fléchettes : toucher les numéros de 1 à 20 dans l\'ordre, puis la bulle.',
    intro: 'Autour de l\'horloge est une course : le premier à faire le tour des numéros gagne. C\'est aussi un bon exercice pour apprendre où se trouve chaque numéro sur la cible.' },
  { id: 'halveit', slug: 'halve-it', name: 'Halve-It', title: 'Règles du Halve-It aux fléchettes',
    description: 'Les règles du Halve-It aux fléchettes : neuf cibles imposées, et un score divisé par deux quand on rate sa volée.',
    intro: 'Au Halve-It, une volée ratée coûte la moitié de ton score. Le classement peut se retourner jusqu\'à la dernière manche.' },
  { id: 'bobs27', slug: 'bobs-27', name: 'Bob\'s 27', title: 'Bob\'s 27 : règles de l\'exercice sur les doubles',
    description: 'Les règles du Bob\'s 27 aux fléchettes : partir de 27 points et viser tous les doubles, du double 1 à la double bulle.',
    intro: 'Le Bob\'s 27 est l\'exercice de référence pour travailler ses doubles. On part avec 27 points, et chaque double raté en retire.' },
  { id: 'baseball', slug: 'baseball', name: 'Baseball', title: 'Règles du Baseball aux fléchettes',
    description: 'Les règles du Baseball aux fléchettes : neuf manches, un numéro par manche, et des runs à marquer.',
    intro: 'Le Baseball aux fléchettes reprend les neuf manches du sport. Les règles s\'expliquent en une minute, ce qui en fait un bon jeu quand des débutants rejoignent la partie.' },
  { id: 'countup', slug: 'count-up', name: 'Count Up', title: 'Règles du Count Up aux fléchettes',
    description: 'Les règles du Count Up aux fléchettes : huit manches, tous les points s\'additionnent, le plus haut score gagne.',
    intro: 'Le Count Up est le jeu le plus simple : on lance, on additionne. Parfait pour une première partie ou pour s\'échauffer.' },
  { id: 'morpion', slug: 'morpion', name: 'Morpion', title: 'Morpion aux fléchettes : les règles',
    description: 'Les règles du Morpion aux fléchettes : une grille de neuf numéros à toucher pour aligner trois cases.',
    intro: 'Le Morpion que tout le monde connaît, sauf qu\'il faut toucher le bon numéro pour prendre une case. Il se joue à deux.' },
]

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])
const json = (o) => JSON.stringify(o).replace(/</g, '\\u003c')
const url = (slug) => `${SITE}/regles/${slug ? slug + '/' : ''}`

const UMAMI = '<script defer src="https://umami.tolarianstudio.com/script.js" data-website-id="576b1604-5d1f-485c-8ea5-0e756ecc7070" data-domains="stonk.tolarianstudio.com"></script>'

function layout({ title, description, canonical, crumbs, body, fonts }) {
  const face = (family, weight, file) => (file ? `@font-face{font-family:'${family}';font-weight:${weight};font-display:swap;src:url(/${file}) format('woff2')}` : '')
  const breadcrumb = {
    '@context': 'https://schema.org', '@type': 'BreadcrumbList',
    itemListElement: crumbs.map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: c.name, item: c.url })),
  }
  return `<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="theme-color" content="#142019">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${canonical}">
<meta property="og:type" content="article">
<meta property="og:site_name" content="Stonk">
<meta property="og:locale" content="fr_FR">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${canonical}">
<meta property="og:image" content="${SITE}/partage.png">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" type="image/svg+xml" href="/favicon.svg">
<link rel="icon" type="image/png" href="/favicon-96x96.png" sizes="96x96">
<script type="application/ld+json">${json(breadcrumb)}</script>
${UMAMI}
<style>
${face('Anton', 400, fonts.anton)}${face('Caveat', 600, fonts.caveat)}${face('Hanken Grotesk', 400, fonts.ui)}
*{box-sizing:border-box}
body{margin:0;background:#172420 radial-gradient(120% 600px at 50% 0,#1e2e28,#172420 70%) no-repeat;color:#f1e6cb;font:17px/1.6 'Hanken Grotesk',system-ui,sans-serif}
.wrap{max-width:680px;margin:0 auto;padding:20px 20px 56px}
a{color:#ecc66a;text-underline-offset:3px}
a:focus-visible{outline:2px solid #ecc66a;outline-offset:3px}
nav{font-size:15px;color:rgba(241,230,203,.78)}
nav a{display:inline-block;padding:10px 0}
h1,h2{font-family:Anton,'Arial Narrow',sans-serif;font-weight:400;line-height:1.15;letter-spacing:.5px;text-wrap:balance}
h1{font-size:clamp(32px,8vw,46px);margin:20px 0 16px}
h2{font-size:24px;margin:44px 0 12px}
dl{margin:0}
dt{font-family:Caveat,cursive;font-weight:600;font-size:24px;line-height:1.2;color:#ecc66a;margin-top:18px}
dd{margin:2px 0 0}
.go{display:inline-block;margin-top:28px;padding:12px 24px;border:2px solid #ef8b6f;border-radius:16px;color:#ef8b6f;font-family:Caveat,cursive;font-weight:600;font-size:26px;line-height:1.1;text-decoration:none}
ul{list-style:none;margin:0;padding:0}
li{border-top:2px dashed rgba(241,230,203,.14)}
li a{display:block;padding:12px 0;font-family:Caveat,cursive;font-weight:600;font-size:24px;line-height:1.2}
li p{margin:-8px 0 14px;font-size:16px;color:rgba(241,230,203,.78)}
</style>
</head>
<body>
<div class="wrap">
${body}
</div>
</body>
</html>
`
}

const PLAY = `<h2>Compter les points avec Stonk</h2>
<p>Stonk est un tableau de score gratuit pour les fléchettes. Il tient les comptes à ta place sur téléphone, tablette ou ordinateur, pour une partie autour de la même cible ou à distance, chacun chez soi. La première partie sur place se joue sans compte. Ensuite, la connexion se fait avec un code reçu par email, sans mot de passe.</p>
<a class="go" href="/">Lancer une partie</a>`

export function gamePage(p, fonts = {}) {
  // Une règle sans `text` est une phrase entière, pas un intitulé.
  const rules = RULES[p.id].map((r) => (r.text ? `<dt>${esc(r.label.replace(/\s*:\s*$/, ''))}</dt><dd>${esc(r.text)}</dd>` : `<dt>À retenir</dt><dd>${esc(r.label)}</dd>`)).join('\n')
  const others = PAGES.filter((o) => o !== p).map((o) => `<li><a href="/regles/${o.slug}/">${esc(o.name)}</a></li>`).join('\n')
  return layout({
    title: `${p.title} | Stonk`, description: p.description, canonical: url(p.slug), fonts,
    crumbs: [{ name: 'Stonk', url: SITE + '/' }, { name: 'Règles', url: url('') }, { name: p.name, url: url(p.slug) }],
    body: `<nav aria-label="Fil d'Ariane"><a href="/">Stonk</a> / <a href="/regles/">Règles</a> / ${esc(p.name)}</nav>
<main>
<h1>${esc(p.title)}</h1>
<p>${esc(p.intro)}</p>
<dl>
${rules}
</dl>
${PLAY}
</main>
<h2>Les autres jeux</h2>
<ul>
${others}
</ul>`,
  })
}

export function indexPage(fonts = {}) {
  const title = 'Jeux de fléchettes : les règles de 10 jeux'
  return layout({
    title: `${title} | Stonk`, canonical: url(''), fonts,
    description: 'Les règles de 10 jeux de fléchettes expliquées simplement : Cricket, 301, 501, Killer, Shanghai, Autour de l\'horloge, Halve-It et les autres.',
    crumbs: [{ name: 'Stonk', url: SITE + '/' }, { name: 'Règles', url: url('') }],
    body: `<nav aria-label="Fil d'Ariane"><a href="/">Stonk</a> / Règles</nav>
<main>
<h1>${title}</h1>
<p>À quoi jouer avec une cible et trois fléchettes ? Voici dix jeux, du plus connu au plus tordu. Pour débuter, prends le Count Up. Pour une bande de potes, le Cricket ou le Killer.</p>
<ul>
${PAGES.map((p) => `<li><a href="/regles/${p.slug}/">${esc(p.name)}</a><p>${esc(p.description)}</p></li>`).join('\n')}
</ul>
${PLAY}
</main>`,
  })
}

export const sitemap = () => `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${[SITE + '/', url(''), ...PAGES.map((p) => url(p.slug))].map((u) => `  <url><loc>${u}</loc></url>`).join('\n')}
</urlset>
`

export default function seo() {
  return {
    name: 'stonk-seo',
    apply: 'build',
    enforce: 'post',
    generateBundle(_, bundle) {
      // Les polices de l'app, déjà dans le build sous un nom haché.
      const font = (start) => Object.keys(bundle).find((f) => f.includes(`/${start}-`) && f.endsWith('.woff2'))
      const fonts = { anton: font('anton-latin-400-normal'), caveat: font('caveat-latin-600-normal'), ui: font('hanken-grotesk-latin-400-normal') }
      const emit = (fileName, source) => this.emitFile({ type: 'asset', fileName, source })
      emit('regles/index.html', indexPage(fonts))
      for (const p of PAGES) emit(`regles/${p.slug}/index.html`, gamePage(p, fonts))
      emit('sitemap.xml', sitemap())
      emit('robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${SITE}/sitemap.xml\n`)
    },
  }
}
