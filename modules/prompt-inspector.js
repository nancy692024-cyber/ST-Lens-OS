/* Lens OS Module: 02 本轮提示词透视（搜索+插件归属） & AI 原始回复与原生思维链全量 Token */
import {
  getHostWindow,
  getSTContext,
  escHtml,
  copyText,
  estimateTokens,
  registerShadowRoot,
  unregisterShadowRoot,
} from './shared.js';

const INSPECTOR_MODAL_CSS = `
  :host {
    all: initial;
    color-scheme: dark;
    font-family: var(--lens-font, "PingFang SC", "Hiragino Sans GB", "Noto Sans SC", sans-serif);
    color: var(--lens-ink, #f4f4fa);
    font-size: 13px;
    line-height: 1.5;
    --acc: var(--lens-accent, #8668eb);
    --acc-hi: var(--lens-accent-hi, #cbbdff);
    --lens-muted: rgba(206, 208, 228, 0.78);
    --lens-edge: rgba(255, 255, 255, 0.11);
  }
  *, *::before, *::after { box-sizing: border-box; }
  button, input, select { font: inherit; color: inherit; -webkit-tap-highlight-color: transparent; }

  .pi-veil {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    background: rgba(0, 0, 0, 0.62);
    backdrop-filter: blur(6px);
    -webkit-backdrop-filter: blur(6px);
    display: flex;
    align-items: center;
    justify-content: center;
    padding: calc(14px + env(safe-area-inset-top)) 10px calc(14px + env(safe-area-inset-bottom));
    pointer-events: auto;
  }
  .pi-shell {
    position: relative;
    width: min(440px, 100%);
    height: min(680px, 100%);
    max-height: 100%;
    border-radius: 20px;
    background: var(--lens-bg, #12121a);
    border: 1px solid rgba(183, 158, 255, 0.28);
    box-shadow: 0 24px 68px rgba(0, 0, 0, 0.88);
    display: flex;
    flex-direction: column;
    overflow: hidden;
  }
  .pi-head {
    flex: 0 0 auto;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    padding: 12px 14px 10px;
    border-bottom: 1px solid rgba(255, 255, 255, 0.08);
    background: rgba(255, 255, 255, 0.025);
  }
  .pi-title { font-size: 14.5px; font-weight: 700; color: #fff; }
  .pi-sub { font-size: 11px; color: var(--lens-muted); margin-top: 2px; }
  .pi-x {
    width: 30px;
    height: 30px;
    border-radius: 50%;
    border: 1px solid rgba(255, 255, 255, 0.14);
    background: rgba(255, 255, 255, 0.06);
    color: #fff;
    font-size: 18px;
    line-height: 1;
    cursor: pointer;
    display: grid;
    place-items: center;
    flex-shrink: 0;
  }
  .pi-scroll {
    flex: 1 1 0;
    min-height: 0;
    overflow-y: auto;
    overflow-x: hidden;
    overscroll-behavior: contain;
    -webkit-overflow-scrolling: touch;
    padding: 10px 12px 18px;
  }
  .ws-stack { display: flex; flex-direction: column; gap: 9px; }
  .ws-stack > * { flex: 0 0 auto; }
  .ws-card {
    border-radius: 13px;
    padding: 11px 12px;
    background: rgba(255, 255, 255, 0.042);
    border: 1px solid rgba(255, 255, 255, 0.08);
  }
  .ws-seg-2 {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 4px;
    padding: 3px;
    border-radius: 999px;
    background: rgba(255, 255, 255, 0.055);
    border: 1px solid rgba(255, 255, 255, 0.08);
  }
  .ws-seg-btn {
    height: 30px;
    border: none;
    border-radius: 999px;
    background: transparent;
    color: rgba(206, 208, 228, 0.84);
    font-size: 12px;
    font-weight: 500;
    cursor: pointer;
  }
  .ws-seg-btn.active {
    background: linear-gradient(95deg, #8668eb, #7357db);
    color: #fff;
    font-weight: 600;
  }
  .ws-row-gap { display: flex; gap: 6px; align-items: center; }
  .ws-inp, .ws-sel {
    width: 100%;
    height: 34px;
    padding: 0 10px;
    border-radius: 10px;
    border: 1px solid rgba(255, 255, 255, 0.14);
    background: rgba(255, 255, 255, 0.06);
    color: #fff;
    font-size: 12.5px;
    outline: none;
  }
  .ws-sel option { background: #161622; color: #fff; }
  .ws-btn {
    height: 34px;
    padding: 0 12px;
    border-radius: 10px;
    border: 1px solid rgba(255, 255, 255, 0.14);
    background: rgba(255, 255, 255, 0.06);
    color: #f3f3fb;
    font-size: 12px;
    cursor: pointer;
    white-space: nowrap;
  }
  .ws-btn.primary { background: linear-gradient(95deg, #8668eb, #7357db); border-color: rgba(183, 158, 255, 0.6); color: #fff; font-weight: 600; }
  .ws-chip-row { display: flex; flex-wrap: wrap; gap: 5px; }
  .ws-chip, .ws-mini-pill {
    height: 26px;
    padding: 0 9px;
    border-radius: 999px;
    border: 1px solid rgba(255, 255, 255, 0.12);
    background: rgba(255, 255, 255, 0.055);
    color: rgba(226, 228, 244, 0.88);
    font-size: 11px;
    cursor: pointer;
    white-space: nowrap;
  }
  .ws-chip.active, .ws-mini-pill.active { background: #8668eb; border-color: rgba(196, 178, 255, 0.78); color: #fff; font-weight: 600; }
  .ws-sub { font-size: 11px; color: var(--lens-muted); }
  .ws-tip {
    padding: 8px 10px;
    border-radius: 10px;
    background: rgba(134, 104, 235, 0.14);
    border: 1px solid rgba(183, 158, 255, 0.28);
    font-size: 12px;
    color: #efeaff;
  }
  .ws-sec-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    font-size: 12.5px;
    font-weight: 700;
    color: #fff;
    margin-top: 2px;
  }
  .ws-tok-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 7px; }
  .ws-tok-box {
    padding: 9px 10px;
    border-radius: 11px;
    background: rgba(255, 255, 255, 0.045);
    border: 1px solid rgba(255, 255, 255, 0.08);
    text-align: center;
  }
  .ws-tok-k { font-size: 11px; color: var(--lens-muted); }
  .ws-tok-v { font-size: 17px; font-weight: 700; color: #fff; margin-top: 2px; font-variant-numeric: tabular-nums; }
  .ws-code {
    padding: 9px 10px;
    border-radius: 10px;
    background: rgba(0, 0, 0, 0.36);
    border: 1px solid rgba(255, 255, 255, 0.08);
    font-size: 11.5px;
    line-height: 1.55;
    color: #e6e7f5;
    white-space: pre-wrap;
    word-break: break-word;
    max-height: 230px;
    overflow-y: auto;
  }
  .ws-prompt-blk {
    border-radius: 11px;
    border: 1px solid rgba(255, 255, 255, 0.08);
    background: rgba(255, 255, 255, 0.035);
    overflow: hidden;
  }
  .ws-pblk-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 6px;
    flex-wrap: wrap;
    padding: 6px 9px;
    background: rgba(255, 255, 255, 0.045);
    border-bottom: 1px solid rgba(255, 255, 255, 0.06);
  }
  .ws-src-badge {
    font-size: 11px;
    font-weight: 600;
    padding: 1px 7px;
    border-radius: 999px;
    background: rgba(134, 104, 235, 0.24);
    color: #e5dbff;
  }
  .ws-src-badge.cat-worldinfo { background: rgba(56, 189, 248, 0.2); color: #bae6fd; }
  .ws-src-badge.cat-character { background: rgba(244, 114, 182, 0.2); color: #fbcfe8; }
  .ws-src-badge.cat-plugin { background: rgba(251, 191, 36, 0.2); color: #fef08a; }
  .ws-src-badge.cat-history { background: rgba(148, 163, 184, 0.2); color: #e2e8f0; }
  .ws-pblk-body {
    padding: 8px 9px;
    font-size: 11.5px;
    line-height: 1.55;
    color: rgba(232, 234, 246, 0.9);
    white-space: pre-wrap;
    word-break: break-word;
    max-height: 220px;
    overflow-y: auto;
  }
  .ws-mark { background: rgba(250, 204, 21, 0.35); color: #fff; border-radius: 3px; padding: 0 2px; }
  .ws-empty { padding: 18px 10px; text-align: center; color: var(--lens-muted); font-size: 12px; }
`;

const KNOWN_PLUGIN_LABELS = [
  [/memory|summary|summarize/i, '插件 · 记忆总结'],
  [/table|database|sheet|记忆表格|数据库/i, '插件 · 记忆表格/数据库'],
  [/variable|mvu|var_/i, '插件 · 变量管理器'],
  [/tavern_?helper|js[-_]?slash|酒馆助手/i, '插件 · 酒馆助手'],
  [/vector|rag|chromadb/i, '插件 · 向量记忆'],
  [/guided|steer|引导/i, '插件 · 引导生成'],
  [/translate|翻译/i, '插件 · 聊天翻译'],
  [/objective|quest|任务/i, '插件 · 目标/任务系统'],
  [/chromadb|smart_?context/i, '插件 · 智能上下文'],
  [/expression|live2d|sprite/i, '插件 · 表情/立绘'],
  [/author.?note|floating_?prompt|2_floating_prompt/i, '作者注释'],
  [/3_vectors/i, '插件 · 向量检索'],
  [/1_memory/i, '插件 · 剧情摘要'],
  [/4_vectors_data_bank/i, '插件 · 资料库向量'],
  [/depth_prompt/i, '角色卡深度提示词'],
];

function prettyPluginName(rawKey) {
  const k = String(rawKey || '').trim();
  if (!k) return '第三方插件';
  for (const [re, label] of KNOWN_PLUGIN_LABELS) {
    if (re.test(k)) return `${label} (${k})`;
  }
  return `插件 · ${k}`;
}

function escapeRegExp(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function highlightText(raw, keyword) {
  const escaped = escHtml(raw);
  const kw = (keyword || '').trim();
  if (!kw) return { html: escaped, hits: 0 };
  const re = new RegExp(escapeRegExp(escHtml(kw)), 'gi');
  let hits = 0;
  const html = escaped.replace(re, (m) => {
    hits++;
    return `<mark class="ws-mark">${m}</mark>`;
  });
  return { html, hits };
}

export function initPromptInspector() {
  const P = getHostWindow();
  const D = P.document;
  const LIMIT_STORE_KEY = 'lens_os_inspector_max_turns_v1';
  const loadMaxRecords = () => {
    try {
      const n = Number(P.localStorage.getItem(LIMIT_STORE_KEY));
      if (n === 20 || n === 25 || n === 30) return n;
    } catch (_) {}
    return 25;
  };
  let maxRecords = loadMaxRecords(); // 默认仅内存滚动保留 25 楼（可选 20 / 25 / 30 楼），不占本地缓存
  const MAX_RAW_CHARS = 60000;
  const historyRecords = []; // newest first
  const listeners = new Set();
  const emitUpdate = () => {
    listeners.forEach((fn) => { try { fn(); } catch (_) {} });
  };
  let pendingTurn = null;
  let origFetch = null;
  let dead = false;

  // Build snapshot of current ST sources to attribute every outbound message block accurately
  function buildSourceSnapshot() {
    const ctx = getSTContext();
    const snap = {
      presetName: '',
      presetPrompts: [],
      charName: '',
      charSnippets: [],
      personaName: '',
      personaDesc: '',
      authorNote: '',
      extPrompts: [],
      chatSnippets: new Set(),
      worldInfoNames: [],
    };
    try {
      const pSel = D.getElementById('settings_preset_openai');
      if (pSel && pSel.selectedIndex >= 0) {
        snap.presetName = (pSel.options[pSel.selectedIndex].textContent || '').trim();
      }
      const anEl = D.getElementById('extension_floating_prompt');
      if (anEl && anEl.value && anEl.value.trim()) snap.authorNote = anEl.value.trim();

      const wiSel = D.getElementById('world_info');
      if (wiSel && wiSel.options) {
        for (const opt of wiSel.options) {
          if (opt.selected) snap.worldInfoNames.push((opt.textContent || opt.value || '').trim());
        }
      }

      if (ctx) {
        // Preset prompts
        const ccs = ctx.chatCompletionSettings;
        if (ccs && Array.isArray(ccs.prompts)) {
          for (const pr of ccs.prompts) {
            if (pr && pr.content && pr.content.trim().length >= 8) {
              snap.presetPrompts.push({
                name: pr.name || pr.identifier || '预设条目',
                identifier: pr.identifier || '',
                content: pr.content.trim(),
              });
            }
          }
        }
        // Character fields
        const ch = (ctx.characters && ctx.characterId != null) ? ctx.characters[ctx.characterId] : null;
        if (ch) {
          snap.charName = ch.name || '';
          const fields = [
            ['角色设定', ch.description || ch.data?.description],
            ['角色性格', ch.personality || ch.data?.personality],
            ['场景背景', ch.scenario || ch.data?.scenario],
            ['对话示例', ch.mes_example || ch.data?.mes_example],
            ['角色系统指令', ch.data?.system_prompt],
            ['角色后置指令', ch.data?.post_history_instructions],
          ];
          for (const [label, val] of fields) {
            if (val && String(val).trim().length >= 6) {
              snap.charSnippets.push({ label, content: String(val).trim() });
            }
          }
          const cw = ch.data?.extensions?.world;
          if (cw && !snap.worldInfoNames.includes(cw)) snap.worldInfoNames.unshift(cw);
        }
        // Persona
        const pDesc = D.getElementById('persona_description');
        if (pDesc && pDesc.value && pDesc.value.trim()) snap.personaDesc = pDesc.value.trim();
        snap.personaName = ctx.name1 || 'User';

        // Extension prompts (Third-party plugins!)
        if (ctx.extensionPrompts && typeof ctx.extensionPrompts === 'object') {
          for (const [key, obj] of Object.entries(ctx.extensionPrompts)) {
            const val = obj && typeof obj === 'object' ? obj.value : obj;
            if (val && String(val).trim().length >= 4) {
              snap.extPrompts.push({ key, label: prettyPluginName(key), content: String(val).trim() });
            }
          }
        }
        // Recent chat messages
        if (Array.isArray(ctx.chat)) {
          for (let i = Math.max(0, ctx.chat.length - 80); i < ctx.chat.length; i++) {
            const m = ctx.chat[i];
            if (m && typeof m.mes === 'string' && m.mes.trim()) {
              snap.chatSnippets.add(m.mes.trim().slice(0, 60));
            }
          }
        }
      }
    } catch (_) {}
    return snap;
  }

  function extractTextFromContent(content) {
    if (typeof content === 'string') return content;
    if (Array.isArray(content)) {
      return content.map((part) => {
        if (typeof part === 'string') return part;
        if (part && part.type === 'text') return part.text || '';
        if (part && part.type === 'image_url') return '[图片附件]';
        return JSON.stringify(part);
      }).join('\n');
    }
    if (content && typeof content === 'object') return JSON.stringify(content, null, 2);
    return String(content || '');
  }

  function classifyMessage(msg, idx, total, snap) {
    const role = msg.role || 'system';
    const text = extractTextFromContent(msg.content);
    const trimmed = text.trim();
    const head60 = trimmed.slice(0, 60);
    const tok = estimateTokens(text);

    // 1. Author's Note exact match
    if (snap.authorNote && trimmed.includes(snap.authorNote.slice(0, 36))) {
      return { role, text, tokens: tok, category: 'an', sourceTag: '作者注释 (Author\'s Note)', detail: '深度注入' };
    }
    // 2. Third-party extensionPrompts match
    for (const ep of snap.extPrompts) {
      const needle = ep.content.slice(0, Math.min(48, ep.content.length));
      if (needle.length >= 6 && trimmed.includes(needle)) {
        const isAN = /floating_?prompt|author/i.test(ep.key);
        return {
          role, text, tokens: tok,
          category: isAN ? 'an' : 'plugin',
          sourceTag: ep.label,
          detail: `扩展键: ${ep.key}`,
        };
      }
    }
    // 3. Persona match
    if (snap.personaDesc && snap.personaDesc.length >= 8 && trimmed.includes(snap.personaDesc.slice(0, 40))) {
      return { role, text, tokens: tok, category: 'persona', sourceTag: `用户人设 · ${snap.personaName}`, detail: 'Persona' };
    }
    // 4. Character Card fields match
    for (const cs of snap.charSnippets) {
      const needle = cs.content.slice(0, Math.min(48, cs.content.length));
      if (needle.length >= 8 && trimmed.includes(needle)) {
        return { role, text, tokens: tok, category: 'character', sourceTag: `角色卡 · ${snap.charName || '当前角色'}`, detail: cs.label };
      }
    }
    // 5. Preset prompt match
    for (const pr of snap.presetPrompts) {
      const needle = pr.content.slice(0, Math.min(48, pr.content.length));
      if (needle.length >= 8 && trimmed.includes(needle)) {
        return { role, text, tokens: tok, category: 'preset', sourceTag: `预设 · ${snap.presetName || '当前预设'}`, detail: pr.name };
      }
    }
    // 6. Chat history match
    if ((role === 'user' || role === 'assistant') && head60 && snap.chatSnippets.has(head60)) {
      return {
        role, text, tokens: tok,
        category: 'history',
        sourceTag: role === 'user' ? '聊天记录 · 用户发言' : '聊天记录 · AI 历史回复',
        detail: idx >= total - 2 ? '最新上下文' : `上下文 #${idx + 1}`,
      };
    }
    // 7. World Info heuristics (Lorebook XML / [World Info] / active WI books)
    if (role === 'system' && snap.worldInfoNames.length && (/world.?info|lorebook|<lore|<world|\[世界|设定集|背景资料/i.test(trimmed) || (idx > 0 && idx < total - 1))) {
      // Check if it looks like preset system prompt at index 0
      if (idx === 0) {
        return { role, text, tokens: tok, category: 'preset', sourceTag: `预设 · ${snap.presetName || '主系统提示词'}`, detail: 'System Prompt' };
      }
      return { role, text, tokens: tok, category: 'worldinfo', sourceTag: `世界书 · ${snap.worldInfoNames.slice(0, 2).join(' / ')}`, detail: '动态触发条目' };
    }
    // 8. Plugin signature fallback
    if (/<table|<memory|<status|\[状态栏\]|\[变量\]|<mvu/i.test(trimmed)) {
      return { role, text, tokens: tok, category: 'plugin', sourceTag: '插件 · 状态栏/记忆注入', detail: '内容特征识别' };
    }
    if (role === 'system') {
      return { role, text, tokens: tok, category: 'preset', sourceTag: `预设 / 系统指令`, detail: idx === total - 1 ? '末尾指令 (JB/Post)' : `系统块 #${idx + 1}` };
    }
    return {
      role, text, tokens: tok,
      category: 'history',
      sourceTag: role === 'user' ? '用户消息' : 'AI 消息',
      detail: `消息 #${idx + 1}`,
    };
  }

  function createTurnRecord(messages, meta = {}) {
    const snap = buildSourceSnapshot();
    const blocks = (Array.isArray(messages) ? messages : []).map((m, i) => classifyMessage(m, i, messages.length, snap));
    const estPromptTok = blocks.reduce((acc, b) => acc + b.tokens, 0);
    const rec = {
      id: `turn_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      timestamp: Date.now(),
      mesId: null,
      model: meta.model || '未知模型',
      endpoint: meta.endpoint || '',
      startedAt: Date.now(),
      ttftMs: null,
      totalMs: null,
      blocks,
      rawRequestJson: meta.rawRequestJson || '',
      reasoningText: '',
      replyText: '',
      rawResponseText: '',
      usage: {
        prompt_tokens: estPromptTok,
        reasoning_tokens: 0,
        completion_tokens: 0,
        cached_tokens: 0,
        total_tokens: estPromptTok,
        estimated: true,
      },
    };
    historyRecords.unshift(rec);
    if (historyRecords.length > maxRecords) historyRecords.length = maxRecords;
    pendingTurn = rec;
    return rec;
  }

  function parseChunkObject(obj, rec) {
    if (!obj || typeof obj !== 'object') return;
    // OpenAI / DeepSeek / OpenRouter / Gemini OpenAI-compat streaming delta
    const choices = obj.choices;
    if (Array.isArray(choices) && choices.length) {
      const c = choices[0];
      const delta = c.delta || c.message || {};
      const rChunk = delta.reasoning_content || delta.reasoning || delta.thinking || '';
      if (typeof rChunk === 'string' && rChunk) rec.reasoningText += rChunk;
      const tChunk = delta.content;
      if (typeof tChunk === 'string' && tChunk) rec.replyText += tChunk;
      else if (Array.isArray(tChunk)) {
        for (const p of tChunk) {
          if (p && (p.type === 'thinking' || p.thought)) rec.reasoningText += (p.thinking || p.text || '');
          else if (p && p.text) rec.replyText += p.text;
        }
      }
    }
    // Claude Messages API
    if (obj.type === 'content_block_delta' && obj.delta) {
      if (obj.delta.type === 'thinking_delta') rec.reasoningText += (obj.delta.thinking || '');
      else if (obj.delta.type === 'text_delta') rec.replyText += (obj.delta.text || '');
    }
    if (Array.isArray(obj.content)) {
      for (const blk of obj.content) {
        if (blk && blk.type === 'thinking') rec.reasoningText += (blk.thinking || '');
        else if (blk && blk.type === 'text') rec.replyText += (blk.text || '');
      }
    }
    // Gemini Native candidates
    if (Array.isArray(obj.candidates) && obj.candidates[0]?.content?.parts) {
      for (const part of obj.candidates[0].content.parts) {
        if (!part || !part.text) continue;
        if (part.thought === true) rec.reasoningText += part.text;
        else rec.replyText += part.text;
      }
    }
    // Usage metadata
    const u = obj.usage || obj.usageMetadata;
    if (u && typeof u === 'object') {
      const pTok = u.prompt_tokens ?? u.input_tokens ?? u.promptTokenCount;
      const cTok = u.completion_tokens ?? u.output_tokens ?? u.candidatesTokenCount;
      const rTok = u.completion_tokens_details?.reasoning_tokens ?? u.reasoning_tokens ?? u.thoughtsTokenCount ?? u.thoughts_token_count;
      const cacheTok = u.prompt_tokens_details?.cached_tokens ?? u.cachedContentTokenCount ?? u.cache_read_input_tokens ?? 0;
      const tTok = u.total_tokens ?? u.totalTokenCount;
      if (typeof pTok === 'number') rec.usage.prompt_tokens = pTok;
      if (typeof cTok === 'number') rec.usage.completion_tokens = cTok;
      if (typeof rTok === 'number') rec.usage.reasoning_tokens = rTok;
      if (typeof cacheTok === 'number') rec.usage.cached_tokens = cacheTok;
      if (typeof tTok === 'number') rec.usage.total_tokens = tTok;
      else if (typeof pTok === 'number' && typeof cTok === 'number') {
        rec.usage.total_tokens = pTok + cTok + (typeof rTok === 'number' && cTok < rTok ? rTok : 0);
      }
      rec.usage.estimated = false;
    }
  }

  function finalizeTurnRecord(rec) {
    if (!rec) return;
    if (rec.totalMs == null) rec.totalMs = Math.max(0, Date.now() - rec.startedAt);
    // Also split inline <think>...</think> or <thinking>...</thinking> if reasoningText was empty
    if (!rec.reasoningText && rec.replyText) {
      const m = rec.replyText.match(/<(think|thinking|thought)>([\s\S]*?)<\/\1>/i);
      if (m) {
        rec.reasoningText = m[2].trim();
      }
    }
    if (rec.usage.estimated) {
      const rTok = estimateTokens(rec.reasoningText);
      const cTok = estimateTokens(rec.replyText);
      rec.usage.reasoning_tokens = rTok;
      rec.usage.completion_tokens = cTok;
      rec.usage.total_tokens = rec.usage.prompt_tokens + rTok + cTok;
    } else if (!rec.usage.reasoning_tokens && rec.reasoningText) {
      rec.usage.reasoning_tokens = estimateTokens(rec.reasoningText);
    }
    emitUpdate();
  }

  // Non-destructive fetch wrapper to capture exact request + full raw SSE/JSON response
  function installFetchHook() {
    if (P.__lensFetchHooked || typeof P.fetch !== 'function') return;
    origFetch = P.fetch;
    P.__lensFetchHooked = true;
    const handleGenFetch = async (url, input, init, rawArgs) => {
      let rec = null;
      if (!dead && init && typeof init.body === 'string') {
        try {
          const parsed = JSON.parse(init.body);
          if (Array.isArray(parsed.messages)) {
            rec = createTurnRecord(parsed.messages, {
              model: parsed.model || parsed.custom_model_id || parsed.chat_completion_source || 'API 模型',
              endpoint: url,
              rawRequestJson: JSON.stringify(parsed, null, 2).slice(0, MAX_RAW_CHARS),
            });
          } else if (typeof parsed.prompt === 'string') {
            rec = createTurnRecord([{ role: 'system', content: parsed.prompt }], {
              model: parsed.model || 'Text Completion',
              endpoint: url,
              rawRequestJson: JSON.stringify(parsed, null, 2).slice(0, MAX_RAW_CHARS),
            });
          }
        } catch (_) {}
      }

      const resp = await origFetch.apply(P, rawArgs);
      if (!rec || !resp || typeof resp.clone !== 'function') return resp;

      // Tap cloned response asynchronously without slowing down ST streaming
      try {
        const cloned = resp.clone();
        const ct = (cloned.headers && cloned.headers.get('content-type')) || '';
        (async () => {
          try {
            if (ct.includes('text/event-stream') || cloned.body) {
              const reader = cloned.body.getReader();
              const dec = new TextDecoder('utf-8');
              let sseBuf = '';
              let rawAcc = '';
              while (true) {
                const { done, value } = await reader.read();
                if (done) break;
                if (rec.ttftMs === null) rec.ttftMs = Date.now() - rec.startedAt;
                const chunk = dec.decode(value, { stream: true });
                rawAcc += chunk;
                sseBuf += chunk;
                const lines = sseBuf.split(/\r?\n/);
                sseBuf = lines.pop() || '';
                for (const line of lines) {
                  const s = line.trim();
                  if (!s || s === 'data: [DONE]') continue;
                  const payload = s.startsWith('data:') ? s.slice(5).trim() : s;
                  if (payload.startsWith('{')) {
                    try { parseChunkObject(JSON.parse(payload), rec); } catch (_) {}
                  }
                }
              }
              if (sseBuf.trim().startsWith('{')) {
                try { parseChunkObject(JSON.parse(sseBuf.trim()), rec); } catch (_) {}
              }
              rec.rawResponseText = rawAcc.slice(0, MAX_RAW_CHARS);
              finalizeTurnRecord(rec);
            } else {
              const text = await cloned.text();
              rec.ttftMs = Date.now() - rec.startedAt;
              rec.rawResponseText = text.slice(0, MAX_RAW_CHARS);
              try { parseChunkObject(JSON.parse(text), rec); } catch (_) {}
              finalizeTurnRecord(rec);
            }
          } catch (_) {
            finalizeTurnRecord(rec);
          }
        })();
      } catch (_) {}

      return resp;
    };
    P.fetch = function lensWrappedFetch(input, init) {
      if (dead) return origFetch.apply(P, arguments);
      const url = typeof input === 'string' ? input : (input && input.url) || '';
      if (!url || (!/\/api\/backends\/(chat-completions|text-completions)\/generate/i.test(url) && !/\/generate\b/i.test(url))) {
        return origFetch.apply(P, arguments);
      }
      return handleGenFetch(url, input, init, arguments);
    };
  }

  // Also hook ST events for reliability and mesId binding
  const ctx = getSTContext();
  const boundEvents = [];
  if (ctx && ctx.eventSource && ctx.eventTypes) {
    const onPromptReady = (eventData) => {
      if (dead || !eventData || !Array.isArray(eventData.chat)) return;
      // Avoid duplicating if fetch already created one within 500ms
      if (pendingTurn && Date.now() - pendingTurn.startedAt < 500 && pendingTurn.blocks.length === eventData.chat.length) return;
      createTurnRecord(eventData.chat, {
        model: eventData.model || 'Chat Completion',
        endpoint: 'CHAT_COMPLETION_PROMPT_READY',
        rawRequestJson: JSON.stringify(eventData.chat, null, 2).slice(0, MAX_RAW_CHARS),
      });
    };
    const onMesReceived = (mesId) => {
      if (dead) return;
      const target = pendingTurn || historyRecords[0];
      if (!target) return;
      if (typeof mesId === 'number') target.mesId = mesId;
      else if (ctx && Array.isArray(ctx.chat)) target.mesId = ctx.chat.length - 1;
      // Backfill reasoning/mes from ST chat object if proxy didn't stream JSON cleanly
      const m = (ctx && Array.isArray(ctx.chat) && target.mesId != null) ? ctx.chat[target.mesId] : null;
      if (m) {
        if (!target.replyText && typeof m.mes === 'string') target.replyText = m.mes;
        if (!target.reasoningText && m.extra && typeof m.extra.reasoning === 'string') target.reasoningText = m.extra.reasoning;
        finalizeTurnRecord(target);
      }
    };
    const bindEv = (name, fn) => {
      const ev = ctx.eventTypes[name];
      if (ev) { ctx.eventSource.on(ev, fn); boundEvents.push([ev, fn]); }
    };
    bindEv('CHAT_COMPLETION_PROMPT_READY', onPromptReady);
    bindEv('MESSAGE_RECEIVED', onMesReceived);
  }

  installFetchHook();

  function getRecordForState(state = {}) {
    if (state && typeof state.mesId === 'number' && state.mesId >= 0) {
      const found = historyRecords.find((r) => r.mesId === state.mesId);
      if (found) return found;
    }
    return historyRecords[0] || null;
  }

  function renderPanel(container, state = {}) {
    let subTab = state.subTab === 'response' ? 'response' : 'prompt';
    let selectedTurnId = (getRecordForState(state) || {}).id || '';
    let searchKw = '';
    let catFilter = 'all';
    let onlyHits = false;
    let showRawJson = false;

    const CATS = [
      { id: 'all', name: '全部' },
      { id: 'preset', name: '预设' },
      { id: 'character', name: '角色卡' },
      { id: 'worldinfo', name: '世界书' },
      { id: 'plugin', name: '插件' },
      { id: 'persona', name: '人设' },
      { id: 'an', name: '作者注释' },
      { id: 'history', name: '历史' },
    ];

    const paint = () => {
      const rec = historyRecords.find((r) => r.id === selectedTurnId) || historyRecords[0] || null;
      if (rec) selectedTurnId = rec.id;

      // Also check current message directly from ST chat if no live turn captured yet
      const ctxNow = getSTContext();
      const fallbackMes = (!rec && ctxNow && Array.isArray(ctxNow.chat) && ctxNow.chat.length)
        ? ctxNow.chat[typeof state.mesId === 'number' && ctxNow.chat[state.mesId] ? state.mesId : ctxNow.chat.length - 1]
        : null;

      let bodyHtml = '';
      if (!rec) {
        bodyHtml = `
          <div class="ws-card">
            <div style="font-weight:600;color:#fff;margin-bottom:6px;">尚未捕获到本轮请求数据</div>
            <div style="font-size:12px;color:var(--lens-muted);line-height:1.6;">
              在聊天页发送一条消息或点一次「↻ 重说」，透镜就会自动记录完整的发送提示词、各来源插件归属、原生思维链与全部 Token 消耗。
            </div>
            ${fallbackMes ? `
              <div style="margin-top:10px;padding-top:10px;border-top:1px dashed var(--lens-edge);">
                <div class="ws-sub" style="margin-bottom:4px;">当前楼层酒馆存档原文预览（不受正则隐藏影响）：</div>
                ${fallbackMes.extra?.reasoning ? `<div class="ws-code" style="margin-bottom:6px;border-left:2px solid var(--lens-accent-hi);">${escHtml(fallbackMes.extra.reasoning)}</div>` : ''}
                <div class="ws-code">${escHtml(fallbackMes.mes || '（空）')}</div>
              </div>
            ` : ''}
          </div>
        `;
      } else if (subTab === 'prompt') {
        const kw = searchKw.trim();
        let totalHits = 0;
        const renderedBlocks = [];
        for (let i = 0; i < rec.blocks.length; i++) {
          const b = rec.blocks[i];
          if (catFilter !== 'all' && b.category !== catFilter) continue;
          const hl = highlightText(b.text, kw);
          totalHits += hl.hits;
          if (kw && onlyHits && hl.hits === 0) continue;
          renderedBlocks.push({ b, i, hl });
        }

        bodyHtml = `
          <div class="ws-row-gap">
            <input class="ws-inp" id="pi-search" type="text" placeholder="搜索提示词关键词（自动高亮并统计命中）…" value="${escHtml(searchKw)}">
            ${kw ? `<button type="button" class="ws-btn ${onlyHits ? 'primary' : ''}" id="pi-only-hits" style="flex-shrink:0;">仅看命中</button>` : ''}
          </div>
          ${kw ? `<div class="ws-tip">关键词「<strong>${escHtml(kw)}</strong>」共命中 <strong>${totalHits}</strong> 处（${renderedBlocks.length} 个区块）</div>` : ''}
          <div class="ws-chip-row">
            ${CATS.map((c) => {
              const cnt = c.id === 'all' ? rec.blocks.length : rec.blocks.filter((x) => x.category === c.id).length;
              if (c.id !== 'all' && cnt === 0) return '';
              return `<button type="button" class="ws-chip ${catFilter === c.id ? 'active' : ''}" data-cat="${c.id}">${c.name} (${cnt})</button>`;
            }).join('')}
          </div>
          <div class="ws-row-gap" style="justify-content:space-between;align-items:center;">
            <span class="ws-sub">模型: ${escHtml(rec.model)} · 共 ${rec.blocks.length} 块 · 约 ${rec.usage.prompt_tokens} tok</span>
            <button type="button" class="ws-mini-pill" id="pi-copy-prompt">复制全部提示词</button>
          </div>
          <div class="ws-stack">
            ${renderedBlocks.length ? renderedBlocks.map(({ b, i, hl }) => `
              <div class="ws-prompt-blk cat-${b.category}">
                <div class="ws-pblk-head">
                  <span class="ws-src-badge cat-${b.category}">${escHtml(b.sourceTag)}</span>
                  <span class="ws-sub">${escHtml(b.role)} · ${escHtml(b.detail)} · ${b.tokens} tok${hl.hits ? ` · 命中 ${hl.hits}` : ''}</span>
                </div>
                <div class="ws-pblk-body">${hl.html}</div>
              </div>
            `).join('') : '<div class="ws-empty">当前筛选条件下没有匹配的提示词区块</div>'}
          </div>
        `;
      } else {
        const u = rec.usage;
        const speedInfo = [
          rec.ttftMs != null ? `首字 ${(rec.ttftMs / 1000).toFixed(2)}s` : '',
          rec.totalMs != null ? `总耗时 ${(rec.totalMs / 1000).toFixed(2)}s` : '',
          u.cached_tokens ? `缓存命中 ${u.cached_tokens} tok` : '',
        ].filter(Boolean).join(' · ');

        bodyHtml = `
          <div class="ws-tok-grid">
            <div class="ws-tok-box"><div class="ws-tok-k">输入 Prompt</div><div class="ws-tok-v">${u.prompt_tokens}</div></div>
            <div class="ws-tok-box"><div class="ws-tok-k">原生思维链 CoT</div><div class="ws-tok-v" style="color:#c4b0ff;">${u.reasoning_tokens}</div></div>
            <div class="ws-tok-box"><div class="ws-tok-k">正文回复</div><div class="ws-tok-v" style="color:#86efac;">${u.completion_tokens}</div></div>
            <div class="ws-tok-box"><div class="ws-tok-k">总计 Token${u.estimated ? ' (估)' : ''}</div><div class="ws-tok-v">${u.total_tokens}</div></div>
          </div>
          ${speedInfo ? `<div class="ws-sub" style="text-align:center;">${escHtml(speedInfo)} · ${escHtml(rec.model)}</div>` : ''}

          <div class="ws-sec-head">
            <span>🧠 原生思维链 (Native Reasoning / CoT)</span>
            <button type="button" class="ws-mini-pill" id="pi-copy-cot">复制思维链</button>
          </div>
          <div class="ws-code" style="border-left:2.5px solid var(--lens-accent-hi);">${escHtml(rec.reasoningText || '（本轮 API 未返回独立原生思维链，或模型未开启思考模式）')}</div>

          <div class="ws-sec-head">
            <span>📄 AI 原始输出正文（未经正则修改/隐藏）</span>
            <button type="button" class="ws-mini-pill" id="pi-copy-reply">复制原文</button>
          </div>
          <div class="ws-code">${escHtml(rec.replyText || '（等待回复完成或流式数据为空）')}</div>

          <div class="ws-sec-head">
            <span>🔍 底层 API 原始响应流 (SSE / JSON)</span>
            <div style="display:flex;gap:6px;">
              <button type="button" class="ws-mini-pill" id="pi-toggle-raw">${showRawJson ? '收起' : '展开查看'}</button>
              <button type="button" class="ws-mini-pill" id="pi-copy-raw">复制原始包</button>
            </div>
          </div>
          ${showRawJson ? `<div class="ws-code" style="max-height:260px;">${escHtml(rec.rawResponseText || '（无原始流记录）')}</div>` : ''}
        `;
      }

      container.innerHTML = `
        <div class="ws-card" style="padding:8px 11px;display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
          <div style="font-size:11.5px;color:var(--lens-muted);">
            内存滚动留存 <b style="color:#fff;">${historyRecords.length}/${maxRecords}</b> 楼（刷新即释放，不占缓存）
          </div>
          <div style="display:flex;align-items:center;gap:4px;">
            ${[20, 25, 30].map((n) => `<button type="button" class="ws-mini-pill ${maxRecords === n ? 'active' : ''}" data-pi-lim="${n}">${n}楼</button>`).join('')}
            ${historyRecords.length ? '<button type="button" class="ws-mini-pill" id="pi-clear-all" style="color:#fca5a5;">清空</button>' : ''}
          </div>
        </div>
        <div class="ws-seg-2">
          <button type="button" class="ws-seg-btn ${subTab === 'prompt' ? 'active' : ''}" data-st="prompt">本轮发送提示词</button>
          <button type="button" class="ws-seg-btn ${subTab === 'response' ? 'active' : ''}" data-st="response">AI 原始回复 & Token</button>
        </div>
        ${historyRecords.length > 1 ? `
          <select class="ws-sel" id="pi-turn-sel">
            ${historyRecords.map((r, idx) => {
              const t = new Date(r.timestamp);
              const ts = `${String(t.getHours()).padStart(2, '0')}:${String(t.getMinutes()).padStart(2, '0')}:${String(t.getSeconds()).padStart(2, '0')}`;
              return `<option value="${r.id}" ${r.id === selectedTurnId ? 'selected' : ''}>#${idx + 1} [${ts}] ${r.mesId != null ? `第 ${r.mesId} 楼 · ` : ''}${r.model} (${r.usage.total_tokens} tok)</option>`;
            }).join('')}
          </select>
        ` : ''}
        ${bodyHtml}
      `;

      container.querySelectorAll('[data-pi-lim]').forEach((b) => b.addEventListener('click', () => {
        maxRecords = Number(b.getAttribute('data-pi-lim')) || 25;
        try { P.localStorage.setItem(LIMIT_STORE_KEY, String(maxRecords)); } catch (_) {}
        if (historyRecords.length > maxRecords) historyRecords.length = maxRecords;
        paint();
      }));
      const clrAll = container.querySelector('#pi-clear-all');
      if (clrAll) clrAll.addEventListener('click', () => {
        historyRecords.length = 0;
        pendingTurn = null;
        selectedTurnId = '';
        paint();
      });
      container.querySelectorAll('[data-st]').forEach((b) => b.addEventListener('click', () => { subTab = b.getAttribute('data-st'); paint(); }));
      const turnSel = container.querySelector('#pi-turn-sel');
      if (turnSel) turnSel.addEventListener('change', () => { selectedTurnId = turnSel.value; paint(); });

      const sInp = container.querySelector('#pi-search');
      if (sInp) {
        sInp.addEventListener('input', () => {
          searchKw = sInp.value;
          const pos = sInp.selectionStart;
          paint();
          const nxt = container.querySelector('#pi-search');
          if (nxt) { nxt.focus(); try { nxt.setSelectionRange(pos, pos); } catch (_) {} }
        });
      }
      const oh = container.querySelector('#pi-only-hits');
      if (oh) oh.addEventListener('click', () => { onlyHits = !onlyHits; paint(); });
      container.querySelectorAll('[data-cat]').forEach((b) => b.addEventListener('click', () => { catFilter = b.getAttribute('data-cat'); paint(); }));

      const cpPrompt = container.querySelector('#pi-copy-prompt');
      if (cpPrompt && rec) cpPrompt.addEventListener('click', () => copyText(rec.rawRequestJson || JSON.stringify(rec.blocks, null, 2), '已复制本轮完整提示词'));
      const cpCot = container.querySelector('#pi-copy-cot');
      if (cpCot && rec) cpCot.addEventListener('click', () => copyText(rec.reasoningText, '已复制原生思维链'));
      const cpRep = container.querySelector('#pi-copy-reply');
      if (cpRep && rec) cpRep.addEventListener('click', () => copyText(rec.replyText, '已复制 AI 原始回复'));
      const tgRaw = container.querySelector('#pi-toggle-raw');
      if (tgRaw) tgRaw.addEventListener('click', () => { showRawJson = !showRawJson; paint(); });
      const cpRaw = container.querySelector('#pi-copy-raw');
      if (cpRaw && rec) cpRaw.addEventListener('click', () => copyText(rec.rawResponseText, '已复制底层 API 原始响应'));
    };

    paint();
  }

  function getFloorSummary(mesId) {
    if (typeof mesId !== 'number' || mesId < 0) return null;
    const rec = historyRecords.find((r) => r.mesId === mesId);
    if (!rec || !rec.usage) return null;
    return {
      prompt: Number(rec.usage.prompt_tokens) || 0,
      completion: Number(rec.usage.completion_tokens) || 0,
      reasoning: Number(rec.usage.reasoning_tokens) || 0,
      total: Number(rec.usage.total_tokens) || 0,
      estimated: Boolean(rec.usage.estimated),
      totalMs: rec.totalMs != null ? Number(rec.totalMs) : null,
      ttftMs: rec.ttftMs != null ? Number(rec.ttftMs) : null,
      model: rec.model || '',
    };
  }

  let modalHost = null;
  let modalSr = null;

  function fitModalViewport() {
    if (!modalHost) return;
    const v = P.visualViewport;
    const w = Math.round((v && v.width) || P.innerWidth || 390);
    const h = Math.round((v && v.height) || P.innerHeight || 700);
    const ox = Math.round((v && v.offsetLeft) || 0);
    const oy = Math.round((v && v.offsetTop) || 0);
    modalHost.style.left = `${ox}px`;
    modalHost.style.top = `${oy}px`;
    modalHost.style.width = `${w}px`;
    modalHost.style.height = `${h}px`;
  }

  function closeModal() {
    if (modalSr) unregisterShadowRoot(modalSr);
    if (modalHost) { modalHost.remove(); modalHost = null; modalSr = null; }
  }

  function openModal(state = {}) {
    if (!modalHost) {
      modalHost = D.createElement('div');
      modalHost.id = 'lens-chat-inspector-host';
      modalHost.style.cssText = 'position:fixed!important;left:0;top:0;width:100vw;height:100dvh;z-index:2147483644!important;pointer-events:none!important;isolation:isolate!important;';
      D.body.appendChild(modalHost);
      modalSr = modalHost.attachShadow({ mode: 'open' });
      registerShadowRoot(modalSr);
    }
    fitModalViewport();
    const titleSub = typeof state.mesId === 'number' && state.mesId >= 0
      ? `第 ${state.mesId} 楼 · 本轮发送提示词、来源归属与 Token 明细`
      : '本轮发送提示词、来源插件归属、原生思维链与全量 Token';

    modalSr.innerHTML = `
      <style>${INSPECTOR_MODAL_CSS}</style>
      <div class="pi-veil" id="pi-veil">
        <section class="pi-shell" role="dialog" aria-label="提示词与 Token 透视">
          <header class="pi-head">
            <div style="min-width:0;">
              <div class="pi-title">🔍 提示词与 Token 透视</div>
              <div class="pi-sub">${escHtml(titleSub)}</div>
            </div>
            <button type="button" class="pi-x" id="pi-close" aria-label="关闭">×</button>
          </header>
          <div class="pi-scroll">
            <div class="ws-stack" id="pi-body"></div>
          </div>
        </section>
      </div>
    `;
    registerShadowRoot(modalSr);

    modalSr.querySelector('#pi-veil').addEventListener('click', (e) => {
      if (e.target && e.target.id === 'pi-veil') closeModal();
    });
    modalSr.querySelector('#pi-close').addEventListener('click', closeModal);
    renderPanel(modalSr.querySelector('#pi-body'), state || {});
  }

  const onVp = () => { if (!dead && modalHost) fitModalViewport(); };
  const onEsc = (e) => { if (e.key === 'Escape' && modalHost) closeModal(); };
  P.addEventListener('resize', onVp);
  if (P.visualViewport) {
    P.visualViewport.addEventListener('resize', onVp);
    P.visualViewport.addEventListener('scroll', onVp);
  }
  D.addEventListener('keydown', onEsc);

  function destroy() {
    dead = true;
    closeModal();
    P.removeEventListener('resize', onVp);
    if (P.visualViewport) {
      P.visualViewport.removeEventListener('resize', onVp);
      P.visualViewport.removeEventListener('scroll', onVp);
    }
    D.removeEventListener('keydown', onEsc);
    if (ctx && ctx.eventSource) {
      boundEvents.forEach(([ev, fn]) => { try { ctx.eventSource.removeListener(ev, fn); } catch (_) {} });
    }
  }

  const subscribe = (fn) => {
    listeners.add(fn);
    return () => listeners.delete(fn);
  };

  return { destroy, renderPanel, openModal, closeModal, getFloorSummary, subscribe, getHistory: () => historyRecords };
}
