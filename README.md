# Skissramverket

<!-- wayofworking:borjan -->
> **Hård regel: alla agenter läser alltid https://github.com/cllp/wayofworking innan de börjar**, i varje session och i varje repo: samarbetet med
> CP, arbetsreglerna, hur vi ritar och, där vi bygger kod, utvecklingen. Startkroken i `.claude/settings.json` lägger in dem av sig själv.
> Saknas de, läs dem där innan du gör något. Det som står nedan gäller bara det här repot, och efter dem.
<!-- wayofworking:slut -->

Skissramverket är CP:s gemensamma verktyg för presentationer, dokumentation, skisser och
beslutsunderlag. Ett dokument beskrivs i JSON eller YAML och renderas till HTML, PNG och PDF.
Samma innehåll och komponenter kan användas med olika visuella profiler.

**Skissramverket är namnet på hela repot. Redaktionell och LifeHub är profilerna.**
Stilen väljs för dokumentet, inte efter vilket repo dokumentet råkar ligga i. Om beställaren
inte har angett stil ska agenten fråga: **”Vilken stil vill du använda: Redaktionell eller
LifeHub?”** Agenternas arbetsinstruktion finns i [AGENTS.md](AGENTS.md).

## Profiler och aktuellt stöd

CP har valt två profilnamn:

- **Redaktionell:** den ursprungliga stilen från TAM. Ljust papper, DejaVu Serif i rubriker,
  DejaVu Sans i brödtext, salvia och ockra, tunna linjer och lätt skissade accenter.
  Passar bland annat presentationer, resonemang, ritningar och beslutsunderlag.
- **LifeHub:** LifeHubs visuella identitet. Skogsgrönt och kräm, Jost i rubriker, Inter i
  brödtext, fyllda kort och raka linjer. Har mörk och ljus yta för olika sidor.

Profilen väljs med `profil` i specen. Utan fältet gäller `redaktionell`, så äldre specar ser ut
som förut. `"profil": "skiss"`, det tekniska id:t före namnbytet, ger ett fel i stället för att
tyst välja en stil. LifeHub väljs med `"profil": "lifehub"`, och `"yta": "mork"` eller
`"yta": "ljus"` kan anges för hela dokumentet eller per sida. Sidans val går före dokumentets,
och mörk yta är LifeHubs förval. Samma komponenter och innehållsfält används i båda
profilerna. I LifeHub blir `mark` accentfärgad text och status fyllda etiketter; i Redaktionell
används skissad understrykning och ringar. Exempel: `examples/exempel-lifehub.json`.

## Kom igång

Krav: Node 18 eller senare samt Chrome eller Chromium. Ange `CHROME_PATH` om webbläsaren
inte hittas automatiskt. Den ursprungliga stilen kräver installerade DejaVu Serif och
DejaVu Sans. LifeHub bäddar in Jost och Inter i den genererade HTML-filen.
Åtkomst till GitHub-repot krävs när verktyget hämtas därifrån.

Kör från projektet där dokumentet hör hemma:

```sh
npx --yes github:cllp/skissramverk docs/min-spec-v1.0.json docs/ut
```

För lokal utveckling av ramverket:

```sh
npm ci
node render.js examples/exempel-neutralt.json out
npm run exempel
```

Renderaren skriver HTML och normalt både en PNG per sida och en PDF för hela dokumentet.
Exempelvis ger `min-spec-v1.0.json` filerna `min-spec-v1.0.html`, `min-spec-v1.0-s1.png`
och `min-spec-v1.0.pdf`. Utan utkatalog används `./out`.

Flaggor:

- `--pdf-only`: skriv PDF och HTML, inga sid-PNG.
- `--png-only`: skriv sid-PNG och HTML, ingen PDF.
- `--seed N`: bestäm skisslinjernas slumpfrö; förval 7.
- `--scale 2`: högre pixeltäthet för PNG. Sidans layoutmått är samma.

Exitkod 0 betyder att QA inte hittade fel, 1 att QA hittade fel och 2 att körningen gick
sönder. Filer kan vara genererade även vid QA-fel; deras existens betyder inte att de är godkända.

## Dokumenttypen lista: sök, filter och detaljvy för skärm

Sidorna ovan är för presentation och PDF. En spec med `"typ": "lista"` ger i stället en sida för webbläsaren: en
sökbar lista med filterknappar, flikar och en detaljvy, i samma stil och med samma tokens. CP 2026-12-03, när rummen
skulle få en sida som inventarierna: "Om du bygger den kan det vara en variant av skissmallen som vi kan ha för olika
funktioner. Presentation eller Interaktiv Sök och lista med filter mm." Inventariesidan hade dess förinnan byggts för
hand utanför ramverket, och en andra handbyggd sida hade blivit en andra sanning om stilen.

Specen säger vad en post är och hur den visas. Posterna ligger i en datafil bredvid specen, bilderna i en mapp med
postens id som filnamn. Exempel: `examples/exempel-lista.json` med `exempel-lista-data.json` och `bilder-lista/`.

| Fält | Vad |
|---|---|
| `typ` | `lista`. Utan fältet är dokumentet sidor. |
| `profil`, `title`, `eyebrow`, `rubrik`, `mark`, `lede`, `meta`, `footer` | Som på en sida. `rubrik` är den synliga rubriken, `title` HTML-titeln. |
| `data` | Filnamn relativt specen: en Markdown-fil vars första tabell är posterna (kolumnrubrikerna är nycklarna, längre anteckningar under tabellen som `## <id>` och ett stycke), eller JSON med en lista av poster, eller själva listan. Tal skrivs med punkt eller komma och typas efter `falt`. CP 2026-12-03: "en sanning för data", som går att läsa och rätta på GitHub i telefonen; JSON är en genererad kopia. |
| `id` | Nyckeln som är postens id, förval `id`. Bilden heter `<id>.jpg` (eller png, webp, svg) i `bildmapp`. |
| `bildmapp` | Mapp med originalbilder, relativt specen. Utan den visas inga bilder. |
| `falt` | Lista av `{nyckel, rubrik, typ, enhet, sok, filter, vyer}`. `typ` är `text`, `tal`, `datum`, `status` eller `lang`. `sok` gör fältet sökbart, `filter` ger filterknappar, `vyer` begränsar fältet till de vyerna. |
| `kort` | `{rubrik, over, under: [..], rad}`: vilka fält som står på kortet. |
| `detalj` | `{falt: [..]}`: vilka fält detaljvyn visar. Utan `detalj` visas alla fält i vyn. |
| `flikar` | `{falt, ordning: [..]}`: delar listan i flikar efter ett fälts värden. |
| `vyer` | `{namn: {rubrik, lede, title}}`. En vy visar bara fält som har vyn i sin lista eller ingen lista alls, och **datan skalas av** innan den hamnar i HTML eller datafil, så inget följer med dolt. |
| `sortering` | Nyckel att sortera på, förval id. Tal sorteras som tal. |

Renderaren skriver per vy (eller en gång utan vyer): `<namn>-<vy>.html` som läser `<namn>-<vy>.json` och `thumb/`, `bild/`
bredvid sig, `<namn>-<vy>-enfil.html` med allt inbäddat (för LIFE Hub, under 6 MB), och `<namn>-<vy>-skarm.png`.
Miniatyrerna görs av Chromium, inga nya beroenden. QA körs i webbläsaren: inga skriptfel, lika många kort som poster,
sökningen hittar och detaljvyn öppnas. Poster utan bild får en tom ruta med texten Bild saknas, och renderaren säger vilka.
En datafil som uppdateras bredvid HTML-filen slår igenom vid nästa visning utan att sidan byggs om.

Flaggor för listor: `--vy <namn>` skriver bara den vyn, utan suffix i filnamnen; `--namn <bas>` sätter filnamnens bas, till exempel
`index`; `--livedata <adress>` är källfilen (md eller json) som sidan hämtar vid varje visning, relativt HTML-filen. Så byggs en
webbmapp: `render.js spec/rum.json web/internal/rum --vy intern --namn index --livedata ../../data/rum.md`. Hård regel i koden: en vy
som inte ser alla fält läser aldrig källfilen live, utan sin egen avskalade datafil, annars hade den publika sidan hämtat hela
källan med de interna fälten i. Renderaren säger det när flaggan ges för en sådan vy. Enfilsversionen är alltid en ögonblicksbild.

## Så är ett dokument uppbyggt

Hierarkin är **dokument → sidor → block → innehåll**. Dokumentets `pages` innehåller sidor,
och varje sidas `blocks` innehåller komponenterna i läsordning. Formatet är A4 liggande,
med layoutmått 1600 × 1131 px.

Det här är ett komplett minimalt exempel för den ursprungliga stilen på main:

```json
{
  "title": "Plan för arbetet",
  "meta": "Version 1.0",
  "footer": "Underlag för samtal",
  "pages": [
    {
      "eyebrow": "Arbetssätt",
      "title": "Tre steg till ett beslut",
      "mark": "Tre steg",
      "lede": "Ett förslag blir ett gemensamt beslut.",
      "source": "Projektets beslutade arbetssätt",
      "blocks": [
        {
          "type": "chain",
          "tone": "salvia",
          "steps": [
            {"title": "Förslag", "text": "Beskriv behovet."},
            {"title": "Samtal", "text": "Pröva alternativen."},
            {"title": "Beslut", "text": "Skriv vad som gäller."}
          ]
        }
      ]
    }
  ]
}
```

Dokumentets `title` är HTML-titeln. Sidans `title` är den synliga huvudrubriken.
`meta` och `footer` kan sättas för hela dokumentet och ersättas per sida. `eyebrow` är
överrubriken, `lede` ingressen och `source` källan i fotnoten. `mark` måste finnas ordagrant
i sidans rubrik. `bodyTop` anger avståndet före blocken och `gap` mellanrummet mellan dem.
Profil väljs för hela dokumentet; mörk eller ljus yta hör till LifeHub och kan variera per sida.

## Komponenterna

Blockets `type` väljer komponent. Använd komponenter för strukturen och håll projektets
innehåll i specen. Följande komponenter finns i renderaren:

- **`columns`**, spalter med andra block. Ange `cols` som en lista av blocklistor och
  valfritt `widths`, exempelvis `[2, 1]`, för relativa spaltbredder.
- **`cards`**, kort för alternativ, områden eller numrerade steg. Ange `items` med
  `title` och vid behov `icon`, `label`, `sub`, `text`, `tone`, `status`. `cols` väljer
  antal kolumner; `compact` och `tight` ger tätare layout.
- **`rows`**, innehåll i rader med tunn avdelningslinje. Varje post i `items` kan ha
  `nr`, `title`, `sub`, `text`, `tone`, `status`. Styrs med `cols` och `compact`.
- **`flow`**, flera källor via ett nav till ett mål. Ange `sources`, `hub` och valfritt
  `target`. Noder har `title`, `sub`, `icon`, `tone`; källor kan ha `label` och `dashed`.
- **`chain`**, en enkel följd av steg med pilar. Ange `steps` med `title` och valfri
  `text`, samt en gemensam `tone`.
- **`process`**, ett stegflöde med simbanor. Ange `lanes`, `nodes` och `edges`.
  Noder använder `id`, `t`, `col`, `lane`, valfritt `strong` och `w`. Kolumn och bana
  räknas från 0. Kanter använder `from`, `to`, valfritt `label`, `sub`, `lw`.
  `cols`, `height`, `nodeW`, `nodeH` styr utrymmet. Utan `edges` länkas noderna i ordning.
- **`steps`**, en numrerad textlista. Ange `items` som strängar, valfri `heading` och `tone`.
- **`list`**, en punktlista. Samma innehållsfält som `steps`.
- **`text`**, ett eller flera stycken. `body` är en sträng eller lista av strängar;
  `heading` och `tone` är valfria.
- **`callout`**, ett framhävt budskap. Ange `text`, valfri `heading`, `tone` och
  `notes` som en lista av kompletterande stycken.
- **`persona`**, en roll eller aktör. Ange `title`, valfri `icon`, `sub`, `tone`, `status`.
- **`table`**, en tabell. Ange rubrikceller i `head` och rader som cellistor i `rows`.
  En cell är text eller ett statusobjekt med `text` och `tone`. `heading` är valfri.
- **`tags`**, korta etiketter. Ange strängar i `items` och valfri `heading`.
- **`legend`**, en färgförklaring. Ange `items` med `text` och `tone`.
- **`status`**, en fristående statusmarkering. Ange `text` och `tone`.
- **`photos`**, bilder med rubrik och källa. Ange `items` med `src`, valfri `title`,
  `sub`, `credit`, `tone`, `status`. `cols`, `height` och `compact` styr layouten.
  Lokala bildsökvägar räknas från specens mapp och bäddas in i HTML som data-URI.
- **`timeline`**, en dagplan som en rad per månad: vem som har vilka dagar, natt för natt.
  Ange `from` och `to` (ÅÅÅÅ-MM-DD), `series` med `text` och `tone`, och `spans` med `from`,
  `to` och `series` (ordningsnumret i `series`, från 0). En period går fram till sitt `to`,
  som är bytesdagen och hör till nästa period. `marks` med `from` och valfri `to` ger dagar
  en svag bakgrund, till exempel helgdagar. Varje måndag bär sitt veckonummer.
  `markText`, `changeText` och `weekText` är förklaringens ord. `changes` lägger till
  bytesdagar (planens första dag räknas annars inte som ett byte), och `changes: false`
  tar bort ramarna. Bytesdagen har en ram runt dagens siffra.
- **`calendar`**, samma dagplan som vanliga månadskalendrar med veckonummer. Samma fält
  som `timeline`, plus `cols` för antal månader per rad (förval 4). Bytesdagen står utan
  färg, eftersom den inte hör till någon.

  Två perioder som täcker samma dag, ett ogiltigt datum eller en okänd serie stoppar
  renderingen.

Ikoner anges med namn från `lucide-static`, exempelvis `inbox`, `users` eller `folder-open`.
Ett okänt ikonnamn eller en okänd komponent stoppar renderingen. Renderaren är inte en
fullständig schemavaliderare; utgå från exemplen och kontrollera resultatet.

## Toner och innehåll

Komponenternas `tone` kan vara `salvia`, `ockra`, `terrakotta`, `lera` eller `ink`.
Tonen är en roll i dokumentets färgspråk. Profilen bestämmer hur den ser ut.
Projektets `_projektminne.md` beskriver vad tonerna betyder i just det projektet.
Vanliga betydelser är huvudspår eller fungerar, accent eller oprövat, problem, neutralt
respektive bläck. Byt inte betydelse mellan sidor utan förklaring.

Skriv svenska med åäö, tydliga budskapsrubriker och källor för påståenden. Inga tankstreck.
Om en sida blir trång: korta innehållet, använd komponentens täta variant eller dela sidan.
Ändra inte typsnitt och färger i en enskild projektspec för att få plats.

## Från beställning till godkänt dokument

1. Läs projektets regler och `_projektminne.md`. Klargör syfte, mottagare och stil.
   Saknas stilval, fråga och erbjud Redaktionell och LifeHub. Saknat val i en gammal
   spec är inte beställarens godkännande av en stil för ett nytt dokument.
2. Skriv eller ändra JSON/YAML i dokumentets eget projekt. Kontrollera att den valda
   profilen stöds av den rendererrevision som ska användas.
3. Rendera. Kräv `QA: inga fel` och exit 0.
4. Öppna varje sid-PNG. Kontrollera läsordning, pilar, balans, bildkällor och textens
   riktighet. Automatisk QA ersätter inte granskning med ögat.
5. Leverera versionsmärkta filer. Ny version får nya filnamn; skriv inte över historiken.
6. Uppdatera `_projektminne.md` med versionen och vad som ändrats.

QA mäter bland annat klippt och överlappande text, sidmarginaler, fotnoter och förbjudna
tecken. Godkänd QA bevisar inte att innehållet är sant eller att en presentation är lätt att förstå.

## Vad ligger var?

**I skissramverket:** gemensam renderare, komponenter, profiler, tokens, QA och neutrala
exempel. Här finns inga projektspecifika presentationer, personuppgifter eller hemligheter.

**I projektets eget repo:** specen, versionsskript, PDF, PNG och `_projektminne.md`.
Kopiera inte ramverkskoden dit. Använd den gemensamma källan.

Viktiga filer i detta repo:

- `render.js`: kommandoraden, läser specen, startar Chrome och skriver utdata.
- `lib/bygg.js`: ritarens kärna. Bygger HTML för sidor och komponenter, utan filsystem, så att samma kod körs i Node och i webbläsaren.
- `lib/build-html.js`: Node-skalet runt kärnan. Läser ikoner, bilder, typsnitt, stilar och skript ur filsystemet.
- `dist/skiss-webb.js`: kärnan med stilar, typsnitt och skript i en fil, för webbsidor. Genereras med `npm run webb`.
- `scripts/prov.js`: proven (`npm test`), bland dem att paketet ger samma HTML som Node för varje exempel.
- `lib/accents.js`: mäter element, ritar accenter och utför QA i webbläsaren.
- `lib/rough.js`: biblioteket för skissade linjer.
- `tokens.css`: grundpalett, typsnitt, typstorlekar och sidmått.
- `skiss.css`: komponenternas grundlayout.
- `profiler/lifehub.css`: profilen LifeHubs tilläggsstil, läggs ovanpå när specen väljer den.
- `examples/`: neutrala exempel som visar och verifierar funktionerna.
- `skills/skissramverk/SKILL.md`: detaljerad arbetsinstruktion och specguide.
- `AGENTS.md`: gemensamma instruktioner för alla agenter.
- `.claude-plugin/`: registrering av skillen för Claude Code.

## Rita i webbläsaren

Samma spec kan ritas live på en webbsida, utan server och utan nät, med samma kod som renderaren använder före PNG och PDF.
Det är grunden för ritytan där en människa och en agent bygger en sida tillsammans (cllp/lifehub.app#989).

```html
<iframe id="sida" style="width:1600px;height:1131px;border:0"></iframe>
<script src="dist/skiss-webb.js"></script>
<script>
  Skiss.rita(document.getElementById("sida"), spec, { ikon: (namn) => minaIkoner[namn] })
    .then(({ sidor, fel, rapport }) => console.log(sidor, "sidor,", fel, "fel i QA"));
</script>
```

- `Skiss.html(spec, källor)` ger hela HTML-dokumentet som en sträng, byte för byte samma som i Node.
- `Skiss.rita(iframe, spec, källor)` ritar dokumentet i iframen och kör mätningen, accenterna och QA:n där. Svaret bär QA-rapporten.
- **Ikoner och bilder ger värden.** Paketet bär inte alla ikoner. `ikon(namn)` ska ge en lucide-svg som text, och `bild(src)` en data-adress
  för en bild som inte redan är en data- eller https-adress. Saknas källan är det ett fel, aldrig en tom ruta.
- Profilen LifeHub har sina typsnitt i paketet och ser likadan ut överallt. Redaktionell använder systemets DejaVu-typsnitt, som i Node, så
  på en dator utan dem väljer webbläsaren ett annat typsnitt.
- Ändras `lib/bygg.js`, en stil eller ett skript: kör `npm run webb` och checka in `dist/skiss-webb.js`. `npm test` säger till om den glömts.

## Underhåll och vidareutveckling

Ändra ramverket i en liten PR med ett neutralt exempel som visar förändringen. Rendera
alla exempel med `npm run exempel`, läs QA och granska sidbilderna. Kontrollera båda
profilerna. Befintliga dokument ska behålla sitt utseende om
CP inte uttryckligen har beställt en förändring.

Gemensamma färger, typsnitt och typstorlekar ändras bara med CP:s godkännande. En ny
komponent eller profil beskrivs både här och i skillen. Äldre överlämningar är historik; använd aktuella
AGENTS.md, README och kod för nya arbeten.

För Claude Code kan skillen anslutas med `skissramverk@skissramverk` från GitHub-repot
`cllp/skissramverk`. Andra agenter börjar med AGENTS.md och skillfilen. Projektrepot ska
peka på den gemensamma instruktionen, inte bära en handskriven kopia av ramverket.
