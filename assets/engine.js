/* מנוע התרגול: ווידג'טים אינטראקטיביים ומשוב מבוסס כללים — בלי AI */
(function(){
  var timers = [];

  function el(tag, attrs, kids){
    var n = document.createElement(tag);
    if (attrs) for (var k in attrs){
      if (k === 'class') n.className = attrs[k];
      else if (k === 'html') n.innerHTML = attrs[k];
      else if (k === 'text') n.textContent = attrs[k];
      else if (k.slice(0,2) === 'on') n.addEventListener(k.slice(2), attrs[k]);
      else n.setAttribute(k, attrs[k]);
    }
    (kids||[]).forEach(function(c){ if (c) n.appendChild(c); });
    return n;
  }
  function clear(node){ while (node.firstChild) node.removeChild(node.firstChild); }
  function every(fn, ms){
    var id = setInterval(fn, ms);
    timers.push(id);
    return id;
  }
  function stopAll(){ timers.forEach(clearInterval); timers = []; }
  function mmss(sec){ sec = Math.max(0, Math.round(sec)); var m = Math.floor(sec/60), s = sec%60; return m+':'+('0'+s).slice(-2); }

  /* ---------- נשימה ---------- */
  function breath(ex, host, done){
    var p = ex.practice;
    var phases = [];
    if (p.inhale) phases.push({k:'inhale', label:'שאיפה דרך האף', sec:p.inhale});
    if (p.hold)   phases.push({k:'hold',   label:(p.labels&&p.labels.hold)||'החזקה', sec:p.hold});
    if (p.exhale) phases.push({k:'exhale', label:'נשיפה איטית דרך הפה', sec:p.exhale});
    if (p.hold2)  phases.push({k:'hold2',  label:'החזקה ריקה', sec:p.hold2});
    var cycles = p.cycles || 8;
    var i = 0, left = phases[0].sec, cyclesDone = 0, running = false, iv = null;

    var orb = el('div', {class:'orb', text:'מוכן'});
    var phaseLbl = el('div', {class:'big', style:'margin:14px 0 2px;text-align:center', text:''});
    var cnt = el('div', {class:'small center', text:'0 מתוך '+cycles+' סבבים'});
    var timeLbl = el('div', {class:'tiny center', style:'margin-top:6px', text:'כל סבב: '+phases.reduce(function(a,b){return a+b.sec},0)+' שניות'});
    var btn = el('button', {class:'btn wide', text:'התחל'});
    var skip = el('button', {class:'btn quiet sm', text:'סיים מוקדם'});
    var wrap = el('div', {class:'breathwrap'}, [orb, phaseLbl, cnt, timeLbl,
      el('div', {class:'row', style:'gap:10px;margin-top:16px;width:100%'}, [btn, skip])]);
    if (p.cue) host.appendChild(el('p', {class:'hint', text:p.cue}));
    host.appendChild(wrap);

    function show(){
      var ph = phases[i];
      orb.className = 'orb ' + ph.k;
      orb.textContent = Math.ceil(left);
      phaseLbl.textContent = ph.label;
      cnt.textContent = cyclesDone + ' מתוך ' + cycles + ' סבבים';
    }
    function tick(){
      left -= 0.1;
      if (left <= 0){
        i++;
        if (i >= phases.length){
          i = 0; cyclesDone++;
          if (cyclesDone >= cycles){ finish(); return; }
        }
        left = phases[i].sec;
      }
      show();
    }
    function start(){
      running = true; btn.textContent = 'השהה';
      if (!iv) iv = every(tick, 100);
      show();
    }
    function pause(){ running = false; btn.textContent = 'המשך'; if (iv){ clearInterval(iv); iv = null; } }
    function finish(){
      running = false;
      if (iv){ clearInterval(iv); iv = null; }
      btn.disabled = true; skip.disabled = true;
      btn.textContent = 'הסתיים';
      orb.className = 'orb inhale'; orb.textContent = '✓';
      phaseLbl.textContent = 'סיימת ' + cyclesDone + ' סבבים';
      done({type:'breath', score: Math.min(100, Math.round(cyclesDone/cycles*100)),
            summary: cyclesDone + ' מתוך ' + cycles + ' סבבי נשימה'});
    }
    btn.addEventListener('click', function(){ running ? pause() : start(); });
    skip.addEventListener('click', function(){
      if (iv){ clearInterval(iv); iv = null; }
      var score = Math.min(100, Math.round(cyclesDone/cycles*100));
      done({type:'breath', score: score, summary:'הושלמו ' + cyclesDone + ' סבבים'});
    });
  }

  /* ---------- רצף שלבים מתוזמן ---------- */
  function sequence(ex, host, done){
    var p = ex.practice;
    var items = p.items, rounds = p.rounds || 1;
    var total = items.length * rounds;
    var idx = 0, left = items[0].sec, running = false, iv = null, doneCount = 0;

    var title = el('div', {class:'big', text:''});
    var cue = el('div', {class:'small', style:'margin:6px 0 12px;min-height:20px', text:''});
    var big = el('div', {class:'timerbig center', text:mmss(items[0].sec)});
    var prog = el('div', {class:'progressbar'}, [el('i', {style:'width:0%'})]);
    var stepLbl = el('div', {class:'tiny center', text:'שלב 1 מתוך '+total});
    var btn = el('button', {class:'btn', type:'button', text:'התחל'});
    var next = el('button', {class:'btn quiet sm', type:'button', text:'הבא'});
    var prev = el('button', {class:'btn quiet sm', type:'button', text:'→ שלב קודם'});
    host.appendChild(el('div', {class:'card flat'}, [title, cue, big, prog, stepLbl,
      el('div', {class:'row wrap', style:'margin-top:12px'}, [btn, next]),
      el('div', {class:'row', style:'margin-top:8px'}, [prev])]));

    function item(){ return items[idx % items.length]; }
    function show(){
      var it = item();
      title.textContent = it.label;
      cue.textContent = it.cue || '';
      big.textContent = it.sec ? mmss(left) : '✓';
      stepLbl.textContent = 'שלב ' + (idx+1) + ' מתוך ' + total;
      prog.firstChild.style.width = Math.round(idx/total*100) + '%';
    }
    function advance(){
      doneCount = Math.max(doneCount, idx+1);
      idx++;
      if (idx >= total){ finish(); return; }
      left = item().sec;
      show();
    }
    function tick(){
      left -= 0.1;
      if (left <= 0){ advance(); return; }
      big.textContent = mmss(left);
    }
    function start(){
      running = true; btn.textContent = 'השהה';
      if (!iv) iv = every(tick, 100);
    }
    function pause(){ running = false; btn.textContent = 'המשך'; if (iv){ clearInterval(iv); iv=null; } }
    function finish(){
      running = false;
      if (iv){ clearInterval(iv); iv = null; }
      btn.disabled = true; next.disabled = true;
      title.textContent = 'סיימת את הרצף';
      cue.textContent = '';
      big.textContent = '✓';
      prog.firstChild.style.width = '100%';
      done({type:'sequence', score: Math.round(doneCount/total*100), summary: doneCount + ' מתוך ' + total + ' שלבים'});
    }
    function back(){
      if (idx <= 0) return;
      pause();
      idx--;
      left = item().sec;
      show();
    }
    btn.addEventListener('click', function(){ running ? pause() : start(); });
    next.addEventListener('click', function(){ advance(); });
    prev.addEventListener('click', back);
    show();
  }

  /* ---------- טיימר פשוט ---------- */
  function timer(ex, host, done){
    var p = ex.practice, sec = p.sec || 120, left = sec, running = false, iv = null;
    var big = el('div', {class:'timerbig center', text:mmss(left)});
    var cue = el('p', {class:'center small', style:'margin:6px 0 0', text:p.cue || ''});
    var btn = el('button', {class:'btn wide', text:'התחל'});
    var fin = el('button', {class:'btn quiet sm', text:'סיים'});
    host.appendChild(el('div', {class:'card flat center'}, [big, cue, el('div', {class:'row', style:'margin-top:14px;justify-content:center'}, [btn, fin])]));
    function tick(){
      left -= 1;
      big.textContent = mmss(left);
      if (left <= 0) end();
    }
    function start(){ running = true; btn.textContent='השהה'; if (!iv) iv = every(tick, 1000); }
    function pause(){ running=false; btn.textContent='המשך'; if (iv){ clearInterval(iv); iv=null; } }
    function end(){
      if (iv){ clearInterval(iv); iv=null; }
      running=false; btn.disabled=true; fin.disabled=true; big.textContent='✓';
      var sc = Math.round((sec-Math.max(0,left))/sec*100);
      done({type:'timer', score:sc, summary:'תרגלת '+mmss(sec-Math.max(0,left))+' מתוך '+mmss(sec)});
    }
    btn.addEventListener('click', function(){ running ? pause() : start(); });
    fin.addEventListener('click', end);
  }

  /* ---------- טופס כתיבה ---------- */
  function form(ex, host, done, bag){
    var p = ex.practice;
    bag = bag || {};
    if (!bag.values) bag.values = {};
    var values = bag.values;
    if (p.intro) host.appendChild(el('p', {class:'small', text:p.intro}));
    var box = el('div', {});
    (p.fields||[]).forEach(function(f){
      var input;
      if (f.type === 'select'){
        input = el('select', {});
        input.appendChild(el('option', {value:'', text:'בחר'}));
        (f.options||[]).forEach(function(o){ input.appendChild(el('option', {value:o, text:o})); });
      } else if (f.type === 'textarea'){
        input = el('textarea', {placeholder: f.ph || ''});
      } else {
        input = el('input', {type:'text', placeholder: f.ph || ''});
      }
      if (values[f.id]) input.value = values[f.id];
      input.addEventListener('input', function(){ values[f.id] = input.value; });
      input.addEventListener('change', function(){ values[f.id] = input.value; });
      box.appendChild(el('label', {class:'fld'}, [
        el('span', {class:'lbl', text:f.label}),
        input,
        f.hint ? el('div', {class:'hint', text:f.hint}) : null
      ]));
    });
    var btn = el('button', {class:'btn wide', text: p.submitLabel || 'סיים את הכתיבה'});
    var out = el('div', {});
    host.appendChild(box); host.appendChild(btn); host.appendChild(out);
    btn.addEventListener('click', function(){
      var fields = p.fields||[], filled = 0, chars = 0;
      fields.forEach(function(f){ var v = (values[f.id]||'').trim(); if (v){ filled++; chars += v.length; } });
      var score = Math.round(filled/fields.length*100);
      clear(out);
      out.appendChild(el('div', {class:'fb ' + (score>=70?'good':'')}, [
        el('div', {class:'lbl', text: score>=70 ? 'כתבת את כל החלקים. זה מה שהופך מחשבה לבדיקה.' : 'כתבת '+filled+' מתוך '+fields.length+' חלקים. גם חלק חלקי שווה.'})
      ]));
      (p.prompts||[]).forEach(function(t){ out.appendChild(el('p', {class:'small', text:'• '+t})); });
      btn.disabled = true;
      done({type:'form', score: score, summary: 'מילאת '+filled+' מתוך '+fields.length+' שדות',
            answers: fields.map(function(f){ return [f.label, (values[f.id]||'').trim()]; }).filter(function(a){ return a[1]; })});
    });
  }

  /* ---------- תרחיש עם בחירות ---------- */
  function scenario(ex, host, done, bag){
    var p = ex.practice;
    bag = bag || {};
    if (!bag.sc) bag.sc = { node:p.start, sum:0, steps:0, path:[], hist:[] };
    var sc = bag.sc;
    var body = el('div', {});
    var backRow = el('div', {class:'row', style:'justify-content:flex-start;margin-bottom:6px'});
    var backBtn = el('button', {class:'steplink', type:'button'}, [
      el('span', {class:'arw', 'aria-hidden':'true', text:'→'}),
      el('span', {text:'צעד אחורה'})
    ]);
    backBtn.addEventListener('click', function(){
      var prev = sc.hist.pop();
      if (!prev) return;
      sc.node = prev.node; sc.sum = prev.sum; sc.steps = prev.steps; sc.path = prev.path;
      render();
    });
    backRow.appendChild(backBtn);
    host.appendChild(backRow);
    host.appendChild(body);

    function render(){
      clear(body);
      backBtn.disabled = sc.hist.length === 0;
      backBtn.style.opacity = sc.hist.length === 0 ? '.4' : '1';
      var n = p.nodes[sc.node];
      if (!n){ end(); return; }
      body.appendChild(el('div', {class:'big', style:'margin:4px 0 12px', text:n.text}));
      if (n.end){ end(); return; }
      var ch = (n.choices||[]).slice();
      for (var j=ch.length-1;j>0;j--){ var k=Math.floor(Math.random()*(j+1)), t=ch[j]; ch[j]=ch[k]; ch[k]=t; }
      ch.forEach(function(c){
        var b = el('button', {class:'choice', text:c.t});
        b.addEventListener('click', function(){
          Array.prototype.forEach.call(body.querySelectorAll('.choice'), function(x){ x.disabled = true; x.classList.remove('picked'); });
          b.classList.add('picked');
          sc.hist.push({ node:sc.node, sum:sc.sum, steps:sc.steps, path:sc.path.slice() });
          backBtn.disabled = false; backBtn.style.opacity = '1';
          sc.sum += (c.s == null ? 1 : c.s); sc.steps++;
          sc.path.push({t:c.t, s:(c.s==null?1:c.s)});
          if (c.fb) body.appendChild(el('div', {class:'fb ' + (c.s>=2?'good':(c.s===0?'warn':''))}, [el('span', {text:c.fb})]));
          var go = el('button', {class:'btn wide', style:'margin-top:6px', type:'button', text: c.next ? 'המשך' : 'סיום התרחיש'});
          go.addEventListener('click', function(){
            if (c.next){ sc.node = c.next; render(); } else end();
          });
          body.appendChild(go);
          if (c.next) go.scrollIntoView({block:'nearest', behavior:'smooth'});
        });
        body.appendChild(b);
      });
    }
    function end(){
      var max = sc.steps*2 || 1;
      var score = Math.round(Math.min(100, sc.sum/max*100));
      var verdict = score >= 80 ? 'בחירות מדויקות לאורך התרחיש.' : (score >= 50 ? 'חלק מהבחירות היו מדויקות, חלקן הקדימו או החריפו.' : 'רוב הבחירות הקדימו את התגובה. זה בדיוק מה שמתאמנים עליו.');
      clear(body);
      body.appendChild(el('div', {class:'card flat'}, [
        el('div', {class:'big', text:'סוף התרחיש'}),
        el('p', {class:'small', style:'margin:8px 0 0', text: verdict}),
        el('div', {class:'progressbar'}, [el('i', {style:'width:'+score+'%'})]),
        el('div', {class:'tiny', text:'ניקוד התאמה: '+score+' מתוך 100'})
      ]));
      done({type:'scenario', score: score, summary:'ניקוד התאמה '+score+' מתוך 100', path: sc.path});
    }
    render();
  }

  /* ---------- בחירה מרשימה ---------- */
  function picker(ex, host, done, bag){
    var p = ex.practice;
    bag = bag || {};
    if (!bag.chosen) bag.chosen = {};
    var chosen = bag.chosen;
    host.appendChild(el('p', {class:'big', style:'margin:2px 0 12px', text:p.question}));
    var box = el('div', {});
    (p.options||[]).forEach(function(o, i){
      var b = el('button', {class:'choice', text:o});
      if (chosen[i]) b.classList.add('sel');
      b.addEventListener('click', function(){
        chosen[i] = !chosen[i];
        b.classList.toggle('sel', !!chosen[i]);
      });
      box.appendChild(b);
    });
    var btn = el('button', {class:'btn wide', style:'margin-top:6px', text:'בדוק את הבחירה'});
    var out = el('div', {});
    host.appendChild(box); host.appendChild(btn); host.appendChild(out);
    btn.addEventListener('click', function(){
      var key = p.key || [], hits = 0, miss = [], extra = [];
      key.forEach(function(t){ var i = (p.options||[]).indexOf(t); if (i >= 0 && chosen[i]) hits++; else miss.push(t); });
      Object.keys(chosen).forEach(function(i){
        var t = p.options[+i];
        if (chosen[i] && key.indexOf(t) < 0) extra.push(t);
      });
      var score = Math.max(0, Math.round((hits - extra.length*0.5) / Math.max(1,key.length) * 100));
      clear(out);
      out.appendChild(el('div', {class:'fb ' + (score>=70?'good':(score<40?'warn':''))}, [
        el('div', {class:'lbl', text:'פגעת ב־'+hits+' מתוך '+key.length+(extra.length?', ובחרת '+extra.length+' שלא שייכים':'.')})
      ]));
      if (miss.length) out.appendChild(el('p', {class:'small', text:'שכחת לסמן: '+miss.join(' · ')}));
      if (extra.length) out.appendChild(el('p', {class:'small', text:'סימנת שלא לצורך: '+extra.join(' · ')}));
      if (p.note) out.appendChild(el('p', {class:'small', text:p.note}));
      btn.disabled = true;
      done({type:'picker', score: score, summary:'פגיעה ב־'+hits+' מתוך '+key.length, chosen: Object.keys(chosen)});
    });
  }

  /* ---------- סולם דירוגים ---------- */
  function scales(ex, host, done, bag){
    var p = ex.practice;
    bag = bag || {};
    if (!bag.vals) bag.vals = [];
    var vals = bag.vals;
    var box = el('div', {});
    (p.items||[]).forEach(function(it, i){
      if (vals[i] == null) vals[i] = 5;
      var v = el('div', {class:'scaleval center', text:String(vals[i])});
      var s = el('input', {class:'scale', type:'range', min:0, max:10, step:1, value:String(vals[i]), 'aria-label': it.q || 'דירוג'});
      s.addEventListener('input', function(){ vals[i] = +s.value; v.textContent = s.value; });
      box.appendChild(el('div', {class:'card flat'}, [
        el('div', {class:'lbl', style:'font-weight:600', text: it.q}),
        s, v,
        el('div', {class:'row', style:'justify-content:space-between'}, [
          el('span', {class:'tiny', text: it.low || '0'}), el('span', {class:'tiny', text: it.high || '10'})
        ])
      ]));
    });
    var btn = el('button', {class:'btn wide', text:'קבל משוב'});
    var out = el('div', {});
    host.appendChild(box); host.appendChild(btn); host.appendChild(out);
    btn.addEventListener('click', function(){
      var avg = vals.reduce(function(a,b){return a+b},0)/Math.max(1,vals.length);
      var band = null;
      (p.bands||[]).forEach(function(b){ if (band===null && avg <= b.max) band = b; });
      clear(out);
      if (band) out.appendChild(el('div', {class:'fb ' + (band.tone||'')}, [el('span', {text: band.text})]));
      if (p.note) out.appendChild(el('p', {class:'small', text:p.note}));
      btn.disabled = true;
      done({type:'scales', score: Math.round(100-Math.abs(avg-5)*8), summary:'ממוצע הדירוג: '+avg.toFixed(1)+' מתוך 10', avg: avg});
    });
  }

  var renderers = { breath:breath, sequence:sequence, timer:timer, form:form, scenario:scenario, picker:picker, scales:scales };

  function renderPractice(ex, host, done, bag){
    var fn = renderers[ex.practice && ex.practice.type];
    if (!fn){ host.appendChild(el('p', {class:'small', text:'תרגיל זה אינו דורש פעולה באתר.'})); done({type:'none', score:100, summary:'נקרא'}); return; }
    fn(ex, host, done, bag || {});
  }

  /* ---------- משוב אישי מבוסס כללים ---------- */
  function feedback(ex, d){
    var delta = d.pre - d.post, out = {lines: [], tone: 'neutral', title: ''};
    if (delta >= 3) { out.title = 'ירידה ברורה בעוררות'; out.tone = 'good';
      out.lines.push('ירדת מ־'+d.pre+' ל־'+d.post+' ('+delta+' נקודות). הגוף שלך למד שהמצב נסגר.'); }
    else if (delta >= 1) { out.title = 'ירידה מתונה'; out.tone = 'good';
      out.lines.push('ירדת מ־'+d.pre+' ל־'+d.post+'. ירידה קטנה שנשמרת שווה יותר מירידה גדולה שנעלמת.'); }
    else if (delta === 0) { out.title = 'בלי שינוי בדירוג'; out.tone = 'neutral';
      out.lines.push('נשארת על '+d.post+'. בתרגולי הרפיה זה קורה, במיוחד בהתחלה. הפעולה עצמה נעשתה.'); }
    else { out.title = 'הדירוג עלה'; out.tone = 'warn';
      out.lines.push('הדירוג עלה מ־'+d.pre+' ל־'+d.post+'. לפעמים תרגיל מוריד את הכיסוי ומעלה את מה שהיה מתחתיו. זה לא כישלון.'); }

    if (d.practice && d.practice.summary) out.lines.push(d.practice.summary + '.');
    if (d.practice && d.practice.score < 60) out.lines.push('הפעם השלמת חלק מהתרגיל. בפעם הבאה נסה להשלים את כל השלבים, גם אם חלקם קצרים יותר.');

    if (d.post >= 7) out.lines.push('העוררות נשארה גבוהה, ולכן התרגיל הזה יחזור בתוכנית בימים הקרובים.');
    else if (d.post >= 4) out.lines.push('מצב בינוני בסיום. כדאי לחזור על התרגיל הזה מהספרייה בעוד כמה ימים.');
    else if (d.practice && d.practice.score < 60) out.lines.push('התרגיל יחזור בתוכנית כדי לתרגל אותו שוב.');
    else out.lines.push('סיימת במצב רגוע. התרגיל יחזור בהמשך בפעם הבאה שהוא נדרש.');

    if (ex.carry) out.lines.push(ex.carry);
    return out;
  }

  window.Engine = {
    renderPractice: renderPractice,
    feedback: feedback,
    stopAll: stopAll,
    el: el,
    mmss: mmss
  };
})();
