# Premijer manager BiH

Fudbalska menadžerska igra za Premijer ligu BiH. Privatni projekat.

- `game/` izvorne datoteke igre (HTML, JavaScript, Three.js)
- `main.js` Electron omotač za desktop
- `build-app.js` slaže mapu `app/` s lokalnim three.js i fontovima

## Nova verzija za test

Svaki push na `main` pokreće GitHub Actions, koji gradi Windows verziju i objavljuje je pod **Releases** kao `PremijerManagerBiH-win64.zip`. Raspakuj i pokreni `Premijer manager BiH.exe`. Sačuvana igra i slike ostaju jer se čuvaju u korisničkom profilu.

## Automatsko ažuriranje

Od builda 3 igra pri pokretanju sama provjeri zadnje izdanje i skine novi sadržaj (`game-content.json`, oko 300 KB) u korisnički profil. Novi .exe treba skinuti samo kad se mijenja omotač (`main.js`, `updater.js`) ili verzija Electrona. Pokretanje s `--no-update` preskače provjeru.

## Azuriraj.bat

Jedna skripta za Windows. Instalira ili ažurira igru na zadnje izdanje, prvi put (i nakon 60 dana) preuzme grbove, dresove i fotografije stadiona s Wikipedije, pa pokrene igru. Igra te slike uveze sama pri pokretanju i ne gazi ručno ubačene.

Igra se instalira u `%LOCALAPPDATA%\\Programs\\PremijerManagerBiH`, s prečicom na radnoj površini. Sačuvane karijere, baza i slike su u `%APPDATA%\\Premijer manager BiH` i ne diraju se. Prije svakog ažuriranja pravi se rezervna kopija u `%APPDATA%\\Premijer manager BiH - rezervna kopija`. Nakon prve instalacije igra sama osvježava ovu skriptu pored .exe.

## Lokalno

    npm install
    npm start        # pokreni igru bez pakovanja
    npm run dist     # napravi dist/Premijer manager BiH-win32-x64
