// Minimal service worker: cache the launcher shell so it opens offline.
// The individual apps are fetched live when tapped.
var CACHE='myapps-v1';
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
  // Only handle same-origin launcher files; let app links go straight to network.
  if(url.origin!==self.location.origin)return;
  if(url.pathname.indexOf(self.registration.scope.replace(self.location.origin,''))!==0 &&
     self.registration.scope!==self.location.origin+'/'){/* fallthrough */}
  e.respondWith(
    fetch(e.request).then(function(resp){
      var copy=resp.clone();
      caches.open(CACHE).then(function(c){c.put(e.request,copy).catch(function(){})});
      return resp;
    }).catch(function(){return caches.match(e.request).then(function(r){return r||caches.match('./index.html')})})
  );
});
