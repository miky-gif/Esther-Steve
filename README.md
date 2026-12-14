# Esther & Steve · 14 août 2027

Site de mariage statique (HTML, CSS, JavaScript), sans dépendance ni étape de build.

Style moderne « agence » : aux couleurs des mariés (bleu nuit, bleu roi et blanc, sans doré), blocs arrondis, titres en Gambetta, texte en Satoshi, bande défilante en Clash Display, cartes d’histoire à faire glisser, programme en tableau, galerie mosaïque, carte bancaire pour l’IBAN, formulaire de confirmation de présence.

## Structure

```
index.html            page unique
css/style.css         styles (couleurs réglables en haut du fichier, bloc :root)
js/main.js            interactions + bloc CONFIG en haut du fichier
assets/img/           photos (copies renommées du dossier images/)
assets/audio/         perfect.mp3 (musique de fond)
assets/favicon.svg
outils/rsvp-google-sheet.gs   script à coller dans Google Sheets (réception des confirmations)
```

## Couleurs

Toutes les couleurs sont réglées en haut de `css/style.css`, dans le bloc `:root` : `--accent` (bleu roi), `--dark` (bleu nuit des grands blocs), `--accent-light` (bleu clair sur fond bleu), `--bg` (blanc bleuté).

## À compléter avant la mise en ligne

1. **Musique** : `assets/audio/perfect.mp3` est en place (11 Mo). Pour un chargement plus rapide sur mobile, on peut le remplacer par une version compressée à 128 kbit/s (même nom).
2. **Confirmations de présence** : relier le formulaire (sinon il fonctionne en « mode test » et n'envoie rien). Le plus pratique est Google Sheets : toutes les réponses arrivent dans un tableau, avec un e-mail à chaque réponse.
   1. Créer un Google Sheets vide (par ex. « Mariage – Confirmations »).
   2. *Extensions > Apps Script* : effacer le contenu, coller `outils/rsvp-google-sheet.gs`, enregistrer.
   3. *Déployer > Nouveau déploiement > Application Web* : « Exécuter en tant que : Moi », « Qui a accès : Tout le monde ». Autoriser.
   4. Copier l'URL qui se termine par `/exec` dans `js/main.js` : `CONFIG.rsvp.googleSheet`.
   5. Optionnel : `CONFIG.rsvp.deadline` (ex. « Merci de répondre avant le 1er juin 2027 »).

   Autres possibilités dans `CONFIG.rsvp` : Formspree, un numéro WhatsApp ou une adresse e-mail.
3. **Aperçu WhatsApp/Facebook** : une fois le site en ligne, remplacer `og:image` dans `index.html` par l'URL complète de l'image (ex. `https://mon-site.be/assets/img/eglise-bouquet.jpg`).

## Tester en local

```
npx serve .
```

## Mise en ligne

Il suffit de glisser le dossier sur Netlify Drop, Vercel ou GitHub Pages. Aucun build n'est nécessaire.
