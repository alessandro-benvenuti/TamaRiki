const prefix = 'tamariki-' + self.registration.scope + '-'
const appCache = prefix + 'app-v63'
const mapsCache = 'tamariki-maps-v1'
const appFiles = [
  'index.html', 'FONTI.html', 'manifest.webmanifest', 'verticale.css', 'caratteri.js',
  'catalogo.js', 'nomi.js', 'europa-dati.js', 'europa.js', 'percorso.js',
  'archivio.js', 'guardaroba.js', 'musica.js', 'suoni.js', 'app.js', 'diario.js', 'tappa.js',
  'gpx-stats.js', 'gpx.js', 'importa.js', 'obiettivi.js', 'backup.js', 'itinerari.js',
  'paesaggi.js', 'sblocchi.js', 'toscana.js', 'atlante.js',
  'geodati.js', 'monumenti.js', 'dettagli.js', 'italia.js', 'mappe/it.bin',
  'TamaRiki.ttf', 'PixelifySans.ttf',
  ...'bee.mp3 wood.mp3 arrive.wav back.wav birds.mp3 cicada.mp3 cloth.wav cows.mp3 ding.wav error.wav gull.mp3 lake.mp3 level.wav medal.wav night.mp3 owl.mp3 sea.mp3 sparkle.wav tap.wav tower.mp3 wheel.wav wind.mp3'.split(' ').map(name=>'suoni/'+name),
  'Riki.png', 'Bici.png', 'Bici-14.png', 'Verticale.png', 'ciclo.png',
  'icona1.png', 'icona2.png', 'icona3.png', 'icona4.png',
  'atlante-180.png', 'atlante-192.png', 'atlante-512.png'
].map(file => new URL(file, self.registration.scope).href)

const mapsBase = new URL('mappe/', self.registration.scope).href

self.addEventListener('install', event => {
  event.waitUntil(caches.open(appCache).then(cache => cache.addAll(appFiles)).then(() => self.skipWaiting()))
})

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) {
      // Elimina solo vecchie cache dell'app; preserva sempre la cache persistente dei pacchetti mappa.
      if (key.startsWith(prefix) && key !== appCache && key !== mapsCache) {
        await caches.delete(key)
      }
    }
    await self.clients.claim()
  })())
})

// Carica pacchetti mappa on-demand con cache-first persistente e rimozione versioni obsolete.
async function handleMapPack(request) {
  const cache = await caches.open(mapsCache)
  const cached = await cache.match(request.url)
  if (cached) return cached
  try {
    const response = await fetch(request, { cache: 'no-cache' })
    if (response.ok) {
      const base = request.url.split('?')[0]
      // Rendi utilizzabile la risposta anche se il dispositivo è pieno.
      try { await cache.put(request.url, response.clone()) } catch { return response }
      for (const oldReq of await cache.keys()) {
        if (oldReq.url !== request.url && (oldReq.url === base || oldReq.url.startsWith(base + '?'))) {
          await cache.delete(oldReq)
        }
      }
    }
    return response
  } catch {
    return Response.error()
  }
}

// Safari richiede anche pochi byte iniziali per riconoscere un MP3.
// Conserviamo solo risposte intere, separatamente dalla cache obbligatoria.
const songs=new Set(['simplicity','amberlight','moonlight','echoes-of-home'].map(
 name=>new URL('musica/'+name+'.mp3',self.registration.scope).href))
const songsCache='tamariki-musica-v1-'+self.registration.scope
async function audioResponse(request){
 const cache=await caches.open(songsCache)
 let full=await cache.match(request.url)
 if(!full){
  full=await fetch(request.url)
  if(full.status!==200)return full
  try{await cache.put(request.url,full.clone())}catch{/* Spazio insufficiente, riproduci online. */}
 }
 const range=request.headers.get('Range')
 if(!range)return full
 const match=/^bytes=(\d*)-(\d*)$/.exec(range)
 if(!match||(!match[1]&&!match[2]))return full
 const blob=await full.blob(),size=blob.size
 const start=match[1]?Number(match[1]):Math.max(0,size-Number(match[2]))
 const end=match[1]&&match[2]?Math.min(size-1,Number(match[2])):size-1
 if(start>end)return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+size}})
 return new Response(blob.slice(start,end+1),{status:206,headers:{
  'Content-Range':'bytes '+start+'-'+end+'/'+size,'Accept-Ranges':'bytes',
  'Content-Length':String(end-start+1),'Content-Type':'audio/mpeg'
 }})
}

self.addEventListener('fetch', event => {
  if(event.request.method==='GET'&&songs.has(event.request.url)){
    event.respondWith(audioResponse(event.request))
    return
  }
  if (event.request.method !== 'GET') return
  const url = new URL(event.request.url)
  const clean = new URL(event.request.url)
  clean.search = ''
  clean.hash = ''
  const key = clean.href === self.registration.scope ? appFiles[0] : clean.href

  // Pacchetti on-demand in mappe/*.bin (escluso it.bin che sta nel core appCache).
  if (clean.href.startsWith(mapsBase) && clean.href.endsWith('.bin') && !appFiles.includes(key)) {
    event.respondWith(handleMapPack(event.request))
    return
  }

  if (!appFiles.includes(key)) return
  const response = fetch(event.request, { cache: 'no-cache' })
  event.waitUntil(response.then(async result => {
    if (result.ok) {
      const copy = result.clone()
      await (await caches.open(appCache)).put(key, copy)
    }
  }).catch(() => {}))
  const fallback = () => caches.match(key, { cacheName: appCache })
  event.respondWith(response.then(async result => result.ok ? result : (await fallback()) || result,
    async () => (await fallback()) || Response.error()))
})
