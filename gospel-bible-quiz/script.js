(function(){var R=document.querySelector('[data-ngjc-gq]');if(!R)return;function E(t,a,h){var e=document.createElement(t);if(a)for(var k in a)e.setAttribute(k,a[k]);if(h!=null)e.innerHTML=h;return e}
function X(s){return String(s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function J(u){return fetch(u).then(function(r){return r.json()})}
function WIZ(f,n,done,label){var st=f.querySelectorAll('.st-step'),i=0,nx=f.querySelector('[data-next]'),bk=f.querySelector('[data-back]'),bar=f.querySelector('.st-bar span'),pg=f.querySelector('.st-prog span');
function val(s){var c=s.querySelector('input:checked');return c?c.value:''}
function show(){for(var k=0;k<st.length;k++)st[k].classList.toggle('on',k===i);bk.hidden=i===0;nx.disabled=!val(st[i]);nx.textContent=i===st.length-1?(label||'See my result'):'Next';bar.style.width=((i+1)/st.length*100)+'%';pg.textContent='Question '+(i+1)+' of '+st.length}
f.addEventListener('change',function(){nx.disabled=!val(st[i]);if(window.matchMedia('(pointer:fine)').matches===false&&i<st.length-1){}});
nx.addEventListener('click',function(){if(!val(st[i]))return;if(i<st.length-1){i++;show();var r=st[i].querySelector('input');if(r)r.focus()}else{var a={};for(var k=0;k<st.length;k++){var c=st[k].querySelector('input:checked');a[c.name]=c.value}done(a)}});
bk.addEventListener('click',function(){if(i>0){i--;show()}});
f.addEventListener('submit',function(e){e.preventDefault()});
show();return{reset:function(){f.reset();i=0;show()},go:function(k){i=k;show()}}}

var D,app=R.querySelector('#gq-app'),home=app.innerHTML,qs=[],i=0,sc=0,miss=[];
function sh(a){for(var k=a.length-1;k>0;k--){var j=Math.floor(Math.random()*(k+1)),t=a[k];a[k]=a[j];a[j]=t}return a}
function q(){var x=qs[i],h='<p class="st-prog">Question '+(i+1)+' of '+qs.length+' \u00b7 Score '+sc+'</p><div class="st-bar" aria-hidden="true"><span style="width:'+((i+1)/qs.length*100)+'%"></span></div><h3 class="t-h" id="gq-q" tabindex="-1">'+X(x.q)+'</h3><div role="group" aria-labelledby="gq-q">';
x.o.forEach(function(o,k){h+='<button type="button" class="gq-opt" data-k="'+k+'">'+X(o)+'</button>'});app.innerHTML=h+'</div><div class="gq-fbw" aria-live="polite"></div>';app.querySelector('#gq-q').focus()}
function end(){var p=Math.round(sc/qs.length*100),msg=p>=90?'Excellent. You know the Gospels well.':p>=70?'Well done. A few to review.':p>=50?'A good start. The studies below will fill the gaps.':'Every question is a door into a Gospel study. Keep going.';
var h='<p class="st-kick">Your score</p><p class="gq-score">'+sc+' / '+qs.length+'</p><p>'+X(msg)+'</p>';
if(miss.length){h+='<p><strong>Review these:</strong></p><ul>'+miss.map(function(x){return'<li>'+X(x.q)+' <a href="'+X(x.l)+'">'+X(x.r)+' study</a></li>'}).join('')+'</ul>'}
h+='<p class="t-row"><button type="button" class="t-btn pri" data-again>Try again</button> <button type="button" class="t-btn" data-home>Pick another category</button></p><p class="t-note">More: <a href="https://narrowgatejc.com/gospel-studies/">Gospel studies</a> \u00b7 <a href="https://narrowgatejc.com/parables-of-jesus/">parables of Jesus</a> \u00b7 <a href="https://narrowgatejc.com/christmas-bible-quiz/">Christmas Bible quiz</a></p>';app.innerHTML=h;app.focus()}
var cat='all';function start(){qs=sh(D.q.filter(function(x){return cat==='all'||x.c===cat}).slice());if(cat==='all')qs=qs.slice(0,15);i=0;sc=0;miss=[];q()}
function bind(){var b=app.querySelector('[data-gq-start]');if(b)b.disabled=false}
J(R.getAttribute('data-src')).then(function(d){D=d;bind();
app.addEventListener('click',function(e){var t=e.target.closest('button');if(!t)return;
if(t.hasAttribute('data-gq-start')){var c=app.querySelector('input[name=gc]:checked');cat=c?c.value:'all';start();return}
if(t.hasAttribute('data-again')){start();return}if(t.hasAttribute('data-home')){app.innerHTML=home;bind();return}
if(t.hasAttribute('data-next')){i++;if(i<qs.length)q();else end();return}
if(t.classList.contains('gq-opt')){var x=qs[i],k=+t.getAttribute('data-k'),ok=k===x.a;if(ok)sc++;else miss.push(x);
app.querySelectorAll('.gq-opt').forEach(function(o){o.disabled=true;var kk=+o.getAttribute('data-k');if(kk===x.a)o.classList.add('ok');else if(kk===k)o.classList.add('no')});
app.querySelector('.gq-fbw').innerHTML='<div class="gq-fb"><p><strong>'+(ok?'Correct.':'Not quite. The answer is: '+X(x.o[x.a])+'.')+'</strong> '+X(x.x)+'</p><p class="t-ref">'+X(x.r)+' \u00b7 BSB \u00b7 <a href="'+X(x.l)+'">Read the study</a></p></div><p class="t-row"><button type="button" class="t-btn pri" data-next>'+(i<qs.length-1?'Next question':'See my score')+'</button></p>';app.querySelector('[data-next]').focus()}})}).catch(function(){});
})();