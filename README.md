# Esther & Steve · 14 août 2027

Site de mariage statique (HTML, CSS, JavaScript), sans dépendance ni étape de build.

Style moderne « agence » : aux couleurs des mariés (bleu, or et blanc), blocs arrondis, typographies Clash Display + Satoshi, cartes d’histoire à faire glisser, programme en tableau, galerie mosaïque, carte bancaire pour l’IBAN.

## Structure

```
index.html            page unique
css/style.css         styles (couleurs réglables en haut du fichier, bloc :root)
js/main.js            interactions + bloc CONFIG en haut du fichier
assets/img/           photos (copies renommées du dossier images/)
assets/audio/         perfect.mp3 (musique de fond)
assets/favicon.svg
```

## Couleurs

Toutes les couleurs sont réglées en haut de `css/style.css`, dans le bloc `:root` (`--dark`, `--gold`, `--gold-deep`, `--bg`).

## À compléter avant la mise en ligne

1. **Musique** : `assets/audio/perfect.mp3` est en place (11 Mo). Pour un chargement plus rapide sur mobile, on peut le remplacer par une version compressée à 128 kbit/s (même nom).
2. **Réponses (RSVP)** : dans `js/main.js`, remplir `CONFIG.rsvp` avec une adresse Formspree, un numéro WhatsApp ou un e-mail. Tant que ce n'est pas fait, la section reste masquée.
3. **Aperçu WhatsApp/Facebook** : une fois le site en ligne, remplacer `og:image` dans `index.html` par l'URL complète de l'image (ex. `https://mon-site.be/assets/img/eglise-bouquet.jpg`).

## Tester en local

```
npx serve .
```

## Mise en ligne

Il suffit de glisser le dossier sur Netlify Drop, Vercel ou GitHub Pages. Aucun build n'est nécessaire.
