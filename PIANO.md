# Piano · La stabilità, quaderno di bordo (quarto anno)

Dic 9, 2026 · @Daniele

## Obiettivo

Gemello dei libri 3D di STA, Logistica terzo anno e Astronomia, per Logistica quarto anno. Stesso motore, stesse regole: i contenuti vengono solo dalle slide di `Logistica\Quarto anno\Modulo 1..3`, nello stesso ordine e con gli stessi termini, inglese compreso. Ogni lezione è un doppio foglio Concetto → Prevedi → Prova → Scopri → Bandiera.

Il laboratorio di stabilità statica (da una bozza di Cristiano Barra, vedi `Esperienze VR\Stabilità trasversale`) è dentro la lezione 1: stessa fisica (`assets/js/fisica.js`), nave da carico 120 × 18 × 12 m.

## Capitoli e lezioni

| Capitolo | Lezioni | Stato |
| --- | --- | --- |
| 1. Stabilità della nave | 1 Equilibrio e stabilità statica · 11 Curve idrostatiche · 2 Diagrammi e tavole di stabilità · 3 La falla · 4 IS Code e Stockholm agreement | tutte scritte |
| 2. Sforzi, tenuta al mare e prova di stabilità | 5 · 6 · 7 | tutte scritte |
| 3. Pesi a bordo | 8 Spostamento pesi · 9 Imbarco e sbarco pesi · 10 Carichi deformabili | in preparazione |

La «Lezione tavole carene dritte» non ha un numero nelle slide: nel libro è la lezione 11, messa dopo la 1. Il modulo 4 (Human Factor) non ha slide, solo materiali per i giochi: per ora non entra nel libro.

## Lezione 1 · Equilibrio e stabilità statica

- **Concetto** (slide 4–8): palle sulle superfici, nave ferma e inclinata, sottomarino e nave.
- **Prevedi** (slide 9): la nave inclinata da una forza esterna torna dritta?
- **Prova 1**: angolo θ, altezza di G (KG), rollio; missioni torna dritta, instabile, indifferente.
- **Prova 2**: navi pronte (dura, equilibrata, cedevole, indifferente, ingavonata, scuffia), dislocamento, curva GZ, periodo di rollio; missioni ingavonata, periodo, prometacentro.
- **Scopri** (slide 11–44), **Bandiera**: calcoli dalle slide 43–46, quiz, premio.

## Nave-laboratorio (deciso il 9 dicembre 2026)

Le lezioni sono poche, quindi più simulazioni e più realistiche. Il libro resta per teoria, Prevedi, quiz e calcoli; le simulazioni stanno in `laboratorio.html`: la vasca del laboratorio di stabilità a tutto schermo, una sola nave da carico, un modulo per lezione (`?m=modulo`).

- `assets/js/lab/lab.js`: nucleo (vasca, nave con gruppo `assetto` per immersione e assetto, camera, pannelli e levette del visore, realtà aumentata sul telefono).
- `assets/js/lab/stabilita.js`: il laboratorio di stabilità trasversale com'era, senza togliere nulla (lezione 1). Dal libro: pulsante «Apri la nave-laboratorio a tutto schermo» nella Prova 2.
- `assets/js/lab/idrostatiche.js`: lezione 11. Scale dei pescaggi sullo scafo (cifre di 10 cm ogni 20 cm, «M» ai metri), Tm = (TA + TF)/2, tavola delle carene dritte calcolata sulla nave (passo 20 cm: Δ, TPC, MCTC, XB, XCF, KM, KML), interpolazione a passi di 1 cm (slide 15–20), modo «Prova tu», curva della grandezza.
- `fisica.js`: in più `tavolaRiga`, `tavola`, `carenaAssetto`, `assetto(Δ, XG)` (immersione al centro e assetto con B sulla verticale di G).

Fatto il 10 dicembre: `assets/js/lab/diagramma.js` (lezione 2): Varignon con file di contenitori in coperta e zavorra, diagramma con angoli notevoli e tangente GM, criteri IS Code con angolo di allagamento (ventilatore di stiva), riserva di stabilità, coppia inclinante (braccio l₀·cos φ) con equilibrio statico e dinamico, rollio sotto la coppia; tre navi per la slide 26–27 (carica con GM +0,43 che non passa il criterio 30–40°, leggera con GM +0,27 che li passa tutti).

Fatto il 10 dicembre: `assets/js/lab/falla.js` (lezione 3): sei locali (4 stive, sala macchine, cisterna laterale di dritta), permeabilità SOLAS, portata k·S·√(2gh) nel tempo, nave che si immerge/cambia assetto/sbanda, reiterazioni del metodo per imbarco, sottrazione di carena (δTm, B′B″, BM′) con il confronto Δ·GM, esempio delle slide 22–23. Parametro `?c=0…5` per il locale.

Fatto l'11 dicembre: `assets/js/lab/meteo.js` (lezione 4): area laterale dalla geometria della nave, lw1 e lw2, φ0 con il limite 16°/80% ponte, φ1 con le tabelle della slide 12 (r e periodo dall'IS Code, non nelle slide), aree a e b, prova animata vento → onde → raffica; Stockholm: hw dal bordo libero residuo e cronologia.

Fatto l'11 dicembre: `assets/js/lab/sforzi.js` (lezione 5): curve dei pesi e delle spinte sulla nave della vasca, carichi, taglio e momento flettente; condizioni di carico (vuota, zavorra, omogeneo, stive alterne, carico al centro); onda lunga quanto la nave con cresta o cavo al centro o che scorre; scafo che si piega (esagerato) con ponte in trazione/compressione; torsione al mascone solo illustrata. Pesi della nave vuota stimati (non nelle slide).

Fatto l'11 dicembre: `assets/js/lab/tenuta.js` (lezione 6): i sei moti della nave con gli assi; T = 2π·√(I/(Δ·GM)) con KG e due carichi spostabili verso i fianchi; rollio nel tempo nell'onda al traverso (GZ vero, capovolgimento) e curva di risonanza; alette, pinne (velocità e sincronizzazione), casse flume (livello) e a U (flusso d'aria); onda λ ≈ 1,56·T², c, pendio, altezza significativa, scale Douglas e Beaufort. Smorzamenti, π·H/λ, limite 1/7 e Rayleigh non sono nelle slide.

Fatto l'11 dicembre: `assets/js/lab/prova.js` (lezione 7): preparazione con cinque regole da togliere (ormeggi, vento, cisterna lasca, carico sospeso, persone); draft survey con letture a dritta e sinistra, tre formule dell'immersione media, densimetro e Δ = Δ1,025·γ/1,025; sei pesi su rotaie e otto movimenti a 1/3, pendoli letti con «mark» a nave ferma; retta momento–tanα, GM, KG, correzioni, nave vacante, costante nave e soglia del 2%. Nave vera nascosta (anche casuale) da confrontare. Dati della nave e correzione i·ρ/Δ non nelle slide.

Fatto l'11 dicembre, su richiesta (prima della lezione 8): **capitoli del libro** delle lezioni 11, 2–7 (ssets/js/lezioni/NN.js con ssets/js/capitolo.js, stesso schema della lezione 1). La Prova di ogni capitolo è la **casella «Laboratorio digitale»** che apre `laboratorio.html?m=<modulo>&da=<lezione>`. Le **missioni** sono comuni (ssets/js/missioni-lab.js): il laboratorio le spunta da solo (`verifica` in ogni modulo), le salva in `libroNave4.v1 → lezioni[n].lab` con suono, avviso, pannello nel visore e vibrazione del controller; il capitolo le ritrova e contano per la bandiera. Quiz di capitolo 1 e 2 aggiornati. Soluzioni non nelle slide: esercizi della lezione 11 (calcolate con la tavola della slide 13; GM finale con KM a 8,00 m). Lezioni 4, 5, 7 senza esercizi nelle slide: domande dalle definizioni; lezione 6 un calcolo dall'esempio della slide 22.

Fatto l'11 dicembre: `assets/js/lab/spostamento.js` (lezione 8) e il capitolo `lezioni/08.js`: un peso spostabile in X, Y, Z con la sua massa, sei situazioni (coperta → stiva, stiva → coperta, da sinistra a dritta, verso prua, in alto e di lato, bassofondo in chiglia piana); GG′ = p·d/Δ, GM′ = GM ± p·z/Δ, tan φ = p·y/(Δ·GM′) confrontato con l'incrocio sul diagramma (GZ prima e dopo, braccio p·y/Δ·cos φ), CT = p·x/(100·MCTC) con δTA e δTF confrontati con l'assetto vero della nave. Quattro missioni. Le slide non hanno esercizi numerici: capitolo con domande dalle definizioni. Non nelle slide: la nave (Δ 10 000 t, KG 6,50 m, appoppata 42 cm) e le situazioni.

Fatto l'11 dicembre: `assets/js/lab/imbarco.js` (lezione 9) e il capitolo `lezioni/09.js`: quattro stive, coperta e gavone di zavorra da caricare e scaricare rispetto a un carico di partenza; immersione con TPC medio iterato (tabella) e metodo a ritroso; Z′G con Varignon, KM′ dalla tavola, GM′ = KM′ − KG′; assetto col centro di zona XBZ = (Δ′·X′B − Δ·XB)/PTOT, bracci x = XBZ − X, Mx, CT = Mx/MCTC′, δTA, δTF e T′A, T′F confrontate con la nave disegnata (scarti di 1–2 cm). Stive e zavorra si vedono in trasparenza attraverso lo scafo. Quattro missioni. Formule lette dalle immagini delle slide; nessun esercizio numerico nelle slide. Non nelle slide: nave vuota 6000 t con KG 7,8 m, stive, carico di partenza, altezza del carico.

Fatto l'11 dicembre: `assets/js/lab/deformabili.js` (lezione 10): tre modi sulla stessa nave. Pendolari: gru con articolazione a 16 m e braccio di 20 m, Z = articolazione + b·cos α, peso in stiva (spostamento, GG′ = p·z/Δ) o in banchina (imbarco alla quota della testa), braccio fuori bordo con sbandamento. Liquidi: cisterna 15 × 16 × 5 m, riempimento, 0–2 paratie (i′x = n·L·(l/n)³/12), tre liquidi, FSE = w·ix/Δ, GM fluida, niente effetto oltre il 98%, liquido che resta orizzontale col rollio. Scorrevoli: granaglie in stiva, non livellato / livellato / autostivante, declivio 25°, il carico scorre quando il pendio supera il declivio, sbandamento con tan φ = GG′/GM. Mare calmo/mosso/agitato (rollio con un po' di vento al traverso). Capitolo `lezioni/10.js` senza esercizi (quiz dalle definizioni). Non nelle slide: nave, gru, cisterna, stiva, densità, declivio, rollio, regola di scorrimento.

Tutte le lezioni hanno modulo e capitolo. Resta la prova sul visore PICO e sul telefono.

Revisione dell'11 dicembre: tasto «Laboratorio digitale» nell'indice (apre `laboratorio.html?m=stabilita&da=indice`, «Libro» torna all'indice); glossario esteso alle lezioni 2–10 con le sole coppie italiano–inglese delle slide (79 voci); note docente con una doppia pagina sulla nave-laboratorio. Controllati: 313 pagine del libro senza trabocco, gli 11 moduli (avvio, missioni, pannelli del visore, ogni tasto e cursore agli estremi) senza errori.

Revisione del 12 dicembre (laboratorio):
- **Tema chiaro come il libro:** pannello carta e blu notte con l'ocra, scena chiara, pannelli del visore blu con bordo ocra.
- **Valori esagerati:** accanto ai cursori principali c'è una casella in cui si scrive un valore anche oltre il massimo, fino a un limite per modulo.
- **Falla:** più compartimenti allagati insieme e KG della nave modificabile. La nave affonda (riserva di spinta finita o ponte sott'acqua) o si capovolge (nessun equilibrio, GM negativa), con un'animazione fino al fondo della vasca o a chiglia in su.
- **Imbarco:** la nave affonda per troppo carico.
- **Carichi deformabili:** rollio fisico con il periodo proprio (GM fluida con i liquidi); il mare non compare nei pendolari.
- **Tenuta al mare:**
  - linguette per rollio in onda, rollio libero e i sei moti;
  - periodo misurato sul grafico e confrontato con quello calcolato;
  - «Porta in sincronismo»;
  - scritta con il periodo sulla scena;
  - con GM negativa la nave si inclina o si capovolge;
  - nuova missione: rollio libero.
- **Visore:** il tasto laterale passa dal plastico sul tavolo alla vasca vera; in realtà mista si parte dal plastico.

Revisione del 13 dicembre (laboratorio):
- **Falla:** il capovolgimento segue l'equazione del rollio con GZ = KN − KG′·sinθ − TCG·cosθ. La vista passa da prua, con le frecce del peso (G) e della spinta (B) e il valore di GZ; la nave si ferma dove GZ torna a zero, sul fianco o capovolta.
- **Sforzi:** esagerazione della deformazione fino a ×6 col cursore e ×40 nella casella; tasti Deformazione ± nel visore.
- **Carichi deformabili:** al sollevamento g (il punto dove agisce il peso) sale in 1,5 s alla testa della gru e G va in G′, con le tracce tratteggiate.
- **Tutti i moduli:** punti, frecce ed etichette crescono con la distanza della telecamera. In cima al pannello ci sono tre comandi:
  - «Segni ×1 / ×1,5 / ×2»;
  - «Pannello essenziale», che nasconde spiegazioni e note;
  - «Nascondi», che dà tutta la finestra alla scena.

  Le preferenze sono salvate in `libroNave4.lab`.
- **Falla, seconda passata:**
  - «Una falla alla volta» (predefinito) o «Più falle insieme»;
  - cursore del dislocamento della nave integra, 6000–18000 t (casella fino a 20 500);
  - ponte principale sott'acqua, per immersione o per sbandamento → la nave affonda per allagamento progressivo, sbandando di più se era già inclinata;
  - capovolta e ferma, la nave scende piano al fondo (l'aria esce).
  - Esempio: con Δ 16 000 t basta la stiva 1 per farla affondare.
- **Toccare la nave** (mouse, dito o controller col grilletto), meccanismo comune in `lab.js`:
  - `L.afferrabile`, `L.info`, `L.trascina`, `L.inclinaAMano`; gli oggetti con `priorita` vincono sullo scafo.
  - **Stabilità, diagramma:** scafo da inclinare a mano (lasciato oscilla o si capovolge), G da trascinare (KG), punti da toccare.
  - **Meteo:** tocco sullo scafo = fase seguente della prova, G trascinabile.
  - **Tenuta:** inclina e lascia (in rollio libero riparte la misura del periodo), un tocco è una spinta.
  - **Falla:** tocco sullo scafo = falla in quel locale a quell'altezza.
  - **Spostamento:** peso trascinabile (su/giù = altezza, destra/sinistra = in orizzontale).
  - **Imbarco:** carichi ed etichette trascinabili in su o in giù (imbarca o sbarca).
  - **Deformabili:** peso trascinabile (lo solleva), braccio della gru da toccare, scafo inclinabile.
  - **Sforzi:** tocco = cresta sotto quel punto; etichette delle stive trascinabili.
  - **Prova:** tocco su un peso = mossa seguente, sul pendolo = lettura.
  - **Idrostatiche:** tocco = scala dei pescaggi più vicina.
- Suggerimenti in basso e nella guida (`M.tocchi`). Da provare sul PICO con i controller.
- **Menù volante in realtà mista** (`lab.js`, «menù volante»):
  - Legge il pannello della pagina così com'è (`leggiPannello`): una scheda per ogni titolo h2, più «Situazione» (valori e riquadri), «Missioni» e «Visore e plastico».
  - Ci sono tutti i comandi: pulsanti, cursori (barra da scorrere, − e + che si ripetono, il + va oltre il fondo scala dove c'è la casella «oltre»), scelte con ◂ ▸ e caselle di spunta. Le note e le spiegazioni restano solo sullo schermo.
  - Il menù si prende per la barra in alto (grilletto) o con il tasto laterale; la levetta lo avvicina o lo allontana; il tasto A o X lo richiama. «Riduci» lascia solo la barra. Il grafico è appeso a sinistra e si può nascondere.
  - Il plastico si sposta col tasto laterale fuori dal menù; dal menù lo si ingrandisce, rimpicciolisce, alza, abbassa, avvicina, allontana e ruota (`pl`).
  - Dal 2026-12-13 anche in VR (al posto dei pannelli fissi); il tasto laterale non cambia più la scala: lo si fa dalla scheda «Visore e plastico». Prova senza visore: `laboratorio.html?m=…#menu` (`window.menuProva`).
  - Corretto anche un errore: nel visore, lasciando il grilletto dopo aver preso la nave, `selectend` cercava `presa.az.fine`.

## Da fare

- [x] Capitoli delle lezioni 11, 2–7 con la casella del laboratorio.
- [x] Lezione 8 (modulo e capitolo).
- [x] Lezione 9 (modulo e capitolo).
- [x] Lezione 10 (modulo e capitolo).
- [ ] Prova sui visori PICO e sul telefono.
- [ ] Copia «Sito da caricare» quando il libro è pronto da pubblicare.
- **Schede nel pannello dello schermo** (`preparaSchede` in `lab.js`):
  - Lo stato e la frase restano fissi in alto; sotto c'è una fila di schede: Situazione (valori e blocchi senza titolo), Missioni, una per ogni titolo h2, Approfondimenti (i `details`).
  - Si vede una scheda alla volta (classe `fuori-scheda`, solo fuori dal visore); l'ultima scelta resta salvata per ogni modulo in `libroNave4.lab`.
  - Una scheda con tutti i blocchi nascosti sparisce; se era aperta si passa a quella appena comparsa (per esempio un altro caso nei carichi deformabili).
  - Sul telefono le schede scorrono in orizzontale. «Pannello essenziale» e «Nascondi» restano.
