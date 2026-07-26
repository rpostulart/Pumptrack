# Pumptrack Rush als PWA

```
pwa/
  index.html              het spel plus de PWA-haken
  manifest.webmanifest    naam, iconen, kleuren, fullscreen
  sw.js                   service worker: offline en versiecontrole
  icons/                  192, 512, maskable 512, apple-touch 180, favicon 64
```

## Waarom het gehost moet worden

Een service worker werkt alleen op `https://` of op `http://localhost`. Open je
`index.html` rechtstreeks vanaf je schijf, dan slaat het spel de registratie
stil over en werkt het gewoon als los bestand, zonder installeren en zonder
offline. Dat is met opzet zo: dezelfde `index.html` werkt in beide situaties.

## Lokaal uitproberen

```bash
cd pwa
python3 -m http.server 8080
```

Open daarna `http://localhost:8080`. Localhost geldt als veilige oorsprong, dus
installeren en offline werken hier al.

## Online zetten

Elke statische host werkt, zolang het https is. Sleep de hele map naar
Netlify Drop of Cloudflare Pages, of zet hem in een GitHub-repo en zet
GitHub Pages aan. Er is geen build en er zijn geen dependencies.

Let op: de map moet als geheel op één pad staan, want `sw.js` claimt de scope
van zijn eigen map. Staat het spel in een submap, dan is dat prima, maar
verplaats `sw.js` niet naar de root.

## Installeren

- **Android, Chrome**: menu, dan Add to home screen of Install app.
- **iOS, Safari**: deelknop, dan Zet op beginscherm. iOS ondersteunt geen
  install-prompt, dus die route is de enige.
- **Desktop, Chrome of Edge**: installatie-icoon in de adresbalk.

Het spel start dan fullscreen in portret, zonder adresbalk.

## Hoe de versiecontrole werkt

1. Je verhoogt `VERSION` in `sw.js` en `APP_VERSION` in `index.html`, en uploadt
   opnieuw. Alleen als `sw.js` daadwerkelijk verandert ziet de browser een
   nieuwe versie, dus dat verhogen is niet optioneel.
2. De browser installeert de nieuwe worker naast de oude en laat hem wachten.
3. Het spel controleert bij elke keer dat je het naar de voorgrond haalt, bij
   het weer online komen, en verder elke twintig minuten.
4. Is er een nieuwe versie, dan verschijnt bovenin een balkje. Pas als je op
   Bijwerken tikt neemt de nieuwe worker over en herlaadt de pagina.

Dat laatste is bewust: een update mag nooit midden in een etappe ingrijpen. De
versie die je draait staat linksonder in beeld.

## Opslag

Besttijden en medailles gaan naar `localStorage` onder de sleutel
`pumptrack-rittenkoers`. Die blijft staan als je het spel installeert en
overleeft ook offline gebruik. Verwijder je de PWA, dan verdwijnt de opslag mee.

## Caching in het kort

- De pagina zelf: netwerk eerst, cache als terugval. Zo krijg je nieuwe versies
  meteen te zien en werkt het spel toch zonder verbinding.
- Iconen en manifest: cache eerst, op de achtergrond verversen.
- Oude caches worden bij het activeren van een nieuwe versie opgeruimd.
