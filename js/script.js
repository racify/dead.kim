(() => {
  'use strict';

  const CONFIG = {
    discordId: '254854495698157579',
    githubUser: 'racify',
    statsfmUser: 'hunting',
    accountCreatedDate: '04/12/2016'
  };

  const REDUCED_MOTION = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = id => document.getElementById(id);
  const setText = (id, text) => { const el = $(id); if (el) el.textContent = text; };
  const mk = (tag, cls, text) => {
    const el = document.createElement(tag);
    if (cls) el.className = cls;
    if (text != null) el.textContent = text;
    return el;
  };

  const NOTE_SVG_HTML = '<svg class="art-note-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg>';
  setText('pfp-date', CONFIG.accountCreatedDate);

  document.addEventListener('contextmenu', e => e.preventDefault());

  function formatDuration(ms) {
    if (!ms || ms <= 0) return '';
    const totalSec = Math.round(ms / 1000);
    const min = Math.floor(totalSec / 60);
    const sec = totalSec % 60;
    return `${min}:${String(sec).padStart(2, '0')}`;
  }

  function animateHandwriting(el, baseDelay = 0, stepMs = 18) {
    if (!el || REDUCED_MOTION) return;
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, null);
    const textNodes = [];
    let node;
    while ((node = walker.nextNode())) {
      if (node.nodeValue) textNodes.push(node);
    }
    let idx = 0;
    textNodes.forEach(tn => {
      const frag = document.createDocumentFragment();
      for (const ch of tn.nodeValue) {
        if (ch === ' ' || ch === '\n' || ch === '\t') {
          const sp = document.createElement('span');
          sp.className = 'pw-space';
          sp.textContent = ch;
          frag.appendChild(sp);
        } else {
          const s = document.createElement('span');
          s.className = 'pw-char';
          s.textContent = ch;
          s.style.setProperty('--cd', `${baseDelay + idx * stepMs}ms`);
          frag.appendChild(s);
        }
        idx++;
      }
      tn.parentNode.replaceChild(frag, tn);
    });
  }

  function setWrittenText(id, text, stepMs = 18) {
    const el = $(id);
    if (!el) return;
    if (el.textContent === text && el.dataset.written === '1') return;
    el.textContent = text;
    el.dataset.written = '1';
    animateHandwriting(el, 0, stepMs);
  }

  document.querySelectorAll('[data-write]').forEach(el => {
    animateHandwriting(el, Number(el.dataset.write) || 0, Number(el.dataset.step) || 18);
    el.dataset.written = '1';
  });

  const store = {
    get(key, maxAgeMs) {
      try {
        const raw = localStorage.getItem('rk_' + key);
        if (!raw) return null;
        const entry = JSON.parse(raw);
        if (maxAgeMs && Date.now() - entry.t > maxAgeMs) return null;
        return entry.v;
      } catch { return null; }
    },
    getStale(key) {
      try {
        const raw = localStorage.getItem('rk_' + key);
        return raw ? JSON.parse(raw).v : null;
      } catch { return null; }
    },
    set(key, v) {
      try { localStorage.setItem('rk_' + key, JSON.stringify({ t: Date.now(), v })); } catch {}
    }
  };

  function copyString(val) {
    if (!val) return;
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(val).catch(() => {});
    } else {
      const ta = mk('textarea');
      ta.value = val; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); } catch {}
      ta.remove();
    }
  }

  function fetchJSON(url, timeoutMs = 5000) {
    const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = ctrl ? setTimeout(() => ctrl.abort(), timeoutMs) : 0;
    return fetch(url, ctrl ? { signal: ctrl.signal } : undefined)
      .then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .finally(() => clearTimeout(timer));
  }

  function cachedFetch(cacheKey, ttlMs, url, timeoutMs = 5000) {
    const hit = store.get(cacheKey, ttlMs);
    if (hit !== null) return Promise.resolve(hit);
    return fetchJSON(url, timeoutMs)
      .then(data => { store.set(cacheKey, data); return data; })
      .catch(err => {
        const stale = store.getStale(cacheKey);
        if (stale !== null) return stale;
        throw err;
      });
  }

  function setRoundedSquareFavicon(url) {
    if (!url) return;
    const cachedDataUrl = store.get('fav_hi_' + url, 24 * 60 * 60 * 1000);
    const link = $('site-favicon');
    if (cachedDataUrl) {
      if (link) link.href = cachedDataUrl;
      return;
    }
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const size = 128;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        const r = 28;
        ctx.beginPath();
        ctx.moveTo(r, 0);
        ctx.arcTo(size, 0, size, size, r);
        ctx.arcTo(size, size, 0, size, r);
        ctx.arcTo(0, size, 0, 0, r);
        ctx.arcTo(0, 0, size, 0, r);
        ctx.closePath();
        ctx.clip();
        ctx.drawImage(img, 0, 0, size, size);
        const dataUrl = canvas.toDataURL('image/png');
        store.set('fav_hi_' + url, dataUrl);
        if (link) link.href = dataUrl;
      } catch {
        if (link) link.href = url;
      }
    };
    img.onerror = () => { if (link) link.href = url; };
    img.src = url;
  }

  const bottomEmbed = $('bottom-link-embed');
  function updateBottomLink(el) {
    const link = el?.closest?.('a[href]');
    if (!link?.href) { bottomEmbed.classList.remove('on'); return; }
    bottomEmbed.textContent = link.href.replace(/^https?:\/\//, '');
    bottomEmbed.classList.add('on');
  }

  document.addEventListener('mouseover', e => updateBottomLink(e.target));
  document.addEventListener('focusin', e => updateBottomLink(e.target));
  document.addEventListener('focusout', () => bottomEmbed.classList.remove('on'));
  document.addEventListener('mouseleave', () => bottomEmbed.classList.remove('on'));
  document.addEventListener('mousedown', () => bottomEmbed.classList.remove('on'));
  document.addEventListener('scroll', () => bottomEmbed.classList.remove('on'), true);
  window.addEventListener('blur', () => bottomEmbed.classList.remove('on'));

  const SLIDE_VECTORS = [
    { x: '-105vw', y: '20vh', r: -10 },
    { x: '105vw', y: '18vh', r: 10 },
    { x: '-100vw', y: '-20vh', r: 9 },
    { x: '100vw', y: '-18vh', r: -9 },
    { x: '-16vw', y: '100vh', r: -6 },
    { x: '16vw', y: '-100vh', r: 6 }
  ];

  function pickRandomTrajectory(panelEl) {
    const restDeg = Number((Math.random() * 6 - 3).toFixed(1));
    const inIdx = Math.floor(Math.random() * SLIDE_VECTORS.length);
    let outIdx = Math.floor(Math.random() * (SLIDE_VECTORS.length - 1));
    if (outIdx >= inIdx) outIdx++;
    const inc = SLIDE_VECTORS[inIdx];
    const out = SLIDE_VECTORS[outIdx];
    const s = panelEl.style;
    s.setProperty('--rest-rot', restDeg + 'deg');
    s.setProperty('--in-x', inc.x);
    s.setProperty('--in-y', inc.y);
    s.setProperty('--in-r', inc.r + 'deg');
    s.setProperty('--out-x', out.x);
    s.setProperty('--out-y', out.y);
    s.setProperty('--out-r', out.r + 'deg');
  }

  function setupDeskModal(modalEl, panelEl) {
    let closeTimer = 0;
    const open = () => {
      clearTimeout(closeTimer);
      pickRandomTrajectory(panelEl);
      modalEl.classList.remove('closing');
      panelEl.style.animation = 'none';
      void panelEl.offsetWidth;
      panelEl.style.animation = '';
      modalEl.classList.add('on');
    };
    const close = () => {
      if (!modalEl.classList.contains('on') || modalEl.classList.contains('closing')) return;
      modalEl.classList.add('closing');
      modalEl.classList.remove('on');
      clearTimeout(closeTimer);
      closeTimer = setTimeout(() => {
        modalEl.classList.remove('closing');
      }, 320);
    };
    modalEl.addEventListener('click', e => {
      if (!panelEl.contains(e.target)) close();
    });
    return { open, close, isOpen: () => modalEl.classList.contains('on') };
  }

  const pfpDesk = setupDeskModal($('pfp-modal'), $('pfp-panel'));
  const songDesk = setupDeskModal($('song-modal'), $('song-panel'));
  const ghDesk = setupDeskModal($('gh-modal'), $('gh-panel'));

  let activeSongInfo = null;

  function openSongPolaroid(info) {
    if (!info?.title) return;
    const imgEl = $('song-polaroid-img');
    const titleEl = $('song-polaroid-title');
    const durEl = $('song-polaroid-dur');
    imgEl.src = info.img || $('lyrics-cover').src || '';
    imgEl.alt = info.title;
    titleEl.textContent = info.title;
    titleEl.href = info.url || `https://stats.fm/${CONFIG.statsfmUser}`;
    durEl.textContent = info.duration || '';
    songDesk.open();
  }

  const dvAv = $('dv-av');
  dvAv.addEventListener('click', e => { e.stopPropagation(); pfpDesk.open(); });
  dvAv.addEventListener('keydown', e => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pfpDesk.open(); }
  });

  const lyricsCoverBox = $('lyrics-cover-box');
  lyricsCoverBox.addEventListener('click', e => {
    e.stopPropagation();
    if (activeSongInfo) openSongPolaroid(activeSongInfo);
  });
  lyricsCoverBox.addEventListener('keydown', e => {
    if ((e.key === 'Enter' || e.key === ' ') && activeSongInfo) {
      e.preventDefault();
      openSongPolaroid(activeSongInfo);
    }
  });

  $('open-gh-btn').addEventListener('click', e => {
    e.stopPropagation();
    ghDesk.open();
  });

  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      pfpDesk.close();
      songDesk.close();
      ghDesk.close();
    }
  });

  const shareBtn = $('gh-share-btn');
  let shareTimer = 0;
  shareBtn.addEventListener('click', () => {
    copyString(shareBtn.dataset.copy || '');
    clearTimeout(shareTimer);
    shareBtn.querySelector('span').textContent = 'copied!';
    shareTimer = setTimeout(() => { shareBtn.querySelector('span').textContent = 'share'; }, 1200);
  });

  const ART_PROMISES = Object.create(null);

  function upgradeArtworkUrl(url) {
    if (!url || typeof url !== 'string') return '';
    return url
      .replace(/\/\d+x\d+bb\./, '/600x600bb.')
      .replace(/\/image\/ab67616d0000[a-z0-9]+/, '/image/ab67616d0000b273');
  }

  function checkImageLoads(url, timeoutMs = 4500) {
    return new Promise(resolve => {
      if (!url) { resolve(''); return; }
      const probe = new Image();
      const t = setTimeout(() => { probe.src = ''; resolve(''); }, timeoutMs);
      probe.onload = () => { clearTimeout(t); resolve(url); };
      probe.onerror = () => { clearTimeout(t); resolve(''); };
      probe.src = url;
    });
  }

  function searchItunesArtwork(term) {
    const q = (term || '').trim();
    if (!q) return Promise.resolve('');
    const endpoint = `https://itunes.apple.com/search?media=music&entity=song&limit=1&term=${encodeURIComponent(q)}`;
    return fetchJSON(endpoint, 4000)
      .then(r => {
        const hit = r?.results?.[0];
        const raw = hit?.artworkUrl100 || hit?.artworkUrl60 || '';
        return raw ? raw.replace(/\d+x\d+bb/, '600x600bb') : '';
      })
      .catch(() => new Promise(resolve => {
        const cbName = '__rkItunesCb_' + Math.random().toString(36).slice(2);
        const script = document.createElement('script');
        const timer = setTimeout(() => { cleanup(); resolve(''); }, 4000);
        function cleanup() {
          clearTimeout(timer);
          delete window[cbName];
          script.remove();
        }
        window[cbName] = data => {
          cleanup();
          const hit = data?.results?.[0];
          const raw = hit?.artworkUrl100 || hit?.artworkUrl60 || '';
          resolve(raw ? raw.replace(/\d+x\d+bb/, '600x600bb') : '');
        };
        script.onerror = () => { cleanup(); resolve(''); };
        script.src = `${endpoint}&callback=${cbName}`;
        document.body.appendChild(script);
      }));
  }

  function resolveCoverArt(directUrl, terms) {
    const cleanDirect = upgradeArtworkUrl((directUrl || '').trim());
    const termList = (Array.isArray(terms) ? terms : [terms])
      .map(s => (s || '').trim())
      .filter(Boolean);
    const cacheKey = (cleanDirect || '') + '||' + termList.join('|').toLowerCase();
    if (!cleanDirect && !termList.length) return Promise.resolve('');

    const cached = store.get('art_v5_' + cacheKey, 24 * 60 * 60 * 1000);
    if (typeof cached === 'string' && cached) return Promise.resolve(cached);
    if (ART_PROMISES[cacheKey]) return ART_PROMISES[cacheKey];

    const job = (async () => {
      if (cleanDirect) {
        const ok = await checkImageLoads(cleanDirect, 4500);
        if (ok) { store.set('art_v5_' + cacheKey, ok); return ok; }
      }
      for (const q of termList) {
        const candidate = await searchItunesArtwork(q);
        if (candidate) {
          const verified = await checkImageLoads(candidate, 4500);
          if (verified) {
            store.set('art_v5_' + cacheKey, verified);
            return verified;
          }
        }
      }
      return '';
    })().finally(() => { delete ART_PROMISES[cacheKey]; });

    ART_PROMISES[cacheKey] = job;
    return job;
  }

  function applyArtToBox(box, imgEl, directUrl, terms, onResolved) {
    box.classList.remove('loaded');
    resolveCoverArt(directUrl, terms).then(url => {
      if (!url) return;
      imgEl.onload = () => {
        box.classList.add('loaded');
        if (onResolved) onResolved(url);
      };
      imgEl.onerror = () => {
        imgEl.removeAttribute('src');
        box.classList.remove('loaded');
      };
      imgEl.src = url;
    });
  }

  const STATUS_COLORS = { online: '#23a55a', idle: '#f0b232', dnd: '#f23f42', offline: '#80848e' };
  function renderStatusGlyph(status) {
    const c = STATUS_COLORS[status] || STATUS_COLORS.offline;
    if (status === 'dnd') return `<svg viewBox="0 0 12 12"><circle cx="6" cy="6" r="5.5" fill="${c}"/><rect x="3" y="4.9" width="6" height="2.2" rx="1.1" fill="#17181c"/></svg>`;
    if (status === 'idle') return `<svg viewBox="0 0 12 12"><mask id="m-idle"><rect width="12" height="12" fill="#fff"/><circle cx="3.6" cy="3.6" r="3.6" fill="#000"/></mask><circle cx="6" cy="6" r="5.5" fill="${c}" mask="url(#m-idle)"/></svg>`;
    if (status === 'online') return `<svg viewBox="0 0 12 12"><circle cx="6" cy="6" r="5.5" fill="${c}"/></svg>`;
    return `<svg viewBox="0 0 12 12"><circle cx="6" cy="6" r="4.3" fill="none" stroke="${c}" stroke-width="2.4"/></svg>`;
  }

  const DEVICE_SVGS = {
    desktop: '<svg viewBox="0 0 24 24"><path d="M4 3h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-6v2h3a1 1 0 1 1 0 2H7a1 1 0 1 1 0-2h3v-2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zm0 2v10h16V5H4z"/></svg>',
    web: '<svg viewBox="0 0 24 24"><path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm7.9 9h-3.1a15.3 15.3 0 0 0-1.4-5 8.03 8.03 0 0 1 4.5 5zM12 4.1c1 1.3 1.9 3.6 2.2 6.9H9.8c.3-3.3 1.2-5.6 2.2-6.9zM4.1 13h3.1c.1 1.8.6 3.6 1.4 5a8.03 8.03 0 0 1-4.5-5zm3.1-2H4.1a8.03 8.03 0 0 1 4.5-5 15.3 15.3 0 0 0-1.4 5zm4.8 8.9c-1-1.3-1.9-3.6-2.2-6.9h4.4c-.3 3.3-1.2 5.6-2.2 6.9zm3.4-1.9c.8-1.4 1.3-3.2 1.4-5h3.1a8.03 8.03 0 0 1-4.5 5z"/></svg>',
    mobile: '<svg viewBox="0 0 24 24"><path d="M7 2h10a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2zm0 3v12h10V5H7zm5 14a1.25 1.25 0 1 0 0 2.5 1.25 1.25 0 0 0 0-2.5z"/></svg>'
  };

  function renderDevices(d) {
    const host = $('dv-devices');
    if (!host) return;
    if (d.discord_status === 'offline') { host.innerHTML = ''; return; }
    const active = [];
    if (d.active_on_discord_desktop) active.push(DEVICE_SVGS.desktop);
    if (d.active_on_discord_web) active.push(DEVICE_SVGS.web);
    if (d.active_on_discord_mobile) active.push(DEVICE_SVGS.mobile);
    host.style.color = STATUS_COLORS[d.discord_status] || STATUS_COLORS.online;
    host.innerHTML = active.map(svg => `<span class="badge-item">${svg}</span>`).join('');
  }

  const avatarUrl = (u, size = 512) =>
    u?.avatar ? `https://cdn.discordapp.com/avatars/${u.id}/${u.avatar}.${u.avatar.startsWith('a_') ? 'gif' : 'png'}?size=${size}` : '';

  let activeDeco = '';
  function applyAvatarDecoration(deco) {
    const asset = deco?.asset, img = $('dv-deco');
    if (!asset) { activeDeco = ''; img.hidden = true; return; }
    if (asset === activeDeco) return;
    activeDeco = asset;
    img.onload = () => { img.hidden = false; };
    img.onerror = () => { img.hidden = true; };
    img.src = `https://cdn.discordapp.com/avatar-decoration-presets/${asset}.png?size=160&passthrough=true`;
  }

  function applyDiscordProfileExtras(p) {
    if (!p) return;
    const badges = Array.isArray(p.badges) ? p.badges : [];
    const nitro =
      badges.find(b => b.id === 'premium') ||
      badges.find(b => b.id?.startsWith('premium_tenure')) ||
      badges.find(b => b.id?.includes('premium') && b.icon);
    const iconHash = nitro?.icon || ((p.premium_type > 0 || p.premium_since) ? '2ba85e8026a8614b640c2837bcdfe21b' : '');
    if (iconHash) {
      const wrap = $('dv-nitro-wrap'), img = $('dv-nitro');
      img.onload = () => { wrap.hidden = false; };
      img.onerror = () => { wrap.hidden = true; };
      img.src = `https://cdn.discordapp.com/badge-icons/${iconHash}.png`;
    }
    if (p.user?.avatar_decoration_data) applyAvatarDecoration(p.user.avatar_decoration_data);
  }

  cachedFetch('dcdn_' + CONFIG.discordId, 5 * 60 * 1000, 'https://dcdn.dstn.to/profile/' + CONFIG.discordId)
    .then(applyDiscordProfileExtras)
    .catch(() => {});

  function parseDiscordAsset(raw, appId) {
    if (!raw || typeof raw !== 'string') return '';
    if (raw.startsWith('mp:external/')) {
      const rest = raw.slice('mp:external/'.length);
      const slash = rest.indexOf('/');
      if (slash !== -1) {
        const host = rest.slice(0, slash);
        const path = rest.slice(slash + 1);
        if (/^https?$/i.test(host)) return `https://${path}`;
      }
      return 'https://media.discordapp.net/external/' + rest;
    }
    if (raw.startsWith('mp:')) return 'https://media.discordapp.net/' + raw.slice(3);
    if (raw.startsWith('spotify:')) return 'https://i.scdn.co/image/' + raw.slice(8);
    if (/^https?:\/\//.test(raw)) return raw;
    return appId ? `https://cdn.discordapp.com/app-assets/${appId}/${raw}.png?size=512` : '';
  }

  function resolveMusicTrack(d) {
    if (d.listening_to_spotify && d.spotify) {
      const durMs = d.spotify.timestamps?.end && d.spotify.timestamps?.start
        ? Math.max(0, d.spotify.timestamps.end - d.spotify.timestamps.start)
        : 0;
      return {
        ...d.spotify,
        sourceLabel: 'Spotify',
        durationStr: formatDuration(durMs),
        url: d.spotify.track_id ? `https://open.spotify.com/track/${d.spotify.track_id}` : ''
      };
    }
    const acts = d.activities || [];
    const musicAct = acts.find(x =>
      x.type === 2 ||
      /bitchord|music|spotify|soundcloud|deezer|tidal|apple music|youtube music/i.test(x.name || '')
    );
    if (!musicAct || (!musicAct.details && !musicAct.state)) return null;

    const song = (musicAct.details || musicAct.state || '').trim();
    const artist = (musicAct.details && musicAct.state ? musicAct.state : musicAct.name || '').trim();
    const art = musicAct.assets ? parseDiscordAsset(musicAct.assets.large_image, musicAct.application_id) : '';
    const start = musicAct.timestamps?.start;
    const end = musicAct.timestamps?.end;
    const timestamps = start && end && end > start
      ? { start, end }
      : (start ? { start, end: start + 180000 } : null);
    const durMs = start && end && end > start ? end - start : 0;

    return {
      track_id: `${musicAct.application_id || musicAct.name}|${song}|${artist}`,
      song,
      artist,
      album_art_url: art,
      timestamps,
      sourceLabel: musicAct.name || 'BitChord',
      durationStr: formatDuration(durMs),
      url: `https://stats.fm/${CONFIG.statsfmUser}`
    };
  }

  const lyricsCardEl = $('lyrics-card');
  const lyricsTrackEl = $('lyrics-line-track');
  let LY = null, LKY = '', LI = -1, SPD = null, frameRaf = 0, lastFrameTime = 0, lineNodes = [];
  const lyricSpring = { y: 0, target: 0, v: 0, omega: 11.5, init: false };

  function stepSpring(s, dt) {
    const d = s.y - s.target;
    if (Math.abs(d) < 0.05 && Math.abs(s.v) < 0.05) { s.y = s.target; s.v = 0; return; }
    const w = s.omega;
    const e = Math.exp(-w * dt);
    const b = s.v + w * d;
    s.y = s.target + (d + b * dt) * e;
    s.v = (s.v - w * b * dt) * e;
  }

  function paintLyricTrack() {
    lyricsTrackEl.style.transform = `translate3d(0,${(-lyricSpring.y).toFixed(2)}px,0)`;
  }

  function updateLyricTarget(snap = false) {
    const idx = Math.max(0, LI);
    const box = $('lyrics-scroll');
    const el = lineNodes[idx];
    if (box.clientHeight > 0 && el?.classList.contains('l-line')) {
      lyricSpring.target = el.offsetTop + el.offsetHeight / 2 - box.clientHeight / 2;
      if (snap || !lyricSpring.init || REDUCED_MOTION) {
        lyricSpring.y = lyricSpring.target; lyricSpring.v = 0; lyricSpring.init = true;
      }
    }
    paintLyricTrack();
  }

  function parseLRC(raw) {
    const out = [];
    raw.split('\n').forEach(line => {
      const trimmed = line.trim();
      if (!trimmed) return;
      const times = [];
      const re = /\[(\d+):(\d+(?:\.\d+)?)\]/g;
      let m, lastIndex = 0;
      while ((m = re.exec(trimmed))) {
        let sec = +m[1] * 60 + +m[2];
        if (sec > 36000 && m[2].includes('.')) sec = +m[1] * 60 + (+m[2] / 100);
        times.push(sec);
        lastIndex = re.lastIndex;
      }
      if (!times.length) return;
      const text = trimmed.slice(lastIndex).replace(/<[^>]+>/g, '').trim() || '♪';
      times.forEach(time => out.push({ time, text }));
    });
    out.sort((a, b) => a.time - b.time);
    return out;
  }

  function renderLyricStatus(msg) {
    lyricsTrackEl.innerHTML = '';
    lineNodes = [];
    lyricsTrackEl.appendChild(mk('div', 'l-status', msg));
    lyricSpring.y = lyricSpring.target = lyricSpring.v = 0;
    lyricSpring.init = false;
    paintLyricTrack();
  }

  function playbackTick(now) {
    if (!SPD || document.hidden) { frameRaf = 0; lastFrameTime = 0; return; }
    const dt = lastFrameTime ? Math.min(0.05, Math.max(0.001, (now - lastFrameTime) / 1000)) : 0.016;
    lastFrameTime = now;

    const ts = SPD.timestamps;
    const total = ts ? Math.max(1, ts.end - ts.start) : 180000;
    const elapsed = ts ? Math.max(0, Math.min(total, Date.now() - ts.start)) : 0;
    $('lyrics-prog').style.transform = ts ? `scaleX(${(elapsed / total).toFixed(4)})` : 'scaleX(0)';

    if (LY?.l.length) {
      const list = LY.l;
      let k = 0;
      if (!LY.s || !ts) {
        k = Math.max(0, Math.min(list.length - 1, Math.floor((elapsed / total) * list.length)));
      } else {
        const sec = elapsed / 1000;
        let lo = 0, hi = list.length - 1;
        while (lo <= hi) {
          const mid = (lo + hi) >> 1;
          if (list[mid].time <= sec) { k = mid; lo = mid + 1; }
          else { hi = mid - 1; }
        }
      }
      if (k !== LI) {
        const firstActivation = LI === -1;
        LI = k;
        for (let i = 0; i < lineNodes.length; i++) {
          lineNodes[i].classList.toggle('on', i === k);
          lineNodes[i].classList.toggle('near', Math.abs(i - k) === 1);
        }
        updateLyricTarget(firstActivation);
      }
      if (!REDUCED_MOTION) {
        stepSpring(lyricSpring, dt);
        paintLyricTrack();
      }
    }

    frameRaf = requestAnimationFrame(playbackTick);
  }

  function startPlaybackLoop() {
    if (frameRaf || document.hidden || !SPD) return;
    lastFrameTime = 0;
    frameRaf = requestAnimationFrame(playbackTick);
  }
  function stopPlaybackLoop() {
    if (frameRaf) { cancelAnimationFrame(frameRaf); frameRaf = 0; lastFrameTime = 0; }
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stopPlaybackLoop();
    else { updateLyricTarget(true); startPlaybackLoop(); }
  });

  function drawLyrics() {
    lyricsTrackEl.innerHTML = '';
    lineNodes = [];
    LI = -1;
    lyricSpring.init = false;

    if (!LY || !LY.l.length) {
      renderLyricStatus(LY ? 'no lyrics found' : 'loading lyrics…');
      startPlaybackLoop();
      return;
    }

    const frag = document.createDocumentFragment();
    LY.l.forEach(line => {
      const el = mk('div', 'l-line', line.text);
      lineNodes.push(el);
      frag.appendChild(el);
    });
    lyricsTrackEl.appendChild(frag);
    requestAnimationFrame(() => {
      updateLyricTarget(true);
      startPlaybackLoop();
    });
  }

  function fetchLyrics(s) {
    const id = (LKY = s.track_id);
    const cleanSong = s.song.replace(/\s*[\(\[].*?[\)\]]\s*/g, ' ').trim() || s.song;
    const primaryArtist = s.artist.split(/,|;|&|feat\.|ft\./i)[0].trim() || s.artist;
    const artist = encodeURIComponent(primaryArtist);
    const track = encodeURIComponent(cleanSong);
    const dur = s.timestamps ? Math.round((s.timestamps.end - s.timestamps.start) / 1000) : 0;
    const lrcKey = 'lrc_' + id.toLowerCase();
    const cachedLy = store.get(lrcKey, 24 * 60 * 60 * 1000);
    if (cachedLy) {
      LY = cachedLy;
      drawLyrics();
      return;
    }

    LY = null;
    drawLyrics();

    const finish = r => {
      if (LKY !== id) return;
      LY = r?.syncedLyrics
        ? { s: 1, l: parseLRC(r.syncedLyrics) }
        : r?.plainLyrics
          ? { s: 0, l: r.plainLyrics.split('\n').map(t => ({ time: 0, text: t.trim() })).filter(x => x.text) }
          : { s: 0, l: [] };
      if (LY.l.length) store.set(lrcKey, LY);
      drawLyrics();
    };
    const search = () => fetchJSON(`https://lrclib.net/api/search?track_name=${track}&artist_name=${artist}`, 4000)
      .then(list => {
        const matches = (Array.isArray(list) ? list : []).filter(x => x.syncedLyrics || x.plainLyrics)
          .sort((x, y) => Math.abs((x.duration || 0) - dur) - Math.abs((y.duration || 0) - dur));
        finish(matches.find(x => x.syncedLyrics && (!dur || Math.abs((x.duration || 0) - dur) <= 5)) || matches[0] || null);
      })
      .catch(() => finish(null));

    const getUrl = dur > 0
      ? `https://lrclib.net/api/get?track_name=${track}&artist_name=${artist}&duration=${dur}`
      : `https://lrclib.net/api/get?track_name=${track}&artist_name=${artist}`;

    fetchJSON(getUrl, 4000)
      .then(r => (r?.syncedLyrics || r?.plainLyrics ? finish(r) : search()))
      .catch(search);
  }

  function updateTrack(s) {
    if (!s || !s.song) {
      activeSongInfo = null;
      SPD = null; stopPlaybackLoop();
      lyricsCardEl.classList.remove('on');
      setText('lyrics-title', '');
      setText('lyrics-artist', '');
      $('lyrics-cover').removeAttribute('src');
      lyricsCoverBox.classList.remove('loaded');
      $('lyrics-prog').style.transform = 'scaleX(0)';
      renderLyricStatus('');
      LI = -1;
      return;
    }
    const changed = s.track_id !== LKY;
    const wasHidden = !lyricsCardEl.classList.contains('on');
    SPD = s;
    activeSongInfo = {
      title: s.song,
      duration: s.durationStr || '',
      url: s.url || `https://stats.fm/${CONFIG.statsfmUser}`,
      img: s.album_art_url || ''
    };
    lyricsCardEl.classList.add('on');
    setWrittenText('lyrics-title', s.song, 16);
    setWrittenText('lyrics-artist', s.artist.replace(/;\s*/g, ', '), 12);

    if (changed) {
      const tilt = (Math.random() * 7 - 3.5).toFixed(1) + 'deg';
      lyricsCoverBox.style.setProperty('--cover-tilt', tilt);
    }
    const cleanSong = s.song.replace(/\s*[\(\[].*?[\)\]]\s*/g, ' ').trim() || s.song;
    const primaryArtist = s.artist.split(/,|;|&|feat\.|ft\./i)[0].trim() || s.artist;
    applyArtToBox(lyricsCoverBox, $('lyrics-cover'), s.album_art_url, [
      `${cleanSong} ${primaryArtist}`,
      `${s.song} ${s.artist}`,
      cleanSong
    ], resolvedUrl => {
      if (activeSongInfo && activeSongInfo.title === s.song) {
        activeSongInfo.img = resolvedUrl;
      }
    });

    if (changed) {
      renderLyricStatus('Loading lyrics…');
      fetchLyrics(s);
    } else if (wasHidden) {
      drawLyrics();
    } else {
      startPlaybackLoop();
    }
  }

  let lastDisplayName = '', lastDiscordHandle = '', lastStatusText = '';
  function applyDiscordAccent(u) {
    let hex = null;

    if (u?.accent_color != null) {
      const value = Number(u.accent_color);
      if (Number.isFinite(value) && value >= 0) {
        hex = '#' + value.toString(16).padStart(6, '0').slice(-6).toUpperCase();
      }
    }
    if (!hex && /^#[0-9a-f]{6}$/i.test(u?.banner_color || '')) {
      hex = u.banner_color.toUpperCase();
    }
    if (!hex) return false;

    const r = parseInt(hex.slice(1, 3), 16);
    const g = parseInt(hex.slice(3, 5), 16);
    const b = parseInt(hex.slice(5, 7), 16);
    document.documentElement.style.setProperty('--accent', hex);
    document.documentElement.style.setProperty('--accent-rgb', `${r},${g},${b}`);
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', hex);
    return true;
  }

  function extractAvatarAccent(url) {
    if (!url) return;
    const image = new Image();
    image.crossOrigin = 'anonymous';
    image.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = 48;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (!ctx) return;
      ctx.drawImage(image, 0, 0, 48, 48);

      let rSum = 0, gSum = 0, bSum = 0, count = 0;
      const data = ctx.getImageData(0, 0, 48, 48).data;
      for (let i = 0; i < data.length; i += 16) {
        const r = data[i], g = data[i + 1], b = data[i + 2];
        const max = Math.max(r, g, b), min = Math.min(r, g, b);
        const saturation = max - min;
        const brightness = (r + g + b) / 3;
        if (data[i + 3] < 200 || saturation < 18 || brightness < 28 || brightness > 238) continue;
        rSum += r;
        gSum += g;
        bSum += b;
        count++;
      }
      if (!count) return;

      const r = Math.round(rSum / count);
      const g = Math.round(gSum / count);
      const b = Math.round(bSum / count);
      const hex = '#' + [r, g, b].map(v => v.toString(16).padStart(2, '0')).join('').toUpperCase();
      document.documentElement.style.setProperty('--accent', hex);
      document.documentElement.style.setProperty('--accent-rgb', `${r},${g},${b}`);
    };
    image.src = url;
  }

  function applyLanyard(d) {
    const u = d.discord_user;
    if (!u) return;
    const profileAccentFound = applyDiscordAccent(u);
    const displayName = u.global_name || u.username;
    const discordHandle = u.username ? '@' + u.username : '';
    const av = avatarUrl(u, 512);
    const track = resolveMusicTrack(d);

    if (av) {
      $('dv-av').style.backgroundImage = `url("${av}")`;
      $('pfp-full-img').src = av;
      setRoundedSquareFavicon(av);
      if (!profileAccentFound) extractAvatarAccent(av);
    }
    if (displayName) {
      document.title = displayName;
      setText('pfp-name', displayName);
    }
    if (discordHandle) setText('dv-handle', discordHandle);
    if (u.avatar_decoration_data) applyAvatarDecoration(u.avatar_decoration_data);

    $('dv-dot').innerHTML = renderStatusGlyph(d.discord_status);
    renderDevices(d);

    if (displayName && displayName !== lastDisplayName) {
      lastDisplayName = displayName;
      setWrittenText('dv-name', displayName, 26);
    }
    if (discordHandle && discordHandle !== lastDiscordHandle) {
      lastDiscordHandle = discordHandle;
      setWrittenText('footer-handle', discordHandle, 22);
    }
    updateTrack(track);

    const acts = d.activities || [];
    const custom = acts.find(x => x.type === 4);
    const other = acts.find(x => x.type !== 4 && x.id !== 'spotify:1');
    let statusText = d.discord_status;
    if (track) statusText = track.sourceLabel;
    else if (other) statusText = (other.type === 0 ? 'playing ' : '') + other.name + (other.details ? ' — ' + other.details : '');
    else if (custom?.state) statusText = custom.state;

    if (statusText !== lastStatusText) {
      lastStatusText = statusText;
      setWrittenText('dv-act', statusText, 14);
    }
  }

  let wsConnected = false, wsBackoff = 2500;
  function pollLanyard() {
    fetchJSON('https://api.lanyard.rest/v1/users/' + CONFIG.discordId, 5000)
      .then(r => { if (r?.data) applyLanyard(r.data); })
      .catch(() => setText('dv-act', 'status unavailable'));
  }
  pollLanyard();
  setInterval(() => { if (!wsConnected && !document.hidden) pollLanyard(); }, 10000);

  function connectLanyardSocket() {
    if (!window.WebSocket) return;
    const ws = new WebSocket('wss://api.lanyard.rest/socket');
    let hb = 0;
    ws.onopen = () => {
      wsConnected = true;
      wsBackoff = 2500;
      ws.send(JSON.stringify({ op: 2, d: { subscribe_to_id: CONFIG.discordId } }));
    };
    ws.onmessage = e => {
      const msg = JSON.parse(e.data);
      if (msg.op === 1) {
        clearInterval(hb);
        hb = setInterval(() => { if (ws.readyState === 1) ws.send(JSON.stringify({ op: 3, d: {} })); }, msg.d.heartbeat_interval);
      } else if (msg.op === 0) {
        const presence = msg.d?.discord_user ? msg.d : msg.d?.d;
        if (presence?.discord_user) applyLanyard(presence);
      }
    };
    ws.onclose = () => {
      wsConnected = false;
      clearInterval(hb);
      setTimeout(connectLanyardSocket, wsBackoff);
      wsBackoff = Math.min(25000, Math.round(wsBackoff * 1.6));
    };
    ws.onerror = () => { try { ws.close(); } catch {} };
  }
  connectLanyardSocket();

  const SF_ENDPOINTS = [
    path => `https://api.stats.fm/api/v1${path}`,
    path => `https://beta-api.stats.fm/api/v1${path}`,
    path => `https://corsproxy.io/?url=${encodeURIComponent('https://api.stats.fm/api/v1' + path)}`,
    path => `https://api.codetabs.com/v1/proxy?quest=${encodeURIComponent('https://api.stats.fm/api/v1' + path)}`
  ];

  function hasStatsPayload(res) {
    if (!res || typeof res !== 'object') return false;
    return res.items !== undefined || res.item !== undefined || Array.isArray(res);
  }

  async function sfCall(path) {
    for (const makeUrl of SF_ENDPOINTS) {
      try {
        const res = await fetchJSON(makeUrl(path), 4000);
        if (hasStatsPayload(res)) return res;
      } catch {}
    }
    throw new Error('All Stats.fm endpoints failed');
  }

  const recentStripEl = $('recent-strip'), recentStatusEl = $('recent-status');
  recentStripEl.addEventListener('mouseover', e => {
    const s = e.target.closest('.r-slice');
    if (s?.dataset.label) recentStatusEl.textContent = s.dataset.label;
  });
  recentStripEl.addEventListener('focusin', e => {
    const s = e.target.closest('.r-slice');
    if (s?.dataset.label) recentStatusEl.textContent = s.dataset.label;
  });
  recentStripEl.addEventListener('mouseleave', () => { recentStatusEl.textContent = ''; });
  recentStripEl.addEventListener('focusout', () => { recentStatusEl.textContent = ''; });

  function renderRecentSlices(items) {
    if (!items?.length) return;
    recentStripEl.innerHTML = '';
    items.slice(0, 18).forEach((t, idx) => {
      const btn = mk('button', 'r-slice art-box');
      btn.type = 'button';
      btn.style.setProperty('--sd', `${780 + idx * 32}ms`);
      btn.dataset.label = `${t.name} · ${t.artist}`;
      btn.setAttribute('aria-label', `${t.name} by ${t.artist}`);
      btn.innerHTML = NOTE_SVG_HTML;
      const img = new Image();
      img.alt = ''; img.loading = 'eager'; img.decoding = 'async';
      btn.appendChild(img);
      const cleanName = t.name.replace(/\s*[\(\[].*?[\)\]]\s*/g, ' ').trim() || t.name;
      applyArtToBox(btn, img, t.img, [`${cleanName} ${t.artist}`, `${t.name} ${t.artist}`, cleanName]);
      btn.addEventListener('click', e => {
        e.stopPropagation();
        openSongPolaroid({
          title: t.name,
          duration: t.duration || '',
          url: t.url,
          img: img.currentSrc || img.src || t.img || ''
        });
      });
      recentStripEl.appendChild(btn);
    });
  }

  (async function loadRecent() {
    const cacheKey = 'recent_v4_' + CONFIG.statsfmUser;
    const cached = store.get(cacheKey, 2 * 60 * 1000);
    if (cached?.length) renderRecentSlices(cached);

    try {
      const profKey = 'sf_prof_' + CONFIG.statsfmUser;
      let prof = store.get(profKey, 15 * 60 * 1000);
      if (!prof) {
        prof = await sfCall(`/users/${encodeURIComponent(CONFIG.statsfmUser)}`)
          .then(r => {
            const id = r?.item?.id || r?.user?.id || r?.id || CONFIG.statsfmUser;
            store.set(profKey, id);
            return id;
          })
          .catch(() => CONFIG.statsfmUser);
      }
      const raw = await sfCall(`/users/${encodeURIComponent(prof)}/streams/recent?limit=18`);
      const list = Array.isArray(raw) ? raw : (raw?.items || raw?.data || []);
      const items = list.map(x => {
        const t = x.track || x;
        const artist = (t.artists || []).map(a => a.name).filter(Boolean).join(', ') || 'Unknown artist';
        const album = (t.albums || [])[0];
        const sp = t.externalIds?.spotify?.[0];
        return {
          name: t.name || '',
          artist,
          duration: formatDuration(t.durationMs || 0),
          img: album?.image || t.image || '',
          url: sp ? `https://open.spotify.com/track/${sp}` : `https://stats.fm/${CONFIG.statsfmUser}`
        };
      }).filter(x => x.name).slice(0, 18);
      if (items.length) {
        store.set(cacheKey, items);
        renderRecentSlices(items);
      }
    } catch {
      const stale = store.getStale(cacheKey);
      if (stale?.length) renderRecentSlices(stale);
    }
  })();

  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  function formatDdMm(iso) {
    const [, m, d] = iso.split('-');
    return `${String(d || '01').padStart(2, '0')}/${String(m || '01').padStart(2, '0')}`;
  }

  const GH_TTL = 10 * 60 * 1000;
  cachedFetch('gh_u_' + CONFIG.githubUser, GH_TTL, 'https://api.github.com/users/' + CONFIG.githubUser)
    .then(u => {
      setText('g-name', u.name || u.login);
      setText('g-handle', `@${u.login} · since 2019`);
      if (u.avatar_url) $('g-av').style.backgroundImage = `url("${u.avatar_url}")`;
    })
    .catch(() => {});

  const cgEl = $('cg');
  let totalContribLabel = 'last 6 months';

  cgEl.addEventListener('mouseover', e => {
    const cell = e.target.closest('i[data-day-tip]');
    if (cell) setText('g-ct', cell.dataset.dayTip);
  });
  cgEl.addEventListener('mouseleave', () => setText('g-ct', totalContribLabel));

  cachedFetch('gh_c_' + CONFIG.githubUser, GH_TTL, `https://github-contributions-api.jogruber.de/v4/${CONFIG.githubUser}?y=last`)
    .then(c => {
      const days = (c.contributions || []).slice(-182);
      const levels = [0, 1, 2, 3, 4].map(i => `var(--cell-${i})`);
      let total = 0;
      cgEl.innerHTML = '';

      const seenMonths = [];
      const frag = document.createDocumentFragment();
      days.forEach(d => {
        const count = Number(d.count) || 0;
        total += count;
        const m = MONTHS[Number(d.date.slice(5, 7)) - 1];
        if (m && seenMonths[seenMonths.length - 1] !== m) seenMonths.push(m);
        const cell = mk('i');
        const lv = d.level || 0;
        const dayText = `${formatDdMm(d.date)} ${count} contributions`;
        cell.dataset.dayTip = dayText;
        cell.setAttribute('aria-label', dayText);
        cell.style.background = levels[lv] || levels[0];
        frag.appendChild(cell);
      });
      cgEl.appendChild(frag);

      const monthsEl = $('g-months');
      monthsEl.innerHTML = '';
      seenMonths.slice(-6).forEach(m => monthsEl.appendChild(mk('span', '', m)));
      totalContribLabel = `${total.toLocaleString()} commits · 6mo`;
      setText('g-ct', totalContribLabel);
    })
    .catch(() => {});
})();
