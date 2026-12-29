/* תוכנית 30 יום מסתגלת: בוחרת תרגילים לפי התקדמות, חוזרת על מה שהתקשו בו ומעלה קושי בהדרגה */
(function(){
  var PHASES = [
    { from:1,  to:7,  name:'יסודות: גוף ומחשבה', cats:['physical','cognitive'] },
    { from:8,  to:14, name:'כעס וגבולות',        cats:['anger','assertive'] },
    { from:15, to:21, name:'איום ומציאות',        cats:['threat','realistic'] },
    { from:22, to:30, name:'שילוב ולחץ',          cats:['realistic','threat','anger','assertive'] }
  ];

  function all(){ return (window.AIMUN_EXERCISES||[]); }
  function byId(id){ var a = all(); for (var i=0;i<a.length;i++) if (a[i].id===id) return a[i]; return null; }
  function phaseOf(n){
    for (var i=0;i<PHASES.length;i++) if (n >= PHASES[i].from && n <= PHASES[i].to) return PHASES[i];
    return PHASES[PHASES.length-1];
  }

  function levelCap(n, state){
    var cap = n <= 4 ? 1 : (n <= 18 ? 2 : 3);
    var hist = (state.history||[]).slice(-3);
    if (hist.length === 3){
      var avg = hist.reduce(function(a,h){ return a + (h.pre - h.post); }, 0)/3;
      var clean = hist.every(function(h){ return !h.practice || h.practice.score >= 60; });
      if (avg >= 2.5 && clean && cap < 3) cap++;
    }
    return cap;
  }

  /* תרגיל שהתקשו בו: דירוג גבוה בסיום או ביצוע חלקי */
  function struggled(s){ return !!s && (s.lastPost >= 7 || s.lastScore < 60); }

  function avgScore(id, state){
    var s = state.stats[id];
    if (!s || !s.n) return null;
    return (s.sumPre - s.sumPost) / s.n;
  }

  function bias(cat, focus){
    if (focus === 'all' || !focus) return 0;
    if (focus === 'anger' && (cat==='anger'||cat==='assertive')) return 2;
    if (focus === 'threat' && (cat==='threat'||cat==='realistic')) return 2;
    if (focus === 'assertive' && cat==='assertive') return 3;
    if (focus === 'calm' && cat==='physical') return 2;
    return 0;
  }

  function forDay(n, state){
    state = state || window.Store.get();
    var prof = state.profile || {};
    var sel = prof.cats || [];
    var inSel = function(cat){ return !sel.length || sel.indexOf(cat) >= 0; };
    var ph = phaseOf(n), cap = levelCap(n, state), focus = prof.focus;
    var budget = (prof.minutes || 15) === 10 ? 11 : 15;
    var pool = all().filter(function(e){ return e.level <= cap && inSel(e.cat); });
    var picked = [], used = 0;

    function take(e, slot){
      if (!e || used + e.minutes > budget || picked.some(function(x){ return x.id===e.id; })) return false;
      picked.push({ id:e.id, slot: slot }); used += e.minutes; return true;
    }
    function first(list, slot){ for (var i=0;i<list.length;i++) if (take(list[i], slot)) return; }
    function seen(e){ var s = state.stats[e.id]; return s ? s.n : 0; }
    function order(a,b){
      return (seen(a)-seen(b)) || (bias(b.cat,focus)-bias(a.cat,focus)) || (b.level-a.level) || (all().indexOf(a)-all().indexOf(b));
    }

    /* 1. חזרה על מה שהתקשו בו */
    first(all().filter(function(e){
      var s = state.stats[e.id];
      return inSel(e.cat) && struggled(s) && n > (s.lastDay||0);
    }).sort(function(a,b){ return state.stats[a.id].lastDay - state.stats[b.id].lastDay; }), 'חזרה');

    /* 2. פתיחה גופנית קצרה */
    var phys = pool.filter(function(e){ return e.cat==='physical' && e.minutes <= 5; });
    phys.sort(function(a,b){ return (seen(a)-seen(b)) || ((all().indexOf(a)+n*3)%17) - ((all().indexOf(b)+n*3)%17); });
    first(phys, 'פתיחה');

    /* 3. ליבה מהשלב, לסירוגין בין הקטגוריות */
    var cats = ph.cats.filter(function(c){ return c!=='physical' && inSel(c); });
    if (!cats.length) cats = (sel.length ? sel : ph.cats).filter(function(c){ return c!=='physical'; });
    if (!cats.length) cats = ph.cats.slice();
    var main = cats[n % cats.length];
    first(pool.filter(function(e){ return e.cat===main; }).sort(order), 'ליבה');

    /* 4. השלמה עד הזמן היומי */
    var rest = (sel.length ? pool.slice() : pool.filter(function(e){ return ph.cats.indexOf(e.cat)>=0; })).sort(order)
      .concat(pool.slice().sort(order));
    for (var i=0;i<rest.length && used < budget-1;i++) take(rest[i], 'המשך');

    var items = picked.map(function(p){ return byId(p.id); });
    return { day:n, phase:ph, level:cap, items:items, minutes:used, slots:picked };
  }

  /* התוכנית של היום נקבעת פעם אחת, כדי שלא תשתנה באמצע האימון */
  function today(){
    var state = window.Store.get(), n = state.day;
    var key = ((state.profile.cats||[]).slice().sort().join(',')) + '|' + (state.profile.minutes||15);
    if (!state.plans) state.plans = {};
    var c = state.plans[n];
    var started = state.days[n] && state.days[n].ids.length;
    if (c && (c.key === key || started) && c.ids.every(byId)){
      var items = c.ids.map(byId);
      return { day:n, phase:phaseOf(n), level:c.level, items:items, minutes:items.reduce(function(a,e){ return a+e.minutes; },0) };
    }
    var p = forDay(n, state);
    state.plans[n] = { key:key, level:p.level, ids:p.items.map(function(e){ return e.id; }) };
    window.Store.save();
    return p;
  }

  function stats(state){
    state = state || window.Store.get();
    var done = Object.keys(state.days||{}).filter(function(k){ return state.days[k].done; }).length;
    return {
      daysDone: done,
      current: state.day,
      total: 30,
      exercisesDone: (state.history||[]).length,
      distinct: Object.keys(state.stats||{}).length
    };
  }

  window.Plan = { today: today, struggled: struggled, forDay: forDay, phaseOf: phaseOf, levelCap: levelCap, stats: stats, byId: byId, all: all };
})();
