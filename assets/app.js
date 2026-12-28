/* ממשק האתר: ניווט, מסכים ותרגול */
(function(){
  var el = Engine.el, S = Store;
  var view = document.getElementById('view');
  var topmeta = document.getElementById('topmeta');
  var backbtn = document.getElementById('backbtn');
  var toastEl = document.getElementById('toast');
  var toastTimer = null;

  var CATS = {
    physical:  { name:'שליטה גופנית',      icon:'◍' },
    cognitive: { name:'שליטה מחשבתית',     icon:'◇' },
    anger:     { name:'שליטה בכעס',        icon:'▲' },
    assertive: { name:'אסרטיביות',         icon:'◗' },
    threat:    { name:'התמודדות עם איום',  icon:'◈' },
    realistic: { name:'אימון מציאותי',     icon:'▣' }
  };
  var CATORDER = ['physical','cognitive','anger','assertive','threat','realistic'];

  function toast(msg){
    toastEl.textContent = msg; toastEl.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function(){ toastEl.hidden = true; }, 2200);
  }
  function go(hash){ location.hash = hash; }
  function exList(){ return window.AIMUN_EXERCISES || []; }
  function exById(id){ return Plan.byId(id); }
  function header(title, sub){
    topmeta.textContent = sub || '';
    document.querySelector('.brand').textContent = title || 'אימון שליטה עצמית';
  }

  function renderWelcome(){
    header('אימון שליטה עצמית','התחלה');
    view.innerHTML = '';
    var st = S.get();
    view.appendChild(el('div', {class:'hero'}, [
      el('h1', {text:'30 יום של אימון, 10–15 דקות ביום'}),
      el('p', {class:'tagline', text:'ספרייה של '+exList().length+' תרגילים כתובים במלואם, ותוכנית יומית שמתאימה את עצמה להתקדמות שלך.'}),
      el('p', {class:'small', text:'הכול עובד במכשיר שלך. בלי חשבון, בלי חיבור ל־AI, וההיסטוריה נשמרת מקומית.'})
    ]));
    view.appendChild(el('div', {class:'note'}, [
      el('strong', {text:'לפני שמתחילים: '}),
      el('span', {text:'זה כלי אימון עצמי, לא טיפול ולא תחליף לאבחון או לייעוץ מקצועי. במצב של סכנה ממשית מתקשרים ל־100. במצוקה נפשית אפשר להתקשר לער״ן 1201.'})
    ]));

    var focus = st.profile.focus || 'all';
    var focusBox = el('div', {class:'row wrap', style:'gap:8px'});
    [['all','הכול'],['anger','כעס'],['threat','חרדה ואיום'],['assertive','אסרטיביות'],['calm','הרגעה']].forEach(function(p){
      var b = el('button', {class:'btn quiet sm', text:p[1]});
      if (focus === p[0]) b.className = 'btn sm';
      b.addEventListener('click', function(){
        focus = p[0];
        Array.prototype.forEach.call(focusBox.children, function(c){ c.className = 'btn quiet sm'; });
        b.className = 'btn sm';
      });
      focusBox.appendChild(b);
    });

    var mins = st.profile.minutes || 15;
    var minBox = el('div', {class:'row', style:'gap:8px'});
    [10,15].forEach(function(m){
      var b = el('button', {class:'btn quiet sm', text:m+' דקות ביום'});
      if (mins === m) b.className = 'btn sm';
      b.addEventListener('click', function(){
        mins = m;
        Array.prototype.forEach.call(minBox.children, function(c){ c.className = 'btn quiet sm'; });
        b.className = 'btn sm';
      });
      minBox.appendChild(b);
    });

    view.appendChild(el('div', {class:'card'}, [
      el('h3', {style:'margin-top:0', text:'מה הכי דחוף לך עכשיו?'}),
      el('p', {class:'hint', text:'זה רק מכוון את סדר התרגילים. אפשר לשנות בהמשך.'}),
      focusBox,
      el('h3', {text:'כמה זמן ביום?'}),
      minBox
    ]));

    var start = el('button', {class:'btn wide', text:'יאללה, מתחילים'});
    start.addEventListener('click', function(){
      var s = S.get();
      s.profile.focus = focus; s.profile.minutes = mins; s.onboarded = true;
      S.save();
      go('#/today');
    });
    view.appendChild(start);
    view.appendChild(el('p', {class:'tiny center', style:'margin-top:14px', text:'אפשר לחזור למסך הזה מהתפריט "עוד".'}));
  }

  function renderToday(){
    var st = S.get();
    if (!st.onboarded){ go('#/welcome'); return; }
    header('אימון שליטה עצמית', 'יום '+st.day+' מתוך 30');
    view.innerHTML = '';
    var plan = Plan.today();
    var doneCount = plan.items.filter(function(e){ return S.doneToday(e.id); }).length;
    var allDone = plan.items.length > 0 && doneCount === plan.items.length;

    view.appendChild(el('div', {class:'hero'}, [
      el('div', {class:'row', style:'justify-content:space-between;align-items:flex-start'}, [
        el('div', {}, [
          el('div', {class:'chip gold', text: plan.phase.name}),
          el('h1', {style:'margin:8px 0 2px', text:'יום '+st.day}),
          el('div', {class:'small', text: plan.items.length+' תרגילים · כ־'+plan.minutes+' דקות · רמת קושי '+plan.level})
        ]),
        el('div', {class:'center'}, [
          el('div', {class:'big', style:'color:var(--accent)', text: doneCount+'/'+plan.items.length}),
          el('div', {class:'tiny', text:'הושלמו'})
        ])
      ]),
      el('div', {class:'progressbar'}, [el('i', {style:'width:'+Math.round(doneCount/Math.max(1,plan.items.length)*100)+'%'})])
    ]));

    if (st.day === 30 && S.dayDone()){
      view.appendChild(el('div', {class:'card'}, [el('div', {class:'big', text:'סיימת את תוכנית 30 הימים'}), el('p', {class:'small', text:'אפשר להמשיך לתרגל מהספרייה, או לאפס ולהתחיל מחדש במסך ״עוד״.'})]));
    } else if (allDone){
      view.appendChild(el('div', {class:'card', style:'border-color:#bcd6c9;background:#f0f6f2'}, [
        el('div', {class:'big', text:'סיימת את האימון של היום'}),
        el('p', {class:'small', style:'margin:8px 0 12px', text:'התרגילים נשמרו בהיסטוריה, והתוכנית של מחר תיבנה מהם.'}),
        (function(){
          var b = el('button', {class:'btn wide', text: st.day < 30 ? 'אשר את היום ופתח את יום '+(st.day+1) : 'סיים את התוכנית'});
          b.addEventListener('click', function(){
            S.completeDay(); toast('יום נסגר. קדימה.'); renderToday();
          });
          return b;
        })()
      ]));
    }

    plan.items.forEach(function(ex){
      var done = S.doneToday(ex.id);
      view.appendChild(el('a', {class:'excard', href:'#/ex/'+ex.id}, [
        el('div', {class:'row', style:'justify-content:space-between'}, [
          el('span', {class:'chip gray', text: CATS[ex.cat].name}),
          done ? el('span', {class:'done', text:'✓ הושלם'}) : el('span', {class:'tiny', text: ex.minutes+' דק׳'})
        ]),
        el('div', {class:'t', style:'margin-top:8px', text: ex.title}),
        el('div', {class:'m', text: ex.goal})
      ]));
    });

    view.appendChild(el('a', {class:'btn ghost wide', style:'margin-top:6px', href:'#/library', text:'לתרגל תרגיל אחר מהספרייה'}));

    var sum = Plan.stats(st);
    view.appendChild(el('div', {class:'grid3', style:'margin-top:16px'}, [
      el('div', {class:'stat'}, [el('div', {class:'n', text:String(st.streak.count||0)}), el('div', {class:'l', text:'ימים ברצף'})]),
      el('div', {class:'stat'}, [el('div', {class:'n', text:String(sum.exercisesDone)}), el('div', {class:'l', text:'אימונים שנשמרו'})]),
      el('div', {class:'stat'}, [el('div', {class:'n', text:String(sum.distinct)}), el('div', {class:'l', text:'תרגילים שונים'})])
    ]));
  }

  function renderLibrary(){
    header('ספרייה','כל התרגילים');
    view.innerHTML = '';
    var all = exList();
    view.appendChild(el('h1', {text:'ספריית התרגילים'}));
    view.appendChild(el('p', {class:'tagline', text: all.length+' תרגילים מלאים, מחולקים לפי סוג השליטה שהם מאמנים.'}));
    CATORDER.forEach(function(cat){
      var list = all.filter(function(e){ return e.cat === cat; });
      if (!list.length) return;
      var doneN = list.filter(function(e){ return S.statsFor(e.id); }).length;
      view.appendChild(el('div', {class:'row', style:'justify-content:space-between;align-items:center;margin:22px 0 8px'}, [
        el('h2', {style:'margin:0', text: CATS[cat].icon+' '+CATS[cat].name}),
        el('span', {class:'tiny', text: doneN+'/'+list.length+' נוסו'})
      ]));
      list.forEach(function(ex){
        var st = S.statsFor(ex.id);
        view.appendChild(el('a', {class:'excard', href:'#/ex/'+ex.id}, [
          el('div', {class:'t', text: ex.title}),
          el('div', {class:'m', text: ex.goal}),
          el('div', {class:'row', style:'justify-content:space-between;margin-top:8px'}, [
            el('span', {class:'tiny', text: ex.sub+' · '+ex.minutes+' דק׳ · רמה '+ex.level}),
            st ? el('span', {class:'tiny', style:'color:var(--accent)', text:'נוסה '+st.n+'×'}) : el('span', {class:'tiny', text:'טרם נוסה'})
          ])
        ]));
      });
    });
  }

  function renderExercise(id){
    var ex = exById(id);
    if (!ex){ go('#/library'); return; }
    Engine.stopAll();
    header('תרגיל', CATS[ex.cat].name);
    view.innerHTML = '';
    var pre = null, practiceRes = null, post = null, stepsDone = {};

    view.appendChild(el('div', {class:'row wrap', style:'gap:6px;margin-bottom:8px'}, [
      el('span', {class:'chip', text: CATS[ex.cat].name}),
      el('span', {class:'chip gray', text: ex.sub}),
      el('span', {class:'chip gray', text: ex.minutes+' דק׳'}),
      el('span', {class:'chip gold', text: 'רמה '+ex.level})
    ]));
    view.appendChild(el('h1', {text: ex.title}));
    view.appendChild(el('p', {class:'tagline', text: ex.goal}));

    view.appendChild(el('div', {class:'card flat'}, [
      el('details', {}, [
        el('summary', {text:'למה זה עובד'}),
        el('p', {class:'small', style:'margin:6px 0 0', text: ex.why}),
        ex.principles && ex.principles.length ? el('p', {class:'tiny', style:'margin:8px 0 0', text:'מבוסס על: '+ex.principles.join(' · ')}) : null
      ])
    ]));

    var preCard = el('div', {class:'card'});
    var preVal = el('div', {class:'scaleval center', text:'5'});
    var preSlider = el('input', {class:'scale', type:'range', min:0, max:10, step:1, value:5});
    preSlider.addEventListener('input', function(){ preVal.textContent = preSlider.value; });
    var preBtn = el('button', {class:'btn wide', style:'margin-top:10px', text:'התחל את התרגיל'});
    preCard.appendChild(el('div', {class:'lbl', style:'font-weight:600', text:'לפני שמתחילים: כמה מותח או כועס אתה עכשיו?'}));
    preCard.appendChild(preVal);
    preCard.appendChild(preSlider);
    preCard.appendChild(el('div', {class:'row', style:'justify-content:space-between'}, [
      el('span', {class:'tiny', text:'0 = רגוע לגמרי'}), el('span', {class:'tiny', text:'10 = שיא העוררות'})
    ]));
    preCard.appendChild(preBtn);
    view.appendChild(preCard);

    var work = el('div', {});
    view.appendChild(work);

    preBtn.addEventListener('click', function(){
      pre = +preSlider.value;
      preCard.innerHTML = '';
      preCard.className = 'card flat';
      preCard.appendChild(el('div', {class:'row', style:'justify-content:space-between'}, [
        el('span', {class:'small', text:'דירוג לפני התרגיל'}),
        el('span', {class:'big', style:'color:var(--accent)', text:String(pre)})
      ]));
      buildWork();
    });

    function buildWork(){
      work.innerHTML = '';
      var stepsCard = el('div', {class:'card'});
      stepsCard.appendChild(el('h3', {style:'margin-top:0', text:'שלבי התרגיל'}));
      ex.steps.forEach(function(t, i){
        var row = el('div', {class:'step', role:'button', tabindex:'0'}, [
          el('div', {class:'num', text:String(i+1)}),
          el('div', {class:'txt', text:t})
        ]);
        row.addEventListener('click', function(){
          stepsDone[i] = !stepsDone[i];
          row.classList.toggle('done', !!stepsDone[i]);
        });
        stepsCard.appendChild(row);
      });
      stepsCard.appendChild(el('p', {class:'hint', text:'אפשר לסמן כל שלב בקשה. השלבים נשארים קריאים גם בלי סימון.'}));
      work.appendChild(stepsCard);

      var practiceCard = el('div', {class:'card'});
      practiceCard.appendChild(el('h3', {style:'margin-top:0', text:'תרגול'}));
      var host = el('div', {});
      practiceCard.appendChild(host);
      work.appendChild(practiceCard);
      Engine.renderPractice(ex, host, function(res){
        practiceRes = res;
        buildPost();
        practiceCard.scrollIntoView({block:'nearest', behavior:'smooth'});
      });
    }

    function buildPost(){
      if (document.getElementById('postcard')) return;
      var c = el('div', {class:'card', id:'postcard'});
      var val = el('div', {class:'scaleval center', text:''});
      var sl = el('input', {class:'scale', type:'range', min:0, max:10, step:1, value:String(pre != null ? Math.max(0, pre-2) : 5)});
      val.textContent = sl.value;
      sl.addEventListener('input', function(){ val.textContent = sl.value; });
      var b = el('button', {class:'btn wide', style:'margin-top:10px', text:'סיים ולתת משוב'});
      c.appendChild(el('div', {class:'lbl', style:'font-weight:600', text:'ועכשיו, איפה אתה?'}));
      c.appendChild(val); c.appendChild(sl);
      c.appendChild(el('div', {class:'row', style:'justify-content:space-between'}, [
        el('span', {class:'tiny', text:'0 = רגוע'}), el('span', {class:'tiny', text:'10 = שיא'})
      ]));
      c.appendChild(b);
      work.appendChild(c);
      b.addEventListener('click', function(){
        post = +sl.value;
        c.remove();
        buildFeedback();
      });
    }

    function buildFeedback(){
      var f = Engine.feedback(ex, {pre:pre, post:post, practice:practiceRes});
      var card = el('div', {class:'card'});
      card.appendChild(el('h3', {style:'margin-top:0', text:'משוב אישי'}));
      card.appendChild(el('div', {class:'big', style:'margin-bottom:8px', text:f.title}));
      f.lines.forEach(function(t){ card.appendChild(el('p', {class:'small', style:'margin:0 0 8px', text:t})); });
      var save = el('button', {class:'btn wide', style:'margin-top:6px', text:'שמור וסיים'});
      save.addEventListener('click', function(){
        S.addResult({
          id: ex.id, pre: pre, post: post,
          practice: { type:(practiceRes&&practiceRes.type)||'none', score:(practiceRes&&practiceRes.score!=null)?practiceRes.score:100, summary:(practiceRes&&practiceRes.summary)||'', answers:(practiceRes&&practiceRes.answers)||null }
        });
        toast('נשמר בהיסטוריית האימונים');
        setTimeout(function(){ go('#/today'); }, 550);
      });
      card.appendChild(save);
      card.appendChild(el('button', {class:'btn quiet wide', style:'margin-top:8px', text:'לעשות שוב מההתחלה', onclick:function(){ renderExercise(ex.id); window.scrollTo(0,0); }}));
      view.appendChild(card);
      card.scrollIntoView({block:'nearest', behavior:'smooth'});
    }
  }

  function renderProgress(){
    var st = S.get();
    header('התקדמות','');
    view.innerHTML = '';
    var sum = Plan.stats(st);
    var imp = S.avgImprove();

    view.appendChild(el('h1', {text:'התקדמות'}));
    view.appendChild(el('div', {class:'grid3', style:'margin:12px 0 16px'}, [
      el('div', {class:'stat'}, [el('div', {class:'n', text:String(sum.daysDone)+'/30'}), el('div', {class:'l', text:'ימים שהושלמו'})]),
      el('div', {class:'stat'}, [el('div', {class:'n', text:String(st.streak.count||0)}), el('div', {class:'l', text:'ימים ברצף'})]),
      el('div', {class:'stat'}, [el('div', {class:'n', text: imp.toFixed(1)}), el('div', {class:'l', text:'ירידת מתח ממוצעת'})])
    ]));

    var map = el('div', {class:'grid30'});
    for (var d=1; d<=30; d++){
      var rec = st.days[d];
      var cls = 'dot' + (rec && rec.done ? ' on' : (rec && rec.ids && rec.ids.length ? ' part' : ''));
      map.appendChild(el('div', {class:cls, title:'יום '+d, style:'width:100%;height:14px;border-radius:4px'}));
    }
    view.appendChild(el('div', {class:'card'}, [
      el('h3', {style:'margin-top:0', text:'30 הימים'}),
      map,
      el('div', {class:'row', style:'gap:14px;margin-top:6px'}, [
        el('span', {class:'dot on'}), el('span', {class:'tiny', text:'הושלם'}), el('span', {class:'dot part'}), el('span', {class:'tiny', text:'חלקי'}), el('span', {class:'dot'}), el('span', {class:'tiny', text:'עוד לא'})
      ])
    ]));

    var catRows = [];
    CATORDER.forEach(function(cat){
      var list = exList().filter(function(e){ return e.cat===cat && st.stats[e.id]; });
      if (!list.length) return;
      var n=0, sumPre=0, sumPost=0;
      list.forEach(function(e){ var s=st.stats[e.id]; n+=s.n; sumPre+=s.sumPre; sumPost+=s.sumPost; });
      catRows.push({cat:cat, n:n, imp:(sumPre-sumPost)/n});
    });
    if (catRows.length){
      var tbl = el('div', {class:'card'}, [el('h3', {style:'margin-top:0', text:'איפה זה עובד לך'})]);
      catRows.sort(function(a,b){ return b.imp-a.imp; }).forEach(function(r){
        tbl.appendChild(el('div', {class:'row', style:'justify-content:space-between;padding:7px 0;border-bottom:1px solid var(--line)'}, [
          el('span', {class:'small', text: CATS[r.cat].name}),
          el('span', {class:'small', style:'color:'+(r.imp>0?'var(--accent)':'var(--muted)'), text:'ירידה '+r.imp.toFixed(1)+' · '+r.n+' אימונים'})
        ]));
      });
      view.appendChild(tbl);
    }

    var hard = Object.keys(st.stats).map(function(id){ return {id:id, s:st.stats[id]}; })
      .filter(function(x){ return Plan.struggled(x.s); })
      .sort(function(a,b){ return (a.s.sumPre-a.s.sumPost)/a.s.n - (b.s.sumPre-b.s.sumPost)/b.s.n; })
      .slice(0,5);
    if (hard.length){
      var hc = el('div', {class:'card'}, [el('h3', {style:'margin-top:0', text:'תרגילים שכדאי לחזור עליהם'})]);
      hard.forEach(function(h){
        var e = exById(h.id); if (!e) return;
        hc.appendChild(el('a', {class:'row', href:'#/ex/'+h.id, style:'justify-content:space-between;padding:8px 0;text-decoration:none;color:inherit;border-bottom:1px solid var(--line)'}, [
          el('span', {class:'small', text:e.title}),
          el('span', {class:'tiny', text:'נוסה '+h.s.n+'×'})
        ]));
      });
      view.appendChild(hc);
    }

    var hist = (st.history||[]).slice(-12).reverse();
    var hbox = el('div', {class:'card'}, [el('h3', {style:'margin-top:0', text:'אימונים אחרונים'})]);
    if (!hist.length) hbox.appendChild(el('p', {class:'small', text:'עוד אין אימונים שמורים.'}));
    hist.forEach(function(h){
      var e = exById(h.id);
      var d = new Date(h.ts);
      hbox.appendChild(el('div', {class:'row', style:'justify-content:space-between;padding:8px 0;border-bottom:1px solid var(--line)'}, [
        el('div', {}, [
          el('div', {class:'small', text: e ? e.title : h.id}),
          el('div', {class:'tiny', text: d.getDate()+'/'+(d.getMonth()+1)+(h.day?' · יום '+h.day:'')})
        ]),
        el('span', {class:'small', style:'color:'+(h.post<h.pre?'var(--accent)':'var(--muted)'), text:'לפני '+h.pre+' · אחרי '+h.post})
      ]));
      if (h.practice && h.practice.answers && h.practice.answers.length){
        var det = el('details', {}, [el('summary', {class:'tiny', text:'מה כתבתי'})]);
        h.practice.answers.forEach(function(a){ det.appendChild(el('p', {class:'small', style:'white-space:pre-wrap', text:a[0]+': '+a[1]})); });
        hbox.appendChild(det);
      }
    });
    view.appendChild(hbox);
  }

  function renderMore(){
    var st = S.get();
    header('עוד','');
    view.innerHTML = '';
    view.appendChild(el('h1', {text:'הגדרות ומידע'}));

    var focus = st.profile.focus || 'all';
    var fbox = el('div', {class:'row wrap', style:'gap:8px'});
    [['all','הכול'],['anger','כעס'],['threat','חרדה ואיום'],['assertive','אסרטיביות'],['calm','הרגעה']].forEach(function(p){
      var b = el('button', {class:'btn quiet sm', text:p[1]});
      if (focus === p[0]) b.className = 'btn sm';
      b.addEventListener('click', function(){
        var s = S.get(); s.profile.focus = p[0]; S.save();
        Array.prototype.forEach.call(fbox.children, function(c){ c.className = 'btn quiet sm'; });
        b.className = 'btn sm'; toast('עודכן');
      });
      fbox.appendChild(b);
    });
    var mbox = el('div', {class:'row', style:'gap:8px'});
    [10,15].forEach(function(m){
      var b = el('button', {class:'btn quiet sm', text:m+' דקות'});
      if ((st.profile.minutes||15) === m) b.className = 'btn sm';
      b.addEventListener('click', function(){
        var s = S.get(); s.profile.minutes = m; S.save();
        Array.prototype.forEach.call(mbox.children, function(c){ c.className = 'btn quiet sm'; });
        b.className = 'btn sm'; toast('עודכן');
      });
      mbox.appendChild(b);
    });

    view.appendChild(el('div', {class:'card'}, [
      el('h3', {style:'margin-top:0', text:'התאמת התוכנית'}),
      el('div', {class:'hint', text:'מה להתמקד בו'}),
      fbox,
      el('div', {class:'hint', style:'margin-top:12px', text:'זמן יומי'}),
      mbox
    ]));

    var dataRow = el('div', {class:'row', style:'gap:8px;flex-wrap:wrap'});
    var b1 = el('button', {class:'btn quiet sm', text:'הורדת גיבוי'});
    b1.addEventListener('click', function(){
      var blob = new Blob([S.exportJSON()], {type:'application/json'});
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'aimun-backup-'+S.todayStr()+'.json';
      a.click();
      toast('הגיבוי ירד');
    });
    var b2 = el('button', {class:'btn quiet sm', text:'שחזור מגיבוי'});
    var file = el('input', {type:'file', accept:'.json', style:'display:none'});
    b2.addEventListener('click', function(){ file.click(); });
    file.addEventListener('change', function(){
      var f = file.files[0]; if (!f) return;
      var rd = new FileReader();
      rd.onload = function(){
        try { S.importJSON(rd.result); toast('הנתונים שוחזרו'); renderMore(); }
        catch(e){ toast('הקובץ לא מתאים'); }
      };
      rd.readAsText(f);
    });
    var b3 = el('button', {class:'btn quiet sm', text:'איפוס מלא'});
    b3.addEventListener('click', function(){
      if (confirm('למחוק את כל ההיסטוריה והתוכנית? אין דרך חזרה.')){ S.reset(); go('#/welcome'); }
    });
    dataRow.appendChild(b1); dataRow.appendChild(b2); dataRow.appendChild(b3); dataRow.appendChild(file);

    view.appendChild(el('div', {class:'card'}, [
      el('h3', {style:'margin-top:0', text:'הנתונים שלך'}),
      el('p', {class:'small', text:'כל ההיסטוריה נשמרת במכשיר הזה בלבד. אם מחליפים מכשיר או מנקים את הדפדפן, אפשר לשמור גיבוי ולשחזר ממנו.'}),
      dataRow
    ]));

    view.appendChild(el('div', {class:'card'}, [
      el('h3', {style:'margin-top:0', text:'מה יש כאן'}),
      el('ul', {class:'list'}, [
        el('li', {}, [el('div', {class:'small', text: exList().length+' תרגילים כתובים במלואם, בכל ששת התחומים'})]),
        el('li', {}, [el('div', {class:'small', text:'תוכנית 30 יום שמתאימה את עצמה: חוזרת על מה שהתקשו בו ומעלה קושי בהדרגה'})]),
        el('li', {}, [el('div', {class:'small', text:'מדידת תחושה לפני ואחרי, משוב אישי והיסטוריית אימונים'})])
      ]),
      el('p', {class:'tiny', text:'שיטת העבודה: CBT, ACT, קשיבות, ויסות רגשי והרפיה. הכול עובד בלי חיבור ל־AI.'})
    ]));

    view.appendChild(el('div', {class:'danger'}, [
      el('strong', {text:'במצב חירום: '}),
      el('span', {text:'סכנה ממשית עכשיו — 100. מצוקה נפשית — ער״ן 1201. האתר אינו תחליף לטיפול מקצועי.'})
    ]));
  }

  function parse(){
    var h = (location.hash || '#/today').replace(/^#\/?/, '');
    var parts = h.split('/').filter(Boolean);
    return parts.length ? parts : ['today'];
  }

  var routed = false;
  function route(){
    Engine.stopAll();
    var p = parse(), v = p[0];
    Array.prototype.forEach.call(document.querySelectorAll('#tabs a'), function(a){
      a.classList.toggle('on', a.getAttribute('data-tab') === v);
    });
    backbtn.hidden = !(v === 'ex' || v === 'welcome');
    if (v === 'welcome') renderWelcome();
    else if (v === 'library') renderLibrary();
    else if (v === 'ex') renderExercise(p[1]);
    else if (v === 'progress') renderProgress();
    else if (v === 'more') renderMore();
    else renderToday();
    window.scrollTo(0,0);
    try { view.focus({preventScroll:true}); } catch(e){}
  }

  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(function(){});
  backbtn.addEventListener('click', function(){ history.length > 1 ? history.back() : go('#/today'); });
  window.addEventListener('hashchange', route);
  function boot(){
    if (routed) return; routed = true;
    if (!S.get().onboarded && (!location.hash || location.hash === '#/today' || location.hash === '#/')){
      location.hash = '#/welcome';
      return;
    }
    route();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
