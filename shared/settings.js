// 静山寺 · 后台设定表（#20）
// 每个设定一行：名字、类型、默认值、范围、说明。后台页照这张表自动生成表单，加设定 = 加一行。
// 只存改过的值（DATA_DIR/settings.json），没改的用这里的默认值。
// live: true 的存了马上生效、不用重启（#139：兴趣范围、限流、动作的数字）；其余的（座位、院落、讲经排播）存了要重启。
// browser: true 的设定，画面也要用同一个值：服务器放进快照的 cfg 发给浏览器。
// 纯函数，不碰文件和网络；服务器、后台页、测试都用这一份。
import { SEATS, ACTIONS, NEAR, JOIN_RATE, WATCH, CROWD, FLUSH_MS } from './rules.js';
import { COURTS } from './world.js';

// 维护者决定（#43）：不设人为的上限，只做基本检查（是数字、整数、大于 0 或至少 0、设定之间的关系），配置时自己小心。
// min：最小值；above: true 表示要"大于" min（不能等于）。冷却可以是 0（不用等）。
const row = (key, type, def, min, label, extra = {}) => ({ key, type, def, min, label, ...extra });
const NAME = { incense: '上香', bell: '敲钟', worship: '礼拜', gassho: '合掌', muyu: '木鱼', bow: '鞠躬', lamp: '点灯' }; // 后台页显示用

export const SETTINGS = [
  // ---------- 人数 ----------
  row('seats', 'int', SEATS, 1, '同时在寺最多人数（蒲团数）', { group: '人数', unit: '人', browser: true,
    note: '改小时已经在寺里的人留着，离开后不再补人；超过 1,024 人时随机名字会重复；人多会多花流量' }),
  row('maxPerIp', 'int', 10, 1, '同一个 IP 最多几个连线', { group: '人数', unit: '个', live: true }),
  row('listen.backlog', 'int', 4096, 1, '还没接手的新连线最多排几个（listen 队列）', { group: '人数', unit: '个',
    note: '很多人同一刻连进来（重启后大家重连、观礼的人一起拿候补）而服务器正忙时，排不下的连线会被系统丢掉（#200 第二十四、二十五次：511 时每组丢 2 万次、4096 时 0 次）。Node 的默认是 511；Linux 另外受 net.core.somaxconn 限制。安装脚本把 somaxconn、Nginx 的队列和这里（环境变量 LISTEN_BACKLOG）设成同一个值（默认 16384，#227）；后台改了以这里为准；要重启' }),
  row('closeMs', 'int', 5000, 1, '请连线离开（拒绝、满了、重启）后，最多等对方回应几毫秒，不回就直接断', { group: '人数', unit: '毫秒', live: true,
    note: '正常的浏览器马上回应，不受影响；不回应的连线（异常或恶意）照这个时间释放，不占着连线。ws 的预设是 30 秒（#200）。改了从新的连线开始用' }),
  // ---------- 服务器 ----------
  row('node.semiSpaceMB', 'int', 16, 0, '新生代（semi-space）多大：短命的物件先放在这里，满了才整理一次', { group: '服务器', unit: 'MB',
    note: '默认 16（维护者 2026-12-01，#280、#331：#297 CPU −4–8%、内存 +41–45 MB）；0 = 照 V8 自己按机器内存决定。调大：整理的次数少、CPU 少，内存多一点（#72 第二十二次：2,000 人 16 MB 时 CPU 141% → 119%、内存 307 → 363 MB）。V8 启动时才读，只在 systemd 服务（deploy/setup-ec2.sh）里生效；要重启' }),
  row('opstats.ms', 'int', 60_000, 0, '运营统计多久写一行（#282：人数、活动、CPU、事件次数的合计，存 30 天）', { group: '服务器', unit: '毫秒', live: true,
    note: '0 = 不记。只有人数和合计，没有 IP、token、名字、人物 id、位置。存在 DATA_DIR/opstats，每天一个文件，最多 30 天、合起来 64 MB；写不进去不影响服务（#282）' }),
  row('joinRate', 'int', JOIN_RATE, 1, '每秒最多几个人入寺（其余在山门外排队）', { group: '人数', unit: '人/秒', live: true,
    note: '人一下子涌进来（例如重启后大家同时重连）时，按顺序放进来，服务器不卡；太小大家要等很久' }),
  row('joinBurstMs', 'int', 100, 1, '山门一次最多放进来几毫秒的量（joinRate × 这个 ÷ 1000 人）', { group: '人数', unit: '毫秒', live: true,
    note: '山门每 100 毫秒照 joinRate 放人。服务器忙、计时器晚到时，晚掉的时间最多补这么多：100 = 不补，所以两个核都满时 joinRate 100 每秒实际只放 33–44 人（#270 第三十八次）；调大放得比较接近 joinRate，但量过更差：1000 时新的连线进不来、没有人收到排队位置，5,000 人冲进来有 167–245 人逾时（#270 第三十九次）' }),
  row('join.auto', 'int', 0, 0, '山门自动调慢（0 关、1 开）：服务器忙、山门外有人排队时，实际放人比 joinRate 少；闲了慢慢回到 joinRate', { max: 1, group: '人数', live: true,
    note: '影响：延迟（新来的人）高、主线程卡顿低。量过（#270 第四十七次，寺里 2,000 人、5,000 人 1 秒内来，joinRate 100，off / auto 各两组）：开了新来的人 p99 从 95–104 秒变成 136–143 秒；排队时事件循环 p99 最高值从 1.1–1.3 秒降到 0.4–0.6 秒；两边都没有人会重连。没量到好处，所以默认关。joinRate 照旧是上限；实际值和原因在负载面板「山门实际放人」' }),
  row('join.autoP99', 'num', 100, 0, '山门自动调慢：事件循环 p99 到几毫秒算忙（每个窗口放人减半；低于一半算闲，放人乘 1.5、回到 joinRate 为止）', { group: '人数', unit: '毫秒', live: true, above: true }),
  row('join.autoMin', 'int', 50, 1, '山门自动调慢：最慢每秒放几人（大于 joinRate 就照 joinRate）', { group: '人数', unit: '人/秒', live: true, note: '默认 50：第四十、四十一次量过 joinRate 50 时 5,000 人冲进来都排得到队、没有人会重连（代价是 p99 多约 40 秒）；再小大家要等很久' }),
  row('watch.n', 'int', WATCH.n, 0, '观礼的人看得到山门附近几个人（寺里满了才有观礼）', { group: '人数', unit: '人', live: true,
    note: '观礼的人没有自己的小人、不算人数；看到的都是真的人，只有位置和状态，看不到动作。0 = 只听得到钟声、看得到人数' }),
  row('watch.ms', 'int', WATCH.ms, 1, '观礼的画面多久更新一次', { group: '人数', unit: '毫秒', live: true, note: '所有观礼的人共用同一份，人再多也只算一次' }),
  row('watch.httpMs', 'int', WATCH.httpMs, 100, '普通观礼（HTTP）的共享画面多久更新一次', { group: '人数', unit: '毫秒', live: true,
    note: '所有普通观礼的人拿同一份（服务器每次只做一份）；越短越即时，流量越多：十万人、每份约 3 KB 时，5 秒约 60 MB/s（#200）' }),
  row('watch.max', 'int', WATCH.max, 0, '实时观礼（WebSocket）最多几个人；再多的人改看每 watch.httpMs 更新一次的共享画面', { group: '人数', unit: '人', live: true,
    note: '实时观礼每人一条连线、每 watch.ms 收一次山门附近的人；超过的人看 /watch.json（大家同一份，#200 第 4 部分）。0 = 都看共享画面。未测' }),
  row('watch.leaseMs', 'int', WATCH.leaseMs, 1000, '普通观礼的候补多久续一次（排在最前面 50 位的 2 秒一次）', { group: '人数', unit: '毫秒', live: true,
    note: '三个周期没续就不排了。十万人、30 秒时约每秒 3,300 个很小的请求进 Node；越长越省，但离开的人越晚从候补拿掉（#200 第 4 部分）。未测' }),
  row('watch.queueMax', 'int', WATCH.queueMax, 0, '普通观礼最多几个人排入寺的候补；再多的人照样看共享画面，只是不排', { group: '人数', unit: '人', live: true,
    note: '每个候补在服务器上约几百字节；超过时如实说排不进去（#200 第 4 部分）。未测' }),
  row('watch.holdMs', 'int', WATCH.holdMs, 1, '有空位时轮到的观礼者，座位替他留几毫秒', { group: '人数', unit: '毫秒', live: true,
    note: '观礼的人照开始观礼的先后入寺（先来先得，#116）：有空位只请排在最前面的人，这段时间里座位不给别人；没来就排到最后、请下一位' }),
  // ---------- 寺院 ----------
  row('courts', 'int', COURTS, 0, '院落数（每座一间讲堂）', { group: '寺院', unit: '座', browser: true,
    note: '院落越多寺越长；访客的页面会自动重新载入新的地图' }),
  row('avatars', 'int', 1, 1, '人物外观用几款（1 = 只用第一款；2 = 第一、二款按访客 id 各一半）', { group: '寺院', unit: '款', max: 2, live: true, browser: true,
    note: '维护者 2026-12-04（#168 7413666919）：默认只用第一款；改成 2 才下载第二款，马上生效' }),
  row('night.minutes', 'num', 5, 0, '夜晚几分钟过完（0 = 照当地时间、不缩短）', { group: '寺院', unit: '分钟', live: true, browser: true,
    note: '维护者 2026-12-16（temple-front#146）：早上到傍晚照访客当地时间，晚上快一点过去；只影响每个人自己的画面，马上生效' }),
  row('scene.mist', 'num', 1.1, 0, '雾多浓（1 = 原来；越大越浓；0 = 没有雾）', { group: '寺院', unit: '倍', live: true, browser: true,
    note: '维护者 2026-12-16（temple-front#146）。寺里每个人的画面一起变，马上生效；访客自己在「画面设定」里选的远近照样乘上去。晴天从山门看大殿，1.1 时约一半是雾，1.5 时近七成，2 时九成；下雨、起雾的天气不受影响' }),
  row('scene.lamps', 'num', 1, 0, '晚上灯光多亮（1 = 原来；2 = 两倍；0 = 灯不照亮四周）', { group: '寺院', unit: '倍', live: true, browser: true,
    note: '维护者 2026-12-16（temple-front#146）。油灯、壁灯、吊灯、供灯照出来的光一起变，马上生效；只影响画面，不影响供灯的规则' }),
  // ---------- 兴趣范围（每人只收到最近几个人的动静） ----------
  row('near.k', 'int', NEAR.k, 1, '排进前几名就看得到', { group: '兴趣范围', live: true, unit: '人' }),
  row('near.exit', 'int', NEAR.exit, 1, '掉出前几名才看不到（要 ≥ 上一项）', { group: '兴趣范围', live: true, unit: '人' }),
  row('near.max', 'int', NEAR.max, 1, '每人名单最多几人（含被鞠躬固定的人，要 ≥ 上一项）', { group: '兴趣范围', live: true, unit: '人' }),
  row('near.everyMs', 'int', NEAR.everyMs, 1, '多久重算一次名单', { group: '兴趣范围', live: true, unit: '毫秒', note: '太小会很吃 CPU' }),
  // 名单外两层（#137）：只发位置和状态，不发动作；人数照样是全寺真的人数
  row('near.far', 'int', NEAR.far, 0, '远处一圈排到第几名（0 = 关掉；不是 0 就要 ≥ 每人名单最多几人）', { group: '兴趣范围', live: true, unit: '人', note: '名单外的人也看得到，只是不即时、看不到动作' }),
  row('near.farMs', 'int', NEAR.farMs, 1, '远处一圈多久更新一次', { group: '兴趣范围', live: true, unit: '毫秒' }),
  row('near.distMs', 'int', NEAR.distMs, 1, '更远的人多久更新一次', { group: '兴趣范围', live: true, unit: '毫秒' }),
  row('near.dist1M', 'num', NEAR.dist1M, 0, '更远的人：第一段到几米', { group: '兴趣范围', live: true, unit: '米', above: true }),
  row('near.dist1Pct', 'int', NEAR.dist1Pct, 0, '更远的人：第一段抽几成', { max: 100, group: '兴趣范围', live: true, unit: '%' }),
  row('near.dist2M', 'num', NEAR.dist2M, 0, '更远的人：第二段到几米（要 ≥ 第一段）', { group: '兴趣范围', live: true, unit: '米', above: true }),
  row('near.dist2Pct', 'int', NEAR.dist2Pct, 0, '更远的人：第二段抽几成', { max: 100, group: '兴趣范围', live: true, unit: '%' }),
  row('near.dist3Pct', 'int', NEAR.dist3Pct, 0, '更远的人：再远抽几成', { max: 100, group: '兴趣范围', live: true, unit: '%' }),
  row('near.distMax', 'int', NEAR.distMax, 0, '更远的人最多画几个（0 = 关掉这一层）', { group: '兴趣范围', live: true, unit: '人', note: '抽样照每个人固定的编号，同一个人抽到了就一直是他' }),
  // 远处人群概况（#116 第 3 项）：名单外的人画成简化的人群，人数是真的、位置是大概的
  row('flush.ms', 'int', FLUSH_MS, 10, '发送队列多久写一次（别人的事件最多晚这么久）', { group: '兴趣范围', unit: '毫秒', live: true, note: '调大：每个连接写得少（系统呼叫、帧数减少），别人的动作晚一点到；回给你自己的（拒绝、确认、快照）照样马上发。省的主要是 TCP / TLS 封包：1,000 人 200 → 400 时网卡出站 0.55 → 0.47 MB/s（−14%），别人的合掌最多晚约 200 → 400 ms（第四十八次）。流量不够时再调大' }),
  // 移动方式（MOVE_MODE，#10 / #450）：0 auto（平常可以键盘走，事件循环 p99 连续几个窗口超过门槛就只能点地面走，降下来再恢复）、1 一直可以键盘走、2 只能点地面走。
  // 服务器只是照这个算出 cfg 的 move.click（1 = 现在只能点地面走）发给浏览器；限流照旧靠 MOVE_PER_SEC
  row('move.mode', 'int', 0, 0, '移动方式（0 自动、1 一直可以键盘走、2 只能点地面走）', { max: 2, group: '移动', live: true, browser: true,
    note: '自动：人多、服务器忙时暂时只能点地面走。第四十四次（#450）：一直用 WASD 的人 CPU 是点地面走的 1.6–1.7 倍、下行 2.3–2.5 倍' }),
  row('move.autoP99', 'num', 100, 0, '自动：事件循环 p99 到几毫秒算忙', { group: '移动', unit: '毫秒', live: true, above: true }),
  row('move.autoWin', 'int', 2, 1, '自动：连续几个 10 秒的窗口都忙，才改成只能点地面走', { group: '移动', unit: '个', live: true }),
  row('move.autoBackP99', 'num', 50, 0, '自动：事件循环 p99 低于几毫秒算闲（要小于「算忙」的门槛）', { group: '移动', unit: '毫秒', live: true, above: true }),
  row('move.autoBackWin', 'int', 6, 1, '自动：连续几个窗口都闲，才恢复可以键盘走', { group: '移动', unit: '个', live: true, note: '比「改成只能点」的窗口数多：不会一下忙一下闲来回切换' }),
  // 键盘走路（WASD，#450）：浏览器照这两个值送 move；服务器另外照 MOVE_PER_SEC 限流。持续操控比点地面走多送几倍 move（#450 本机粗量约 5 倍），人多时调大
  row('steer.ms', 'int', 280, 250, '键盘走路（WASD）：两次送 move 至少隔多久', { group: '移动', unit: '毫秒', live: true, browser: true, note: '调大：持续操控送的 move 少（服务器转发少、每人下行少），转向时反应慢一点；最少 250（服务器每人每秒最多 4 次）' }),
  row('steer.turnDeg', 'int', 10, 1, '键盘走路：方向转了几度以上才重送 move', { group: '移动', unit: '度', live: true, browser: true, note: '调大：转得小的时候不送，move 少；走的方向跟镜头差一点；180 以上 = 转向不重送，只在快走到尽头时送' }),
  row('count.ms', 'int', 1000, 0, '全寺人数最多多久发一次（变了才发；0 = 每变一次就发）', { group: '人数', unit: '毫秒', live: true,
    note: '很多人同时进出时，每个人都会收到很多次人数；调大：发得少，人数晚一点更新（最多晚这么久）' }),
  row('crowd.ms', 'int', CROWD.ms, 0, '远处人群多久更新一次（0 = 关掉）', { group: '兴趣范围', unit: '毫秒', live: true, note: '所有人共用同一份，只发有变化的格子；越短越即时、流量越多' }),
  row('crowd.cell', 'num', CROWD.cell, 0, '远处人群的格子多大', { group: '兴趣范围', unit: '米', above: true, live: true, note: '越大越省流量、位置越粗' }),
  // ---------- 讲经（UTC 排播，所有访客共用同一时刻） ----------
  row('lecture.enabled', 'int', 1, 0, '讲经启用（0 关闭、1 开启）', { max:1, group:'讲经', browser:true }),
  row('lecture.hourUtc', 'int', 12, 0, '每天开播小时（UTC）', { max:23, group:'讲经', browser:true, note:'北京时间减 8 小时，例如 12 UTC = 北京时间 20 点；保存后重启生效' }),
  row('lecture.minuteUtc', 'int', 0, 0, '每天开播分钟', { max:59, group:'讲经', browser:true }),
  row('lecture.mode', 'int', 0, 0, '排播方式（0 每天一次、1 当天循环）', { max:1, group:'讲经', browser:true, note:'每天到开播时间换下一集；起始日期和节目顺序在节目单中' }),
  row('lecture.dais', 'int', 1, 0, '露天说法场放什么（0 关闭、1 阿弥陀佛佛号、2 楞严咒）', { max:2, group:'讲经', browser:true, live:true, note:'#76：不再和主堂共用节目，整天循环、所有人同一进度；素材是节目单里 hall: "dais" 加 chant 的段落。选了没有素材的那种：门牌显示筹备中、不播' }),
  // ---------- 动作 ----------
  ...Object.entries(ACTIONS).flatMap(([a, r]) => [
    ...(r.cooldown ? [row(`${a}.cooldown`, 'int', r.cooldown, 0, `${NAME[a] || a}：同一人隔多久才能再做`, { group: '动作', live: true, unit: '毫秒', browser: true })] : []),
    ...(r.roomCooldown ? [row(`${a}.roomCooldown`, 'int', r.roomCooldown, 0, `${NAME[a] || a}：全寺隔多久才能再做`, { group: '动作', live: true, unit: '毫秒' })] : []),
    ...(r.ttl ? [row(`${a}.ttl`, 'int', r.ttl, 1, `${NAME[a] || a}：供上之后留多久`, { group: '动作', live: true, unit: '毫秒', note: '改了只影响之后供上的' })] : []),
    ...(r.slots ? [row(`${a}.slots`, 'int', r.slots, 1, `${NAME[a] || a}：最多同时几个`, { group: '动作', live: true, unit: '个', note: '改小时已经供上的不会被拿掉，满了就不能再供' })] : []),
    ...(r.reach ? [row(`${a}.reach`, 'num', r.reach, 0, `${NAME[a] || a}：离对方几米内才能做`, { group: '动作', live: true, unit: '米', browser: true, above: true })] : []),
  ]),
];

const BY_KEY = new Map(SETTINGS.map((s) => [s.key, s]));
export const settingOf = (key) => BY_KEY.get(key);
export const rangeText = (s) => s.max !== undefined ? `${s.min}–${s.max}` : (s.above ? `> ${s.min}` : `≥ ${s.min}`); // 后台页显示用

// 把一个值照表检查，回传 { value } 或 { error }
function check(s, v) {
  if (typeof v === 'string' && v.trim() !== '') v = Number(v.trim());
  if (typeof v !== 'number' || !Number.isFinite(v)) return { error: '要是数字' };
  if (s.type === 'int' && !Number.isInteger(v)) return { error: '要是整数' };
  if (s.above ? v <= s.min : v < s.min) return { error: `要 ${rangeText(s)}` };
  if (s.max !== undefined && v > s.max) return { error: `要 ≤ ${s.max}` };
  return { value: v };
}

// 兴趣范围三个设定之间的关系：exit ≥ k，max ≥ exit
const NEAR_KEYS = ['near.k', 'near.exit', 'near.max', 'near.far', 'near.dist1M', 'near.dist2M'];
export const nearOk = (v) => v['near.exit'] >= v['near.k'] && v['near.max'] >= v['near.exit'] && (v['near.far'] === 0 || v['near.far'] >= v['near.max']) && v['near.dist2M'] >= v['near.dist1M'];

// 照表检查一整组要存的值（{ key: value }）。
// 回传 { ok, values（检查过的；和默认值一样的也留着：明确存了就照存的值，不会被环境变量盖掉，#49）, errors: { key: 说明 } }。
// base：没写在 input 里的设定重启后会是多少（环境变量或默认值），检查设定之间的关系用；不给就用表里的默认值。
export function validate(input, base = {}) {
  const errors = {}, values = {};
  if (!input || typeof input !== 'object' || Array.isArray(input)) return { ok: false, values, errors: { '': '格式不对' } };
  for (const [k, v] of Object.entries(input)) {
    const s = BY_KEY.get(k);
    if (!s) { errors[k] = '没有这个设定'; continue; }
    const r = check(s, v);
    if (r.error) errors[k] = r.error; else values[k] = r.value;
  }
  // 几个设定之间的关系
  const eff = (k) => (k in values ? values[k] : k in base ? base[k] : BY_KEY.get(k).def);
  if (!errors['near.exit'] && eff('near.exit') < eff('near.k')) errors['near.exit'] = '要 ≥「排进前几名就看得到」';
  if (!errors['near.max'] && eff('near.max') < eff('near.exit')) errors['near.max'] = '要 ≥「掉出前几名才看不到」';
  if (!errors['near.far'] && !errors['near.max'] && eff('near.far') !== 0 && eff('near.far') < eff('near.max')) errors['near.far'] = '要是 0（关掉）或 ≥「每人名单最多几人」';
  if (!errors['near.dist2M'] && !errors['near.dist1M'] && eff('near.dist2M') < eff('near.dist1M')) errors['near.dist2M'] = '要 ≥「第一段到几米」';
  if (!errors['move.autoBackP99'] && !errors['move.autoP99'] && eff('move.autoBackP99') >= eff('move.autoP99')) errors['move.autoBackP99'] = '要小于「到几毫秒算忙」（不然一忙就闲、来回切换）';
  return { ok: Object.keys(errors).length === 0, values, errors };
}

// 存档读回来的值 → 每个设定现在的值。存档里有不对的值就不用（用默认值），并回传 problems 让服务器印出来。
// saved：真的会用的存档值（单项检查通过；兴趣范围的关系不对时，这一组整个不用，#50）。
// base：没存的设定会是多少（环境变量或默认值），检查设定之间的关系用（和 validate 一样；#150：不给就照默认值）
export function effective(saved = {}, base = {}) {
  const r = validate(saved && typeof saved === 'object' ? saved : {}, base);
  const used = { ...r.values };
  if (r.errors['near.exit'] || r.errors['near.max'] || r.errors['near.far'] || r.errors['near.dist2M']) for (const k of NEAR_KEYS) delete used[k];
  if (r.errors['move.autoBackP99']) { delete used['move.autoP99']; delete used['move.autoBackP99']; } // 两个门槛的关系不对：这一对都用默认
  const out = {};
  for (const s of SETTINGS) out[s.key] = s.key in used ? used[s.key] : s.def;
  return { values: out, saved: used, problems: r.errors };
}
export const defaultOf = (key) => BY_KEY.get(key).def;
export { NEAR_KEYS };

// 现在的值 → 动作表（ACTIONS 的复本，换上改过的数字）
export function actionsFrom(values) {
  const out = {};
  for (const [a, r] of Object.entries(ACTIONS)) {
    const c = { ...r };
    for (const f of ['cooldown', 'roomCooldown', 'ttl', 'slots', 'reach']) if (`${a}.${f}` in values) c[f] = values[`${a}.${f}`];
    out[a] = c;
  }
  return out;
}

// 发给浏览器的部分（只有 browser: true 的）
export function browserCfg(values) {
  const out = {};
  for (const s of SETTINGS) if (s.browser) out[s.key] = values[s.key];
  return out;
}
