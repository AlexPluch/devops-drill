---
title: Flashcards Gestion de projet et Agile
date: 2026-12-28
---

# Flashcards Gestion de projet et Agile

D'après les notes du module 09. Les cartes sur Jira lui-même sont dans le module CI-CD.

## L'esprit agile

Que veut dire « travailler en Agile » ?
?
Livrer par petites étapes, recueillir des retours tôt et adapter la suite, en collaborant de près avec le client.

Quelles sont les quatre valeurs du manifeste Agile ?
?
Les personnes et leurs échanges, un logiciel qui fonctionne, la collaboration avec le client, l'adaptation au changement. On les privilégie par rapport aux processus, à la documentation exhaustive, au contrat et au plan.

« Agile, c'est sans documentation ni plan. » Vrai ou faux ?
?
Faux : ils gardent de la valeur, mais ne passent pas en premier

Quelle est la différence entre le cycle en V et l'Agile pour la livraison ?
?
En V, on livre à la fin ; en Agile, on livre régulièrement

Quand le cycle en V reste-t-il adapté ?
?
Quand le besoin est stable et les contraintes fortes

Quelle est la différence entre Agile et DevOps ?
?
Agile aide à construire le bon produit ; DevOps aide à le livrer et à l'exploiter, en rapprochant développement et exploitation. Les deux se complètent.

## Scrum et Kanban

Quelle est la différence entre Agile et Scrum ?
?
Agile est un état d'esprit, Scrum est un cadre pour l'appliquer

Quelle est la principale différence de rythme entre Scrum et Kanban ?
?
Scrum avance par sprints de durée fixe, Kanban en flux continu

Quelle est la durée maximale d'un sprint ?
?
Un mois

Que fait le Product Owner ?
?
Il décide des priorités et porte la valeur du produit

Que fait le Scrum Master ?
?
Il aide l'équipe à bien appliquer Scrum et à lever les blocages

À quoi sert la mêlée quotidienne, et combien de temps dure-t-elle ?
?
À s'ajuster entre développeurs pour atteindre l'objectif du sprint, en 15 minutes au plus.

Quelle est la différence entre la revue de sprint et la rétrospective ?
?
La **revue** porte sur le produit : on montre le résultat et on recueille des retours. La **rétrospective** porte sur la façon de travailler de l'équipe.

Qu'est-ce qu'un backlog ?
?
La liste ordonnée de ce qui reste à faire

Pourquoi limiter le nombre de tickets en cours ?
?
Pour finir avant de commencer autre chose, et voir où le travail s'accumule.

Scrum ou Kanban pour une équipe de support ? Justifie.
?
Plutôt Kanban : les demandes arrivent en continu et ne se prévoient pas par sprint. On limite le nombre de tickets en cours.

## Le cycle DevOps

Qu'est-ce que le DevOps, en une phrase ?
?
Une façon de travailler qui rapproche développement et exploitation, pour livrer souvent et sûrement, grâce à l'automatisation et aux retours.

Cite dans l'ordre les huit phases du cycle DevOps.
?
Plan, Code, Build, Test, Release, Deploy, Operate, Monitor, puis on recommence avec ce qu'on a appris.

À quelle phase du cycle DevOps la sécurité intervient-elle ?
?
À toutes : on la prévoit dès le départ

Après un incident, que cherche-t-on dans la culture DevOps ?
?
La cause, pas un coupable

## Écrire un bon ticket

Quelle est la différence entre une epic et une story ?
?
Une epic est un grand objectif, découpé en stories, chacune un besoin précis

Quelle est la forme d'une user story ?
?
« En tant que… (qui), je veux… (quoi), afin de… (pourquoi). » Exemple : en tant que client, je veux réinitialiser mon mot de passe, afin de retrouver mon compte.

À quoi servent les critères d'acceptation ?
?
À savoir, sans discussion, quand le ticket est terminé

Que contient un bon ticket de bug ?
?
Les étapes pour le reproduire, le résultat attendu, le résultat obtenu, l'environnement, et un journal ou une capture sans donnée sensible.

Quelle est la différence entre la gravité et la priorité d'un ticket ?
?
La gravité mesure l'impact, la priorité donne l'ordre de traitement

Donne un exemple de ticket peu grave mais prioritaire.
?
Une faute dans le nom du client, juste avant une démonstration : l'impact est faible, mais il faut la corriger tout de suite.

Tout est urgent. Comment choisis-tu ?
?
Je compare l'impact et l'échéance de chaque demande, puis je fais valider l'ordre par la personne qui décide des priorités. J'annonce aussi ce qui attendra.

Quelle est la différence entre un incident et un problème ?
?
Incident : rétablir le service. Problème : supprimer la cause

## Relier le code aux tickets

Quel est l'intérêt de citer la clé d'un ticket dans ses commits ?
?
On retrouve plus tard pourquoi une ligne a changé : le ticket donne le besoin, le commit donne la modification.

Quelle est la différence entre `Closes #12` et `Closes JMG-1` dans GitLab ?
?
`Closes #12` ferme le ticket 12 du projet GitLab. `Closes JMG-1` ferme un ticket **Jira**, si l'intégration et la transition des tickets sont activées.

Écris le filtre JQL des tickets de priorité maximale, les plus récents d'abord.
?
`priority = Highest ORDER BY created DESC`

Dans GitLab, à quoi sert un milestone ?
?
À regrouper des tickets autour d'une même échéance

## Mesurer le travail

Quelles sont les quatre mesures DORA vues en cours ?
?
La **fréquence de déploiement**, le **délai de mise en production**, le **taux d'échec des changements** et le **temps de rétablissement**.

Que mesure le délai de mise en production (DORA) ?
?
Le temps entre le commit et la production

À quoi ne faut-il pas utiliser les mesures DORA ?
?
À noter des personnes : elles comparent une équipe à elle-même

Qu'est-ce que la vélocité, et quelle est sa limite ?
?
La quantité de travail terminée par sprint. Elle aide une équipe à prévoir, mais ne permet pas de comparer deux équipes.
