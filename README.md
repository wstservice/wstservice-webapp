
# WST Service — Takel Onderhoud (deploy-ready)

Deze versie is klaargemaakt om snel te deployen naar **Vercel**. De projectnaam is ingesteld op **wstservice** zodat je na deploy een subdomein zoals `https://wstservice.vercel.app` kunt gebruiken (beschikbaarheid afhankelijk van Vercel).

## Stappen om te deployen (kort)
1. Pak deze ZIP uit.
2. Open een terminal in de uitgepakte map.
3. Initialiseer git en push naar GitHub (vervang `<jouw-gebruikersnaam>`):
   ```bash
   git init
   git add .
   git commit -m "WST Service v3 - deploy ready"
   git branch -M main
   git remote add origin https://github.com/<jouw-gebruikersnaam>/wstservice-webapp.git
   git push -u origin main
   ```
4. Ga naar https://vercel.com, log in met je GitHub-account en kies **Import Project** → selecteer de repo `wstservice-webapp`.
5. Gebruik de standaard instellingen en klik **Deploy**.
6. Na enkele momenten is je site beschikbaar op iets als `https://wstservice.vercel.app`.

## Lokale installatie (optioneel)
Wil je eerst lokaal testen:
```bash
npm install
npm run dev
```

## Opmerkingen
- Foto's en documenten worden momenteel als Data URLs in localStorage opgeslagen (demo). Voor productie kun je een backend (Express) en object storage (S3) toevoegen. De code bevat TODO-opmerkingen voor waar die integratie kan plaatsvinden.
- Het logo staat in de navigatiebalk en er is een favicon toegevoegd (favicon.png).

