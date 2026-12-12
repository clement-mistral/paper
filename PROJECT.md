# Paper — Project brief

> Document de référence pour Claude Code. À lire avant toute tâche.
> Langue : **code en anglais**, **interface et textes utilisateur en français**.

---

## 1. Vision

**Paper** est un « Home OS » personnel, auto-hébergé (accès réseau local / Tailscale, PWA).
Une **seule application** AdonisJS + Inertia + React qui regroupe :

| Domaine    | Couvre                                                     | Couleur              |
| ---------- | ---------------------------------------------------------- | -------------------- |
| **Budget** | patrimoine, comptes, placements, enveloppes, transactions  | vert `#059669`       |
| **Maison** | factures, abonnements, équipements, tableau électrique     | violet `#7C5CE0`     |
| **Auto**   | véhicules, pleins, entretiens, échéances, coût au km       | bleu `#2F7FE0`       |
| **Menu**   | planning repas, recettes, frigo / placards, courses        | corail `#E8604A`     |
| **Santé**  | médicaments (privés), soins et remboursements, rendez-vous | vert d'eau `#0D9488` |

### Principe clé : organisation par **dimension**, pas par app

Les domaines **ne sont pas des apps séparées** dans l'UI. Ce sont des **étiquettes** posées sur chaque élément.
La navigation principale est transverse :

- **Aujourd'hui** — ce qui compte aujourd'hui/demain, tous domaines confondus, en tableau de bord : une carte « Ta journée » (anneau fait / à cocher, frise des heures avec « maintenant », habitudes en pastilles, accès au bilan), les compteurs retard / courses / budget, « Au programme » en cartes teintées par domaine (sans date en pastilles), « Au menu » ou idées pour ce soir, et « Demain » ; les habitudes de la personne s'y cochent pendant la journée, comme des tâches (même coche que dans le bilan, verrouillée une fois le bilan du jour validé)
- **Agenda** — tout ce qui a une date (échéances, repas, prélèvements, entretiens), filtrable par domaine. Deux vues, choisies dans l'URL (`AgendaView.agenda(du)` / `month(mois)`, `app/validators/agenda.ts`) : **14 jours** à partir d'aujourd'hui ou de n'importe quel jour (`?du=AAAA-MM-JJ`, « Plus tôt » / « Plus tard » par 14 jours) et **Mois** (`?vue=mois&mois=AAAA-MM`, semaines entières du lundi au dimanche, éléments en étiquettes, points sur téléphone ; un jour ouvre ses 14 jours) ; un paramètre invalide ou à plus de 5 ans affiche aujourd'hui. En tête, une carte de la période (combien de choses prévues, la prochaine, une tuile par jour avec un point par élément à la couleur de son domaine, qui mène au jour), puis chaque jour occupé en panneau avec sa tuile de date, les jours vides repliés
- **Argent** — chaque euro, d'où qu'il vienne (un plein, une facture, des courses) ; en trois vues (`?vue=` : `mois` par défaut, `epargne`, `revenus`, `MONEY_TABS`). **Ce mois-ci** : en tête, la carte « Ce mois-ci » (reste à dépenser, jours restants, rythme des dépenses face au jour du mois — « Dans les clous » / « Plus vite que prévu » / « Budget dépassé » —, projection de fin de mois au rythme actuel à partir du 5, entrées et sorties) à côté de la **prévision de fin de mois** (`app/views/forecast_view.ts`, comptes courants seulement : solde du jour + revenus réguliers à venir − prélèvements à venir − factures impayées échues d'ici la fin du mois − versements programmés − ce que les enveloppes permettent encore, moins les prélèvements et factures qui leur sont déjà rattachés pour ne rien compter deux fois ; « à venir » = à partir de demain, ce qui tombe aujourd'hui étant déjà enregistré ; détail des lignes et prochains mouvements), puis le **budget** (enveloppes avec budget en cartes, la plus entamée d'abord ; celles sans budget sur une ligne), les 8 dernières transactions et les dépenses par mois. **Budget lissé** : une enveloppe se compte sur `envelopes.budget_months` mois (1, 2, 3, 6 ou 12, `BUDGET_MONTHS`) : le mois en cours et les précédents ; elle permet budget mensuel × mois (`allowanceCents`) face à ce qui a été dépensé sur cette fenêtre (`spentCents`, le mois seul dans `monthSpentCents`) ; dans « Ce mois-ci », une enveloppe lissée compte ce qui lui restait au début du mois (`availableThisMonth`), et la prévision n'en attend qu'une mensualité. **Épargne** : patrimoine et objectifs d'épargne. **Revenus** : les **revenus réguliers** (table `recurring_incomes` : libellé, montant, jour du mois ramené à la fin des mois courts, compte ; enregistrés seuls à leur date par le planificateur, `RecurringIncomeService.recordDue`, sans doublon, `source_type = 'recurring_income'`, rattrapage des jours manqués ; annoncés dans l'Agenda ; retirer un revenu garde ceux déjà reçus). Les dernières transactions mènent à **Toutes les transactions** (`/argent/transactions`, `MoneyView.searchTransactions`) : recherche par mots sans accents ou par montant (« 12,50 »), filtres mois / enveloppe (ou « sans enveloppe ») / compte / type (dépenses, entrées, virements), totaux de la sélection (virements exclus des sommes), pages de 50 ; tout est dans l'URL, un filtre invalide est ignoré (la virgule d'un montant, que le parseur de query string découpe, est recollée). **Corriger une transaction** (crayon dans Argent, Toutes les transactions, les fiches Compte et Enveloppe, et le bilan du jour) selon son origine (`TransactionService.editingOf`) : tout (libellé, montant, date, enveloppe, compte) pour une saisie à la main, un revenu régulier, un prélèvement, une dépense de projet ou un repas mangé dehors ; seulement l'enveloppe pour ce qui découle d'une fiche (plein, facture payée, entretien…, corrigé sur sa fiche) ; rien pour un virement ou un achat de placement (deux côtés liés). Le montant garde son sens (dépense ou entrée). Le bilan montre les entrées du jour (un salaire enregistré seul) à vérifier et corriger (orange dès 85 %, rouge au-delà du budget), les graphiques et les transactions
- **Listes** — Courses, À faire, Placards ; remplies automatiquement par les autres domaines. **Courses habituelles** (table `usual_shopping_items`, une fois par libellé quelle que soit la casse) : enregistrées depuis « Préparer les courses » (plusieurs d'un coup, séparées par des virgules) ou par l'étoile d'un article de la liste ; **« Préparer les courses »** (`/listes/courses/preparer`) les montre en pastilles à toucher (« déjà sur la liste » grisé, « encore en stock » d'après les Placards, à titre indicatif) et ajoute la sélection à la liste, sans doublon avec ce qui y attend encore (raison « Courses habituelles »)
- **Fiches** — les objets du quotidien : Véhicules, Logement, Abonnements, Recettes, Placements (propriétés + éléments liés + « Mentionnée dans »)
- **Bilan du jour** (`/bilan`) — en tête, l'avancement (anneau, étapes cliquables, échéance) à côté de la série et des 14 derniers jours ; les quatre étapes en grille ; une barre « Valider la journée » toujours à portée qui dit ce qui reste. Chaque soir : argent du jour confirmé, tâches triées (fait / demain / plus tard / abandon), repas (cuisiné / autre / dehors → dépense), habitudes, humeur et note. Faisable jusqu'au lendemain midi ; la **série** de jours validés est le moteur de la routine (module `app/domains/routine`). Rappels par **notification Web Push** (Profil → Notifications) : le soir à l'heure choisie si le bilan n'est pas validé, et à 10 h si celui de la veille attend encore. **Rappels d'échéances** (`DeadlineReminders`) : un point quotidien à l'heure choisie (factures, préavis de contrat, entretiens auto et maison, fins de garantie, tâches du jour sans heure ; J-n, veille, jour J, retard une fois), et une alerte 15 min avant une tâche qui a une heure ; chaque étape est journalisée dans `deadline_reminder_logs` pour n'être envoyée qu'une fois (module `app/domains/notifications`, VAPID + chiffrement RFC 8291 écrits avec `node:crypto`, sans dépendance ; clé `VAPID_PRIVATE_KEY` via `node ace push:keys`).
- **Saisie universelle** (`Ctrl K`) — une phrase (« plein 38 L 67 € ») → aperçu des effets → enregistrement

**Pas de liberté façon Notion** : les types de fiches, leurs champs et les vues sont définis dans le code. L'utilisateur remplit, Paper relie.

---

## 2. Stack (non négociable)

- **AdonisJS v7** (TypeScript strict) — Lucid, VineJS, Japa, Emitter, Session, Shield
- **Inertia** + **React** + TypeScript strict
- **Tailwind CSS v4** (configuration CSS-first via `@theme`, pas de `tailwind.config.js`)
- **PostgreSQL** (extension `pg_trgm` pour la recherche floue)
- **Redis** (store de session, cache)
- **pnpm ≥ 11**, **Node ≥ 24**
- Dépendances spécifiques prévues : `chrono-node` (dates en français)

> AdonisJS v7 est récent : en cas de doute sur une API, une commande `ace` ou un provider, **vérifier la documentation officielle v7** plutôt que supposer le comportement v6.

### Interdits

- ❌ **Aucun LLM / IA générative** dans l'app. Saisie universelle et suggestions de repas = **règles + scoring déterministe**.
- ❌ Pas de découpage en plusieurs apps / micro-services, pas de Redis Streams, pas d'outbox : c'est **un monolithe modulaire**.
- ❌ Pas de nouvelle dépendance sans le demander d'abord.
- ❌ Pas de `any`, pas de `@ts-ignore` non justifié.

---

## 3. Architecture

### 3.1 Monolithe modulaire par domaine

La logique métier est rangée **par domaine** côté serveur ; les pages Inertia, elles, sont **par dimension** et croisent les domaines.

```
app/
  domains/
    budget/        models/ services/ validators/ events/ listeners/
    maison/        models/ services/ validators/ events/ listeners/
    auto/          models/ services/ validators/ events/ listeners/
    menu/          models/ services/ validators/ events/ listeners/
    sante/         models/ services/ validators/ (médicaments, privés à chaque personne)
    lists/         shopping_items (module Listes, rempli par les autres domaines)
  capture/         # moteur de saisie universelle (cf. §6)
    registry.ts
    scorer.ts
    extractors.ts
    intents/       expense_intent.ts, fuel_intent.ts, bill_intent.ts, meal_intent.ts, shopping_item_intent.ts
  views/           # read models transverses (assemblent plusieurs domaines)
    today_view.ts  agenda_view.ts  money_view.ts  lists_view.ts
  controllers/     # fins, par dimension : today, agenda, money, lists, fiches, capture
  middleware/
inertia/
  app/app.tsx
  layouts/app_shell.tsx      # layout persistant : rail d'icônes (barre basse sur mobile) + CommandPalette
  pages/
    today.tsx  agenda.tsx  money.tsx  lists.tsx
    fiches/vehicle.tsx  fiches/home.tsx  fiches/subscription.tsx  fiches/recipe.tsx  fiches/account.tsx
  components/ui/             # composants du design system (cf. §5)
  components/icons/          # icônes de la navigation (base `Icon`, une par fichier)
  components/domain/         # DomainTag, AmountCell, DueProgress…
  lib/format.ts              # formatage FR (€, dates, km, L)
  types/
```

Utiliser les **subpath imports** Adonis (`#domains/*`, `#capture/*`, `#views/*`) déclarés dans `package.json` → `imports`.

### 3.2 Règles de dépendance

- Un domaine **n'importe jamais les models d'un autre domaine**. Il passe par :
  - un **service public** du domaine cible, appelé **dans la même transaction** quand l'effet doit être atomique (ex. un plein crée une transaction Budget) ;
  - ou un **événement** (`emitter`) pour les effets secondaires non critiques (recalcul d'échéance, mise à jour d'une liste).
- Les `views/` peuvent **lire** plusieurs domaines (requêtes Lucid / SQL en lecture seule) ; elles n'écrivent jamais.
- Les controllers restent fins : validation VineJS → service → `inertia.render()` ou `redirect().back()`.

### 3.3 Événements inter-domaines (exemples)

| Événement                | Émis par | Écouté par → effet                                                                                               |
| ------------------------ | -------- | ---------------------------------------------------------------------------------------------------------------- |
| `auto:fuel_logged`       | Auto     | Budget → transaction « Carburant » ; Auto → kilométrage + échéance vidange ; Listes → tâche « vidange » si seuil |
| `maison:bill_paid`       | Maison   | Budget → transaction « Factures »                                                                                |
| `menu:meal_planned`      | Menu     | Listes → articles manquants aux Courses ; Budget → estimation enveloppe Courses                                  |
| `menu:meal_cooked`       | Menu     | Menu → décrément du stock (frigo/placards)                                                                       |
| `lists:shopping_checked` | Listes   | Menu → incrément du stock                                                                                        |

Les listeners doivent être **idempotents**. Ils sont déclarés dans `start/events.ts`.

Implémenté à ce jour :

- `menu:meal_planned` → Listes (courses, hors basiques) ;
- `menu:meal_cancelled` → Listes (retire les articles du repas pas encore cochés ; ce qui est coché reste, c'est dans le stock) ;
- `lists:shopping_checked` → Menu (stock), défait en décochant ;
- `menu:recipe_changed`, `maison:bill_changed`, `maison:contract_changed` → Listes (tâches automatiques : facture à payer, recette à compléter, préavis de contrat).

Un repas marqué cuisiné décrémente le stock **dans la même transaction** (le stock appartient à Menu) ; chaque mouvement de stock est journalisé par source (`pantry_movements`), ce qui rend ces effets idempotents et réversibles. Les mouvements d'argent (plein, facture, prélèvement, entretien, travaux) appellent `TransactionService` **dans la même transaction**, jamais via un événement. Les virements entre comptes sont deux transactions `source_type = 'transfer'`, exclues de toute somme de dépenses ou d'entrées (`NOT_TRANSFER_SQL`).

**Prélèvements d'abonnements** : tâche horaire dans le serveur web (`start/scheduler.ts`, rattrape les jours manqués, idempotente) ; équivalent manuel `node ace subscriptions:charge`. **Rappels du bilan** : vérifiés toutes les 5 minutes par le même scheduler, chacun envoyé au plus une fois par jour (`review_reminder_settings`).

### 3.4 Auth

Un **foyer**, plusieurs personnes : **guard session** Adonis (cookie, store Redis), pas d'access tokens. Les données sont communes au foyer, sauf ce qui est personnel : appareils de notification, réglages des rappels, bilan du jour (`daily_reviews.user_id`, unique par personne et par jour), habitudes et série.

- **Inscription** : seulement tant qu'aucun compte n'existe (le premier compte crée le foyer). Ensuite, on rejoint le foyer par un **lien d'invitation** créé dans Profil → Foyer : usage unique, 7 jours, seul le SHA-256 du jeton est stocké (`household_invitations`), Paper n'envoie pas d'e-mail (`app/services/household_service.ts`).
- **Retirer un membre** supprime son compte et ce qui lui est personnel ; ce qu'il a saisi reste, sans auteur. On ne peut pas se retirer soi-même.
- **Qui a fait quoi** : `tasks.created_by_id / done_by_id`, `shopping_items.added_by_id / checked_by_id`, `transactions.created_by_id`, remplis via `currentUserId()` (`app/support/actor.ts`, async local storage activé dans `config/app.ts`) ; null hors requête (planificateur, listeners). Affiché (« coché par Léa ») seulement quand le foyer a plusieurs personnes (`useMembers`, prop partagée `members`).
- Les services personnels prennent l'utilisateur en premier paramètre (`RoutineService.status(userId)`, `PushService.sendToUser`, `ReviewReminders.runFor`, `DeadlineReminders.runFor`).

---

## 4. Modèle de données (base)

Toutes les tables ont `id`, `created_at`, `updated_at`. Montants en **centimes** (`integer`), jamais en float.
Chaque élément affichable dans Agenda/Aujourd'hui expose un `domain` (`budget | maison | auto | menu`).

**Budget** : `accounts` (type: courant/épargne/placement), `envelopes` (budget mensuel, source optionnelle), `transactions` (montant, date, envelope_id, `source_type` + `source_id` polymorphique vers l'élément d'origine).

**Auto** : `vehicles` (immat, carburant, valeur estimée), `fuel_logs` (vehicle_id, litres, total, odometer, date), `maintenances` (vehicle_id, type, statut, échéance date et/ou km, coût).

**Maison** : `bills` (fournisseur, montant, échéance, statut, pdf), `subscriptions` (prix, jour de prélèvement, usage), `equipment` (garantie, entretien), `electrical_circuits` (protection, section, conso).

**Menu** : `ingredients` (catalogue canonique, unité par défaut, `is_staple`), `recipes`, `recipe_ingredients` (quantité, unité, `is_main`), `pantry_items` (ingredient_id, quantité, emplacement, péremption), `meal_plans` (date, créneau midi/soir, recipe_id, portions), `ingredient_substitutions`.

**Listes** : `shopping_items` (ingredient_id nullable, libellé, quantité, `reason_domain`, coché), `tasks` (titre, échéance, statut, `source_type`/`source_id`, domain).

**Capture** : `capture_aliases` (phrase normalisée → entité résolue, ex. « la voiture » → vehicle #1).

**Fiches** : pas de table générique. Une fiche = une page qui affiche une entité typée (vehicle, recipe, subscription…) + ses relations + ses rétroliens calculés.

---

## 5. Design system

**Ambiance** : claire, colorée et un peu futuriste. L'app repose sur un **canevas** (`.app-canvas` : maillage très doux des quatre couleurs de domaine + trame de points) ; chaque page s'ouvre sur une **carte héros** dégradée, et le contenu est posé sur des panneaux de **verre dépoli** (coins 22px, fond `surface` à 80 %, flou). Texte en Inter. Deux familles de couleurs :

- l'**accent** (`accent`) prend la **couleur de l'app affichée** : boutons primaires, bouton « + » (barre du bas sur téléphone), focus, sélection, cases à cocher, liens de section neutres, états vides. Chaque app transverse a la sienne — Aujourd'hui indigo (`today`), Agenda cyan (`agenda`), Listes fuchsia (`lists`), Bilan rose (`review`), Projets vert lime (`projects`), le reste ardoise (`neutral` : Fiches, Profil, Nouveautés…) — et une page de domaine prend celle de son domaine (teinte `-ink` pour un fond plein). `data-app` est posé sur l'`AppShell` d'après l'URL (`appOfUrl`, `inertia/lib/page_domain.ts`) et redéfinit `--color-accent*` (`[data-app=…]` dans `app.css`) ; la barre du navigateur (`meta theme-color`, thème clair) suit la même couleur. **Pas de doré** : ni dans l'interface, ni dans le logo, ni dans la PWA ;
- les **quatre couleurs de domaine** sont présentes partout où un domaine est en jeu : héros en tête de page, sections teintées, barre et case à cocher de chaque ligne, pastilles, icônes, barres de progression, courbes ; les entrées de navigation d'un domaine (Argent → Budget, Véhicules → Auto, Logement → Maison, Recettes → Menu) gardent leur couleur même inactives.

**Couleur d'une page** : déduite de son URL (`inertia/lib/page_domain.ts` : une fiche prend le domaine de son type, Argent est Budget, Repas est Menu). `Page` en fait une carte héros (`.page-hero` + `.hero-{domaine}`, ou `.hero-mixed` violet → bleu sur les pages transverses : Aujourd'hui, Agenda, Listes, Bilan…) : dégradé profond de la couleur, deux halos qui dérivent lentement (`HeroLights`) sous une fine grille, titre blanc de 44px. Le fil d'Ariane, la description et les actions y sont posés tels quels : **les tokens de couleur sont redéfinis dans le héros** (encre blanche, surfaces et filets en blanc translucide, accent blanc, couleurs de domaine blanches), donc boutons, pastilles et liens y deviennent blancs ou en verre sans classe dédiée. Les `Section` d'une page de domaine sont teintées (dégradé `{domaine}-soft`, filet `{domaine}/25`, titre coloré) ; sur une page transverse elles sont en verre, et chaque ligne porte la couleur de son domaine. `Page bare` retire le héros pour une page qui a le sien (« Aujourd'hui » : salutation en dégradé de texte, puis la carte « Ta journée »).

**Thème sombre** qui suit le réglage du système (`prefers-color-scheme`) : mêmes rôles, valeurs redéfinies sur `:root`. Le Journal et le Compte rendu gardent leur feuille « papier » noir sur blanc dans les deux thèmes (classe `theme-paper`).

### 5.1 Tokens Tailwind 4 (`inertia/css/app.css`)

`app.css` fait foi ; valeurs du thème clair (le sombre entre parenthèses) :

```css
@theme {
  --font-sans: 'Inter Variable', system-ui, sans-serif;

  --color-bg: #ffffff; /* (#15161b) */
  --color-surface: #ffffff; /* sections, cartes, menus (#1d1e25) */
  --color-sidebar: #f7f7fa;
  --color-callout: #f4f4f8;
  --color-hover: #ededf3;
  --color-border: #e6e6ee;
  --color-muted: #5f6070; /* (#a3a4b4) */
  --color-ink: #1c1d26; /* (#ececf3) */

  --color-accent: #4f46e5; /* indigo par défaut, redéfini par [data-app] (#818cf8) */
  --color-accent-ink: #3730a3;
  --color-accent-soft: #e0e7ff;
  /* Apps transverses (base / -ink / -soft / -bright, sombre redéfini) :
     today #4f46e5, agenda #0e7490, lists #a21caf, review #be123c,
     projects #4d7c0f, neutral #475569 */
  --color-on-accent: #ffffff; /* texte posé sur l'accent : jamais `text-bg` */

  --color-budget: #059669; /* -ink #04704f, -soft #d9f4e7 */
  --color-maison: #7c5ce0; /* -ink #5638c0, -soft #ebe5fd */
  --color-auto: #2f7fe0; /* -ink #1b5aac, -soft #deebfc */
  --color-menu: #e8604a; /* -ink #ad3a27, -soft #fde3dc */
  --color-sante: #0d9488; /* -ink #0f766e, -soft #ccfbf1 */
  /* success, warning, danger : idem (couleur, -soft) */

  --radius-tag: 6px;
  --radius-control: 11px;
  --radius-card: 16px; /* cartes dans un panneau */
  --radius-panel: 22px; /* sections, tuiles, verre */
  --radius-hero: 28px;
  --shadow-card: …; /* surface au repos */
  --shadow-lift: …; /* survol, menus, toasts */
  --ease-paper: cubic-bezier(0.2, 0.7, 0.2, 1);
}
```

Classes de héros : `hero-mixed`, `hero-budget`, `hero-maison`, `hero-auto`, `hero-menu` (valeurs fixes, identiques dans les deux thèmes : le blanc y garde ≥ 4.5:1 sur les teintes sombres où se pose le texte). Classes d'un domaine (teinte, filet, case à cocher) : `domainMeta` dans `inertia/lib/domains.ts`, écrites en entier pour Tailwind.

Toute paire texte/fond est ≥ 4.5:1 dans les deux thèmes, y compris le texte `muted` et `{domaine}-ink` sur les teintes `-soft` : vérifier un nouveau token dans les deux.

### 5.2 Règles visuelles

- Chaque `Section` est un panneau (`rounded-panel`, `shadow-card`, filet `ring-1`, flou d'arrière-plan) : en verre sur une page transverse, teintée de son `tone` ou du domaine de la page sinon. Les lignes d'une liste sont séparées par des filets fins, la dernière sans filet. Les étapes du bilan ont la même forme (blanches).
- Ligne d'un élément daté ou d'une tâche : barre verticale de 4px à la couleur du domaine, case à cocher de la même couleur (`accent-{domaine}`) ; les habitudes dans la couleur de l'app (`accent-bright`).
- Index des Fiches : cartes teintées de leur domaine, icône blanche sur une pastille pleine de la couleur.
- Titres de page 36px/700 (44px dans le héros, en blanc), sections 16px/600, corps 14px/400, labels 13px `muted`. « Aujourd'hui » affiche la salutation (« Bonjour / Bonsoir, prénom », bascule à 18 h) à la place du titre.
- **Micro-animations** sobres : blocs de la page qui apparaissent l'un après l'autre (`paper-rise` sur `Page`, 340 ms, décalage 40 ms), case cochée qui « rebondit », boutons qui s'enfoncent (`active:scale`), tuiles et cartes qui se soulèvent au survol avec un halo de leur couleur, halos des héros qui dérivent (18–23 s), repère « maintenant » qui pulse. Tout est coupé (y compris les boucles) quand le système demande de réduire les animations.
- Pastille de domaine : `text-xs font-medium px-1.5 py-0.5 rounded-tag` + `text-{domain}-ink bg-{domain}-soft`.
- Barres de progression **3px**, couleur du domaine (ou `warning-bar` / `danger`, `accent` par défaut).
- `Section` accepte un `tone` (domaine, `accent`, `warning`, `danger`) qui affiche une pastille avant le titre (« En retard » en `danger`).
- Toasts : filet gauche de 3px en `accent`, `success` ou `danger` selon le type.
- `StatTile` (`components/ui/stat_tile.tsx`) : un chiffre sur un verre dégradé de sa couleur (`accent`, `danger`, `success`, `menu`, `budget`) avec une pastille d'icône pleine qui luit, cliquable vers sa page.
- **Verre** : `.glass` pour un panneau ; les formulaires posés directement sur une page (`.paper-rise > form`), les rangées de chiffres d'en-tête (`.paper-rise > dl > div`) et les `DataTable` hors section (`.glass-table`) le prennent d'eux-mêmes. Pages de connexion et d'erreur : même canevas, héros en fond, carte de verre.
- **Cases à cocher** : rondes, pleines de leur couleur une fois cochées avec un halo (`--cb`, posé par les classes `accent-{domaine}` / `accent-accent-bright` / `accent-ink`), coche blanche (sombre en thème sombre).
- Listes de jours (Agenda) : les jours vides consécutifs sont repliés en une ligne (« Du … au … : rien de prévu »).
- Tableaux larges sous `sm` : une liste compacte plutôt qu'un défilement horizontal (transactions : libellé, puis date · enveloppe · compte, montant à droite) ; le domaine d'une transaction est un point de couleur, plus une pastille.
- Boutons de décision d'une ligne (bilan : Fait, Cuisiné…) en `secondary`, jamais pleins : rien ne doit sembler déjà choisi.
- Icônes : SVG inline en trait (stroke 1.8 dans les pages via lucide ; dans la navigation, icônes maison `components/icons/` à 1.6, 2 pour l'élément actif), jamais d'emoji.
- Accessibilité : contraste ≥ 4.5:1 dans les deux thèmes, vrais `<button>` / `<a>` / `<input>` + `<label>`, cibles ≥ 40px dans la navigation (56×52 dans le rail).
- Navigation : rail de 84px en verre (`sidebar/70` + flou), icônes sans libellé visible (`aria-label` + `title` + `sr-only`). Chaque entrée a un `tone` (son app ou son domaine, cf. `navToneClasses`) : au repos l'icône est de sa couleur, l'entrée active est pleine de sa couleur (`bg-{tone}`, icône blanche, sombre en thème sombre) avec un halo (`shadow-{tone}/35`). Pastille « bilan à faire » en `warning-bar`. Config dans `components/ui/nav_items.ts`. En tête du rail, la **marque** (`components/brand_mark.tsx`) : « P » blanc sur une tuile au dégradé des quatre couleurs (`.brand-tile`, valeurs fixes : vert Budget → bleu Auto → violet Maison → corail Menu, dans cet ordre pour qu'aucun mélange de voisins ne tourne au brun), la même que l'icône de l'app (`public/icons/icon.svg`, PNG et favicon générés depuis ce SVG ; changer une icône = monter la version des caches dans `public/sw.js`). Pas de « + » dans le rail : sur ordinateur, la saisie universelle s'ouvre avec Ctrl K ; la barre du bas d'un téléphone (sans clavier) garde son « + », dans la couleur de l'app. Logo et compte restent fixes ; sur une fenêtre basse, seuls les liens défilent.
- Responsive : sous `md`, le rail laisse place à une barre fixe en bas (Aujourd'hui, Agenda, +, Argent, Listes) et le contenu reçoit un `padding-bottom` équivalent ; tableaux larges dans un conteneur `overflow-x-auto`.

### 5.3 Composants `components/ui/`

`Button` (primary accent avec halo / secondary en verre / ghost), `Input`, `Checkbox`, `DomainTag`, `StatusTag` (fait/planifié/à prévoir/en retard), `ProgressBar`, `Callout`, `Section` (titre + lien), `DataTable`, `PropertyList` (propriétés de fiche label/valeur), `NavRail` / `MobileNavBar`, `CommandPalette`.

### 5.4 Locale

Tout le formatage passe par `inertia/lib/format.ts` (et un équivalent serveur si besoin) :

- montants : `Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' })` → `1 632,40 €`
- dates : `DD/MM/YYYY`, jours abrégés FR (« Mer. 28 »)
- nombres : espace fine comme séparateur de milliers (`142 380 km`), virgule décimale (`38,2 L`)

---

### 5.5 Recherche globale

La palette Ctrl K cherche aussi dans les fiches pendant la frappe (`GET /recherche?q=`, read model `app/views/search_view.ts`) : noms et libellés sans accents, mot qui commence pareil (score 1) ou similarité `word_similarity` ≥ 0,5. Au plus 4 résultats par type de fiche et 12 en tout ; tâches terminées et annulées exclues. ↑ ↓ choisissent un résultat, Entrée l'ouvre ; sans résultat choisi, Entrée enregistre la saisie comme avant. Une nouvelle table à chercher = une entrée dans `SOURCES`.

## 6. Saisie universelle (sans LLM)

Pipeline : **comprendre → proposer un plan → exécuter après confirmation**. Rien n'est écrit sans validation.

1. **Normalisation** : minuscules, suppression des accents, espaces.
2. **Scoring des intents** : chaque intent déclare `keywords` (+ synonymes, tolérance de faute par distance d'édition), unités attendues, entités reconnues. Score = mots-clés + unités trouvées + entités connues. Si deux intents sont proches → **proposer le choix** à l'utilisateur, ne jamais deviner.
3. **Extraction** : regex montant `€`, litres `L`, km ; dates via `chrono-node` (locale `fr`) ; entités via `pg_trgm` + `capture_aliases`.
4. **Contexte** : valeurs par défaut (date = aujourd'hui ; véhicule = seul véhicule compatible avec le carburant / cohérent avec le compteur).
5. **Plan** : liste d'`Effect` lisibles affichés dans l'aperçu.
6. **Exécution** : service du domaine dans **une transaction**, puis événements.
7. **Apprentissage** : chaque correction dans l'aperçu crée/met à jour un `capture_alias` (entité choisie, ou type de saisie choisi via « Ce n'est pas ça ? » → alias `intent`).
8. **Saisies multiples** : « plein 38 L 67 € et café 3 € » est découpé (`et`, `;`, `puis`, retour ligne) seulement si chaque morceau est compris seul ; enregistrement tout-ou-rien.
9. **Questions** (`app/capture/questions.ts`) : lecture seule (dépenses par enveloppe/période, repas, prélèvements, factures, tâches, soldes, véhicule, courses).
10. **Annuler** : chaque enregistrement est journalisé (`capture_logs`, éléments créés) ; `POST /capture/:id/annuler` défait tout via les services des domaines.

```ts
// app/capture/intent.ts
export interface CaptureIntent<T> {
  name: 'expense' | 'fuel' | 'bill' | 'meal' | 'shopping_item'
  keywords: string[]
  score(input: NormalizedInput, ctx: CaptureContext): number
  extract(input: NormalizedInput, ctx: CaptureContext): Promise<Partial<T>>
  validator: VineValidator<T>
  plan(data: T): Promise<Effect[]>
  execute(data: T, trx: TransactionClientContract): Promise<void>
}
```

Routes :

- `POST /capture/preview` → JSON `{ intent, fields, missing, effects, matches }` (appelé en `fetch` avec debounce ~150 ms depuis la palette, **pas** une visite Inertia)
- `POST /capture/commit` → exécute puis `redirect().back()` + flash (appelé via `router.post` Inertia)

Tests : un **corpus de phrases réelles** en tests Japa (`tests/unit/capture/*.spec.ts`) avec l'intent et les champs attendus.

---

## 7. Suggestions de repas (sans LLM)

Moteur de recommandation à base de règles, **explicable** (chaque suggestion affiche son « pourquoi »).

- **Couverture** = part des ingrédients disponibles en quantité suffisante (les `is_staple` sont supposés présents).
- **Bonus anti-gaspillage** si la recette utilise un produit qui périme sous 3 jours.
- **Malus** par ingrédient manquant (plus fort si `is_main`).
- **Substitutions** via `ingredient_substitutions` (« faisable en remplaçant X par Y »).
- **Planification de semaine** : heuristique gloutonne créneau par créneau, chaque choix consomme le stock simulé ; pas deux fois la même recette.
- Import de recettes par URL via le JSON-LD `schema.org/Recipe`, avec étape de rapprochement des ingrédients au catalogue.

Poids et seuils dans un fichier de config (`config/meal_suggestions.ts`), pas en dur.

---

## 8. Conventions de code

- TypeScript **strict** partout, types partagés serveur ↔ client (props Inertia, contrat de la saisie) dans `shared/types/`, importés des deux côtés via `#shared/*` (le serveur ne peut pas importer `inertia/`, projet TS référencé).
- Fichiers en `snake_case` (convention Adonis), composants React en `PascalCase` dans des fichiers `snake_case.tsx`.
- Validation **uniquement** via VineJS ; jamais de logique métier dans les controllers ni dans les composants.
- Montants en centimes côté serveur ; conversion en euros **uniquement** au formatage.
- Requêtes de `views/` optimisées (pas de N+1 : `preload`, agrégations SQL).
- Chaque service métier a ses tests unitaires ; chaque page a au moins un test fonctionnel (rendu Inertia + props).
- Commits petits et ciblés ; ne pas reformater des fichiers sans rapport avec la tâche.

## 9. Commandes utiles

Production : voir `deploy/README.md` (`compose.prod.yaml`, `tailscale serve`, sauvegardes `deploy/backup.sh`).
Versions : chaque push sur `prod` construit et publie l'image (`.github/workflows/release.yml`) ; la version de `package.json` doit avoir sa section dans `CHANGELOG.md` (affiché dans l'app, page « Nouveautés »). Toute évolution visible s'ajoute sous « Non publié ».

```bash
pnpm install
podman compose -f dev.compose.yaml up -d   # Postgres, Redis, MinIO
node ace serve --hmr          # dev
node ace migration:run
node ace db:seed
node ace test                 # Japa
pnpm typecheck && pnpm lint
```

(À ajuster selon le starter kit v7 effectivement généré.)

---

## 10. Feuille de route

1. **Coquille** : auth session, `AppShell` (navigation + palette vide), tokens Tailwind, composants `ui/`, formatage FR.
2. **Budget** : comptes, enveloppes, transactions, page **Argent**.
3. **Auto** + premier intent **`fuel`** de la saisie universelle, fiche **Véhicule**.
4. **Maison** : factures, abonnements, équipements ; intent **`bill`**.
5. **Menu** : recettes, stock, planning, courses ; intents **`meal`** et **`shopping_item`** ; suggestions frigo.
6. Vues transverses **Aujourd'hui**, **Agenda**, **Listes** branchées sur tous les domaines.
7. **V1** (fait) : entrées d'argent et virements, PWA installable, navigation mobile « Plus », déploiement Podman + sauvegardes (`deploy/README.md`), stock frigo/placards et suggestions de repas, import de recettes par URL, saisie universelle des entretiens, relevés et dépenses de travaux.
8. **Journal du jour** (fait, `/journal`) : sources gratuites aux articles courts (sciences, économie, technologie par défaut, `app/domains/news/default_sources.ts`), récupérées chaque heure et gardées 7 jours ; choix quotidien des articles ; une A4 avec chapôs, journée Paper, météo (Open-Meteo), chiffres du foyer, éphéméride et citation, puis jusqu'à 2 pages de textes complets (schema.org `articleBody` ou `<article>`, jamais de contournement de paywall, ni directs ni vidéos). Titres et textes sont ceux des éditeurs, jamais réécrits. Page « Marchés » (indices, valeurs suivies réglables, cryptos) depuis le graphique public de Yahoo Finance, cours de la veille uniquement pour qu'une feuille s'imprime deux fois pareil ; « À surveiller » met en mots des indicateurs techniques (moyennes 50/200, RSI 14, plus haut annuel), jamais de conseil d'achat. Page Détente : sudoku et mots croisés tirés de la date (`app/domains/news/crossword.ts`, dictionnaire `crossword_words.ts`), solutions le lendemain.
9. **Placements & patrimoine** (fait) — étape 1 : fiche Placements (`/fiches/placements`). Un compte de type `investment`, ou sous une enveloppe autre que livret (`accounts.wrapper`), porte des lignes (`holdings`) et leurs opérations (`investment_operations` : achat, vente, dividende, frais, prix en euros payés). Quantité et prix de revient (moyen pondéré) sont recalculés depuis les opérations (`app/domains/budget/portfolio.ts`), jamais stockés. Chaque opération écrit son mouvement sur le compte dans la même transaction : achats et ventes en `source_type = 'investment_trade'`, exclus des dépenses et revenus par `NOT_TRANSFER_SQL` ; dividendes et frais sont de vrais revenus et dépenses. Un **apport** (`deposit`) déclare des unités déjà détenues (portefeuille crypto, titres transférés) sans mouvement d'argent ; prix de revient facultatif, sinon le cours de clôture du jour de l'apport (lu avant la transaction). Dans un compte d'enveloppe `crypto`, « BTC » devient `BTC-EUR` et la classe est Cryptomonnaies par défaut. Les cours (Yahoo Finance, sans clé) sont gardés en base (`market_instruments`, `price_quotes`) par `QuoteService`, service public de Budget que lit aussi la page Marchés du journal ; conversion des devises par les taux `EURXXX=X`. Étape 2 : **patrimoine réel** (`app/views/net_worth_view.ts`) = comptes courants + épargne + placements valorisés au cours du jour donné (`PortfolioService.overview(day)`) + valeur estimée des véhicules (connue seulement aujourd'hui, comptée telle quelle chaque jour) ; affiché dans Argent (répartition et courbe des fins de mois sur 12 mois, calculées à la volée sans instantané), le compte rendu (fin de mois et variation) et le journal. **Saisie universelle** : intent `investment` (« achat 10 CW8 à 512,30 € », « vendu 0,5 BTC 30 000 € », « dividende 12,40 € LVMH ») ; une ligne détenue reconnue (ticker ou nom) ou un ticker + une quantité donnent le score maximal, sinon « vendu le vélo » reste une entrée. **Versements programmés** (`investment_plans`, fiche du compte de placement) et **dates fiscales** (5 ans du PEA/PEA-PME, 8 ans de l'assurance-vie, depuis `accounts.opened_on` ; `app/domains/budget/milestones.ts`) dans l'Agenda et les rappels d'échéances ; l'achat d'un versement s'enregistre à la main, au prix payé.
10. **Repas de la semaine** (fait, `/repas`) : lundi → dimanche, midi et soir ; chaque soir vide à partir d'aujourd'hui reçoit une proposition (suggestions §7 sans seuil minimal, chaque recette une fois, aucune déjà dans la semaine — `app/views/meal_week_view.ts`) ; « Garder » une à une ou toutes ; retirer un repas rend le stock s'il était cuisiné et nettoie les courses.
11. **Import bancaire** (fait, fiche compte → « Importer un relevé ») : CSV (séparateur, en-tête et colonnes détectés : date, libellé, montant ou débit/crédit ; UTF-8 ou Windows-1252) et OFX 1.x/2 (FITID), lus sans dépendance (`app/domains/budget/import/`). Le relevé est mis en attente ligne à ligne (`bank_imports`, `bank_import_lines`) puis validé : _nouvelle_ (enveloppe proposée par les alias puis les noms, à partir du marchand du libellé), _déjà saisie_ (même montant, banque de 5 jours après à 2 jours avant la saisie, rapprochement un pour un), _déjà importée_ (`transactions.bank_ref`, unique par compte). Valider crée les transactions (sans `source_type` : supprimables comme une saisie), marque les rapprochées et apprend l'enveloppe choisie à la main ; un import validé peut être annulé.
12. **Hors ligne** (fait, `public/sw.js`) : fichiers de l'app (`/assets`, icônes) servis depuis le cache ; Aujourd'hui, Agenda, Listes, Repas et les recettes en réseau d'abord, dernière version gardée (page complète et réponse Inertia séparément, jamais les rechargements partiels) et resservie sans réseau ; le cache des pages est vidé à la connexion et à la déconnexion. La liste de courses se coche et s'enrichit hors ligne : actions gardées sur l'appareil (`shared/offline_queue.ts`, `inertia/lib/offline.ts`), envoyées dans l'ordre au retour du réseau ; « cocher » envoie un état (`checked`), pas une bascule, pour qu'un renvoi soit sans effet. Bandeau « Hors ligne » dans l'`AppShell`.
13. **Projets** (fait, `/projets`, module `app/domains/projects`) : projets personnels avec notes, tâches (cases à cocher propres au projet, hors Agenda), documents et budget ; statut idée / en cours / en pause / terminé. Page en tableau de bord : les projets en cours en grandes cartes (couverture aux couleurs du projet, anneau d'avancement des tâches, jauge du budget), puis Idées / En pause / Terminés en cartes compactes ; création depuis le héros. Fiche d'un projet : héros à ses couleurs (`projectHue(id)`, prop `hero` de `Page`) avec le statut en un toucher, tuiles tâches / budget / documents / notes, puis tâches et notes à côté des documents et du budget. **Privés** : un projet n'est visible que de son propriétaire (`personal_projects.user_id`), sauf partagé avec le foyer (`shared`) ; un projet partagé est modifiable par tous, mais seul le propriétaire le partage, le départage ou le supprime ; un projet invisible répond 404. Ses dépenses sont de vraies transactions (`source_type = 'personal_project'`, compte par défaut), gardées dans Argent si le projet est supprimé. Entrée « Projets » dans le rail, dans la feuille « Plus » sur mobile.
14. **Documents** (fait, module `app/domains/documents`) : **liens** vers des fichiers gardés sur **Proton Drive** (ou de simples liens web), rien n'est stocké dans l'app. Table `documents` polymorphe (`attachable_type` / `attachable_id`, cf. `ATTACHABLE_TYPES` : projet personnel et toutes les fiches — compte, enveloppe, recette, véhicule, logement, équipement, travaux, sinistre, compteur, contrat, abonnement, facture), type (`DOCUMENT_KINDS` : devis, facture, contrat, notice, garantie, relevé, photo, document, lien), nom facultatif. Un trigger sur chaque table rattachable supprime ses documents avec elle (cascades comprises). Bloc « Documents » (`DocumentsSection`) en bas de chaque fiche et sur les projets (les anciens liens des projets y ont été repris) ; page **Fiches › Documents** (`/fiches/documents`) filtrable par type et par texte ; documents trouvables dans **Ctrl K** (par nom ou type, menant à leur fiche). Les documents d'un projet privé suivent le projet : invisibles des autres (404 en écriture, absents de la page et de la recherche).
15. **Calendrier du téléphone** (fait, Profil → « Calendrier du téléphone ») : abonnement iCal en lecture seule à l'Agenda (factures, prélèvements, entretiens, tâches et rendez-vous, repas, revenus réguliers, versements), de J-30 à J+365, sans les tâches faites. Lien secret par personne (`calendar_feeds`, jeton de 24 octets en base64url gardé tel quel pour pouvoir réafficher le lien) : `/calendrier/<jeton>.ics`, hors session, 404 pour un jeton inconnu ; « Changer le lien » rend l'ancien invalide, « Désactiver » le supprime ; la dernière lecture est notée (au plus toutes les 10 min). Format écrit à la main (`app/support/ical.ts`, RFC 5545 : CRLF, pliage à 75 octets sans couper un caractère, échappement des textes, VTIMEZONE Europe/Paris ; éléments avec une heure sur une heure, les autres sur la journée) ; bouton « Ajouter à mon calendrier » en `webcal://` et marche à suivre pour iPhone, Google Agenda, Outlook et Proton Calendar.
16. **Dates du foyer** (fiche **Dates**, domaine Maison, `/fiches/dates`, table `household_dates`) : anniversaires, anniversaires de mariage, fêtes et autres dates, un jour de l'année qui revient chaque année (un 29 février tombe le 28 les années communes, `HouseholdDateService.dayIn`) ; l'année facultative donne l'âge (« 35 ans »). Elles apparaissent dans l'Agenda (`kind: 'date'`, donc Aujourd'hui et le calendrier iCal), dans les rappels d'échéances (une échéance par année : clé `household_date:<id>:<jour>`, jamais « en retard ») et dans Ctrl K. Page : la prochaine date dans le héros, formulaire d'ajout, dates groupées par mois de leur prochaine occurrence (mises en avant dans les 7 jours).
17. **Objectifs d'épargne** (Argent → « Objectifs d'épargne », tables `savings_goals` et `savings_goal_entries`) : un montant visé et un mois facultatif ; ce qui est mis de côté (ou repris, montant négatif, jamais sous zéro en tout) est noté dans l'objectif, indépendamment des comptes, pour qu'un même livret porte plusieurs objectifs sans double compte. `standing()` calcule le reste, les mois restants (mois en cours compris) et l'effort mensuel arrondi à l'euro supérieur ; un objectif atteint passe en vert, une date passée non atteinte en orange ; la section donne l'effort mensuel total.
18. **Rayons des courses** (Listes → Courses) : chaque article est rangé dans un rayon (`SHOPPING_AISLES` : fruits et légumes, boulangerie, boucherie-poissonnerie, crèmerie, épicerie salée, épicerie sucrée, boissons, surgelés, hygiène, entretien, autres), deviné par un dictionnaire de mots et d'expressions sans IA (`app/domains/lists/aisles.ts`, expressions d'abord : « papier toilette » → hygiène), corrigé une fois pour toutes par libellé (`shopping_aisles`, clé normalisée au singulier sans accents). La liste est groupée par rayon dans l'ordre du magasin du foyer (`shopping_aisle_order`, réglable par « Ranger les rayons » : rayon de chaque article et flèches pour monter/descendre un rayon) ; les articles cochés passent dans « Dans le panier ».
19. **Vos données** (Profil → « Vos données », `app/views/export_view.ts`) : téléchargement de tout ce que le foyer partage en JSON (`/profil/export/paper.json`, format `paper-export` v1 : tables en snake_case, liste blanche `HOUSEHOLD_TABLES`, plus les projets visibles de la personne, ses habitudes et ses bilans, les documents hors projets privés des autres ; les autres membres n'y figurent que par leur nom) et des transactions en CSV pour un tableur (`/profil/export/transactions.csv` : `;`, virgule décimale, BOM UTF-8). Exclus : mots de passe, jetons (session, calendrier, invitations), abonnements push, projets et bilans privés des autres, caches (actualités, cours, brouillons d'import, journaux).
20. **Médicaments** (domaine Santé, Fiches → Médicaments, `app/domains/sante/`) : privés à chaque personne (`medications.user_id`). Un médicament peut être lié à une habitude (créée « Prendre <nom> » à l'ajout) : cocher l'habitude (Aujourd'hui ou bilan, `RoutineService.toggleHabit`) retire `units_per_day` du stock dans la même transaction, la décocher les rend. `standing()` donne les jours restants, la date où le stock est épuisé, l'état (`ok` / `soon` dans les `alert_days` ou ordonnance qui finit / `out`) et où aller : pharmacie, ou médecin quand l'ordonnance n'a plus de boîte (`renewals_left` 0) ou finit avant le stock. « J'ai acheté une boîte » ajoute `box_size` et décompte un renouvellement ; « Nouvelle ordonnance » remet renouvellements et date. Affichés sur les pastilles d'habitude, dans une carte « Médicaments » d'Aujourd'hui (seulement s'il faut agir), et rappelés à la personne seule (`DeadlineReminders.personal`). Exportés avec ses données.
21. **Soins** (domaine Santé, Fiches → Soins, table `care_expenses`, partagée par le foyer) : un soin payé (libellé, date, montant, « pour » en texte libre) et ce que la Sécu et la mutuelle doivent rembourser (`secu_cents` / `mutuelle_cents`, jamais plus que le montant payé). La dépense va dans Budget (domaine `sante`, source `care_expense`, enveloppe qui correspond à « santé », compte par défaut), sauf si on décoche ; chaque remboursement reçu (montant corrigeable) devient une entrée (`care_refund_secu` / `care_refund_mutuelle`), annulable. Corriger un soin corrige sa dépense (`TransactionService.correctFromSource`), un remboursement déjà reçu garde son montant ; le retirer retire ses transactions. Au-delà de 30 jours, un remboursement attendu passe en orange. La saisie universelle range en Santé les tâches et les dépenses aux mots de santé (`app/capture/health_words.ts` : médecin, dentiste, pharmacie, mutuelle…).
22. Plus tard : documents (un lien Proton Drive suffit), wattmètre par circuit.

---

## 11. Comment travailler sur ce projet (pour Claude Code)

- Lire ce fichier et les fichiers concernés **avant** de modifier quoi que ce soit.
- Respecter la séparation **domaines (serveur) / dimensions (UI)**.
- Proposer un plan court avant toute tâche touchant plusieurs domaines ou le schéma de base.
- Toute nouvelle migration : réversible (`down` implémenté).
- En cas d'ambiguïté produit (libellé, règle de calcul, comportement), **demander** plutôt que supposer.
