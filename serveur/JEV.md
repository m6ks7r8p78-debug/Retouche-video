# Intégration Jev — RetoucheProAI

## Rôle

Jev est un évaluateur de décisions structurées, pas un moteur de restauration ni un modèle génératif.
Dans RetoucheProAI, il ne sert qu'à classer des mesures techniques déjà calculées localement :
gain de détails, métriques LPIPS, scintillement, dimensions, nombre d'images et durée de traitement.

Il ne reçoit jamais de photo, de vidéo, de son, de nom de fichier, de texte libre ni d'identifiant utilisateur.
Il ne peut ni modifier le moteur Rafale, ni changer un profil, ni lancer un export, ni déployer du code.
Toute conclusion reste consultative et doit être vérifiée par une personne.

## Route privée

- POST /jev/evaluer
- En-tête : Authorization: Bearer <JEV_API_KEY>
- Corps : { "metrics": { "detailGain": 0.12, "processingMsPerFrame": 38 } }
- Seules les mesures numériques listées dans JEV_METRICS de worker.js sont acceptées.
- Toute clé inconnue, valeur hors plage, texte libre ou champ additionnel est rejeté.
- Réponse : diagnostic parmi une liste fermée, priorité, probabilité de revue humaine et compteurs d'usage.
- automated_action reste toujours false.

## Activation et coût

La route est désactivée tant que JEV_ENABLED n'est pas exactement "true".
Le secret JEV_API_KEY doit être créé comme secret Cloudflare, jamais commité dans Git ni envoyé dans le navigateur.
Le binding AI référence Workers AI. Le modèle utilisé est typesafe/jev.

Aucun appel d'inférence n'est effectué par les tests. Le test remplace env.AI.run par un faux modèle.
L'inférence Cloudflare est facturée à l'usage ; la documentation du modèle indique actuellement 0,042 USD par million de tokens en entrée et 0 USD en sortie. Vérifier le tarif Cloudflare avant activation.
Ne pas définir JEV_ENABLED=true avant validation du budget et test de l'accès Cloudflare.

## Mise en service

1. Déployer la branche après revue et fusion approuvée.
2. Vérifier que le binding Workers AI AI est présent sur le Worker retouche-serveur.
3. Créer le secret JEV_API_KEY directement dans Cloudflare.
4. Laisser JEV_ENABLED absent tant que l'usage n'est pas approuvé.
5. Pour activer, définir JEV_ENABLED=true dans les variables du Worker et effectuer un test contrôlé avec des mesures synthétiques.
6. Pour couper immédiatement, supprimer la variable ou la remettre à une valeur différente de "true".

L'absence de secret Cloudflare dans cette intégration est volontaire : aucune clé ne doit être placée dans le dépôt.
