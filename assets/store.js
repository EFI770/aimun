/* אחסון מקומי — כל הנתונים נשמרים במכשיר, בלי שרת ובלי חשבון */
(function(){
  var KEY = 'aimun.v1';
  var mem = null;

  function blank(){
    return {
      v: 1,
      started: new Date().toISOString(),
      profile: { focus: 'all', minutes: 15, cats: [] },
      day: 1,
      days: {},          /* { "3": {date, ids:[], done:true} } */
      history: [],       /* [{ts, id, pre, post, score}] */
      stats: {},         /* { id: {n, sumPre, sumPost, lastTs, lastDay, hard} } */
      streak: { last: null, count: 0 }
    };
  }

  function read(){
    if (mem) return mem;
    try {
      var raw = localStorage.getItem(KEY);
      mem = raw ? JSON.parse(raw) : blank();
    } catch(e){ mem = blank(); }
    if (!mem || typeof mem !== 'object') mem = blank();
    if (!mem.stats) mem.stats = {};
    if (!mem.history) mem.history = [];
    if (!mem.days) mem.days = {};
    if (!mem.profile) mem.profile = { focus:'all', minutes:15, cats:[] };
    if (!mem.profile.cats){
      var legacy = { anger:['anger','assertive'], threat:['threat','realistic'], assertive:['assertive'], calm:['physical'], all:[] };
      mem.profile.cats = (legacy[mem.profile.focus] || []).slice();
    }
    if (!mem.day) mem.day = 1;
    return mem;
  }

  function write(){
    try { localStorage.setItem(KEY, JSON.stringify(read())); }
    catch(e){ /* מצב פרטי / אין מקום — ממשיכים בזיכרון */ }
  }

  function todayStr(){
    var d = new Date();
    var m = ('0'+(d.getMonth()+1)).slice(-2), day = ('0'+d.getDate()).slice(-2);
    return d.getFullYear()+'-'+m+'-'+day;
  }

  function touchStreak(){
    var s = read(), t = todayStr();
    if (s.streak.last === t) return;
    var y = new Date(); y.setDate(y.getDate()-1);
    var ym = ('0'+(y.getMonth()+1)).slice(-2), yd = ('0'+y.getDate()).slice(-2);
    var ystr = y.getFullYear()+'-'+ym+'-'+yd;
    s.streak.count = (s.streak.last === ystr) ? (s.streak.count+1) : 1;
    s.streak.last = t;
  }

  function addResult(res){
    var s = read();
    res.ts = res.ts || new Date().toISOString();
    if (!res.day) res.day = s.day;
    s.history.push(res);
    if (s.history.length > 600) s.history = s.history.slice(-600);
    var st = s.stats[res.id] || (s.stats[res.id] = {n:0,sumPre:0,sumPost:0,lastTs:null,lastDay:0,hard:0});
    st.n++;
    st.sumPre += res.pre;
    st.sumPost += res.post;
    st.lastTs = res.ts;
    st.lastDay = s.day;
    st.lastScore = (res.practice && res.practice.score != null) ? res.practice.score : 100;
    st.lastPost = res.post;
    if (res.post >= 7 && res.post >= res.pre) st.hard++; else if (res.post < 6) st.hard = Math.max(0, st.hard-1);
    touchStreak();
    var d = s.days[s.day] || (s.days[s.day] = {date: todayStr(), ids:[], done:false});
    if (d.ids.indexOf(res.id) < 0) d.ids.push(res.id);
    write();
    return st;
  }

  function doneToday(id){
    var s = read();
    var d = s.days[s.day];
    return !!(d && d.ids.indexOf(id) >= 0);
  }

  function dayDone(){
    var s = read(), d = s.days[s.day];
    return !!(d && d.done);
  }

  function completeDay(){
    var s = read();
    var d = s.days[s.day] || (s.days[s.day] = {date: todayStr(), ids:[], done:false});
    d.done = true; d.date = todayStr();
    if (s.day < 30) s.day++;
    write();
  }

  function statsFor(id){
    var s = read();
    return s.stats[id] || null;
  }

  function avgImprove(){
    var s = read(), n = 0, sum = 0;
    s.history.forEach(function(h){ n++; sum += (h.pre - h.post); });
    return n ? sum/n : 0;
  }

  function countDone(){
    var s = read(); return s.history.length;
  }

  function exportJSON(){ return JSON.stringify(read(), null, 2); }

  function importJSON(txt){
    var obj = JSON.parse(txt);
    if (!obj || typeof obj !== 'object' || !obj.history) throw new Error('קובץ לא מתאים');
    mem = obj; write();
  }

  function reset(){ mem = blank(); write(); }

  window.Store = {
    get: read, save: write, blank: blank,
    addResult: addResult, doneToday: doneToday, dayDone: dayDone,
    completeDay: completeDay, statsFor: statsFor,
    avgImprove: avgImprove, countDone: countDone,
    exportJSON: exportJSON, importJSON: importJSON, reset: reset,
    todayStr: todayStr
  };
})();
