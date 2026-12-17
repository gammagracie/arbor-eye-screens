// Ned's comments on the screens. They are kept in Grace's Google Sheet (script: comments/google-sheet-script.gs). Without a private link the page has no comments at all.
const COMMENTS_URL = 'https://script.google.com/macros/s/AKfycbxnYcI8pNwqC6UL8tMguGY1k6pBkOFjMMw7asD1E5qIKZfZMC_8q2vazMJ00naiavAC/exec';   // the web app address from Google
(() => {
  const store = { get: () => { try { return localStorage.getItem('arbor-eye-key') } catch { return null } }, set: k => { try { localStorage.setItem('arbor-eye-key', k) } catch {} }, drop: () => { try { localStorage.removeItem('arbor-eye-key') } catch {} } };
  const given = (location.hash.match(/^#key=([a-z0-9]+)$/i) || [])[1];
  if (given) { store.set(given); history.replaceState(null, '', location.pathname + location.search); }   // the key leaves the address bar, so a copied address never carries it
  let key = given || store.get(); if (!COMMENTS_URL || !key) return;

  let all = [], who = '', loaded = false, problem = '', sent = 0, shown = 0, filter = 'open', canReply = false, editing = null, active = null;
  const drafts = new Map(), here = () => Z ? `${Z.id}/${Z.shots[I].id}` : '', at = c => `${c.z}/${c.s}`, tops = () => all.filter(c => !c.to), of = k => tops().filter(c => at(c) === k), replies = c => all.filter(r => r.to === c.id);
  const pageName = s => s.g === s.n ? s.n : `${s.g}, ${s.n}`, day = t => new Date(t).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  const btn = (t, f, p = {}) => { const b = el('button', { type: 'button', textContent: t, ...p }); b.onclick = f; return b; };

  document.head.append(el('style', { textContent: `
:root { --pin: #C2361B; }
dialog.talk[open] { grid-template-columns: 220px minmax(0, 1fr) 300px; }
.talk .shot { cursor: crosshair; }
.shot { position: relative; }
.pin { position: absolute; width: 28px; height: 28px; margin: -14px 0 0 -14px; border-radius: 50%; background: var(--pin); color: #fff; font-size: 14px; line-height: 28px; text-align: center; box-shadow: 0 0 0 2px #fff, 0 2px 8px rgba(20,20,20,.45); }
.pin.done { background: #6E6A63; } .pin.on { box-shadow: 0 0 0 2px #fff, 0 0 0 5px var(--ink); z-index: 1; } .pin.new { pointer-events: none; }
.notes { overflow: auto; overscroll-behavior: contain; background: var(--paper); border-left: 1px solid var(--line); padding: 18px 20px 30px; }
.notes h4, .said h2 { margin-top: 0; } .notes h4 { font-family: "EB Garamond", serif; font-weight: 400; font-size: 22px; margin-bottom: 4px; }
.notes p, .said p { margin: 0; } .hint, .meta { color: var(--soft); font-size: 14px; } .bad { color: var(--pin); font-size: 14px; }
.link { text-decoration: underline; text-decoration-color: #bdb8ae; text-underline-offset: 4px; text-decoration-thickness: 1px; padding: 4px 0; } .link:hover { text-decoration-color: var(--ink); }
.note { padding: 14px 0; border-top: 1px solid var(--line); } .note.on { box-shadow: inset 0 2px 0 var(--ink); }
.words { white-space: pre-wrap; overflow-wrap: anywhere; } .done .words { color: var(--soft); }
.num { display: inline-block; min-width: 22px; height: 22px; padding: 0 5px; margin-right: 8px; border-radius: 11px; background: var(--pin); color: #fff; font-size: 13px; line-height: 22px; text-align: center; } .done .num { background: #6E6A63; }
.acts { display: flex; flex-wrap: wrap; gap: 4px 16px; font-size: 14px; }
.write { padding: 14px 0; } .write textarea { display: block; width: 100%; min-height: 110px; padding: 10px; font: inherit; font-size: 16px; color: var(--ink); background: #fff; border: 1px solid #8f8a80; border-radius: 0; resize: vertical; }
.write .acts { margin-top: 10px; align-items: center; font-size: 15px; } .save { background: var(--ink); color: var(--paper); padding: 8px 18px; } .save:disabled { opacity: .55; cursor: default; }
.thread { grid-column: 1 / -1; margin: 10px 0 0 10px; padding-left: 14px; border-left: 1px solid #cbc6bc; } .reply { padding: 6px 0; } .thread .write { padding: 8px 0 4px; } .thread .write textarea { min-height: 76px; }
.list button .n { color: var(--pin); font-weight: 400; margin-left: 6px; }
.said { margin-top: 72px; border-top: 1px solid var(--line); padding-top: 36px; max-width: 860px; } .tabs { display: flex; gap: 22px; margin-bottom: 14px; } .tabs button { color: var(--soft); padding: 4px 0; } .tabs [aria-pressed=true] { color: var(--ink); box-shadow: 0 1px 0 var(--ink); }
.said .note { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 2px 24px; } .said .go { text-align: left; } .said .go:hover .words { text-decoration: underline; text-decoration-color: #bdb8ae; text-underline-offset: 4px; }
@media (max-width: 1000px) and (min-width: 761px) { dialog.talk[open] { grid-template-columns: 150px minmax(0, 1fr) 240px; } .talk .list { padding-left: 16px; } }
@media (max-width: 760px) { dialog.talk[open] { grid-template: auto auto minmax(0, 1fr) minmax(0, 42dvh) / minmax(0, 1fr); } .notes { border-left: 0; border-top: 1px solid var(--line); padding: 12px 16px 20px; } .said .note { grid-template-columns: minmax(0, 1fr); } .acts button { padding: 8px 0; } .acts .save { padding: 8px 18px; } }
` }));

  const shot = el('div', { className: 'shot' }), pins = el('div'), notes = el('aside', { className: 'notes' }), said = el('section', { className: 'said' });
  im.before(shot); shot.append(im, pins); notes.setAttribute('aria-label', 'Comments'); dlg.append(notes); dlg.classList.add('talk'); $('main').append(said);

  async function ask(q) {
    const n = ++sent; let r;
    try { r = await (await fetch(COMMENTS_URL, { method: 'POST', body: JSON.stringify({ key, ...q }) })).json(); } catch { r = { error: 'failed' }; }
    if (r.error === 'key') { store.drop(); key = null; all = []; problem = 'This private link no longer works. Please ask Grace for a new one.'; draw(); return false; }
    if (r.error) return false;
    if (n > shown) { shown = n; all = r.comments; who = r.who; canReply = !!r.replies; loaded = true; problem = ''; }
    return true;
  }
  async function load() { if (!key) return; const was = JSON.stringify([all, who, problem, loaded, canReply]); if (!await ask({ do: 'list' }) && key && !loaded) problem = 'The comments didn’t load.'; if (!busy() && was !== JSON.stringify([all, who, problem, loaded, canReply])) draw(); }
  const busy = () => document.activeElement?.matches('.write textarea');   // never redraw under someone who is typing

  function draw() { drawNotes(); drawSaid(); }
  function drawNotes() {
    if (!Z) return;
    const k = here(), L = of(k), d = drafts.get(k), s = Z.shots[I], pos = (p, c) => { p.style.left = c.x * 100 + '%'; p.style.top = c.y * s.pw / s.ph * 100 + '%'; return p; };   // y is counted in picture widths, so a pin stays put when a page grows longer
    pins.replaceChildren(...L.flatMap((c, i) => c.x === '' ? [] : [pos(btn(i + 1, e => { e.stopPropagation(); light(c.id, 'note'); }, { className: `pin${c.done ? ' done' : ''}${c.id === active ? ' on' : ''}`, title: c.text, ariaLabel: `Comment ${i + 1}` }), c)]));
    if (d && d.x !== '') pins.append(pos(el('span', { className: 'pin new', textContent: L.length + 1 }), d));
    notes.replaceChildren(el('h4', { textContent: 'Comments' }));
    if (problem) notes.append(el('p', { className: 'bad', textContent: problem + ' ' }, ...(key ? [btn('Try again', load, { className: 'link' })] : [])));
    else if (!loaded) notes.append(el('p', { className: 'hint', textContent: 'Loading…' }));
    if (loaded && key) notes.append(d ? form(d, k) : el('div', { className: 'write' }, el('p', { className: 'hint', textContent: 'Click a spot on the picture to comment on it.' }), btn('Comment on the whole page', () => start('', ''), { className: 'link' })));
    L.forEach((c, i) => notes.append(card(c, i + 1)));
    list.querySelectorAll('button').forEach(b => { b.querySelector('.n')?.remove(); const n = of(`${Z.id}/${Z.shots[b.dataset.i].id}`).filter(c => !c.done).length; if (n) b.append(el('span', { className: 'n', textContent: n, title: n === 1 ? '1 open comment' : n + ' open comments' })); });
  }
  function card(c, n) {
    const e = el('div', { className: `note${c.done ? ' done' : ''}${c.id === active ? ' on' : ''}` }); e.dataset.id = c.id;
    if (editing?.id === c.id) { e.append(form(editing)); return e; }
    e.append(el('p', { className: 'words' }, el('span', { className: 'num', textContent: n }), c.text), el('p', { className: 'meta', textContent: `${c.who}, ${day(c.when)}${c.x === '' ? ', whole page' : ''}${c.done ? ', resolved' : ''}` }), acts(c, true), ...thread(c));
    if (c.x !== '') { e.onmouseenter = () => mark(c.id); e.onclick = v => { if (!v.target.closest('button')) light(c.id, 'pin'); }; }
    return e;
  }
  // the answers under a comment, and the box to write one
  function thread(c) {
    const R = replies(c), d = drafts.get('re:' + c.id); if (!R.length && !d) return [];
    return [el('div', { className: 'thread' }, ...R.map(r => editing?.id === r.id ? form(editing) : el('div', { className: 'reply' }, el('p', { className: 'words', textContent: r.text }), el('p', { className: 'meta', textContent: `${r.who}, ${day(r.when)}` }), acts(r, true))), ...(d ? [form(d, 're:' + c.id, c)] : []))];
  }
  function acts(c, own) {
    const a = el('div', { className: 'acts' }), run = q => async e => { const b = e.target, t = b.textContent; b.disabled = true; b.textContent = 'Saving…'; if (await ask({ id: c.id, ...q })) draw(); else { b.disabled = false; b.textContent = t; a.querySelector('.bad')?.remove(); a.append(el('span', { className: 'bad', textContent: 'That didn’t save.' })); } };
    if (canReply && !c.to) a.append(btn('Reply', () => { const k = 're:' + c.id; if (!drafts.has(k)) drafts.set(k, { id: crypto.randomUUID(), x: '', y: '', text: '' }); draw(); const box = (dlg.open ? notes : said).querySelector(`[data-id="${c.id}"] .thread .write:last-child textarea`); box?.focus(); box?.scrollIntoView({ block: 'nearest' }); }, { className: 'link' }));
    if (who === 'Grace' && !c.to) a.append(btn(c.done ? 'Reopen' : 'Resolve', run({ do: c.done ? 'reopen' : 'done' }), { className: 'link' }));
    if (own && c.who === who) a.append(btn('Edit', () => { editing = { id: c.id, text: c.text }; draw(); (dlg.open ? notes : said).querySelector(`[data-edit="${c.id}"]`)?.focus(); }, { className: 'link' }), btn('Delete', e => confirm(c.to ? 'Delete this reply?' : replies(c).length ? 'Delete this comment and its replies?' : 'Delete this comment?') && run({ do: 'delete' })(e), { className: 'link' }));
    return a;
  }
  function form(d, k, to) {
    const t = el('textarea', { value: d.text, maxLength: 4000, placeholder: to ? 'Your reply' : 'Your comment' }), bad = el('p', { className: 'bad' }), old = !k; t.setAttribute('aria-label', to ? 'Your reply' : 'Your comment'); if (old) t.dataset.edit = d.id; bad.setAttribute('role', 'alert');
    const save = btn('Save', async () => {
      d.text = t.value; if (!t.value.trim()) return t.focus();
      save.disabled = t.readOnly = true; save.textContent = 'Saving…'; bad.textContent = '';
      const [z, s] = to ? [to.z, to.s] : (k || '').split('/'), zz = D.find(v => v.id === z), ok = await ask(old ? { do: 'edit', id: d.id, text: d.text } : { do: 'add', id: d.id, text: d.text, x: d.x, y: d.y, z, s, ...(to && { to: to.id }), page: pageName(zz?.shots.find(v => v.id === s) || { g: s, n: s }), size: zz ? name(zz) : z });
      if (ok) { if (old) { if (editing === d) editing = null; } else drafts.delete(k); if (!to && !old) active = d.id; draw(); }
      else { save.disabled = t.readOnly = false; save.textContent = 'Save'; bad.textContent = 'That didn’t save. Your words are still here, please try again.'; }
    }, { className: 'save' });
    t.oninput = () => { d.text = t.value; };
    return el('div', { className: 'write' }, t, el('div', { className: 'acts' }, save, btn('Cancel', () => { if (old) editing = null; else drafts.delete(k); draw(); }, { className: 'link' })), bad);
  }
  function start(x, y) {
    const k = here(), d = drafts.get(k); if (!loaded || !key) return;
    if (d) { d.x = x; d.y = y; } else drafts.set(k, { id: crypto.randomUUID(), x, y, text: '' });   // a second click moves the pin and keeps the words
    drawNotes(); notes.scrollTop = 0; notes.querySelector('.write textarea').focus();
  }
  function mark(id) { active = id; [...pins.querySelectorAll('.pin:not(.new)')].forEach(p => p.classList.remove('on')); const L = of(here()), p = [...pins.querySelectorAll('.pin:not(.new)')].find(p => +p.textContent === L.findIndex(c => c.id === id) + 1); p?.classList.add('on'); notes.querySelectorAll('.note').forEach(e => e.classList.toggle('on', e.dataset.id === id)); return p; }
  function light(id, to) { const p = mark(id); if (to === 'pin') p?.scrollIntoView({ block: 'center' }); else notes.querySelector('.note.on')?.scrollIntoView({ block: 'nearest' }); }

  function drawSaid() {
    const open_ = tops().filter(c => !c.done), done = tops().filter(c => c.done), L = filter === 'open' ? open_ : done; said.replaceChildren(el('h2', { textContent: 'Comments' }));
    if (problem) return said.append(el('p', { className: 'bad', textContent: problem + ' ' }, ...(key ? [btn('Try again', load, { className: 'link' })] : [])));
    if (!loaded) return said.append(el('p', { className: 'hint', textContent: 'Loading…' }));
    const tab = (f, t, n) => { const b = btn(`${t} (${n})`, () => { filter = f; drawSaid(); }); b.setAttribute('aria-pressed', filter === f); return b; };
    said.append(el('div', { className: 'tabs' }, tab('open', 'Open', open_.length), tab('done', 'Resolved', done.length)));
    if (!L.length) said.append(el('p', { className: 'hint', textContent: all.length ? 'Nothing here.' : 'No comments yet. Click a picture above, then click a spot on any page to comment on it.' }));
    L.forEach(c => {
      const z = D.find(v => v.id === c.z), i = z ? z.shots.findIndex(s => s.id === c.s) : -1, where = i < 0 ? `${c.s}, ${c.z}` : `${pageName(z.shots[i])} | ${name(z)}`;
      const go = btn('', () => { if (i < 0) return; active = c.id; open(z, i); light(c.id, 'pin'); light(c.id, 'note'); }, { className: 'go' }); go.append(el('p', { className: 'meta', textContent: where }), el('p', { className: 'words', textContent: c.text }), el('p', { className: 'meta', textContent: `${c.who}, ${day(c.when)}` })); go.querySelectorAll('p').forEach(p => p.style.margin = 0);
      const e = el('div', { className: `note${c.done ? ' done' : ''}` }, go, acts(c, false), ...thread(c)); e.dataset.id = c.id; said.append(e);
    });
  }

  im.addEventListener('click', e => { const r = im.getBoundingClientRect(); start((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.width); });
  dlg.addEventListener('shown', () => { editing = null; if (!of(here()).some(c => c.id === active)) active = null; drawNotes(); notes.scrollTop = 0; });
  dlg.addEventListener('close', () => { editing = null; drawSaid(); });
  addEventListener('beforeunload', e => { if ([...drafts.values()].some(d => d.text.trim())) e.preventDefault(); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) load(); }); setInterval(() => { if (!document.hidden) load(); }, 60000);   // answers turn up by themselves
  if (dlg.open) fit(); draw(); load();
})();
