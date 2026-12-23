---
title: Flashcards Solution de supervision (CP 10)
date: 2026-12-23
---

# Flashcards Solution de supervision

Compétence 10 du titre RNCP 6 : exploiter une solution de supervision.

## Prometheus au quotidien

Source : https://prometheus.io/docs/introduction/overview/

Comment Prometheus récupère-t-il les métriques ?
?
En mode **pull** : il va lui-même lire en HTTP la page `/metrics` de chaque cible, à intervalle régulier (*scrape*). Il les stocke ensuite dans sa base de séries temporelles.

Quel est l'intervalle de collecte par défaut de Prometheus (`scrape_interval`) ?
?
1 minute

Combien de temps Prometheus garde-t-il les données par défaut ?
?
15 jours

Quelle métrique vaut 1 si Prometheus joint la cible, et 0 sinon ?
?
`up`

Qu'est-ce qu'un exporter ? Donne deux exemples.
?
Un petit programme qui **traduit** l'état d'un système en métriques Prometheus. **Node Exporter** : processeur, mémoire, disque d'un serveur Linux. **Blackbox Exporter** : teste une URL ou un port de l'extérieur.

Quand utiliser la Pushgateway ?
?
Seulement pour un **traitement ponctuel** (job batch) terminé avant que Prometheus passe le lire. Pour un service normal, non : on perd la métrique `up`, et les anciennes valeurs y restent pour toujours.

Tape la commande qui vérifie le fichier `prometheus.yml` avant de recharger Prometheus.
?
`promtool check config prometheus.yml`

Le stockage local de Prometheus suffit-il pour garder des années de données en haute disponibilité ?
?
**Non** : il n'est ni répliqué ni réparti sur plusieurs machines. On envoie alors les données vers un stockage distant (*remote write*), comme Mimir ou Thanos.

## Les ports à connaître

Source : https://prometheus.io/docs/introduction/first_steps/

Quel est le port par défaut de Prometheus ?
?
9090

Quel est le port par défaut de Node Exporter ?
?
9100

Quel est le port par défaut d'Alertmanager ?
?
9093

Quel est le port par défaut de Grafana ?
?
3000

Quel est le port par défaut de l'agent Zabbix ?
?
10050

Faut-il ouvrir ces ports sur Internet ?
?
**Non.** Prometheus et Node Exporter n'ont **aucune authentification par défaut** et décrivent toute ton infrastructure. On les garde sur le réseau privé, et on publie au besoin Grafana derrière un reverse proxy en HTTPS.

## Alerter

Source : https://prometheus.io/docs/alerting/latest/alertmanager/

Qui fait quoi entre Prometheus et Alertmanager ?
?
**Prometheus** évalue les règles et déclenche les alertes. **Alertmanager** les reçoit, les regroupe, enlève les doublons et les envoie au bon endroit (e-mail, Slack, astreinte).

Quelle fonction d'Alertmanager réunit 50 alertes semblables en une seule notification ?
?
Le regroupement (grouping)

Quelle fonction d'Alertmanager masque une alerte parce qu'une autre, plus grave, est déjà active ?
?
L'inhibition

Quelle fonction d'Alertmanager coupe des alertes pendant une maintenance prévue ?
?
Le silence

À quoi sert `for: 5m` dans une règle d'alerte Prometheus ?
?
La condition doit rester vraie **5 minutes de suite** avant l'envoi. Entre-temps, l'alerte est en attente (`pending`), puis elle passe à `firing`. On évite ainsi d'alerter sur un pic passager.

Dans une règle d'alerte, à quoi servent `labels` et `annotations` ?
?
**labels** : trier et router l'alerte (`severity: critical`, `team: web`). **annotations** : aider l'humain qui la reçoit (résumé, description, lien vers la procédure).

Qu'est-ce qu'une bonne alerte ?
?
Elle est **urgente**, demande une **action** humaine et signale un **symptôme** ressenti par l'utilisateur (« 5 % d'erreurs »), pas seulement une cause possible (« processeur à 90 % »). Elle donne un lien vers la procédure.

Qu'est-ce que la fatigue d'alerte, et comment l'éviter ?
?
À force d'alertes inutiles, plus personne ne les lit, et la vraie panne passe inaperçue. On supprime celles qui ne demandent aucune action, on règle les seuils et les durées, et on regroupe.

Comment être prévenu **avant** qu'un disque soit plein ?
?
Alerter sur la **tendance** plutôt que sur un seuil fixe :
```
predict_linear(node_filesystem_avail_bytes[6h], 24 * 3600) < 0
```
L'alerte part si, au rythme des 6 dernières heures, le disque sera plein dans 24 heures.

Et si c'est Prometheus lui-même qui tombe, qui prévient ?
?
Personne, si rien n'est prévu. On crée une alerte **toujours active** (*watchdog*, ou *dead man's switch*) envoyée à un service extérieur : c'est son **absence** qui donne l'alarme.

## Grafana et Loki

Source : https://grafana.com/docs/loki/latest/get-started/overview/

Grafana stocke-t-il les métriques ?
?
**Non** : il interroge des **sources de données** (Prometheus, Loki, CloudWatch, PostgreSQL…) et affiche le résultat. Sa propre base ne garde que les tableaux de bord, les utilisateurs et les réglages.

Quel langage sert à interroger Loki ?
?
LogQL

Quel langage sert à interroger Prometheus ?
?
PromQL

Pourquoi Loki coûte-t-il moins cher à stocker qu'Elasticsearch ?
?
Il **n'indexe pas le contenu** des logs, seulement leurs **labels** (application, environnement). L'index reste petit. En échange, il faut bien choisir ses labels, puis filtrer le texte.

Écris la requête LogQL des lignes contenant `error` pour l'application `api`.
?
`{app="api"} |= "error"` : le label choisit le flux de logs, puis `|=` garde les lignes qui contiennent le texte.

Comment versionner les tableaux de bord Grafana avec Git ?
?
Par le **provisioning** : sources de données en YAML et tableaux de bord en JSON, lus par Grafana au démarrage. On peut ainsi recréer la même supervision partout, sans clics.

Que mettre en haut d'un tableau de bord de service ?
?
Ce que ressent l'utilisateur : **taux d'erreurs, latence p95, trafic**, et l'état du SLO. Le détail technique (processeur, mémoire, base) vient plus bas : on lit du symptôme vers la cause.

## Zabbix et supervision d'un parc

Source : https://www.zabbix.com/documentation/current/en/manual

Dans Zabbix, comment s'appelle une donnée collectée, comme l'espace disque libre ?
?
Un élément (item)

Dans Zabbix, comment s'appelle la condition qui ouvre un problème ?
?
Un déclencheur (trigger)

Dans Zabbix, comment s'appelle l'ensemble réutilisable qu'on applique à plusieurs machines ?
?
Un modèle (template)

Agent Zabbix passif ou actif : quelle différence ?
?
**Passif** : le serveur interroge l'agent, sur le port 10050. **Actif** : l'agent envoie lui-même ses données au serveur, sur le port 10051. L'actif convient aux machines derrière une box ou un modem, qu'on ne peut pas joindre de l'extérieur.

Zabbix ou Prometheus : lequel choisir ?
?
**Zabbix** : parc de serveurs, postes et équipements réseau (SNMP), tout-en-un avec interface et alertes. **Prometheus** : conteneurs et Kubernetes, cibles qui changent sans arrêt grâce à la découverte de services. Les deux peuvent cohabiter.

## Réagir à un incident

Source : https://sre.google/sre-book/managing-incidents/

Une alerte « site lent » arrive : quelles sont tes premières étapes ?
?
1. **Confirmer** l'impact pour l'utilisateur. 2. **Prévenir** l'équipe. 3. Regarder les 4 signaux et **ce qui a changé** (déploiement, configuration). 4. **Rétablir** d'abord, par un retour arrière par exemple. 5. Chercher la cause ensuite.

Tape la commande qui suit en direct les logs du service systemd `nginx`.
?
`journalctl -u nginx -f`

Tape la commande qui affiche l'espace disque de chaque partition, en unités lisibles.
?
`df -h`

La charge (load average) vaut 8 : est-ce grave ?
?
Ça dépend du **nombre de cœurs** (`nproc`). Sur 8 cœurs, la machine est juste occupée ; sur 2 cœurs, des processus attendent. Sous Linux, la charge compte aussi les processus bloqués sur le disque.

Qu'est-ce qu'un post-mortem sans reproche (blameless) ?
?
Un compte rendu écrit après l'incident : chronologie, impact, causes, **actions** à mener. On cherche ce qui a permis l'erreur dans le système, pas un coupable, sinon plus personne n'ose signaler les problèmes.

Que mesurent le MTTD et le MTTR ?
?
**MTTD** : temps moyen pour **détecter** un incident. **MTTR** : temps moyen pour **rétablir** le service. Une bonne supervision réduit surtout le premier, et une bonne procédure le second.
