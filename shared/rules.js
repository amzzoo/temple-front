// 静山寺 · 唯一的规则表
// 服务器、浏览器（演示模式）、测试都读这一个文件。改规则只改这里。

import { buildWorld } from './world.js';
import { buildBamboo, BAMBOO_ID } from './bamboo.js';

// 发送队列（server/outbox.js）：别人的事件最多晚这么久才发出（每个连接每这么久最多写一次）；后台设定 flush.ms（#72）
export const FLUSH_MS = 200; // 维护者 2026-12-01（#280、#331）：100 → 200，第三十四次 regions CPU 约 −17%、合掌 p99 0.26 → 0.31 秒
export const PROTOCOL = 44;      // 协议版本：前后端不一致时，服务器会请旧页面刷新（44：寺里的僧人扫地、送东西，一轮改成 15 分钟，temple-front#146）
export const SEATS = 1000;          // 蒲团数 = 同时在寺最多人数（#73：大殿默认 1,000 个蒲团；名字表 32 × 32 装得下；上线前维护者在后台照机器调）
export const GRACE_MS = 60_000;     // 断线后保留座位和静坐状态的时间（显示为"暂离"）
export const TOLERANCE_MS = 1_000;  // 冷却判断的容差，吸收网络抖动
export const BOW_BACK_MS = 30_000;  // 被鞠躬后多久内鞠躬回去算"回礼"
// 礼拜 = 连续三拜（V34，#246 维护者决定 2026-11-28：「三拜吧，可以随时中断」）：每拜 6 秒、共 18 秒。
// 中途可以中断：礼拜中的 move 要带 interruptWorship: true，服务器照一般的移动检查，通过了才结束（PROTOCOL 35）。
export const WORSHIP_BOW_MS = 6_000;
export const WORSHIP_BOWS = 3;
// 礼拜进行了 ms 毫秒：拜到第几下（0、1、2）、这一拜里过了多少毫秒；做完了（或还没开始）回 null。
// 画面照快照 / 事件的 now − t0 算，后进来、重连的人从同一拜的同一个进度开始播（和服务器同一个时间基准）。
export function worshipBow(ms) {
  if (!(ms >= 0) || ms >= WORSHIP_BOW_MS * WORSHIP_BOWS) return null;
  const bow = Math.floor(ms / WORSHIP_BOW_MS);
  return { bow, into: ms - bow * WORSHIP_BOW_MS };
}

// ---------- 寺院地图（单位：米；x 向东，z 向山门，hall 在 z 负方向） ----------
// 可走范围 = walk 多边形之内，且不在任何 blocks 多边形里。服务器用它检查每一次移动。
// 走路过程不同步：服务器和各个画面都按 WALK_SPEED 沿直线补出来。
export const WALK_SPEED = 2.4;      // 米/秒
export const MOVE_PER_SEC = 4;      // 每人每秒最多几次移动消息（任意 1 秒内）
export const REACH_SLACK = 0.5;     // 距离检查的容差（米），吸收网络延迟
export const GO_MS = 3000;          // 传送（#414 go{map}）：每人这么久最多一次；另外照山门的入寺令牌桶（joinRate）限流
// 地图由 shared/world.js 产生（#73：参考那烂陀寺放大，院落数是后台设定 courts，默认 COURTS）
// WORLD 是 let：院落数是后台设定（courts），服务器启动时、浏览器拿到 cfg 时用 setWorld() 换成那个院落数的地图。
// 载入 WORLD 的人看到的永远是最新的（ES 模块的 live binding）；用它算出东西存起来的（room.js 的障碍外框……）要自己看 WORLD 有没有换。
export let WORLD = buildWorld();
// 换地图（#414）：浏览器到了竹林精舍就把 WORLD 换成竹林（room.js 的几何、画面的模组都读 WORLD）；服务器每张图有自己的 world，不靠这个
export function setWorld(opts = {}) { WORLD = opts.map === BAMBOO_ID ? buildBamboo() : buildWorld(opts); return WORLD; }

// ---------- 随机名字（#7：只用随机法名，不能自己取名） ----------
// 服务器给每人一个编号 n（0 ≤ n < NAME_ADJ × NAME_NOUN，在寺中不重复）。
// 各语言在 i18n.js 里有两张表 name_adj（NAME_ADJ 个）和 name_noun（NAME_NOUN 个），
// 按 adj[n % NAME_ADJ] + noun[floor(n / NAME_ADJ)] 组合。
// 中文（简、繁）、日文、韩文是两个字的法名：adj 是第一个字，noun 是第二个字（例如 慧 + 明 = 慧明，韩文 혜명）；
// 英文、泰文、越南文是自然词（形容词 + 名词）。同一个编号在各语言里对应同一组字。
// 测试会检查表的长度、不重复、不是真实佛菩萨或历史人物的名号。
export const NAME_ADJ = 32;
export const NAME_NOUN = 32;

// 三类动作：
//   offering 供奉物：占一个位置、有寿命（香、灯，以后的花、水、果）
//   gesture  动作：瞬时、没有状态（钟、礼拜、鞠躬、合掌、木鱼）
// near: 要站在 WORLD.objects 里这个物件旁边才能做（服务器检查距离）
// reach: 有目标的动作（鞠躬），离目标几米内才能做（服务器检查距离，加 REACH_SLACK 容差）
// dur:  这个人做这个动作的动画有多长（毫秒）。这段时间内，快照和 join 里的人会带上 act{a, t0, to?}，
//       后进来的人从正确的进度开始播放（例如三拜已经拜到第二下）。
// ui: 界面信息，一处定义、三处使用（动作栏、快捷键、斜杠命令）
//     icon 图标名；key 默认快捷键（访客可以在本机改）；slash 英文斜杠命令，各种语言都能用。
//     各语言自己的斜杠别名在 i18n.js 的 sl_动作名（用 | 分开）。
// 新增一种供奉物 = 在这里加一行 + 画面里画它 + i18n.js 加词条。
export const ACTIONS = {
  incense: { kind: 'offering', cooldown: 30_000, ttl: 10 * 60_000, slots: SEATS, perPerson: 1, near: 'burner', dur: 3_000, ui: { icon: 'incense', key: '1', slash: ['incense', 'offer'] } },
  bell:    { kind: 'gesture',  cooldown: 15_000, roomCooldown: 8_000, near: 'bell', dur: 2_000, ui: { icon: 'bell', key: '2', slash: ['bell', 'ring'] } },
  worship: { kind: 'gesture',  cooldown: 10_000, dur: WORSHIP_BOW_MS * WORSHIP_BOWS, ui: { icon: 'worship', key: '3', slash: ['worship', 'prostrate'] } },   // 三拜（18 秒，可中断；冷却从起拜算）
  gassho:  { kind: 'gesture',  cooldown: 3_000, dur: 2_500, ui: { icon: 'gassho', key: '4', slash: ['gassho', 'palms'] } },   // 合掌
  muyu:    { kind: 'gesture',  cooldown: 5_000, dur: 4_000, ui: { icon: 'muyu', key: '5', slash: ['muyu', 'woodenfish'] } }, // 敲木鱼（一次是一小段）
  bow:     { kind: 'gesture',  cooldown: 4_000, target: true, pairCooldown: 60_000, reach: 4, dur: 1_900, ui: { icon: 'bow', key: '6', slash: ['bow'] } }, // reach：离对方几米内才能鞠躬
  lamp:    { kind: 'offering', cooldown: 60_000, ttl: 60 * 60_000, slots: 60, perPerson: 1, near: 'lampstand', dur: 2_500, ui: { icon: 'lamp', key: '8', slash: ['lamp', 'light'] } },
};
// 静坐是"状态"（state.sitting），不是动作，但也要有快捷键和斜杠命令
export const UI_ONLY = {
  sit: { ui: { icon: 'sit', key: '9', slash: ['sit', 'meditate'] } },
};

// 兴趣范围：每人只收到离自己最近 k 人的移动、状态和个人动作（钟声、供奉物、人数照常发给所有人）
//   排进前 k 名就加入，掉出前 exit 名才移除（迟滞）；每 everyMs 毫秒重算一次；网格每格 cell 米；
//   有人向你鞠躬时，pinMs 毫秒内让你看得到他。k / exit 是排名的迟滞，不是人数上限：
//   名单的硬上限是 max（含鞠躬固定的人）；满了就不再固定，鞠躬照样送到你，只是名单上没有对方。
//   服务器可以用环境变量 NEAR_K / NEAR_K_EXIT / NEAR_MAX / INTEREST_MS 调整。
// core / stayX / stayM：粘性迟滞（#72，server/interest.js 开头）：最近 core 人一定看得到；已经看得到的人，
// 离你不超过 max(stayX × 第 k 名的距离, 第 k 名 + stayM 米) 就留着
// doorM：殿、讲堂的门里门外几米内的人互相看得到（区域化，#75）
// 名单外两层（#137）：far 远处排到第几名（0 = 关掉），每 farMs 重算、发一次位置；更远的人按距离稳定抽样（dist1M 米内 dist1Pct%、
//   dist2M 米内 dist2Pct%、再远 dist3Pct%，最多 distMax 人），每 distMs 重算、发一次位置。都只发位置和状态，不发动作；都是后台设定 near.*
// 默认值照 #72 参数实验（docs/loadtest.md 第十三次）：重算 1 秒（单独对照：单核 CPU 82 → 65%）、更远最多 40 人（远处人群已经数到所有人）
export const NEAR = { k: 60, exit: 70, max: 80, everyMs: 1000, cell: 2, pinMs: 10_000, core: 12, stayX: 2, stayM: 3, doorM: 3,
  far: 120, farMs: 3000, distMs: 10_000, dist1M: 50, dist1Pct: 30, dist2M: 100, dist2Pct: 10, dist3Pct: 0, distMax: 40 }; // 3,000 人时三层多用约 22 MB × 2（主线程、worker 各一份），200 / 150 要多约 100 MB，会超过 300 MB 的限制；最后照 #72 调参数定

// 每个连接的消息总量上限（令牌桶）：超出就断开，防止广播风暴
export const MSG_RATE = 5;          // 每秒补充
export const MSG_BURST = 20;        // 最多攒这么多

// 入场限流（#116，ARCHITECTURE 8.3）：每秒最多放几个人入寺（后台设定 joinRate），其余在山门外按顺序排队
export const JOIN_RATE = 100;
// 观礼（#116、#12，ARCHITECTURE 8.3）：寺里满了，访客可以选"观礼"进来：没有自己的小人、不算人数。
// 看得到山门（WORLD.spawn）附近最近的 n 个真实的人（只有位置和状态，像名单外的远处），每 ms 重算一次，所有观礼的人共用一份
export const WATCH = { n: 120, ms: 2000, holdMs: 20_000, httpMs: 5000, max: 2000, leaseMs: 30_000, queueMax: 100_000 }; // holdMs：轮到观礼的人入寺时，座位替他留多久（#116 维护者决定 A：先来先得）
// 远处人群概况（#116 第 3 项）：殿、讲堂以外的真人按 cell 米的格子数，每 ms 毫秒发一次有变化的格子（后台设定 crowd.ms / crowd.cell，0 = 关掉）
// 远处人群 10 秒（#72 第十三次：人人都在走时 2 秒一次每人多 2.1 KB/s，10 秒多 0.5 KB/s；维护者：延迟十几秒也可以，性能优先）
export const CROWD = { ms: 10_000, cell: 2 };
