/* 사이트 디자인 고르기. 기본 디자인은 아래 한 줄로 정한다.
   'winter-navy' = 윈터 네이비(밝은 겨울 남색), 'midnight' = 미드나잇(검정 톤, 원래 디자인)
   미리 보기: 주소 뒤에 ?theme=midnight 또는 ?theme=winter-navy 를 붙이면 그 창에서만 바뀐다. */
var SITE_THEME = 'winter-navy';
(function(){
  var t = SITE_THEME;
  try{
    var q = new URLSearchParams(location.search).get('theme');
    if(q === 'midnight' || q === 'winter-navy'){ sessionStorage.setItem('mexx-site-theme', q); }
    t = sessionStorage.getItem('mexx-site-theme') || t;
  }catch(e){}
  document.documentElement.setAttribute('data-theme', t);
})();
