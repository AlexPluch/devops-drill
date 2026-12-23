---
title: Hackatweet, les questions du jury
date: 2026-12-23
---

# Hackatweet

Questions probables du jury sur mon projet, et mes réponses à dire à voix haute.
Un thème par compétence du titre (règles dans competences.txt). Les thèmes « Présenter le projet » et
« Projet professionnel » n'ont pas de compétence : ils ne sortent pas à l'examen blanc.
Dépôt public : jamais d'adresse IP, d'identifiant de compte ni de nom d'employeur ici.

## Présenter le projet

Source : https://docs.docker.com/engine/swarm/

Présentez votre projet en une minute.
?
J'ai mis en production un clone de Twitter : un frontend **Next.js**, une API **Express** et une base **MongoDB**.
- **Conteneurs** : une image par service, dans un registre privé.
- **Trois environnements** sur AWS (dev, staging, prod), orchestrés par **Docker Swarm**.
- **Pipeline GitLab** : à chaque `git push`, elle teste, construit, déploie et vérifie. La prod demande un clic.

Quel était le cahier des charges, et quelles contraintes aviez-vous ?
?
- **Livrer** : conteneurs, trois environnements, pipeline complète, sauvegarde quotidienne, documentation.
- **Sécurité** : base jamais joignable depuis Internet, flux limités au strict nécessaire.
- **Budget nul** : crédits AWS seulement, donc ni load balancer, ni NAT Gateway, ni base managée.

Quelle était votre part individuelle dans ce projet ?
?
Nous étions une équipe de trois, mais chacun a construit **tout le projet** de son côté, avec de l'entraide. J'ai donc fait moi-même les images, le cluster, la pipeline, les tests et la sauvegarde.

Suivez le trajet d'un commit, de votre poste à la production.
?
1. **Mon poste** : les hooks contrôlent secrets et qualité du code.
2. **`dev`** : la pipeline teste, construit les images et déploie.
3. **`stg`**, par merge request : tests, déploiement, puis test de charge.
4. **`prod`**, par merge request : déploiement après **un clic**.
Le même commit traverse les trois branches (*fast-forward*).

Racontez une situation où vous avez dû faire une recherche.
?
**Problème** : l'arrêt du backend prenait 10,4 s.
**Recherche** : dans un conteneur, Node est le processus n° 1 et ignore le signal d'arrêt. Docker attend 10 s, puis le tue.
**Solution** : `init: true`, un petit processus qui transmet le signal.
**Résultat** : 0,4 s, mesuré avant et après.

Quelle a été votre plus grosse difficulté ?
?
Les tests fournis étaient très lents et échouaient. Le code remplaçait `/hackatweet` dans l'URL de connexion, mais modifiait le **nom d'utilisateur** au lieu de la base.
J'ai corrigé avec `new URL()`, en ne changeant que le chemin.
**La leçon** : si la connexion avait marché, ces tests auraient vidé la base de dev.

Quelles sont les limites de votre projet ?
?
- **Un seul manager et une seule base** : si cette machine tombe, la prod s'arrête.
- **HTTP** sans chiffrement, faute de nom de domaine.
- **Serveurs créés à la main**, pas avec du code.
- **Pas d'outil de supervision**, seulement des contrôles de santé.
- **4 failles critiques acceptées**, qui demandent des versions majeures.

Avec deux semaines de plus, que feriez-vous en premier ?
?
1. **HTTPS** : un nom de domaine et un reverse proxy (Traefik ou Caddy) avec Let's Encrypt.
2. **Terraform** pour recréer l'infrastructure à l'identique.
3. **Supervision** : Prometheus, Grafana et des alertes.
4. **Haute disponibilité** : 3 managers et un *replica set* MongoDB.

## Serveurs et scripts

Source : https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/user-data.html

Comment Docker s'installe-t-il sur vos serveurs ?
?
Par un script **user data**, que l'instance EC2 exécute à son **premier démarrage**. Je n'ai pas à me connecter pour préparer la machine.

Un de vos serveurs a démarré sans Docker : comment avez-vous trouvé la cause ?
?
J'ai lu le **journal de démarrage** : le dépôt Ubuntu était en pleine synchronisation, et mon script ne réessayait pas.
J'ai relancé l'installation, puis ajouté des **nouveaux essais** au script du serveur suivant, qui a marché du premier coup.

Votre script de sauvegarde commence par `set -euo pipefail` : pourquoi ?
?
- `-e` : s'arrêter à la première erreur.
- `-u` : refuser une variable non définie.
- `pipefail` : un échec au milieu d'un pipe compte comme un échec.
Sans cela, le script pourrait envoyer une sauvegarde vide sans rien signaler.

Que fait votre script de sauvegarde, étape par étape ?
?
1. `mongodump` dans le conteneur MongoDB, avec compression.
2. `gzip -t` vérifie que l'archive est lisible.
3. `aws s3 cp` l'envoie dans un bucket S3 privé.
Un **cron** le lance chaque jour.

## Infrastructure

Source : https://docs.docker.com/engine/swarm/stack-deploy/

Décrivez votre infrastructure.
?
Quatre instances EC2 dans le même réseau AWS :
- une pour **dev et staging**, un Swarm à un nœud ;
- deux pour la **prod** : un manager, qui porte la base, et un worker ;
- une pour le **runner GitLab**.

Votre infrastructure est-elle entièrement automatisée ?
?
**Non.** Le déploiement de l'application l'est : `docker-stack.yml` la décrit et la pipeline l'applique.
Les serveurs et les pare-feux ont été créés dans la console AWS, avec un script de démarrage. L'étape suivante serait **Terraform**, pour les recréer à l'identique et relire les changements.

Pourquoi des adresses IP fixes sur vos serveurs ?
?
C'est le **navigateur** qui appelle l'API, et Next.js écrit l'adresse du backend dans le JavaScript au moment du build. Si l'IP changeait à chaque redémarrage, il faudrait reconstruire l'image du frontend.

Pourquoi les nœuds du Swarm se joignent-ils par leurs IP privées ?
?
L'IP privée **survit à un arrêt** de l'instance, contrairement à l'IP publique du worker. Le trafic du cluster reste aussi dans le réseau AWS.

Pourquoi ne pas avoir cloné le disque du manager pour créer le worker ?
?
Une image du disque aurait copié l'**identité Swarm**, les secrets et la base. J'ai repris seulement les **réglages** de l'instance, avec un disque neuf.

## Sécurité

Source : https://docs.docker.com/engine/swarm/secrets/

Comment votre base de données est-elle protégée ?
?
- **Aucun port publié** : elle n'est joignable que par le réseau interne de Docker.
- **Authentification active**, même sans exposition : défense en profondeur.
- **Deux comptes** : celui de l'application n'accède qu'à sa base.

Où sont stockés vos mots de passe ?
?
- **Serveurs** : dans les **secrets Swarm**, chiffrés et lus comme des fichiers. Une variable d'environnement serait visible avec `docker service inspect`.
- **Pipeline** : dans des variables GitLab protégées.
- **En local** : dans un `.env` ignoré par Git.

Comment empêchez-vous un secret d'arriver dans Git ?
?
**gitleaks** contrôle chaque commit grâce à pre-commit, et j'ai scanné tout l'historique au départ.
J'ai testé avec une fausse clé AWS : le commit a été bloqué. Un contrôle doit d'abord prouver qu'il sait échouer.

Comment la pipeline accède-t-elle à vos serveurs ?
?
Par SSH, avec une **clé réservée au déploiement**, acceptée seulement depuis l'IP privée du runner. `SSH_KNOWN_HOSTS` contient l'identité des serveurs, pour refuser un imposteur.

Votre serveur de prod a-t-il une clé AWS pour envoyer ses sauvegardes ?
?
**Non.** L'instance porte un **rôle IAM** limité à `s3:PutObject` sur ce bucket. Rien n'est stocké sur le disque, et un attaquant sur le serveur ne pourrait pas lire les sauvegardes.

Votre runner utilise le `docker.sock` de sa machine : quel est le risque ?
?
Une tâche contrôle **tout le Docker** de la machine, donc en pratique la machine elle-même.
J'ai limité le risque : runner sur sa **propre EC2**, projet privé, SSH fermé au public. L'alternative, Docker-in-Docker, demande un conteneur privilégié.

Il vous reste 4 failles critiques : comment le justifiez-vous ?
?
Je suis passé de **10 à 4**. Les 4 restantes demandent des versions majeures (Next.js 15, pilote MongoDB 7), trop risquées juste avant la démonstration.
Elles sont listées avec leur raison, et ne sont pas atteignables ici : l'optimiseur d'images de Next.js est coupé, par exemple. Toute **nouvelle** faille critique bloque le push.

Pourquoi votre site n'est-il pas en HTTPS ?
?
Je n'avais **pas de nom de domaine**. C'est une vraie limite : les mots de passe circulent en clair.
La suite : un domaine et un reverse proxy (Traefik ou Caddy), qui obtient et renouvelle le certificat Let's Encrypt.

## Production sur AWS

Source : https://docs.docker.com/engine/swarm/services/

Pourquoi Docker Swarm et pas Kubernetes ?
?
- **Trois petits services** sur de petites machines : k3s aurait pris plus de mémoire.
- Swarm est **inclus dans Docker** et reprend la syntaxe de Compose.
Kubernetes deviendrait utile avec plus de services, de l'autoscaling ou plusieurs équipes.

Que se passe-t-il si un conteneur tombe en production ?
?
Swarm voit qu'il manque une copie et en relance une. Je l'ai testé en tuant un backend : il a été remplacé en **11 s environ**, et la boucle qui appelait `/health` toutes les 0,5 s n'a vu aucune erreur, grâce à la deuxième copie.

Et si le manager de production tombe ?
?
**Le site s'arrête** : le manager porte la base et l'IP fixe. C'est la principale faiblesse.
Il faudrait **3 managers** pour garder une majorité, un *replica set* MongoDB, et un load balancer devant les nœuds.

Comment mettez-vous à jour la production sans coupure ?
?
Avec `order: start-first` : la nouvelle copie démarre, devient saine, **puis** l'ancienne s'arrête. Les 2 copies sont remplacées l'une après l'autre.
Si la nouvelle échoue, `failure_action: rollback` remet la précédente.

Combien coûte votre infrastructure, et comment avez-vous limité la dépense ?
?
**Moins de 2 $ de crédits** au total.
- Petites instances (t3.small et t3.micro), arrêtées chaque soir.
- Ni load balancer, ni NAT Gateway, ni base managée.
- Tout supprimé après la démonstration : même arrêtés, les disques et les IP fixes coûtaient environ 0,50 $ par jour.

## Tests

Source : https://docs.gitlab.com/ci/services/

Quels tests lancez-vous, et sur quel environnement ?
?
- **Jest** (66 tests) : partout.
- **Cypress** (18 tests) : dev et staging.
- **SonarCloud** : dev.
- **Artillery** : staging, après le déploiement.
Plus on approche de la prod, moins on refait de tests : c'est le même commit, déjà validé.

Sur quelle base vos tests s'exécutent-ils ?
?
Sur une **MongoDB jetable**, un deuxième conteneur lancé par GitLab à côté de la tâche (`services`). Les tests effacent des données : ils n'ont jamais accès à une vraie base.

Pourquoi le test de charge est-il lancé après le déploiement ?
?
Avant, la nouvelle version n'est pas encore en ligne : on mesurerait **l'ancienne**. Il passe donc après `verify`, sur staging seulement, pour ne pas gêner de vrais utilisateurs.

Que contrôlez-vous avant même que le code parte de votre poste ?
?
- **À chaque commit** : gitleaks (secrets), ESLint (erreurs), Prettier (mise en forme).
- **À chaque push** : audit des dépendances.
C'est le *shift left* : une erreur coûte moins cher sur mon poste qu'en production.

## Données et sauvegarde

Source : https://www.mongodb.com/docs/database-tools/mongodump/

Où sont stockées vos données, et que deviennent-elles si le conteneur est supprimé ?
?
Dans un **volume Docker**, qui survit au conteneur. Une contrainte de placement garde MongoDB sur la machine qui porte ce volume : ailleurs, la base démarrerait vide.

Pourquoi une seule copie de MongoDB, alors que le backend en a deux ?
?
Le backend ne garde aucune donnée, on peut le multiplier. Deux MongoDB séparés n'auraient **pas les mêmes données**.
Il faudrait un **replica set**, qui réplique les écritures et élit un nouveau primaire en cas de panne.

Comment savez-vous que vos sauvegardes fonctionnent ?
?
Je les ai **restaurées** : la sauvegarde de prod a été rechargée sur staging avec `mongorestore`. Les tweets de la prod y sont apparus avec leurs auteurs. Une sauvegarde jamais restaurée n'est pas une preuve.

Combien de données pouvez-vous perdre, au pire ?
?
Jusqu'à **24 heures** : la sauvegarde est quotidienne. C'est le **RPO**, la perte de données maximale acceptée.
Pour le réduire : sauvegarder plus souvent, ou répliquer la base. Les sauvegardes sont gardées 7 jours.

Après la restauration, plus aucun tweet ne s'affichait : que s'est-il passé ?
?
Les données étaient bien là. La restauration avait aussi remplacé les **comptes**, et mon navigateur gardait la session d'un compte disparu. Il fallait se **reconnecter**.

## Conteneurs

Source : https://docs.docker.com/build/building/multi-stage/

Pourquoi vos Dockerfiles ont-ils deux étapes ?
?
- **Étape 1** : une image Node complète, avec de quoi compiler `bcrypt`.
- **Étape 2** : une image `slim`, où je copie seulement le résultat.
L'image finale est plus petite et contient moins d'outils utiles à un attaquant.

Quelles bonnes pratiques avez-vous appliquées à vos images ?
?
- Utilisateur **non root**.
- Versions d'images précises, pas `latest`.
- **`HEALTHCHECK`** dans l'image.
- `.dockerignore`, donc aucun `.env` copié.
- Aucun secret dans un `ARG` : il resterait dans l'image.

Pourquoi une image de frontend par environnement, mais une seule pour le backend ?
?
- **Frontend** : Next.js grave l'adresse de l'API dans le JavaScript **au build**.
- **Backend** : il lit sa configuration **au démarrage**. L'image testée sur dev est donc exactement celle de la prod.
Une amélioration : remplacer l'adresse au démarrage du conteneur frontend.

Quelle différence entre votre `docker-compose.yml` et votre `docker-stack.yml` ?
?
- **Compose** : une seule machine, mon poste. Il **construit** les images.
- **Stack** : un cluster Swarm. Il **télécharge** les images du registre et ajoute copies, mises à jour progressives et secrets.
Swarm ignore `build` et `depends_on`.

Comment le backend trouve-t-il la base de données ?
?
Par le **nom du service**, `mongo`, que le DNS interne de Docker traduit en adresse sur le réseau privé. Aucune IP n'est écrite dans la configuration.

## Pipeline

Source : https://docs.gitlab.com/ci/yaml/

Quelles sont les étapes de votre pipeline ?
?
`test → build → push → deploy → verify`
Une étape ne démarre que si la précédente a réussi. Une seule recette sert aux trois environnements : la **branche** choisit le serveur, les ports et le nombre de copies.

Pourquoi la mise en production demande-t-elle un clic ?
?
Pour garder une **décision humaine** après la validation sur staging (`when: manual`). C'est de la **livraison continue** (*continuous delivery*). Sans le clic, ce serait du **déploiement continu** (*continuous deployment*).

Comment savez-vous quelle version tourne en production ?
?
Chaque image porte le **SHA du commit**. Les fusions en *fast-forward* gardent le même SHA de `dev` à `prod`. Après le déploiement, la pipeline vérifie que le service tourne bien avec cette version.

Swarm est revenu tout seul à l'ancienne version : votre pipeline est-elle verte ?
?
**Non, elle doit être rouge.** Après le déploiement, elle relit l'image du service et cherche notre SHA. S'il n'y est pas, la tâche échoue. Sans ce contrôle, elle annoncerait un succès alors que l'ancienne version tourne.

Comment revenez-vous à une version précédente ?
?
Je relance la tâche `deploy` d'une **ancienne pipeline** : son image est encore dans le registre, rien n'est à reconstruire. Et si une version ne démarre pas, Swarm revient en arrière tout seul.

Pourquoi avoir votre propre runner plutôt que ceux de GitLab ?
?
C'était demandé, et cela a trois avantages : il est dans le **même réseau privé** que les serveurs, il garde un **cache** (pipeline passée de 5 min 59 à 2 min 51), et seule son adresse est autorisée à déployer.

Votre pipeline a déjà échoué sans bug dans votre code : racontez.
?
**Docker Hub** répondait une erreur 502 : le runner ne pouvait plus télécharger ses images. J'ai lu le journal de la tâche, puis réglé le runner pour réutiliser **l'image déjà présente** en cas d'échec.

## Mesures

Source : https://www.artillery.io/docs/reference/extensions/ensure

Quels seuils de performance avez-vous fixés, et que se passe-t-il s'ils sont dépassés ?
?
- **p95 sous 500 ms** : 95 % des réponses arrivent plus vite.
- **Moins de 1 % d'erreurs.**
Au-delà, Artillery fait **échouer la pipeline** de staging.

Pourquoi regarder le p95 plutôt que la moyenne ?
?
La moyenne **cache les requêtes lentes** : quelques réponses de 5 s disparaissent parmi beaucoup de rapides. Le p95 montre ce que vivent les utilisateurs les moins bien servis.

Que mesure exactement votre route `/health` ?
?
Que l'API répond **et** que la base est connectée : 200 si tout va bien, **503** sinon.
Elle dit si le service marche, pas s'il est rapide. Pour cela, il faudrait des métriques.

Quelles statistiques mettriez-vous en place sur ce projet ?
?
Les **quatre signaux d'or**, appliqués à l'API :
- **latence** : p95 par route ;
- **trafic** : requêtes par seconde ;
- **erreurs** : part de réponses 5xx ;
- **saturation** : mémoire (backend limité à 256 Mo) et disque.

## Supervision et pannes

Source : https://prometheus.io/docs/introduction/overview/

Comment supervisez-vous votre production ?
?
**Honnêtement, c'est incomplet.** J'ai des contrôles de santé, le redémarrage automatique par Swarm et une vérification après chaque déploiement.
Il manque un **historique** et des **alertes** : j'ajouterais Prometheus, Grafana, et une sonde externe sur `/health`.

Quelles alertes créeriez-vous en premier ?
?
1. **Site injoignable** depuis l'extérieur.
2. **Trop d'erreurs 5xx** pendant 5 minutes.
3. **Disque presque plein**.
4. **Sauvegarde absente** depuis plus de 24 h.
Chacune demande une action : une alerte que personne ne traite finit ignorée.

Un utilisateur dit que le site ne répond plus : que faites-vous ?
?
1. **Constater** : la page et `/health`, depuis l'extérieur.
2. **Cluster** : `docker node ls`, puis `docker service ls`.
3. **Service** : `docker service ps` et `docker service logs`.
4. **Machine** : disque, mémoire, pare-feu.
5. **Rétablir d'abord**, par un retour à la version précédente si besoin, puis chercher la cause.

Quel problème une supervision vous aurait-elle signalé plus tôt ?
?
Le **disque du runner à 95 %** : les images de Cypress, Artillery et SonarCloud pesaient presque 9 Go. Une alerte à 80 % aurait laissé le temps d'agir avant une pipeline bloquée.

Que se passe-t-il pour le site si MongoDB s'arrête ?
?
`/health` passe à **503**, et Swarm relance le backend, sans effet tant que la base est absente. Swarm relance aussi MongoDB, sur la même machine, avec son volume. En attendant, le site ne peut ni lire ni écrire de tweet.

## En anglais

Source : https://docs.docker.com/engine/swarm/key-concepts/

Présente ton projet en anglais, en trois phrases.
?
*I deployed a Twitter clone to AWS with Docker Swarm. A GitLab pipeline tests, builds, deploys and checks every commit. Production needs a manual approval, and a broken release is rolled back automatically.*

Explique en anglais pourquoi tu as choisi Docker Swarm.
?
*I chose Docker Swarm because the project has only three small services. It is built into Docker, it uses less memory than Kubernetes, and it still gives me rolling updates and self-healing.*

Raconte en anglais un problème que tu as résolu.
?
*The backend took ten seconds to stop. Node was running as process number one and ignored the stop signal. I added an init process, and it now stops in less than one second.*

Explique en anglais la principale limite de ton projet.
?
*The main limitation is the single point of failure. The database runs on one server only. If that server goes down, the whole site goes down.*

## Projet professionnel

Source : https://www.francecompetences.fr/

Pourquoi le DevOps, alors que vous êtes administrateur système ?
?
**Un plan, à dire avec tes mots :**
- **D'où je viens** : support, mises à jour et maintenance d'un parc de machines.
- **Ce qui manquait** : automatiser, tester et tracer ces changements.
- **Un exemple vécu** : une tâche répétitive que j'ai automatisée.

Qu'est-ce que votre expérience de sysadmin vous apporte pour ce métier ?
?
**Un plan, à dire avec tes mots :**
- **Le diagnostic** : lire un journal, isoler une panne.
- **La production** : savoir ce que coûte une coupure.
- **La prudence** : simuler avant de modifier.
Appuie chaque point sur un cas réel, sans nommer de client.

Que ferez-vous dans l'année qui suit le titre ?
?
**Un plan, à dire avec tes mots :**
- **Le poste visé**, et dans quel type d'équipe.
- **Ce que tu appliqueras tout de suite** dans ton travail.
- **La compétence à renforcer** : Terraform, Kubernetes ou la supervision, par exemple.

Comment vous tenez-vous à jour dans ce métier ?
?
**Un plan, à dire avec tes mots :**
- **La pratique** : des projets personnels publiés, testés et documentés.
- **La veille** : les documentations officielles et quelques sources suivies régulièrement.
- **La mémoire** : des notes et des révisions espacées, avec une app que j'ai mise en ligne.
