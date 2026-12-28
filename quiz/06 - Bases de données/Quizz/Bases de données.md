---
title: Flashcards Bases de données (CP 6)
date: 2026-12-28
---

# Flashcards Bases de données

Compétence 6 du titre RNCP 6 : gérer le stockage des données. D'après les notes du module 06.

## Les familles de bases

Quelles sont les trois familles de bases vues en formation, avec un exemple de chaque ?
?
**Relationnelle** (tables et SQL) : PostgreSQL, MariaDB. **Documents** (JSON) : MongoDB. **Clé/valeur en mémoire** : Redis.

Que veut dire CRUD, et quelle commande SQL correspond à chaque lettre ?
?
**Create** : `INSERT`. **Read** : `SELECT`. **Update** : `UPDATE`. **Delete** : `DELETE`.

Dans une table, que représentent une colonne et une ligne ?
?
Une **colonne** est un attribut, avec un type de données. Une **ligne** est un enregistrement : une valeur pour chaque colonne.

Dans MongoDB, quel est l'équivalent d'une table, et celui d'une ligne ?
?
Une collection pour la table, un document pour la ligne

Quand choisir une base relationnelle plutôt qu'une base de documents ?
?
Relationnelle : des données liées entre elles, avec un schéma stable et des règles à faire respecter. Documents : des données dont la forme varie d'un enregistrement à l'autre, sans schéma figé.

Pour quel usage choisir Redis plutôt que PostgreSQL ?
?
Pour des données simples lues très souvent (cache, sessions) : tout est **en mémoire**, sous forme de clés et de valeurs, sans tables ni SQL.

Quelles sont les étapes communes à la mise en place de tout SGBD ?
?
Installer le serveur, se connecter en admin, créer un utilisateur et une base, donner les droits, se reconnecter avec cet utilisateur, manipuler les données, sauvegarder. Seule la syntaxe change d'un moteur à l'autre.

## PostgreSQL : accès et droits

Tape la commande qui ouvre `psql` avec le super-utilisateur système de PostgreSQL.
?
`sudo -u postgres psql`

Pourquoi `sudo -u postgres psql` ne demande-t-il pas de mot de passe PostgreSQL ?
?
C'est l'authentification **peer** : PostgreSQL fait confiance au système, à condition que l'utilisateur Linux porte le même nom que le rôle demandé.

Pourquoi ajouter `-h 127.0.0.1` pour se connecter avec le rôle `developer` ?
?
Sans cette option, `psql` passe par le socket Unix et l'authentification *peer* échoue : aucun utilisateur Linux ne s'appelle `developer`. L'option force une connexion TCP, avec mot de passe.

Tape la requête SQL qui crée la base `mydb`.
?
`CREATE DATABASE mydb;`

Que fait `ALTER DATABASE mydb OWNER TO developer;` ?
?
Le rôle `developer` devient propriétaire de la base `mydb`

Pourquoi donner à l'application son propre utilisateur, et pas `postgres` ?
?
C'est le **moindre privilège** : si l'application est attaquée, l'attaquant n'atteint que sa base. Avec `postgres`, il contrôlerait tout le serveur.

Dans `psql`, quelle commande liste seulement les tables ?
?
`\dt`

Dans `psql`, comment passer à la base `logs` ?
?
`\c logs`

## Requêtes SQL

Tape la requête qui affiche toutes les colonnes de la table `users`.
?
`SELECT * FROM users;`

Comment afficher les utilisateurs dont le rôle est `admin` ou `moderator` ?
?
Avec `SELECT * FROM users WHERE role = 'admin' OR role = 'moderator';`. On peut aussi écrire `role IN ('admin', 'moderator')`.

Que se passe-t-il avec `UPDATE users SET role = 'admin';` ?
?
Tous les utilisateurs deviennent admin : il manque le `WHERE`

Comment vérifier une suppression avant de lancer le `DELETE` ?
?
Lancer d'abord un `SELECT` avec le **même** `WHERE` : on voit exactement les lignes qui seront supprimées.

Tape la requête qui compte les lignes de la table `users`.
?
`SELECT COUNT(*) FROM users;`

Que cible la condition `email LIKE '%@exemple.fr'` ?
?
Tous les emails qui finissent par `@exemple.fr` : le `%` remplace n'importe quelle suite de caractères.

À quoi sert une clé primaire (`PRIMARY KEY`) ?
?
À identifier chaque ligne : sa valeur est unique et jamais vide

Que se passe-t-il si `psql` répond `DELETE 0` ?
?
La requête est valable, mais aucune ligne ne correspondait

## Aller plus loin en SQL

Source : https://www.postgresql.org/docs/current/tutorial-advanced.html

À quoi sert une jointure (`JOIN`) ?
?
À réunir les lignes de deux tables qui ont une valeur en commun, par exemple les commandes et leur client avec `commandes.client_id = clients.id`.

Qu'est-ce qu'une clé étrangère (`FOREIGN KEY`) ?
?
Une colonne qui désigne une ligne d'une autre table. La base refuse une valeur qui n'existe pas dans cette autre table : les liens restent cohérents.

À quoi sert une transaction ?
?
À grouper plusieurs requêtes : soit toutes sont appliquées (`COMMIT`), soit aucune (`ROLLBACK`). Exemple : débiter un compte et créditer l'autre.

Quel est l'intérêt d'un index, et son coût ?
?
Il accélère les recherches sur une colonne. En échange, il prend de la place et ralentit un peu les écritures, car il faut le tenir à jour.

## Sauvegarder et restaurer

Quelle commande sauvegarde une base PostgreSQL, et laquelle rejoue le fichier SQL obtenu ?
?
`pg_dump` fabrique le fichier (sauvegarde), `psql -f` le rejoue (restauration). Les deux se lancent dans le terminal Linux, pas dans l'invite `psql`.

Que faut-il créer avant de restaurer un dump SQL de la base `mydb` avec `psql -d mydb -f dump.sql` ?
?
La base de destination, avec ses droits

Que contient un `pg_dump` au format `--format=p` ?
?
Du SQL en texte lisible (*plain*) : la structure des tables et leurs données.

Quel outil exporte une collection MongoDB en JSON ?
?
`mongoexport`

Quel est l'outil de sauvegarde de MariaDB ?
?
`mariadb-dump`, dont l'ancien nom `mysqldump` reste très courant

Où Redis enregistre-t-il sa sauvegarde sous Debian, et comment la forcer ?
?
Dans `/var/lib/redis/dump.rdb`. La commande `redis-cli save` force l'enregistrement tout de suite.

Comment savoir si une sauvegarde est vraiment utilisable ?
?
En la **restaurant** régulièrement dans une base de test, puis en vérifiant les données. Une sauvegarde jamais restaurée n'est pas une garantie.

Pourquoi ne pas garder les sauvegardes sur le serveur de la base ?
?
Si le serveur ou son disque est perdu, la base et ses sauvegardes disparaissent ensemble. Il faut une copie **ailleurs**.

## Importer un fichier CSV

Que fait l'option `HEADER` de `\copy … CSV HEADER` ?
?
Elle ignore la première ligne, celle des noms de colonnes

`sudo -u postgres psql` ne trouve pas un CSV placé dans ton dossier personnel : pourquoi, et que faire ?
?
L'utilisateur `postgres` n'a pas le droit de lire ton dossier personnel. Copie le fichier dans `/tmp`, ou envoie-le à `psql` par une redirection.

`psql` répond que la relation `users` n'existe pas, alors que tu viens de créer la table. Que vérifies-tu ?
?
La base courante, affichée dans l'invite (`mydb=>`) : la table a sans doute été créée dans une autre base.

## Surveiller la base

Quelle commande vérifie que PostgreSQL accepte les connexions ?
?
`pg_isready`

`pg_isready` renvoie le code de sortie 2. Que veut-il dire ?
?
Pas de réponse du serveur

Pourquoi écrire des chemins absolus dans une ligne cron ?
?
Cron ne connaît ni ton dossier courant ni ton `PATH` habituel : un chemin relatif ne serait pas trouvé.

Que fait `>> cron.log 2>&1` à la fin d'une ligne cron ?
?
Il ajoute au fichier `cron.log` la sortie normale et les erreurs, sans effacer ce qu'il contient déjà.
