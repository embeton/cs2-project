(() => {
  const bar = document.querySelector('.scroll-progress');
  const links = [...document.querySelectorAll('.nav a[href^="#"]')];
  const sections = links.map(a => document.querySelector(a.getAttribute('href'))).filter(Boolean);

  const onScroll = () => {
    const h = document.documentElement.scrollHeight - window.innerHeight;
    if (bar) bar.style.width = (h > 0 ? (window.scrollY / h) * 100 : 0) + '%';

    const pos = window.scrollY + 140;
    let currentId = sections[0]?.id;
    for (const sec of sections) {
      if (sec.offsetTop <= pos) currentId = sec.id;
    }
    links.forEach(a => a.classList.toggle('active', a.getAttribute('href') === '#' + currentId));
  };

  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
})();
