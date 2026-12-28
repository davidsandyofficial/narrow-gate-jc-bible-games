/* NGJC Christian Word of the Year Finder 1.0.0. Vanilla JS, no external requests, nothing stored. */
(function(){
'use strict';
function printEl(el){var b=document.body,p=[],n=el.parentElement;while(n&&n!==b){n.classList.add('ngjc-print-path');p.push(n);n=n.parentElement}b.classList.add('ngjc-printing');var done=function(){b.classList.remove('ngjc-printing');p.forEach(function(x){x.classList.remove('ngjc-print-path')});removeEventListener('afterprint',done)};addEventListener('afterprint',done);window.print();setTimeout(done,1000)}
var root=document.querySelector('[data-ngjc-wy]');if(!root)return;
var app=root.querySelector('#wy-app'),D=null,ans=[],qi=0;
var now=new Date(),YEAR=now.getMonth()>=9?now.getFullYear()+1:now.getFullYear();
function esc(s){return String(s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function byId(id){for(var i=0;i<D.words.length;i++)if(D.words[i].id===id)return D.words[i];return null}
function focusTop(el){el.focus({preventScroll:true});var r=app.getBoundingClientRect();if(r.top<0||r.top>innerHeight*.6)app.scrollIntoView({block:'start'})}
function score(a){var s={};D.words.forEach(function(w){s[w.id]=0});
  a.forEach(function(oi,q){var o=D.q[q].o[oi];for(var k in o.s)s[k]+=o.s[k]+0.01*(q+1)*o.s[k]});
  var best=D.words[0].id;D.words.forEach(function(w){if(s[w.id]>s[best])best=w.id});return best}
function question(){
  var q=D.q[qi],h='<form class="wy-q" novalidate><p class="wy-prog">Question '+(qi+1)+' of '+D.q.length+'</p><div class="wy-bar" aria-hidden="true"><span style="width:'+((qi)/D.q.length*100)+'%"></span></div><fieldset class="t-field"><legend tabindex="-1">'+esc(q.q)+'</legend>';
  q.o.forEach(function(o,i){h+='<label class="wy-opt"><input type="radio" name="o" value="'+i+'"'+(ans[qi]===i?' checked':'')+'> '+esc(o.t)+'</label>'});
  h+='</fieldset><p class="t-err" role="alert"></p><div class="t-row">'+(qi?'<button type="button" class="t-btn" data-back>Back</button>':'')+'<button type="submit" class="t-btn pri">'+(qi===D.q.length-1?'See my word':'Next')+'</button></div></form>';
  app.innerHTML=h;var f=app.querySelector('form');
  f.onsubmit=function(e){e.preventDefault();var c=f.querySelector('input:checked');if(!c){f.querySelector('.t-err').textContent='Choose one answer to continue.';return}
    ans[qi]=+c.value;if(qi<D.q.length-1){qi++;question()}else show(score(ans),true)};
  var b=f.querySelector('[data-back]');if(b)b.onclick=function(){qi--;question()};
  focusTop(f.querySelector('legend'))}
function link(id){return root.dataset.page+'?word='+id}
function show(id,fromQuiz){
  var w=byId(id);if(!w)return;
  var h='<div class="ngjc-print-area"><div class="wy-hero" tabindex="-1"><p class="wy-kick">'+(fromQuiz?'Your word for '+YEAR:'Word of the year')+'</p><h2 class="wy-word">'+esc(w.w)+'</h2></div><div class="wy-body"><p>'+esc(w.m)+'</p>';
  w.v.forEach(function(v){h+='<blockquote class="t-verse"><p>'+esc(v.t)+'</p><p class="t-ref">'+esc(v.r)+' · BSB</p></blockquote>'});
  h+='<h3>A prayer for this year</h3><p>'+esc(w.p)+'</p><h3>Three journal prompts</h3><ol>';w.j.forEach(function(j){h+='<li>'+esc(j)+'</li>'});
  h+='</ol></div></div><div class="t-row t-noprint"><button type="button" class="t-btn pri" data-img>Save as image</button><button type="button" class="t-btn" data-copy>Copy link</button><button type="button" class="t-btn" data-print>Print</button><button type="button" class="t-btn" data-again>Take the quiz again</button></div><p class="t-status" role="status"></p>';
  h+='<div class="t-field wy-switch t-noprint"><label for="wy-pick">Or choose a different word</label><select id="wy-pick">';
  D.words.forEach(function(x){h+='<option value="'+x.id+'"'+(x.id===id?' selected':'')+'>'+esc(x.w)+'</option>'});h+='</select></div>';
  app.innerHTML=h;var st=app.querySelector('[role=status]');
  app.querySelector('[data-img]').onclick=function(){card(w,function(ok){st.textContent=ok?'Image saved. Look in your downloads.':'Your browser could not make the image.'})};
  app.querySelector('[data-copy]').onclick=function(){copy(link(id),function(ok){st.textContent=ok?'Link copied.':'Copy this link: '+link(id)})};
  app.querySelector('[data-print]').onclick=function(){printEl(app.querySelector('.ngjc-print-area'))};
  app.querySelector('[data-again]').onclick=function(){ans=[];qi=0;question()};
  app.querySelector('#wy-pick').onchange=function(e){show(e.target.value,false)};
  try{history.replaceState(null,'',location.pathname+'?word='+id+'#wy-app')}catch(e){}
  focusTop(app.querySelector('.wy-hero'))}
function wrap(ctx,text,maxW){var words=text.split(' '),lines=[],l='';words.forEach(function(x){var t=l?l+' '+x:x;if(ctx.measureText(t).width>maxW&&l){lines.push(l);l=x}else l=t});if(l)lines.push(l);return lines}
function card(w,cb){
  try{var c=document.createElement('canvas'),W=1080,H=1350;c.width=W;c.height=H;var x=c.getContext('2d'),serif='"Iowan Old Style","Palatino Linotype",Palatino,Georgia,serif';
  x.fillStyle='#14213D';x.fillRect(0,0,W,H);
  var g=x.createRadialGradient(W/2,0,50,W/2,0,900);g.addColorStop(0,'rgba(233,162,59,.28)');g.addColorStop(1,'rgba(233,162,59,0)');x.fillStyle=g;x.fillRect(0,0,W,H);
  x.textAlign='center';x.fillStyle='#E9A23B';x.font='700 34px system-ui,sans-serif';x.fillText(('MY WORD FOR '+YEAR).split('').join(String.fromCharCode(8202)),W/2,210);
  x.fillStyle='#FBF7F0';var fs=200;x.font='600 '+fs+'px '+serif;while(x.measureText(w.w).width>W-160&&fs>80){fs-=10;x.font='600 '+fs+'px '+serif}x.fillText(w.w,W/2,430);
  x.fillStyle='#E9A23B';x.fillRect(W/2-80,500,160,6);
  var v=w.v[0],size=48,lines;do{x.font='italic '+size+'px '+serif;lines=wrap(x,v.t,W-200);size-=2}while(lines.length*size*1.45>520&&size>30);
  x.fillStyle='#FBF7F0';var blockH=lines.length*size*1.45+60,y=Math.max(600,560+(640-blockH)/2);lines.forEach(function(l){x.fillText(l,W/2,y);y+=size*1.45});
  x.fillStyle='#E9A23B';x.font='700 34px system-ui,sans-serif';x.fillText(v.r.toUpperCase()+'  ·  BSB',W/2,y+40);
  x.fillStyle='rgba(251,247,240,.75)';x.font='500 30px system-ui,sans-serif';x.fillText('narrowgatejc.com/christian-word-of-the-year',W/2,H-90);
  c.toBlob(function(b){if(!b)return cb(false);var a=document.createElement('a');a.href=URL.createObjectURL(b);a.download='word-of-the-year-'+w.id+'.png';document.body.appendChild(a);a.click();setTimeout(function(){URL.revokeObjectURL(a.href);a.remove()},1000);cb(true)},'image/png')}catch(e){cb(false)}}
function copy(t,cb){if(navigator.clipboard&&window.isSecureContext){navigator.clipboard.writeText(t).then(function(){cb(true)},function(){cb(false)})}else{var x=document.createElement('textarea');x.value=t;document.body.appendChild(x);x.select();var ok=false;try{ok=document.execCommand('copy')}catch(e){}x.remove();cb(ok)}}
fetch(root.dataset.src).then(function(r){return r.json()}).then(function(d){D=d;window.NGJC_WY={score:score,data:D};
  var b=app.querySelector('[data-wy-start]');b.disabled=false;b.onclick=function(){ans=[];qi=0;question()};
  var id=new URLSearchParams(location.search).get('word');if(id&&byId(id))show(id,false);
  root.addEventListener('click',function(e){var a=e.target.closest('.wy-all a[href^="?word="]');if(a){e.preventDefault();show(a.getAttribute('href').split('=')[1].split('#')[0],false)}});
}).catch(function(){app.insertAdjacentHTML('beforeend','<p class="t-err">The quiz did not load. Please refresh the page.</p>')});
})();
