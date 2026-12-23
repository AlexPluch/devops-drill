---
title: Flashcards Statistiques de services (CP 9)
date: 2026-12-23
---

# Flashcards Statistiques de services

Compétence 9 du titre RNCP 6 : définir et mettre en place des statistiques de services.
Même format que les notes du coffre. Une ligne « Source : » vaut pour toute la section.

## Que mesurer ?

Source : https://sre.google/sre-book/monitoring-distributed-systems/

Quels sont les 4 signaux d'or (golden signals) de Google ?
?
**Latence**, **trafic**, **erreurs**, **saturation**. Si tu ne peux mesurer que quatre choses sur un service vu par des utilisateurs, mesure celles-là.

Quel signal d'or mesure le temps mis pour répondre à une requête ?
?
La latence

Quel signal d'or mesure la demande reçue, par exemple en requêtes par seconde ?
?
Le trafic

Quel signal d'or mesure à quel point une ressource est remplie ?
?
La saturation

Pourquoi séparer la latence des requêtes réussies de celle des requêtes en erreur ?
?
Une erreur 500 peut être renvoyée **très vite** : mélangée aux succès, elle fait baisser la latence et cache le problème. À l'inverse, une erreur **lente** est pire qu'une erreur rapide, il faut donc la suivre aussi.

Supervision « boîte blanche » ou « boîte noire » : quelle différence ?
?
**Boîte blanche** : on lit les données internes du système (métriques, logs). **Boîte noire** : on teste de l'extérieur, comme un utilisateur (la page répond-elle ?). La première aide à trouver la cause, la seconde confirme que l'utilisateur est touché.

Une réponse HTTP 200 peut-elle compter comme une erreur ?
?
**Oui** : si le contenu est faux, ou si elle arrive trop tard par rapport à l'engagement pris (par exemple plus d'une seconde).

Méthode RED ou méthode USE : laquelle pour quoi ?
?
**RED** (*Rate, Errors, Duration*) pour un **service** : débit, erreurs, durée. **USE** (*Utilization, Saturation, Errors*) pour une **ressource** : processeur, mémoire, disque, réseau.

## SLI, SLO, SLA

Source : https://sre.google/sre-book/service-level-objectives/

Comment s'appelle la mesure chiffrée du niveau de service, comme le % de requêtes réussies ?
?
Un SLI (indicateur)

Comment s'appelle la cible à tenir pour cette mesure, par exemple 99,9 % sur 30 jours ?
?
Un SLO (objectif)

Comment s'appelle le contrat avec le client, avec des conséquences s'il n'est pas tenu ?
?
Un SLA (accord)

Qu'est-ce qu'un budget d'erreur ?
?
**100 % − SLO** : la part d'échecs acceptée. Avec un SLO de 99,9 %, le budget est de 0,1 %, soit 1 000 erreurs pour 1 million de requêtes. S'il est épuisé, on donne la priorité à la stabilité plutôt qu'aux nouveautés.

Un SLO de disponibilité de 99,9 % autorise combien d'indisponibilité sur 30 jours ?
?
Environ 43 minutes

Un SLO de disponibilité de 99,99 % autorise combien d'indisponibilité sur 30 jours ?
?
Environ 4 minutes

Un SLO de disponibilité de 99,95 % autorise combien d'indisponibilité sur 30 jours ?
?
Environ 22 minutes

Un SLO de disponibilité de 99 % autorise combien d'indisponibilité sur 30 jours ?
?
Environ 7 heures

Pourquoi ne pas viser 100 % de disponibilité ?
?
Chaque « 9 » de plus coûte beaucoup plus cher et ralentit les livraisons, alors que l'utilisateur ne voit souvent pas la différence : son réseau ou son téléphone tombent plus souvent que ça.

Propose un SLI et un SLO pour une API.
?
**SLI** : part des requêtes qui réussissent en moins de 300 ms. **SLO** : 99 % des requêtes, mesuré sur 30 jours. Un bon objectif a donc une mesure, une cible et une **période**.

## Types de métriques Prometheus

Source : https://prometheus.io/docs/concepts/metric_types/

Quel type de métrique Prometheus ne fait que monter, ou revient à zéro au redémarrage ?
?
Un compteur (counter)

Quel type de métrique Prometheus monte et descend, comme la mémoire utilisée ?
?
Une jauge (gauge)

Quel type de métrique Prometheus range les mesures dans des intervalles (buckets) ?
?
Un histogramme (histogram)

Quel type de métrique Prometheus calcule ses quantiles côté application ?
?
Un résumé (summary)

Histogramme ou résumé (summary) : lequel pour un p95 sur plusieurs serveurs, et pourquoi ?
?
L'**histogramme** : les buckets de tous les serveurs s'additionnent, puis Prometheus calcule le p95 global. Les quantiles d'un **summary** sont déjà calculés par chaque instance, et faire la moyenne de plusieurs p95 n'a pas de sens.

Pourquoi regarder le p95 ou le p99 plutôt que la latence moyenne ?
?
La moyenne **cache les requêtes lentes**. Un p95 de 800 ms dit que 5 % des requêtes dépassent 800 ms : ce sont de vrais utilisateurs qui attendent.

Que veut dire la cardinalité d'une métrique, et quel est le piège ?
?
C'est le nombre de séries : **une par combinaison de labels**. Un label aux valeurs illimitées (identifiant d'utilisateur, e-mail) crée une série par valeur et fait exploser la mémoire et le stockage.

Quelles règles pour nommer une métrique Prometheus ?
?
Une **unité de base au pluriel** en suffixe (`_seconds`, `_bytes`), et `_total` pour un compteur. Exemple : `http_request_duration_seconds`, et non des millisecondes.

## PromQL

Source : https://prometheus.io/docs/prometheus/latest/querying/functions/

Quelle fonction PromQL donne l'augmentation moyenne par seconde d'un compteur ?
?
`rate()`

Quelle fonction PromQL calcule un p95 à partir des buckets d'un histogramme ?
?
`histogram_quantile()`

Quelle fonction PromQL prédit la valeur d'une jauge dans quelques heures ?
?
`predict_linear()`

Quelle fonction PromQL renvoie 1 quand une série n'existe pas ?
?
`absent()`

Pourquoi ne pas afficher directement un compteur comme `http_requests_total` ?
?
Il ne fait que grandir depuis le démarrage : sa valeur brute ne dit rien. On regarde sa **vitesse** avec `rate(http_requests_total[5m])`, qui gère aussi les remises à zéro.

Écris la requête du taux d'erreurs 5xx d'un service, en %.
?
On divise le débit des erreurs par le débit total :
```
100 * sum(rate(http_requests_total{status=~"5.."}[5m]))
    / sum(rate(http_requests_total[5m]))
```

Tape la requête PromQL qui donne le débit par seconde de `http_requests_total` sur 5 minutes, sans filtre.
?
`rate(http_requests_total[5m])`

À quoi sert une règle d'enregistrement (recording rule) ?
?
À **calculer d'avance** une requête lourde ou fréquente et à enregistrer le résultat comme une nouvelle série. Les tableaux de bord s'affichent alors bien plus vite.

## Logs et traces

Source : https://opentelemetry.io/docs/concepts/signals/

Quel signal répond à « combien ? » avec des nombres mesurés dans le temps ?
?
Les métriques

Quel signal enregistre des événements datés, ligne par ligne ?
?
Les logs

Quel signal montre le chemin d'une requête à travers plusieurs services ?
?
Les traces

Dans quel ordre utiliser métriques, traces et logs pour trouver une panne ?
?
Les **métriques** signalent le problème (les erreurs montent), les **traces** montrent quel service est en cause, les **logs** donnent le détail de l'erreur.

À quoi sert OpenTelemetry ?
?
C'est un **standard ouvert** pour produire et envoyer métriques, logs et traces. On instrumente l'application une fois, puis on choisit ou change d'outil (Prometheus, Grafana, Datadog…) sans réécrire le code.

Pourquoi écrire des logs structurés, en JSON par exemple ?
?
Chaque information a son **champ** (`level`, `status`, `duration`) : on filtre et on compte sans analyser du texte libre. Ne jamais y écrire de mot de passe, de jeton ou de donnée personnelle.
