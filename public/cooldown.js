// 静山寺 · 冷却的本地提示（以服务器为准，本地只是提示；纯函数，测试直接用）
// 每笔记下冷却从什么时候开始算（start）：自己送出动作时是那一刻；服务器回 no{cooldown, wait} 时，推回"服务器认为的开始"= 现在 + wait − 当时的冷却。
// 后台改了冷却（#139，收到 cfg）就照"开始 + 新的冷却"重算：缩短了马上放开（到了就清掉，让服务器决定），延长了照新的锁住（#155 ChatGPT P2）。
export function setCool(cd, a, start, ms, now) { cd[a] = { start, until: start + ms, dur: Math.max(1, start + ms - now) }; }
export const coolLeft = (cd, a, now) => Math.max(0, (cd[a]?.until || 0) - now);
// oldCfg / newCfg：画面用的设定（{ 'bell.cooldown': 毫秒, ... }）；def(a)：设定里没有时用规则表的冷却
export function recool(cd, oldCfg, newCfg, now, def) {
  for (const a of Object.keys(cd)) {
    const k = `${a}.cooldown`, was = oldCfg?.[k] ?? def(a), next = newCfg?.[k] ?? def(a);
    if (was === next || !cd[a] || cd[a].until <= now) continue;
    const until = cd[a].start + next;
    if (until <= now) cd[a].until = 0; else { cd[a].until = until; cd[a].dur = Math.max(cd[a].dur, until - now); }
  }
  return cd;
}
