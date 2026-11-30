// Stratemark landing: nav, the hero animation, capability tabs, section reveals,
// and Netlify forms that submit in place. Shared with the simple pages, so every part checks its element exists.

(function () {
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var post = function (form) {
    return fetch('/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams(new FormData(form)).toString()
    }).then(function (res) { if (!res.ok) throw new Error(res.status); });
  };

  // Nav: a hairline once the page moves; a small menu sheet on phones.
  var nav = document.querySelector('[data-nav]');
  if (nav) {
    var setScrolled = function () { nav.classList.toggle('is-scrolled', window.scrollY > 8); };
    setScrolled();
    window.addEventListener('scroll', setScrolled, { passive: true });
    var menu = nav.querySelector('[data-menu]');
    var sheet = nav.querySelector('[data-sheet]');
    if (menu && sheet) {
      var setOpen = function (open) {
        menu.setAttribute('aria-expanded', open ? 'true' : 'false');
        sheet.hidden = !open;
        nav.classList.toggle('is-open', open);
        if (open && !reduce) sheet.querySelectorAll('[data-scramble]').forEach(function (el, i) {
          var word = el.getAttribute('data-word') || el.textContent; el.setAttribute('data-word', word);
          var glyphs = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ#%&*+=/<>', start = performance.now() + 120 + i * 70, dur = 520;
          var tick = function (now) {
            var t = Math.max(0, Math.min(1, (now - start) / dur)), keep = Math.floor(t * word.length), out = '';
            for (var k = 0; k < word.length; k++) out += k < keep || word[k] === ' ' ? word[k] : glyphs[Math.floor(Math.random() * glyphs.length)];
            el.textContent = out; if (t < 1) requestAnimationFrame(tick); else el.textContent = word;
          };
          requestAnimationFrame(tick);
        });
      };
      menu.addEventListener('click', function () { setOpen(sheet.hidden); });
      sheet.addEventListener('click', function (e) { if (e.target === sheet || e.target.closest('a, [data-menu-close]')) setOpen(false); });
      // A tap anywhere outside the menu closes it.
      document.addEventListener('click', function (e) { if (!sheet.hidden && !nav.contains(e.target)) setOpen(false); });
      document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !sheet.hidden) { setOpen(false); menu.focus(); } });
      window.matchMedia('(min-width: 641px)').addEventListener('change', function (m) { if (m.matches) setOpen(false); });
    }
  }

  // Tabs with arrow keys. Returns a select function so the showcase can drive itself.
  var tabs = function (list, opts) {
    var items = Array.prototype.slice.call(list.querySelectorAll('[role="tab"]'));
    var vertical = list.getAttribute('aria-orientation') === 'vertical';
    var select = function (tab, fromUser) {
      items.forEach(function (t) {
        var on = t === tab;
        t.setAttribute('aria-selected', on ? 'true' : 'false');
        t.tabIndex = on ? 0 : -1;
        var panel = document.getElementById(t.getAttribute('aria-controls'));
        panel.hidden = !on;
        panel.classList.toggle('is-on', on);
      });
      if (opts && opts.onSelect) opts.onSelect(tab, items.indexOf(tab), fromUser);
    };
    items.forEach(function (t, i) {
      t.addEventListener('click', function () { select(t, true); });
      t.addEventListener('keydown', function (e) {
        var fwd = vertical ? 'ArrowDown' : 'ArrowRight', back = vertical ? 'ArrowUp' : 'ArrowLeft';
        var next = e.key === fwd ? items[(i + 1) % items.length] : e.key === back ? items[(i - 1 + items.length) % items.length]
          : e.key === 'Home' ? items[0] : e.key === 'End' ? items[items.length - 1] : null;
        if (next) { e.preventDefault(); select(next, true); next.focus(); }
      });
    });
    return { items: items, select: select };
  };

  // Hero: the deck's cards, then the chat slides in and out on a loop (CSS). It runs only while the hero is on screen.
  var heroAnim = document.querySelector('[data-hero-anim]');
  if (heroAnim && !reduce && 'IntersectionObserver' in window) {
    heroAnim.classList.add('is-paused');
    new IntersectionObserver(function (en) {
      heroAnim.classList.toggle('is-paused', !en[0].isIntersecting);
    }, { threshold: 0.2 }).observe(heroAnim);
  }

  // The card fans (hero, invite) turn only while their section is on screen.
  if (!reduce && 'IntersectionObserver' in window) {
    document.querySelectorAll('[data-fan]').forEach(function (fan) {
      var section = fan.closest('section') || fan.parentNode;
      new IntersectionObserver(function (en) {
        fan.classList.toggle('is-paused', !en[0].isIntersecting);
      }).observe(section);
    });
  }

  // Capabilities: one list drives one product view.
  document.querySelectorAll('[data-caps] [role="tablist"]').forEach(function (list) { tabs(list); });

  // Section heads settle in as they arrive. Nothing else moves on scroll.
  var reveal = document.querySelectorAll('[data-reveal]');
  if ('IntersectionObserver' in window && !reduce) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); } });
    }, { rootMargin: '0px 0px -8% 0px' });
    reveal.forEach(function (el) { io.observe(el); });
  } else {
    reveal.forEach(function (el) { el.classList.add('is-in'); });
  }

  // Where a visitor came from (a shared card adds ?ref=share), so word of mouth shows up in the waitlist.
  try {
    var q = new URLSearchParams(location.search);
    var from = (q.get('ref') || q.get('utm_source') || '').slice(0, 40).replace(/[^\w.-]/g, '');
    document.querySelectorAll('[data-came-from]').forEach(function (i) { i.value = from; });
  } catch (e) {}

  // Forms post to Netlify in place. Success shows only after Netlify accepts the post.
  document.querySelectorAll('form[data-ajax]').forEach(function (form) {
    var status = form.querySelector('.form-status');
    var button = form.querySelector('button[type="submit"]');
    var done = form.parentElement.querySelector('.done[data-done]');
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!form.reportValidity()) return;
      button.disabled = true;
      status.className = 'form-status';
      status.textContent = 'Sending…';
      post(form).then(function () {
        if (done) {
          var email = form.querySelector('[name="email"]').value;
          done.querySelector('[data-email]').textContent = email;
          var details = done.querySelector('[data-details]');
          if (details) details.querySelector('[name="email"]').value = email;
          form.hidden = true;
          done.hidden = false;
        } else {
          form.querySelectorAll('.field, .btn').forEach(function (el) { el.hidden = true; });
          status.className = 'form-status';
          status.textContent = form.getAttribute('data-thanks') || 'Thanks. We got it.';
        }
      }).catch(function () {
        button.disabled = false;
        status.className = 'form-status err';
        status.textContent = 'That didn’t go through. Please try again in a moment.';
      });
    });
  });

  // After signup: two optional questions. Tool chips toggle; their names go in one field so the form keeps one column.
  document.querySelectorAll('[data-details]').forEach(function (form) {
    var chips = form.querySelectorAll('[data-tool]');
    chips.forEach(function (b) {
      b.addEventListener('click', function () { b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') === 'true' ? 'false' : 'true'); });
    });
    var status = form.querySelector('.form-status');
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var picked = Array.prototype.filter.call(chips, function (b) { return b.getAttribute('aria-pressed') === 'true'; });
      form.querySelector('[name="tools"]').value = picked.map(function (b) { return b.getAttribute('data-tool'); }).join(', ');
      var button = form.querySelector('button[type="submit"]');
      button.disabled = true;
      status.className = 'form-status';
      status.textContent = 'Sending…';
      post(form).then(function () {
        var p = document.createElement('p'); p.className = 'more-thanks'; p.textContent = 'Thanks, that helps.';
        form.replaceWith(p);
      }).catch(function () {
        button.disabled = false;
        status.className = 'form-status err';
        status.textContent = 'That didn’t go through. Please try again in a moment.';
      });
    });
  });
  document.querySelectorAll('[data-copy]').forEach(function (b) {
    b.addEventListener('click', function () {
      var url = 'https://getstratemark.com/';
      var ok = function () { b.textContent = 'Link copied'; };
      if (navigator.clipboard) navigator.clipboard.writeText(url).then(ok, ok); else ok();
    });
  });
  // How it works: mark the step being read in the index on the left.
  var walkLinks = document.querySelectorAll('[data-walk-link]');
  if (walkLinks.length && 'IntersectionObserver' in window) {
    var setStep = function (id) {
      walkLinks.forEach(function (a) {
        if (a.getAttribute('href') === '#' + id) a.setAttribute('aria-current', 'step');
        else a.removeAttribute('aria-current');
      });
    };
    // The page takes a faint tint for the step being read (sand for Ask, sage for Research, lilac for Brief),
    // and goes back to white once the section leaves the middle of the screen.
    var root = document.documentElement;
    var walkObs = new IntersectionObserver(function (en) {
      en.forEach(function (e) {
        if (!e.isIntersecting) return;
        setStep(e.target.id);
        root.setAttribute('data-tone', e.target.id.replace('step-', ''));
      });
    }, { rootMargin: '-40% 0px -55% 0px' });
    document.querySelectorAll('[data-walk-step]').forEach(function (s) { walkObs.observe(s); });
    var how = document.getElementById('how');
    if (how) {
      new IntersectionObserver(function (en) {
        if (!en[0].isIntersecting) root.removeAttribute('data-tone');
      }, { rootMargin: '-45% 0px -45% 0px' }).observe(how);
    }
  }
  // How it works, step 1: the Ask box types a market, then a glow runs round its edge; it clears and repeats.
  var askBox = document.querySelector('[data-ask-type]');
  if (askBox) {
    var line = askBox.querySelector('[data-type]');
    var typed = line.querySelector('.ask-typed');
    var word = line.getAttribute('data-type');
    var show = function (n) { typed.textContent = word.slice(0, n); line.classList.toggle('has-text', n > 0); };
    if (reduce || !('IntersectionObserver' in window)) { show(word.length); askBox.classList.add('is-sent'); }
    else {
      var timer = null, running = false;
      var cycle = function () {
        var i = 0; show(0); askBox.classList.remove('is-sent');
        var type = function () {
          if (!running) return;
          i += 1; show(i);
          if (i < word.length) timer = setTimeout(type, 55 + Math.random() * 60);
          else timer = setTimeout(function () { askBox.classList.add('is-sent'); timer = setTimeout(cycle, 4200); }, 350);
        };
        timer = setTimeout(type, 1100);
      };
      new IntersectionObserver(function (en) {
        if (en[0].isIntersecting && !running) { running = true; cycle(); }
        else if (!en[0].isIntersecting && running) { running = false; clearTimeout(timer); }
      }, { threshold: 0.4 }).observe(askBox);
    }
  }
  // The footer band's video loads and plays only while it is on screen, and never when motion is reduced
  // (the still poster frame stands in).
  var bgVideo = document.querySelector('[data-bg-video]');
  if (bgVideo && !reduce && 'IntersectionObserver' in window) {
    new IntersectionObserver(function (en) {
      if (en[0].isIntersecting) { var p = bgVideo.play(); if (p && p.catch) p.catch(function () {}); }
      else bgVideo.pause();
    }, { rootMargin: '200px 0px' }).observe(bgVideo);
  }

  // The guide: a small chat in the corner that answers questions about Stratemark, through /api/ask (Gemini on the
  // server; the key never reaches the browser). It only gives information. Replies are shown as plain text.
  (function guide() {
    var el = function (tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text) n.textContent = text; return n; };
    var store = { get: function (k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } }, set: function (k, v) { try { sessionStorage.setItem(k, v); } catch (e) {} } };
    var avatar = function () { var a = el('span', 'guide-avatar'); a.setAttribute('aria-hidden', 'true'); var i = el('img'); i.src = '/stratemark-preview/img/lara.jpg'; i.alt = ''; i.width = 80; i.height = 80; a.appendChild(i); return a; };

    var root = el('div', 'guide is-away'); // starts tucked away; shown beside the FAQ
    var launcher = el('button', 'guide-launch');
    launcher.type = 'button';
    launcher.setAttribute('aria-expanded', 'false');
    launcher.setAttribute('aria-controls', 'guide-panel');
    launcher.appendChild(avatar());
    launcher.appendChild(el('span', 'guide-launch-label', 'Chat with Lara'));
    launcher.appendChild(el('span', 'guide-dot'));
    launcher.setAttribute('aria-label', 'Chat with Lara, Stratemark\'s AI guide');

    // The profile card that introduces the guide once per visit.
    var card = el('div', 'guide-card');
    card.hidden = true;
    var cardBody = el('button', 'guide-card-body');
    cardBody.type = 'button';
    cardBody.appendChild(avatar());
    var cardText = el('span', 'guide-card-text');
    cardText.appendChild(el('b', null, 'Lara'));
    cardText.appendChild(el('span', null, 'AI guide · Ask me anything about Stratemark.'));
    cardBody.appendChild(cardText);
    var cardClose = el('button', 'guide-card-close', '×');
    cardClose.type = 'button';
    cardClose.setAttribute('aria-label', 'Dismiss');
    card.appendChild(cardBody);
    card.appendChild(cardClose);

    var panel = el('div', 'guide-panel');
    panel.id = 'guide-panel';
    panel.hidden = true;
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-label', 'Chat with Lara, Stratemark\'s AI guide');
    var head = el('div', 'guide-head');
    head.appendChild(avatar());
    var who = el('div', 'guide-who');
    who.appendChild(el('b', null, 'Lara'));
    who.appendChild(el('span', null, 'Stratemark AI guide'));
    head.appendChild(who);
    var close = el('button', 'guide-close', '×');
    close.type = 'button';
    close.setAttribute('aria-label', 'Close');
    head.appendChild(close);
    var log = el('div', 'guide-log');
    log.setAttribute('aria-live', 'polite');
    var chips = el('div', 'guide-chips');
    ['What does Stratemark do?', 'How do I get access?', 'Is it free?', 'Where do the numbers come from?'].forEach(function (q) {
      var c = el('button', 'guide-chip', q); c.type = 'button'; c.addEventListener('click', function () { send(q); }); chips.appendChild(c);
    });
    var form = el('form', 'guide-form');
    var input = el('textarea', 'guide-input');
    input.rows = 1;
    input.maxLength = 800;
    input.placeholder = 'Ask about Stratemark…';
    input.setAttribute('aria-label', 'Your question');
    var go = el('button', 'guide-send');
    go.type = 'submit';
    go.setAttribute('aria-label', 'Send');
    go.innerHTML = '<svg viewBox="0 0 6.6 11" aria-hidden="true"><rect x="0" y="0" width="1.8" height="1.8"/><rect x="2.4" y="2.3" width="1.8" height="1.8"/><rect x="4.8" y="4.6" width="1.8" height="1.8"/><rect x="2.4" y="6.9" width="1.8" height="1.8"/><rect x="0" y="9.2" width="1.8" height="1.8"/></svg>';
    form.appendChild(input);
    form.appendChild(go);
    var note = el('p', 'guide-note', 'Answers questions about Stratemark only. Not investment advice.');
    panel.appendChild(head);
    panel.appendChild(log);
    panel.appendChild(chips);
    panel.appendChild(form);
    panel.appendChild(note);

    root.appendChild(card);
    root.appendChild(panel);
    root.appendChild(launcher);
    document.body.appendChild(root);

    var history = [];
    var busy = false;
    var say = function (role, text) {
      var b = el('div', 'guide-msg guide-' + role);
      b.textContent = text;
      log.appendChild(b);
      log.scrollTop = log.scrollHeight;
      return b;
    };
    say('assistant', "Hi, my name is Lara, Stratemark's AI guide. I'll help you with all the information you need to know about Stratemark: what it does, how to get access, what it costs and how your data is handled.");

    var open = function () {
      panel.hidden = false; card.hidden = true; root.classList.add('is-open');
      launcher.setAttribute('aria-expanded', 'true');
      store.set('guide-seen', '1');
      setTimeout(function () { input.focus(); }, 30);
    };
    var shut = function () {
      panel.hidden = true; root.classList.remove('is-open');
      launcher.setAttribute('aria-expanded', 'false');
      launcher.focus();
    };
    launcher.addEventListener('click', function () { if (panel.hidden) open(); else shut(); });
    cardBody.addEventListener('click', open);
    cardClose.addEventListener('click', function () { card.hidden = true; store.set('guide-seen', '1'); });
    close.addEventListener('click', shut);
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !panel.hidden) shut(); });

    var send = function (text) {
      text = (text || '').trim();
      if (!text || busy) return;
      busy = true; go.disabled = true; chips.hidden = true;
      say('user', text);
      history.push({ role: 'user', text: text });
      input.value = '';
      var wait = say('assistant', '…');
      wait.classList.add('is-wait');
      fetch('/api/ask', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ messages: history.slice(-10) }) })
        .then(function (r) { return r.json().catch(function () { return {}; }); })
        .then(function (d) { return d && d.reply ? d.reply : "I couldn't answer just now. Please try again in a moment."; })
        .catch(function () { return "I couldn't reach the guide. Please check your connection and try again."; })
        .then(function (reply) {
          wait.classList.remove('is-wait');
          wait.textContent = reply;
          history.push({ role: 'assistant', text: reply });
          log.scrollTop = log.scrollHeight;
          busy = false; go.disabled = false;
          input.focus();
        });
    };
    form.addEventListener('submit', function (e) { e.preventDefault(); send(input.value); });
    input.addEventListener('keydown', function (e) { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(input.value); } });

    // Lara stays out of the way: she shows only while the FAQ is on screen, and slides away once the visitor has
    // scrolled past it (or back above it). An open chat stays open wherever they scroll. Pages without a FAQ don't
    // show her at all.
    var faq = document.getElementById('faq');
    var away = function (yes) {
      if (yes && !panel.hidden) return;
      root.classList.toggle('is-away', yes);
      root.toggleAttribute('inert', yes);
    };
    away(true);
    if (faq && 'IntersectionObserver' in window) {
      new IntersectionObserver(function (en) {
        var inFaq = en[0].isIntersecting;
        away(!inFaq);
        if (inFaq && !store.get('guide-seen')) setTimeout(function () { if (panel.hidden && !root.classList.contains('is-away')) { card.hidden = false; store.set('guide-seen', '1'); } }, 600);
        if (!inFaq) card.hidden = true;
      }, { rootMargin: '-25% 0px -25% 0px' }).observe(faq);
      close.addEventListener('click', function () {
        var r = faq.getBoundingClientRect();
        if (r.bottom < innerHeight * 0.25 || r.top > innerHeight * 0.75) away(true);
      });
    }
  })();
})();
