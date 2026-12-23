---
title: Anglais professionnel (CP 11)
date: 2026-12-23
---

# Anglais professionnel

Compétence 11 du titre RNCP 6 : échanger sur des réseaux professionnels, éventuellement en anglais.
Convention : l'anglais est en *italique*, c'est ce que lit le bouton « Écouter ».

## Lire une documentation

Source : https://datatracker.ietf.org/doc/html/rfc2119

Dans une norme ou une doc, que veut dire *MUST* ?
?
C'est obligatoire

Dans une norme ou une doc, que veut dire *MUST NOT* ?
?
C'est interdit

Dans une norme ou une doc, que veut dire *SHOULD* ?
?
C'est recommandé, sauf bonne raison

Dans une norme ou une doc, que veut dire *MAY* ?
?
C'est facultatif

Que veut dire *This option is deprecated* ?
?
L'option marche encore, mais elle est déconseillée et sera retirée

Que veut dire *This is a breaking change* ?
?
La mise à jour casse la compatibilité avec l'existant

Que veut dire *Requires elevated privileges* ?
?
Il faut les droits administrateur

Que veut dire *This feature is enabled by default* ?
?
La fonction est active sans rien configurer

## Étude de document

Source : https://developers.google.com/tech-writing/one

*Backups run every night at 2 a.m. and are kept for 30 days. Older backups are deleted automatically unless they are tagged `keep`.*
*How can you prevent an old backup from being deleted?*
?
*By tagging it `keep`. Otherwise, it is deleted after 30 days.*
À retenir : *unless* = « sauf si », *otherwise* = « sinon ».

*The service failed to start because port 8080 was already in use. Stopping the old container fixed the issue.*
*What caused the failure, and how was it solved?*
?
*The port was already used by another container. The team stopped that container, and the service could start.*
À retenir : *already in use* = « déjà utilisé ».

*Although the new cluster is more expensive, it reduces deployment time from 20 minutes to 4 minutes.*
*What are the drawback and the benefit of the new cluster?*
?
*The drawback is its cost. The benefit is that deployments are five times faster.*
À retenir : *although* = « bien que », *drawback* = « inconvénient ».

*Secrets must not be stored in the repository. They should be injected at runtime through environment variables.*
*Where should secrets come from, according to this document?*
?
*According to the document, secrets should come from environment variables, provided when the application runs. They must never be stored in the repository.*
À retenir : *according to* = « d'après », *at runtime* = « à l'exécution ».

*Traffic is shifted gradually to the new version. If the error rate rises above 1%, the rollout is stopped and rolled back.*
*What happens if too many errors occur?*
?
*If the error rate is higher than 1%, the deployment stops and the previous version is restored.*
À retenir : *to roll back* = « revenir à la version d'avant ».

*Autoscaling adds instances when CPU usage stays above 70% for five minutes. It never removes the last two instances.*
*Why are at least two instances kept running?*
?
*Probably to keep the service available if one instance fails. The document does not say it explicitly.*
Astuce : si la réponse n'est pas écrite, dis-le, avec *probably* ou *the document does not say*.

Comment reformuler au lieu de recopier le texte ? Donne trois débuts de phrase.
?
*According to the document, …*
*The author explains that …*
*This means that …*

## Mots de liaison et faux amis

Source : https://dictionary.cambridge.org/dictionary/english-french/

Que veut dire *actually* ?
?
En fait, en réalité

Que veut dire *currently* ?
?
Actuellement

Que veut dire *eventually* ?
?
Finalement, au bout d'un moment

Que veut dire *however* ?
?
Cependant

Que veut dire *therefore* ?
?
Donc, par conséquent

Que veut dire *whereas* ?
?
Alors que (pour opposer deux choses)

Que veut dire *unless* ?
?
Sauf si, à moins que

*library* ou *bookstore* : lequel pour une bibliothèque de code ?
?
*library*. *A bookstore* est une librairie, où l'on achète des livres.

Comment dire « exécuter un script » : *to run* ou *to execute* ?
?
Les deux sont justes, *to run a script* est le plus courant. Pour lancer un service : *to start a service*.

## Demander de l'aide sur un forum

Source : https://stackoverflow.com/help/how-to-ask

Que doit contenir une bonne question sur un forum technique ?
?
Un **titre précis**, le **but**, le **code minimal** qui reproduit le problème, le **message d'erreur exact**, ce que tu as **déjà essayé** et tes versions. Une fois résolu, on revient donner la solution.

Que veut dire *minimal reproducible example* ?
?
Le plus petit code qui reproduit le problème

Améliore ce titre : *Docker doesn't work, please help!!!*
?
*Docker container exits with code 137 when building a Node.js image*
Un bon titre donne l'outil, l'erreur exacte et le contexte.

Écris en anglais : « J'essaie de déployer mon application, mais j'obtiens l'erreur suivante. »
?
*I am trying to deploy my application, but I get the following error.*

Écris en anglais : « J'ai déjà essayé de redémarrer le service, sans succès. »
?
*I have already tried restarting the service, but it did not work.*
Attention : *try* + verbe en *-ing* quand on teste une solution.

Écris en anglais : « Est-ce que quelqu'un a déjà rencontré ce problème ? »
?
*Has anyone run into this issue before?*

Écris en anglais : « Merci, ta solution a marché. Le problème venait des droits du fichier. »
?
*Thank you, your solution worked. The problem was caused by the file permissions.*

Que faut-il retirer avant de publier un log ou une configuration sur un forum ?
?
Mots de passe, jetons, clés, adresses IP publiques, noms de clients et de machines. On remplace par des valeurs neutres : *example.com*, *REDACTED*. Un secret déjà publié doit être **changé**, pas seulement effacé.

## Tickets, commits et revues de code

Source : https://google.github.io/eng-practices/review/reviewer/comments.html

Dans une revue de code, que veut dire *LGTM* ?
?
*Looks good to me* : c'est approuvé

Dans une revue de code, que veut dire *nit* ?
?
Un détail, pas bloquant

Dans une revue de code, que veut dire *WIP* ?
?
*Work in progress* : pas encore terminé

Dans une discussion, que veut dire *TL;DR* ?
?
*Too long; didn't read* : le résumé en une phrase

Quelle forme prend le verbe au début d'un message de commit en anglais ?
?
L'**impératif** : *Add health check*, et non *Added* ou *Adds*. Le message complète la phrase « *If applied, this commit will…* ».

Quelles sont les trois parties d'un bon rapport de bug en anglais ?
?
*Steps to reproduce* : les étapes. *Expected behavior* : ce qui devrait se passer. *Actual behavior* : ce qui se passe vraiment. On ajoute la version et l'environnement.

Propose poliment un changement dans une revue : « Tu pourrais utiliser une variable ici ? »
?
*Could we use a variable here? It would make the script easier to reuse.*
On parle du **code**, pas de la personne, et on explique pourquoi.

## Communiquer pendant un incident

Source : https://www.atlassian.com/incident-management/incident-communication

Que veut dire *outage* ?
?
Une panne, une interruption de service

Que veut dire *workaround* ?
?
Une solution de contournement

Que veut dire *root cause* ?
?
La cause profonde

Que veut dire *downtime* ?
?
Le temps d'indisponibilité

Écris le premier message d'une page de statut : site lent, équipe au travail.
?
*We are currently investigating slow response times on our website. Some users may experience delays. Next update in 30 minutes.*
Impact, action en cours et **heure du prochain message**.

Écris le message de fin d'incident : cause trouvée, service rétabli.
?
*This incident has been resolved. The issue was caused by a faulty deployment, which we rolled back at 10:40. We apologize for the inconvenience.*

## Se présenter et échanger

Source : https://opensource.guide/how-to-contribute/

Présente-toi en trois phrases en anglais : métier actuel, formation, objectif.
?
*I work as a system administrator and support a large fleet of machines. I am currently training to become a DevOps engineer. I enjoy automating repetitive tasks with Bash and Python.*

Écris une demande de contact professionnelle en anglais, courte et personnalisée.
?
*Hi Sam, I read your article about Kubernetes monitoring and found it very useful. I am moving from system administration to DevOps, and I would love to follow your work.*
Une raison précise vaut mieux qu'un message type.

Comment dire en anglais que tu n'as pas compris une question du jury ?
?
*Sorry, could you rephrase the question, please?*
Pour gagner du temps : *Let me think about it for a moment.*

Comment dire honnêtement en anglais que tu ne connais pas un outil ?
?
*I have not used it yet, but I have worked with a similar tool.*
Puis cite l'outil proche et ce que tu en as fait.

Pourquoi éviter d'écrire seulement *Hello* à un collègue dans une messagerie ?
?
Il attend la suite sans pouvoir t'aider. Mets la question dans le **même message** : *Hi! Do you know why the staging pipeline is failing? Here is the log.*

Cite trois endroits où échanger entre professionnels du DevOps.
?
**Stack Overflow** ou **Server Fault** pour une question précise, **GitHub** (*issues*, *discussions*) pour un projet, **LinkedIn**, Slack ou Discord de communautés pour la veille et le réseau.

Comment vérifier une réponse trouvée sur un forum avant de l'appliquer ?
?
Regarder sa **date** et la version concernée, la comparer à la **doc officielle**, comprendre **chaque option** de la commande, puis l'essayer sur une machine de test. Jamais de copier-coller direct en production.
