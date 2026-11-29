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
