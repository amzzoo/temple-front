// 静山寺 · 斜杠命令和快捷键（纯函数：浏览器和测试共用）
// 命令输入框只接受 / 开头的动作命令。这里没有聊天：不是命令就拒绝，什么都不发送。
import { ACTIONS, UI_ONLY } from './shared/rules.js';
import { I18N } from './i18n.js';

// 有界面信息的动作（含静坐）：名字 → ui
export const COMMANDS = Object.fromEntries(
  [...Object.entries(ACTIONS), ...Object.entries(UI_ONLY)].filter(([, r]) => r.ui).map(([a, r]) => [a, r.ui]),
);
// 不是动作的命令：help 列出命令，key 改快捷键
const META = { help: ['help', 'commands'], key: ['key', 'keys'] };

const norm = (s) => String(s).normalize('NFKC').trim().toLowerCase().replace(/\s+/g, ' ');

// 这种语言里某个命令的所有别名：英文 slash + 这种语言的 sl_名字（| 分开）
export function aliases(lang, name) {
  const own = (I18N[lang]?.['sl_' + name] || '').split('|');
  const en = META[name] || COMMANDS[name]?.slash || [];
  return [...new Set([...own, ...en].map(norm).filter(Boolean))];
}

function find(lang, text, names) {
  for (const n of names) if (aliases(lang, n).includes(text)) return n;
  return null;
}

// 解析输入框里的一行。返回：
//   { a: 动作名 } | { a: 'help' } | { a: 'key', target: 动作名, key: 'x' }
//   { error: 'chat' }（不是 / 开头：这里不能聊天）| { error: 'unknown', c } | { error: 'badkey', c }
export function parseCommand(text, lang) {
  const s = norm(text);
  if (!s.startsWith('/')) return { error: 'chat' };
  const body = s.slice(1).trim();
  const hit = find(lang, body, [...Object.keys(COMMANDS), 'help']);
  if (hit) return { a: hit };
  // /key 鞠躬 6：最后一段是按键，中间是动作（越南文等别名里可能有空格）
  for (const k of aliases(lang, 'key')) {
    if (!body.startsWith(k + ' ')) continue;
    const rest = body.slice(k.length + 1), i = rest.lastIndexOf(' ');
    if (i < 0) return { error: 'badkey', c: rest };
    const target = find(lang, rest.slice(0, i).trim(), Object.keys(COMMANDS)), key = rest.slice(i + 1);
    if (!target) return { error: 'unknown', c: rest.slice(0, i).trim().slice(0, 20) };
    if (!validKey(key)) return { error: 'badkey', c: key.slice(0, 4) };
    return { a: 'key', target, key };
  }
  return { error: 'unknown', c: body.slice(0, 20) };
}

// 能当快捷键的：一个字母或数字（不能用 / 和 Enter、Tab、Esc 这些已经有用途的键）。
// W / A / S / D 是保留键，用来走路（#27 维护者决定：选项 2），/key 不接受；以前存过的也不用。
export const MOVE_KEYS = ['w', 'a', 's', 'd'];
export const validKey = (k) => /^[0-9a-z]$/.test(k) && !MOVE_KEYS.includes(k);

export const DEFAULT_KEYS = Object.fromEntries(Object.entries(COMMANDS).map(([a, u]) => [a, u.key]));

// 访客自定义的快捷键（存在本机）合并默认值；同一个键只能给一个动作，后设的优先
export function keyMap(custom = {}) {
  const map = { ...DEFAULT_KEYS };
  for (const [a, k] of Object.entries(custom || {})) {
    if (!Object.prototype.hasOwnProperty.call(COMMANDS, a) || !validKey(k)) continue;
    for (const b of Object.keys(map)) if (map[b] === k) map[b] = '';
    map[a] = k;
  }
  return map;
}
// /key 动作 键：返回新的自定义表（要存起来的）。别的动作自定义了同一个键，就把它的自定义删掉（恢复它的默认键），
// 所以存下来的表里一个键只属于一个动作，不靠属性顺序决定谁赢。
export function setKey(custom, a, k) {
  const out = {};
  for (const [b, v] of Object.entries(custom || {})) if (b !== a && v !== k) out[b] = v;
  out[a] = k;
  return out;
}
// 只处理一次明确的按键：长按的自动重复、输入法组合中（中文、日文…）的按键都不算
export const singlePress = (e) => !e.repeat && !e.isComposing && e.keyCode !== 229;
// 按下的键 → 动作名
export function actionForKey(map, key) {
  const k = norm(key);
  for (const [a, v] of Object.entries(map)) if (v && v === k) return a;
  return null;
}
