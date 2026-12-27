// La ricerca manuale usa Photon. Il piccolo catalogo dei monumenti serve
// anche offline e non richiede di trasmettere le coordinate dei GPX.
const placeAliases={Nice:'nizza',Menton:'mentone',Paris:'parigi',Marseille:'marsiglia',Lyon:'lione',Strasbourg:'strasburgo',Toulouse:'tolosa',Ajaccio:'aiaccio',Bern:'berna',Genève:'ginevra',Zürich:'zurigo',Basel:'basilea',Luzern:'lucerna',Wien:'vienna',Salzburg:'salisburgo',Ljubljana:'lubiana',Koper:'capodistria',Piran:'pirano',Vaticano:'cittadelvaticano',Berlin:'berlino',München:'monacodibaviera',Köln:'colonia',Frankfurt:'francoforte',Hamburg:'amburgo',Stuttgart:'stoccarda',Nürnberg:'norimberga',Dresden:'dresda',Leipzig:'lipsia',Freiburg:'friburgo',Aachen:'aquisgrana',Trier:'treviri',Regensburg:'ratisbona',Augsburg:'augusta',Konstanz:'costanza',Antwerpen:'anversa',Gent:'gand',Brugge:'bruges',Liège:'liegi',Leuven:'lovanio','Den Haag':'laja',Luxembourg:'lussemburgo',Barcelona:'barcellona',Sevilla:'siviglia',Zaragoza:'saragozza',Córdoba:'cordova',Cádiz:'cadice',Lisboa:'lisbona',Porto:'oporto','Andorra la Vella':'andorra',London:'londra',Edinburgh:'edimburgo',Dublin:'dublino',Zagreb:'zagabria',Split:'spalato',Dubrovnik:'ragusa',Rijeka:'fiume',Pula:'pola',Zadar:'zara',Šibenik:'sebenico',Beograd:'belgrado',Tiranë:'tirana',Durrës:'durazzo',Shkodër:'scutari',Vlorë:'valona',Kotor:'cattaro',Ohrid:'ocrida',Prishtinë:'pristina',Athína:'atene',Thessaloníki:'salonicco',Pátra:'patrasso',Kérkyra:'corfu',Ródos:'rodi',Irákleio:'candia',Thíra:'santorini',Delfoí:'delfi',Kórinthos:'corinto',Spárti:'sparta',Lefkosía:'nicosia',Lemesós:'limassol',Páfos:'pafo',Ammóchostos:'famagosta',Praha:'praga',Plzeň:'pilsen',Warszawa:'varsavia',Kraków:'cracovia',Gdańsk:'danzica',Wrocław:'breslavia',Szczecin:'stettino',Poznań:'posnania',București:'bucarest',Constanța:'costanza',Iași:'jassy',Plovdiv:'filippopoli',København:'copenaghen',Stockholm:'stoccolma',Göteborg:'goteborg',Malmö:'malmo',Tromsø:'tromso',Helsinki:'helsinki',Turku:'turku',Reykjavík:'reykjavik',Tallinn:'tallinn',Rīga:'riga',Vilnius:'vilnius'}
function searchKey(s){
 return typeof Nomi!=='undefined'?Nomi.key(s):s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]/g,'')
}
function placeKeys(p){
 if(typeof Nomi!=='undefined')return Nomi.searchKeys(p.name,p.country)
 return [searchKey(p.name),placeAliases[p.name]].filter(Boolean)
}
function allAtlasPlaces(){
 return typeof Atlas!=='undefined'?Atlas.places():atlasPlaces
}
function mapPlaces(){
 return allAtlasPlaces().map(place=>({place}))
}
function localPlaces(text){
 const q=searchKey(text),exact=[],starts=[]
 for(const p of allAtlasPlaces()){
  const keys=placeKeys(p)
  if(keys.includes(q))exact.push(p)
  else if(keys.some(k=>k.startsWith(q)))starts.push(p)
 }
 return [...exact,...starts]
}
const recentSearches=new Map()
function readPlaces(features){
 const places=[]
 const [minLon,minLat,maxLon,maxLat]=(typeof atlasCatalog!=='undefined'&&atlasCatalog.euBounds)||[-25,34,42,72]
 for(const f of features){
  const p=f?.properties,coords=f?.geometry?.coordinates
  if(!p||typeof p.name!=='string'||!p.name.trim()||!Object.keys(countries).includes(p.countrycode)||
   f.geometry?.type!=='Point'||!Array.isArray(coords)||coords.length!==2||!coords.every(Number.isFinite))continue
  if(p.type!=='city'&&!(p.osm_key==='place'&&['town','village','hamlet','locality','suburb','neighbourhood'].includes(p.osm_value)))continue
  const [lon,lat]=coords
  if(lon<minLon||lon>maxLon||lat<minLat||lat>maxLat)continue
  let region=atlasRegion(lon,lat)
  if(region&&countryOf(region)!==p.countrycode)region=0
  if(!region){
   // Recupera la cella di terra adiacente per i paesi costieri.
   for(const dx of [0,.013,-.013])for(const dy of [0,.01,-.01]){
    const id=atlasRegion(lon+dx,lat+dy)
    if(id&&countryOf(id)===p.countrycode)region||=id
   }
  }
  const name=p.name.trim(),town=typeof p.city==='string'?p.city:name
  const province=[p.county,p.state].find(v=>typeof v==='string'&&v!==town&&v!==name)||''
  places.push({name,coords,region,country:p.countrycode,province,town,source:'Photon'})
 }
 return places
}
async function searchPlaces(text,signal){
 const q=searchKey(text),local=localPlaces(text)
 if(q.length<3||!navigator.onLine)return local
 const key=text.trim().toLowerCase()
 if(recentSearches.has(key))return recentSearches.get(key)
 const alias=typeof Nomi!=='undefined'?Nomi.photonQuery(q):Object.keys(placeAliases).find(n=>placeAliases[n]===q)
 const url=new URL('https://photon.komoot.io/api/')
 url.searchParams.set('q',alias||text.trim())
 url.searchParams.set('lang','default')
 url.searchParams.set('limit','14')
 for(const code of Object.keys(countries))url.searchParams.append('countrycode',code)
 for(const layer of ['city','district','locality'])url.searchParams.append('layer',layer)
 const res=await fetch(url,{signal,credentials:'omit',cache:'no-store',referrerPolicy:'no-referrer'})
 if(!res.ok)throw Error('Ricerca non disponibile')
 const remote=readPlaces((await res.json()).features)
 const results=[]
 const exact=p=>placeKeys(p).includes(q)
 const sameName=(a,b)=>{
  if(searchKey(a.name)===searchKey(b.name))return true
  if(typeof Nomi==='undefined')return false
  return searchKey(Nomi.toItalian(a.name,a.country))===searchKey(Nomi.toItalian(b.name,b.country))
 }
 for(const p of [...remote.filter(exact),...local.filter(exact),...remote,...local]){
  if(results.some(other=>other.country===p.country&&sameName(other,p)&&haversine(other.coords,p.coords)<5000))continue
  results.push(p)
 }
 if(recentSearches.size>=24)recentSearches.delete(recentSearches.keys().next().value)
 recentSearches.set(key,results)
 return results
}
const placeLabel=p=>{
 const shown=typeof displayPlaceName==='function'?displayPlaceName(p.name,p.country):p.name
 const town=p.town?(typeof displayPlaceName==='function'?displayPlaceName(p.town,p.country):p.town):''
 return [shown,town&&town!==shown&&town,p.province,p.country].filter(Boolean).join(' · ')
}
const mapCredits='© EuroGeographics per i confini amministrativi · <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap</a> · <a href="https://www.openstreetmap.org/fixthemap" target="_blank" rel="noopener">Correggi mappa</a>'
const noRide='Il servizio non ha trovato un percorso via terra. Prova un passaggio intermedio.'
const invalidRoute='Il servizio ha restituito una traccia incompleta. Riprova.'
// Valhalla codifica le differenze in milionesimi di grado, latitudine prima.
function decodeLeg(shape){
 if(typeof shape!=='string')throw Error(invalidRoute)
 let i=0,lat=0,lon=0
 function delta(){
  let value=0,shift=0
  while(i<shape.length&&shift<=30){
   const b=shape.charCodeAt(i++)-63
   if(b<0||b>63)break
   value|=(b&31)<<shift
   if(b<32)return (value>>>1)^-(value&1)
   shift+=5
  }
  throw Error(invalidRoute)
 }
 const points=[]
 while(i<shape.length){
  lat+=delta();lon+=delta()
  if(Math.abs(lat)>90000000||Math.abs(lon)>180000000)throw Error(invalidRoute)
  points.push([lon/1e6,lat/1e6])
 }
 if(points.length<2)throw Error(invalidRoute)
 return points
}
function landRoute(trip,points){
 // Verifica anche le singole tratte e le manovre di imbarco/sbarco.
 if(typeof trip?.summary?.has_ferry!=='boolean'||!Array.isArray(trip.legs)||trip.legs.length!==points.length-1||
  trip.legs.some(l=>typeof l?.summary?.has_ferry!=='boolean'))throw Error(invalidRoute)
 if(trip.summary.has_ferry||trip.legs.some(l=>l.summary.has_ferry||l.maneuvers?.some(m=>m.type===28||m.type===29)))
  throw Error('Il percorso proposto include un traghetto. Prova un passaggio intermedio via terra.')
 const length=trip.summary.length
 if(!Number.isFinite(length)||length<.001)throw Error(invalidRoute)
 const segments=trip.legs.map(l=>decodeLeg(l.shape))
 // Un punto sull'altra sponda può essere agganciato a una strada troppo lontana.
 function near([x,y],[u,v]){
  return Math.hypot((x-u)*111320*Math.cos(y*Math.PI/180),(y-v)*111320)<=3000
 }
 if(segments.some((seg,i)=>!near(points[i].coords,seg[0])||!near(points[i+1].coords,seg.at(-1))))
  throw Error('Percorso troppo lontano dalla località scelta. Prova un altro punto.')
 return {segments,estimatedMeters:Math.round(length*1000),declaredMeters:null,kind:'bici',landOnly:true,
  provider:'Valhalla / FOSSGIS · bicycle',attribution:'© OpenStreetMap contributors, ODbL'}
}
let nextRouting=0
function waitForSlot(signal){
 signal?.throwIfAborted()
 const delay=nextRouting-Date.now()
 if(delay<=0)return
 return new Promise((resolve,reject)=>{
  const timer=setTimeout(()=>{signal?.removeEventListener('abort',cancel);resolve()},delay)
  function cancel(){clearTimeout(timer);reject(signal.reason)}
  signal?.addEventListener('abort',cancel,{once:true})
 })
}
async function requestRoute(points,signal,costing='bicycle'){
 while(Date.now()<nextRouting)await waitForSlot(signal)
 signal?.throwIfAborted()
 nextRouting=Date.now()+1100
 const request={
  locations:points.map(({coords:[lon,lat]})=>({lon,lat,search_filter:{exclude_ferry:true}})),
  costing,costing_options:{[costing]:{use_ferry:0,exclude_ferries:true}},
  units:'kilometers',shape_format:'polyline6'
 }
 let response,result
 try{
  response=await fetch('https://valhalla1.openstreetmap.de/route?json='+encodeURIComponent(JSON.stringify(request)),
   {signal,headers:{'X-Client-Id':'TamaRiki'},credentials:'omit',cache:'no-store',referrerPolicy:'strict-origin'})
  if(response.ok||response.status===400)result=await response.json()
 }catch{
  throw Error('Calcolo non disponibile. Controlla la rete e riprova.')
 }
 if(response.status===429)throw Error('Servizio occupato. Riprova tra poco.')
 if(response.status>=500)throw Error('Il servizio di calcolo non risponde. Riprova tra poco.')
 if(result?.error_code===154&&costing==='bicycle')return null
 if([170,171,442,443].includes(result?.error_code))throw Error(noRide)
 if(!response.ok)throw Error('Richiesta rifiutata dal servizio di calcolo. Controlla le località o riprova.')
 return landRoute(result?.trip,points)
}

// L'istanza pubblica limita il profilo bici a 150 km. Per evitare punti in
// mare sui percorsi costieri usiamo il corridoio stradale solo come guida.
// Nessun metro né coordinata del tracciato auto entra nella tappa.
function intermediateTowns(guide,index){
 const track=buildTrack(guide.segments)
 const n=Math.max(2,Math.ceil(track.meters/125000))
 const towns=[]
 for(let i=1;i<n;i++){
  const [lon,lat]=track.at(i/n).point
  let town,best=Infinity
  for(const {place} of index){
   const [x,y]=place.coords
   const distance=haversine([lon,lat],[x,y])/1000
   const score=distance+(place.town===place.name?0:3)
   if(distance<10&&score<best){town=place;best=score}
  }
  // Il punto guida viene agganciato da Valhalla alla rete ciclabile.
  if(!town)town={coords:[lon,lat],name:lat.toFixed(3)+', '+lon.toFixed(3)}
  towns.push(town)
 }
 return towns
}
async function cycleRoute(points,signal,progress=()=>{}){
 if(Date.now()<nextRouting)throw Error('Attendi un secondo e riprova.')
 const distance=pair=>buildTrack([pair.map(p=>p.coords)]).meters
 // Mantieni brevi le richieste GET anche con molti passaggi.
 if(points.length<=10&&distance(points)<=150000){
  const direct=await requestRoute(points,signal)
  if(direct)return direct
 }
 const sections=[]
 for(let i=1;i<points.length;i++){
  const a=points[i-1],b=points[i]
  let stops=[a,b]
  if(distance(stops)>145000||points.length===2){
   progress('Cerco i passaggi via terra…')
   const guide=await requestRoute(stops,signal,'auto')
   stops=[a,...intermediateTowns(guide,mapPlaces()),b]
  }
  for(let j=1;j<stops.length;j++)sections.push([stops[j-1],stops[j]])
 }
 const routes=[]
 for(const pair of sections){
  progress('Calcolo in bici · '+(routes.length+1)+' di '+sections.length)
  const part=await requestRoute(pair,signal)
  if(!part)throw Error('Un tratto supera il limite del servizio. Aggiungi un passaggio intermedio.')
  const previous=routes.at(-1)?.segments.at(-1).at(-1)
  if(previous&&buildTrack([[previous,part.segments[0][0]]]).meters>100)
   throw Error('Le tratte non si raccordano. Prova un passaggio intermedio diverso.')
  routes.push(part)
 }
 return {...routes[0],segments:routes.flatMap(r=>r.segments),
  estimatedMeters:routes.reduce((sum,r)=>sum+r.estimatedMeters,0),
  autoVia:sections.slice(1).filter(([p])=>!points.includes(p)).map(([p])=>p.name)}
}
