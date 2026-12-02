// 静山寺 · 后台设定的性能影响（#171，维护者 2026-11-27）：每个设定实测过的影响，后台页画成 1–3 格，悬停或点一下看依据。
// 只放量过的数字，等级照数字算（levelOf），不手写、不编百分比：
//   - 单项相对变化 < 10% 低、10–30% 中、> 30% 高（对照组和这一组都在同一份报告、同一个版本、同样的人数和场景）
//   - 量过但差别在一组和一组之间的波动里：noise（"差异在噪声内"）
//   - 设错了、实际没生效的实验：invalid（"实验无效"），不算等级
//   - 没有这一行的设定：后台显示"未测"
// 不做自动调参，也不在运行时打分。新的压测结果出来就在这里加一行（同一个设定可以有好几行：不同的值、不同的人数）。
// floor：比这个小的绝对差当成噪声（报告里下行只到 0.1 KB/s，差 0.1 不能算成一成）
export const METRICS = { cpu: { name: 'CPU', unit: '%', floor: 3 }, mem: { name: '内存', unit: ' MB', floor: 5 }, down: { name: '每人下行', unit: ' KB/s', floor: 0.1 }, wire: { name: '网卡出站', unit: ' MB/s', floor: 0.02 },lat: { name: '延迟', unit: ' ms', floor: 20 } };

// 第十三次：1,000 人 stress，一次只改一个参数（docs/loadtest.md"第十三次"）。CPU 是服务器进程（含 worker，100% = 一个核）的中位数，内存是 RSS 最高，下行是每人中位数
const R13 = { at: '1,000 人 stress，3 分钟', ref: 'docs/loadtest.md 第十三次' };
const B1 = { ...R13, ver: '7ef5218' }, B2 = { ...R13, ver: 'bc8801b' };
const DEF1 = { cpu: 82, mem: 209, down: 0.9 }; // 第一批的默认组
const DEF2 = { cpu: 87, mem: 215, down: 3.0 }; // 第二批的默认组（有远处人群，每 2 秒）

// 第二十五次：寺里 2,000 人 + 5 万人经过 Nginx（keepalive）看共享画面、两成拿候补租约，3 分钟（docs/loadtest.md"第二十五次"）。
// CPU 是 Node 进程的平均（Nginx 另计、没变）；延迟是看共享画面、拿租约的回应 p99（4 个压测进程里最大的）。交错跑了两次，各列一行
const R25 = { at: '寺里 2,000 人 + 5 万人看共享画面（经过 Nginx），3 分钟', ref: 'docs/loadtest.md 第二十五次', ver: 'd54ca67' };

// 第二十六次：新的开发机（2 GB、2 核）上 2,000 人 stress，3 分钟，默认和新生代 16 MB 交错各两次（docs/loadtest.md"第二十六次"）。
// CPU 是服务器进程 14 个窗口的中位数，内存是 RSS；第 1 次和第 1 次、第 2 次和第 2 次比
const R26 = { at: '2,000 人 stress，3 分钟（2 GB 开发机）', ref: 'docs/loadtest.md 第二十六次', ver: '8391e62' };

// 第二十七次：2 GB 开发机上 2,000 人 stress（没满载），3 分钟，交错各两次（docs/loadtest.md"第二十七次"）。延迟是合掌送达 p50
const R34 = { at: '2,000 人 regions，3 分钟（2 GB 开发机，没满载；取场景第 60–140 秒）', ref: 'docs/loadtest.md 第三十四次', ver: '15d5d77' };
// 第三十六次：2 GB 开发机上 2,000 人 regions，3 分钟，运营统计开（opstats.ms 60000）/ 关（0）交错各两次（docs/loadtest.md"第三十六次"）。CPU 取场景第 60–140 秒的中位数，内存是场景中段的 RSS
const R36 = { at: '2,000 人 regions，3 分钟（2 GB 开发机，没满载；取场景第 60–140 秒）', ref: 'docs/loadtest.md 第三十六次', ver: '02b2c60' };
// 第三十七次：2 GB 开发机上 2,000 人 regions，3 分钟，新生代 0 / 16 MB 交错各两次（docs/loadtest.md"第三十七次"）。CPU 取场景第 60–140 秒的中位数，内存是 RSS 最高
const R37 = { at: '2,000 人 regions，3 分钟（2 GB 开发机，没满载；取场景第 60–140 秒）', ref: 'docs/loadtest.md 第三十七次', ver: 'f86e1dc' };
// 第三十九次：2 GB 开发机上寺里 2,000 人 stress，第 120 秒另外 5,000 人 1 秒内来，joinRate 100（docs/loadtest.md"第三十九次"）。延迟是新来的人入寺 p99（4 个压测进程里最大的），交错各两次
const R39 = { at: '寺里 2,000 人 stress + 5,000 人 1 秒内来，joinRate 100（2 GB 开发机，直连 Node）', ref: 'docs/loadtest.md 第三十九次', ver: '5c031de' };
const R27 = { at: '2,000 人 stress，3 分钟（2 GB 开发机，没满载）', ref: 'docs/loadtest.md 第二十七次', ver: '8391e62' };

// 第二十八次：2 GB 开发机，空寺 3,000 人在 1 秒内一起入寺（新的 token，压测程序 scripts/burstload.js），直连 Node（docs/loadtest.md"第二十八次"）。
// CPU 是服务器进程每秒一笔里最高的，延迟是入寺 p99（从开连线到收到入寺快照，含排队）
const R28 = { at: '空寺 3,000 人 1 秒内一起入寺（2 GB 开发机，直连 Node）', ref: 'docs/loadtest.md 第二十八次', ver: '8391e62' };

// 第二十九次：2 GB 开发机，空寺很多人在 1 秒内一起入寺（scripts/burstload.js），直连 Node，入寺 20 秒后离开（docs/loadtest.md"第二十九次"第 5 节）。
// CPU 是在场超过 50 人的每秒一笔的平均（服务器进程），下行是每人中位数，延迟是入寺 p99（从开连线到收到快照，含排队）
const R29 = { ref: 'docs/loadtest.md 第二十九次', ver: '908041f' };
const R29a = { ...R29, at: '空寺 5,000 人 1 秒内一起入寺、joinRate 100（2 GB 开发机，直连 Node）' };
const R29b = { ...R29, at: '空寺 3,000 人 1 秒内一起入寺（2 GB 开发机，直连 Node）' };

// 第三十次：2 GB 开发机，main 367659e（count.ms 1000 是默认），交错各两次（docs/loadtest.md"第三十次"）。延迟是入寺 p99（4 个压测进程里最大的），CPU 是在场超过 50 人的每秒一笔的平均
const R30 = { ref: 'docs/loadtest.md 第三十次', ver: '367659e' };
const R30a = { ...R30, at: '空寺 3,000 人 1 秒内一起入寺（2 GB 开发机，直连 Node）' };
const R30b = { ...R30, at: '寺里 2,000 人 stress，另外 3,000 人 1 秒内来（2 GB 开发机，直连 Node）' };

const R44 = { ref: 'docs/loadtest.md 第四十四次', ver: '61a4a39' };

// 第四十七次：寺里 2,000 人 stress + 5,000 人 1 秒内来，joinRate 100，join.auto 关 / 开交错各两次。延迟是新来的人入寺 p99（4 个压测进程里最大的）
const R47 = { at: '寺里 2,000 人 stress + 5,000 人 1 秒内来，joinRate 100（2 GB 开发机，直连 Node）', ref: 'docs/loadtest.md 第四十七次', ver: '228e901' };
// 第四十八次：1,000 人 regions，经 Nginx + TLS，flush.ms 交错。网卡出站是开发机网卡（含 TCP / TLS 封包），CPU 是 Node 进程，延迟是合掌送达 p99；取第 60 秒到全体重连之前
const R48 = { at: '1,000 人 regions，5 分钟（2 GB 开发机，经 Nginx + TLS）', ref: 'docs/loadtest.md 第四十八次', ver: '228e901' };
export const PERF = {
  // 1 一直可以键盘走（压测 wasd：走动的人一直用 WASD、每 0.5–3 秒转向）对 2 只能点地面走（压测 accept）；同样一半在大殿不动。lat 是事件循环 p99
  'move.mode': [
    { ...R44, at: '1,000 人，一半走动、一半在大殿不动，3 分钟（2 GB 开发机）', from: 1, to: 2, base: { cpu: 70, down: 2.26, lat: 45 }, got: { cpu: 42, down: 0.90, lat: 25 }, note: 'move 每秒 641 → 121（5.3 倍）；这是走动的人全都一直用 WASD 的最坏情况' },
    { ...R44, at: '2,000 人，一半走动、一半在大殿不动，3 分钟（2 GB 开发机）', from: 1, to: 2, base: { cpu: 146, down: 2.60, lat: 243 }, got: { cpu: 92, down: 1.14, lat: 59 }, note: 'move 每秒 1,288 → 244；WASD 时事件循环 p99 不达标' },
  ],
  // 预设 1000；0 = 原来的做法（每进来、离开一个人就发给所有人）
  'count.ms': [
    { ...R29a, from: 1000, to: 0, base: { cpu: 100, down: 1.43, lat: 53178 }, got: { cpu: 115, down: 6.09, lat: 56596 }, note: '发送每秒 1.8 万 → 19.5 万条；整组 Node CPU 77 → 91 秒；事件循环 p50 中位 0.3 → 29 ms（第 1 次）' },
    { ...R29a, from: 1000, to: 0, base: { cpu: 100, down: 1.47, lat: 52012 }, got: { cpu: 116, down: 6.08, lat: 56582 }, note: '发送每秒 1.9 万 → 19.6 万条；整组 Node CPU 75 → 91 秒（第 2 次）' },
    { ...R29b, from: 1000, to: 0, base: { cpu: 80, down: 1.46, lat: 15071 }, got: { cpu: 96, down: 4.08, lat: 17764 }, note: 'joinRate 200：发送每秒 2.4 万 → 24.0 万条；整组 Node CPU 32 → 40 秒（只跑一次）' },
    { ...R29b, from: 1000, to: 0, base: { cpu: 105, down: 1.63, lat: 11265 }, got: { cpu: 108, down: 14.7, lat: 25098 }, note: 'joinRate 500：476 人超过浏览器等快照的 15 秒（会自己重连），1000 时 0 人；整组 Node CPU 31 → 50 秒（只跑一次）' },
  ],
  'node.semiSpaceMB': [
    { ...R26, from: 0, to: 16, base: { cpu: 111, mem: 370 }, got: { cpu: 105, mem: 422 }, note: '0 = node 的默认；事件循环 p99 中位 74 → 67 ms（第 1 次）' },
    { ...R26, from: 0, to: 16, base: { cpu: 117, mem: 372 }, got: { cpu: 105, mem: 421 }, note: '事件循环 p99 中位 68 → 78 ms，和第 1 次方向相反，在噪声里（第 2 次）' },
    { ...R37, from: 0, to: 16, base: { cpu: 55.5, mem: 288 }, got: { cpu: 50.8, mem: 333 }, note: '比较像真的访客；minor GC 每 10 秒 65 → 33 次，主线程 GC 占时间 3.7 → 2.9%（第 1 次）' },
    { ...R37, from: 0, to: 16, base: { cpu: 54.2, mem: 289 }, got: { cpu: 52.2, mem: 329 }, note: '第 2 次，和第 1 次交错跑；CPU 的差在噪声门槛内，内存一样多约 40 MB' },
  ],
  // 3,000 人 stress 各一次：CPU 已经满载（160% 上下），省下的系统呼叫被别的工作填掉；延迟是合掌送达 p50
  'opstats.ms': [
    { ...R36, from: 60000, to: 0, noise: true, base: { cpu: 51.5, mem: 291 }, got: { cpu: 51.9, mem: 287 }, note: '关掉反而高一点：在一组和一组之间的波动里（第 1 次）。本机微基准（含写档、CPU 时间）：10,000 人每分钟约 3 ms（一个核的 0.005%），整机量不出来' },
    { ...R36, from: 60000, to: 0, noise: true, base: { cpu: 54.3, mem: 285 }, got: { cpu: 51.2, mem: 286 }, note: '第 2 次，和第 1 次交错跑；事件循环 p99 中位四组依序 26、21、20、16 ms，随时间往下，不是开关造成的' },
  ],
  'flush.ms': [
    { ...R34, from: 100, to: 200, base: { cpu: 58.9, lat: 268 }, got: { cpu: 48.0, lat: 311 }, note: '比较像真的访客（大多数人在殿里不动）。每秒帧数 8,126 → 5,972、每人下行不变（0.48 KB/s）；延迟是合掌送达 p99（第 1 次）' },
    { ...R34, from: 100, to: 200, base: { cpu: 55.7, lat: 250 }, got: { cpu: 47.2, lat: 304 }, note: '每秒帧数 8,114 → 6,033；事件循环 p99 中位 26 → 18 ms（第 2 次，和第 1 次交错跑）' },
    { ...R27, from: 100, to: 200, base: { cpu: 112, lat: 80 }, got: { cpu: 100, lat: 135 }, note: '每秒帧数 11,162 → 7,480；事件循环 p99 中位 74 → 63 ms（第 1 次）' },
    { ...R27, from: 100, to: 200, base: { cpu: 109, lat: 80 }, got: { cpu: 107, lat: 142 }, note: '每秒帧数 10,995 → 7,125；事件循环 p99 中位 70 → 79 ms（第 2 次）' },
    { at: '3,000 人 stress，3 分钟（CPU 满载）', ref: 'docs/loadtest.md 第二十五次', ver: 'd54ca67', from: 100, to: 200, base: { cpu: 162, lat: 153 }, got: { cpu: 155, lat: 221 }, note: '每秒帧数 13,007 → 9,535；鞠躬送达 p50 862 → 557 ms（只跑一次）' },
    { at: '3,000 人 stress，3 分钟（CPU 满载）', ref: 'docs/loadtest.md 第二十五次', ver: 'd54ca67', from: 100, to: 300, base: { cpu: 162, lat: 153 }, got: { cpu: 155, lat: 288 }, note: '每秒帧数 13,007 → 7,769；鞠躬送达 p50 862 → 647 ms（只跑一次）' },
    { ...R48, from: 200, to: 400, base: { wire: 0.55, cpu: 23.2, lat: 203 }, got: { wire: 0.47, cpu: 21.6, lat: 401 }, note: '省的是封包开销：每人每秒帧数 2.81 → 1.92，应用层字节不变；Nginx CPU 8.9 → 6.9%（第 1 次）' },
    { ...R48, from: 200, to: 400, base: { wire: 0.55, cpu: 24.7, lat: 214 }, got: { wire: 0.47, cpu: 22.1, lat: 403 }, note: '每人每秒帧数 2.78 → 1.95；Nginx CPU 9.6 → 6.9%（第 2 次，和第 1 次交错跑）' },
    { ...R48, from: 200, to: 800, base: { wire: 0.55, cpu: 23.2, lat: 203 }, got: { wire: 0.41, cpu: 19.8, lat: 799 }, note: '每人每秒帧数 2.81 → 1.29；Nginx CPU 8.9 → 5.2%（只跑一次）' },
  ],
  'join.auto': [
    { ...R47, from: 0, to: 1, base: { lat: 103618 }, got: { lat: 136447 }, note: '新来的人多等；两边都没有人会重连。排队时事件循环 p99 最高 1,117 → 423 ms（第 1 次）' },
    { ...R47, from: 0, to: 1, base: { lat: 94695 }, got: { lat: 142900 }, note: '排队时事件循环 p99 最高 1,252 → 629 ms；没有人会重连（第 2 次）' },
  ],
  joinRate: [
    { ...R30a, from: 100, to: 200, base: { cpu: 68, lat: 29873 }, got: { cpu: 81, lat: 15607 }, note: '每个人都在排队、最长 1.3 秒就收到位置（第 1 次；第 2 次 29.8 → 16.0 秒）' },
    { ...R30a, from: 100, to: 500, base: { cpu: 68, lat: 29873 }, got: { cpu: 111, lat: 11934 }, note: '没有人排队，最慢的 12 秒什么都收不到；5,000 人时 37.5 秒、36% 会自己重连（第 1 次）' },
    { ...R30b, from: 100, to: 200, base: { lat: 56084 }, got: { lat: 65000 }, note: '几乎没有人排队，最长 65.6 秒听不到，1,768 人（59%）会自己重连（100 时 0）；第 2 次 1,700 人' },
    { ...R30b, from: 100, to: 500, base: { lat: 56084 }, got: { lat: 73558 }, note: '没有人排队，最长 74 秒听不到，2,081 人（69%）会自己重连；第 2 次 1,689 人' },
    { ...R29b, from: 200, to: 500, base: { cpu: 80, lat: 15071 }, got: { cpu: 105, lat: 11265 }, note: 'count.ms 1000（#258）以后：500 反而比 200 快，约每秒 266 人；没有人排队（服务器决定快慢，不是闸门），没有人超过 15 秒（只跑一次）' },
    { ...R28, from: 100, to: 200, base: { cpu: 150, lat: 31249 }, got: { cpu: 152, lat: 18208 }, note: '空寺 3,000 人 1 秒内来：实际每秒放进约 96 → 165 人，都在排队、收到位置（只跑一次）' },
    { ...R28, from: 100, to: 500, base: { cpu: 150, lat: 31249 }, got: { cpu: 184, lat: 23819 }, note: '比 200 慢：服务器忙不过来，没有人排队，最慢的 24 秒听不到服务器（浏览器 15 秒就会重连）（只跑一次）' },
    { ...R28, from: 100, to: 1000, base: { cpu: 150, lat: 31249 }, got: { cpu: 180, lat: 24894 }, note: '和 500 一样：没有人排队（只跑一次）' },
  ],
  joinBurstMs: [
    { ...R39, from: 100, to: 1000, base: { lat: 125500 }, got: { lat: 159500 }, note: '更差：山门每秒放 33 → 97 人，但新的连线进不来（listen 队列超过 1,000 条 14 → 129 秒），没有人收到排队位置、245 人逾时；照做法 D 也有 3,079 人会重连（100 时 0）（第 1 次）' },
    { ...R39, from: 100, to: 1000, base: { lat: 127900 }, got: { lat: 156100 }, note: '第 2 次一样：167 人逾时、3,016 人照做法 D 也会重连（100 时 670）' },
  ],
  'listen.backlog': [
    { ...R29, ver: '8391e62', at: '空寺 10,000 条 WebSocket 1 秒内握手、不送 hello（2 GB 开发机，直连 Node）', from: 16384, to: 4096, base: { lat: 2600 }, got: { lat: 1234 }, note: '握手 p99：16384 一个都没丢、listen 队列排到 9,333；4096 满了、丢 2,647 个 SYN、压测机 1 秒后重送，反而快（只跑一次）' },
    { ...R28, from: 16384, to: 4096, base: { cpu: 184, lat: 23819 }, got: { cpu: 180, lat: 24964 }, note: '3,000 人 1 秒内入寺、joinRate 500：listen 队列最深 2,321 / 2,282，都没满、没丢（只跑一次）' },
    { ...R25, from: 511, to: 4096, base: { cpu: 106, lat: 10321 }, got: { cpu: 108, lat: 8952 }, note: '排不下被系统丢掉的连线 23,809 → 0 次，Nginx 502 181 → 0（第 1 次）' },
    { ...R25, from: 511, to: 4096, base: { cpu: 108, lat: 10946 }, got: { cpu: 105, lat: 6933 }, note: '排不下被系统丢掉的连线 19,656 → 0 次，Nginx 502 216 → 0（第 2 次）' },
  ],
  'near.far': [
    { ...B1, from: 120, to: 0, base: DEF1, got: { cpu: 48, mem: 151, down: 0.4 }, note: '关掉远处两层（维护者决定保留，#165）' },
    { ...B1, from: 120, to: 200, base: DEF1, got: { cpu: 89, mem: 253, down: 1.1 } },
    { ...B2, from: 120, to: 60, invalid: true, note: '设错了：far 要 ≥ max（80），服务器如实报"合起来不对"，这一组兴趣范围用了默认值；不算' },
  ],
  'near.everyMs': [{ ...B1, from: 500, to: 1000, base: DEF1, got: { cpu: 65, mem: 217, down: 0.9 }, note: '走近的人最多晚 1 秒出现在名单上' }],
  'near.farMs': [{ ...B1, from: 3000, to: 1000, base: DEF1, got: { cpu: 93, mem: 225, down: 0.9 } }],
  'near.distMax': [
    { ...B1, from: 80, to: 0, base: DEF1, got: { cpu: 75, mem: 183, down: 0.8 } },
    { ...B1, from: 80, to: 200, base: DEF1, got: { cpu: 82, mem: 255, down: 0.9 } },
  ],
  'near.k': [
    { ...B1, from: 60, to: 40, noise: true, base: DEF1, got: { cpu: 78, mem: 221, down: 0.9 }, note: 'exit、max 一起改成 50、60' },
    { ...B1, from: 60, to: 80, noise: true, base: DEF1, got: { cpu: 86, mem: 221, down: 1.0 }, note: 'exit、max 一起改成 90、100；鞠躬 p99 最差，但只跑一次' },
  ],
  'crowd.ms': [
    { ...B2, from: 2000, to: 0, base: DEF2, got: { cpu: 88, mem: 215, down: 0.9 }, note: '关掉远处人群' },
    { ...B2, from: 2000, to: 5000, base: DEF2, got: { cpu: 87, mem: 216, down: 1.8 } },
    { ...B2, from: 2000, to: 10000, base: DEF2, got: { cpu: 85, mem: 219, down: 1.4 } },
  ],
};

// 量的时候一组和一组之间的波动：比这个小的变化当成噪声（第十三次：同样的默认跑两次，CPU 差约 5%）
export const NOISE = 0.06;
// 一个数字的变化 → 等级 0 噪声、1 低、2 中、3 高
export function levelOf(base, got, m) {
  if (!(base > 0) || !Number.isFinite(got)) return null;
  if (Math.abs(got - base) <= (METRICS[m]?.floor ?? 0) + 1e-9) return 0;
  const r = Math.abs(got - base) / base;
  return r < NOISE ? 0 : r < 0.1 ? 1 : r <= 0.3 ? 2 : 3;
}
// 一行实验 → [{ m, base, got, pct, level }]（每一项指标）
export function effects(e) {
  if (e.invalid || !e.base || !e.got) return [];
  return Object.keys(METRICS).filter((m) => e.base[m] !== undefined && e.got[m] !== undefined)
    .map((m) => ({ m, base: e.base[m], got: e.got[m], pct: Math.round(((e.got[m] - e.base[m]) / e.base[m]) * 100), level: e.noise ? 0 : levelOf(e.base[m], e.got[m], m) }));
}
// 一个设定的总结：最高的等级和它是哪一项；没有资料 → null（"未测"），都无效 → 'invalid'，都在噪声内 → 0
export function summary(key) {
  const rows = PERF[key]; if (!rows?.length) return null;
  const all = rows.flatMap((e) => effects(e).map((x) => ({ ...x, e })));
  if (!all.length) return { level: 'invalid' };
  const top = all.reduce((a, b) => (b.level > a.level ? b : a));
  return { level: top.level, m: top.m };
}
