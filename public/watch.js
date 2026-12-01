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
