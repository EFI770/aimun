/* רשת קודם, ומטמון כשאין חיבור */
var C='aimun-v11';
self.addEventListener('install',function(){self.skipWaiting();});
self.addEventListener('activate',function(e){
  e.waitUntil(caches.keys().then(function(keys){
    return Promise.all(keys.filter(function(k){return k!==C;}).map(function(k){return caches.delete(k);}));
  }).then(function(){return self.clients.claim();}));
});
self.addEventListener('fetch',function(e){
  if(e.request.method!=='GET')return;
  var u;
  try{u=new URL(e.request.url);}catch(err){return;}
  if(u.origin!==self.location.origin)return;
  e.respondWith(fetch(e.request).then(function(r){var c=r.clone();caches.open(C).then(function(k){k.put(e.request,c);});return r;}).catch(function(){return caches.match(e.request,{ignoreSearch:true});}));
});
