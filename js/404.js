(() => {
  'use strict';

  const $ = id => document.getElementById(id);
  const pathEl = $('bad-path');
  if (pathEl) pathEl.textContent = location.pathname || '/';

  function setAccent(hex) {
    if (!/^#[0-9a-f]{6}$/i.test(hex || '')) return;
    const color = hex.toUpperCase();
    const rgb = [1, 3, 5].map(i => parseInt(color.slice(i, i + 2), 16));
    document.documentElement.style.setProperty('--accent', color);
    document.documentElement.style.setProperty('--accent-rgb', rgb.join(','));
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', color);
  }

  function getProfileAccent(user) {
    if (user?.accent_color != null) {
      const value = Number(user.accent_color);
      if (Number.isFinite(value) && value >= 0) {
        setAccent('#' + value.toString(16).padStart(6, '0').slice(-6));
        return;
      }
    }
    if (/^#[0-9a-f]{6}$/i.test(user?.banner_color || '')) {
      setAccent(user.banner_color);
      return;
    }
    if (!user?.avatar) return;

    const image = new Image();
    image.crossOrigin = 'anonymous';
    image.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = 48;
      const context = canvas.getContext('2d', { willReadFrequently: true });
      if (!context) return;
      context.drawImage(image, 0, 0, 48, 48);
      const pixels = context.getImageData(0, 0, 48, 48).data;
      let r = 0, g = 0, b = 0, count = 0;
      for (let i = 0; i < pixels.length; i += 16) {
        const red = pixels[i], green = pixels[i + 1], blue = pixels[i + 2];
        const brightness = (red + green + blue) / 3;
        if (pixels[i + 3] < 200 || Math.max(red, green, blue) - Math.min(red, green, blue) < 18 || brightness < 28 || brightness > 238) continue;
        r += red;
        g += green;
        b += blue;
        count++;
      }
      if (count) setAccent('#' + [r, g, b].map(value => Math.round(value / count).toString(16).padStart(2, '0')).join(''));
    };
    image.src = `https://cdn.discordapp.com/avatars/${user.id}/${user.avatar}.${user.avatar.startsWith('a_') ? 'gif' : 'png'}?size=128`;
  }

  fetch('https://api.lanyard.rest/v1/users/254854495698157579')
    .then(response => {
      if (!response.ok) throw new Error(`Lanyard returned HTTP ${response.status}`);
      return response.json();
    })
    .then(response => { if (response?.data?.discord_user) getProfileAccent(response.data.discord_user); })
    .catch(error => console.warn('Discord profile accent could not be loaded for the 404 page.', error));

  const siteTip = $('site-tip');
  let tipTarget = null, tipHideTimer = 0;

  function showSiteTip(el) {
    const text = el?.dataset?.tip;
    if (!text) { hideSiteTip(); return; }
    clearTimeout(tipHideTimer);
    tipTarget = el;
    siteTip.textContent = text;
    const r = el.getBoundingClientRect();
    const tw = siteTip.offsetWidth || 100;
    const cx = Math.max(tw / 2 + 10, Math.min(window.innerWidth - tw / 2 - 10, r.left + r.width / 2));
    siteTip.style.left = cx + 'px';
    siteTip.style.top = (r.bottom + 4) + 'px';
    siteTip.classList.add('on');
  }
  function hideSiteTip() {
    clearTimeout(tipHideTimer);
    tipTarget = null;
    tipHideTimer = setTimeout(() => siteTip.classList.remove('on'), 60);
  }

  document.addEventListener('mouseover', e => {
    const el = e.target.closest('[data-tip]');
    if (el) { if (el !== tipTarget) showSiteTip(el); }
    else if (tipTarget) { hideSiteTip(); }
  });
  document.addEventListener('focusin', e => { const el = e.target.closest?.('[data-tip]'); if (el) showSiteTip(el); });
  document.addEventListener('focusout', e => { if (e.target.closest?.('[data-tip]')) hideSiteTip(); });
  document.addEventListener('mouseleave', hideSiteTip);
  document.addEventListener('mousedown', hideSiteTip);
  document.addEventListener('scroll', hideSiteTip, true);
  window.addEventListener('blur', hideSiteTip);
})();
