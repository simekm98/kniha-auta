# Kniha auta (Touran, Superb, …)

| Auto | Adresa |
|---|---|
| Touran | https://simekm98.github.io/kniha-auta/ |
| Superb | https://simekm98.github.io/kniha-auta/superb/ |

Kód je společný (`app.js`, `app.css`). Každé auto má vlastní složku s `index.html` (název, barvy,
palivo, klíč pro data v zařízení a jméno souboru na Disku v `window.CAR`), ikonami, `car.png`,
`manifest.json` a `sw.js`. Nové auto = zkopírovat složku `superb/`, změnit `window.CAR`, barvy a obrázky.
Data jednotlivých aut jsou oddělená (v zařízení i na Google Disku).

## Touran – kniha auta

Mobilní webová aplikace (PWA) pro evidenci nákladů na auto:

- **Nafta**: částka, litry, tachometr, místo → cena za litr a orientační spotřeba
- **Provoz**: pojištění, servis, pneumatiky, dálniční známka, STK, mytí, parkování
- **Provoz** zahrnuje i doplňky (Webasto, výbava, elektronika, nosiče, spaní v autě)
- **Opravy**: servis, opravy, náhradní díly, olej a kapaliny
- **Spolujízda**: příspěvky od spolujezdců, součet za každého
- **Služebky**: km × spotřeba × cena nafty + km × amortizace, stav čeká / proplaceno
- **Účtenky**: u tankování, provozu a doplňků vyfotíš nebo vybereš účtenku. Fotka se při synchronizaci
  zálohuje do složky *Touran – účtenky* na Google Disku. S Gemini klíčem se údaje navíc vyplní samy.

Data se ukládají v zařízení (funguje i offline) a synchronizují se přes soubor
`kniha-auta-data.json` na **tvém Google Disku**. Tak máš stejná data na telefonu i na PC.
Jde o jeden statický soubor `index.html`, žádný server.

Rozložení se přizpůsobí zařízení: na **telefonu** jsou záložky dole a formuláře vyjíždějí zespodu,
na **PC** (šířka od 1000 px) je menu v levém panelu, přehled ve dvou sloupcích a formuláře jako dialog
uprostřed. Na PC otevře klávesa **N** nový záznam a **Esc** ho zavře.

Výchozí sazby pro služební cesty platí pro rok 2026: amortizace 5,90 Kč/km
(vyhl. 573/2025 Sb.), vyhlášková cena nafty 44,50 Kč/l od 1. 6. 2026 (vyhl. 78/2026 Sb.).
Měníš je v aplikaci v Přehledu → Sazby služebních cest.

## 1. Zapnutí GitHub Pages

Repozitář → **Settings → Pages** → Source: *Deploy from a branch* → Branch `main`, složka `/ (root)` → Save.
Za minutu poběží na `https://simekm98.github.io/kniha-auta/`.

## 2. Google Disk (jednou, cca 5 minut)

> Hotovo: projekt *Kniha auta* (organizace skautruda-data.skauting.cz, typ přístupu Internal)
> a Client ID je vložené v `index.html`. Přihlašuje se skautským účtem. Návod níže je jen pro případ nového nastavení.

1. Otevři <https://console.cloud.google.com/>, vytvoř projekt *Kniha auta*.
2. **APIs & Services → Library** → zapni **Google Drive API**.
3. **APIs & Services → OAuth consent screen** (Google Auth Platform):
   typ *External*, název aplikace, tvůj e-mail. V části **Audience / Test users** přidej svůj Gmail.
   Aplikace může zůstat v režimu *Testing*, pro vlastní použití to stačí.
4. **Credentials → Create credentials → OAuth client ID** → typ *Web application*.
   Do **Authorized JavaScript origins** zadej `https://simekm98.github.io`.
5. Zkopíruj **Client ID** (`….apps.googleusercontent.com`).
6. V aplikaci: Přehled → **Připojení** → vlož Client ID → Uložit → **Synchronizovat** → přihlas se Googlem.

Ať ho nemusíš zadávat na každém zařízení, můžeš Client ID vložit do `index.html`
do konstanty `DEFAULT_CLIENT_ID` (Client ID není tajné).

Aplikace má oprávnění `drive.file`: vidí jen soubory, které sama vytvořila, ne zbytek tvého Disku.
Přihlášení vydrží zhruba hodinu, potom stačí znovu ťuknout na **Synchronizovat**.

## 3. Čtení účtenek (volitelné)

1. Na <https://aistudio.google.com/apikey> vytvoř API klíč (bezplatná úroveň stačí).
2. V aplikaci: Přehled → **Připojení** → vlož **Gemini API klíč**.
3. Vpravo dole se objeví tlačítko **Účtenka**.

⚠️ Klíč se ukládá jen v prohlížeči daného zařízení. **Nikdy ho nedávej do repozitáře.**
Na bezplatné úrovni může Google data z požadavků používat ke zlepšování svých modelů.

## Instalace na telefon a PC

- **Android / Chrome**: otevři stránku → menu ⋮ → *Přidat na plochu / Nainstalovat aplikaci*.
- **iPhone / Safari**: Sdílet → *Přidat na plochu*.
- **PC (Chrome / Edge)**: ikona instalace v adresním řádku.

## Záloha

Přehled → **Záloha (JSON)** stáhne celý soubor dat, **Obnovit ze zálohy** ho vrátí.
**Export do Excelu (CSV)** je středníkové CSV s českými desetinnými čárkami.
Synchronizace slučuje záznamy podle času poslední úpravy a smazané záznamy si pamatuje,
takže změny z telefonu a z PC se nepřepisují.
