# Kvízovka

Živý kvíz pro předmět AP5PM. Jeden telefon založí místnost, ostatní se připojí čtyřmístným kódem a všichni odpovídají na stejnou otázku najednou.

Autoři: **Oumayma Slama** a **Robert Kracalik** (práce ve dvojici).

## Použité technologie

- Ionic 9 + Angular 22 (standalone komponenty, signály)
- Capacitor 8 (Android, Preferences, Camera, Haptics, Status Bar)
- Firebase: Anonymous Authentication + Cloud Firestore (živá místnost přes `onSnapshot`)
- REST API Open Trivia DB (`HttpClient`)
- Vitest (unit testy), Playwright (e2e), ESLint + Prettier

## Co v aplikaci je

- Úvod, čekárna, hra, výsledky, historie a stránka o aplikaci.
- Jméno, fotka a historie her v Capacitor Preferences. Historie zůstane i bez sítě.
- Otázky z [Open Trivia DB](https://opentdb.com/) (REST, bez klíče). Když API neodpoví, hra použije otázky uložené v aplikaci.
- Místnosti ve Cloud Firestore. Hráči poslouchají `onSnapshot`, stejně jako cloudová historie v CV8.
- Fotoaparát pro avatar a vibrace při špatné odpovědi.
- Testy bodování, pořadí, přechodu kol, kódu místnosti a lokální historie.

Otázky z Open Trivia DB jsou anglicky. Data API jsou pod licencí [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).

## Firebase, bez toho živá hra neběží

Každý tým použije vlastní projekt. `google-services.json` nepotřebujete, Ionic volá JavaScriptové SDK.

1. Ve [Firebase Console](https://console.firebase.google.com/) vytvořte projekt.
2. Přidejte webovou aplikaci a zkopírujte objekt `firebaseConfig`.
3. Vložte ho do `src/environments/environment.ts` i do `environment.prod.ts`. Hodnoty `DOPLNTE` musí zmizet.
4. V Authentication zapněte poskytovatele **Anonymous**.
5. Vytvořte Firestore Database, režim Production, umístění v Evropě.
6. V záložce Rules vložte obsah souboru `firestore.rules` a pravidla publikujte. Samotný soubor v Gitu se na server neodešle.

Pravidla:

- přihlášený uživatel smí místnost číst,
- stav hry mění jen hostitel,
- hráč zapisuje jen svůj dokument,
- odpověď lze vložit jednou a potom už ne,
- správné odpovědi leží v `rooms/{kód}/private/bank` a čte je jen hostitel.

## Spuštění

```bash
nvm use
npm install
ionic serve
```

Aplikace běží na `http://localhost:8100`.

Dva hráči v prohlížeči: jedno normální okno a jedno anonymní okno. Mají jiné UID, proto se ve Firestore nesejdou jako jeden hráč. Na dvou telefonech stačí nainstalovat stejné APK.

Kontrola:

```bash
npm test
npm run lint
ionic build
```

## Android a APK

Složka `android/` už v projektu je. `npx cap add android` znovu nespouštějte.

Ikona a úvodní obrazovka jsou vygenerované z `resources/icon.png` do `android/app/src/main/res`. Když ikonu změníte:

```bash
npx @capacitor/assets generate --android --iconBackgroundColor '#f3ecdf' --iconBackgroundColorDark '#f3ecdf' --splashBackgroundColor '#f3ecdf' --splashBackgroundColorDark '#f3ecdf'
```

Po úpravě Firebase konfigurace, nebo po změně kódu, APK složte znovu. Jinak v telefonu zůstanou hodnoty `DOPLNTE` a místnost se nezaloží.

```bash
export ANDROID_HOME="$HOME/Library/Android/sdk"
export ANDROID_SDK_ROOT="$ANDROID_HOME"
export JAVA_HOME="/opt/homebrew/opt/openjdk@21"
export PATH="$JAVA_HOME/bin:$PATH"
ionic build
npx cap sync android
cd android
./gradlew assembleDebug
```

APK je v `android/app/build/outputs/apk/debug/app-debug.apk`. Soubor se do Gitu necommituje.

Na telefonu povolte ladění přes USB, nebo APK přeneste a nainstalujte. Fotoaparát otevírá systémovou aplikaci. Vibrace jdou až na Androidu, prohlížeč je obvykle nemá.

## Jak se hráči drží pohromadě

1. Hostitel stáhne otázky, zamíchá odpovědi a uloží je do dokumentu místnosti. Správný index je jen v privátním dokumentu.
2. Všichni mají posluchač na `rooms/{kód}`, `players` a `answers`.
3. Hostitel při startu zapíše `status: question` a `questionStartedAt`.
4. Každý telefon si zbývající čas počítá jako `teď - questionStartedAt`. Čas se do cloudu neposílá pořád dokola.
5. Hráč zapíše jednu odpověď: `questionIndex`, `choiceIndex`, `elapsedMs`.
6. Hostitel přepne na vyhodnocení, když odpoví všichni, nebo když vyprší 20 sekund. Pak na 4,5 sekundy ukáže správnou možnost a body. Stejný přechod pustí další otázku, po poslední stav `finished`.
7. Body jsou 200 až 1000 za správně a 0 za špatně. Rychlejší odpověď má víc. Funkce je v `src/app/game/game-rules.ts` a je pokrytá testem.
8. Po dohrání si telefon uloží skóre do Preferences. Cloudová místnost se tím nemaže.

Když hostitel aplikaci na chvíli schová, další tik po návratu dožene čas podle `Date.now()`. Když hostitel hru ukončí natvrdo, kolo se samo neposune. Čas drží jeho telefon.

## Rozdělení práce

| Člen | Co dělal |
|---|---|
| Oumayma Slama | založení projektu a konfigurace, herní logika a bodování (+ testy), Preferences služby (profil, historie), komponenty Avatar a BottomNav, stránky Historie a O aplikaci, Firebase přihlášení a pravidla, úvodní obrazovka s kamerou, výsledky |
| Robert Kracalik | datové modely, sada otázek a offline otázky, Open Trivia DB služba (+ testy), RoomService (Firestore místnosti), čekárna a herní obrazovka s časovačem, ikona a Android build, README |
