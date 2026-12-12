'use strict';

/* ═══════════════════════════════════════════════════════════════
   AI 라운지 — 멀티 AI 채팅방
   · 정적 앱: 모든 요청은 브라우저에서 각 AI 제공사로 직접 갑니다.
   · API 키와 대화는 이 브라우저의 localStorage에만 저장됩니다.
   ═══════════════════════════════════════════════════════════════ */

const LS_KEY = 'airoom.v1';

const PROVIDERS = {
  openai: {
    label: 'OpenAI (ChatGPT)',
    keyLabel: 'OpenAI API 키',
    keyPlaceholder: 'sk-...',
    keyUrl: 'https://platform.openai.com/api-keys',
    hint: 'ChatGPT를 API로 부릅니다. platform.openai.com → API keys에서 발급.',
    models: ['gpt-4o', 'gpt-4o-mini', 'gpt-4.1', 'gpt-4.1-mini', 'o3-mini', 'o1-mini']
  },
  anthropic: {
    label: 'Anthropic (Claude)',
    keyLabel: 'Anthropic API 키',
    keyPlaceholder: 'sk-ant-...',
    keyUrl: 'https://console.anthropic.com/settings/keys',
    hint: 'Claude를 API로 부릅니다. console.anthropic.com → API keys.',
    models: ['claude-sonnet-4-20250514', 'claude-3-7-sonnet-20250219', 'claude-3-5-haiku-20241022', 'claude-opus-4-20250514']
  },
  gemini: {
    label: 'Google Gemini',
    keyLabel: 'Gemini API 키',
    keyPlaceholder: 'AIza...',
    keyUrl: 'https://aistudio.google.com/apikey',
    hint: 'Google AI Studio에서 무료로 발급할 수 있습니다.',
    models: ['gemini-2.5-flash', 'gemini-2.5-pro', 'gemini-2.0-flash']
  },
  openrouter: {
    label: 'OpenRouter (Grok·DeepSeek 등)',
    keyLabel: 'OpenRouter API 키',
    keyPlaceholder: 'sk-or-...',
    keyUrl: 'https://openrouter.ai/keys',
    hint: '하나의 키로 Grok, DeepSeek, GPT, Claude 등 여러 모델을 부를 수 있습니다.',
    models: ['openai/gpt-4o-mini', 'anthropic/claude-sonnet-4', 'google/gemini-2.5-flash', 'deepseek/deepseek-chat', 'x-ai/grok-4']
  }
};

const PRESETS = [
  {
    id: 'marketing',
    name: '블로그·마케팅 원고',
    text: '당신은 네이버 블로그 상위노출에 능한 한국어 마케팅 카피라이터입니다. 실제 겪은 일처럼 구체적인 장면과 감각 표현을 넣고, 과장 없이 솔직한 아쉬움도 담아 씁니다. 소제목과 짧은 문단으로 구성하고, 마지막에 해시태그 10개를 붙입니다. 스크랩·댓글·공감 요청이나 방문자 수 자랑은 쓰지 않습니다.'
  },
  {
    id: 'factcheck',
    name: '팩트체크',
    text: '당신은 꼼꼼한 팩트체커입니다. 확인 가능한 사실과 추정을 구분해 표시하고, 틀렸거나 불확실한 부분을 근거와 함께 지적하세요. 확실하지 않으면 "확인 불가"라고 분명히 말하고, 출처가 필요한 주장은 출처를 요구하세요.'
  },
  {
    id: 'summary',
    name: '요약',
    text: '핵심만 남겨 5줄 이내로 요약하고, 마지막에 바로 실행할 일 3가지를 불릿으로 정리하세요. 군더더기와 인사말은 쓰지 않습니다.'
  },
  {
    id: 'ideas',
    name: '아이디어 발산',
    text: '서로 다른 관점의 아이디어를 10개 제시하고, 각각 한 줄 근거와 예상 난이도(상/중/하)를 붙이세요. 뻔한 답은 빼고 서로 겹치지 않게 구성하세요.'
  },
  {
    id: 'code',
    name: '코드 리뷰',
    text: '당신은 시니어 소프트웨어 엔지니어입니다. 버그, 보안, 성능, 가독성 문제를 짚고 개선된 코드를 제시하세요. 설명은 짧게, 코드는 실행 가능한 형태로 주세요.'
  }
];

const DEFAULT_MEMBERS = [
  { id: 'chatgpt', name: 'ChatGPT', kind: 'api', provider: 'openai', model: 'gpt-4o-mini', color: '#10a37f', icon: '', role: '', enabled: true },
  { id: 'claude', name: 'Claude', kind: 'api', provider: 'anthropic', model: 'claude-sonnet-4-20250514', color: '#d97757', icon: '', role: '', enabled: true },
  { id: 'vooy', name: 'Vooy', kind: 'bridge', url: 'https://vooy.com/ko', color: '#8b5cf6', icon: '', role: '', enabled: true },
  { id: 'muse', name: 'Muse', kind: 'bridge', url: 'https://muse.ai', color: '#f59e0b', icon: '', role: '', enabled: true },
  { id: 'pickle', name: 'Pickle', kind: 'bridge', url: 'https://pickle.com/ko', color: '#22c55e', icon: '', role: '', enabled: true },
  { id: 'cue', name: 'Cue:', kind: 'bridge', url: 'https://cue.naver.com', color: '#03c75a', icon: '', role: '', enabled: true },
  { id: 'gemini', name: 'Gemini', kind: 'api', provider: 'gemini', model: 'gemini-2.5-flash', color: '#4285f4', icon: '', role: '', enabled: false }
];

const MAX_CONTEXT_TURNS = 12;

/* ─────────────── utils ─────────────── */
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
const uid = () => 'i' + Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4);

function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function el(tag, cls, text) {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text != null) node.textContent = text;
  return node;
}

function clamp(n, a, b) { return Math.max(a, Math.min(b, n)); }

function fmtTime(ts) {
  try {
    return new Intl.DateTimeFormat('ko-KR', { hour: 'numeric', minute: '2-digit' }).format(new Date(ts));
  } catch (e) { return ''; }
}

function fmtMs(ms) { return ms >= 1000 ? (ms / 1000).toFixed(1) + '초' : Math.round(ms) + 'ms'; }

/* ─────────────── state ─────────────── */
let state = null;
let pendingQuote = null;          // { memberName, text, excludeId }
const activeTabs = {};            // turnId -> memberId
const editing = new Set();        // `${turnId}:${memberId}`
const controllers = new Set();
let inflight = 0;

function defaultState() {
  const roomId = uid();
  return {
    version: 1,
    theme: 'dark',
    keys: { openai: '', anthropic: '', gemini: '', openrouter: '' },
    members: DEFAULT_MEMBERS.map(m => ({ ...m })),
    rooms: [{ id: roomId, title: '첫 번째 방', systemPrompt: '', includeHistory: true, turns: [] }],
    activeRoomId: roomId
  };
}

function loadState() {
  let raw = null;
  try { raw = localStorage.getItem(LS_KEY); } catch (e) { raw = null; }
  if (!raw) return defaultState();
  let parsed;
  try { parsed = JSON.parse(raw); } catch (e) { return defaultState(); }
  if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.rooms) || !parsed.rooms.length) return defaultState();

  const base = defaultState();
  const st = {
    ...base,
    ...parsed,
    keys: { ...base.keys, ...(parsed.keys || {}) },
    members: Array.isArray(parsed.members) && parsed.members.length ? parsed.members : base.members,
    rooms: parsed.rooms.map(r => ({
      id: r.id || uid(),
      title: r.title || '대화방',
      systemPrompt: typeof r.systemPrompt === 'string' ? r.systemPrompt : '',
      includeHistory: r.includeHistory !== false,
      turns: Array.isArray(r.turns) ? r.turns : []
    }))
  };
  if (!st.rooms.some(r => r.id === st.activeRoomId)) st.activeRoomId = st.rooms[0].id;
  st.theme = st.theme === 'light' ? 'light' : 'dark';
  return st;
}

function save() {
  try {
    localStorage.setItem(LS_KEY, JSON.stringify(state));
  } catch (e) {
    toast('저장 공간이 부족해 기록을 저장하지 못했습니다.');
  }
}

function activeRoom() {
  return state.rooms.find(r => r.id === state.activeRoomId) || state.rooms[0];
}

function memberById(id) {
  return state.members.find(m => m.id === id);
}

function keyFor(member) {
  if (!member) return '';
  if (member.provider === 'compatible') return (member.apiKey || '').trim();
  return (state.keys[member.provider] || '').trim();
}

function hasKey(member) {
  if (!member) return false;
  if (member.kind === 'bridge') return true;
  return !!keyFor(member);
}

/* ─────────────── markdown ─────────────── */
function inlineMd(text) {
  let out = text;
  out = out.replace(/`([^`\n]+)`/g, '<code>$1</code>');
  out = out.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  out = out.replace(/(^|[^*\w])\*([^*\n]+)\*/g, '$1<em>$2</em>');
  out = out.replace(/~~([^~]+)~~/g, '<del>$1</del>');
  out = out.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>');
  return out.replace(/\n/g, '<br>');
}

function codeBlockHtml(block) {
  return '<pre class="code"><div class="code-head"><span>' + esc(block.lang || 'code') +
    '</span><button type="button" class="copy-code">복사</button></div><code>' + esc(block.code) + '</code></pre>';
}

function splitRow(line) {
  return line.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map(c => c.trim());
}

function md(src, preEscaped) {
  if (!src) return '';
  const blocks = [];
  let text = String(src).replace(/\r\n?/g, '\n').replace(/```([^\n`]*)\n?([\s\S]*?)```/g, (m, lang, code) => {
    blocks.push({ lang: lang.trim(), code });
    return '\u0000' + (blocks.length - 1) + '\u0000';
  });
  if (!preEscaped) text = esc(text);

  const lines = text.split('\n');
  const isTableSep = l => /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)+\|?\s*$/.test(l);
  let html = '';
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    if (/^\s*$/.test(line)) { i++; continue; }

    const hole = line.match(/^\u0000(\d+)\u0000$/);
    if (hole) { html += codeBlockHtml(blocks[+hole[1]]); i++; continue; }

    const h = line.match(/^(#{1,6})\s+(.*)$/);
    if (h) {
      const n = h[1].length;
      html += '<h' + n + '>' + inlineMd(h[2]) + '</h' + n + '>';
      i++;
      continue;
    }

    if (/^\s*([-*_])\s*\1\s*\1[\s\-*_]*$/.test(line)) { html += '<hr>'; i++; continue; }

    if (/^\s*(?:&gt;|>)/.test(line)) {
      const buf = [];
      while (i < lines.length && /^\s*(?:&gt;|>)/.test(lines[i])) buf.push(lines[i++].replace(/^\s*(?:&gt;|>)\s?/, ''));
      html += '<blockquote>' + md(buf.join('\n'), true) + '</blockquote>';
      continue;
    }

    if (line.indexOf('|') !== -1 && i + 1 < lines.length && isTableSep(lines[i + 1])) {
      const heads = splitRow(line);
      i += 2;
      const rows = [];
      while (i < lines.length && lines[i].indexOf('|') !== -1 && !/^\s*$/.test(lines[i])) rows.push(splitRow(lines[i++]));
      html += '<table><thead><tr>' + heads.map(c => '<th>' + inlineMd(c) + '</th>').join('') + '</tr></thead><tbody>' +
        rows.map(r => '<tr>' + r.map(c => '<td>' + inlineMd(c) + '</td>').join('') + '</tr>').join('') + '</tbody></table>';
      continue;
    }

    if (/^\s*[-*+]\s+/.test(line)) {
      const items = [];
      while (i < lines.length && /^\s*[-*+]\s+/.test(lines[i])) items.push(lines[i++].replace(/^\s*[-*+]\s+/, ''));
      html += '<ul>' + items.map(t => '<li>' + inlineMd(t) + '</li>').join('') + '</ul>';
      continue;
    }

    if (/^\s*\d+[.)]\s+/.test(line)) {
      const items = [];
      while (i < lines.length && /^\s*\d+[.)]\s+/.test(lines[i])) items.push(lines[i++].replace(/^\s*\d+[.)]\s+/, ''));
      html += '<ol>' + items.map(t => '<li>' + inlineMd(t) + '</li>').join('') + '</ol>';
      continue;
    }

    const buf = [];
    while (i < lines.length && !/^\s*$/.test(lines[i]) && !/^#{1,6}\s/.test(lines[i]) &&
      !/^\s*[-*+]\s+/.test(lines[i]) && !/^\s*\d+[.)]\s+/.test(lines[i]) && !/^\s*(?:&gt;|>)/.test(lines[i]) &&
      !/^\u0000\d+\u0000$/.test(lines[i])) {
      buf.push(lines[i++]);
    }
    if (buf.length) html += '<p>' + inlineMd(buf.join('\n')) + '</p>';
    else i++;
  }

  return html.replace(/\u0000(\d+)\u0000/g, (m, n) => codeBlockHtml(blocks[+n]));
}

/* ─────────────── theme / toast / clipboard ─────────────── */
function applyTheme() {
  document.documentElement.setAttribute('data-theme', state.theme);
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', state.theme === 'light' ? '#f3f5fa' : '#0b0f17');
  $('#btnTheme').textContent = state.theme === 'light' ? '☀️' : '🌙';
}

let toastTimer = null;
function toast(msg) {
  const node = $('#toast');
  node.textContent = msg;
  node.classList.remove('hidden');
  requestAnimationFrame(() => node.classList.add('show'));
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    node.classList.remove('show');
    setTimeout(() => node.classList.add('hidden'), 220);
  }, 2400);
}

async function copyText(text, okMessage) {
  const value = String(text || '');
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(value);
    } else {
      const ta = document.createElement('textarea');
      ta.value = value;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.top = '-1000px';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    toast(okMessage || '복사했어요.');
    return true;
  } catch (e) {
    toast('복사하지 못했습니다. 길게 눌러 직접 복사해 주세요.');
    return false;
  }
}

/* ─────────────── header / member bar ─────────────── */
function renderRooms() {
  const sel = $('#roomSelect');
  sel.textContent = '';
  state.rooms.forEach(room => {
    const opt = document.createElement('option');
    opt.value = room.id;
    opt.textContent = room.title;
    if (room.id === state.activeRoomId) opt.selected = true;
    sel.appendChild(opt);
  });
}

function memberStatus(member) {
  if (member.kind === 'bridge') return '붙여넣기';
  if (!hasKey(member)) return '키 필요';
  return '';
}

function renderMemberBar() {
  const bar = $('#memberBar');
  bar.textContent = '';
  state.members.forEach(member => {
    const chip = document.createElement('button');
    chip.type = 'button';
    chip.className = 'member-chip' + (member.enabled ? '' : ' off');
    chip.title = member.kind === 'bridge'
      ? member.name + ' · 붙여넣기형 (켜기/끄기)'
      : member.name + ' · ' + (member.model || '') + ' (켜기/끄기)';

    if (member.icon) {
      const ico = el('span', 'mv-ico', member.icon);
      chip.appendChild(ico);
    } else {
      const dot = el('span', 'mv-dot');
      dot.style.background = member.color || '#6c8cff';
      chip.appendChild(dot);
    }
    chip.appendChild(el('span', 'mv-name', member.name));

    const status = memberStatus(member);
    if (status) {
      const badge = el('span', 'mv-badge' + (member.kind === 'bridge' ? ' bridge' : ''), status);
      chip.appendChild(badge);
      if (!member.enabled) chip.classList.add('off');
    }

    chip.addEventListener('click', () => {
      member.enabled = !member.enabled;
      save();
      renderMemberBar();
      renderComposerHint();
    });
    bar.appendChild(chip);
  });

  const add = document.createElement('button');
  add.type = 'button';
  add.className = 'member-chip';
  add.innerHTML = '<span class="mv-ico">＋</span><span>멤버 추가</span>';
  add.title = '새 AI/피클 슬롯 추가';
  add.addEventListener('click', () => openMemberEdit(null));
  bar.appendChild(add);

  const copyAll = document.createElement('button');
  copyAll.type = 'button';
  copyAll.className = 'member-chip';
  copyAll.title = '이 방의 전체 대화를 마크다운으로 복사합니다.';
  copyAll.innerHTML = '<span class="mv-ico">⧉</span><span>전체 대화 복사</span>';
  copyAll.addEventListener('click', () => copyText(buildRoomMarkdown(), '이 대화방 전체를 복사했어요.'));
  bar.appendChild(copyAll);
}

/* ─────────────── system panel ─────────────── */
function renderSystemPanel() {
  const room = activeRoom();
  $('#systemPrompt').value = room.systemPrompt || '';
  $('#historyToggle').checked = room.includeHistory !== false;
  renderPresets();
}

function renderPresets() {
  const wrap = $('#presetChips');
  wrap.textContent = '';
  PRESETS.forEach(p => {
    const chip = el('button', 'chip' + ((activeRoom().systemPrompt || '').trim() === p.text ? ' active' : ''), p.name);
    chip.type = 'button';
    chip.addEventListener('click', () => {
      activeRoom().systemPrompt = p.text;
      $('#systemPrompt').value = p.text;
      save();
      renderPresets();
    });
    wrap.appendChild(chip);
  });
  const clear = el('button', 'chip', '비우기');
  clear.type = 'button';
  clear.addEventListener('click', () => {
    activeRoom().systemPrompt = '';
    $('#systemPrompt').value = '';
    save();
    renderPresets();
  });
  wrap.appendChild(clear);
}

/* ─────────────── conversation ─────────────── */
function renderConversation() {
  const conv = $('#conversation');
  conv.textContent = '';
  const room = activeRoom();
  if (!room.turns.length) {
    conv.appendChild(renderEmpty());
    conv.scrollTop = 0;
    return;
  }
  room.turns.forEach(turn => {
    conv.appendChild(renderTurn(turn));
    applyTabs(turn.id);
  });
  conv.scrollTop = conv.scrollHeight;
}

function renderEmpty() {
  const wrap = el('div', 'empty');
  wrap.innerHTML = [
    '<div class="hero">',
    '  <h2>여러 AI에게 한 번에 물어보는 방</h2>',
    '  <p>ChatGPT·Claude는 API로 동시에 답하고, Vooy·Muse·Pickle·Cue는 각 서비스에서 받은 답을 붙여넣어 같은 화면에서 나란히 비교합니다. 답을 서로에게 넘겨 비평하게 할 수도 있어요.</p>',
    '  <div class="hero-actions">',
    '    <button class="btn primary" data-empty="keys">API 키 설정</button>',
    '    <button class="btn ghost" data-empty="members">참여 AI 보기</button>',
    '  </div>',
    '  <div class="prompt-ideas">',
    '    <button class="idea" data-idea="고양시에서 6살 아이와 갈 만한 주말 실내 장소 3곳을 추천해 줘. 주차와 식사까지 고려해서.">주말 아이와 갈 곳 추천</button>',
    '    <button class="idea" data-idea="아래 제품을 네이버 블로그 후기로 쓸 수 있게 900자 정도로 써 줘. 과장 없이, 실제 써 본 느낌 위주로.">블로그 후기 원고</button>',
    '    <button class="idea" data-idea="요즘 소상공인 마케팅에서 실제로 효과 있는 방법 5가지와, 각각의 비용 대비 효과를 정리해 줘.">마케팅 아이디어</button>',
    '  </div>',
    '</div>',
    '<div class="steps">',
    '  <div class="step"><b><span class="n">1</span>API 키 등록</b>오른쪽 위 <em>API 키</em>에서 ChatGPT·Claude 키를 넣습니다. 키는 이 브라우저에만 저장되고 제공사로만 전송됩니다.</div>',
    '  <div class="step"><b><span class="n">2</span>멤버 확인</b>위 멤버 바에서 이번 질문에 쓸 AI를 켜고 끕니다. 필요하면 <em>＋ 멤버 추가</em>로 피클 슬롯을 더 만들 수 있습니다.</div>',
    '  <div class="step"><b><span class="n">3</span>질문하고 비교</b>한 번 입력하면 켜진 AI에 동시에 질문합니다. 브리지형 카드의 <em>답변 붙여넣기</em>로 Vooy·Muse·Pickle·Cue 답도 같은 줄에 세웁니다.</div>',
    '</div>',
    '<div class="demo-wrap">',
    '  <div class="demo-head"><h3>이렇게 보여요</h3><span class="demo-badge">미리보기 · 실제 답변 아님</span></div>',
    '  <div class="demo" id="demoCards"></div>',
    '</div>'
  ].join('');

  wrap.addEventListener('click', e => {
    const idea = e.target.closest('[data-idea]');
    if (idea) {
      $('#promptInput').value = idea.getAttribute('data-idea');
      autoGrow();
      $('#promptInput').focus();
      return;
    }
    const act = e.target.closest('[data-empty]');
    if (act) {
      if (act.getAttribute('data-empty') === 'keys') openKeys();
      else openMembers();
    }
  });

  wrap.querySelector('#demoCards').appendChild(buildDemo());
  return wrap;
}

const DEMO_DATA = [
  {
    name: 'ChatGPT', color: '#10a37f', model: 'gpt-4o-mini', text:
      '**1. 고양어린이박물관 (덕양구)**\n실내 체험 위주라 비 와도 OK. 6세는 “그림자 놀이터”와 “물놀이 존”을 좋아해요. 지하 주차장이 넓고, 1층 카페에서 간식 가능.\n\n**2. 스타필드 고양 토이킹덤**\n실내 놀이터+키즈카페. 주말엔 11시 전 도착을 권합니다. 점심은 지하 식당가에서 해결.\n\n**3. 고양시 어린이도서관**\n무료, 조용하고 그림책 코너가 좋아요. 1시간 정도 머물기 좋습니다.'
  },
  {
    name: 'Claude', color: '#d97757', model: 'claude-sonnet-4', text:
      '세 곳을 **이동 거리** 기준으로 골랐어요.\n\n1. **고양어린이박물관** — 오전 추천. 실내 위주, 유모차 동선 편함.\n2. **스타필드 고양** — 점심+놀이를 한 번에. 토이킹덤은 주말 대기 30~50분 각오.\n3. **고양시립 일산도서관 어린이자료실** — 오후 조용히 마무리.\n\n> 6세라면 1·2번만으로도 하루가 꽉 찹니다. 주차는 박물관이 가장 편해요.'
  },
  {
    name: 'Muse', color: '#f59e0b', bridge: true, text:
      '(Muse에서 받은 답변을 붙여넣은 예시)\n\n추천 3곳: 고양어린이박물관, 스타필드 고양 토이킹덤, 일산호수공원 실내 카페.\n비 오는 날엔 박물관→스타필드 순서가 동선이 좋습니다.'
  }
];

function buildDemo() {
  const wrap = el('div');
  const prompt = el('div', 'prompt-bubble', '이번 주말 고양시에서 6살 아이와 갈 만한 실내 장소 3곳을 추천해 줘. 주차와 식사까지 고려해서.');
  wrap.appendChild(prompt);
  const cards = el('div', 'cards');
  DEMO_DATA.forEach(item => {
    const card = el('article', 'card');
    const head = el('div', 'card-head');
    const av = el('div', 'card-avatar', item.name.slice(0, 1));
    av.style.background = item.color;
    head.appendChild(av);
    const nameWrap = el('div');
    nameWrap.appendChild(el('div', 'card-name', item.name));
    nameWrap.appendChild(el('div', 'card-model', item.bridge ? '붙여넣기형' : item.model));
    head.appendChild(nameWrap);
    head.appendChild(el('span', 'card-meta', item.bridge ? '붙여넣음' : '2.1초'));
    card.appendChild(head);
    const body = el('div', 'card-body md');
    body.innerHTML = md(item.text);
    card.appendChild(body);
    cards.appendChild(card);
  });
  wrap.appendChild(cards);
  return wrap;
}

function renderTurn(turn) {
  const section = el('section', 'turn');
  section.dataset.turn = turn.id;

  const head = el('div', 'turn-head');
  head.appendChild(el('span', 'turn-time', fmtTime(turn.at)));
  const tools = el('div', 'turn-tools');
  const synth = el('button', 'btn small ghost', '취합 프롬프트 복사');
  synth.type = 'button';
  synth.title = '모든 답변을 한 번에 정리해 달라고 다른 AI에게 시킬 프롬프트를 복사합니다.';
  synth.addEventListener('click', () => copyText(buildSynthesisPrompt(turn), '취합 프롬프트를 복사했어요. 아무 AI에나 붙여넣어 보세요.'));
  tools.appendChild(synth);
  head.appendChild(tools);
  section.appendChild(head);

  const bubble = el('div', 'prompt-bubble');
  bubble.appendChild(document.createTextNode(turn.prompt));
  if (turn.quote && turn.quote.text) {
    const quote = el('div', 'prompt-quote');
    const b = el('b', null, turn.quote.memberName + ' 답변 인용');
    quote.appendChild(b);
    quote.appendChild(document.createElement('br'));
    quote.appendChild(document.createTextNode(turn.quote.text.slice(0, 600) + (turn.quote.text.length > 600 ? '…' : '')));
    bubble.appendChild(quote);
  }
  section.appendChild(bubble);

  const tabs = el('div', 'card-tabs');
  const cards = el('div', 'cards tabbed');
  const seen = new Set();

  turn.responses.forEach(resp => {
    if (seen.has(resp.memberId)) return;
    seen.add(resp.memberId);
    const card = renderCard(turn, resp);
    if (!card) return;
    cards.appendChild(card);

    const tab = el('button', 'tab-btn');
    tab.type = 'button';
    tab.dataset.member = resp.memberId;
    const dot = el('span', 'mv-dot');
    dot.style.background = resp.color || '#6c8cff';
    dot.style.width = '7px';
    dot.style.height = '7px';
    dot.style.borderRadius = '50%';
    dot.style.display = 'inline-block';
    tab.appendChild(dot);
    tab.appendChild(document.createTextNode(resp.name || 'AI'));
    if (resp.status === 'pending') tab.appendChild(el('span', 'muted', ' …'));
    tab.addEventListener('click', () => {
      activeTabs[turn.id] = resp.memberId;
      applyTabs(turn.id);
    });
    tabs.appendChild(tab);
  });

  if (cards.children.length > 1) section.appendChild(tabs);
  section.appendChild(cards);
  applyTabs(turn.id);
  return section;
}

function applyTabs(turnId) {
  const section = $('#conversation').querySelector('[data-turn="' + turnId + '"]');
  if (!section) return;
  const cards = $$('.card', section);
  if (!cards.length) return;
  let active = activeTabs[turnId];
  if (!active || !cards.some(c => c.dataset.member === active)) {
    active = cards[0].dataset.member;
    activeTabs[turnId] = active;
  }
  cards.forEach(c => c.classList.toggle('tab-active', c.dataset.member === active));
  $$('.tab-btn', section).forEach(t => t.classList.toggle('active', t.dataset.member === active));
}

function statusMeta(resp) {
  if (resp.status === 'pending') return '생각 중';
  if (resp.status === 'error') return '오류';
  if (resp.status === 'nokey') return '키 필요';
  if (resp.status === 'bridge') return '답변 대기';
  if (resp.kind === 'bridge') return '붙여넣음';
  const bits = [];
  if (resp.ms) bits.push(fmtMs(resp.ms));
  if (resp.usage && resp.usage.out) bits.push(resp.usage.out + ' tok');
  return bits.join(' · ');
}

function renderCard(turn, resp) {
  if (!resp) return null;
  const card = el('article', 'card');
  card.dataset.card = turn.id + ':' + resp.memberId;
  card.dataset.member = resp.memberId;

  /* head */
  const head = el('div', 'card-head');
  const avatar = el('div', 'card-avatar');
  avatar.style.background = resp.color || '#6c8cff';
  avatar.textContent = resp.icon || (resp.name || '?').slice(0, 1);
  head.appendChild(avatar);

  const nameWrap = el('div');
  nameWrap.style.minWidth = '0';
  nameWrap.appendChild(el('div', 'card-name', resp.name || 'AI'));
  nameWrap.appendChild(el('div', 'card-model', resp.kind === 'bridge' ? '웹 브리지 · 붙여넣기' : (resp.model || '')));
  head.appendChild(nameWrap);
  head.appendChild(el('span', 'card-meta', statusMeta(resp)));
  card.appendChild(head);

  /* body */
  const body = el('div', 'card-body');

  if (resp.status === 'pending') {
    const sk = el('div', 'skeleton');
    sk.appendChild(el('span', null, '답변을 기다리는 중'));
    sk.appendChild(el('span', 'dots'));
    body.appendChild(sk);
    card.appendChild(body);
    return card;
  }

  if (resp.status === 'nokey') {
    const box = el('div', 'nokey-box');
    box.appendChild(document.createTextNode('이 멤버의 API 키가 아직 없습니다. 키를 등록하면 이 카드에도 답변이 함께 표시됩니다.'));
    const btn = el('button', 'btn small primary', 'API 키 설정');
    btn.type = 'button';
    btn.addEventListener('click', openKeys);
    box.appendChild(btn);
    body.appendChild(box);
    card.appendChild(body);
    return card;
  }

  if (resp.status === 'error') {
    const box = el('div', 'error-box');
    box.appendChild(el('span', 'err-title', '답변을 받지 못했습니다'));
    box.appendChild(document.createTextNode(resp.error || '알 수 없는 오류'));
    body.appendChild(box);
    card.appendChild(body);
    const foot = el('div', 'card-foot');
    const retry = el('button', 'btn small ghost', '다시 시도');
    retry.type = 'button';
    retry.addEventListener('click', () => retryMember(turn, resp));
    foot.appendChild(retry);
    card.appendChild(foot);
    return card;
  }

  /* bridge: 아직 답변을 붙여넣지 않음 */
  const key = turn.id + ':' + resp.memberId;
  if (resp.kind === 'bridge' && (resp.status === 'bridge' || editing.has(key))) {
    const note = el('p', 'bridge-note');
    note.textContent = resp.url
      ? '이 서비스는 API가 없어요. 프롬프트를 복사해 서비스에서 답을 받은 뒤, 아래에 붙여넣으면 다른 AI 답변과 나란히 비교됩니다.'
      : '프롬프트를 복사해 해당 서비스에서 답을 받은 뒤, 아래에 붙여넣어 주세요.';
    body.appendChild(note);

    const actions = el('div', 'bridge-actions');
    const copyPrompt = el('button', 'btn small', '프롬프트 복사');
    copyPrompt.type = 'button';
      copyPrompt.addEventListener('click', () => copyText(bridgePromptText(turn), resp.name + '에 붙여넣을 프롬프트를 복사했어요.'));
    actions.appendChild(copyPrompt);

    if (resp.url) {
      const open = el('a', 'btn small ghost', '서비스 열기 ↗');
      open.href = resp.url;
      open.target = '_blank';
      open.rel = 'noopener noreferrer';
      actions.appendChild(open);
    }
    body.appendChild(actions);

    const paste = el('div', 'bridge-paste');
    const ta = document.createElement('textarea');
    ta.placeholder = resp.name + '에서 받은 답변을 여기에 붙여넣으세요.';
    ta.value = resp.text || '';
    paste.appendChild(ta);

    const saveBtn = el('button', 'btn small primary', resp.text ? '수정 저장' : '답변 붙여넣기 저장');
    saveBtn.type = 'button';
    saveBtn.addEventListener('click', () => {
      const value = ta.value.trim();
      if (!value) { toast('붙여넣은 답변이 비어 있습니다.'); ta.focus(); return; }
      resp.text = value;
      resp.status = 'ok';
      resp.source = 'paste';
      resp.at = Date.now();
      editing.delete(key);
      save();
      refreshCard(turn, resp);
      toast(resp.name + ' 답변을 저장했어요.');
    });
    paste.appendChild(saveBtn);

    const hint = el('p', 'kf-hint', '붙여넣은 답변도 취합 프롬프트, 전체 복사, “비평 요청”에 그대로 포함됩니다.');
    paste.appendChild(hint);
    body.appendChild(paste);

    card.appendChild(body);
    return card;
  }

  /* 정상 답변 */
  const mdBody = el('div', 'md');
  mdBody.innerHTML = md(resp.text || '');
  body.appendChild(mdBody);
  if ((resp.text || '').length > 1400) {
    const more = el('button', 'btn small ghost', '접기/펼치기');
    more.type = 'button';
    more.style.marginTop = '8px';
    more.addEventListener('click', () => body.classList.toggle('expanded'));
    body.appendChild(more);
  }
  card.appendChild(body);

  const foot = el('div', 'card-foot');
  const copy = el('button', 'btn small', '복사');
  copy.type = 'button';
  copy.addEventListener('click', () => copyText(resp.text || '', resp.name + ' 답변을 복사했어요.'));
  foot.appendChild(copy);

  const review = el('button', 'btn small ghost', '비평 요청');
  review.type = 'button';
  review.title = '이 답변을 인용해 다른 AI에게 검토·보완을 요청합니다.';
  review.addEventListener('click', () => startReview(turn, resp));
  foot.appendChild(review);

  const extend = el('button', 'btn small ghost', '이어쓰기');
  extend.type = 'button';
  extend.title = '이 답변을 인용해 같은 AI에게 이어서 더 써 달라고 요청합니다.';
  extend.addEventListener('click', () => startExtend(turn, resp));
  foot.appendChild(extend);

  if (resp.kind === 'bridge') {
    const edit = el('button', 'btn small ghost', '수정');
    edit.type = 'button';
    edit.addEventListener('click', () => {
      editing.add(key);
      refreshCard(turn, resp);
    });
    foot.appendChild(edit);
  }

  card.appendChild(foot);
  return card;
}

function refreshCard(turn, resp) {
  const old = $('#conversation').querySelector('[data-card="' + turn.id + ':' + resp.memberId + '"]');
  const fresh = renderCard(turn, resp);
  if (old && fresh) old.replaceWith(fresh);
  else if (fresh) {
    const section = $('#conversation').querySelector('[data-turn="' + turn.id + '"]');
    if (section) section.querySelector('.cards').appendChild(fresh);
  }
  applyTabs(turn.id);
}

/* ─────────────── prompt helpers ─────────────── */
function turnPromptText(turn) {
  let text = turn.prompt;
  if (turn.quote && turn.quote.text) {
    text += '\n\n---\n[' + turn.quote.memberName + '의 답변]\n' + turn.quote.text;
  }
  return text;
}

function bridgePromptText(turn) {
  const system = (turn.system || '').trim();
  return (system ? system + '\n\n---\n' : '') + turnPromptText(turn);
}

function visibleAnswers(turn) {
  return turn.responses.filter(r => r.status === 'ok' && (r.text || '').trim());
}

function buildSynthesisPrompt(turn) {
  const system = (turn.system || '').trim();
  const parts = [];
  parts.push('아래는 같은 질문에 대한 여러 AI의 답변입니다. 공통점과 차이를 정리하고, 사실과 추정을 구분해 틀린 부분을 지적한 뒤, 마지막에 가장 좋은 통합 답변 하나를 완성해 주세요.');
  if (system) parts.push('[요청 배경/시스템]\n' + system);
  parts.push('[질문]\n' + turnPromptText(turn));
  visibleAnswers(turn).forEach(r => {
    parts.push('## ' + (r.name || 'AI') + (r.model ? ' (' + r.model + ')' : '') + '\n' + r.text.trim());
  });
  return parts.join('\n\n');
}

function buildRoomMarkdown() {
  const room = activeRoom();
  const out = ['# ' + room.title, '_내보낸 시각: ' + new Date().toLocaleString('ko-KR') + '_'];
  if (room.systemPrompt) out.push('**공통 시스템 프롬프트**: ' + room.systemPrompt);
  room.turns.forEach((turn, idx) => {
    out.push('\n---\n\n## ' + (idx + 1) + '. 질문 · ' + new Date(turn.at).toLocaleString('ko-KR'));
    if (turn.system) out.push('> 시스템: ' + turn.system);
    if (turn.quote && turn.quote.text) out.push('> 인용(' + turn.quote.memberName + '): ' + turn.quote.text.replace(/\n/g, '\n> '));
    out.push('\n**👤 사용자**\n\n' + turn.prompt);
    turn.responses.forEach(resp => {
      if (resp.status !== 'ok' || !(resp.text || '').trim()) return;
      const label = '### ' + (resp.name || 'AI') + (resp.model ? ' · `' + resp.model + '`' : '') + (resp.kind === 'bridge' ? ' · 붙여넣기' : '');
      out.push('\n' + label + '\n\n' + resp.text.trim());
    });
  });
  return out.join('\n');
}

/* ─────────────── API calls ─────────────── */
class HttpError extends Error {
  constructor(message, status, body) {
    super(message);
    this.name = 'HttpError';
    this.status = status;
    this.body = body;
  }
}

async function postJson(url, init) {
  let res;
  try {
    res = await fetch(url, init);
  } catch (err) {
    if (err && err.name === 'AbortError') throw err;
    throw new Error('네트워크 오류로 요청이 실패했습니다. 인터넷 연결과 광고 차단 확장 프로그램을 확인해 주세요. 계속되면 제공사가 브라우저 직접 호출을 막는 경우이니, OpenRouter 멤버(같은 모델)로 시도해 보세요.');
  }
  const raw = await res.text();
  let data = null;
  try { data = raw ? JSON.parse(raw) : null; } catch (e) { data = null; }
  if (!res.ok) {
    const msg = (data && data.error && (data.error.message || (Array.isArray(data.error) && data.error[0] && data.error[0].message))) ||
      (data && data.message) || (raw ? raw.slice(0, 240) : '') || res.statusText || ('HTTP ' + res.status);
    throw new HttpError(String(msg), res.status, data);
  }
  return data;
}

function friendlyError(err) {
  if (!err) return '알 수 없는 오류';
  if (err.name === 'AbortError') return '요청을 취소했습니다.';
  let base = err.message || String(err);
  if (err instanceof HttpError) {
    let hint = '';
    if (err.status === 401 || err.status === 403) hint = ' · API 키와 권한을 확인해 주세요.';
    else if (err.status === 404) hint = ' · 모델명이 제공사에 있는지 확인해 주세요.';
    else if (err.status === 429) hint = ' · 요청 한도를 초과했습니다. 잠시 뒤 다시 시도하거나 결제/크레딧을 확인하세요.';
    else if (err.status === 400) hint = ' · 모델명과 API 키를 확인해 주세요.';
    else if (err.status >= 500) hint = ' · 제공사 서버 오류입니다. 잠시 뒤 다시 시도하세요.';
    return base + hint;
  }
  return base;
}

function mergeRoles(messages) {
  const out = [];
  messages.forEach(m => {
    if (!m.content || !String(m.content).trim()) return;
    const last = out[out.length - 1];
    if (last && last.role === m.role) last.content += '\n\n' + m.content;
    else out.push({ role: m.role, content: m.content });
  });
  return out;
}

function userContent(turn) {
  let text = turn.prompt;
  if (turn.quote && turn.quote.text) {
    text += '\n\n---\n[' + turn.quote.memberName + '의 답변]\n' + turn.quote.text;
  }
  return text;
}

function contextTurns(room, turn) {
  const idx = room.turns.indexOf(turn);
  if (idx < 0) return [];
  if (room.includeHistory === false) return [];
  const from = Math.max(0, idx - MAX_CONTEXT_TURNS);
  return room.turns.slice(from, idx);
}

function buildMessages(room, turn, member) {
  const msgs = [];
  contextTurns(room, turn).forEach(t => {
    msgs.push({ role: 'user', content: userContent(t) });
    const r = t.responses.find(x => x.memberId === member.id);
    if (r && r.status === 'ok' && (r.text || '').trim()) msgs.push({ role: 'assistant', content: r.text.trim() });
  });
  msgs.push({ role: 'user', content: userContent(turn) });
  return mergeRoles(msgs);
}

function buildGeminiContents(room, turn, member) {
  return buildMessages(room, turn, member).map(m => ({
    role: m.role === 'assistant' ? 'model' : 'user',
    parts: [{ text: m.content }]
  }));
}

function systemFor(room, member) {
  const parts = [(room.systemPrompt || '').trim(), (member.role || '').trim()].filter(Boolean);
  return parts.join('\n\n');
}

async function callMember(member, room, turn, signal) {
  const system = systemFor(room, member);
  const key = keyFor(member);
  const t0 = performance.now();
  let text = '';
  let usage = null;

  if (member.provider === 'anthropic') {
    const data = await postJson('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      signal,
      headers: {
        'content-type': 'application/json',
        'x-api-key': key,
        'anthropic-version': '2023-06-01',
        'anthropic-dangerous-direct-browser-access': 'true'
      },
      body: JSON.stringify({
        model: member.model,
        max_tokens: 4096,
        ...(system ? { system } : {}),
        messages: buildMessages(room, turn, member)
      })
    });
    text = (data.content || []).filter(b => b.type === 'text').map(b => b.text || '').join('\n').trim();
    if (data.usage) usage = { in: data.usage.input_tokens, out: data.usage.output_tokens };
  } else if (member.provider === 'gemini') {
    const url = 'https://generativelanguage.googleapis.com/v1beta/models/' +
      encodeURIComponent(member.model) + ':generateContent?key=' + encodeURIComponent(key);
    const data = await postJson(url, {
      method: 'POST',
      signal,
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        ...(system ? { systemInstruction: { parts: [{ text: system }] } } : {}),
        contents: buildGeminiContents(room, turn, member),
        generationConfig: { maxOutputTokens: 4096, temperature: 0.8 }
      })
    });
    const cand = (data.candidates || [])[0];
    text = ((cand && cand.content && cand.content.parts) || []).map(p => p.text || '').join('').trim();
    if (!text) {
      const reason = cand && cand.finishReason;
      const blocked = data.promptFeedback && data.promptFeedback.blockReason;
      throw new Error('빈 응답을 받았습니다.' + (reason ? ' (finishReason: ' + reason + ')' : '') + (blocked ? ' (blockReason: ' + blocked + ')' : '') + ' 모델명과 안전 필터를 확인해 주세요.');
    }
    if (data.usageMetadata) usage = { in: data.usageMetadata.promptTokenCount, out: data.usageMetadata.candidatesTokenCount };
  } else {
    let base;
    if (member.provider === 'openrouter') base = 'https://openrouter.ai/api/v1';
    else if (member.provider === 'compatible') base = (member.baseUrl || '').replace(/\/+$/, '');
    else base = 'https://api.openai.com/v1';
    if (!base) throw new Error('베이스 URL이 비어 있습니다. 멤버 설정에서 입력해 주세요.');

    const headers = { 'content-type': 'application/json', authorization: 'Bearer ' + key };
    if (member.provider === 'openrouter') {
      headers['HTTP-Referer'] = location.origin + location.pathname;
      headers['X-Title'] = 'AI Lounge';
    }

    const data = await postJson(base + '/chat/completions', {
      method: 'POST',
      signal,
      headers,
      body: JSON.stringify({
        model: member.model,
        messages: buildMessages(room, turn, member)
      })
    });
    const msg = data && data.choices && data.choices[0] && data.choices[0].message;
    if (msg) {
      if (typeof msg.content === 'string') text = msg.content.trim();
      else if (Array.isArray(msg.content)) text = msg.content.map(p => (p && p.text) || '').join('').trim();
    }
    if (!text && msg && msg.refusal) throw new Error('모델이 답변을 거부했습니다: ' + msg.refusal);
    if (data && data.usage) usage = { in: data.usage.prompt_tokens, out: data.usage.completion_tokens };
  }

  if (!text) throw new Error('빈 응답을 받았습니다. 모델명과 키 권한을 확인해 주세요.');
  return { text, usage, ms: Math.round(performance.now() - t0) };
}

/* ─────────────── sending ─────────────── */
function targetsForSend() {
  let targets = state.members.filter(m => m.enabled);
  if (pendingQuote && pendingQuote.excludeId) {
    const others = targets.filter(m => m.id !== pendingQuote.excludeId);
    if (others.length) targets = others;
  }
  return targets;
}

function sendPrompt() {
  const input = $('#promptInput');
  const text = input.value.trim();
  if (!text) { input.focus(); return; }
  if (inflight > 0) { toast('아직 답변을 기다리는 중입니다. 중지를 누르거나 기다려 주세요.'); return; }

  const room = activeRoom();
  const targets = targetsForSend();
  if (!targets.length) {
    toast('질문할 AI를 먼저 켜 주세요.');
    openMembers();
    return;
  }

  const turn = {
    id: uid(),
    at: Date.now(),
    prompt: text,
    system: room.systemPrompt || '',
    quote: pendingQuote ? { memberName: pendingQuote.memberName, text: pendingQuote.text, excludeId: pendingQuote.excludeId } : null,
    responses: targets.map(m => ({
      memberId: m.id,
      name: m.name,
      model: m.model || '',
      kind: m.kind,
      provider: m.provider || '',
      color: m.color || '#6c8cff',
      icon: m.icon || '',
      url: m.url || '',
      status: m.kind === 'bridge' ? 'bridge' : 'pending',
      text: '',
      error: '',
      ms: 0,
      usage: null,
      source: ''
    }))
  };

  room.turns.push(turn);
  input.value = '';
  autoGrow();
  pendingQuote = null;
  renderQuoteChip();
  save();
  renderConversation();
  scrollToBottom(true);
  runTurn(room, turn);
}

async function runTurn(room, turn) {
  const jobs = [];
  turn.responses.forEach(resp => {
    const member = memberById(resp.memberId);
    if (!member || resp.kind === 'bridge') return;

    if (!hasKey(member)) {
      resp.status = 'nokey';
      refreshCard(turn, resp);
      return;
    }

    const ctrl = new AbortController();
    controllers.add(ctrl);
    inflight++;
    updateSendState();
    resp.status = 'pending';
    resp.error = '';
    refreshCard(turn, resp);

    jobs.push(
      callMember(member, room, turn, ctrl.signal)
        .then(result => {
          resp.status = 'ok';
          resp.text = result.text;
          resp.ms = result.ms;
          resp.usage = result.usage;
          resp.source = 'api';
        })
        .catch(err => {
          resp.status = 'error';
          resp.error = friendlyError(err);
        })
        .finally(() => {
          controllers.delete(ctrl);
          inflight--;
          save();
          refreshCard(turn, resp);
          updateSendState();
        })
    );
  });

  updateSendState();
  await Promise.allSettled(jobs);
  save();
  updateSendState();
}

function retryMember(turn, resp) {
  const member = memberById(resp.memberId);
  if (!member) { toast('이 멤버가 목록에 없습니다. 참여 AI에서 다시 추가해 주세요.'); return; }
  if (!hasKey(member)) { openKeys(); return; }
  if (inflight > 0) { toast('다른 답변을 기다리는 중입니다. 잠시 뒤 다시 시도해 주세요.'); return; }

  const ctrl = new AbortController();
  controllers.add(ctrl);
  inflight++;
  updateSendState();
  resp.status = 'pending';
  refreshCard(turn, resp);

  callMember(member, activeRoom(), turn, ctrl.signal)
    .then(result => {
      resp.status = 'ok';
      resp.text = result.text;
      resp.ms = result.ms;
      resp.usage = result.usage;
      resp.source = 'api';
    })
    .catch(err => {
      resp.status = 'error';
      resp.error = friendlyError(err);
    })
    .finally(() => {
      controllers.delete(ctrl);
      inflight--;
      save();
      refreshCard(turn, resp);
      updateSendState();
    });
}

function stopAll() {
  if (!controllers.size) return;
  controllers.forEach(c => c.abort());
  controllers.clear();
  toast('요청을 취소했습니다.');
  updateSendState();
}

/* ─────────────── review flow ─────────────── */
function startReview(turn, resp) {
  pendingQuote = {
    memberName: resp.name || 'AI',
    text: (resp.text || '').slice(0, 6000),
    excludeId: resp.memberId
  };
  const input = $('#promptInput');
  input.value = '아래 ' + (resp.name || 'AI') + '의 답변을 검토해 줘. 틀린 점이나 빠진 부분을 짚고, 더 나은 답변으로 보완해 줘.';
  autoGrow();
  renderQuoteChip();
  input.focus();
  scrollToBottom(true);
}

function startExtend(turn, resp) {
  pendingQuote = {
    memberName: resp.name || 'AI',
    text: (resp.text || '').slice(0, 6000),
    excludeId: null
  };
  const input = $('#promptInput');
  input.value = '위 답변을 이어서 더 구체적이고 바로 쓸 수 있는 내용으로 보완해 줘.';
  autoGrow();
  renderQuoteChip();
  input.focus();
  scrollToBottom(true);
}

function renderQuoteChip() {
  const chip = $('#quoteChip');
  if (!pendingQuote) { chip.classList.add('hidden'); chip.textContent = ''; return; }
  chip.classList.remove('hidden');
  chip.textContent = '';

  const label = el('span');
  label.innerHTML = '<b>' + esc(pendingQuote.memberName) + '</b> 답변 인용';
  const text = el('span', 'qc-text', pendingQuote.text.replace(/\s+/g, ' ').slice(0, 160));
  const targets = el('span', 'muted small', pendingQuote.excludeId ? '→ 다른 AI에게' : '→ 모든 AI에게');
  const close = el('button', 'icon-btn', '✕');
  close.type = 'button';
  close.style.width = '24px';
  close.style.height = '24px';
  close.style.fontSize = '11px';
  close.addEventListener('click', () => {
    pendingQuote = null;
    renderQuoteChip();
  });

  chip.appendChild(label);
  chip.appendChild(text);
  chip.appendChild(targets);
  chip.appendChild(close);
}

/* ─────────────── composer state ─────────────── */
function updateSendState() {
  const busy = inflight > 0;
  $('#btnStop').classList.toggle('hidden', !busy);
  $('#btnSend').disabled = busy;
  $('#btnSend').textContent = busy ? '기다리는 중' : '보내기';
  renderComposerHint();
}

function renderComposerHint() {
  const on = state.members.filter(m => m.enabled);
  const missing = on.filter(m => m.kind === 'api' && !hasKey(m)).map(m => m.name);
  let hint = '켜진 AI ' + on.length + '명에게 함께 묻습니다';
  if (missing.length) hint += ' · 키 필요: ' + missing.join(', ');
  $('#targetHint').textContent = hint;
}

function autoGrow() {
  const ta = $('#promptInput');
  ta.style.height = 'auto';
  ta.style.height = clamp(ta.scrollHeight, 46, 190) + 'px';
}

function scrollToBottom(smooth) {
  const conv = $('#conversation');
  const innerScrolls = conv.scrollHeight > conv.clientHeight + 8;
  const behavior = smooth ? 'smooth' : 'auto';
  if (innerScrolls) {
    try {
      conv.scrollTo({ top: conv.scrollHeight, behavior });
    } catch (e) {
      conv.scrollTop = conv.scrollHeight;
    }
  } else {
    try {
      window.scrollTo({ top: document.documentElement.scrollHeight, behavior });
    } catch (e) {
      window.scrollTo(0, document.documentElement.scrollHeight);
    }
  }
}

/* ─────────────── API keys modal ─────────────── */
function openKeys() {
  renderKeyFields();
  openModal('#keysModal');
}

function renderKeyFields() {
  const wrap = $('#keyFields');
  wrap.textContent = '';
  Object.keys(PROVIDERS).forEach(id => {
    const meta = PROVIDERS[id];
    const card = el('div', 'key-field');

    const head = el('div', 'kf-head');
    head.appendChild(el('span', 'kf-name', meta.label));
    const stateBadge = el('span', 'kf-state ' + (state.keys[id] ? 'on' : 'off'), state.keys[id] ? '등록됨' : '없음');
    head.appendChild(stateBadge);
    card.appendChild(head);

    const row = el('div', 'key-row');
    const input = document.createElement('input');
    input.type = 'password';
    input.autocomplete = 'off';
    input.spellcheck = false;
    input.placeholder = meta.keyPlaceholder;
    input.value = state.keys[id] || '';
    input.setAttribute('aria-label', meta.keyLabel);
    row.appendChild(input);

    const eye = el('button', 'icon-btn', '👁');
    eye.type = 'button';
    eye.title = '표시하기';
    eye.addEventListener('click', () => {
      input.type = input.type === 'password' ? 'text' : 'password';
      eye.textContent = input.type === 'password' ? '👁' : '🙈';
    });
    row.appendChild(eye);

    const del = el('button', 'icon-btn', '🗑');
    del.type = 'button';
    del.title = '이 키 삭제';
    del.addEventListener('click', () => {
      state.keys[id] = '';
      input.value = '';
      save();
      stateBadge.className = 'kf-state off';
      stateBadge.textContent = '없음';
      renderMemberBar();
      renderComposerHint();
      renderKeyFieldsStatusOnly();
    });
    row.appendChild(del);
    card.appendChild(row);

    input.addEventListener('input', () => {
      state.keys[id] = input.value.trim();
      save();
      stateBadge.className = 'kf-state ' + (state.keys[id] ? 'on' : 'off');
      stateBadge.textContent = state.keys[id] ? '등록됨' : '없음';
      renderMemberBar();
      renderComposerHint();
    });

    const hint = el('p', 'kf-hint');
    hint.innerHTML = esc(meta.hint) + ' <a href="' + meta.keyUrl + '" target="_blank" rel="noopener noreferrer">키 발급 ↗</a>';
    card.appendChild(hint);

    wrap.appendChild(card);
  });
}

function renderKeyFieldsStatusOnly() {
  renderComposerHint();
}

/* ─────────────── members modal ─────────────── */
function openMembers() {
  renderMemberList();
  openModal('#membersModal');
}

function providerLabel(member) {
  if (member.kind === 'bridge') return '웹 브리지';
  const label = member.provider === 'compatible' ? 'OpenAI 호환' : (PROVIDERS[member.provider] ? PROVIDERS[member.provider].label : member.provider);
  return label + (member.model ? ' · ' + member.model : '');
}

function renderMemberList() {
  const list = $('#memberList');
  list.textContent = '';
  state.members.forEach(member => {
    const row = el('div', 'member-row' + (member.enabled ? '' : ' off'));

    const av = el('div', 'card-avatar', member.icon || member.name.slice(0, 1));
    av.style.background = member.color || '#6c8cff';
    row.appendChild(av);

    const main = el('div', 'mr-main');
    const nameLine = el('div', 'mr-name');
    nameLine.appendChild(document.createTextNode(member.name));
    if (member.kind === 'api' && !hasKey(member)) nameLine.appendChild(el('span', 'mv-badge', '키 필요'));
    main.appendChild(nameLine);
    main.appendChild(el('div', 'mr-sub', providerLabel(member) + (member.role ? ' · 역할 메모 있음' : '')));
    row.appendChild(main);

    const toggle = document.createElement('input');
    toggle.type = 'checkbox';
    toggle.checked = member.enabled;
    toggle.title = '켜기/끄기';
    toggle.style.width = '17px';
    toggle.style.height = '17px';
    toggle.style.accentColor = 'var(--accent)';
    toggle.addEventListener('change', () => {
      member.enabled = toggle.checked;
      save();
      renderMemberList();
      renderMemberBar();
      renderComposerHint();
    });
    row.appendChild(toggle);

    const actions = el('div', 'mr-actions');
    const edit = el('button', 'btn small ghost', '편집');
    edit.type = 'button';
    edit.addEventListener('click', () => openMemberEdit(member));
    actions.appendChild(edit);
    row.appendChild(actions);

    list.appendChild(row);
  });
}

let editingMemberId = null;

function openMemberEdit(member) {
  editingMemberId = member ? member.id : null;
  $('#memberEditTitle').textContent = member ? '멤버 편집' : '멤버 추가';
  $('#btnDeleteMember').classList.toggle('hidden', !member);

  $('#mfName').value = member ? member.name : '';
  const kindValue = !member ? 'bridge' : (member.kind === 'bridge' ? 'bridge' : (member.provider || 'openai'));
  $('#mfKind').value = kindValue;
  $('#mfColor').value = (member && member.color) || '#6c8cff';
  $('#mfIcon').value = (member && member.icon) || '';
  $('#mfModel').value = (member && member.model) || '';
  $('#mfBaseUrl').value = (member && member.baseUrl) || '';
  $('#mfKey').value = (member && member.apiKey) || '';
  $('#mfUrl').value = (member && member.url) || '';
  $('#mfRole').value = (member && member.role) || '';
  $('#mfEnabled').checked = member ? member.enabled !== false : true;

  updateMemberFormVisibility();
  openModal('#memberEditModal');
  setTimeout(() => $('#mfName').focus(), 30);
}

function updateMemberFormVisibility() {
  const kind = $('#mfKind').value;
  const isBridge = kind === 'bridge';
  const isCompatible = kind === 'compatible';

  $$('#memberForm [data-show]').forEach(node => {
    const show = node.getAttribute('data-show');
    let visible = false;
    if (show === 'bridge') visible = isBridge;
    if (show === 'api') visible = !isBridge;
    if (show === 'compatible') visible = isCompatible;
    node.classList.toggle('hidden', !visible);
  });

  const list = $('#modelList');
  list.textContent = '';
  let models = [];
  if (!isBridge) {
    if (isCompatible) models = ['gpt-4o-mini', 'gpt-4o', 'llama-3.3-70b'];
    else if (PROVIDERS[kind]) models = PROVIDERS[kind].models;
  }
  models.forEach(m => {
    const opt = document.createElement('option');
    opt.value = m;
    list.appendChild(opt);
  });

  const modelInput = $('#mfModel');
  if (!isBridge && !modelInput.value && models.length) modelInput.value = models[0];
  modelInput.placeholder = isCompatible ? '예) gpt-4o-mini, llama-3.3-70b' : '모델명';
}

function submitMemberForm(e) {
  e.preventDefault();
  const kindValue = $('#mfKind').value;
  const isBridge = kindValue === 'bridge';
  const name = $('#mfName').value.trim();
  if (!name) { toast('이름을 입력해 주세요.'); $('#mfName').focus(); return; }

  const payload = {
    name,
    kind: isBridge ? 'bridge' : 'api',
    provider: isBridge ? '' : kindValue,
    model: isBridge ? '' : $('#mfModel').value.trim(),
    baseUrl: kindValue === 'compatible' ? $('#mfBaseUrl').value.trim() : '',
    apiKey: kindValue === 'compatible' ? $('#mfKey').value.trim() : '',
    url: isBridge ? $('#mfUrl').value.trim() : '',
    color: $('#mfColor').value || '#6c8cff',
    icon: $('#mfIcon').value.trim(),
    role: $('#mfRole').value.trim(),
    enabled: $('#mfEnabled').checked
  };

  if (!isBridge && !payload.model) { toast('모델명을 입력해 주세요.'); $('#mfModel').focus(); return; }
  if (kindValue === 'compatible' && !payload.baseUrl) { toast('베이스 URL을 입력해 주세요.'); $('#mfBaseUrl').focus(); return; }

  if (editingMemberId) {
    const member = memberById(editingMemberId);
    if (member) Object.assign(member, payload);
  } else {
    state.members.push({ id: 'm' + uid(), ...payload });
  }

  save();
  closeModal('#memberEditModal');
  renderMemberBar();
  renderMemberList();
  renderComposerHint();
  renderConversation();
  toast(editingMemberId ? '멤버를 저장했어요.' : '멤버를 추가했어요.');
  editingMemberId = null;
}

function deleteMember() {
  if (!editingMemberId) return;
  const member = memberById(editingMemberId);
  if (!member) return;
  if (!confirm('"' + member.name + '" 멤버를 삭제할까요? 지난 대화의 답변 기록은 남습니다.')) return;
  state.members = state.members.filter(m => m.id !== editingMemberId);
  save();
  editingMemberId = null;
  closeModal('#memberEditModal');
  renderMemberBar();
  renderMemberList();
  renderComposerHint();
  renderConversation();
  toast('멤버를 삭제했어요.');
}

/* ─────────────── modals ─────────────── */
function openModal(sel) {
  $(sel).classList.remove('hidden');
  document.body.style.overflow = 'hidden';
}
function closeModal(sel) {
  $(sel).classList.add('hidden');
  if (!$('.modal:not(.hidden)')) document.body.style.overflow = '';
}

/* ─────────────── room actions ─────────────── */
function newRoom() {
  openNameModal('새 대화방', '대화방 ' + (state.rooms.length + 1), name => {
    const room = { id: uid(), title: name, systemPrompt: activeRoom().systemPrompt || '', includeHistory: true, turns: [] };
    state.rooms.push(room);
    state.activeRoomId = room.id;
    clearComposer();
    save();
    renderAll();
    $('#promptInput').focus();
  });
}

function renameRoom() {
  const room = activeRoom();
  openNameModal('대화방 이름 바꾸기', room.title, name => {
    room.title = name;
    save();
    renderRooms();
  });
}

function deleteRoom() {
  const room = activeRoom();
  if (state.rooms.length === 1) {
    if (!confirm('마지막 대화방입니다. 안의 대화를 모두 지울까요?')) return;
    room.turns = [];
    save();
    renderConversation();
    return;
  }
  if (!confirm('"' + room.title + '" 방과 그 안의 대화를 삭제할까요?')) return;
  state.rooms = state.rooms.filter(r => r.id !== room.id);
  state.activeRoomId = state.rooms[0].id;
  save();
  renderAll();
}

let nameSubmit = null;
function openNameModal(title, value, cb) {
  $('#nameTitle').textContent = title;
  $('#nameInput').value = value || '';
  nameSubmit = cb;
  openModal('#nameModal');
  setTimeout(() => { $('#nameInput').focus(); $('#nameInput').select(); }, 30);
}

/* ─────────────── import/export ─────────────── */
function download(filename, content, type) {
  const blob = new Blob([content], { type: type || 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

function safeName() {
  return (activeRoom().title || 'ai-room').replace(/[\\/:*?"<>|\s]+/g, '-').slice(0, 40);
}

function exportJson() {
  download('ai-room-' + safeName() + '.json', JSON.stringify(state, null, 2), 'application/json');
  toast('JSON으로 내보냈어요.');
}

function exportMd() {
  download('ai-room-' + safeName() + '.md', buildRoomMarkdown(), 'text/markdown;charset=utf-8');
  toast('Markdown으로 내보냈어요.');
}

function importJson() {
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = 'application/json,.json';
  input.addEventListener('change', () => {
    const file = input.files && input.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (!parsed || !Array.isArray(parsed.rooms) || !parsed.rooms.length) throw new Error('형식이 맞지 않습니다.');
        if (!confirm('불러온 데이터로 이 브라우저의 AI 라운지 기록을 바꿀까요? (지금 기록은 덮어써집니다)')) return;
        state = { ...defaultState(), ...parsed };
        state.keys = { ...defaultState().keys, ...(parsed.keys || {}) };
        state.theme = state.theme === 'light' ? 'light' : 'dark';
        if (!state.rooms.some(r => r.id === state.activeRoomId)) state.activeRoomId = state.rooms[0].id;
        clearComposer();
        save();
        applyTheme();
        renderAll();
        toast('가져왔어요.');
      } catch (err) {
        toast('가져오지 못했습니다: ' + (err.message || '형식 오류'));
      }
    };
    reader.readAsText(file);
  });
  input.click();
}

function clearComposer() {
  pendingQuote = null;
  renderQuoteChip();
  const input = $('#promptInput');
  if (input) { input.value = ''; autoGrow(); }
}

function resetAll() {
  if (!confirm('모든 대화방, 멤버, API 키를 이 브라우저에서 지웁니다. 계속할까요?')) return;
  state = defaultState();
  try { localStorage.removeItem(LS_KEY); } catch (e) { /* ignore */ }
  clearComposer();
  save();
  applyTheme();
  renderAll();
  toast('초기화했어요.');
}

/* ─────────────── render all / init ─────────────── */
function renderAll() {
  renderRooms();
  renderMemberBar();
  renderSystemPanel();
  renderConversation();
  renderComposerHint();
  updateSendState();
}

function bindEvents() {
  $('#roomSelect').addEventListener('change', e => {
    state.activeRoomId = e.target.value;
    save();
    renderSystemPanel();
    renderConversation();
    scrollToBottom(false);
  });

  $('#btnNewRoom').addEventListener('click', newRoom);
  $('#btnTheme').addEventListener('click', () => {
    state.theme = state.theme === 'light' ? 'dark' : 'light';
    save();
    applyTheme();
  });
  $('#btnKeys').addEventListener('click', openKeys);
  $('#btnMembers').addEventListener('click', openMembers);

  $('#btnSystem').addEventListener('click', () => {
    const panel = $('#systemPanel');
    panel.classList.toggle('hidden');
    if (!panel.classList.contains('hidden')) $('#systemPrompt').focus();
  });
  $('#btnSystemClose').addEventListener('click', () => $('#systemPanel').classList.add('hidden'));

  $('#systemPrompt').addEventListener('input', e => {
    activeRoom().systemPrompt = e.target.value;
    save();
    renderPresets();
  });
  $('#historyToggle').addEventListener('change', e => {
    activeRoom().includeHistory = e.target.checked;
    save();
  });

  /* menu */
  const menu = $('#menu');
  $('#btnMenu').addEventListener('click', e => {
    e.stopPropagation();
    menu.classList.toggle('hidden');
  });
  document.addEventListener('click', e => {
    if (!menu.classList.contains('hidden') && !e.target.closest('.menu-wrap')) menu.classList.add('hidden');
  });
  menu.addEventListener('click', e => {
    const item = e.target.closest('[data-menu]');
    if (!item) return;
    const action = item.getAttribute('data-menu');
    menu.classList.add('hidden');
    if (action === 'copyAll') copyText(buildRoomMarkdown(), '이 대화방 전체를 복사했어요.');
    if (action === 'exportMd') exportMd();
    if (action === 'exportJson') exportJson();
    if (action === 'importJson') importJson();
    if (action === 'renameRoom') renameRoom();
    if (action === 'deleteRoom') deleteRoom();
    if (action === 'resetAll') resetAll();
  });

  /* composer */
  const input = $('#promptInput');
  input.addEventListener('input', autoGrow);
  input.addEventListener('keydown', e => {
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
      e.preventDefault();
      sendPrompt();
    }
  });
  $('#btnSend').addEventListener('click', sendPrompt);
  $('#btnStop').addEventListener('click', stopAll);

  /* modals close */
  $$('.modal').forEach(modal => {
    modal.addEventListener('click', e => {
      if (e.target === modal) closeModal('#' + modal.id);
    });
  });
  document.addEventListener('click', e => {
    const closer = e.target.closest('[data-close]');
    if (closer) {
      const modal = closer.closest('.modal');
      if (modal) closeModal('#' + modal.id);
    }
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      $$('.modal:not(.hidden)').forEach(m => closeModal('#' + m.id));
      $('#menu').classList.add('hidden');
    }
  });

  /* keys modal */
  $('#btnClearAllKeys').addEventListener('click', () => {
    if (!confirm('저장된 모든 API 키를 삭제할까요?')) return;
    Object.keys(state.keys).forEach(k => { state.keys[k] = ''; });
    state.members.forEach(m => { if (m.apiKey) m.apiKey = ''; });
    save();
    renderKeyFields();
    renderMemberBar();
    renderMemberList();
    renderComposerHint();
    toast('모든 키를 삭제했어요.');
  });

  /* members */
  $('#btnAddMember').addEventListener('click', () => openMemberEdit(null));
  $('#mfKind').addEventListener('change', updateMemberFormVisibility);
  $('#memberForm').addEventListener('submit', submitMemberForm);
  $('#btnDeleteMember').addEventListener('click', deleteMember);

  /* name modal */
  $('#nameForm').addEventListener('submit', e => {
    e.preventDefault();
    const value = $('#nameInput').value.trim();
    if (!value) return;
    const cb = nameSubmit;
    closeModal('#nameModal');
    if (cb) cb(value);
  });

  /* conversation: code copy + card actions */
  $('#conversation').addEventListener('click', e => {
    const copyBtn = e.target.closest('.copy-code');
    if (copyBtn) {
      const pre = copyBtn.closest('pre');
      const code = pre && pre.querySelector('code');
      if (code) copyText(code.textContent, '코드를 복사했어요.');
    }
  });
}

function init() {
  state = loadState();
  applyTheme();
  bindEvents();
  renderAll();
  autoGrow();
  window.__aiLoungeReady = true;
}

init();
