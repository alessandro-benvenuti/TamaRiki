// Gestione nomi italiani / originali per città e paesi (mappa, didascalie, ricerca e diario).
const Nomi=(()=>{
 // Mappa nome canonico / variante estera -> esonimo italiano moderno.
 // Non si applica alle località italiane (country === 'IT').
 const ITALIAN={
  // Francia
  Paris:'Parigi',Marseille:'Marsiglia',Lyon:'Lione',Nice:'Nizza',Toulouse:'Tolosa',
  Strasbourg:'Strasburgo',Menton:'Mentone',Toulon:'Tolone',Avignon:'Avignone',
  Dijon:'Digione',Lille:'Lilla',Perpignan:'Perpignano',
  // Svizzera
  'Genève':'Ginevra','Zürich':'Zurigo',Basel:'Basilea','Bâle':'Basilea',
  Bern:'Berna',Berne:'Berna',Lausanne:'Losanna',Luzern:'Lucerna',Lucerne:'Lucerna',
  Fribourg:'Friburgo','St. Gallen':'San Gallo','Sankt Gallen':'San Gallo',
  Chur:'Coira',Schaffhausen:'Sciaffusa',Solothurn:'Soletta',Glarus:'Glarona',
  Schwyz:'Svitto',Zug:'Zugo',Brig:'Briga','Biel/Bienne':'Bienne',
  // Austria
  Wien:'Vienna',Vienna:'Vienna',Salzburg:'Salisburgo',Villach:'Villaco',
  // Slovenia
  Ljubljana:'Lubiana',Koper:'Capodistria',Piran:'Pirano',Izola:"Isola d'Istria",
  Postojna:'Postumia','Portorož':'Portorose',Ankaran:'Ancarano',
  // Germania
  Berlin:'Berlino','München':'Monaco di Baviera',Munich:'Monaco di Baviera',
  Hamburg:'Amburgo','Köln':'Colonia',Cologne:'Colonia',
  Frankfurt:'Francoforte','Frankfurt am Main':'Francoforte',
  'Frankfurt (Oder)':"Francoforte sull'Oder",
  Stuttgart:'Stoccarda','Nürnberg':'Norimberga',Nuremberg:'Norimberga',
  Dresden:'Dresda',Leipzig:'Lipsia',Bremen:'Brema',
  Freiburg:'Friburgo','Freiburg im Breisgau':'Friburgo',
  Aachen:'Aquisgrana',Trier:'Treviri',Regensburg:'Ratisbona',Augsburg:'Augusta',
  Konstanz:'Costanza',Mainz:'Magonza','Lübeck':'Lubecca',Koblenz:'Coblenza',
  Magdeburg:'Magdeburgo',
  // Benelux
  Brussel:'Bruxelles',Brussels:'Bruxelles','Bruxelles - Brussel':'Bruxelles',
  Antwerpen:'Anversa',Antwerp:'Anversa',Gent:'Gand',Ghent:'Gand',
  Brugge:'Bruges','Liège':'Liegi',Leuven:'Lovanio',Oostende:'Ostenda',
  'Den Haag':"L'Aia",'The Hague':"L'Aia","'s-Gravenhage":"L'Aia",
  Luxembourg:'Lussemburgo','Lëtzebuerg':'Lussemburgo',
  // Spagna
  Barcelona:'Barcellona',Sevilla:'Siviglia',Seville:'Siviglia',
  Zaragoza:'Saragozza','Córdoba':'Cordova','Cádiz':'Cadice',
  'A Coruña':'La Coruña','Palma de Mallorca':'Palma di Maiorca',
  // Portogallo
  Lisboa:'Lisbona',Lisbon:'Lisbona',Porto:'Oporto',
  // Regno Unito e Irlanda
  London:'Londra',Edinburgh:'Edimburgo',Dublin:'Dublino',Gibraltar:'Gibilterra',
  // Croazia
  Zagreb:'Zagabria',Split:'Spalato',Rijeka:'Fiume',Zadar:'Zara',Pula:'Pola',
  'Šibenik':'Sebenico',Rovinj:'Rovigno','Poreč':'Parenzo',Umag:'Umago',Opatija:'Abbazia',
  // Balcani occidentali
  Beograd:'Belgrado','Београд':'Belgrado',Belgrade:'Belgrado',
  'Tiranë':'Tirana','Durrës':'Durazzo','Shkodër':'Scutari','Vlorë':'Valona',
  Kotor:'Cattaro',Ohrid:'Ocrida','Prishtinë':'Pristina',Prishtina:'Pristina',
  'Скопје':'Skopje',
  // Grecia, Malta, Cipro
  'Athína':'Atene','Αθήνα':'Atene',Athens:'Atene',
  'Pireás':'Pireo','Πειραιάς':'Pireo',
  'Thessaloníki':'Salonicco','Θεσσαλονίκη':'Salonicco',Thessaloniki:'Salonicco',
  'Pátra':'Patrasso','Πάτρα':'Patrasso',
  'Kérkyra':'Corfù','Κέρκυρα':'Corfù',Corfu:'Corfù',
  'Ródos':'Rodi','Ρόδος':'Rodi',Rhodes:'Rodi',
  'Irákleio':'Candia','Ηράκλειο':'Candia',
  'Thíra':'Santorini','Θήρα':'Santorini',
  'Delfoí':'Delfi','Δελφοί':'Delfi',
  'Kórinthos':'Corinto','Κόρινθος':'Corinto',
  'Spárti':'Sparta','Σπάρτη':'Sparta',
  'Zákynthos':'Zante','Ζάκυνθος':'Zante',
  'Náfplio':'Nauplia','Ναύπλιο':'Nauplia',
  'Mytilíni':'Mitilene','Μυτιλήνη':'Mitilene',
  Valletta:'La Valletta',
  'Lefkosía':'Nicosia','Λευκωσία':'Nicosia',
  'Lemesós':'Limassol','Λεμεσός':'Limassol',
  'Páfos':'Pafo','Πάφος':'Pafo',
  'Ammóchostos':'Famagosta','Αμμόχωστος':'Famagosta',
  'Lárnaka':'Larnaca','Λάρνακα':'Larnaca',
  // Cechia e Slovacchia
  Praha:'Praga',Prague:'Praga','Plzeň':'Pilsen',
  // Polonia
  Warszawa:'Varsavia',Warsaw:'Varsavia','Kraków':'Cracovia','Gdańsk':'Danzica',
  'Wrocław':'Breslavia',Szczecin:'Stettino',Lublin:'Lublino',
  // Romania e Bulgaria
  'București':'Bucarest',Bucharest:'Bucarest','Constanța':'Costanza',
  'София':'Sofia','Пловдив':'Plovdiv','Варна':'Varna','Бургас':'Burgas',
  // Nord Europa e Baltici
  'København':'Copenaghen',Copenhagen:'Copenaghen',Stockholm:'Stoccolma','Rīga':'Riga'
 }

 // Forme compatte per etichette su mappa in italiano dove il nome completo è troppo lungo.
 const MAP_SHORT={
  'Monaco di Baviera':'Monaco',
  "Francoforte sull'Oder":'Francoforte/O.',
  "Isola d'Istria":'Isola'
 }

 // Alias di ricerca aggiuntivi (non modificano il nome mostrato).
 const EXTRA_ALIASES={
  Ajaccio:['aiaccio'],
  Vaticano:['cittadelvaticano'],
  'Andorra la Vella':['andorra'],
  Dubrovnik:['ragusa'],
  'Poznań':['posnania'],
  'Iași':['jassy'],
  Plovdiv:['filippopoli'],
  'Göteborg':['goteborg'],
  'Malmö':['malmo'],
  'Tromsø':['tromso'],
  'Reykjavík':['reykjavik'],
  Bruxelles:['brussel','brussels'],
  'Den Haag':['aia','laja'],
  'München':['monaco'],
  Izola:['isola'],
  Valletta:['valletta'],
  'Irákleio':['heraklion','iraklio'],
  'A Coruña':['coruna','lacoruna']
 }

 // Esonimi italiani che coincidono con comuni italiani reali: non riscrivere la query Photon.
 const AMBIGUOUS_IT=new Set(['augusta','ragusa','monaco','isola','porto','candia'])

 function key(s){
  return String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]/g,'')
 }

 // Tabella inversa chiave italiana -> nome canonico per la riscrittura Photon.
 const PHOTON_MAP=new Map()
 for(const [orig,it] of Object.entries(ITALIAN)){
  // Preferisci il primo nome canonico latino (es. Paris, Athína, Beograd, non varianti inglesi/cirilliche).
  const k=key(it)
  if(!k||AMBIGUOUS_IT.has(k)||PHOTON_MAP.has(k))continue
  if(/^[A-Za-zÀ-ž0-9 '().\/-]+$/.test(orig))PHOTON_MAP.set(k,orig)
 }
 PHOTON_MAP.set('laja','Den Haag')
 PHOTON_MAP.set('aia','Den Haag')
 PHOTON_MAP.set('heraklion','Irákleio')

 function useItalian(){
  return typeof state==='undefined'||!state?.profile||state.profile.italianNames!==false
 }
 function toItalian(name,country=''){
  if(!name||country==='IT')return name||''
  return ITALIAN[name]||name
 }
 function display(name,country='',italian=useItalian()){
  if(!name)return ''
  return italian?toItalian(name,country):name
 }
 function mapShort(name,country='',italian=useItalian()){
  const shown=display(name,country,italian)
  return italian?(MAP_SHORT[shown]||shown):shown
 }
 function searchKeys(name,country=''){
  const keys=new Set()
  const base=key(name)
  if(base)keys.add(base)
  const it=toItalian(name,country)
  const itKey=key(it)
  if(itKey)keys.add(itKey)
  for(const extra of EXTRA_ALIASES[name]||[])keys.add(extra)
  return [...keys]
 }
 function photonQuery(q){
  return PHOTON_MAP.get(q)||null
 }
 return {ITALIAN,MAP_SHORT,EXTRA_ALIASES,useItalian,toItalian,display,mapShort,searchKeys,photonQuery,key}
})()

function displayPlaceName(name,country=''){
 return Nomi.display(name,country)
}
