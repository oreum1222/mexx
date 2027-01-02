/* 수강생 전용 화면. 수업일, 과제, 마감은 과제 검사 사이트의 courses.js를 그대로 받아 그린다.
   종강한 반(archived)은 저절로 빠지고, 새 반을 등록하면 저절로 나온다. 아래 표는 이 사이트에서 부르는 이름과 수업 시간만 정한다. */
(function(){
  var HW='https://oreum1222.github.io/homework/';
  // 반 번호: [이 사이트의 강좌 이름, 요일, 시작, 끝, {휴강일: 까닭}, 수업 전날 밤 마감 시각]
  // 마지막 칸이 있으면 수업 전날 그 시각에 마감하고, 없으면 수업 시작 10분 뒤에 마감한다.
  var CLASS={
    'y27-mexx-hwaeon':['국문법 특강','일','10:00','13:30',{'2027-02-07':'설 연휴'},'23:50'],
    'y27-mexx-h2-suneung':['첫 수능 국어','일','14:00','17:30',{'2027-02-07':'설 연휴'}],
    'y27-mexx-winter-hwaeon':['화법과 언어','월','09:00','12:30',{},'23:50']
  };
  // 고1, 고2 학평 예정일
  var EXAMS=[['2027-03-24','3월 학평'],['2027-06-02','6월 학평'],['2027-08-25','8월 학평'],['2027-10-19','10월 학평']];
  var SYS=[['과제 검사','숙제 오답 입력과 약점 분석',HW],['학습 성향 진단','1~2분, 나에게 맞는 학습 방향','https://oreum1222.github.io/oreum-fassessment/']];
  var KAKAO='https://pf.kakao.com/_xlgSXX/chat',LATE=10; // 따로 정하지 않은 반의 과제 마감은 수업 시작 10분 뒤

  var $=function(s){return document.querySelector(s)},all=function(s){return [].slice.call(document.querySelectorAll(s))};
  var esc=function(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})};
  var p2=function(n){return String(n).padStart(2,'0')},iso=function(d){return d.getFullYear()+'-'+p2(d.getMonth()+1)+'-'+p2(d.getDate())};
  var D=function(s,t){return new Date(s+'T'+(t||'00:00')+':00')},add=function(s,n){var d=D(s);d.setDate(d.getDate()+n);return iso(d)};
  var dw=function(s){return '일월화수목금토'[D(s).getDay()]},md=function(s){return +s.slice(5,7)+'/'+ +s.slice(8)},mdw=function(s){return md(s)+'('+dw(s)+')'};
  var gap=function(a,b){return Math.round((D(a)-D(b))/864e5)},dd=function(n){return n===0?'오늘':'D-'+n};
  var plus=function(t,m){var a=t.split(':'),x=+a[0]*60+ +a[1]+m;return p2(Math.floor(x/60))+':'+p2(x%60)};
  // 미리 보기: 주소에 ?now=2027-01-12T20:00 을 붙이면 그 시각의 화면을 볼 수 있다.
  var fake=new URLSearchParams(location.search).get('now'),now=function(){return fake?new Date(fake):new Date()},today=function(){return iso(now())};
  var ar='<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M5 11 11 5M6 5h5v5"/></svg>';

  var LIST=null,failed=false,C=null,cur=null,ym=null,sel=null,desc={};

  function norm(c){
    var m=CLASS[c.id],p=String(c.period||'').match(/([일월화수목금토])(?:\s+(\d{1,2}:\d{2}))?\s*$/)||[];
    var o={id:c.id,sys:c.name,name:m?m[0]:c.name,day:m?m[1]:p[1]||'',s:m?m[2]:p[2]||'',e:m?m[3]:'',off:m?m[4]:{}};
    o.eve=!!(m&&m[5]);o.cut=o.eve?m[5]:o.s?plus(o.s,LATE):'';
    if(!o.e)o.e=o.s?plus(o.s,210):'18:00';
    o.weeks=(c.weeks||[]).filter(function(w){return w.releaseDate}).map(function(w){
      var q=String(w.date||'').match(/^(\d+)\/(\d+)/),y=+w.releaseDate.slice(0,4),due=null;
      if(q){if(+q[1]<+w.releaseDate.slice(5,7))y++;due=y+'-'+p2(q[1])+'-'+p2(q[2]);if(o.eve)due=add(due,-1)}
      return {n:w.week,cls:w.releaseDate,due:due,dueText:w.date||'',topic:String(w.label||'').replace(/^\s*\d+주차\s*[·.,]?\s*/,'')||w.area||'',file:w.file,plan:w.plan||[],ready:w.status!=='tentative'}
    }).sort(function(a,b){return a.cls<b.cls?-1:1});
    return o}
  var began=function(w){return now()>=D(w.cls,C.e)},open=function(w){return w.ready&&began(w)};
  var limit=function(w){return w.due?mdw(w.due)+(C.cut?' '+C.cut:''):w.dueText||'수업 때 안내'};
  var time=function(){return C.s?C.day+' '+C.s+'~'+C.e:C.day};

  // 숙제 쪽수는 주차 파일 앞부분에만 있다. 큰 파일을 다 받지 않고 그 줄이 나오면 멈춘다.
  function load(w){
    if(!open(w)||desc[w.file]!==undefined)return;desc[w.file]=null;
    fetch(HW+w.file).then(function(r){if(!r.ok)throw 0;var rd=r.body.getReader(),de=new TextDecoder(),t='';
      return (function next(){return rd.read().then(function(x){if(x.value)t+=de.decode(x.value,{stream:true});var m=t.match(/"weekMeta"\s*:\s*\{[^}]*?"desc"\s*:\s*("(?:[^"\\]|\\.)*")/);
        if(m){rd.cancel();return JSON.parse(m[1])}if(x.done)return '';return next()})})()})
    .catch(function(){return ''}).then(function(t){
      var m=t.match(/숙제\s*:\s*(.+?)\s*\((\d+문항)\)\.?\s*([\s\S]*)$/);
      desc[w.file]=m?{r:m[1],c:m[2],x:m[3]}:t?{r:t,c:'',x:''}:{r:'',c:'',x:''};if(C)draw()})}
  var range=function(w){var d=open(w)&&desc[w.file];return d&&d.r||''};

  var link=function(x){return '<a href="'+x[2]+'"'+(/^http/.test(x[2])?' target="_blank" rel="noopener"':'')+'><div><b>'+x[0]+'</b><span>'+x[1]+'</span></div>'+ar+'</a>'};
  var exam=function(){return EXAMS.filter(function(x){return x[0]>=today()})[0]};
  var nextClass=function(){return C.weeks.filter(function(w){return !began(w)})[0]};

  function week(foc){
    var W=C.weeks,last=-1;W.forEach(function(w,i){if(began(w))last=i});
    var pre=last<0,i=cur===null?last:W.findIndex(function(w){return w.n===cur});if(i<0||i>last)i=last;
    var w=W[pre?0:i],isLast=i===last,h='';
    var end=w.due?C.cut||'23:59':'',over=w.due&&now()>D(w.due,end),t=today();
    var big=pre?['첫 수업까지',dd(gap(w.cls,t)),mdw(w.cls)+(C.s?' '+C.s:'')]:!w.due?['마감','안내 예정',esc(w.dueText)]:over?['마감','지남',limit(w)]:['마감까지',dd(gap(w.due,t)),limit(w)];
    var strip='',z=w.due||add(w.cls,7);
    for(var k=w.cls;k<=z;k=add(k,1)){var cl=k===w.cls,du=k===w.due,of=C.off[k];
      strip+='<li class="'+(k<t?'past ':'')+(k===t?'now ':'')+(cl?'cl':du?'du':'')+'"'+(k===t?' aria-current="date"':'')+'><small>'+dw(k)+'</small><b>'+md(k)+'</b><span>'+(cl?'수업':du?'마감':of?'휴강':k===t?'오늘':'')+'</span></li>'}
    h+='<div class="card head num"><div class="head-t"><div>'+(pre?'<p class="eb">개강 전, '+w.n+'주차</p>':'<div class="wkbar"><button id="pw" aria-label="지난 주차"'+(i?'':' disabled')+'>‹</button><span>'+w.n+'주차</span><button id="nw" aria-label="다음 주차"'+(isLast?' disabled':'')+'>›</button>'+(isLast?'':'<button class="more" id="bk">이번 주로 돌아가기</button>')+'</div>')+
      '<h2 tabindex="-1" id="wt">'+esc(w.topic)+'</h2><p class="sub">'+esc(C.name)+', '+time()+'</p></div>'+
      '<div class="left"><small>'+big[0]+'</small><b>'+big[1]+'</b><span>'+big[2]+'</span></div></div><ol class="strip" aria-label="수업부터 마감까지">'+strip+'</ol></div>';
    load(w);var d=desc[w.file],title,tag='',note='';
    if(pre){title='첫 과제 <em>'+mdw(w.cls)+' 수업 뒤</em>';note='수업이 끝나면 과제 범위가 이 자리에 올라옵니다.'}
    else if(!w.ready){title='과제 범위 안내 예정';note='수업 때 안내한 내용이 먼저입니다.'}
    else if(d===null){title='과제 범위';note='불러오는 중입니다.'}
    else if(!d.r){title=esc(w.topic);note='자세한 범위는 과제 검사에서 볼 수 있습니다.'}
    else{title=esc(d.r);tag=d.c?'<span class="tag">'+d.c+'</span>':'';note=esc(d.x)}
    var days=open(w)&&w.plan.length?'<ol class="days" aria-label="요일별 분량">'+w.plan.map(function(x,n){return '<li'+(add(w.cls,n+1)===t?' class="now" aria-current="date"':'')+'><small>'+esc(x[0])+'</small><b>'+esc(x[1])+'</b><span>'+esc(x[2])+'</span></li>'}).join('')+'</ol>':'';
    var act=pre||!w.ready?'':'<div class="hw-b"><a class="go" href="'+HW+'" target="_blank" rel="noopener">과제 검사 하러 가기</a><span class="sub">‘'+esc(C.sys)+'’, '+w.n+'주차를 고르세요.</span></div>';
    h+='<div class="row"><div class="card hw num"><span class="eb">'+(isLast?'이번 주 과제':w.n+'주차 과제')+'</span><div class="hw-t"><h2>'+title+'</h2>'+tag+'</div>'+(note?'<p class="sub">'+note+'</p>':'')+days+act+
      '<ol class="steps"><li><i>01</i><b>수업 뒤, 새 과제</b><span>이 자리에서 범위를 확인합니다.</span></li><li><i>02</i><b>마감 전, 오답 입력</b><span>채점하고 틀린 문항을 과제 검사에 입력합니다.</span></li><li><i>03</i><b>수업 날, 교재 확인</b><span>팀가경 조교쌤이 교재를 보고 한 번 더 확인합니다.</span></li></ol></div>'+
      '<div class="card links"><h2>학습 시스템</h2>'+SYS.map(link).join('')+'</div></div>';
    h+='<div class="row half"><div class="card"><h2>과제 검사 <em>안내</em></h2><dl class="kv num"><dt>마감</dt><dd>'+(C.s?'<b>매주 '+(C.eve?'월화수목금토일'['화수목금토일월'.indexOf(C.day)]:C.day)+'요일 '+C.cut+'</b>, ':'')+(C.eve?'수업 전날 밤입니다.':'수업 시작 '+LATE+'분 뒤입니다.')+' 안내 문자가 없어도 매주 같습니다.</dd><dt>늦은 제출</dt><dd>마감이 지나면 과제 제출로 인정되지 않습니다.</dd><dt>결과</dt><dd>입력한 오답으로 강점과 약점을 분석합니다. 마지막 화면을 꼭 확인하세요.</dd><dt>준비물</dt><dd>교재는 언제나 가지고 다닙니다.</dd></dl></div>'+
      '<div class="card links"><h2>결석과 <em>질문</em></h2>'+[['보강 영상과 보강 자료','결석한 회차의 강의 영상과 자료, 비밀번호 필요','makeup.html'],['보강 신청과 질의응답','카카오톡 채널에서 가경T와 조교팀이 답합니다.',KAKAO],['강의 시간표와 커리큘럼','강좌별 시간, 회차, 개강일','courses.html']].map(link).join('')+'</div></div>';
    $('#v-week').innerHTML=h;
    var mv=function(id,k){var b=$('#'+id);if(b)b.onclick=function(){cur=W[i+k].n===W[last].n?null:W[i+k].n;week(id)}};mv('pw',-1);mv('nw',1);
    if($('#bk'))$('#bk').onclick=function(){cur=null;week('wt')};
    if(foc){var b=$('#'+foc);(b&&!b.disabled?b:$('#wt')).focus()}}

  /* 이번 달 */
  function tags(k){var o=[];C.weeks.forEach(function(w,i){if(w.cls===k){o.push(['c','수업']);if(!i)o.push(['s','개강'])}});
    if(C.weeks.some(function(w){return w.due===k}))o.push(['e','과제 마감']);
    if(C.off[k])o.push(['s','휴강']);EXAMS.forEach(function(x){if(x[0]===k)o.push(['m',x[1]])});return o}
  var doing=function(w){return [add(w.cls,1),w.due?add(w.due,-1):add(w.cls,6)]};
  function cal(foc){
    var y=ym[0],m=ym[1],s=new Date(y,m,1),h='';$('#mt').textContent=y+'년 '+(m+1)+'월';s.setDate(1-s.getDay());s=iso(s);
    for(var r=0;r<6;r++){var f=add(s,r*7),c='',b='';if(r&&D(f).getMonth()!==m)break;
      for(var i=0;i<7;i++){var k=add(f,i),out=D(k).getMonth()!==m,tg=out?[]:tags(k);
        c+='<button class="d'+(out?' out':'')+(k===today()?' now':'')+'" data-k="'+k+'"'+(out?' disabled':'')+' aria-pressed="'+(k===sel)+'" aria-label="'+(m+1)+'월 '+ +k.slice(8)+'일 '+dw(k)+'요일'+tg.map(function(t){return ', '+t[1]}).join('')+'"><span class="n num">'+ +k.slice(8)+'</span>'+tg.map(function(t){return '<span class="t '+t[0]+'">'+t[1]+'</span>'}).join('')+'</button>'}
      C.weeks.forEach(function(w){var q=doing(w),a=-1,z=-1;for(var i=0;i<7;i++){var k=add(f,i);if(k>=q[0]&&k<=q[1]&&D(k).getMonth()===m){if(a<0)a=i;z=i}}
        if(a<0)return;var n=z-a+1,t=n>2?w.n+'주차 과제'+(range(w)?': '+range(w):''):w.n+'주차';
        b+='<div class="band num" style="left:calc('+a+'*100%/7 + 4px);width:calc('+n+'*100%/7 - 8px)">'+esc(t)+'</div>'});
      h+='<div class="wkrow">'+c+b+'</div>'}
    $('#grid').innerHTML=h;all('.d').forEach(function(b){b.onclick=function(){sel=b.dataset.k;cal(1)}});if(foc)$('.d[data-k="'+sel+'"]').focus();
    var t='<h2>'+mdw(sel)+'</h2>',n=0,put=function(a,b){t+='<p><b>'+a+'</b>'+b+'</p>';n++};
    EXAMS.forEach(function(x){if(x[0]===sel)put('시험',x[1]+' (예정일)')});if(C.off[sel])put('휴강',C.off[sel]);
    C.weeks.forEach(function(w){if(w.due===sel)put('과제 마감',w.n+'주차 과제'+(C.cut?', '+C.cut+'까지':''))});
    C.weeks.forEach(function(w){if(w.cls===sel){put('수업',w.n+'주차'+(C.s?', '+C.s+'~'+C.e:'')+'<br>'+esc(w.topic));put('새 과제',range(w)?esc(range(w)):began(w)?'수업 때 안내한 내용이 먼저입니다.':'수업 뒤에 올라옵니다.')}});
    C.weeks.forEach(function(w){var q=doing(w);if(q[0]<=sel&&sel<=q[1])put('하는 중인 과제',w.n+'주차'+(range(w)?', '+esc(range(w)):'')+'<br><span class="sub">마감 '+esc(limit(w))+'</span>')});
    if(!n)t+='<p class="sub">등록된 일정이 없습니다.</p>';$('#day').innerHTML=t}
  function month(){
    var W=C.weeks,k=ym[0]+'-'+p2(ym[1]+1),mi=function(s){return +s.slice(0,4)*12+ +s.slice(5,7)-1},v=ym[0]*12+ym[1],t=today();
    if(!sel||sel.slice(0,7)!==k){var ev=[];for(var x=k+'-01';x.slice(0,7)===k;x=add(x,1))if(tags(x).length)ev.push(x);sel=t.slice(0,7)===k&&(tags(t).length||W.some(function(w){var q=doing(w);return q[0]<=t&&t<=q[1]}))?t:ev.filter(function(x){return x>=t})[0]||ev[0]||k+'-01'}
    cal();$('#pm').disabled=v<=Math.min(mi(W[0].cls),mi(t));$('#nm').disabled=v>=Math.max(mi(W[W.length-1].due||W[W.length-1].cls),mi(t));
    var up=[],e=exam(),nx=nextClass(),du=W.filter(function(w){return began(w)&&w.due&&now()<=D(w.due,C.cut||'23:59')})[0];
    if(du)up.push([du.due,du.n+'주차 과제 마감']);if(nx)up.push([nx.cls,nx.n+'주차 수업']);
    Object.keys(C.off).forEach(function(d){if(d>=t)up.push([d,C.off[d]+' 휴강'])});if(e)up.push([e[0],e[1]]);
    up.sort(function(a,b){return a[0]<b[0]?-1:a[0]>b[0]?1:0});
    $('#up').innerHTML='<h2>다가오는 일정</h2><ul>'+up.map(function(x){return '<li><b>'+x[1]+'</b><span>'+mdw(x[0])+'</span><i>'+dd(gap(x[0],t))+'</i></li>'}).join('')+'</ul>';
    var done=W.filter(began).length,rows=W.map(function(w,i){var st=i<done-1?'past':i===done-1?'now':'';
      return [w.cls,'<li class="'+st+'"><i>'+w.n+'</i><div class="p-d">'+mdw(w.cls)+'</div><div class="p-t"><b>'+esc(w.topic)+'</b>'+(range(w)?'<span>'+esc(range(w))+(desc[w.file].c?', '+desc[w.file].c:'')+'</span>':'')+'</div><div class="p-e">마감 '+esc(limit(w))+'</div></li>']});
    Object.keys(C.off).forEach(function(d){rows.push([d,'<li class="off"><i></i><div class="p-d">'+mdw(d)+'</div><div class="p-t">'+C.off[d]+' 휴강</div></li>'])});
    rows.sort(function(a,b){return a[0]<b[0]?-1:1});$('#plan').hidden=false;
    $('#plan').innerHTML='<div class="plan-h"><h2>전체 과정</h2><span class="sub">'+W.length+'회 가운데 '+done+'회 진행</span></div><ol>'+rows.map(function(x){return x[1]}).join('')+'</ol>';
    W.forEach(function(w){load(w)})}
  $('#pm').onclick=function(){ym=ym[1]?[ym[0],ym[1]-1]:[ym[0]-1,11];month()};
  $('#nm').onclick=function(){ym=ym[1]<11?[ym[0],ym[1]+1]:[ym[0]+1,0];month()};

  function draw(){
    var msg=failed?'<div class="card"><h2>수업 일정 불러오기 실패</h2><p class="sub" style="margin:4px 0 14px">인터넷 연결을 확인하고 다시 불러와 주세요. 과제는 <a class="more" href="'+HW+'" target="_blank" rel="noopener">과제 검사</a>에서도 볼 수 있습니다.</p><button class="go rt">다시 불러오기</button></div>':
      LIST&&!LIST.length?'<div class="card"><h2>등록된 수업 없음</h2><p class="sub">새 강좌가 열리면 이 자리에 올라옵니다.</p></div>':!LIST?'<div class="card"><p class="sub" role="status">불러오는 중입니다.</p></div>':'';
    $('#cal2').hidden=!!msg;$('#calmsg').innerHTML=msg;
    if(msg){$('#plan').hidden=true;$('#v-week').innerHTML='<div class="row" style="margin-top:0">'+msg+'<div class="card links"><h2>학습 시스템</h2>'+SYS.concat([['보강 신청과 질의응답','카카오톡 채널',KAKAO]]).map(link).join('')+'</div></div>';all('.rt').forEach(function(b){b.onclick=get});return}
    week();month()}
  function choose(id,save){
    C=LIST.filter(function(c){return c.id===id})[0]||LIST[0];cur=null;sel=null;
    if(!ym){var t=today(),f=C.weeks[0].cls,l=C.weeks[C.weeks.length-1].cls,b=t<f?f:t>l?l:t;ym=[+b.slice(0,4),+b.slice(5,7)-1]}
    if(save)try{localStorage.setItem('mexx-class',C.id)}catch(e){}
    $('#pick').innerHTML=LIST.length<2?'':LIST.map(function(c){return '<button data-c="'+c.id+'" aria-pressed="'+(c===C)+'">'+esc(c.name)+'<small class="num">'+esc(c.day+' '+c.s)+'</small></button>'}).join('');
    draw()}
  $('#pick').onclick=function(e){var b=e.target.closest('[data-c]');if(b){choose(b.dataset.c,1);$('[data-c="'+C.id+'"]').focus()}};
  function get(){
    failed=false;LIST=null;draw();var s=document.createElement('script');s.src=HW+'data/courses.js?v='+Date.now();
    s.onerror=function(){failed=true;draw()};
    s.onload=function(){try{var L=typeof COURSE_LIST!=='undefined'?COURSE_LIST:window.COURSE_LIST,ord=Object.keys(CLASS),at=function(c){var i=ord.indexOf(c.id);return i<0?99:i};
        LIST=L.filter(function(c){return c.academy==='hanti'&&!c.archived}).map(norm).filter(function(c){return c.weeks.length}).sort(function(a,b){return at(a)-at(b)});
        if(!LIST.length)return draw();var id=null;try{id=localStorage.getItem('mexx-class')}catch(e){}choose(id)}
      catch(e){failed=true;draw();throw e}};
    document.body.appendChild(s)}

  /* 자료실: 워크북 해설 목록은 지금처럼 비밀번호를 넣어야 보인다. 한 번 넣으면 해설과 보강 자료까지 이어서 열린다. */
  var GATE={"salt":"CEyz4kPSW/oZp2I36f6k9w==","iv":"zJ3fhwJqr2qV+LPu","ct":"MFbksgRFX2bORzx8dYt2jjrSjN2ApRex"};
  function b64(s){return Uint8Array.from(atob(s),function(c){return c.charCodeAt(0)})}
  async function check(pw){var km=await crypto.subtle.importKey('raw',new TextEncoder().encode(pw),'PBKDF2',false,['deriveKey']),
    key=await crypto.subtle.deriveKey({name:'PBKDF2',salt:b64(GATE.salt),iterations:150000,hash:'SHA-256'},km,{name:'AES-GCM',length:256},false,['decrypt']);
    await crypto.subtle.decrypt({name:'AES-GCM',iv:b64(GATE.iv)},key,b64(GATE.ct))}
  function books(){var s=document.createElement('script');s.src='library-data.js?v='+iso(new Date());
    s.onerror=function(){$('#books').innerHTML='<p class="sub" style="padding:14px 0">목록을 불러오지 못했습니다. 새로 고침 해 주세요.</p>'};
    s.onload=function(){$('#books').innerHTML='<ul class="shelf num">'+(window.MEXX_LIBRARY||[]).map(function(p){var m=String(p.title).match(/^(.*?)\s*(\d+주차)/)||[0,p.title,''];
      return '<li><a href="library-post.html?p='+encodeURIComponent(p.id)+'" aria-label="'+esc(p.title)+'"><small>'+esc(m[1])+'</small><b>'+esc(String(p.category||'').split('·')[0].trim())+'</b><span>'+m[2]+(p.count?'<br>'+p.count+'문항':'')+'</span></a></li>'}).join('')+'</ul>'};document.body.appendChild(s)}
  async function unlock(pw,quiet){try{await check(pw);try{sessionStorage.setItem('mexx-pw',pw)}catch(e){}books()}catch(e){if(!quiet){$('#pwe').textContent='비밀번호가 올바르지 않습니다.';$('#pwi').select()}}}
  $('#lockf').addEventListener('submit',function(e){e.preventDefault();$('#pwe').textContent='';var v=$('#pwi').value;if(v)unlock(v)});
  try{var sp=sessionStorage.getItem('mexx-pw');if(sp)unlock(sp,true)}catch(e){}
  all('.rows [data-l]').forEach(function(a){a.insertAdjacentHTML('beforeend',ar)});

  function go(){var v=location.hash.slice(1);if(!/^(week|month|library)$/.test(v))v='week';
    all('[data-v]').forEach(function(s){s.hidden=s.dataset.v!==v});all('[data-g]').forEach(function(a){a.dataset.g===v?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current')});
    $('#pick').style.visibility=v==='library'?'hidden':'';$('.subbar').classList.toggle('nopick',v==='library');scrollTo({top:0,behavior:'instant'})}
  addEventListener('hashchange',go);go();get();
  // 날짜가 바뀌거나 수업이 끝나는 때를 따라간다. 지난 주차를 보고 있으면 그대로 둔다.
  var stamp=function(){return C?today()+C.weeks.filter(began).length+C.weeks.filter(function(w){return w.due&&now()>D(w.due,C.cut||'23:59')}).length:''},was='';
  setInterval(function(){var s=stamp();if(was&&s!==was)draw();was=s},30000);
})();
