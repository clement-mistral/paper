# Changelog

Toutes les évolutions notables de Paper. Format inspiré de
[Keep a Changelog](https://keepachangelog.com/fr/1.1.0/), versions en
[SemVer](https://semver.org/lang/fr/).

Ce fichier est affiché dans l'app (« Nouveautés », en cliquant sur le
numéro de version) : écrire pour l'utilisateur, en français.

Pour publier : déplacer les entrées de « Non publié » sous un nouveau titre
`## [x.y.z] - AAAA-MM-JJ`, mettre la même version dans `package.json`, puis
pousser sur la branche `prod`. La CI refuse de construire une version
absente de ce fichier.

Rubriques : Ajouté, Modifié, Corrigé, Supprimé.

## [4.1.0] - 2026-11-30

### Ajouté

- Budget lissé : une enveloppe peut se compter sur 2, 3, 6 ou 12 mois
  (« Se compte » dans sa fiche). Pour les pleins ou une facture tous les
  deux mois : 60 € par mois lissés sur 3 mois donnent 180 € sur les trois
  derniers mois. Un mois sans plein laisse plus pour le suivant, et trois
  pleins le même mois ne font plus exploser le budget du mois.

### Modifié

- Argent est plus simple, en trois vues : « Ce mois-ci » (ce qu'il reste,
  la prévision de fin de mois, le budget, les dernières transactions),
  « Épargne » (patrimoine et objectifs) et « Revenus » (revenus réguliers).
- Le budget montre d'abord les enveloppes qui débordent. Les enveloppes
  sans budget tiennent sur une ligne.
- Argent : un bouton « Dépense » en tête ouvre la saisie, « Entrée »
  passe au second plan.
- Sur téléphone, Listes revient dans la barre du bas, pour avoir les
  courses sous la main au magasin.
- « Ta journée » compte les tâches en retard : plus de « Journée libre »
  quand quelque chose attend depuis hier.
- Les sections vides des fiches sont plus compactes : plus d'en-têtes de
  colonnes au-dessus d'un tableau vide.

### Corrigé

- Une facture proche de son échéance ne s'affiche plus deux fois dans
  Aujourd'hui et l'Agenda (la facture et sa tâche « Payer la facture… ») :
  seule la tâche reste, à cocher.
- Dans les transactions, le crayon reste aligné même quand une ligne ne
  peut pas être supprimée.

### Supprimé

- Projets quitte Paper pour une app à part : la page Projets, ses notes,
  tâches et documents disparaissent. Les dépenses des projets restent
  dans Argent. Pensez à télécharger vos données (Profil → « Vos données »)
  avant la mise à jour pour garder une copie de vos projets.

## [4.0.0] - 2026-11-30

### Ajouté

- Corriger une transaction (le crayon dans Argent, Toutes les
  transactions, les fiches d'un compte ou d'une enveloppe, et le bilan) :
  libellé, montant, date, enveloppe et compte d'une dépense saisie, d'un
  revenu ou d'un prélèvement. Une dépense venue d'une fiche (un plein, une
  facture payée) change seulement d'enveloppe : son montant se corrige sur
  la fiche.
- Le bilan du jour montre l'argent entré ce jour-là, comme un salaire
  enregistré tout seul : vous vérifiez le montant et le corrigez s'il a
  varié.
- Dates du foyer (Fiches → Dates) : anniversaires, anniversaire de mariage,
  fêtes… Elles reviennent chaque année, dans l'Agenda, sur Aujourd'hui,
  dans votre calendrier et dans les rappels (quelques jours avant, la
  veille et le jour même). Avec l'année de naissance, Paper affiche l'âge.
- Objectifs d'épargne (Argent → « Objectifs d'épargne ») : « Vacances,
  2 000 € pour juillet ». Notez ce que vous mettez de côté (ou reprenez) ;
  Paper montre où vous en êtes et combien mettre chaque mois pour y
  arriver à temps, objectif par objectif et en tout.
- La liste de courses se range par rayon, dans l'ordre de votre magasin :
  Paper devine le rayon (le lait en crèmerie, le papier toilette en
  hygiène…), vous corrigez une fois et il s'en souvient ; « Ranger les
  rayons » change le rayon d'un article et l'ordre des rayons. Ce qui est
  coché passe dans « Dans le panier ».
- Vos données (Profil → « Vos données ») : téléchargez une copie de tout ce
  que le foyer a saisi (JSON), ou vos transactions pour un tableur (CSV,
  qui s'ouvre directement dans Excel ou LibreOffice). Les mots de passe,
  les liens secrets et ce qui est privé aux autres membres n'y sont pas.
- Santé, un cinquième domaine (vert d'eau), avec vos médicaments (Fiches →
  Médicaments) : liez-en un à une habitude comme « Prendre mon
  traitement », et chaque fois que vous la cochez, le stock baisse de la
  dose du jour. Paper compte les jours qu'il vous reste, les affiche sur
  l'habitude et dans Aujourd'hui quand il est temps d'agir, et vous dit
  où aller : à la pharmacie, ou chez le médecin si l'ordonnance n'a plus
  de boîte à donner ou se termine avant. Un rappel arrive avant d'en
  manquer. Vos médicaments ne sont visibles que par vous.
- Soins (Fiches → Soins) : notez une consultation, des lunettes, le
  dentiste, avec ce que la Sécu et la mutuelle doivent rembourser. La
  dépense va dans Argent ; quand un remboursement arrive, « Reçu ? » le
  note (au montant réellement versé) comme une entrée. Paper montre ce
  qui est encore attendu, et signale ce qui tarde plus d'un mois.
- Ctrl K range en Santé ce qui parle de santé : « rdv dentiste jeudi
  9h30 », « appeler la mutuelle », « pharmacie 12 € ».

### Modifié

- Fini le doré : chaque partie de Paper a sa couleur (Aujourd'hui indigo,
  Agenda cyan, Argent vert, Listes fuchsia, Bilan rose, Projets vert,
  Fiches et Profil ardoise, chaque fiche celle de son domaine). Les
  boutons, la navigation et la barre du navigateur la prennent, jusque
  dans l'application installée ; le logo et l'icône de l'application
  passent aux quatre couleurs des domaines.

## [3.0.0] - 2026-11-29

### Ajouté

- Revenus réguliers (Argent → « Revenus réguliers ») : votre salaire, une
  allocation, un loyer perçu, saisis une fois avec leur jour du mois. Ils
  s'enregistrent seuls à leur date sur le bon compte, apparaissent dans
  l'Agenda, et un mois manqué (serveur arrêté) est rattrapé sans doublon.
- Prévision de fin de mois dans Argent : ce qu'il restera sur vos comptes
  courants le dernier jour du mois, d'après le solde du jour, les revenus
  à venir, les prélèvements, les factures à payer, les versements
  programmés et ce que vos enveloppes permettent encore. Le détail et les
  prochains mouvements sont affichés ; la carte passe au rouge si un
  découvert s'annonce.
- Toutes les transactions (Argent → « Tout voir et chercher ») : cherchez
  par libellé, même sans accents, ou par montant (« 12,50 »), filtrez par
  mois, enveloppe (ou sans enveloppe), compte et type, avec le total
  dépensé, entré et le solde de la sélection. Une recherche se garde en
  favori.
- Calendrier du téléphone (Profil → « Calendrier du téléphone ») : vos
  factures, prélèvements, entretiens, rendez-vous, revenus et repas dans
  l'agenda de votre iPhone, de Google Agenda, d'Outlook ou de Proton
  Calendar, mis à jour tout seul. Le lien est personnel et secret ; vous
  pouvez le changer (l'ancien cesse de fonctionner) ou le désactiver.

### Modifié

- Argent s'ouvre sur « Ce mois-ci » : ce qu'il reste à dépenser, le rythme
  de vos dépenses comparé au jour du mois (« Dans les clous », « Plus vite
  que le mois », « Budget dépassé ») et où il mène à la fin du mois, à côté
  du patrimoine. Les enveloppes deviennent des cartes qui passent à
  l'orange puis au rouge.
- L'Agenda montre les deux semaines d'un coup d'œil : une tuile par jour
  avec un point par chose prévue, dans la couleur de son domaine ; un
  toucher mène au jour.
- L'Agenda se parcourt dans le temps : deux semaines plus tôt ou plus
  tard, retour à aujourd'hui, et une vue du mois en calendrier (du lundi
  au dimanche) où chaque jour montre ce qui est prévu ; un jour du mois
  ouvre ses deux semaines.
- Le bilan du jour montre où il en est (étapes cliquables, série des 14
  derniers jours), ses étapes en grille, et le bouton « Valider la
  journée » reste toujours à portée de main.
- Sur ordinateur, le bouton « + » quitte la barre de navigation : la saisie
  rapide s'ouvre avec Ctrl K (⌘ K sur Mac). Sur téléphone, le « + » de la
  barre du bas reste.

## [2.1.0] - 2026-11-29

### Ajouté

- Les habitudes se cochent pendant la journée, sur Aujourd'hui, comme des
  tâches : plus besoin d'attendre le bilan du soir. C'est la même coche
  que dans le bilan, bloquée une fois le bilan validé.
- Cryptomonnaies : déclarez ce que vous détenez déjà (fiche d'un compte de
  placement → « Apport », par exemple 0,25 BTC), sans mouvement d'argent.
  Paper les valorise au cours du jour, dans le compte et dans le
  patrimoine. Le prix d'achat est facultatif.
- Courses habituelles : enregistrez ce que vous achetez en général
  (plusieurs d'un coup, séparés par des virgules, ou avec l'étoile d'un
  article de la liste). « Préparer les courses » les montre en pastilles :
  touchez ce qui manque, c'est ajouté à la liste en une fois, sans
  doublon. Ce qui y est déjà est grisé, ce qui reste dans les placards est
  signalé.
- Documents : sur chaque projet et chaque fiche (véhicule, logement,
  équipement, contrat, facture, abonnement, compte, recette…), collez le
  lien de partage Proton Drive d'un devis, d'une facture, d'une notice ou
  d'une photo. Rien n'est stocké dans Paper, seulement le lien. Tous les
  documents se retrouvent dans Fiches → « Tous les documents » (recherche
  et filtres par type) et dans Ctrl K. Ceux d'un projet privé restent
  privés.

### Modifié

- Nouveau visage pour toute l'application : chaque page s'ouvre sur une
  grande carte aux couleurs de son domaine, les blocs sont posés sur un
  fond coloré en verre dépoli, les cases à cocher sont rondes et le mode
  sombre suit. Nouveau logo, aussi sur l'icône de l'application installée.
- Aujourd'hui devient un tableau de bord : une carte « Ta journée » avec
  l'avancement du jour, la frise des heures, les habitudes et le bilan,
  puis le programme en cartes, le repas du soir, demain et les compteurs
  (retard, courses, budget). Le matin c'est « Bonjour », le soir
  « Bonsoir ».
- Projets refaits : les projets en cours en grandes cartes avec leur
  avancement, une page par projet à ses couleurs où l'on change le statut
  en un toucher. Les liens des projets deviennent des documents (rien
  n'est perdu).

### Corrigé

- Le menu du compte (en bas à gauche) se survole et se clique à nouveau.
- Sur une fenêtre peu haute, le bouton « + » n'est plus écrasé et votre
  compte reste visible : seuls les liens de la navigation défilent.

## [2.0.0] - 2026-11-11

### Ajouté

- Rappels d'échéances par notification (Profil → Notifications) : chaque
  matin à l'heure choisie, un point sur les factures à payer, les préavis
  de contrat, les entretiens (contrôle technique, vidange…), les fins de
  garantie et les tâches du jour. Vous êtes prévenu quelques jours avant
  (7 par défaut, réglable), la veille et le jour même ; une facture ou un
  entretien en retard est signalé une fois. Plusieurs échéances arrivent
  en une seule notification.
- Une tâche qui a une heure (« appeler le plombier 14h ») envoie une
  notification 15 minutes avant.
- Recherche dans la palette Ctrl K : en tapant, vos fiches s'affichent
  sous la saisie (recettes, véhicules, logements, équipements, contrats,
  abonnements, factures, travaux, comptes, placements, tâches en cours et
  dépenses), même avec une faute de frappe ou sans les accents. Flèches
  haut et bas pour choisir, Entrée pour ouvrir.
- Repas de la semaine (Recettes → Repas de la semaine, ou depuis
  Aujourd'hui et les Courses) : du lundi au dimanche, midi et soir. Chaque
  soir encore libre reçoit une proposition tirée de vos recettes et de ce
  qu'il y a dans le frigo, jamais deux fois la même dans la semaine :
  gardez-les une par une ou toutes d'un coup, ou choisissez une autre
  recette. Les ingrédients vont aux courses ; retirer un repas enlève de
  la liste ce qui n'a pas encore été acheté.
- Plusieurs personnes dans le foyer (Profil → Foyer) : invitez quelqu'un
  avec un lien à lui envoyer (il sert une fois et expire au bout de
  7 jours). Tout le monde partage l'agenda, l'argent, les listes et les
  fiches ; chacun a son bilan du jour, ses habitudes, sa série et ses
  notifications. Ce qu'une personne trie dans son bilan (une tâche faite,
  un repas) l'est aussi pour les autres.
- Import des relevés bancaires (fiche d'un compte → « Importer un
  relevé ») : CSV ou OFX, tels que votre banque les exporte. Avant tout
  enregistrement, Paper montre ce qui est nouveau (avec une enveloppe
  proposée), ce que vous aviez déjà saisi à la main (rapproché, pas
  ajouté deux fois) et ce qui a déjà été importé. Vous cochez, choisissez
  les enveloppes, validez ; l'enveloppe corrigée est retenue pour la
  prochaine fois, et un import peut être annulé.
- Patrimoine dans Argent : comptes, épargne, placements au dernier cours
  et valeur estimée des véhicules, avec sa répartition, sa variation
  depuis la fin du mois dernier et sa courbe sur 12 mois. Il figure aussi
  dans le compte rendu du mois et dans le journal.
- Placements dans la saisie universelle : « achat 10 CW8 à 512,30 € »,
  « vendu 0,5 BTC 30 000 € », « dividende 12,40 € LVMH ».
- Versements programmés (fiche d'un compte de placement) : un montant le
  même jour chaque mois, rappelé dans l'Agenda et par notification.
- L'Agenda annonce les 5 ans d'un PEA et les 8 ans d'une assurance-vie
  (d'après la date d'ouverture du compte), quand leur fiscalité devient
  plus douce.
- Paper fonctionne hors ligne, dans l'application installée : Aujourd'hui,
  l'Agenda, les Listes, les Repas et les recettes déjà ouvertes restent
  consultables sans réseau (un bandeau le signale). Au magasin, la liste
  de courses se coche et s'enrichit même sans réseau : tout est envoyé
  dès que la connexion revient. Ces pages gardées sur l'appareil sont
  effacées à la déconnexion.
- Projets personnels (nouvelle entrée « Projets ») : pour chaque projet,
  des notes, des tâches, des liens et un budget avec ses dépenses (qui
  comptent aussi dans Argent). Un tableau les range par statut : idée, en
  cours, en pause, terminé. Un projet n'est visible que par vous, sauf si
  vous le partagez avec le foyer.
- On voit qui a fait quoi : « coché par Léa » dans les courses, « fait
  par Tom » sur une tâche, « par Léa » sur une dépense.

### Modifié

- Paper prend des couleurs : un doré pour les boutons, le bouton
  « + » et le logo, et la navigation montre la page ouverte dans sa
  couleur (Argent en vert, Véhicules en bleu, Logement en violet, Recettes
  en corail).
- Aujourd'hui commence par quatre résumés en couleur (en retard, prévu
  aujourd'hui, courses, reste du budget) ; l'Agenda replie les jours sans
  rien de prévu ; les Fiches sont rangées par domaine, en cartes ; sur
  téléphone, les transactions s'affichent en liste lisible ; la page des
  repas propose de préparer la semaine suivante quand celle-ci se
  termine ; l'application installée prend la couleur de Paper.
- La création de compte n'est plus ouverte à tous : une fois le premier
  compte créé, on ne rejoint le foyer que par invitation.

## [1.3.0] - 2026-11-11

### Ajouté

- Fiche « Placements » (Fiches → Placements) : vos PEA, comptes-titres,
  assurances-vie et portefeuilles crypto, ligne par ligne, valorisés au
  dernier cours. Pour chaque ligne : le prix de revient moyen, la
  plus-value latente, la performance depuis le 1er janvier et son poids ;
  pour l'ensemble, la répartition entre actions, fonds, crypto, fonds
  euros, liquidités et épargne. Les fonds non cotés (fonds euros, unités
  de compte) se valorisent avec la valeur de part de votre relevé.
- Achats, ventes, dividendes et frais s'enregistrent sur la fiche du
  compte. Un achat ou une vente ne compte ni comme une dépense ni comme un
  revenu dans Argent ; un dividende est un revenu, des frais une dépense.
- Les comptes ont maintenant une enveloppe (PEA, assurance-vie, livret…)
  et une date d'ouverture.

- Mots croisés sur la page Détente du journal : une nouvelle grille chaque
  jour, à côté du sudoku, avec la solution de celle de la veille.
- Page « Marchés » dans le journal, avant les jeux : les grands indices
  (CAC 40, Euro Stoxx 50, S&P 500, Nasdaq), l'euro en dollars et l'or, puis
  vos actions et cryptomonnaies avec leur évolution sur un jour, un mois et
  un an. L'encadré « À surveiller » signale ce qui ressort (croisement des
  moyennes, titre survendu ou suracheté, plus haut annuel, forte variation),
  à titre d'information et non comme conseil d'investissement. Choisissez
  les valeurs suivies dans Journal → Sources → Réglages de la feuille ;
  laissez le champ vide pour ne pas imprimer cette page.

## [1.2.0] - 2026-11-10

### Ajouté

- Horoscope dans le journal du jour : cochez les signes du foyer dans
  Journal → Sources → Réglages de la feuille, et chacun a sa ligne en bas de
  la une (le climat du jour, un conseil et un porte-bonheur). Le bandeau
  indique aussi dans quel signe se trouve le Soleil.
- Page « Détente » à la fin du journal : un sudoku du jour, facile en début
  de semaine et plus corsé le week-end, avec la solution de celui de la
  veille.
- Le marché du mois sur la page Détente : les fruits et légumes de saison,
  et vos recettes qui en contiennent.
- Encadré « Calendrier » sur la une : la phase de la lune et la prochaine
  pleine lune, le prochain jour férié (avec les ponts possibles) et, si vous
  choisissez votre zone dans les réglages du journal, les vacances scolaires
  d'après le calendrier officiel.

## [1.1.0] - 2026-11-09

### Ajouté

- Notifications du bilan du soir : un rappel à l'heure choisie (21 h par
  défaut) tant que le bilan du jour n'est pas validé, avec ce qu'il reste à
  trier et la série en cours. Un second rappel à 10 h si le bilan de la
  veille est encore à faire avant midi. À activer appareil par appareil dans
  Profil → Notifications (sur iPhone, depuis l'app installée).

## [1.0.0] - 2026-11-04

### Ajouté

- Navigation par dimension : Aujourd'hui, Agenda, Argent, Listes et Fiches, tous domaines confondus.
- Saisie universelle (Ctrl K) : pleins, factures, dépenses, entrées d'argent, virements, repas, courses, tâches, entretiens, relevés de compteurs et dépenses de travaux.
- Budget : comptes, enveloppes, transactions, entrées d'argent et virements.
- Maison : factures, abonnements, contrats, équipements, tableau électrique, compteurs et projets.
- Auto : véhicules, pleins, entretiens et coût au kilomètre.
- Menu : recettes (import par URL), stock frigo et placards, planning des repas, suggestions selon le stock.
- Bilan du jour, avec série de jours validés.
- Journal du jour : une page A4 d'articles choisis, météo et chiffres du foyer.
- Compte rendu du mois.
- Application installable sur téléphone (PWA), navigation mobile « Plus ».
- Numéro de version en bas de la barre de navigation et page « Nouveautés ».
