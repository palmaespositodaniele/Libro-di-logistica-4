/* Missioni della nave-laboratorio, una lista per modulo. Le usano due pagine:
   - laboratorio.html le controlla mentre lo studente lavora (ogni modulo dà la verifica in missioni: { id: funzione })
     e le salva nella memoria del libro (libroNave4.v1, lezioni[n].lab);
   - index.html, nella Prova di ogni capitolo, le mostra e le spunta: contano per la bandiera.
   Solo testi: nessun dato nuovo. */
window.MISSIONI_LAB = {
  stabilita: { lezione: 1, lista: [
    { id: 'instabile', testo: 'Alza G sopra M e guarda la nave sbandare da sola' },
    { id: 'indiff', testo: 'Porta G su M: equilibrio indifferente' },
    { id: 'grande', testo: 'Con una nave stabile, sbanda oltre 30°' },
  ] },
  idrostatiche: { lezione: 11, lista: [
    { id: 'letture', testo: 'Leggi le marche di immersione a poppa e a prua' },
    { id: 'interpola', testo: 'Interpola da solo un valore della tavola (modo Prova)' },
    { id: 'altra', testo: 'Interpola anche una colonna diversa dal dislocamento' },
  ] },
  diagramma: { lezione: 2, lista: [
    { id: 'contenitori', testo: 'Imbarca contenitori in coperta: G sale e la curva cambia' },
    { id: 'coppia', testo: 'Applica una coppia inclinante e trova l\'angolo di equilibrio' },
    { id: 'colpo', testo: 'Applica la coppia di colpo: la nave va oltre, fino all\'equilibrio dinamico' },
    { id: 'ingav', testo: 'Rendi negativa la GM: la curva scende sotto l\'asse' },
  ] },
  falla: { lezione: 3, lista: [
    { id: 'equilibrio', testo: 'Apri una falla e aspetta il nuovo equilibrio' },
    { id: 'laterale', testo: 'Allaga la cisterna laterale: la nave sbanda' },
    { id: 'tampona', testo: 'Tampona una falla prima che il locale sia pieno' },
  ] },
  meteo: { lezione: 4, lista: [
    { id: 'raffica', testo: 'Fai partire vento, onde e raffica' },
    { id: 'promossa', testo: 'Imbarca contenitori e resta dentro il criterio' },
    { id: 'bocciata', testo: 'Carica la nave finché il criterio non è più rispettato' },
  ] },
  sforzi: { lezione: 5, lista: [
    { id: 'cresta', testo: 'Metti la cresta dell\'onda al centro: inarcamento' },
    { id: 'cavo', testo: 'Metti il cavo dell\'onda al centro: insellamento' },
    { id: 'passa', testo: 'Fai passare l\'onda lungo la nave' },
    { id: 'torsione', testo: 'Con mare al mascone, guarda la torsione dello scafo' },
  ] },
  tenuta: { lezione: 6, lista: [
    { id: 'moti', testo: 'Guarda i sei moti della nave' },
    { id: 'libero', testo: 'Misura il periodo di rollio con il rollio libero' },
    { id: 'risonanza', testo: 'Porta il periodo delle onde vicino a quello di rollio' },
    { id: 'pinne', testo: 'Riduci il rollio con le pinne stabilizzatrici' },
    { id: 'casse', testo: 'Prova una cassa antirollio' },
  ] },
  prova: { lezione: 7, lista: [
    { id: 'pronta', testo: 'Prepara la nave: ormeggi, vento, cisterne, pesi sospesi, persone' },
    { id: 'otto', testo: 'Esegui tutti gli otto spostamenti dei pesi' },
    { id: 'retta', testo: 'Ottieni una retta buona e il KG della nave vacante' },
  ] },
  spostamento: { lezione: 8, lista: [
    { id: 'verticale', testo: 'Sposta un peso solo in verticale di almeno 3 m' },
    { id: 'sbanda', testo: 'Sposta un peso di lato e fai sbandare la nave di almeno 3°' },
    { id: 'chiglia', testo: 'Sposta un peso lungo la nave e portala in chiglia piana' },
    { id: 'ingav', testo: 'Alza un peso fino a rendere GM negativa' },
  ] },
  imbarco: { lezione: 9, lista: [
    { id: 'imbarca', testo: 'Imbarca almeno 1500 t in più del carico di partenza' },
    { id: 'sbarca', testo: 'Sbarca almeno 500 t' },
    { id: 'isoclina', testo: 'Imbarca o sbarca almeno 500 t senza cambiare l\'assetto (CT sotto 2 cm)' },
    { id: 'gm', testo: 'Carica in alto finché GM′ scende sotto 0,15 m' },
  ] },
  deformabili: { lezione: 10, lista: [
    { id: 'gancio', testo: 'Solleva un peso con la gru di pochi centimetri e guarda GM' },
    { id: 'paratie', testo: 'Dividi la cisterna in tre superfici con la superficie libera' },
    { id: 'piena', testo: 'Riempi la cisterna oltre il 98%' },
    { id: 'scorre', testo: 'Con il carico non livellato e il mare, fai scorrere le granaglie' },
    { id: 'autostivante', testo: 'Nave autostivante e mare agitato: 10 secondi senza sbandare' },
  ] },
};
