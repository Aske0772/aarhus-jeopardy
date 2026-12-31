// Alt indhold i spillet ligger her: navne, spørgsmål, battles og sange.
// Ændrer du en tekst, siger stemmen stadig den gamle, til lydfilen i audio/vo/ (samme id) er skiftet.

export const SPILLERE = ['Iller', 'Jyt Dyt', 'Spinaten'];
export const NAVNE_LYD = { 'Iller': 'n_iller', 'Jyt Dyt': 'n_jytdyt', 'Spinaten': 'n_spinaten' };

// Holdnavnene på hjulet. Hvert navn har sin egen knaplyd (audio/sfx/h_<id>.mp3)
// og fire stemmelinjer: d_ (dåb), k_ (kald), p_ (point) og v_ (vinder).
export const HOLDNAVNE = [
  { id: 'vaadefis', navn: 'Våde Fis' },
  { id: 'stivkuling', navn: 'Stiv Kuling' },
  { id: 'bollebanden', navn: 'Bollebanden' },
  { id: 'brunstigeelge', navn: 'Brunstige Elge' },
  { id: 'morgenrejsningen', navn: 'Morgenrejsningen' },
  { id: 'noeddeknaekkerne', navn: 'Nøddeknækkerne' },
  { id: 'slappepoelser', navn: 'Slappe Pølser' },
  { id: 'bagdoersbanden', navn: 'Bagdørsbanden' },
  { id: 'numsegnubberne', navn: 'Numsegnubberne' },
  { id: 'koldekugler', navn: 'Kolde Kugler' },
];
// Én farve pr. spiller, i rækkefølge: [klar, mørk, lys]
export const FARVER = [['#1b57f0', '#0b2f9c', '#8fb0ff'], ['#e3242b', '#8f0f17', '#ff9a9d'], ['#7a2be0', '#3f0f8a', '#cdaaff'], ['#d65f00', '#7c3500', '#ffc08a'], ['#c4156c', '#6e063a', '#ff9acb'], ['#08848a', '#034a4e', '#8be0e4']];

export const KATEGORIER = [
  {
    id: 'sf', navn: 'Sandt eller falsk', kort: 'Sandt falsk', type: 'sandt', farve: '#f4b41a',
    spm: [
      { id: 'sf1', point: 250, om: 'Spinaten', tekst: 'Spinaten har været i arresten i 1 dag, fordi han sov under juletræet i Bruuns Galleri.' },
      { id: 'sf2', point: 250, om: 'Jyt Dyt', tekst: 'Jyt Dyt har kysset med Kesi.' },
      { id: 'sf3', point: 250, om: 'Iller', tekst: 'Illers craving er franske hotdogs.' },
      { id: 'sf5', point: 250, om: 'Aske', tekst: 'Aske har tjent 2600 kr. på at sælge Pokémon-kort.' },
      { id: 'sf7', point: 250, om: 'Spinaten', tekst: 'Spinaten var engang til en fest, hvor han pissede i en gummistøvle og satte gummistøvlen ind i skabet igen, hvor han fandt den.' },
      { id: 'sf8', point: 250, om: 'Iller', tekst: 'Iller er blevet smidt ud af en natklub.' },
    ],
  },
  {
    id: 'aa', navn: 'Er du århusianer?', kort: 'Århus', type: 'fakta', farve: '#f6f1e3',
    spm: [
      { id: 'aa1', point: 100, tekst: 'Hvad står AGF for?', svar: 'Aarhus Gymnastikforening' },
      { id: 'aa2', point: 200, tekst: 'Hvad hedder forlystelsesparken i Aarhus?', svar: 'Tivoli Friheden' },
      { id: 'aa3', point: 300, tekst: 'Hvad hedder det populære skovområde nord for Aarhus, hvor Den Permanente ligger?', svar: 'Riis Skov' },
      { id: 'aa4', point: 400, tekst: 'Hvad hedder den historiske bygning, der ligger midt på Store Torv og er Danmarks længste kirke?', svar: 'Aarhus Domkirke' },
      { id: 'aa5', point: 500, tekst: 'I hvilket år skiftede kommunen officielt stavemåde fra Århus til Aarhus?', svar: '2011' },
    ],
  },
  {
    id: 'hit', navn: 'Danske hits 2005–2010', kort: 'Hits', type: 'sang', farve: '#ff86ab',
    spm: [
      { id: 'hit1', point: 100, tekst: 'Hvem synger denne sang?', svar: 'Medina', sang: { titel: 'Kun for mig', kunstner: 'Medina', aar: 2008 } },
      { id: 'hit2', point: 200, tekst: 'Hvem synger denne sang?', svar: 'Nik & Jay', sang: { titel: 'Boing!', kunstner: 'Nik & Jay', aar: 2006 } },
      { id: 'hit3', point: 300, tekst: 'Hvem synger denne sang?', svar: 'Sys Bjerre', sang: { titel: 'Malene', kunstner: 'Sys Bjerre', aar: 2008 } },
      { id: 'hit4', point: 400, tekst: 'Hvem synger denne sang?', svar: 'Ufo Yepha', sang: { titel: 'Hængekøjen', kunstner: 'Ufo Yepha', aar: 2006 } },
      { id: 'hit5', point: 500, tekst: 'Hvem synger denne sang?', svar: 'Peter Sommer', sang: { titel: 'Til rotterne, til kragerne, til hundene', kunstner: 'Peter Sommer', aar: 2008 } },
    ],
  },
  {
    id: 'bb', navn: 'Fun facts om børn', kort: 'Børn', type: 'million', farve: '#ffb48a',
    spm: [
      { id: 'bb1', point: 100, tekst: 'Hvor mange mælketænder får et barn normalt?', valg: ['16', '20', '24', '28'], rigtig: 1 },
      { id: 'bb2', point: 200, tekst: 'Hvor mange knogler har en nyfødt baby cirka?', valg: ['150', '206', '230', '300'], rigtig: 3 },
      { id: 'bb3', point: 300, tekst: 'Hvad består en nyfødt babys knæskaller primært af?', valg: ['Brusk', 'Fedtvæv', 'Knoglevæv', 'Muskelvæv'], rigtig: 0 },
      { id: 'bb4', point: 400, tekst: 'Hvad kaldes de bløde områder på en babys kranium?', valg: ['Alveoler', 'Menisker', 'Fontaneller', 'Follikler'], rigtig: 2 },
      { id: 'bb5', point: 500, tekst: 'Hvad hedder den medfødte refleks, hvor en baby forskrækkes og spreder armene?', valg: ['Babinski-refleksen', 'Moro-refleksen', 'Galant-refleksen', 'Landau-refleksen'], rigtig: 1 },
    ],
  },
  {
    id: 'ti', navn: 'Mest tilbøjelig til', kort: 'Mest tilb.', type: 'navn', farve: '#c3b0ff',
    spm: [
      { id: 'ti1', point: 100, tekst: 'Hvem er mest tilbøjelig til at falde i søvn før midnat?' },
      { id: 'ti2', point: 200, tekst: 'Hvem er mest tilbøjelig til at bruge hele lønnen på noget fuldstændig ligegyldigt?' },
      { id: 'ti3', point: 300, tekst: 'Hvem er mest tilbøjelig til at fare vild på vej hjem fra byen?' },
      { id: 'ti4', point: 400, tekst: 'Hvem er mest tilbøjelig til at blive smidt ud af en bodega?' },
      { id: 'ti5', point: 500, tekst: 'Hvem er mest tilbøjelig til at ende i et realityprogram?' },
    ],
  },
];

export const BATTLES = [
  { id: 'b_sang', tekst: 'Hvilken sang er dette?', sangpulje: 'titel' },
  { id: 'b_kunstner', tekst: 'Hvilken kunstner har lavet denne sang?', sangpulje: 'kunstner' },
  { id: 'b_bodega', tekst: 'Den første til at nævne en bodega i Århus.' },
  { id: 'b_bil', tekst: 'Hvilken bil kører værten Aske rundt i?' },
  { id: 'b_astrid', tekst: 'Hvilket supermarked er Astrids yndlings?', ikke: 'Astrid' },
  { id: 'b_spinaten', tekst: 'Spinaten blev engang jagtet af 12 tyrkere, men hvorfor?', ikke: 'Spinaten', note: 'Tættest på vinder. Værten afgør svaret.' },
  { id: 'b_jytdyt', tekst: 'Hvilke dressinger er Jyt Dyts favorit i en fransk hotdog?', ikke: 'Jyt Dyt' },
  { id: 'b_spil', tekst: 'Hvilket spil har værten Aske spillet mest igennem sit liv?' },
  { id: 'b_aeldste', tekst: 'Hvor gammel er den ældste, værten Aske har været sammen med?', note: 'Tættest på vinder.' },
];
export const BATTLE_POINT = 250;

// Der trækkes en tilfældig sang herfra, når battlen er en sang-battle.
export const SANGPULJE = {
  titel: [
    { titel: 'Midt om natten', kunstner: 'Kim Larsen' },
    { titel: 'Smuk som et stjerneskud', kunstner: 'Brødrene Olsen' },
    { titel: 'Barbie Girl', kunstner: 'Aqua' },
    { titel: 'Lidt i fem', kunstner: 'Rasmus Seebach' },
    { titel: 'Tusind stykker', kunstner: 'Anne Linnet' },
  ],
  kunstner: [
    { titel: 'Frk. Escobar', kunstner: 'L.O.C.' },
    { titel: 'Fascination', kunstner: 'Alphabeat' },
    { titel: 'Drømmer jeg?', kunstner: 'Johnny Deluxe' },
    { titel: 'Vilde kaniner', kunstner: 'Gnags' },
    { titel: 'From Paris to Berlin', kunstner: 'Infernal' },
  ],
};

export const VO = ['intro', 'mix_start', 'mix_done', ...Object.values(NAVNE_LYD), 
  ...HOLDNAVNE.flatMap(h => ['d_', 'k_', 'p_', 'v_'].map(f => f + h.id)), 'ok_1', 'ok_2', 'ok_3', 'ok_4', 'no_1', 'no_2', 'no_3', 'no_4',
  'frit', 'uafgjort', 'sidste', 'sandt', 'falsk', 'tilb_intro', 'tilb_svar',
  'baby_intro', 'baby_10', 'baby_slut', 'battle_1', 'battle_2', 'battle_3',
  ...KATEGORIER.flatMap(k => k.spm.flatMap(s => ['fakta', 'sang', 'million'].includes(k.type) ? [s.id, s.id + '_s'] : [s.id])),
  ...BATTLES.map(b => b.id)];
export const SFX = [...HOLDNAVNE.map(h => 'h_' + h.id), 'rigtig', 'forkert', 'jubel', 'aww', 'trommer', 'alarm', 'tik', 'lander', 'vaelg', 'afslor', 'gong', 'ur', 'moenter', 'airhorn', 'pop'];
export const MUSIK = ['lobby', 'taenk', 'battle', 'baby90', 'hjul', 'vinder'];
