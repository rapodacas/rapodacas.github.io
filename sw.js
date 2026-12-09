// Minimal service worker: cache ONLY the launcher shell so it opens offline.
// IMPORTANT: everything else on this origin (every app under rapodacas.github.io,
// e.g. /manger-and-majesty/) goes STRAIGHT TO THE NETWORK and is never cached here,
// so an updated app is never served stale. The scope is the site root ("/"), which
// would otherwise put this worker in front of every app.
var CACHE='myapps-v2';
var SHELL=['./','./index.html','./manifest.json','./icon-180.png','./icon-512.png'];

self.addEventListener('install',function(e){
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(function(c){return c.addAll(SHELL).catch(function(){})}));
});

self.addEventListener('activate',function(e){
  e.waitUntil(caches.keys().then(function(keys){
    return Promise.all(keys.map(function(k){if(k!==CACHE)return caches.delete(k)}));
  }).then(function(){return self.clients.claim()}));
});

self.addEventListener('fetch',function(e){
  if(e.request.method!=='GET')return;
  var url=new URL(e.request.url);
  if(url.origin!==self.location.origin)return;
  // Only intercept the launcher's own shell files; let ALL app pages bypass the worker.
  var p=url.pathname.replace(/^\//,'');  // '', 'index.html', 'manger-and-majesty/...'
  var isShell = p===''||p==='index.html'||p==='manifest.json'||p==='icon-180.png'||p==='icon-512.png';
  if(!isShell) return;                   // apps -> network only, never SW-cached
  e.respondWith(
    fetch(e.request).then(function(resp){
      var copy=resp.clone();
      caches.open(CACHE).then(function(c){c.put(e.request,copy).catch(function(){})});
      return resp;
    }).catch(function(){return caches.match(e.request).then(function(r){return r||caches.match('./index.html')})})
  );
});
