# Design del libro «La nave»

Regole da rispettare in tutto il progetto. Se una lezione ha bisogno di un'eccezione, si discute qui prima di scriverla.

## 1. Regole sui contenuti

1. **Unica fonte**: le slide della cartella `Lezioni N - M` (file `.pptx`). Le presentazioni non si modificano mai: si leggono soltanto.
2. **Niente dati inventati**: numeri, formule, esercizi e risultati vengono dalle slide. Ogni paragrafo di contenuto cita la slide di origine con `<cite>slide N</cite>`.
3. **Stessi termini**: italiano e inglese come nelle slide. L'inglese va accanto all'italiano, in corsivo, tra parentesi.
4. **Quando un modello 3D ha bisogno di una misura che le slide non danno** (per esempio la larghezza dello scafo disegnato), la misura è solo grafica: non compare mai come dato e la lezione lo dichiara con una nota «Disegno schematico». Non si usa negli esercizi.
5. **Figure**: si ridisegnano in SVG o in 3D. Non si copiano le figure del libro di testo o di terzi nel sito, così resta pubblicabile.
6. **Unica eccezione alla fonte**: il significato delle bandiere del Codice internazionale dei segnali, che le slide non trattano.

## 2. Stile: quaderno di bordo

### Colori

Sono quelli del template del docente (`#0B2545`, `#13315C`, `#C9A227`, `#E3C878`, `#EEF2F8`, `#D8E0EC`, `#5B6B7C`). Definiti in `assets/css/libro.css` come variabili `:root`. Non si scrivono colori a mano nelle pagine.

| Variabile | Valore | Uso |
| --- | --- | --- |
| `--carta` | `#F6F3E8` | fondo pagina |
| `--carta-2` | `#ECE7D6` | riquadri, tabelle |
| `--griglia` | `#C9D8E6` | quadretti del foglio |
| `--inchiostro` | `#12355B` | testo e linee principali |
| `--inchiostro-2` | `#4A76A8` | linee secondarie |
| `--acqua` | `#2E7DB5` | acqua |
| `--ocra` | `#C8962B` | elemento evidenziato nel disegno |
| `--ocra-testo` | `#7D5A0C` | testo evidenziato |
| `--rosso` | `#B3362B` | limite superato, risposta errata |
| `--verde` | `#2F7A55` | limite rispettato, risposta giusta |

Nelle pagine i colori vivi compaiono soltanto nelle bandiere del Codice. Il colore pieno sta fuori dalle pagine: sala nautica, copertina del volume e modelli 3D.

### Caratteri

File locali in `assets/fonts/`, così il sito funziona senza rete.

| Uso | Carattere |
| --- | --- |
| Titoli | Bitter 700 |
| Testo | Atkinson Hyperlegible 400 e 700 |
| Annotazioni a margine, etichette dei disegni | Architects Daughter (mai per paragrafi interi) |

### Il libro è tutto in 3D

Non ci sono pagine web. Tutto il sito è **un unico libro aperto in una scena 3D**, identico su schermo, LIM e visore: copertina, indice, glossario, bandiere e lezioni. Uscire da una pagina web chiuderebbe la VR, quindi si resta sempre in `index.html`.

- Le pagine si disegnano su tela (`assets/js/pagina.js`) come lista di blocchi. Non si scrive HTML per i contenuti.
- Ogni doppia pagina deve stare nei margini: `trabocco` deve valere 0.
- Si sfoglia con **Avanti** e **Indietro** sulla pagina; su schermo anche con le frecce della tastiera.
- Sotto il formato 0,9 (tablet in verticale, telefono) si legge una pagina alla volta.

### Leggibilità in VR e sulla LIM

Una pagina misura 55 × 75 cm, tela 1200 × 1640 px. Le regole valgono per tutte le lezioni.

- Testo normale 44 px (2 cm sul libro); mai una scritta sotto i 36 px (erano 32 fino a novembre 2026).
- Al massimo circa 120 parole per pagina: se non bastano, si aggiunge una doppia pagina.
- Bottoni alti almeno 76 px (3,5 cm), così si colpiscono col raggio del controller.
- **Niente tastiera**: i numeri si scrivono con il tastierino sulla pagina.
- **Niente cursori né menu**: si usano regolatori ◀ ▶ (tenendo premuto il valore scorre) e bottoni.
- Una sola idea per pagina; nessun testo sopra il modello 3D.

### Disegni 3D

- **Tratti**: tubi sottili (`Tavola.tratto`), perché le linee WebGL sono troppo fini sulla LIM.
- **Nave dipinta**: carena rossa, bagnasciuga nero, murate blu, coperta verde, sovrastrutture bianche (`Scafo.TINTE`). Un pezzo in coordinate di scafo prende la stessa vernice con `Scafo.dipinto(geo)` e `Scafo.vernice()`. Le marche sulla murata sono chiare.
- **Niente luci in scena**: sul visore costano troppo. Il volume viene da `Tavola.cuoci`, che scrive la luce nei vertici, e dai disegni su tela.
- **Mare e cielo**: `Scafo.mare()` porta entrambi; il mare resta trasparente per vedere l'opera viva.
- La forma dello scafo segue il piano di costruzione della lezione 14.
- Ciò che lo studente sta osservando è in ocra. Nient'altro è in ocra.
- La scala è vera quando possibile. Se un fenomeno è troppo piccolo per vedersi, si aggiunge una **lente** 2D a fianco: non si esagera il modello.
- Su schermo il modello sta in una **finestra sulla pagina**, che si ruota trascinando. In VR la finestra si spegne e il modello è davvero intorno allo studente.
- Finiti i tratti, si chiama `Tavola.compatta()`: il visore disegna molto meno.

## 3. Struttura di ogni lezione

File: `assets/js/lezioni/NN.js`, da aggiungere a `index.html`. La lezione è una sezione del libro (`Motore.sezione`) fatta di doppie pagine; ogni doppia pagina dichiara a quale passo appartiene.

| Passo | Contenuto |
| --- | --- |
| 1. Concetto | Idea centrale, una pagina, termini con l'inglese |
| 2. Prevedi | Domanda di `PIANO.md`, una sola scelta |
| 3. Prova | Esperimento 3D e missioni |
| 4. Scopri | Aletta che si solleva: prima la risposta, poi la spiegazione dalle slide |
| 5. Bandiera | Esercizi delle slide, poi la bandiera |

- **Salta**: nessun passaggio blocca, così il docente può presentare il sito. Una doppia pagina dichiara con `richiede` il passaggio da fare prima; se non è fatto, «Avanti» diventa **«Salta»** e ricorda che si perde la bandiera. I passi in cima alla pagina sono sempre cliccabili.
- **Bandiera**: si guadagna solo facendo tutti i passaggi: previsione, tutte le missioni, aletta, tutti gli esercizi. L'ultima pagina dice che cosa manca.
- **Base comune**: ogni nuova lezione usa `Lezione.crea()` (`assets/js/lezione.js`) per missioni, domande, tasto Salta e bandiera, e `Scafo` (`assets/js/scafo.js`) se serve la nave.
- **Lezioni senza esercizi nelle slide**: le domande della Bandiera si ricavano dalle definizioni delle slide, senza dati nuovi, e la pagina lo dichiara.
- La previsione dello studente resta visibile durante la Prova e viene confrontata nello Scopri. Sbagliarla non toglie nulla.
- Negli esercizi, dopo due errori si può vedere la soluzione delle slide: l'esercizio conta come svolto.
- I progressi stanno nel browser (`localStorage`). Se il browser non li salva, la lezione funziona lo stesso.

### Bandiere

Lezione N = N-esima lettera del Codice internazionale dei segnali (1 = A, 2 = B … 18 = R). Si disegnano su tela in `libro.js` quando la lezione viene creata; fino ad allora nella collezione compare solo la cornice con la lettera.

### Quiz di capitolo e note

- `quiz-capitolo.js`: fino a otto esercizi per capitolo, scelti in `SCELTI` tra quelli delle lezioni (`Lezione.esercizi`); nessun dato nuovo. Una sola risposta, scelte mescolate a ogni prova, resta il risultato migliore. I quiz non danno bandiere.
- `note-docente.js`: uso in classe, fonti citate nelle slide, dati da ricontrollare, crediti. Il sito è pubblico: qui non vanno le osservazioni sulle slide.
- Licenze complete in `assets/LICENZE.txt`: da aggiornare se cambiano caratteri o librerie.

## 4. Modalità VR (WebXR)

- Libro, leggio e modellino stanno nella `postazione`, figlia del rig. **Ricentra** (tasto in fondo alla pagina destra, o levetta premuta) la rimette davanti a chi guarda, con una dissolvenza; a grandezza vera riporta anche sulla pedana.
- Modellino: 1,3 m davanti, poco sotto gli occhi. Tasto laterale (grip) per prenderlo e spostarlo con la mano (si segue solo lo spostamento della mano, non la rotazione del polso). Levetta destra avanti e indietro per allontanarlo, di lato per girarlo; levetta sinistra su e giù per alzarlo, di lato per portarlo di lato (con un solo controller, quello fa da levetta destra). Le levette lavorano su un asse alla volta: quello spinto di più resta l'unico attivo finché la levetta non torna al centro, così girando non si allontana. Funzionano anche mentre lo si tiene col tasto laterale. Lo spostamento è salvato e vale per tutte le lezioni; Ricentra lo azzera.
- Libro: si punta e si stringe il tasto laterale per prenderlo e portarlo dove si vuole: segue solo lo spostamento della mano e resta sempre rivolto a chi legge, inclinato quanto lo sguardo, quindi girando il polso non si sposta. Tenendolo, la levetta avanti e indietro lo allontana o lo avvicina lungo lo sguardo (da 0,3 a 3 m), di lato lo ingrandisce o lo rimpicciolisce (da 0,35 a 2,5 volte), un asse alla volta; con la seconda mano sul libro si allarga o si stringe. Posto e misura sono salvati (`vr.libro`), uno per il libro accanto al modellino e uno accanto alla nave; Ricentra rimette il posto, non la misura. Spostato a mano, il libro perde il banco e resta sulla colonna.
- Grandezza vera: levetta sinistra per camminare verso dove si guarda (più veloce a fondo corsa), levetta destra di lato per girare a scatti di 30°, avanti e indietro per salire e scendere (da 0 a 60 m). Con un solo controller, quello cammina. Le pedane restano: grilletto su una pedana per saltarci, levetta premuta per tornare alla pedana.
- Avanti, indietro e di lato si intendono rispetto a dove si guarda (dagli occhi verso l'oggetto, in orizzontale), non agli assi della stanza.
- Telefono in realtà aumentata: la sessione chiede `dom-overlay` e mostra sopra la scena tasti (Comandi, Ricentra, Modellino/Libro, Esci) e due levette disegnate. Levetta sinistra alza e sposta di lato, levetta destra allontana e gira il modellino (o cambia la misura del libro); a grandezza vera camminano e girano come le levette del controller. Un asse alla volta, come sul controller. Il dito sullo schermo arriva al motore come una fonte `screen` con un gamepad i cui assi sono la posizione del tocco: le levette dei controller leggono solo le fonti `tracked-pointer`, altrimenti toccare la scena sposterebbe il modellino. I tocchi su tasti e levette non diventano anche un grilletto (`beforexrselect`). Gesti diretti: un dito sul modellino (o sulla carta del libro, fuori dai pulsanti) lo trascina sul piano orizzontale alla sua altezza; un tocco breve e fermo su una parte del modellino resta un clic. Due dita sullo schermo, fuori da tasti e levette, cambiano la misura (modellino da 0,3 a 2,5 volte, `vr.modS`; libro come prima) e, ruotando, girano il modellino; valgono per ciò che il primo dito trascinava, altrimenti per la scelta Modellino/Libro.
- Mani senza controller (visore, `hand-tracking` facoltativo): il pizzico arriva come il grilletto, dal raggio della mano. Sui pulsanti preme; su modellino e libro (carta fuori dai pulsanti) li prende come il tasto laterale; un pizzico breve e fermo su una parte del modellino è un clic. La seconda mano sul modellino ne cambia misura e giro (volante steso), sul libro la misura. La punta dell'indice preme i pulsanti della pagina toccandoli (anche attraversando la carta); per premere di nuovo si allontana il dito di 2 cm. Nella VR piena le giunture si vedono come palline; in realtà mista no, si vedono le mani vere. Senza levette: Ricentra dal pulsante della pagina, pedane col pizzico.
- **Comandi**: una finestra a schede (`comandi.js`, condiviso con Al comando) li spiega. Ogni scheda ha il disegno schematico del tasto da premere, acceso in oro, con le frecce di cosa fa, e il testo accanto. Tre serie: telefono, controller e mani (`SCHEDE` in `motore.js`). Sul telefono è sopra lo schermo e si può passare a «Controller» o «Mani»; nel visore mostra le schede delle mani se una mano senza controller è collegata, altrimenti quelle del controller;  è un foglio a un metro davanti agli occhi: col raggio si puntano schede, Indietro, Avanti e Chiudi, la levetta di lato sfoglia, il grilletto fuori dal foglio lo chiude. Compare da sola la prima volta (`vr.guida`), poi col tasto Comandi accanto a Ricentra in fondo alla pagina destra.
- Su schermo: si trascina la carta o il tavolo per spostare il libro, rotella o due dita per ingrandirlo (da 0,6 a 3 volte), doppio clic fuori dai bottoni per tornare all'inquadratura iniziale. Dentro la finestra 3D trascinare e rotella muovono il modello, come prima.
- Nessuna scritta sotto i 36 px (`Pagina.MINIMO`): `Pagina.font` alza da sé le misure più piccole, citazioni comprese, e l'interlinea le segue. Su un portatile da 1366 px sono circa 12,5 px di schermo. Vale anche per le **etichette dei modelli** nella finestra: il motore le ingrandisce quanto serve a ogni fotogramma (`etichetteLeggibili`), quindi non rimpiccioliscono allontanando la vista; a grandezza vera in VR tornano alla loro misura. Le scritte disegnate su una tela 3D (carta nautica, rose) vanno dimensionate a mano: contare i pixel di pagina che occupano nella vista iniziale. All'inizio il modello e le sue etichette devono stare tutti nella finestra. Un bottone con una scritta troppo lunga la manda a capo e la fila di bottoni si alza quanto serve; le scritte che escono comunque dal bottone finiscono in `Pagina.stretti`, per il collaudo. Si va a capo anche dopo un trattino tra lettere.

Il pulsante **Entra in VR** vale per tutto il libro, non per il singolo esperimento. Il codice è in `assets/js/motore.js`: un solo modo di puntare per dito, mouse e controller, quindi ogni pagina funziona ovunque senza lavoro in più.

- **Comandi**: si punta col controller e si preme il grilletto. Vale per i bottoni della pagina e per il teletrasporto.
- **Libro**: su un leggio davanti allo studente, perpendicolare allo sguardo, alto in base a chi lo usa (in piedi o seduto). **Esci VR** è in fondo alla pagina sinistra.
- **Sala nautica** (`assets/js/ambiente.js`): stanza con oblò, carta, salvagente, ruota e stemma del docente. Il libro poggia in basso su un piano inclinato sopra un tavolo vero, mai sospeso; la simulazione si alza dalla pagina in un fascio di luce. Su schermo si vede il tavolo da carteggio. La carta nautica è solo arredo: non contiene dati.
- **Modelli che si toccano**: `mondo.tocchi(vista)` dà gli oggetti ('schermo', 'mini', 'vera'). `userData.tocco` è un clic: arriva `t:id1,id2` all'azione della pagina. La sfera d'oro (`Tavola.maniglia`) si trascina: `mondo.trascina(id, 0, 0, info)`, poi `lascia:id`. `mondo.sopra(ids)` accende ciò che si sta puntando. Su schermo vale la stessa regola, dentro la finestra.
- **Due regole per muovere le cose** (novembre 2026):
  - Se l'animazione serve solo a scorrere un valore o un tempo (velocità, carico, pressione, avanzamento di un ciclo, passaggio fra forme), si usa il **cursore sulla pagina**: `Lezione.cursore(id, nome, valore, x, min, max, da, a)` dà il blocco `cursore` (con `tacche` facoltative, frazioni 0–1); l'azione riceve `sl:id:f` mentre si trascina e `sl:id:fine` al rilascio, e `Lezione.letto(azione, id, min, max, passo)` lo converte. Funziona col mouse, col dito e col controller.
  - Se c'è un oggetto che si sposta davvero, la sfera d'oro sta **sull'oggetto e si muove con lui**, e `userData.vincolo` dice come: `{ asse: [x, y, z] }` (arriva `info.s`), `{ piano: [nx, ny, nz] }` (`info.v`, `info.p`), `{ giro: [ax, ay, az], centro }` (`info.ang`, destrorso), `{ sfera: { centro, r } }` (`info.p`). Le misure sono nel riferimento del modello (radice o modellino, oppure il primo antenato con `userData.telaio`), quindi la presa segue il puntatore comunque si giri la vista. A ogni passo il motore riparte da dove la lezione ha messo la sfera: i limiti la fermano senza scarti. Per i valori a scatti conviene scegliere il passo più vicino al puntatore (vedi lezioni 8, 9, 14, 15 e 11).
  - Niente più sfere fisse da tirare «a destra»: lo spostamento in pixel dipendeva da come era girato il modello.
- **Più simulazioni per lezione**: ogni doppia pagina può avere un `mondo`, anche nel Concetto e nello Scopri. `Lezione.simula(cfg)` crea una simulazione in più con poco codice, `Lezione.finestra(h)` mette la finestra sulla pagina. La lezione 1 è il modello da seguire; ogni lezione deve avere almeno un comando sul modello stesso.
- **Durante la Prova**: dal libro si alza lentamente un **modellino** che si gira tenendo premuto il grilletto e ruotando la mano. Ogni lezione con modello 3D lo fornisce come `mondo.modellino`, con tratti più spessi: alla scala ridotta i tratti normali sparirebbero. Una lezione può avere due Prove con due `mondo` diversi: cambiando pagina il visore rimette modellino, modello e pedane del mondo nuovo.
- **Grandezza vera**: il bottone sulla pagina porta, con una dissolvenza, al modello in scala 1:1; il libro si sposta di lato per non coprire la vista. Lo stesso bottone riporta al modellino.
- **Spostamento**: teletrasporto sulle pedane, con una breve dissolvenza, oppure a grandezza vera con le levette (vedi sopra). La rotazione è a scatti, mai continua.
- **Comfort**: la visuale non si muove mai da sola, solo quando lo studente muove la levetta. Si muovono gli oggetti, lentamente. Niente rollio della visuale: rollio e oscillazioni si mostrano solo sul modellino, mai a grandezza vera.
- **Compatibilità**: solo WebXR standard, nessun codice per una marca o un modello di visore. Tutto si fa col grilletto (evento `select`), che ogni controller ha; tasto laterale e levette sono comodità in più (prendere libro e modellino, camminare). Basta un visore con un browser che supporti WebXR.
- **Requisito tecnico**: WebXR funziona solo in HTTPS (o su `localhost`). Aperto da file, il sito mostra il pulsante disattivato e spiega il motivo.

## 5. Tecnica

- **Sito statico senza installazioni**: HTML, CSS e JavaScript. Si apre anche con doppio clic su `index.html`.
- **Sito pubblico**: può stare online senza accesso riservato. Pubblico: tutte le lezioni sono per la classe seconda.
- **Three.js r158** in `assets/vendor/three.min.js`, caricato con `<script>` classico: i moduli ES non funzionano aperti da file. Niente CDN nelle pagine.
- **Pubblicazione**: solo dopo aver completato tutte le 18 lezioni di Logistica.
- **Numerazione**: lezioni e capitoli seguono le slide di Logistica del terzo anno (`CAPITOLI` e `LEZIONI` in `libro.js`). Le lezioni solo di STA (scafo in legno, navigazione, meteorologia, legislazione, porti) sono in `assets/js/lezioni/solo-STA/` con il loro vecchio numero e non vengono caricate.

```
Libro nave 3D/
├── index.html            l'unica pagina: carica il libro
├── design.md  PIANO.md
└── assets/
    ├── css/libro.css     caratteri e barra sopra la scena
    ├── js/pagina.js      impaginazione delle pagine su tela
    ├── js/motore.js      libro 3D, sfoglio, puntamento, finestra, VR
    ├── js/tavola3d.js    tratto blu, scatole, etichette, pedane
    ├── js/libro.js       dati del libro, progressi, bandiere
    ├── js/sezioni.js     copertina, indice, bandiere, glossario
    ├── js/glossario-dati.js
    ├── js/lezioni/NN.js  doppie pagine ed esperimento della lezione
    ├── fonts/  vendor/
```

## 6. Lingua e tono

Italiano semplice, frasi brevi, rivolto allo studente con il «tu». Formule e unità come nelle slide: virgola decimale, `mm`, `kg/m³`. I titoli descrivono l'argomento, senza punti esclamativi.

## Differenze del quarto anno

- Titolo in copertina «La stabilità», sottotitolo «quaderno di bordo · quarto anno»; chiave di salvataggio `libroNave4.v1`.
- In più `assets/js/fisica.js` (copia da `Esperienze VR\Stabilità trasversale`): idrostatica e rollio della nave da carico.
- Nella scena della lezione 1 i punti K, B, B₁, G, M, prometacentro e Z, le frecce di peso e spinta e il braccio GZ sono disegnati sopra lo scafo (senza prova di profondità), con i colori del laboratorio: M e GZ ocra, prometacentro grigio.
- Vista «sezione»: mezza nave di prua, tagliata al centro, vista da poppa (dritta a destra). Vista «intera»: nave completa con il modellino in scala.