(function(){
'use strict';
var root=document.querySelector('[data-ngjc-smt]');
if(!root||root.getAttribute('data-ready'))return;
root.setAttribute('data-ready','1');
var DATA=null;
try{DATA=JSON.parse(document.getElementById('ngjc-smt-data').textContent);}catch(e){return;}
var BSB_URL=root.getAttribute('data-bsb')||'';
var K={m:'ngjc_smt_mastered',s:'ngjc_smt_streak',c:'ngjc_smt_custom'};
function lsGet(k,d){try{var v=localStorage.getItem(k);return v?JSON.parse(v):d;}catch(e){return d;}}
function lsSet(k,v){try{localStorage.setItem(k,JSON.stringify(v));}catch(e){}}
function $(s){return root.querySelector(s);}
function esc(s){return String(s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
function dayStr(d){d=d||new Date();return d.getFullYear()+'-'+('0'+(d.getMonth()+1)).slice(-2)+'-'+('0'+d.getDate()).slice(-2);}
function dayDiff(a,b){var pa=a.split('-'),pb=b.split('-');return Math.round((new Date(+pb[0],+pb[1]-1,+pb[2])-new Date(+pa[0],+pa[1]-1,+pa[2]))/864e5);}

var mastered=lsGet(K.m,[]); if(!Array.isArray(mastered))mastered=[];
var custom=lsGet(K.c,[]); if(!Array.isArray(custom))custom=[];
var streak=lsGet(K.s,{count:0,last:'',best:0});
var state={pack:DATA.packs[0].id,vid:null,mode:'read',fade:50,verse:null};

function allVerses(){var a=[];DATA.packs.forEach(function(p){p.verses.forEach(function(v){a.push(v);});});return a.concat(custom);}
function packVerses(){if(state.pack==='custom')return custom;if(state.pack==='all')return allVerses();var p=DATA.packs.filter(function(x){return x.id===state.pack;})[0];return p?p.verses:[];}
function findVerse(id){return allVerses().filter(function(v){return v.id===id;})[0]||null;}
function words(t){return t.split(/\s+/).filter(Boolean);}
function coreLetter(w){var m=w.match(/[A-Za-z]/);return m?m[0]:'';}
function hash(s){var h=2166136261;for(var i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);}return h>>>0;}
function seeded(seed){var x=seed||1;return function(){x^=x<<13;x^=x>>>17;x^=x<<5;return ((x>>>0)/4294967296);};}

/* streak + mastery */
function currentStreak(){if(!streak.last)return 0;var d=dayDiff(streak.last,dayStr());return (d===0||d===1)?streak.count:0;}
function practiceToday(){var t=dayStr();if(streak.last===t)return;var d=streak.last?dayDiff(streak.last,t):-1;streak.count=(d===1)?streak.count+1:1;streak.last=t;streak.best=Math.max(streak.best||0,streak.count);lsSet(K.s,streak);renderStats();}
function isMastered(id){return mastered.indexOf(id)>-1;}
function setMastered(id,on){var i=mastered.indexOf(id);if(on&&i<0)mastered.push(id);if(!on&&i>-1)mastered.splice(i,1);lsSet(K.m,mastered);renderStats();renderMasterBtn();}
function renderStats(){
  var total=DATA.packs.reduce(function(n,p){return n+p.verses.length;},0)+custom.length;
  var ids=allVerses().map(function(v){return v.id;});
  var m=mastered.filter(function(id){return ids.indexOf(id)>-1;}).length;
  $('#smt-streak').textContent=currentStreak()+(currentStreak()===1?' day':' days');
  $('#smt-mastered').textContent=m+' of '+total;
  var pct=total?Math.round(100*m/total):0;
  var bar=$('#smt-bar');bar.style.width=pct+'%';bar.parentNode.setAttribute('aria-valuenow',pct);
  $('#smt-best').textContent=streak.best?('Best streak: '+streak.best+(streak.best===1?' day':' days')):'Practice any mode to start a streak.';
}
function renderMasterBtn(){var b=$('#smt-master');if(!b||!state.verse)return;var on=isMastered(state.verse.id);b.setAttribute('aria-pressed',on?'true':'false');b.textContent=on?'Mastered. Tap to undo':'Mark as mastered';}

/* pickers */
function fillPacks(){var s=$('#smt-pack');s.innerHTML=DATA.packs.map(function(p){return '<option value="'+esc(p.id)+'">'+esc(p.name)+' ('+p.verses.length+')</option>';}).join('')+'<option value="all">All verses</option><option value="custom">My custom verses ('+custom.length+')</option>';s.value=state.pack;}
function fillVerses(){var list=packVerses(),s=$('#smt-verse');
  if(!list.length){s.innerHTML='<option value="">No custom verses yet</option>';state.verse=null;render();return;}
  s.innerHTML=list.map(function(v){return '<option value="'+esc(v.id)+'">'+(isMastered(v.id)?'\u2713 ':'')+esc(v.ref)+'</option>';}).join('');
  if(!state.vid||!list.some(function(v){return v.id===state.vid;}))state.vid=list[0].id;
  s.value=state.vid;state.verse=findVerse(state.vid);render();
}
function renderCustomList(){var ul=$('#smt-clist');ul.innerHTML=custom.map(function(v){return '<li><button type="button" class="smt-btn sm" data-open="'+esc(v.id)+'">'+esc(v.ref)+'</button><button type="button" class="smt-btn sm" data-del="'+esc(v.id)+'" aria-label="Remove '+esc(v.ref)+'">Remove</button></li>';}).join('');}

/* modes */
var stage;
function render(){
  stage=$('#smt-stage');
  var nav=$('#smt-nav');
  root.querySelectorAll('[data-mode]').forEach(function(b){b.setAttribute('aria-pressed',b.getAttribute('data-mode')===state.mode?'true':'false');});
  if(!state.verse){stage.innerHTML='<p>Add a custom verse below, or choose another pack.</p>';nav.hidden=true;$('#smt-master').hidden=true;return;}
  nav.hidden=false;$('#smt-master').hidden=false;
  var v=state.verse;
  var head='<p class="smt-ref">'+esc(v.ref)+' <span class="smt-note">(BSB)</span></p>';
  if(state.mode==='read')renderRead(head,v);
  else if(state.mode==='fade')renderFade(head,v);
  else if(state.mode==='first')renderFirst(head,v);
  else renderQuiz(head,v);
  renderMasterBtn();
}
function renderRead(head,v){
  var speak=('speechSynthesis' in window)?'<button type="button" class="smt-btn" id="smt-speak">Listen</button>':'';
  stage.innerHTML=head+'<blockquote class="smt-verse" id="smt-full">'+esc(v.text)+'</blockquote><p class="smt-note">Read the verse slowly two or three times, out loud if you can. Say the reference before and after the verse.</p><div class="smt-row">'+speak+'<button type="button" class="smt-btn pri" data-go="fade">Next: Fade Words</button></div>';
  var sb=$('#smt-speak');
  if(sb)sb.addEventListener('click',function(){try{window.speechSynthesis.cancel();var u=new SpeechSynthesisUtterance(v.ref+'. '+v.text);u.lang='en-US';u.rate=.9;window.speechSynthesis.speak(u);practiceToday();}catch(e){}});
}
function hiddenSet(v,pct){
  var ws=words(v.text),n=ws.length,k=Math.round(n*pct/100),idx=[];
  for(var i=0;i<n;i++)idx.push(i);
  var rnd=seeded(hash(v.id)||1);
  for(var j=n-1;j>0;j--){var r=Math.floor(rnd()*(j+1));var t=idx[j];idx[j]=idx[r];idx[r]=t;}
  var set={};idx.slice(0,k).forEach(function(i){set[i]=1;});return set;
}
function renderFade(head,v){
  var ws=words(v.text),hid=hiddenSet(v,state.fade);
  var html=ws.map(function(w,i){return hid[i]?'<button type="button" class="smt-blank" data-i="'+i+'" aria-label="Hidden word '+(i+1)+'. Tap to peek">'+esc(w)+'</button>':'<span class="smt-w">'+esc(w)+'</span>';}).join(' ');
  var opts=[25,50,75,100],oi=opts.indexOf(state.fade);if(oi<0)oi=1;
  stage.innerHTML=head+'<div class="smt-field"><label class="smt-lab" for="smt-fade">Hide words: <output id="smt-fadeout" for="smt-fade">'+state.fade+'%</output></label><input type="range" id="smt-fade" min="0" max="3" step="1" value="'+oi+'" aria-valuetext="'+state.fade+' percent hidden"></div><p class="smt-verse" id="smt-fadeverse">'+html+'</p><p class="smt-note">Tap any blank to peek at the word, then tap again to hide it. Try to say the whole verse before you peek.</p><div class="smt-row"><button type="button" class="smt-btn" id="smt-peekall" aria-pressed="false">Peek at all</button><button type="button" class="smt-btn pri" data-go="first">Next: First-Letter Typing</button></div>';
  $('#smt-fade').addEventListener('input',function(e){state.fade=[25,50,75,100][+e.target.value];renderFade(head,v);$('#smt-fade').focus();practiceToday();});
  stage.querySelectorAll('.smt-blank').forEach(function(b){b.addEventListener('click',function(){var p=b.classList.toggle('peek');b.setAttribute('aria-label',p?b.textContent+'. Tap to hide':'Hidden word. Tap to peek');practiceToday();});});
  $('#smt-peekall').addEventListener('click',function(e){var on=e.currentTarget.getAttribute('aria-pressed')!=='true';stage.querySelectorAll('.smt-blank').forEach(function(b){b.classList.toggle('peek',on);});e.currentTarget.setAttribute('aria-pressed',on?'true':'false');e.currentTarget.textContent=on?'Hide again':'Peek at all';});
}
var fl={pos:0,miss:0};
function flParts(w){var i=w.search(/[A-Za-z]/);if(i<0)return null;var j=w.length;while(j>i&&!/[A-Za-z0-9\u2019']/.test(w[j-1]))j--;return {pre:w.slice(0,i),first:w[i],mid:w.slice(i+1,j),post:w.slice(j)};}
function renderFirst(head,v){
  fl={pos:0,miss:0};
  var ws=words(v.text);
  var html=ws.map(function(w,i){var p=flParts(w);if(!p)return '<span class="smt-fl"><span class="p">'+esc(w)+'</span></span>';var dots=p.mid.replace(/[A-Za-z]/g,'\u00b7');return '<span class="smt-fl" data-i="'+i+'"><span class="p">'+esc(p.pre)+'</span><span class="c" aria-hidden="true">&nbsp;</span><span class="rest" aria-hidden="true">'+esc(dots)+'</span><span class="p">'+esc(p.post)+'</span></span>';}).join(' ');
  stage.innerHTML=head+'<p class="smt-verse" id="smt-flverse" aria-label="First letter practice for '+esc(v.ref)+'">'+html+'</p><div class="smt-field"><label class="smt-lab" for="smt-flin">Type the first letter of each word</label><input type="text" id="smt-flin" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" inputmode="text" aria-describedby="smt-flmsg"></div><p class="smt-msg" id="smt-flmsg" role="status" aria-live="polite"></p><div class="smt-row"><button type="button" class="smt-btn" id="smt-flhint">Show next letter</button><button type="button" class="smt-btn" id="smt-flreset">Start over</button><button type="button" class="smt-btn pri" data-go="quiz">Next: Fill-in-the-Blank</button></div>';
  var inp=$('#smt-flin');
  var letters=ws.map(flParts);
  function nextIdx(from){for(var i=from;i<ws.length;i++)if(letters[i])return i;return -1;}
  function mark(){var n=nextIdx(fl.pos);stage.querySelectorAll('.smt-fl').forEach(function(s){s.classList.remove('cur');});if(n>-1){var el=stage.querySelector('.smt-fl[data-i="'+n+'"]');if(el)el.classList.add('cur');}return n;}
  function fill(i,ch){var el=stage.querySelector('.smt-fl[data-i="'+i+'"] .c');if(el){el.textContent=letters[i].first;el.parentNode.classList.add('ok');}}
  function advance(i){fill(i);fl.pos=i+1;var n=mark();if(n<0){var total=letters.filter(Boolean).length;var msg=$('#smt-flmsg');msg.className='smt-msg ok';msg.textContent='Well done! You finished '+v.ref+' with '+fl.miss+(fl.miss===1?' miss.':' misses.');practiceToday();if(fl.miss===0)setMastered(v.id,true);fillVersesKeep();}}
  function fillVersesKeep(){var s=$('#smt-verse');var val=s.value;var list=packVerses();s.innerHTML=list.map(function(x){return '<option value="'+esc(x.id)+'">'+(isMastered(x.id)?'\u2713 ':'')+esc(x.ref)+'</option>';}).join('');s.value=val;}
  mark();
  inp.addEventListener('input',function(){
    var typed=inp.value;inp.value='';
    for(var t=0;t<typed.length;t++){var ch=typed[t];if(!/[A-Za-z]/.test(ch))continue;var n=nextIdx(fl.pos);if(n<0)break;
      if(ch.toLowerCase()===letters[n].first.toLowerCase()){advance(n);practiceToday();}
      else{fl.miss++;var msg=$('#smt-flmsg');msg.className='smt-msg bad';msg.textContent='Not quite. Try the next first letter again.';var box=stage.querySelector('.smt-fl.cur');if(box){box.classList.remove('smt-shake');void box.offsetWidth;box.classList.add('smt-shake');}}
    }
  });
  $('#smt-flhint').addEventListener('click',function(){var n=nextIdx(fl.pos);if(n<0)return;fl.miss++;advance(n);inp.focus();});
  $('#smt-flreset').addEventListener('click',function(){renderFirst(head,v);$('#smt-flin').focus();});
}
var quiz={gaps:[],answers:[],sel:-1};
function renderQuiz(head,v){
  var ws=words(v.text),n=ws.length;
  var cand=[];for(var i=0;i<n;i++)if(/[A-Za-z]/.test(ws[i]))cand.push(i);
  var k=Math.max(2,Math.min(cand.length,Math.round(cand.length*0.3)));
  var rnd=seeded((hash(v.id)^0x9e3779b9)>>>0||1);
  for(var j=cand.length-1;j>0;j--){var r=Math.floor(rnd()*(j+1));var t=cand[j];cand[j]=cand[r];cand[r]=t;}
  quiz={gaps:cand.slice(0,k).sort(function(a,b){return a-b;}),answers:[],sel:-1};
  quiz.answers=quiz.gaps.map(function(){return null;});
  var html=ws.map(function(w,i){var g=quiz.gaps.indexOf(i);return g>-1?'<button type="button" class="smt-gap" data-g="'+g+'" aria-label="Blank '+(g+1)+' of '+quiz.gaps.length+'">?</button>':'<span class="smt-w">'+esc(w)+'</span>';}).join(' ');
  var bank=quiz.gaps.map(function(i,g){return {w:ws[i],g:g};});
  for(var q=bank.length-1;q>0;q--){var rr=Math.floor(rnd()*(q+1));var tt=bank[q];bank[q]=bank[rr];bank[rr]=tt;}
  stage.innerHTML=head+'<p class="smt-verse" id="smt-quizverse">'+html+'</p><p class="smt-note">Tap a word from the bank to fill the next blank, or tap a blank first to choose where the word goes. Tap a filled blank to take the word back.</p><div class="smt-bank" id="smt-bank" role="group" aria-label="Word bank">'+bank.map(function(b){return '<button type="button" class="smt-btn" data-w="'+esc(b.w)+'" data-bg="'+b.g+'">'+esc(b.w)+'</button>';}).join('')+'</div><div class="smt-field"><label class="smt-lab" for="smt-qtype">Or type the missing words in order, separated by spaces</label><input type="text" id="smt-qtype" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false"></div><p class="smt-msg" id="smt-qmsg" role="status" aria-live="polite"></p><div class="smt-row"><button type="button" class="smt-btn pri" id="smt-qcheck">Check my answers</button><button type="button" class="smt-btn" id="smt-qreset">Start over</button></div>';
  function norm(w){return w.toLowerCase().replace(/[^a-z0-9\u2019']/g,'').replace(/\u2019/g,"'");}
  function paint(){quiz.gaps.forEach(function(wi,g){var b=stage.querySelector('.smt-gap[data-g="'+g+'"]');b.textContent=quiz.answers[g]||'?';b.classList.toggle('sel',quiz.sel===g);});}
  function place(word,btn){var g=quiz.sel>-1&&!quiz.answers[quiz.sel]?quiz.sel:quiz.answers.indexOf(null);if(g<0)return;quiz.answers[g]=word;if(btn)btn.disabled=true;quiz.sel=-1;paint();}
  stage.querySelectorAll('#smt-bank .smt-btn').forEach(function(b){b.addEventListener('click',function(){place(b.getAttribute('data-w'),b);});});
  stage.querySelectorAll('.smt-gap').forEach(function(b){b.addEventListener('click',function(){var g=+b.getAttribute('data-g');if(quiz.answers[g]){var w=quiz.answers[g];quiz.answers[g]=null;var btn=stage.querySelector('#smt-bank .smt-btn[disabled][data-w="'+w.replace(/"/g,'\\"')+'"]');if(btn)btn.disabled=false;b.classList.remove('good','bad');}quiz.sel=g;paint();});});
  function score(){
    var typed=$('#smt-qtype').value.trim();
    if(typed&&quiz.answers.every(function(a){return !a;})){var tw=typed.split(/\s+/);quiz.gaps.forEach(function(wi,g){quiz.answers[g]=tw[g]||null;});}
    var ok=0;quiz.gaps.forEach(function(wi,g){var b=stage.querySelector('.smt-gap[data-g="'+g+'"]');var good=quiz.answers[g]&&norm(quiz.answers[g])===norm(ws[wi]);b.classList.toggle('good',!!good);b.classList.toggle('bad',!good);if(good)ok++;});
    paint();
    var pct=Math.round(100*ok/quiz.gaps.length),msg=$('#smt-qmsg');
    msg.className='smt-msg '+(ok===quiz.gaps.length?'ok':'bad');
    msg.textContent='Score: '+ok+' of '+quiz.gaps.length+' ('+pct+'%).'+(ok===quiz.gaps.length?' Perfect! This verse is marked as mastered.':' The correct words are shown below.');
    var old=$('#smt-qans');if(old)old.remove();
    if(ok<quiz.gaps.length){var p=document.createElement('p');p.id='smt-qans';p.className='smt-note';p.textContent='Answers in order: '+quiz.gaps.map(function(wi){return ws[wi];}).join(', ');msg.parentNode.insertBefore(p,msg.nextSibling);}
    practiceToday();if(ok===quiz.gaps.length){setMastered(v.id,true);var s=$('#smt-verse'),val=s.value;s.innerHTML=packVerses().map(function(x){return '<option value="'+esc(x.id)+'">'+(isMastered(x.id)?'\u2713 ':'')+esc(x.ref)+'</option>';}).join('');s.value=val;}
  }
  $('#smt-qcheck').addEventListener('click',score);
  $('#smt-qtype').addEventListener('keydown',function(e){if(e.key==='Enter'){e.preventDefault();score();}});
  $('#smt-qreset').addEventListener('click',function(){renderQuiz(head,v);});
}

/* custom verses from the full BSB */
var BSB=null,bsbLoading=null;
function loadBSB(){if(BSB)return Promise.resolve(BSB);if(bsbLoading)return bsbLoading;bsbLoading=fetch(BSB_URL).then(function(r){if(!r.ok)throw new Error('load');return r.json();}).then(function(j){BSB=j;var sel=$('#smt-cbook');sel.innerHTML=Object.keys(j).map(function(b){return '<option value="'+esc(b)+'">'+esc(b==='Psalm'?'Psalms':b)+'</option>';}).join('');sel.value='John';fillChapters();return j;});return bsbLoading;}
function fillChapters(){if(!BSB)return;var b=$('#smt-cbook').value,chs=BSB[b]||[];$('#smt-cchap').innerHTML=chs.map(function(c,i){return '<option value="'+(i+1)+'">'+(i+1)+'</option>';}).join('');fillV();}
function fillV(){if(!BSB)return;var vs=(BSB[$('#smt-cbook').value]||[])[+$('#smt-cchap').value-1]||[];var o=vs.map(function(t,i){return t?'<option value="'+(i+1)+'">'+(i+1)+'</option>':'';}).join('');$('#smt-cvs').innerHTML=o;$('#smt-cve').innerHTML='<option value="">Same verse</option>'+o;}
function addCustom(){
  var msg=$('#smt-cmsg');var b=$('#smt-cbook').value,c=+$('#smt-cchap').value,s=+$('#smt-cvs').value,e=+$('#smt-cve').value||s;
  if(e<s){var t=s;s=e;e=t;}
  if(e-s>9){msg.className='smt-msg bad';msg.textContent='Please choose a range of 10 verses or fewer.';return;}
  var vs=(BSB[b]||[])[c-1]||[],parts=[];for(var i=s;i<=e;i++){if(!vs[i-1]){msg.className='smt-msg bad';msg.textContent='That verse is not in the BSB.';return;}parts.push(vs[i-1]);}
  var ref=b+' '+c+':'+s+(e>s?'-'+e:'');var id='custom:'+ref;
  if(!custom.some(function(v){return v.id===id;})){custom.push({id:id,ref:ref,text:parts.join(' '),custom:true});lsSet(K.c,custom);}
  msg.className='smt-msg ok';msg.textContent=ref+' was added from the BSB.';
  state.pack='custom';state.vid=id;fillPacks();renderCustomList();fillVerses();renderStats();
}

/* wiring */
fillPacks();
$('#smt-pack').addEventListener('change',function(e){state.pack=e.target.value;state.vid=null;fillVerses();});
$('#smt-verse').addEventListener('change',function(e){state.vid=e.target.value;state.verse=findVerse(state.vid);render();});
root.querySelectorAll('[data-mode]').forEach(function(b){b.addEventListener('click',function(){state.mode=b.getAttribute('data-mode');render();practiceToday();});});
stage=$('#smt-stage');
stage.addEventListener('click',function(e){var g=e.target.closest('[data-go]');if(g){state.mode=g.getAttribute('data-go');render();practiceToday();}});
$('#smt-master').addEventListener('click',function(){if(!state.verse)return;setMastered(state.verse.id,!isMastered(state.verse.id));var s=$('#smt-verse'),val=s.value;s.innerHTML=packVerses().map(function(x){return '<option value="'+esc(x.id)+'">'+(isMastered(x.id)?'\u2713 ':'')+esc(x.ref)+'</option>';}).join('');s.value=val;});
$('#smt-prev').addEventListener('click',function(){step(-1);});
$('#smt-next').addEventListener('click',function(){step(1);});
function step(d){var list=packVerses();if(!list.length)return;var i=list.findIndex(function(v){return v.id===state.vid;});i=(i+d+list.length)%list.length;state.vid=list[i].id;state.verse=list[i];$('#smt-verse').value=state.vid;render();}
var det=$('#smt-cdetails');
det.addEventListener('toggle',function(){if(det.open)loadBSB().catch(function(){$('#smt-cmsg').textContent='The BSB text could not be loaded. Please try again.';});});
$('#smt-cbook').addEventListener('change',fillChapters);
$('#smt-cchap').addEventListener('change',fillV);
$('#smt-cadd').addEventListener('click',function(){loadBSB().then(addCustom).catch(function(){});});
$('#smt-clist').addEventListener('click',function(e){var b=e.target.closest('button');if(!b)return;if(b.hasAttribute('data-open')){state.pack='custom';state.vid=b.getAttribute('data-open');fillPacks();fillVerses();}if(b.hasAttribute('data-del')){var id=b.getAttribute('data-del');custom=custom.filter(function(v){return v.id!==id;});lsSet(K.c,custom);if(state.vid===id)state.vid=null;fillPacks();renderCustomList();fillVerses();renderStats();}});
renderCustomList();
fillVerses();
renderStats();
})();
