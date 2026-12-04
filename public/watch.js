// 静山寺 · 观礼（#116）的连线语义（纯函数，测试直接用）
// want：这个页面"还没真的入寺，连上时要观礼"。只有收到真的入寺快照（不是观礼快照）才清掉：
//   按"入寺"只是请求，可能排队、可能空位被别人先占了（no:hello full），这时断线重连照样观礼（#148 ChatGPT P2）。
export const watchState = () => ({ want: false });
export function watchOn(s, e, m = {}) {
  if (e === 'choose') s.want = true;                      // 满座横幅上按了"观礼"
  else if (e === 'snapshot' && !m.watch) s.want = false;  // 真的入寺了
  return s;                                               // 'enter'（按了入寺）、'no-hello'（还是满的）、'queue'：都不变
}
// 连上（含断线重连）时送的 hello
export const helloOf = (s, v, token) => (s.want ? { t: 'hello', v, token, watch: true } : { t: 'hello', v, token });
// 观礼中按"入寺"：同一条连线送一般的 hello
export const enterOf = (v, token) => ({ t: 'hello', v, token });
// 方案 A 第三段（#326）：观礼的人不再一连上就进候补，按了「排队入寺」才送 {t:'wait'}、「取消候补」送 {t:'unwait'}。
// 服务器回的 wq 是哪一种：
//   go：有空位又没人在等，马上照一般的 hello 入寺
//   turn：轮到了（hold 毫秒内替你留座位）；queued：候补第 pos 位
//   timeout：轮到了没来，已退出候补（照样观礼、按钮再出现）；busy / full：同一个网络排太多 / 候补满了，没排进去；left：不在候补里（取消了）
export function wqKind(m) {
  if (!m || typeof m !== 'object') return 'left';
  if (m.go) return 'go';
  if ((m.pos | 0) > 0) return m.hold > 0 ? 'turn' : 'queued';
  if (m.reason === 'timeout' || m.reason === 'busy' || m.reason === 'full') return m.reason;
  return 'left';
}
export const waitMsg = () => ({ t: 'wait' });
export const unwaitMsg = () => ({ t: 'unwait' });

// ---------- 测试 / 维护标识（amzzoo/temple#579，PROTOCOL 40，窗口1 Fable 7409940674 第 5 点）----------
// 放在这个已有的档里：私有侧的路由表（server/static-routes.js）不用改。
// - 票：后台签的一次性短期票。开发脚本用 addInitScript 写进 sessionStorage；维护者开 https://jingshan.org/#badge=<票>，
//   # 后面不送服务器、不进 Nginx 日志，这里读到就移进 sessionStorage，再用 history.replaceState 从网址去掉。
// - hello 带上（观礼的 hello 不带：服务器也不兑换），送出去就删掉。票对不对只有服务器知道，这里不判断、不提示。
// - 名牌：服务器给的 p.tg（1 测试、2 维护）才显示；客户端没有任何办法改它。没有 tg 的人完全照旧。
export const BADGE_KEY = 'js_badge';
const OK = /^[A-Za-z0-9_-]{1,64}$/; // 服务器收 64 字以内的字串（server/main.js）；票本身是 base64url
let mem = null; // sessionStorage 不能用（隐私模式等）时只记在这一页

const hashOf = (loc) => new URLSearchParams(String(loc.hash || '').replace(/^#/, ''));

// 网址的 #badge=<票> 移进 sessionStorage，网址上去掉它（# 上别的东西留着，例如 reload-mark 的 courts）
export function adoptHashBadge(loc, hist, store) {
  const h = hashOf(loc), v = h.get('badge');
  if (v === null) return false;
  h.delete('badge');
  if (OK.test(v)) { try { store.setItem(BADGE_KEY, v); } catch { mem = v; } }
  const rest = h.toString();
  try { hist.replaceState(hist.state, '', loc.pathname + loc.search + (rest ? '#' + rest : '')); } catch { loc.hash = rest; }
  return true;
}

export function peekBadge(store) {
  let v = null;
  try { v = store.getItem(BADGE_KEY); } catch { /* 存储关掉了 */ }
  if (v === null) v = mem;
  return v !== null && OK.test(v) ? v : null;
}

export function dropBadge(store) {
  mem = null;
  try { store.removeItem(BADGE_KEY); } catch { /* 存储关掉了 */ }
}

// 要送的 hello 带上票：只有入寺的 hello（不是观礼）；其他消息原样
export const helloWithBadge = (m, ticket) => (ticket && m && m.t === 'hello' && !m.watch ? { ...m, badge: ticket } : m);
// 真要送的消息：[消息, 带了的票]。送出去以后照带了的票 dropBadge。两个地方送 hello：连上时（conn 的 onOpen，大多数）、观礼中轮到入寺（send）
export function helloToSend(m, store) { const tk = m && m.t === 'hello' && !m.watch ? peekBadge(store) : null; return [helloWithBadge(m, tk), tk]; }

// 名牌旁的小字：服务器给的 tg → 翻译的键；普通访客 null
export const badgeKey = (p) => (p && p.tg === 1 ? 'badge_test' : p && p.tg === 2 ? 'badge_maint' : null);
