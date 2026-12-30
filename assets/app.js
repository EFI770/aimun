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
  var TABS = ['today','library','progress','more'];

  function catsLabel(cats){
    if (!cats || !cats.length) return 'כל התרגילים';
    return cats.map(function(c){ return (CATS[c]||{name:c}).name; }).join(' · ');
  }
  function myCats(){
    var p = S.get().profile || {};
    return (p.cats || []).slice();
  }
  function saveCats(list){
    var s = S.get();
    s.profile.cats = list.slice();
    S.save();
  }
  /* בורר נושאים: בחירה מרובה, "הכול" מנקה את הבחירה */
  function catPicker(sel, onChange){
    var wrap = el('div', {class:'row wrap', style:'gap:8px'});
    function paint(){
      wrap.innerHTML = '';
      var all = exList();
      var allB = el('button', {class:'btn ' + (sel.length ? 'quiet ' : '') + 'sm', type:'button', text:'הכול (' + all.length + ')'});
      allB.addEventListener('click', function(){ sel.length = 0; paint(); onChange(sel); });
      wrap.appendChild(allB);
      CATORDER.forEach(function(c){
        var n = all.filter(function(e){ return e.cat === c; }).length;
        var on = sel.indexOf(c) >= 0;
        var b = el('button', {class:'btn ' + (on ? '' : 'quiet ') + 'sm', type:'button', text: CATS[c].name + ' (' + n + ')'});
        b.addEventListener('click', function(){
          var i = sel.indexOf(c);
          if (i >= 0) sel.splice(i,1); else sel.push(c);
          paint(); onChange(sel);
        });
        wrap.appendChild(b);
      });
    }
    paint();
    return wrap;
  }

  /* ---------- ניווט ואחורה ---------- */
  var navStack = [], popping = false;

  function norm(h){
    if (!h || h === '#' || h === '#/' || h === '#/today') return '#/today';
    return h;
  }
  function parse(h){
    var parts = norm(h || location.hash).replace(/^#\/?/, '').split('/').filter(Boolean);
    return parts.length ? parts : ['today'];
  }
  function parentRoute(){
    var v = parse()[0];
    if (v === 'ex') return '#/today';
    if (v === 'setup' || v === 'welcome') return '#/more';
    return '#/today';
  }
  function go(hash){
    if (norm(location.hash) === norm(hash)) route();
    else location.hash = hash;
  }
  function navBack(){
    var cur = norm(location.hash);
    while (navStack.length && navStack[navStack.length-1] === cur) navStack.pop();
    var target = navStack.length ? navStack[navStack.length-1] : parentRoute();
    if (!target || target === cur) target = parentRoute();
    popping = true;
    if (norm(location.hash) === norm(target)){ popping = false; route(); }
    else location.hash = target;
  }

  function toast(msg){
    toastEl.textContent = msg; toastEl.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function(){ toastEl.hidden = true; }, 2400);
  }
  function exList(){ return window.AIMUN_EXERCISES || []; }
  function exById(id){ return Plan.byId(id); }
  function header(title, sub){
    topmeta.textContent = sub || '';
    document.querySelector('.brand').textContent = title || 'אימון שליטה עצמית';
  }

  /* סרגל עליון במסך פנימי: חזרה + מקום במסלול */
  function stageBar(backText, onBack, step, total, label){
    var bar = el('div', {class:'stagebar'});
    var b = el('button', {class:'steplink', type:'button'});
    b.appendChild(el('span', {class:'arw', 'aria-hidden':'true', text:'→'}));
    b.appendChild(el('span', {text: backText}));
    b.addEventListener('click', onBack);
    bar.appendChild(b);
    if (step) bar.appendChild(el('span', {class:'stagecount', text:'שלב '+step+' מתוך '+total+' · '+label}));
    return bar;
  }

  function chipRow(ex){
    return el('div', {class:'row wrap', style:'gap:6px;margin-bottom:8px'}, [
      el('span', {class:'chip', text: CATS[ex.cat].name}),
      el('span', {class:'chip gray', text: ex.sub}),
      el('span', {class:'chip gray', text: ex.minutes+' דק׳'}),
      el('span', {class:'chip gold', text: 'רמה '+ex.level})
    ]);
  }

  /* ---------- בחירות ההתחלה (התחלה ראשונה ועריכה) ---------- */
  function renderSetup(mode){
    var st = S.get();
    var first = mode !== 'edit';
    header(first ? 'אימון שליטה עצמית' : 'הבחירות שלי', first ? 'התחלה' : 'הגדרות');
    view.innerHTML = '';

    var selCats = myCats();
    var mins = st.profile.minutes || 15;

    if (!first){
      view.appendChild(el('h1', {text:'הבחירות שלי'}));
      view.appendChild(el('p', {class:'tagline', text:'מה שמתאים לך עכשיו. אפשר לשנות מתי שרוצים.'}));
    } else {
      view.appendChild(el('div', {class:'hero'}, [
        el('h1', {text:'30 יום של אימון, 10–15 דקות ביום'}),
        el('p', {class:'tagline', text:'ספרייה של '+exList().length+' תרגילים כתובים במלואם, ותוכנית יומית שמתאימה את עצמה להתקדמות שלך.'}),
        el('p', {class:'small', text:'הכול עובד במכשיר שלך. בלי חשבון, בלי חיבור ל־AI, וההיסטוריה נשמרת מקומית.'})
      ]));
      view.appendChild(el('div', {class:'note'}, [
        el('strong', {text:'לפני שמתחילים: '}),
        el('span', {text:'זה כלי אימון עצמי, לא טיפול ולא תחליף לאבחון או לייעוץ מקצועי. במצב של סכנה ממשית מתקשרים ל־100. במצוקה נפשית אפשר להתקשר לער״ן 1201.'})
      ]));
    }

    var focusBox = catPicker(selCats, function(){});

    var minBox = el('div', {class:'row', style:'gap:8px'});
    [10,15].forEach(function(m){
      var b = el('button', {class:'btn quiet sm', type:'button', text:m+' דקות ביום'});
      if (mins === m) b.className = 'btn sm';
      b.addEventListener('click', function(){
        mins = m;
        Array.prototype.forEach.call(minBox.children, function(c){ c.className = 'btn quiet sm'; });
        b.className = 'btn sm';
      });
      minBox.appendChild(b);
    });

    var setupBlock = block(first ? 'נתאים לך את התוכנית' : 'ההעדפות שלי');
    setupBlock.appendChild(el('div', {class:'card'}, [
      el('h3', {style:'margin-top:0', text:'איזה תרגילים אתה רוצה?'}),
      el('p', {class:'hint', text:'בוחרים נושא אחד או כמה, והתוכנית היומית תיבנה רק מהם. "הכול" = כל 68 התרגילים. אפשר לשנות בכל רגע.'}),
      focusBox,
      el('h3', {text:'כמה זמן ביום?'}),
      minBox
    ]));
    view.appendChild(setupBlock);

    var save = el('button', {class:'btn wide', type:'button', text: first ? 'יאללה, מתחילים' : 'שמור'});
    save.addEventListener('click', function(){
      var s = S.get();
      var keyOf = function(a){ return a.slice().sort().join(','); };
      var changed = (keyOf(s.profile.cats || []) !== keyOf(selCats)) || ((s.profile.minutes||15) !== mins);
      s.profile.cats = selCats.slice(); s.profile.minutes = mins; s.onboarded = true;
      S.save();
      if (first){ go('#/today'); return; }
      var today = s.days[s.day];
      var started = !!(today && today.ids && today.ids.length);
      if (!changed) toast('לא השתנית כלום');
      else if (started) toast('נשמר. התוכנית של היום נשארת כמו שהיא');
      else toast('נשמר. התוכנית של היום תיבנה מחדש');
      go('#/more');
    });
    view.appendChild(save);

    if (first){
      view.appendChild(el('p', {class:'tiny center', style:'margin-top:14px', text:'אפשר לשנות את הבחירות בכל רגע דרך התפריט "עוד".'}));
    } else {
      var cancel = el('button', {class:'btn quiet wide', style:'margin-top:8px', type:'button', text:'ביטול'});
      cancel.addEventListener('click', function(){ go('#/more'); });
      view.appendChild(cancel);
      view.appendChild(el('p', {class:'tiny center', style:'margin-top:14px', text:'ההיסטוריה, הרצף והימים שכבר הושלמו נשמרים כמו שהם. השינוי רק משפיע על בניית התוכנית היומית.'}));
    }
  }

  function renderWelcome(){ renderSetup('first'); }

  /* ---------- היום ---------- */
  function renderToday(){
    var st = S.get();
    if (!st.onboarded){ location.replace('#/welcome'); return; }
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
          el('div', {class:'big', text: doneCount+'/'+plan.items.length}),
          el('div', {class:'tiny', text:'הושלמו'})
        ])
      ]),
      el('div', {class:'progressbar'}, [el('i', {style:'width:'+Math.round(doneCount/Math.max(1,plan.items.length)*100)+'%'})])
    ]));

    var curSel = myCats();
    view.appendChild(el('div', {class:'row', style:'justify-content:space-between;align-items:center;gap:8px;margin:-4px 2px 14px'}, [
      el('span', {class:'tiny', text:'הבחירה שלי: ' + catsLabel(curSel)}),
      el('a', {class:'tiny', href:'#/library', style:'color:var(--accent);font-weight:800;text-decoration:none;white-space:nowrap', text:'בחירת תרגילים'})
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

    var todayBlock = el('div', {class:'block'}, [
      el('div', {class:'block-h'}, [
        el('span', {text:'התרגילים של היום'}),
        el('span', {class:'cnt', text: doneCount+'/'+plan.items.length+' הושלמו'})
      ])
    ]);
    plan.items.forEach(function(ex){
      var done = S.doneToday(ex.id);
      var thT = artThumb(ex);
      var bodyT = el('div', {class:'grow'}, [
        el('div', {class:'row', style:'justify-content:space-between'}, [
          el('span', {class:'chip gray', text: CATS[ex.cat].name}),
          done ? el('span', {class:'done', text:'✓ הושלם'}) : el('span', {class:'tiny', text: ex.minutes+' דק׳'})
        ]),
        el('div', {class:'t', style:'margin-top:8px', text: ex.title}),
        el('div', {class:'m', text: ex.goal})
      ]);
      todayBlock.appendChild(el('a', {class:'excard'+(thT?' withart':''), href:'#/ex/'+ex.id}, thT ? [thT, bodyT] : [bodyT]));
    });
    view.appendChild(todayBlock);

    view.appendChild(el('a', {class:'btn ghost wide', style:'margin-top:6px', href:'#/library', text:'לתרגל תרגיל אחר מהספרייה'}));

    var sum = Plan.stats(st);
    view.appendChild(el('div', {class:'grid3', style:'margin-top:16px'}, [
      el('div', {class:'stat'}, [el('div', {class:'n', text:String(st.streak.count||0)}), el('div', {class:'l', text:'ימים ברצף'})]),
      el('div', {class:'stat'}, [el('div', {class:'n', text:String(sum.exercisesDone)}), el('div', {class:'l', text:'אימונים שנשמרו'})]),
      el('div', {class:'stat'}, [el('div', {class:'n', text:String(sum.distinct)}), el('div', {class:'l', text:'תרגילים שונים'})])
    ]));
  }

  /* ---------- ספרייה ---------- */
  var libSel = null;
  function renderLibrary(){
    header('ספרייה','כל התרגילים');
    view.innerHTML = '';
    if (libSel === null) libSel = myCats();
    var all = exList();
    view.appendChild(el('h1', {text:'ספריית התרגילים'}));
    view.appendChild(el('p', {class:'tagline', text: all.length+' תרגילים מלאים, מחולקים לפי סוג השליטה שהם מאמנים.'}));

    var filterBlock = block('בחירת תרגילים');
    var countEl = el('p', {class:'hint', style:'margin:0 0 10px'});
    var listHost = el('div', {});
    var setBtn = el('button', {class:'btn wide iron', type:'button', style:'margin-top:10px', text:'קבע את הבחירה כתוכנית שלי'});
    setBtn.addEventListener('click', function(){
      saveCats(libSel);
      toast('התוכנית תיבנה מהבחירה הזו');
      setTimeout(function(){ go('#/today'); }, 350);
    });
    function paintList(){
      var cats = libSel.length ? libSel : CATORDER;
      var shown = all.filter(function(e){ return cats.indexOf(e.cat) >= 0; });
      countEl.textContent = libSel.length
        ? 'מוצגים ' + shown.length + ' תרגילים מתוך ' + all.length + ' — ' + catsLabel(libSel)
        : 'מוצגים כל ' + all.length + ' התרגילים. אפשר לבחור נושא אחד או כמה.';
      listHost.innerHTML = '';
      cats.forEach(function(cat){
        var list = all.filter(function(e){ return e.cat === cat; });
        if (!list.length) return;
        var doneN = list.filter(function(e){ return S.statsFor(e.id); }).length;
        var catBlock = el('div', {class:'block'}, [
          el('div', {class:'block-h'}, [
            el('span', {text: CATS[cat].name}),
            el('span', {class:'cnt', text: doneN+'/'+list.length+' נוסו'})
          ])
        ]);
        list.forEach(function(ex){
          var stt = S.statsFor(ex.id);
          var th = artThumb(ex);
          var body = el('div', {class:'grow'}, [
            el('div', {class:'t', text: ex.title}),
            el('div', {class:'m', text: ex.goal}),
            el('div', {class:'tiny', style:'margin-top:6px;color:#63627f', text: ex.sub}),
            el('div', {class:'row', style:'justify-content:space-between;align-items:baseline;gap:8px;margin-top:6px'}, [
              el('span', {class:'tiny', style:'white-space:nowrap;font-weight:700', text: ex.minutes+' דק׳ · רמה '+ex.level}),
              stt ? el('span', {class:'tiny', style:'color:var(--accent);white-space:nowrap;font-weight:750', text:'נוסה '+stt.n+'×'}) : el('span', {class:'tiny', style:'white-space:nowrap', text:'טרם נוסה'})
            ])
          ]);
          catBlock.appendChild(el('a', {class:'excard'+(th?' withart':''), href:'#/ex/'+ex.id}, th ? [th, body] : [body]));
        });
        listHost.appendChild(catBlock);
      });
    }
    var picker = catPicker(libSel, function(){ paintList(); });
    filterBlock.appendChild(el('div', {class:'card'}, [
      countEl, picker, setBtn
    ]));
    view.appendChild(filterBlock);
    view.appendChild(listHost);
    paintList();
  }

  function block(title, countText){
    var b = el('div', {class:'block'});
    if (title){
      b.appendChild(el('div', {class:'block-h'}, [
        el('span', {text:title}),
        countText ? el('span', {class:'cnt', text:countText}) : null
      ]));
    }
    return b;
  }

  function artThumb(ex){
    var art = (window.AIMUN_ART || {})[ex.id];
    if (!art || !art.src) return null;
    return el('img', {class:'thumb', src:art.src, alt:'', loading:'lazy', decoding:'async'});
  }

  /* ---------- תרגיל: ארבעה שלבים עם חזרה בכל שלב ---------- */
  function renderExercise(id){
    var ex = exById(id);
    if (!ex){ location.replace('#/library'); return; }
    Engine.stopAll();
    header('תרגיל', CATS[ex.cat].name);

    var st = { pre:null, practice:null, post:null, steps:{}, bag:{}, saved:false };

    function drawPre(){
      Engine.stopAll();
      view.innerHTML = '';
      view.appendChild(stageBar('חזרה', navBack, 1, 4, 'דירוג לפני'));
      view.appendChild(chipRow(ex));
      view.appendChild(el('h1', {text: ex.title}));
      view.appendChild(el('p', {class:'tagline', text: ex.goal}));

      var say = (window.AIMUN_SAYINGS || {})[ex.id];
      if (say && say.t){
        view.appendChild(el('div', {class:'saying'}, [
          el('div', {class:'saying-q', text: say.t}),
          say.s ? el('div', {class:'saying-s', text: 'מקור: ' + say.s}) : null
        ]));
      }

      var exBlock = block('התרגיל');
      exBlock.appendChild(el('div', {class:'card flat'}, [
        el('details', {}, [
          el('summary', {text:'למה זה עובד'}),
          el('p', {class:'small', style:'margin:6px 0 0', text: ex.why}),
          ex.principles && ex.principles.length ? el('p', {class:'tiny', style:'margin:8px 0 0', text:'מבוסס על: '+ex.principles.join(' · ')}) : null
        ])
      ]));

      var art = (window.AIMUN_ART || {})[ex.id];
      if (art && art.src){
        var artWrap = el('div', {class:'artimg'}, [
          el('img', {src: art.src, alt: art.alt || ex.title, loading:'lazy', decoding:'async'})
        ]);
        if (art.arrows){
          var ov = el('div', {class:'artarrows'});
          ov.innerHTML = art.arrows;
          artWrap.appendChild(ov);
        }
        exBlock.appendChild(el('figure', {class:'artcard'}, [
          artWrap,
          art.caption ? el('figcaption', {text: art.caption}) : null
        ]));
      }
      view.appendChild(exBlock);

      var startVal = st.pre == null ? 5 : st.pre;
      var preVal = el('div', {class:'scaleval center', text:String(startVal)});
      var preSlider = el('input', {class:'scale', type:'range', min:0, max:10, step:1, value:String(startVal), 'aria-label':'דירוג לפני התרגיל, 0 רגוע עד 10 שיא העוררות'});
      preSlider.addEventListener('input', function(){ preVal.textContent = preSlider.value; });
      var preBtn = el('button', {class:'btn wide iron', style:'margin-top:10px', type:'button', text: st.pre == null ? 'התחל את התרגיל' : 'המשך לתרגול'});
      preBtn.addEventListener('click', function(){
        st.pre = +preSlider.value;
        drawWork();
        window.scrollTo(0,0);
      });

      var preBlock = block('לפני שמתחילים');
      preBlock.appendChild(el('div', {class:'card'}, [
        el('div', {class:'lbl', style:'font-weight:600', text:'כמה מותח או כועס אתה עכשיו?'}),
        preVal,
        preSlider,
        el('div', {class:'row', style:'justify-content:space-between'}, [
          el('span', {class:'tiny', text:'0 = רגוע לגמרי'}), el('span', {class:'tiny', text:'10 = שיא העוררות'})
        ]),
        preBtn
      ]));
      view.appendChild(preBlock);
      view.appendChild(el('p', {class:'tiny center', text:'אפשר לחזור אחורה מכל שלב. שום דבר לא נשמר עד שתלחץ "שמור וסיים".'}));
    }

    function drawWork(){
      Engine.stopAll();
      view.innerHTML = '';
      view.appendChild(stageBar('חזור לדירוג', function(){ drawPre(); window.scrollTo(0,0); }, 2, 4, 'תרגול'));
      view.appendChild(el('h1', {style:'font-size:21px;margin-top:4px', text: ex.title}));
      view.appendChild(el('p', {class:'tagline', style:'margin-bottom:14px'}, [
        el('span', {text:'דירוג לפני התרגיל: '}),
        el('strong', {text:String(st.pre)}),
        el('span', {text:' מתוך 10'})
      ]));

      var stepsCard = el('div', {class:'card'});
      stepsCard.appendChild(el('h3', {style:'margin-top:0', text:'שלבי התרגיל'}));
      ex.steps.forEach(function(t, i){
        var row = el('div', {class:'step', role:'button', tabindex:'0'}, [
          el('div', {class:'num', text:String(i+1)}),
          el('div', {class:'txt', text:t})
        ]);
        if (st.steps[i]) row.classList.add('done');
        var toggle = function(){
          st.steps[i] = !st.steps[i];
          row.classList.toggle('done', !!st.steps[i]);
        };
        row.addEventListener('click', toggle);
        row.addEventListener('keydown', function(ev){
          if (ev.key === ' ' || ev.key === 'Enter'){ ev.preventDefault(); toggle(); }
        });
        stepsCard.appendChild(row);
      });
      stepsCard.appendChild(el('p', {class:'hint', text:'אפשר לסמן כל שלב בקשה. השלבים נשארים קריאים גם בלי סימון.'}));
      var stepsBlock = block('שלבי התרגיל', ex.steps.length+' שלבים');
      stepsBlock.appendChild(stepsCard);
      view.appendChild(stepsBlock);

      var practiceCard = el('div', {class:'card'});
      practiceCard.appendChild(el('h3', {style:'margin-top:0', text:'תרגול'}));
      if (st.practice){
        practiceCard.appendChild(el('div', {class:'fb good'}, [
          el('strong', {text:'התרגול הושלם. '}),
          el('span', {text: (st.practice.summary ? st.practice.summary + '.' : '')})
        ]));
        var again = el('button', {class:'btn quiet wide', style:'margin-top:6px', type:'button', text:'לעשות את התרגול שוב'});
        again.addEventListener('click', function(){
          st.practice = null; st.bag = {}; drawWork(); window.scrollTo(0,0);
        });
        practiceCard.appendChild(again);
        var cont = el('button', {class:'btn wide', style:'margin-top:8px', type:'button', text:'המשך לדירוג שאחרי'});
        cont.addEventListener('click', function(){ drawPost(); window.scrollTo(0,0); });
        practiceCard.appendChild(cont);
      } else {
        var host = el('div', {});
        practiceCard.appendChild(host);
        Engine.renderPractice(ex, host, function(res){
          st.practice = res;
          drawPost();
          window.scrollTo(0,0);
        }, st.bag);
      }
      var pracBlock = block('תרגול');
      pracBlock.appendChild(practiceCard);
      view.appendChild(pracBlock);
    }

    function drawPost(){
      Engine.stopAll();
      view.innerHTML = '';
      view.appendChild(stageBar('חזור לתרגול', function(){ drawWork(); window.scrollTo(0,0); }, 3, 4, 'דירוג אחרי'));
      view.appendChild(el('h1', {style:'font-size:21px;margin-top:4px', text:'איפה אתה עכשיו?'}));
      view.appendChild(el('p', {class:'tagline', text: ex.title + ' · דירוג לפני: ' + st.pre + ' מתוך 10'}));

      var startVal = st.post == null ? Math.max(0, (st.pre == null ? 5 : st.pre) - 2) : st.post;
      var val = el('div', {class:'scaleval center', text:String(startVal)});
      var sl = el('input', {class:'scale', type:'range', min:0, max:10, step:1, value:String(startVal), 'aria-label':'דירוג אחרי התרגיל, 0 רגוע עד 10 שיא העוררות'});
      sl.addEventListener('input', function(){ val.textContent = sl.value; });
      var b = el('button', {class:'btn wide', style:'margin-top:10px', type:'button', text:'סיים ולתת משוב'});
      b.addEventListener('click', function(){
        st.post = +sl.value;
        drawFeedback();
        window.scrollTo(0,0);
      });

      var postBlock = block('הדירוג שאחרי');
      postBlock.appendChild(el('div', {class:'card'}, [
        el('div', {class:'lbl', style:'font-weight:600', text:'דרג את העוררות עכשיו'}),
        val,
        sl,
        el('div', {class:'row', style:'justify-content:space-between'}, [
          el('span', {class:'tiny', text:'0 = רגוע'}), el('span', {class:'tiny', text:'10 = שיא'})
        ]),
        b
      ]));
      view.appendChild(postBlock);
    }

    function drawFeedback(){
      Engine.stopAll();
      view.innerHTML = '';
      view.appendChild(stageBar('חזור לדירוג', function(){ drawPost(); window.scrollTo(0,0); }, 4, 4, 'משוב'));

      var f = Engine.feedback(ex, {pre:st.pre, post:st.post, practice:st.practice});
      var card = el('div', {class:'card'});
      card.appendChild(el('h3', {style:'margin-top:0', text:'משוב אישי'}));
      card.appendChild(el('div', {class:'big', style:'margin-bottom:8px', text:f.title}));
      f.lines.forEach(function(t){ card.appendChild(el('p', {class:'small', style:'margin:0 0 8px', text:t})); });

      var save = el('button', {class:'btn wide', style:'margin-top:6px', type:'button', text:'שמור וסיים'});
      save.addEventListener('click', function(){
        if (st.saved) return;
        st.saved = true; save.disabled = true;
        S.addResult({
          id: ex.id, pre: st.pre, post: st.post,
          practice: { type:(st.practice&&st.practice.type)||'none', score:(st.practice&&st.practice.score!=null)?st.practice.score:100, summary:(st.practice&&st.practice.summary)||'', answers:(st.practice&&st.practice.answers)||null }
        });
        toast('נשמר בהיסטוריית האימונים');
        setTimeout(function(){ go('#/today'); }, 550);
      });
      card.appendChild(save);

      var redo = el('button', {class:'btn quiet wide', style:'margin-top:8px', type:'button', text:'לעשות שוב מההתחלה'});
      redo.addEventListener('click', function(){
        st = { pre:null, practice:null, post:null, steps:{}, bag:{}, saved:false };
        drawPre(); window.scrollTo(0,0);
      });
      card.appendChild(redo);
      var fbBlock = block('המשוב');
      fbBlock.appendChild(card);
      view.appendChild(fbBlock);
    }

    drawPre();
  }

  /* ---------- התקדמות ---------- */
  function renderProgress(){
    var st = S.get();
    header('התקדמות','');
    view.innerHTML = '';
    var sum = Plan.stats(st);
    var imp = S.avgImprove();

    view.appendChild(el('h1', {text:'התקדמות'}));
    var progBlock = block('ההתקדמות שלי', sum.daysDone+'/30 ימים');
    progBlock.appendChild(el('div', {class:'grid3', style:'margin:0 0 9px'}, [
      el('div', {class:'stat'}, [el('div', {class:'n', text:String(sum.daysDone)+'/30'}), el('div', {class:'l', text:'ימים שהושלמו'})]),
      el('div', {class:'stat'}, [el('div', {class:'n', text:String(st.streak.count||0)}), el('div', {class:'l', text:'ימים ברצף'})]),
      el('div', {class:'stat'}, [el('div', {class:'n', text: imp.toFixed(1)}), el('div', {class:'l', text:'ירידת מתח ממוצעת'})])
    ]));
    view.appendChild(progBlock);

    var map = el('div', {class:'grid30'});
    for (var d=1; d<=30; d++){
      var rec = st.days[d];
      var cls = 'dot' + (rec && rec.done ? ' on' : (rec && rec.ids && rec.ids.length ? ' part' : ''));
      map.appendChild(el('div', {class:cls, title:'יום '+d, style:'width:100%;height:14px;border-radius:4px'}));
    }
    progBlock.appendChild(el('div', {class:'card'}, [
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
    var workBlock = null;
    if (catRows.length){
      workBlock = block('איפה זה עובד לך');
      view.appendChild(workBlock);
      var tbl = el('div', {class:'card'});
      catRows.sort(function(a,b){ return b.imp-a.imp; }).forEach(function(r){
        tbl.appendChild(el('div', {class:'row', style:'justify-content:space-between;padding:7px 0;border-bottom:1px solid var(--line)'}, [
          el('span', {class:'small', text: CATS[r.cat].name}),
          el('span', {class:'small', style:'color:'+(r.imp>0?'var(--accent)':'var(--muted)'), text:'ירידה '+r.imp.toFixed(1)+' · '+r.n+' אימונים'})
        ]));
      });
      workBlock.appendChild(tbl);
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
      if (!workBlock){ workBlock = block('מה כדאי לחזק'); view.appendChild(workBlock); }
      workBlock.appendChild(hc);
    }

    var hist = (st.history||[]).slice(-12).reverse();
    var hbox = el('div', {class:'card'});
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
    var histBlock = block('אימונים אחרונים', hist.length ? hist.length+' אחרונים' : null);
    histBlock.appendChild(hbox);
    view.appendChild(histBlock);
  }

  /* ---------- עוד ---------- */
  function renderMore(){
    var st = S.get();
    header('עוד','');
    view.innerHTML = '';
    view.appendChild(el('h1', {text:'הגדרות ומידע'}));

    var selCats = myCats();
    var mins = st.profile.minutes || 15;

    var prefBlock = block('הבחירות שלי');
    var chipsRow = el('div', {class:'row wrap', style:'gap:6px;margin-bottom:10px'}, [
      el('span', {class:'chip', text:'בחירה: '+catsLabel(selCats)}),
      el('span', {class:'chip gray', text:'זמן: '+mins+' דקות ביום'})
    ]);
    prefBlock.appendChild(el('div', {class:'card'}, [
      chipsRow,
      el('p', {class:'hint', text:'אפשר לשנות את הבחירות בכל רגע. ההיסטוריה וההתקדמות נשמרות.'}),
      (function(){
        var b = el('button', {class:'btn quiet sm', type:'button', text:'שינוי הבחירות'});
        b.addEventListener('click', function(){ go('#/setup'); });
        return b;
      })()
    ]));

    var fbox = catPicker(selCats, function(list){
      saveCats(list);
      chipsRow.firstChild.textContent = 'בחירה: ' + catsLabel(list);
      toast('עודכן');
    });
    var mbox = el('div', {class:'row', style:'gap:8px'});
    [10,15].forEach(function(m){
      var b = el('button', {class:'btn quiet sm', type:'button', text:m+' דקות'});
      if (mins === m) b.className = 'btn sm';
      b.addEventListener('click', function(){
        var s = S.get(); s.profile.minutes = m; S.save();
        Array.prototype.forEach.call(mbox.children, function(c){ c.className = 'btn quiet sm'; });
        b.className = 'btn sm'; toast('עודכן');
      });
      mbox.appendChild(b);
    });

    prefBlock.appendChild(el('div', {class:'card'}, [
      el('h3', {style:'margin-top:0', text:'איזה תרגילים בתוכנית'}),
      el('div', {class:'hint', text:'אפשר לבחור כמה נושאים. השינוי חל על התוכנית של היום ומהיום ואילך.'}),
      fbox,
      el('div', {class:'hint', style:'margin-top:12px', text:'זמן יומי'}),
      mbox
    ]));
    view.appendChild(prefBlock);

    var dataRow = el('div', {class:'row', style:'gap:8px;flex-wrap:wrap'});
    var b1 = el('button', {class:'btn quiet sm', type:'button', text:'הורדת גיבוי'});
    b1.addEventListener('click', function(){
      var blob = new Blob([S.exportJSON()], {type:'application/json'});
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'aimun-backup-'+S.todayStr()+'.json';
      a.click();
      toast('הגיבוי ירד');
    });
    var b2 = el('button', {class:'btn quiet sm', type:'button', text:'שחזור מגיבוי'});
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
    var b3 = el('button', {class:'btn quiet sm', type:'button', text:'איפוס מלא'});
    b3.addEventListener('click', function(){
      if (confirm('למחוק את כל ההיסטוריה והתוכנית? אין דרך חזרה.')){ S.reset(); go('#/welcome'); }
    });
    dataRow.appendChild(b1); dataRow.appendChild(b2); dataRow.appendChild(b3); dataRow.appendChild(file);

    var dataBlock = block('הנתונים שלך');
    dataBlock.appendChild(el('div', {class:'card'}, [
      el('p', {class:'small', text:'כל ההיסטוריה נשמרת במכשיר הזה בלבד. אם מחליפים מכשיר או מנקים את הדפדפן, אפשר לשמור גיבוי ולשחזר ממנו.'}),
      dataRow
    ]));
    view.appendChild(dataBlock);

    var privBlock = block('פרטיות');
    privBlock.appendChild(el('div', {class:'card'}, [
      el('p', {class:'small', style:'margin:0', text:'כל מה שאתה מדרג נשמר בדפדפן שלך בלבד. אין שרת ואין חשבון, אין קוקיז ואין מעקב, ושום מידע לא נאסף ולא נשלח לשום מקום.'})
    ]));
    view.appendChild(privBlock);

    var accessBlock = block('נגישות');
    var accCard = el('div', {class:'card'}, [
      el('p', {class:'small', style:'margin:0', text:'האתר נבנה כך שיהיה שמיש גם לאנשים עם מוגבלות: ניווט מלא במקלדת, ניגודיות תקינה, תמיכה בהגדלת טקסט ובקורא מסך. הצהרת הנגישות המלאה, כולל דרך פנייה, כאן למטה.'})
    ]);
    var accDet = el('details', {class:'acc'});
    accDet.appendChild(el('summary', {class:'small', text:'הצהרת נגישות מלאה'}));
    accDet.appendChild(el('p', {class:'small', style:'margin-top:8px', text:'הצהרת נגישות לאתר "אימון שליטה עצמית — 30 יום". האתר הוא כלי תרגול עצמי שפועל כולו בדפדפן, ואין לו שירות פרונטלי או טלפוני. ההצהרה מתייחסת לאתר בלבד.'}));
    accDet.appendChild(el('p', {class:'small', text:'מה הונגש באתר:'}));
    accDet.appendChild(el('ul', {}, [
      el('li', {text:'האתר בנוי בעברית ובכיווניות מימין לשמאל, עם כותרות וטקסט קריא גם במסך קטן.'}),
      el('li', {text:'כל הפעולות אפשריות במקלדת, עם סימון ברור של מקום הפוקוס.'}),
      el('li', {text:'הכפתורים והקישורים הם רכיבים תקניים עם טקסט קריא לקורא מסך, סרגל הניווט מסומן כ"ניווט ראשי", ולכל דירוג יש תיאור לקורא מסך.'}),
      el('li', {text:'ניגודיות הצבעים בין הטקסט לרקע עומדת בדרישות התקן.'}),
      el('li', {text:'אפשר להגדיל את הטקסט עד 200% בלי שהתוכן ייחתך ובלי גלילה לרוחב.'}),
      el('li', {text:'אין באתר גופנים חיצוניים, אין הבהובים ואין אנימציה שאי אפשר לעצור; מי שהגדיר במערכת שלו צמצום תנועה מקבל את האתר בלי מעברים.'}),
      el('li', {text:'כל תרגיל כתוב במלואו כטקסט, כך שאין תלות בשמע או בווידאו.'}),
      el('li', {text:'האתר נשמר במכשיר ועובד גם בלי חיבור לאינטרנט מרגע שנטען.'})
    ]));
    accDet.appendChild(el('p', {class:'small', text:'רמת הנגישות: האתר תוכנן ופותח לפי התקן הישראלי ת"י 5568 (המבוסס על WCAG 2.0) ברמה AA. הנגישות נבדקה בכלים אוטומטיים ובבדיקה ידנית של ניווט מקלדת, ניגודיות והגדלת טקסט.'}));
    accDet.appendChild(el('p', {class:'small', text:'מגבלות ידועות: אין באתר שירות טלפוני או פיזי; התרגול עצמו הוא השירות. ייתכנו רכיבים שטרם הונגשו במלואם — אם נתקלתם בכזה, נשמח לדעת.'}));
    accDet.appendChild(el('p', {class:'small'}, [
      el('span', {text:'פנייה בנושא נגישות: '}),
      el('a', {href:'mailto:habrit770@gmail.com', dir:'ltr', text:'habrit770@gmail.com'}),
      el('span', {text:' אפשר לכתוב על תקלה, על בקשה להתאמה או על הצעה לשיפור. נחזור בהקדם, ובדרך כלל תוך 5 ימי עסקים.'})
    ]));
    accDet.appendChild(el('p', {class:'accdate', text:'ההצהרה עודכנה ב־30.12.2026.'}));
    accCard.appendChild(accDet);
    accessBlock.appendChild(accCard);
    view.appendChild(accessBlock);

    var aboutBlock = block('מה יש כאן');
    aboutBlock.appendChild(el('div', {class:'card'}, [
      el('ul', {class:'list'}, [
        el('li', {}, [el('div', {class:'small', text: exList().length+' תרגילים כתובים במלואם, בכל ששת התחומים'})]),
        el('li', {}, [el('div', {class:'small', text:'תוכנית 30 יום שמתאימה את עצמה: חוזרת על מה שהתקשו בו ומעלה קושי בהדרגה'})]),
        el('li', {}, [el('div', {class:'small', text:'מדידת תחושה לפני ואחרי, משוב אישי והיסטוריית אימונים'})])
      ]),
      el('p', {class:'tiny', style:'margin-bottom:0', text:'שיטת העבודה: CBT, ACT, קשיבות, ויסות רגשי והרפיה. הכול עובד בלי חיבור ל־AI.'})
    ]));
    view.appendChild(aboutBlock);

    view.appendChild(el('div', {class:'danger'}, [
      el('strong', {text:'במצב חירום: '}),
      el('span', {text:'סכנה ממשית עכשיו — 100. מצוקה נפשית — ער״ן 1201. האתר אינו תחליף לטיפול מקצועי.'})
    ]));
  }

  /* ---------- ניתוב ---------- */
  function route(){
    Engine.stopAll();
    var cur = norm(location.hash);
    if (popping) popping = false;
    else if (navStack[navStack.length-1] !== cur){
      navStack.push(cur);
      if (navStack.length > 30) navStack.shift();
    }

    var p = parse(), v = p[0];
    var tabOn = (v === 'setup' || v === 'welcome') ? 'more' : v;
    Array.prototype.forEach.call(document.querySelectorAll('#tabs a'), function(a){
      a.classList.toggle('on', a.getAttribute('data-tab') === tabOn);
    });

    var showBack = TABS.indexOf(v) < 0;
    if (v === 'welcome' && !S.get().onboarded) showBack = false;
    backbtn.hidden = !showBack;

    if (v === 'welcome') renderSetup(S.get().onboarded ? 'edit' : 'first');
    else if (v === 'setup'){
      if (!S.get().onboarded){ location.replace('#/welcome'); return; }
      renderSetup('edit');
    }
    else if (v === 'library') renderLibrary();
    else if (v === 'ex') renderExercise(p[1]);
    else if (v === 'progress') renderProgress();
    else if (v === 'more') renderMore();
    else renderToday();

    window.scrollTo(0,0);
    try { view.focus({preventScroll:true}); } catch(e){}
  }

  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(function(){});
  backbtn.setAttribute('title','חזרה');
  backbtn.addEventListener('click', navBack);
  document.addEventListener('keydown', function(e){
    if (e.key === 'Escape' && !backbtn.hidden) navBack();
  });
  window.addEventListener('hashchange', route);

  var routed = false;
  function boot(){
    if (routed) return; routed = true;
    var hash = location.hash;
    if (!S.get().onboarded && (!hash || hash === '#/' || hash === '#' || hash === '#/today')){
      location.replace('#/welcome');
      return;
    }
    route();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
