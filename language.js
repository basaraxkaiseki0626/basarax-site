(() => {
  const en = document.documentElement.lang === 'en';
  const key = 'basarax-language';
  const url = new URL(location.href);
  try {
    if(en) localStorage.setItem(key, 'en');
    else if(localStorage.getItem(key)==='en'){
      url.pathname = url.pathname.replace(/[^/]*$/, name => 'en-'+(name||'index.html'));
      location.replace(url);
    }
  } catch {}
  document.addEventListener('DOMContentLoaded', () => {
    const switcher = document.querySelector('a.language');
    function sync(){
      switcher.search = location.search;
      switcher.hash = location.hash;
    }
    sync();
    switcher.addEventListener('click', () => {
      sync();
      try { localStorage.setItem(key, en?'ja':'en'); } catch {}
    });
    window.addEventListener('hashchange',sync);
  });
})();
