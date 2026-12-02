// 静山寺 · 界面文字。一种语言一段；缺的词条自动用英文。
// 占位符：{n} {m} {r} {c} {t} {sc} {z}（地支）{d}（一天中的时段）
// test/i18n.test.js 会检查每种语言的词条和占位符是否齐全。

export const I18N = {
  zh: {
    portal_in: "前往{place}，那里有 {n} 人", // 走近传送入口时那张图的真实人数（amzzoo/temple#414 第 4 步）
    map_nalanda: "那烂陀寺", map_bamboo: "竹林精舍", go_to: "前往{place}", go_going: "正在前往{place}…", go_target: "这里去不了", go_wait: "刚传送过，请稍候再走", go_worship: "礼拜中，拜完再走", go_busy: "山门人多，{s} 秒后再试", // 多地图传送（amzzoo/temple#414）
    lecture_title: "讲堂", lecture_start: "开始听", lecture_stop: "停止听", lecture_retry: "重试", lecture_offline: "连接中，请稍候再听", lecture_error: "媒体暂时无法播放，请重试",
    lecture_wait: "下次开讲：{t}", lecture_listening: "正在收听，与讲堂同步", lecture_loading: "正在接入讲堂…", lecture_join: "点击开始听，接上当前进度", lecture_empty: "暂无节目", lecture_recorded: "录播", lecture_far: "走近讲堂或露天说法场就听得到", lecture_links: "外部收听（会离开本站，新分页打开）", lecture_unlock: "启用声音", lecture_unlock_hint: "浏览器还没让这页播放声音：点「启用声音」就听得到", lecture_stopped: "已停止，点「开始听」再听",
    env_title: "环境预览", env_note: "测试预览，仅影响此窗口的画面。", env_dawn: "日出", env_noon: "正午", env_dusk: "日落",
    env_night: "夜间", env_weather: "天气", env_reset: "恢复实时／默认", env_active: "预览 {t} · {w}", weather_clear: "晴天", weather_overcast: "阴天", weather_rain: "雨天", weather_fog: "雾天",
    _n: '简体中文', _html: 'zh-CN', name: '静山寺', plaque: '静 山 寺', tagline: '山中一座小寺<br>与大家静静同在', enter: '入寺', tip: '戴上耳机，效果更好',
    full: '寺中已满（{n} 人），请稍后再来', busy: '这个网络已有太多人在寺中，请稍后再来', origin: '请从静山寺的正式网址进入', version: '静山寺已更新，请刷新页面', replaced: '静山寺已在另一个窗口打开', refresh: '刷新', flood: '操作太频繁，连接已断开。请稍后刷新页面',
    watch_btn: '观礼', watching: '观礼中：寺中已满（{n} 人），你没有自己的蒲团、不算在人数里；看到的是山门附近真的人。候补第 {pos} 位：有空位时照排队的先后请大家入寺', watch_idle: '观礼中：寺中已满（{n} 人），你没有自己的蒲团、不算在人数里；看到的是山门附近真的人。想入寺可以排队，有空位时照排队的先后请大家入寺', watch_wait: '排队入寺', watch_idle_free: '观礼中：寺里现在有 {free} 个空位，按「排队入寺」就能进去；有人在候补的话照排队的先后。你还没入寺，不算在人数里；看到的是山门附近真的人', watch_unwait: '取消候补', watch_timeout: '轮到你时没有入寺，已退出候补；想入寺可以再排', watch_line_full: '候补的人太多，暂时排不进去，请稍后再试', watch_line_busy: '同一个网络排队的人太多，暂时排不进去，请稍后再试', watch_turn: '轮到你了：座位替你留 {s} 秒，请入寺', watch_enter: '入寺', watch_full: '寺中还是满的，请继续观礼', watch_http: '观礼的人很多：你看的是大家同一份、每 {s} 秒更新一次的画面（{age} 秒前），不算在人数里；画面上都是真的人', watch_stale: '画面更新暂停，正在重试……', watch_live: '改看实时', watch_http_pos: '观礼的人很多：你看的是大家同一份、每 {s} 秒更新一次的画面（{age} 秒前），不算在人数里；画面上都是真的人。候补第 {pos} 位：轮到你时会请你入寺', watch_q_no: '观礼的人很多：你看的是大家同一份、每 {s} 秒更新一次的画面（{age} 秒前）。候补的人太多，暂时排不进去，请稍后再来',
    queue: '山门外人多，请稍候（排在第 {n} 位）', connecting: '正在入寺…', offline: '暂时连不上寺里，正在重试…', offline_act: '还没连上寺里，暂时不能这样做',
    move_click: '寺里人多，暂时只能点地面走（键盘走路先停用）', move_free: '可以用键盘走路了',
    demo_banner: '演示：这里的其他人都是模拟的，不是真人', demo_count: '演示',
    online: '此刻 {n} 人在寺中', door_in: '可以进去，里面有 {n} 人', sound_on: '声音已开', sound_off: '已静音', time_btn: "环境预览", time_slider: '时辰', lang_btn: '语言', forum: '论坛', forum_tip: '论坛：交流、建议与问题反馈',
    a_incense: '上香', a_bell: '敲钟', a_worship: '礼拜', a_lamp: '点灯', a_sit: '静坐', hint: '点地面走过去 · 拖动转视角', no_webgl: '这个浏览器不能显示 3D 画面（WebGL）。请换用最新版的 Chrome、Edge、Safari 或 Firefox。', bow_pop: '向对方鞠躬',
    sit_t: '静坐', sit_d: '选一段时间。钟声响起时开始，<br>再次响起时圆满。', min: '{n} 分', cancel: '取消', lamp_t: '点一盏灯', lamp_d: '灯会在灯台上亮一个小时，大家都看得到。', lamp_ph: '写下心愿（只留在你心里，不会上传，也不会保存）', lamp_go: '点亮',
    sit_run: '静 坐 中', sit_stop: '出定',
    t_prev: '预览 {t} · {sc}', t_now_label: '此刻 · {sc}', t_now_btn: '回到此刻',
    slow_incense: '香已上好，稍候再上', slow_bell: '钟声尚在回荡，稍候再敲', slow_worship: '稍歇片刻，再行礼拜', slow_lamp: '灯已点亮，稍候再点一盏', slow_wait: '稍候片刻',
    mine_incense: '你的香还在燃着', mine_lamp: '你的灯还亮着', full_incense: '香炉已满，稍候再上', full_lamp: '灯台已满，稍候再点', pair_bow: '刚向对方鞠过躬了', gone: '对方已经离开了', away_target: '对方暂离中',
    lamp_done: '灯已点亮，愿所愿皆安', sit_done: '静坐圆满 · {m} 分钟', sit_out: '出定', my_cushion: '这是你的蒲团', cushion_taken: '这个蒲团已经有人坐了，换一个吧', mat_taken: '这个礼拜垫有人正在礼拜，稍候或换一个', garden_sow: '种下了，浇过水才会长', garden_water: '浇过水了，菜慢慢长', garden_harvest: '收了一畦菜，空出来可以再种', garden_changed: '这块菜畦刚有人照料过，再看一眼', garden_growing: '菜还在长，约 {m} 分钟后成熟', garden_dry: '水缸里没水了，要等人挑水来', garden_tank: '水缸：{n} / {c} 份水', water_fetch: '打了两桶水，挑到菜园北头的水缸倒进去', brick_pick: '抱起一块砖，走到工地放下', brick_back: '把砖放回砖堆了', brick_put: '放下了一块砖 · 工地上共 {n} 块', brick_site: '工地上共有 {n} 块砖（最多 {cap}）：先到砖堆抱一块', full_brick: '工地已经放满了，先不用搬', brick_empty: '先到砖堆抱一块砖', water_back: '水倒回井里了', water_empty: '没挑着水，先去井边打水', full_water: '水缸满了', garden_pour: '倒进水缸了', sweep_done: '扫掉了一堆落叶', sweep_all: '这里扫干净了', sweep_clean: '这里已经扫干净了，落叶过一阵会再落下来', bowed_you: '有一位访客向你鞠躬', bow_back_btn: '回礼', bowed_back: '对方向你回礼', med_bows: '静坐时有 {n} 位访客向你鞠躬', circuit_t: '绕塔', circuit_d: '顺时针绕佛塔，佛塔在右手边。点别处就停下。', laps: '{n} 圈', circuit_go: '开始绕塔：{n} 圈', circuit_done: '绕塔圆满 · {n} 圈',
    bell_morning: '晨钟响起', bell_evening: '暮钟响起', me: '你',
    a_gassho: '合掌', a_muyu: '木鱼', far: '离得太远了，走近一些再试', blocked: '那里走不过去', name_fmt: '{a}{b}',
    name_adj: ['慧', '静', '觉', '了', '圆', '妙', '淳', '智', '弘', '真', '寂', '澄', '玄', '融', '慎', '守', '默', '和', '恩', '崇', '谦', '德', '达', '怀', '直', '宽', '澹', '悦', '善', '仁', '泰', '普'],
    name_noun: ['明', '安', '心', '云', '林', '如', '曦', '然', '月', '峰', '禅', '泉', '定', '岩', '舟', '松', '屿', '风', '野', '柏', '岚', '萍', '霞', '梧', '竹', '晨', '谷', '湖', '苇', '晖', '泓', '鹤'],
    sl_incense: '上香|香', sl_bell: '敲钟|钟', sl_worship: '礼拜|拜|三拜', sl_gassho: '合掌', sl_muyu: '木鱼|敲木鱼', sl_bow: '鞠躬', sl_lamp: '点灯|灯', sl_sit: '静坐|打坐|坐', sl_help: '帮助|命令', sl_key: '快捷键', cmd_ph: '输入命令，例如 /鞠躬 或 /帮助', cmd_label: '动作命令', no_chat: '这里不能聊天，只能输入 / 开头的动作命令', cmd_unknown: '没有这个命令：/{c}。输入 /帮助 看全部命令', cmd_help: '命令：{list}', pick_first: '请先选中一个人（点他，或按 Tab）', key_set: '{a} 的快捷键改成 {k}', key_bad: '快捷键只能是一个字母或数字', did_gassho: '你合掌', did_muyu: '你敲木鱼',
    scene_label: '寺院庭院。按 Tab 依次选中附近的人，按 Enter 鞠躬',
    sel_who: '已选中：{name}，约 {m} 米。按 Enter 鞠躬，Esc 取消', nobody_near: '附近没有其他人',
    parts: ['深夜', '黎明前', '清晨', '上午', '正午', '午后', '黄昏', '夜', '深夜'], sc: '{z}时 · {d}',
  },
  'zh-Hant': {
    portal_in: "前往{place}，那裡有 {n} 人", // 走近传送入口时那张图的真实人数（amzzoo/temple#414 第 4 步）
    map_nalanda: "那爛陀寺", map_bamboo: "竹林精舍", go_to: "前往{place}", go_going: "正在前往{place}…", go_target: "這裡去不了", go_wait: "剛傳送過，請稍候再走", go_worship: "禮拜中，拜完再走", go_busy: "山門人多，{s} 秒後再試", // 多地图传送（amzzoo/temple#414）
    lecture_title: "講堂", lecture_start: "開始聽", lecture_stop: "停止聽", lecture_retry: "重試", lecture_offline: "連線中，請稍候再聽", lecture_error: "媒體暫時無法播放，請重試",
    lecture_wait: "下次開講：{t}", lecture_listening: "正在收聽，與講堂同步", lecture_loading: "正在接入講堂…", lecture_join: "點擊開始聽，接上目前進度", lecture_empty: "暫無節目", lecture_recorded: "錄播", lecture_far: "走近講堂或露天說法場就聽得到", lecture_links: "外部收聽（會離開本站，新分頁打開）", lecture_unlock: "啟用聲音", lecture_unlock_hint: "瀏覽器還沒讓這頁播放聲音：點「啟用聲音」就聽得到", lecture_stopped: "已停止，點「開始聽」再聽",
    env_title: "環境預覽", env_note: "測試預覽，只影響此視窗的畫面。", env_dawn: "日出", env_noon: "正午", env_dusk: "日落",
    env_night: "夜間", env_weather: "天氣", env_reset: "恢復即時／預設", env_active: "預覽 {t} · {w}", weather_clear: "晴天", weather_overcast: "陰天", weather_rain: "雨天", weather_fog: "霧天",
    _n: '繁體中文', _html: 'zh-Hant', name: '靜山寺', plaque: '靜 山 寺', tagline: '山中一座小寺<br>與大家靜靜同在', enter: '入寺', tip: '戴上耳機，效果更好',
    full: '寺中已滿（{n} 人），請稍後再來', busy: '這個網路已有太多人在寺中，請稍後再來', origin: '請從靜山寺的正式網址進入', version: '靜山寺已更新，請重新整理頁面', replaced: '靜山寺已在另一個視窗開啟', refresh: '重新整理', flood: '操作太頻繁，連線已中斷。請稍後重新整理頁面',
    watch_btn: '觀禮', watching: '觀禮中：寺中已滿（{n} 人），你沒有自己的蒲團、不算在人數裡；看到的是山門附近真的人。候補第 {pos} 位：有空位時照排隊的先後請大家入寺', watch_idle: '觀禮中：寺中已滿（{n} 人），你沒有自己的蒲團、不算在人數裡；看到的是山門附近真的人。想入寺可以排隊，有空位時照排隊的先後請大家入寺', watch_wait: '排隊入寺', watch_idle_free: '觀禮中：寺裡現在有 {free} 個空位，按「排隊入寺」就能進去；有人在候補的話照排隊的先後。你還沒入寺，不算在人數裡；看到的是山門附近真的人', watch_unwait: '取消候補', watch_timeout: '輪到你時沒有入寺，已退出候補；想入寺可以再排', watch_line_full: '候補的人太多，暫時排不進去，請稍後再試', watch_line_busy: '同一個網路排隊的人太多，暫時排不進去，請稍後再試', watch_turn: '輪到你了：座位替你留 {s} 秒，請入寺', watch_enter: '入寺', watch_full: '寺中還是滿的，請繼續觀禮', watch_http: '觀禮的人很多：你看的是大家同一份、每 {s} 秒更新一次的畫面（{age} 秒前），不算在人數裡；畫面上都是真的人', watch_stale: '畫面更新暫停，正在重試……', watch_live: '改看即時', watch_http_pos: '觀禮的人很多：你看的是大家同一份、每 {s} 秒更新一次的畫面（{age} 秒前），不算在人數裡；畫面上都是真的人。候補第 {pos} 位：輪到你時會請你入寺', watch_q_no: '觀禮的人很多：你看的是大家同一份、每 {s} 秒更新一次的畫面（{age} 秒前）。候補的人太多，暫時排不進去，請稍後再來',
    queue: '山門外人多，請稍候（排在第 {n} 位）', connecting: '正在入寺…', offline: '暫時連不上寺裡，正在重試…', offline_act: '還沒連上寺裡，暫時不能這樣做',
    move_click: '寺裡人多，暫時只能點地面走（鍵盤走路先停用）', move_free: '可以用鍵盤走路了',
    demo_banner: '展示：這裡的其他人都是模擬的，不是真人', demo_count: '展示',
    online: '此刻 {n} 人在寺中', door_in: '可以進去，裡面有 {n} 人', sound_on: '聲音已開', sound_off: '已靜音', time_btn: "環境預覽", time_slider: '時辰', lang_btn: '語言', forum: '論壇', forum_tip: '論壇：交流、建議與問題回報',
    a_incense: '上香', a_bell: '敲鐘', a_worship: '禮拜', a_lamp: '點燈', a_sit: '靜坐', hint: '點地面走過去 · 拖動轉視角', no_webgl: '這個瀏覽器不能顯示 3D 畫面（WebGL）。請換用最新版的 Chrome、Edge、Safari 或 Firefox。', bow_pop: '向對方鞠躬',
    sit_t: '靜坐', sit_d: '選一段時間。鐘聲響起時開始，<br>再次響起時圓滿。', min: '{n} 分', cancel: '取消', lamp_t: '點一盞燈', lamp_d: '燈會在燈台上亮一個小時，大家都看得到。', lamp_ph: '寫下心願（只留在你心裡，不會上傳，也不會儲存）', lamp_go: '點亮',
    sit_run: '靜 坐 中', sit_stop: '出定',
    t_prev: '預覽 {t} · {sc}', t_now_label: '此刻 · {sc}', t_now_btn: '回到此刻',
    slow_incense: '香已上好，稍候再上', slow_bell: '鐘聲尚在迴盪，稍候再敲', slow_worship: '稍歇片刻，再行禮拜', slow_lamp: '燈已點亮，稍候再點一盞', slow_wait: '稍候片刻',
    mine_incense: '你的香還在燃著', mine_lamp: '你的燈還亮著', full_incense: '香爐已滿，稍候再上', full_lamp: '燈台已滿，稍候再點', pair_bow: '剛向對方鞠過躬了', gone: '對方已經離開了', away_target: '對方暫離中',
    lamp_done: '燈已點亮，願所願皆安', sit_done: '靜坐圓滿 · {m} 分鐘', sit_out: '出定', my_cushion: '這是你的蒲團', cushion_taken: '這個蒲團已經有人坐了，換一個吧', mat_taken: '這個禮拜墊有人正在禮拜，稍候或換一個', garden_sow: '種下了，澆過水才會長', garden_water: '澆過水了，菜慢慢長', garden_harvest: '收了一畦菜，空出來可以再種', garden_changed: '這塊菜畦剛有人照料過，再看一眼', garden_growing: '菜還在長，約 {m} 分鐘後成熟', garden_dry: '水缸裡沒水了，要等人挑水來', garden_tank: '水缸：{n} / {c} 份水', water_fetch: '打了兩桶水，挑到菜園北頭的水缸倒進去', brick_pick: '抱起一塊磚，走到工地放下', brick_back: '把磚放回磚堆了', brick_put: '放下了一塊磚 · 工地上共 {n} 塊', brick_site: '工地上共有 {n} 塊磚（最多 {cap}）：先到磚堆抱一塊', full_brick: '工地已經放滿了，先不用搬', brick_empty: '先到磚堆抱一塊磚', water_back: '水倒回井裡了', water_empty: '沒挑著水，先去井邊打水', full_water: '水缸滿了', garden_pour: '倒進水缸了', sweep_done: '掃掉了一堆落葉', sweep_all: '這裡掃乾淨了', sweep_clean: '這裡已經掃乾淨了，落葉過一陣會再落下來', bowed_you: '有一位訪客向你鞠躬', bow_back_btn: '回禮', bowed_back: '對方向你回禮', med_bows: '靜坐時有 {n} 位訪客向你鞠躬', circuit_t: '繞塔', circuit_d: '順時針繞佛塔，佛塔在右手邊。點別處就停下。', laps: '{n} 圈', circuit_go: '開始繞塔：{n} 圈', circuit_done: '繞塔圓滿 · {n} 圈',
    bell_morning: '晨鐘響起', bell_evening: '暮鐘響起', me: '你',
    a_gassho: '合掌', a_muyu: '木魚', far: '離得太遠了，走近一些再試', blocked: '那裡走不過去', name_fmt: '{a}{b}',
    name_adj: ['慧', '靜', '覺', '了', '圓', '妙', '淳', '智', '弘', '真', '寂', '澄', '玄', '融', '慎', '守', '默', '和', '恩', '崇', '謙', '德', '達', '懷', '直', '寬', '澹', '悅', '善', '仁', '泰', '普'],
    name_noun: ['明', '安', '心', '雲', '林', '如', '曦', '然', '月', '峰', '禪', '泉', '定', '巖', '舟', '松', '嶼', '風', '野', '柏', '嵐', '萍', '霞', '梧', '竹', '晨', '谷', '湖', '葦', '暉', '泓', '鶴'],
    sl_incense: '上香|香', sl_bell: '敲鐘|鐘', sl_worship: '禮拜|拜|三拜', sl_gassho: '合掌', sl_muyu: '木魚|敲木魚', sl_bow: '鞠躬', sl_lamp: '點燈|燈', sl_sit: '靜坐|打坐|坐', sl_help: '說明|指令', sl_key: '快捷鍵', cmd_ph: '輸入指令，例如 /鞠躬 或 /說明', cmd_label: '動作指令', no_chat: '這裡不能聊天，只能輸入 / 開頭的動作指令', cmd_unknown: '沒有這個指令：/{c}。輸入 /說明 看全部指令', cmd_help: '指令：{list}', pick_first: '請先選取一個人（點他，或按 Tab）', key_set: '{a} 的快捷鍵改成 {k}', key_bad: '快捷鍵只能是一個字母或數字', did_gassho: '你合掌', did_muyu: '你敲木魚',
    scene_label: '寺院庭院。按 Tab 依次選取附近的人，按 Enter 鞠躬',
    sel_who: '已選取：{name}，約 {m} 公尺。按 Enter 鞠躬，Esc 取消', nobody_near: '附近沒有其他人',
    parts: ['深夜', '黎明前', '清晨', '上午', '正午', '午後', '黃昏', '夜', '深夜'], sc: '{z}時 · {d}',
  },
  en: {
    portal_in: "{place}: {n} here now", // 走近传送入口时那张图的真实人数（amzzoo/temple#414 第 4 步）
    map_nalanda: "Nalanda", map_bamboo: "Bamboo Grove", go_to: "Go to {place}", go_going: "Going to {place}…", go_target: "You can't go there from here", go_wait: "You just travelled. Please wait a moment", go_worship: "Finish your bows first", go_busy: "The gate is busy. Try again in {s} s", // 多地图传送（amzzoo/temple#414）
    lecture_title: "Lecture hall", lecture_start: "Start listening", lecture_stop: "Stop listening", lecture_retry: "Retry", lecture_offline: "Connecting. Please wait.", lecture_error: "Unable to play this recording. Please retry.",
    lecture_wait: "Next session: {t}", lecture_listening: "Listening in sync with the hall", lecture_loading: "Joining the session…", lecture_join: "Start listening to join the current session", lecture_empty: "No program scheduled", lecture_recorded: "Recorded", lecture_far: "Walk near the lecture hall or the open-air teaching ground to hear it", lecture_links: "Listen elsewhere (leaves this site, opens a new tab)", lecture_unlock: "Turn on sound", lecture_unlock_hint: "The browser has not allowed sound on this page yet. Press “Turn on sound” to listen", lecture_stopped: "Stopped. Press “Start listening” to hear it again",
    env_title: "Environment preview", env_note: "Test preview. Changes only the view in this window.", env_dawn: "Sunrise", env_noon: "Noon", env_dusk: "Sunset",
    env_night: "Night", env_weather: "Weather", env_reset: "Live / default", env_active: "Preview {t} · {w}", weather_clear: "Clear", weather_overcast: "Overcast", weather_rain: "Rain", weather_fog: "Fog",
    _n: 'English', _html: 'en', name: 'Jingshan Temple', plaque: '静 山 寺', tagline: 'A small temple in the mountains<br>Sit quietly, together', enter: 'Enter', tip: 'Best with headphones',
    full: 'The temple is full ({n} people). Please come back a little later.', busy: 'Too many people from this network are already here. Please come back later.', origin: 'Please enter through the official Jingshan Temple address', version: 'Jingshan Temple has been updated. Please refresh.', replaced: 'Jingshan Temple is open in another window', refresh: 'Refresh', flood: 'Too many actions, so you were disconnected. Please refresh later.',
    watch_btn: 'Watch', watching: 'Watching: the temple is full ({n} people). You have no cushion of your own and are not counted; the people you see near the gate are real. You are number {pos} in line; when a place frees up, people are invited in the order they joined the line.', watch_idle: 'Watching: the temple is full ({n} people). You have no cushion of your own and are not counted; the people you see near the gate are real. To go in, join the line; when a place frees up, people are invited in the order they joined.', watch_wait: 'Join the line', watch_idle_free: 'Watching: there are {free} free places now. Press “Join the line” to go in; if others are waiting, people go in the order they joined. You have not entered yet and are not counted; the people you see near the gate are real.', watch_unwait: 'Leave the line', watch_timeout: 'It was your turn but you did not enter, so you left the line. You can join again.', watch_line_full: 'The waiting line is full for now. Please try again later.', watch_line_busy: 'Too many people on this network are already in line. Please try again later.', watch_turn: 'It is your turn: a place is held for you for {s} seconds. Please enter.', watch_enter: 'Enter', watch_full: 'Still full. Please keep watching.', watch_http: 'Many people are watching: you see a shared view updated every {s} s ({age} s ago). You are not counted; everyone shown is a real person', watch_stale: 'Updates paused, retrying…', watch_live: 'Watch live', watch_http_pos: 'Many people are watching: you see a shared view updated every {s} s ({age} s ago). You are not counted; everyone shown is a real person. You are number {pos} in line: you will be invited in when it is your turn', watch_q_no: 'Many people are watching: you see a shared view updated every {s} s ({age} s ago). The waiting line is full for now; please come back later',
    queue: 'Many people are at the gate. Please wait a moment (you are number {n} in line).', connecting: 'Entering the temple…', offline: "Can't reach the temple right now. Retrying…", offline_act: "Not connected yet, so you can't do that right now",
    move_click: 'The temple is busy: for now, click the ground to walk (keyboard walking is paused).', move_free: 'Keyboard walking is available again.',
    demo_banner: 'Demo: the other people here are simulated, not real', demo_count: 'Demo',
    online: '{n} here now', door_in: 'You can go in · {n} inside', sound_on: 'Sound on', sound_off: 'Muted', time_btn: "Environment preview", time_slider: 'Time of day', lang_btn: 'Language', forum: 'Forum', forum_tip: 'Forum: discussion, suggestions and bug reports',
    a_incense: 'Incense', a_bell: 'Bell', a_worship: 'Prostrate', a_lamp: 'Lamp', a_sit: 'Sit', hint: 'Tap the ground to walk · Drag to look around', no_webgl: 'This browser cannot show the 3D temple (WebGL). Please use a recent Chrome, Edge, Safari or Firefox.', bow_pop: 'Bow to them',
    sit_t: 'Sit', sit_d: 'Choose a length of time. A bell begins your sitting,<br>and a bell ends it.', min: '{n} min', cancel: 'Cancel', lamp_t: 'Light a lamp', lamp_d: 'Your lamp will glow on the stand for an hour, for everyone to see.', lamp_ph: 'Write a wish (it stays with you, never uploaded or saved)', lamp_go: 'Light it',
    sit_run: 'Sitting', sit_stop: 'End',
    t_prev: 'Preview {t} · {sc}', t_now_label: 'Now · {sc}', t_now_btn: 'Back to now',
    slow_incense: 'Your incense is burning. Wait a moment before offering more.', slow_bell: 'The bell is still ringing. Wait a moment.', slow_worship: 'Rest a moment before prostrating again.', slow_lamp: 'Your lamp is lit. Wait a while before lighting another.', slow_wait: 'Wait a moment',
    mine_incense: 'Your incense is still burning', mine_lamp: 'Your lamp is still lit', full_incense: 'The incense burner is full. Please wait a little.', full_lamp: 'The lamp stand is full. Please wait a little.', pair_bow: 'You just bowed to them', gone: 'They have already left', away_target: 'They are away right now',
    lamp_done: 'Your lamp is lit. May your wish come true.', sit_done: 'Sitting complete · {m} min', sit_out: 'Sitting ended', my_cushion: 'This is your cushion', cushion_taken: 'Someone is already sitting on this cushion — try another', mat_taken: 'Someone is prostrating on this mat — wait a moment or use another', garden_sow: 'Seeds sown. They need water to grow', garden_water: 'Watered. The crop will grow slowly', garden_harvest: 'Harvested. The bed is free to sow again', garden_changed: 'Someone just tended this bed. Take another look', garden_growing: 'Still growing, ripe in about {m} min', garden_dry: 'The water jar is empty. Someone needs to fetch water', garden_tank: 'Water jar: {n} / {c}', water_fetch: 'Two buckets drawn. Carry them to the water jar at the north end of the garden', brick_pick: 'You picked up a brick. Carry it to the building site', brick_back: 'You put the brick back on the pile', brick_put: 'You set down a brick · {n} at the site', brick_site: 'The site has {n} bricks (up to {cap}). Pick one up at the pile first', full_brick: 'The site is full for now — no need to carry more', brick_empty: 'Pick up a brick at the pile first', water_back: 'The water went back into the well', water_empty: 'You are not carrying water. Draw some at the well first', full_water: 'The water jar is full', garden_pour: 'Poured into the water jar', sweep_done: 'Swept away a pile of leaves', sweep_all: 'This spot is clean now', sweep_clean: 'Already swept clean. Leaves will fall again in a while', bowed_you: 'Someone bowed to you', bow_back_btn: 'Bow back', bowed_back: 'They bowed back to you', med_bows: '{n} visitors bowed to you while you were sitting', circuit_t: 'Circle the stupa', circuit_d: 'Walk clockwise around the stupa, keeping it on your right. Tap anywhere else to stop.', laps: '{n} rounds', circuit_go: 'Circling the stupa: {n} rounds', circuit_done: 'Circling complete · {n} rounds',
    bell_morning: 'The morning bell rings', bell_evening: 'The evening bell rings', me: 'You',
    a_gassho: 'Palms together', a_muyu: 'Wooden fish', far: 'Too far away. Walk a little closer and try again.', blocked: 'You can\'t walk there', name_fmt: '{a} {b}',
    name_adj: ['Quiet', 'Distant', 'Gentle', 'Clear', 'Pale', 'Drifting', 'Hidden', 'Bright', 'Evening', 'Dawn', 'Soft', 'Mountain', 'Rain-washed', 'Moonlit', 'Slow', 'Little', 'Still', 'Silent', 'Summer', 'Autumn', 'Spring', 'Winter', 'Amber', 'Silver', 'Misty', 'Wandering', 'Humble', 'Tender', 'Calm', 'Deep', 'Starlit', 'Green'],
    name_noun: ['Stream', 'Cloud', 'Wind', 'Pine', 'Leaf', 'Bamboo', 'Brook', 'Snow', 'Star', 'Dew', 'Bell', 'Sparrow', 'Lotus', 'Stone', 'Lantern', 'Mist', 'River', 'Moon', 'Rain', 'Willow', 'Heron', 'Valley', 'Lake', 'Reed', 'Plum', 'Cedar', 'Crane', 'Pebble', 'Hill', 'Shore', 'Meadow', 'Ember'],
    sl_incense: 'incense|offer', sl_bell: 'bell|ring', sl_worship: 'worship|prostrate', sl_gassho: 'gassho|palms', sl_muyu: 'muyu|woodenfish', sl_bow: 'bow', sl_lamp: 'lamp|light', sl_sit: 'sit|meditate', sl_help: 'help|commands', sl_key: 'key|keys', cmd_ph: 'Type a command, e.g. /bow or /help', cmd_label: 'Action command', no_chat: 'There is no chat here. Only commands starting with / work', cmd_unknown: 'Unknown command: /{c}. Type /help to see all commands', cmd_help: 'Commands: {list}', pick_first: 'Select someone first (tap them, or press Tab)', key_set: 'Shortcut for {a} is now {k}', key_bad: 'A shortcut must be a single letter or digit', did_gassho: 'You put your palms together', did_muyu: 'You strike the wooden fish',
    scene_label: 'Temple courtyard. Press Tab to select people nearby, Enter to bow',
    sel_who: 'Selected: {name}, about {m} m away. Press Enter to bow, Esc to cancel', nobody_near: 'No one else is nearby',
    parts: ['Late night', 'Before dawn', 'Early morning', 'Morning', 'Midday', 'Afternoon', 'Dusk', 'Night', 'Late night'], sc: '{d}',
  },
  th: {
    portal_in: "ไป{place} ตอนนี้มี {n} คน", // 走近传送入口时那张图的真实人数（amzzoo/temple#414 第 4 步）
    map_nalanda: "นาลันทา", map_bamboo: "เวฬุวัน", go_to: "ไปยัง{place}", go_going: "กำลังไป{place}…", go_target: "ไปที่นั่นจากที่นี่ไม่ได้", go_wait: "เพิ่งเดินทางมา โปรดรอสักครู่", go_worship: "กราบให้เสร็จก่อน", go_busy: "ประตูคนแน่น ลองใหม่ใน {s} วินาที", // 多地图传送（amzzoo/temple#414）
    lecture_title: "หอบรรยายธรรม", lecture_start: "เริ่มฟัง", lecture_stop: "หยุดฟัง", lecture_retry: "ลองอีกครั้ง", lecture_offline: "กำลังเชื่อมต่อ โปรดรอสักครู่", lecture_error: "ยังเล่นสื่อนี้ไม่ได้ โปรดลองอีกครั้ง",
    lecture_wait: "ครั้งถัดไป: {t}", lecture_listening: "กำลังฟังพร้อมกับหอบรรยาย", lecture_loading: "กำลังเข้าร่วม…", lecture_join: "กดเริ่มฟังเพื่อเข้าร่วมช่วงที่กำลังบรรยาย", lecture_empty: "ยังไม่มีกำหนดการ", lecture_recorded: "บันทึกไว้", lecture_far: "เดินเข้าใกล้ศาลาเทศน์หรือลานแสดงธรรมกลางแจ้งก็จะได้ยิน", lecture_links: "ฟังที่เว็บไซต์อื่น (ออกจากเว็บนี้ เปิดแท็บใหม่)", lecture_unlock: "เปิดเสียง", lecture_unlock_hint: "เบราว์เซอร์ยังไม่อนุญาตให้หน้านี้เล่นเสียง กด “เปิดเสียง” เพื่อฟัง", lecture_stopped: "หยุดแล้ว กด “เริ่มฟัง” เพื่อฟังอีกครั้ง",
    env_title: "ตัวอย่างสภาพแวดล้อม", env_note: "ตัวอย่างทดสอบ เปลี่ยนเฉพาะภาพในหน้าต่างนี้", env_dawn: "พระอาทิตย์ขึ้น", env_noon: "เที่ยงวัน", env_dusk: "พระอาทิตย์ตก",
    env_night: "กลางคืน", env_weather: "สภาพอากาศ", env_reset: "เวลาจริง / ค่าเริ่มต้น", env_active: "ตัวอย่าง {t} · {w}", weather_clear: "ท้องฟ้าแจ่มใส", weather_overcast: "เมฆครึ้ม", weather_rain: "ฝน", weather_fog: "หมอก",
    _n: 'ไทย', _html: 'th', name: 'วัดจิ้งซาน', plaque: '静 山 寺', tagline: 'วัดเล็ก ๆ กลางขุนเขา<br>นั่งสงบนิ่งไปด้วยกัน', enter: 'เข้าวัด', tip: 'ใส่หูฟังจะได้บรรยากาศดีที่สุด',
    full: 'ในวัดเต็มแล้ว ({n} คน) โปรดกลับมาใหม่ภายหลัง', busy: 'มีผู้คนจากเครือข่ายนี้อยู่ในวัดมากเกินไป โปรดกลับมาใหม่ภายหลัง', origin: 'โปรดเข้าผ่านที่อยู่เว็บทางการของวัดจิ้งซาน', version: 'วัดจิ้งซานมีการอัปเดต โปรดรีเฟรชหน้า', replaced: 'วัดจิ้งซานเปิดอยู่ในหน้าต่างอื่น', refresh: 'รีเฟรช', flood: 'ทำรายการถี่เกินไป การเชื่อมต่อถูกตัด โปรดรีเฟรชภายหลัง',
    watch_btn: 'ชมจากด้านนอก', watching: 'กำลังชม: ในวัดเต็มแล้ว ({n} คน) คุณไม่มีเบาะของตัวเองและไม่ถูกนับรวม ผู้คนที่เห็นใกล้ประตูวัดเป็นคนจริง คุณอยู่ลำดับที่ {pos} เมื่อมีที่ว่างจะเชิญเข้าวัดตามลำดับการต่อคิว', watch_idle: 'กำลังชม: ในวัดเต็มแล้ว ({n} คน) คุณไม่มีเบาะของตัวเองและไม่ถูกนับรวม ผู้คนที่เห็นใกล้ประตูวัดเป็นคนจริง หากอยากเข้าวัดให้ต่อคิว เมื่อมีที่ว่างจะเชิญตามลำดับการต่อคิว', watch_wait: 'ต่อคิวเข้าวัด', watch_idle_free: 'กำลังชม: ตอนนี้มีที่ว่าง {free} ที่ กด “ต่อคิวเข้าวัด” เพื่อเข้าไปได้ ถ้ามีคนรออยู่จะเข้าตามลำดับการต่อคิว คุณยังไม่ได้เข้าวัดและไม่ถูกนับรวม ผู้คนที่เห็นใกล้ประตูวัดเป็นคนจริง', watch_unwait: 'ออกจากคิว', watch_timeout: 'ถึงคิวแล้วแต่ไม่ได้เข้าวัด จึงออกจากคิวแล้ว ต่อคิวใหม่ได้', watch_line_full: 'คิวเต็มแล้ว ยังต่อคิวไม่ได้ กรุณาลองใหม่ภายหลัง', watch_line_busy: 'มีคนจากเครือข่ายนี้ต่อคิวมากเกินไป ยังต่อคิวไม่ได้ กรุณาลองใหม่ภายหลัง', watch_turn: 'ถึงคิวของคุณแล้ว: กันที่ไว้ให้ {s} วินาที โปรดเข้าวัด', watch_enter: 'เข้าวัด', watch_full: 'ยังเต็มอยู่ โปรดชมต่อ', watch_http: 'มีผู้ชมจำนวนมาก: คุณเห็นภาพเดียวกับทุกคนซึ่งอัปเดตทุก {s} วินาที ({age} วินาทีที่แล้ว) ไม่นับรวมในจำนวนคน ทุกคนในภาพเป็นคนจริง', watch_stale: 'หยุดอัปเดตชั่วคราว กำลังลองใหม่…', watch_live: 'ดูแบบสด', watch_http_pos: 'มีผู้ชมจำนวนมาก: คุณเห็นภาพเดียวกับทุกคนซึ่งอัปเดตทุก {s} วินาที ({age} วินาทีที่แล้ว) ไม่นับรวมในจำนวนคน ทุกคนในภาพเป็นคนจริง คุณอยู่ลำดับที่ {pos} ในคิว: เมื่อถึงคิวจะเชิญคุณเข้า', watch_q_no: 'มีผู้ชมจำนวนมาก: คุณเห็นภาพเดียวกับทุกคนซึ่งอัปเดตทุก {s} วินาที ({age} วินาทีที่แล้ว) ตอนนี้คิวเต็ม โปรดกลับมาใหม่ภายหลัง',
    queue: 'มีผู้คนรออยู่หน้าประตูวัดมาก โปรดรอสักครู่ (คุณอยู่ลำดับที่ {n})', connecting: 'กำลังเข้าวัด…', offline: 'ยังเชื่อมต่อวัดไม่ได้ กำลังลองใหม่…', offline_act: 'ยังไม่ได้เชื่อมต่อ จึงยังทำไม่ได้ในตอนนี้',
    move_click: 'ตอนนี้วัดมีผู้คนมาก ชั่วคราวให้คลิกที่พื้นเพื่อเดิน (ปิดการเดินด้วยแป้นพิมพ์ไว้ก่อน)', move_free: 'เดินด้วยแป้นพิมพ์ได้อีกครั้งแล้ว',
    demo_banner: 'โหมดตัวอย่าง: คนอื่นในวัดเป็นการจำลอง ไม่ใช่คนจริง', demo_count: 'ตัวอย่าง',
    online: 'ขณะนี้มี {n} คนในวัด', door_in: 'เข้าไปได้ ข้างในมี {n} คน', sound_on: 'เปิดเสียง', sound_off: 'ปิดเสียง', time_btn: "ตัวอย่างสภาพแวดล้อม", time_slider: 'ช่วงเวลา', lang_btn: 'ภาษา', forum: 'เว็บบอร์ด', forum_tip: 'เว็บบอร์ด: พูดคุย เสนอแนะ และแจ้งปัญหา',
    a_incense: 'ธูป', a_bell: 'ระฆัง', a_worship: 'กราบ', a_lamp: 'ประทีป', a_sit: 'สมาธิ', hint: 'แตะพื้นเพื่อเดินไป · ลากเพื่อหมุนมุมมอง', no_webgl: 'เบราว์เซอร์นี้แสดงภาพ 3D (WebGL) ไม่ได้ กรุณาใช้ Chrome, Edge, Safari หรือ Firefox รุ่นล่าสุด', bow_pop: 'ไหว้',
    sit_t: 'นั่งสมาธิ', sit_d: 'เลือกระยะเวลา เริ่มเมื่อระฆังดัง<br>และจบเมื่อระฆังดังอีกครั้ง', min: '{n} นาที', cancel: 'ยกเลิก', lamp_t: 'จุดประทีป', lamp_d: 'ประทีปจะส่องสว่างบนแท่นหนึ่งชั่วโมง ทุกคนมองเห็นได้', lamp_ph: 'เขียนคำอธิษฐาน (เก็บไว้ในใจคุณเท่านั้น ไม่มีการอัปโหลดหรือบันทึก)', lamp_go: 'จุด',
    sit_run: 'กำลังนั่งสมาธิ', sit_stop: 'ออกจากสมาธิ',
    t_prev: 'ตัวอย่าง {t} · {sc}', t_now_label: 'ขณะนี้ · {sc}', t_now_btn: 'กลับสู่ปัจจุบัน',
    slow_incense: 'จุดธูปแล้ว โปรดรอสักครู่ก่อนจุดอีก', slow_bell: 'เสียงระฆังยังกังวานอยู่ โปรดรอสักครู่', slow_worship: 'พักสักครู่ก่อนกราบอีกครั้ง', slow_lamp: 'จุดประทีปแล้ว โปรดรอสักพักก่อนจุดดวงใหม่', slow_wait: 'โปรดรอสักครู่',
    mine_incense: 'ธูปของคุณยังจุดอยู่', mine_lamp: 'ประทีปของคุณยังสว่างอยู่', full_incense: 'กระถางธูปเต็มแล้ว โปรดรอสักครู่', full_lamp: 'แท่นประทีปเต็มแล้ว โปรดรอสักครู่', pair_bow: 'คุณเพิ่งไหว้อีกฝ่ายไป', gone: 'อีกฝ่ายออกไปแล้ว', away_target: 'อีกฝ่ายไม่อยู่ชั่วคราว',
    lamp_done: 'จุดประทีปแล้ว ขอให้สมดังปรารถนา', sit_done: 'นั่งสมาธิครบ · {m} นาที', sit_out: 'ออกจากสมาธิแล้ว', my_cushion: 'นี่คือเบาะของคุณ', cushion_taken: 'มีคนนั่งเบาะนี้อยู่แล้ว ลองเบาะอื่นนะ', mat_taken: 'มีคนกำลังกราบบนเบาะนี้อยู่ รอสักครู่หรือใช้เบาะอื่น', garden_sow: 'หว่านเมล็ดแล้ว ต้องรดน้ำจึงจะงอก', garden_water: 'รดน้ำแล้ว ผักจะค่อย ๆ โต', garden_harvest: 'เก็บผักแล้ว แปลงว่างพร้อมปลูกใหม่', garden_changed: 'มีคนเพิ่งดูแลแปลงนี้ ลองดูอีกครั้ง', garden_growing: 'ผักยังโตอยู่ อีกราว {m} นาทีจะสุก', garden_dry: 'โอ่งน้ำว่างแล้ว ต้องรอคนไปตักน้ำมา', garden_tank: 'โอ่งน้ำ: {n} / {c}', water_fetch: 'ตักน้ำได้สองถังแล้ว หาบไปเทในโอ่งทางเหนือของสวนผัก', brick_pick: 'ยกอิฐขึ้นหนึ่งก้อน นำไปวางที่ไซต์ก่อสร้าง', brick_back: 'วางอิฐคืนกองแล้ว', brick_put: 'วางอิฐหนึ่งก้อน · ที่ไซต์มี {n} ก้อน', brick_site: 'ที่ไซต์มีอิฐ {n} ก้อน (สูงสุด {cap}) ไปยกอิฐที่กองก่อน', full_brick: 'ไซต์ก่อสร้างเต็มแล้ว ยังไม่ต้องขน', brick_empty: 'ไปยกอิฐที่กองก่อน', water_back: 'เทน้ำกลับลงบ่อแล้ว', water_empty: 'ยังไม่ได้หาบน้ำ ไปตักที่บ่อก่อน', full_water: 'โอ่งน้ำเต็มแล้ว', garden_pour: 'เทลงโอ่งแล้ว', sweep_done: 'กวาดใบไม้ไปหนึ่งกอง', sweep_all: 'ตรงนี้สะอาดแล้ว', sweep_clean: 'ตรงนี้กวาดสะอาดแล้ว อีกสักพักใบไม้จะร่วงลงมาอีก', bowed_you: 'มีผู้มาเยือนไหว้คุณ', bow_back_btn: 'ไหว้ตอบ', bowed_back: 'อีกฝ่ายไหว้ตอบคุณ', med_bows: 'ระหว่างนั่งสมาธิ มีผู้มาเยือน {n} คนไหว้คุณ', circuit_t: 'เวียนรอบสถูป', circuit_d: 'เดินเวียนขวารอบสถูป ให้สถูปอยู่ทางขวามือ แตะที่อื่นเพื่อหยุด', laps: '{n} รอบ', circuit_go: 'เริ่มเวียนรอบสถูป: {n} รอบ', circuit_done: 'เวียนรอบสถูปครบ · {n} รอบ',
    bell_morning: 'ระฆังยามเช้าดังขึ้น', bell_evening: 'ระฆังยามเย็นดังขึ้น', me: 'คุณ',
    a_gassho: 'พนมมือ', a_muyu: 'เคาะมู่หยู', far: 'อยู่ไกลเกินไป เดินเข้าไปใกล้อีกนิดแล้วลองใหม่', blocked: 'เดินไปตรงนั้นไม่ได้', name_fmt: '{b}{a}',
    name_adj: ['เงียบสงบ', 'แห่งภูเขาไกล', 'แผ่วเบา', 'ใสสะอาด', 'จางจาง', 'ล่องลอย', 'ซ่อนเร้น', 'สดใส', 'ยามเย็น', 'ยามรุ่ง', 'นุ่มนวล', 'แห่งขุนเขา', 'หลังฝน', 'ใต้แสงจันทร์', 'เชื่องช้า', 'น้อย', 'นิ่งสงบ', 'ไร้เสียง', 'ฤดูร้อน', 'ฤดูใบไม้ร่วง', 'ฤดูใบไม้ผลิ', 'ฤดูหนาว', 'สีอำพัน', 'สีเงิน', 'ในม่านหมอก', 'พเนจร', 'ถ่อมตน', 'อ่อนโยน', 'สงบเย็น', 'ลึกซึ้ง', 'ใต้แสงดาว', 'เขียวขจี'],
    name_noun: ['สายน้ำ', 'เมฆ', 'สายลม', 'ต้นสน', 'ใบไม้', 'ต้นไผ่', 'ลำธาร', 'หิมะ', 'ดวงดาว', 'น้ำค้าง', 'เสียงระฆัง', 'นกกระจอก', 'ดอกบัว', 'ก้อนหิน', 'โคมไฟ', 'สายหมอก', 'แม่น้ำ', 'ดวงจันทร์', 'สายฝน', 'ต้นหลิว', 'นกกระสา', 'หุบเขา', 'ทะเลสาบ', 'ต้นอ้อ', 'ดอกเหมย', 'ต้นซีดาร์', 'นกกระเรียน', 'ก้อนกรวด', 'เนินเขา', 'ชายฝั่ง', 'ทุ่งหญ้า', 'ถ่านไฟ'],
    sl_incense: 'จุดธูป|ธูป', sl_bell: 'ตีระฆัง|ระฆัง', sl_worship: 'กราบ|กราบสามครั้ง', sl_gassho: 'พนมมือ', sl_muyu: 'มู่หยู|เคาะมู่หยู', sl_bow: 'ไหว้|โค้งคำนับ', sl_lamp: 'จุดโคม|โคม', sl_sit: 'นั่งสมาธิ|สมาธิ', sl_help: 'ช่วยเหลือ|คำสั่ง', sl_key: 'ปุ่มลัด', cmd_ph: 'พิมพ์คำสั่ง เช่น /ไหว้ หรือ /ช่วยเหลือ', cmd_label: 'คำสั่ง', no_chat: 'ที่นี่ไม่มีการแชท ใช้ได้เฉพาะคำสั่งที่ขึ้นต้นด้วย /', cmd_unknown: 'ไม่มีคำสั่งนี้: /{c} พิมพ์ /ช่วยเหลือ เพื่อดูคำสั่งทั้งหมด', cmd_help: 'คำสั่ง: {list}', pick_first: 'เลือกใครสักคนก่อน (แตะที่คนนั้น หรือกด Tab)', key_set: 'ปุ่มลัดของ {a} เปลี่ยนเป็น {k} แล้ว', key_bad: 'ปุ่มลัดต้องเป็นตัวอักษรหรือตัวเลขหนึ่งตัว', did_gassho: 'คุณพนมมือ', did_muyu: 'คุณเคาะมู่หยู',
    scene_label: 'ลานวัด กด Tab เพื่อเลือกคนที่อยู่ใกล้ทีละคน กด Enter เพื่อโค้งคำนับ',
    sel_who: 'เลือกแล้ว: {name} ห่างประมาณ {m} เมตร กด Enter เพื่อโค้งคำนับ กด Esc เพื่อยกเลิก', nobody_near: 'ไม่มีใครอยู่ใกล้ ๆ',
    parts: ['ดึก', 'ก่อนรุ่งสาง', 'เช้าตรู่', 'ช่วงเช้า', 'เที่ยง', 'บ่าย', 'พลบค่ำ', 'กลางคืน', 'ดึก'], sc: '{d}',
  },
  vi: {
    portal_in: "Đến {place}: hiện có {n} người", // 走近传送入口时那张图的真实人数（amzzoo/temple#414 第 4 步）
    map_nalanda: "Nalanda", map_bamboo: "Trúc Lâm Tinh Xá", go_to: "Đến {place}", go_going: "Đang đến {place}…", go_target: "Không thể đi đến đó từ đây", go_wait: "Bạn vừa di chuyển, xin đợi một chút", go_worship: "Lạy xong rồi hãy đi", go_busy: "Cổng đang đông, thử lại sau {s} giây", // 多地图传送（amzzoo/temple#414）
    lecture_title: "Giảng đường", lecture_start: "Bắt đầu nghe", lecture_stop: "Dừng nghe", lecture_retry: "Thử lại", lecture_offline: "Đang kết nối. Xin chờ.", lecture_error: "Chưa phát được bản ghi. Vui lòng thử lại.",
    lecture_wait: "Buổi tiếp theo: {t}", lecture_listening: "Đang nghe đồng bộ với giảng đường", lecture_loading: "Đang tham gia…", lecture_join: "Bắt đầu nghe để theo buổi giảng hiện tại", lecture_empty: "Chưa có chương trình", lecture_recorded: "Bản ghi", lecture_far: "Đến gần giảng đường hoặc pháp đường ngoài trời là nghe được", lecture_links: "Nghe ở trang khác (rời trang này, mở thẻ mới)", lecture_unlock: "Bật âm thanh", lecture_unlock_hint: "Trình duyệt chưa cho trang này phát âm thanh. Bấm “Bật âm thanh” để nghe", lecture_stopped: "Đã dừng. Bấm “Bắt đầu nghe” để nghe lại",
    env_title: "Xem trước môi trường", env_note: "Bản xem thử, chỉ thay đổi hình ảnh trong cửa sổ này.", env_dawn: "Bình minh", env_noon: "Giữa trưa", env_dusk: "Hoàng hôn",
    env_night: "Ban đêm", env_weather: "Thời tiết", env_reset: "Thời gian thực / mặc định", env_active: "Xem thử {t} · {w}", weather_clear: "Trời quang", weather_overcast: "Âm u", weather_rain: "Mưa", weather_fog: "Sương mù",
    _n: 'Tiếng Việt', _html: 'vi', name: 'Tĩnh Sơn Tự', plaque: '静 山 寺', tagline: 'Một ngôi chùa nhỏ giữa núi<br>Lặng lẽ ngồi cùng nhau', enter: 'Vào chùa', tip: 'Đeo tai nghe để cảm nhận trọn vẹn',
    full: 'Chùa đã đủ người ({n} người). Xin quay lại sau.', busy: 'Có quá nhiều người từ mạng này đang ở chùa. Xin quay lại sau.', origin: 'Xin vào từ địa chỉ chính thức của Tĩnh Sơn Tự', version: 'Tĩnh Sơn Tự đã được cập nhật. Xin tải lại trang.', replaced: 'Tĩnh Sơn Tự đang mở ở một cửa sổ khác', refresh: 'Tải lại', flood: 'Thao tác quá nhanh nên đã bị ngắt kết nối. Xin tải lại trang sau.',
    watch_btn: 'Chiêm ngưỡng', watching: 'Đang chiêm ngưỡng: chùa đã đủ người ({n} người). Bạn không có bồ đoàn riêng và không được tính vào số người; những người bạn thấy gần cổng là người thật. Bạn đang ở vị trí thứ {pos} trong hàng chờ; khi có chỗ trống sẽ mời vào theo thứ tự xếp hàng.', watch_idle: 'Đang chiêm ngưỡng: chùa đã đủ người ({n} người). Bạn không có bồ đoàn riêng và không được tính vào số người; những người bạn thấy gần cổng là người thật. Muốn vào chùa hãy xếp hàng; khi có chỗ trống sẽ mời vào theo thứ tự xếp hàng.', watch_wait: 'Xếp hàng vào chùa', watch_idle_free: 'Đang chiêm ngưỡng: hiện có {free} chỗ trống. Bấm “Xếp hàng vào chùa” để vào; nếu có người đang chờ thì vào theo thứ tự xếp hàng. Bạn chưa vào chùa nên không được tính; những người bạn thấy gần cổng là người thật.', watch_unwait: 'Rời hàng chờ', watch_timeout: 'Đã đến lượt nhưng bạn chưa vào nên đã rời hàng chờ. Bạn có thể xếp hàng lại.', watch_line_full: 'Hàng chờ đã đầy, tạm thời chưa xếp được. Vui lòng thử lại sau.', watch_line_busy: 'Quá nhiều người từ mạng này đang xếp hàng, tạm thời chưa xếp được. Vui lòng thử lại sau.', watch_turn: 'Đến lượt bạn: chỗ được giữ cho bạn trong {s} giây, xin mời vào chùa.', watch_enter: 'Vào chùa', watch_full: 'Vẫn còn đầy, xin tiếp tục chiêm ngưỡng.', watch_http: 'Rất đông người đang chiêm ngưỡng: bạn xem hình ảnh chung, cập nhật mỗi {s} giây ({age} giây trước). Bạn không được tính vào số người; mọi người trong hình đều là người thật', watch_stale: 'Tạm dừng cập nhật, đang thử lại…', watch_live: 'Xem trực tiếp', watch_http_pos: 'Rất đông người đang chiêm ngưỡng: bạn xem hình ảnh chung, cập nhật mỗi {s} giây ({age} giây trước). Bạn không được tính vào số người; mọi người trong hình đều là người thật. Bạn đứng thứ {pos} trong hàng chờ: đến lượt bạn sẽ được mời vào', watch_q_no: 'Rất đông người đang chiêm ngưỡng: bạn xem hình ảnh chung, cập nhật mỗi {s} giây ({age} giây trước). Hàng chờ hiện đã đầy, vui lòng quay lại sau',
    queue: 'Trước cổng chùa đang đông người, xin đợi một lát (bạn đứng thứ {n}).', connecting: 'Đang vào chùa…', offline: 'Tạm thời chưa kết nối được với chùa, đang thử lại…', offline_act: 'Chưa kết nối, tạm thời chưa thể làm việc này',
    move_click: 'Chùa đang đông người: tạm thời hãy bấm xuống đất để đi (tạm tắt đi bằng bàn phím).', move_free: 'Đã có thể đi bằng bàn phím trở lại.',
    demo_banner: 'Chế độ thử: những người khác ở đây là mô phỏng, không phải người thật', demo_count: 'Thử',
    online: '{n} người đang ở chùa', door_in: 'Có thể vào · bên trong có {n} người', sound_on: 'Đang bật âm thanh', sound_off: 'Đã tắt âm thanh', time_btn: "Xem trước môi trường", time_slider: 'Thời khắc', lang_btn: 'Ngôn ngữ', forum: 'Diễn đàn', forum_tip: 'Diễn đàn: trao đổi, góp ý và báo lỗi',
    a_incense: 'Hương', a_bell: 'Chuông', a_worship: 'Lễ bái', a_lamp: 'Đèn', a_sit: 'Thiền', hint: 'Chạm mặt đất để đi tới · Kéo để xoay góc nhìn', no_webgl: 'Trình duyệt này không hiển thị được hình 3D (WebGL). Hãy dùng Chrome, Edge, Safari hoặc Firefox bản mới.', bow_pop: 'Cúi chào',
    sit_t: 'Ngồi thiền', sit_d: 'Chọn thời gian. Bắt đầu khi tiếng chuông vang lên,<br>kết thúc khi chuông vang lần nữa.', min: '{n} phút', cancel: 'Hủy', lamp_t: 'Thắp một ngọn đèn', lamp_d: 'Đèn sẽ sáng trên đài trong một giờ, mọi người đều thấy.', lamp_ph: 'Viết điều ước (chỉ ở trong lòng bạn, không tải lên, không lưu lại)', lamp_go: 'Thắp đèn',
    sit_run: 'Đang ngồi thiền', sit_stop: 'Xả thiền',
    t_prev: 'Xem trước {t} · {sc}', t_now_label: 'Bây giờ · {sc}', t_now_btn: 'Về hiện tại',
    slow_incense: 'Hương đã thắp, xin đợi một lát', slow_bell: 'Tiếng chuông còn ngân, xin đợi một lát', slow_worship: 'Nghỉ một lát rồi hãy lễ tiếp', slow_lamp: 'Đèn đã thắp, xin đợi một lúc rồi hãy thắp thêm', slow_wait: 'Xin đợi một lát',
    mine_incense: 'Nén hương của bạn vẫn đang cháy', mine_lamp: 'Ngọn đèn của bạn vẫn đang sáng', full_incense: 'Lư hương đã đầy, xin đợi một lát', full_lamp: 'Đài đèn đã đầy, xin đợi một lát', pair_bow: 'Bạn vừa cúi chào người ấy', gone: 'Người ấy đã rời đi', away_target: 'Người ấy đang tạm vắng',
    lamp_done: 'Đèn đã thắp, cầu mong điều ước thành tựu', sit_done: 'Ngồi thiền viên mãn · {m} phút', sit_out: 'Đã xả thiền', my_cushion: 'Đây là bồ đoàn của bạn', cushion_taken: 'Bồ đoàn này đã có người ngồi, hãy chọn chỗ khác', mat_taken: 'Có người đang lễ bái trên tấm đệm này, chờ một chút hoặc dùng tấm khác', garden_sow: 'Đã gieo hạt, cần tưới nước mới lớn', garden_water: 'Đã tưới nước, rau sẽ lớn dần', garden_harvest: 'Đã thu hoạch, luống trống có thể gieo lại', garden_changed: 'Có người vừa chăm luống này, hãy xem lại', garden_growing: 'Rau đang lớn, khoảng {m} phút nữa là chín', garden_dry: 'Chum nước đã cạn, cần người gánh nước về', garden_tank: 'Chum nước: {n} / {c}', water_fetch: 'Đã múc hai thùng nước, gánh đến chum nước ở đầu bắc vườn rau', brick_pick: 'Đã nhấc một viên gạch, mang đến công trường đặt xuống', brick_back: 'Đã đặt gạch lại đống', brick_put: 'Đã đặt một viên gạch · công trường có {n} viên', brick_site: 'Công trường có {n} viên gạch (tối đa {cap}). Hãy lấy một viên ở đống gạch trước', full_brick: 'Công trường đã đủ gạch, tạm chưa cần mang', brick_empty: 'Hãy lấy một viên gạch ở đống gạch trước', water_back: 'Đã đổ nước lại vào giếng', water_empty: 'Bạn chưa gánh nước, hãy ra giếng múc trước', full_water: 'Chum nước đã đầy', garden_pour: 'Đã đổ vào chum nước', sweep_done: 'Đã quét đi một đống lá', sweep_all: 'Chỗ này đã sạch', sweep_clean: 'Chỗ này đã quét sạch, lát nữa lá sẽ lại rơi', bowed_you: 'Có người cúi chào bạn', bow_back_btn: 'Chào lại', bowed_back: 'Người ấy đã chào lại bạn', med_bows: 'Trong lúc bạn ngồi thiền, có {n} người cúi chào bạn', circuit_t: 'Đi nhiễu tháp', circuit_d: 'Đi theo chiều kim đồng hồ quanh tháp, tháp ở bên tay phải. Chạm chỗ khác để dừng.', laps: '{n} vòng', circuit_go: 'Bắt đầu đi nhiễu: {n} vòng', circuit_done: 'Đi nhiễu viên mãn · {n} vòng',
    bell_morning: 'Chuông sớm vang lên', bell_evening: 'Chuông chiều vang lên', me: 'Bạn',
    a_gassho: 'Chắp tay', a_muyu: 'Gõ mõ', far: 'Còn xa quá, hãy đến gần thêm một chút rồi thử lại', blocked: 'Không đi tới đó được', name_fmt: '{b} {a}',
    name_adj: ['lặng lẽ', 'núi xa', 'dịu dàng', 'trong veo', 'nhạt nhòa', 'lãng đãng', 'ẩn mình', 'rạng rỡ', 'chiều tà', 'bình minh', 'khẽ khàng', 'miền núi', 'sau mưa', 'dưới trăng', 'chậm rãi', 'nhỏ bé', 'tĩnh lặng', 'im ắng', 'mùa hạ', 'mùa thu', 'mùa xuân', 'mùa đông', 'hổ phách', 'ánh bạc', 'mờ sương', 'lang thang', 'khiêm nhường', 'mềm mại', 'an nhiên', 'sâu thẳm', 'đầy sao', 'xanh biếc'],
    name_noun: ['Dòng nước', 'Mây', 'Gió', 'Cây thông', 'Chiếc lá', 'Cây trúc', 'Con suối', 'Tuyết', 'Vì sao', 'Giọt sương', 'Tiếng chuông', 'Chim sẻ', 'Hoa sen', 'Hòn đá', 'Ngọn đèn', 'Sương mù', 'Dòng sông', 'Vầng trăng', 'Cơn mưa', 'Cây liễu', 'Con diệc', 'Thung lũng', 'Mặt hồ', 'Cây sậy', 'Hoa mai', 'Cây tùng', 'Chim hạc', 'Viên sỏi', 'Ngọn đồi', 'Bến bờ', 'Đồng cỏ', 'Than hồng'],
    sl_incense: 'thắp hương|dâng hương', sl_bell: 'đánh chuông|chuông', sl_worship: 'lễ lạy|lạy', sl_gassho: 'chắp tay', sl_muyu: 'gõ mõ|mõ', sl_bow: 'cúi chào|chào', sl_lamp: 'thắp đèn|đèn', sl_sit: 'ngồi thiền|thiền', sl_help: 'trợ giúp|lệnh', sl_key: 'phím tắt', cmd_ph: 'Nhập lệnh, ví dụ /cúi chào hoặc /trợ giúp', cmd_label: 'Lệnh', no_chat: 'Ở đây không có trò chuyện. Chỉ dùng được lệnh bắt đầu bằng /', cmd_unknown: 'Không có lệnh này: /{c}. Nhập /trợ giúp để xem tất cả lệnh', cmd_help: 'Lệnh: {list}', pick_first: 'Hãy chọn một người trước (chạm vào họ, hoặc nhấn Tab)', key_set: 'Phím tắt của {a} đã đổi thành {k}', key_bad: 'Phím tắt phải là một chữ cái hoặc chữ số', did_gassho: 'Bạn chắp tay', did_muyu: 'Bạn gõ mõ',
    scene_label: 'Sân chùa. Nhấn Tab để lần lượt chọn người ở gần, Enter để cúi chào',
    sel_who: 'Đã chọn: {name}, cách khoảng {m} m. Nhấn Enter để cúi chào, Esc để hủy', nobody_near: 'Không có ai ở gần',
    parts: ['Khuya', 'Trước bình minh', 'Sáng sớm', 'Buổi sáng', 'Giữa trưa', 'Buổi chiều', 'Hoàng hôn', 'Buổi tối', 'Khuya'], sc: '{d}',
  },
  ja: {
    portal_in: "{place}へ（いま {n} 人）", // 走近传送入口时那张图的真实人数（amzzoo/temple#414 第 4 步）
    map_nalanda: "ナーランダー", map_bamboo: "竹林精舎", go_to: "{place}へ", go_going: "{place}へ向かっています…", go_target: "ここからは行けません", go_wait: "移動したばかりです。少しお待ちください", go_worship: "礼拝が終わってから行きましょう", go_busy: "山門が混んでいます。{s} 秒後にもう一度", // 多地图传送（amzzoo/temple#414）
    lecture_title: "講堂", lecture_start: "聴き始める", lecture_stop: "聴くのをやめる", lecture_retry: "再試行", lecture_offline: "接続中です。お待ちください。", lecture_error: "再生できません。もう一度お試しください。",
    lecture_wait: "次の講話：{t}", lecture_listening: "講堂と同じ進行で再生中", lecture_loading: "講話に参加しています…", lecture_join: "聴き始めると現在の進行に合流します", lecture_empty: "予定された講話はありません", lecture_recorded: "録画・録音", lecture_far: "講堂や屋外の説法場に近づくと聞こえます", lecture_links: "外部サイトで聞く（このサイトを離れ、新しいタブで開きます）", lecture_unlock: "音を出す", lecture_unlock_hint: "ブラウザがまだこのページの音声再生を許可していません。「音を出す」を押すと聞こえます", lecture_stopped: "停止しました。「聴き始める」を押すとまた聞けます",
    env_title: "環境プレビュー", env_note: "テスト表示。このウィンドウの見た目だけを変更します。", env_dawn: "日の出", env_noon: "正午", env_dusk: "日没",
    env_night: "夜間", env_weather: "天気", env_reset: "現在時刻・初期設定", env_active: "プレビュー {t} · {w}", weather_clear: "晴れ", weather_overcast: "曇り", weather_rain: "雨", weather_fog: "霧",
    _n: '日本語', _html: 'ja', name: '静山寺', plaque: '静 山 寺', tagline: '山の中の小さなお寺<br>みんなで静かに、ともに', enter: '参拝する', tip: 'ヘッドホンの使用がおすすめです',
    full: '満員です（{n} 人）。しばらくしてからお越しください。', busy: 'このネットワークからの参拝者が多すぎます。しばらくしてからお越しください', origin: '静山寺の正式なアドレスからお入りください', version: '静山寺が更新されました。ページを再読み込みしてください', replaced: '静山寺は別のウィンドウで開いています', refresh: '再読み込み', flood: '操作が多すぎるため、接続を切りました。しばらくしてから再読み込みしてください',
    watch_btn: '参観', watching: '参観中：満員です（{n} 人）。あなたの座布団はなく、人数にも数えません。山門の近くに見えるのは本当の参拝者です。順番待ち {pos} 番目です。空きができたら並んだ順にご案内します', watch_idle: '参観中：満員です（{n} 人）。あなたの座布団はなく、人数にも数えません。山門の近くに見えるのは本当の参拝者です。入るには順番待ちに並んでください。空きができたら並んだ順にご案内します', watch_wait: '順番待ちに並ぶ', watch_idle_free: '参観中：いま空きが {free} 人分あります。「順番待ちに並ぶ」を押すと入れます（待っている人がいれば並んだ順）。まだ入寺していないので人数には数えません。山門の近くに見えるのは本当の参拝者です', watch_unwait: '順番待ちをやめる', watch_timeout: '順番が来ましたが入寺しなかったため、順番待ちから外れました。もう一度並べます', watch_line_full: '順番待ちがいっぱいで、今は並べません。しばらくしてからお試しください', watch_line_busy: '同じネットワークから並んでいる人が多すぎて、今は並べません。しばらくしてからお試しください', watch_turn: '順番が来ました：席を {s} 秒間お取り置きしています。お寺にお入りください', watch_enter: '入寺', watch_full: 'まだ満員です。このまま参観してください', watch_http: '参観者が多いため、{s} 秒ごとに更新される共通の画面を表示しています（{age} 秒前）。人数には含まれません。映っているのはすべて実在の人です', watch_stale: '更新が止まっています。再試行中…', watch_live: 'ライブで見る', watch_http_pos: '参観者が多いため、{s} 秒ごとに更新される共通の画面を表示しています（{age} 秒前）。人数には含まれません。映っているのはすべて実在の人です。順番待ち {pos} 番目：順番が来たらご案内します', watch_q_no: '参観者が多いため、{s} 秒ごとに更新される共通の画面を表示しています（{age} 秒前）。順番待ちがいっぱいのため、しばらくしてからお越しください',
    queue: '山門の外が混み合っています。少しお待ちください（{n} 番目）', connecting: 'お寺に入っています…', offline: 'お寺につながりません。再接続しています…', offline_act: 'まだつながっていないため、いまはできません',
    move_click: 'お寺が混み合っているため、しばらくは地面をクリックして歩いてください（キーボードでの移動は一時停止中）', move_free: 'キーボードで歩けるようになりました',
    demo_banner: 'デモ：ここにいる他の人はシミュレーションで、実在の人ではありません', demo_count: 'デモ',
    online: 'いま {n} 人が参拝中', door_in: '中に入れます · いま {n} 人', sound_on: '音あり', sound_off: 'ミュート', time_btn: "環境プレビュー", time_slider: '時刻', lang_btn: '言語', forum: 'フォーラム', forum_tip: 'フォーラム：交流・ご意見・不具合の報告',
    a_incense: '焼香', a_bell: '鐘', a_worship: '礼拝', a_lamp: '灯明', a_sit: '坐禅', hint: '地面をタップして歩く · ドラッグで見回す', no_webgl: 'このブラウザでは 3D 画面（WebGL）を表示できません。最新の Chrome・Edge・Safari・Firefox をお使いください。', bow_pop: 'お辞儀する',
    sit_t: '坐禅', sit_d: '時間を選んでください。鐘の音で始まり、<br>もう一度鐘が鳴ったら終わりです。', min: '{n} 分', cancel: 'キャンセル', lamp_t: '灯明をともす', lamp_d: '灯明は一時間ともり、みんなに見えます。', lamp_ph: '願いごとを書く（あなたの心の中だけに。送信も保存もされません）', lamp_go: 'ともす',
    sit_run: '坐禅中', sit_stop: '終える',
    t_prev: 'プレビュー {t} · {sc}', t_now_label: 'いま · {sc}', t_now_btn: '現在に戻る',
    slow_incense: 'お線香をあげました。少し待ってからどうぞ', slow_bell: '鐘の余韻が残っています。少しお待ちください', slow_worship: '少し休んでから、もう一度礼拝を', slow_lamp: '灯明をともしました。しばらくしてからどうぞ', slow_wait: '少しお待ちください',
    mine_incense: 'あなたのお線香はまだ燃えています', mine_lamp: 'あなたの灯明はまだともっています', full_incense: '香炉がいっぱいです。少しお待ちください', full_lamp: '灯台がいっぱいです。少しお待ちください', pair_bow: 'さきほどお辞儀したばかりです', gone: 'その方はもう帰られました', away_target: 'その方はいま席を外しています',
    lamp_done: '灯明をともしました。願いが叶いますように', sit_done: '坐禅を終えました · {m} 分', sit_out: '坐禅を終えました', my_cushion: 'ここがあなたの坐蒲です', cushion_taken: 'この坐蒲にはもう人が座っています。別の坐蒲へどうぞ', mat_taken: 'この礼拝用の敷物では今だれかが礼拝しています。少し待つか、別の敷物へどうぞ', garden_sow: '種をまきました。水をやると育ちます', garden_water: '水をやりました。少しずつ育ちます', garden_harvest: '収穫しました。畝が空いたのでまた種をまけます', garden_changed: 'この畝はいま誰かが手入れしました。もう一度見てください', garden_growing: 'まだ育っています。あと約 {m} 分で実ります', garden_dry: '水がめが空です。誰かが水を運んでくるのを待ちましょう', garden_tank: '水がめ：{n} / {c}', water_fetch: '桶ふたつに水をくみました。畑の北の水がめまで運びましょう', brick_pick: 'れんがを一つ抱えました。工事場に置きに行きましょう', brick_back: 'れんがを山に戻しました', brick_put: 'れんがを一つ置きました · 工事場に {n} 個', brick_site: '工事場のれんがは {n} 個（最大 {cap}）：先にれんがの山で一つ抱えてください', full_brick: '工事場はいっぱいです。今は運ばなくて大丈夫です', brick_empty: '先にれんがの山で一つ抱えてください', water_back: '水を井戸に戻しました', water_empty: '水を担いでいません。まず井戸でくみましょう', full_water: '水がめはいっぱいです', garden_pour: '水がめに注ぎました', sweep_done: '落ち葉をひと山掃きました', sweep_all: 'ここはきれいになりました', sweep_clean: 'ここはもう掃き終わっています。しばらくするとまた葉が落ちてきます', bowed_you: 'ある参拝者があなたにお辞儀しました', bow_back_btn: 'お辞儀を返す', bowed_back: '相手がお辞儀を返しました', med_bows: '坐禅中に {n} 人があなたにお辞儀しました', circuit_t: '仏塔を巡る', circuit_d: '仏塔を右手に見て時計回りに巡ります。ほかの場所をタップすると止まります。', laps: '{n} 周', circuit_go: '仏塔を巡ります：{n} 周', circuit_done: '右繞を終えました · {n} 周',
    bell_morning: '朝の鐘が鳴りました', bell_evening: '夕べの鐘が鳴りました', me: 'あなた',
    a_gassho: '合掌', a_muyu: '木魚', far: '少し遠すぎます。もう少し近づいてからどうぞ', blocked: 'そこへは行けません', name_fmt: '{a}{b}',
    name_adj: ['慧', '静', '覚', '了', '円', '妙', '淳', '智', '弘', '真', '寂', '澄', '玄', '融', '慎', '守', '黙', '和', '恩', '崇', '謙', '徳', '達', '懐', '直', '寛', '澹', '悦', '善', '仁', '泰', '普'],
    name_noun: ['明', '安', '心', '雲', '林', '如', '曦', '然', '月', '峰', '禅', '泉', '定', '岩', '舟', '松', '嶼', '風', '野', '柏', '嵐', '萍', '霞', '梧', '竹', '晨', '谷', '湖', '葦', '暉', '泓', '鶴'],
    sl_incense: 'お焼香|焼香|線香', sl_bell: '鐘|鐘をつく', sl_worship: '礼拝|三拝', sl_gassho: '合掌', sl_muyu: '木魚', sl_bow: 'お辞儀|礼', sl_lamp: '灯明|灯', sl_sit: '坐禅|座禅|瞑想', sl_help: 'ヘルプ|コマンド', sl_key: 'ショートカット|キー', cmd_ph: 'コマンドを入力（例：/お辞儀、/ヘルプ）', cmd_label: 'コマンド', no_chat: 'ここではチャットはできません。/ で始まるコマンドだけ使えます', cmd_unknown: 'そのコマンドはありません：/{c}。/ヘルプ で一覧を表示', cmd_help: 'コマンド：{list}', pick_first: '先に相手を選んでください（タップするか Tab）', key_set: '{a} のショートカットを {k} にしました', key_bad: 'ショートカットは英数字 1 文字だけです', did_gassho: '合掌しました', did_muyu: '木魚を打ちました',
    scene_label: '境内の庭。Tab で近くの人を順に選び、Enter でお辞儀',
    sel_who: '選択中：{name}（約 {m} m）。Enter でお辞儀、Esc で取り消し', nobody_near: '近くにほかの人はいません',
    parts: ['深夜', '夜明け前', '早朝', '午前', '正午', '午後', '夕暮れ', '夜', '深夜'], sc: '{z}の刻 · {d}',
  },
  ko: {
    portal_in: "{place}(으)로 · 지금 {n}명", // 走近传送入口时那张图的真实人数（amzzoo/temple#414 第 4 步）
    map_nalanda: "날란다", map_bamboo: "죽림정사", go_to: "{place}(으)로", go_going: "{place}(으)로 가는 중…", go_target: "여기서는 갈 수 없어요", go_wait: "방금 이동했어요. 잠시 후에 가세요", go_worship: "절을 마치고 가세요", go_busy: "산문이 붐벼요. {s}초 후에 다시", // 多地图传送（amzzoo/temple#414）
    lecture_title: "강당", lecture_start: "듣기 시작", lecture_stop: "듣기 중지", lecture_retry: "다시 시도", lecture_offline: "연결 중입니다. 잠시 기다려 주세요.", lecture_error: "재생할 수 없습니다. 다시 시도해 주세요.",
    lecture_wait: "다음 강의: {t}", lecture_listening: "강당과 같은 진행으로 듣는 중", lecture_loading: "강의에 참여하는 중…", lecture_join: "듣기를 시작하면 현재 진행에 맞춰집니다", lecture_empty: "예정된 강의가 없습니다", lecture_recorded: "녹화·녹음", lecture_far: "강당이나 야외 설법장에 가까이 가면 들려요", lecture_links: "다른 사이트에서 듣기 (이 사이트를 떠나 새 탭에서 열려요)", lecture_unlock: "소리 켜기", lecture_unlock_hint: "브라우저가 아직 이 페이지의 소리 재생을 허용하지 않았어요. 「소리 켜기」를 누르면 들려요", lecture_stopped: "멈췄어요. 「듣기 시작」을 누르면 다시 들어요",
    env_title: "환경 미리 보기", env_note: "시험용 미리 보기이며 이 창의 화면만 바뀝니다.", env_dawn: "일출", env_noon: "정오", env_dusk: "일몰",
    env_night: "밤", env_weather: "날씨", env_reset: "현재 시각 / 기본값", env_active: "미리 보기 {t} · {w}", weather_clear: "맑음", weather_overcast: "흐림", weather_rain: "비", weather_fog: "안개",
    _n: '한국어', _html: 'ko', name: '정산사', plaque: '静 山 寺', tagline: '산속의 작은 절<br>함께 고요히 머무는 곳', enter: '절에 들어가기', tip: '이어폰을 끼면 더 좋아요',
    full: '절이 가득 찼습니다({n}명). 잠시 후 다시 와 주세요.', busy: '이 네트워크에서 들어온 사람이 너무 많아요. 잠시 후 다시 와 주세요', origin: '정산사 공식 주소로 들어와 주세요', version: '정산사가 업데이트되었어요. 페이지를 새로고침해 주세요', replaced: '정산사가 다른 창에서 열려 있어요', refresh: '새로고침', flood: '너무 자주 눌러 연결이 끊겼어요. 잠시 후 새로고침해 주세요',
    watch_btn: '참관', watching: '참관 중: 절이 가득 찼습니다({n}명). 내 방석이 없고 인원에도 세지 않아요. 산문 근처에 보이는 사람들은 실제 사람입니다. 대기 {pos}번째예요. 자리가 나면 줄 선 순서대로 안내해요', watch_idle: '참관 중: 절이 가득 찼습니다({n}명). 내 방석이 없고 인원에도 세지 않아요. 산문 근처에 보이는 사람들은 실제 사람입니다. 들어가려면 줄을 서 주세요. 자리가 나면 줄 선 순서대로 안내해요', watch_wait: '줄 서서 들어가기', watch_idle_free: '참관 중: 지금 빈자리가 {free}개 있어요. 「줄 서서 들어가기」를 누르면 들어갈 수 있어요(기다리는 사람이 있으면 줄 선 순서대로). 아직 들어오지 않아 인원에 세지 않아요. 산문 근처에 보이는 사람들은 실제 사람입니다', watch_unwait: '줄에서 나가기', watch_timeout: '차례가 왔지만 들어오지 않아 줄에서 빠졌어요. 다시 줄을 설 수 있어요', watch_line_full: '대기 줄이 가득 차서 지금은 줄을 설 수 없어요. 잠시 후 다시 해 주세요', watch_line_busy: '같은 네트워크에서 줄 선 사람이 너무 많아 지금은 줄을 설 수 없어요. 잠시 후 다시 해 주세요', watch_turn: '차례가 되었어요: 자리를 {s}초 동안 맡아 두었어요. 들어와 주세요', watch_enter: '들어가기', watch_full: '아직 가득 찼어요. 계속 참관해 주세요', watch_http: '참관하는 사람이 많아 {s}초마다 갱신되는 공용 화면을 보고 있습니다({age}초 전). 인원수에 포함되지 않으며, 화면 속 사람은 모두 실제 사람입니다', watch_stale: '갱신이 멈췄습니다. 다시 시도하는 중…', watch_live: '실시간으로 보기', watch_http_pos: '참관하는 사람이 많아 {s}초마다 갱신되는 공용 화면을 보고 있습니다({age}초 전). 인원수에 포함되지 않으며, 화면 속 사람은 모두 실제 사람입니다. 대기 {pos}번째: 차례가 되면 들어오시도록 안내합니다', watch_q_no: '참관하는 사람이 많아 {s}초마다 갱신되는 공용 화면을 보고 있습니다({age}초 전). 대기 줄이 가득 차서 지금은 줄을 설 수 없습니다. 잠시 후 다시 와 주세요',
    queue: '산문 밖에 사람이 많아요. 잠시만 기다려 주세요({n}번째)', connecting: '절에 들어가는 중…', offline: '지금은 절에 연결할 수 없어요. 다시 시도하는 중…', offline_act: '아직 연결되지 않아 지금은 할 수 없어요',
    move_click: '절에 사람이 많아 잠시 땅을 클릭해서 걸어 주세요(키보드 걷기는 잠시 꺼 둡니다)', move_free: '다시 키보드로 걸을 수 있어요',
    demo_banner: '데모: 여기 있는 다른 사람들은 실제 사람이 아닌 시뮬레이션입니다', demo_count: '데모',
    online: '지금 {n}명이 절에 있어요', door_in: '들어갈 수 있어요 · 안에 {n}명', sound_on: '소리 켬', sound_off: '음소거', time_btn: "환경 미리 보기", time_slider: '시간대', lang_btn: '언어', forum: '커뮤니티', forum_tip: '커뮤니티: 소통, 제안, 문제 신고',
    a_incense: '분향', a_bell: '타종', a_worship: '삼배', a_lamp: '연등', a_sit: '좌선', hint: '바닥을 누르면 걸어가요 · 끌어서 둘러보기', no_webgl: '이 브라우저에서는 3D 화면(WebGL)을 볼 수 없어요. 최신 Chrome, Edge, Safari, Firefox를 사용해 주세요.', bow_pop: '합장 인사하기',
    sit_t: '좌선', sit_d: '시간을 고르세요. 종소리와 함께 시작하고,<br>다시 종이 울리면 끝납니다.', min: '{n}분', cancel: '취소', lamp_t: '연등 밝히기', lamp_d: '연등은 한 시간 동안 빛나며, 모두가 볼 수 있어요.', lamp_ph: '소원을 적어 보세요 (마음속에만 남고, 업로드되거나 저장되지 않아요)', lamp_go: '밝히기',
    sit_run: '좌선 중', sit_stop: '마치기',
    t_prev: '미리 보기 {t} · {sc}', t_now_label: '지금 · {sc}', t_now_btn: '현재로 돌아가기',
    slow_incense: '향을 올렸어요. 잠시 후 다시 올려 주세요', slow_bell: '종소리가 아직 울리고 있어요. 잠시만요', slow_worship: '잠시 쉬었다가 다시 삼배하세요', slow_lamp: '연등을 밝혔어요. 잠시 후 다시 밝혀 주세요', slow_wait: '잠시만 기다려 주세요',
    mine_incense: '올린 향이 아직 타고 있어요', mine_lamp: '밝힌 연등이 아직 켜져 있어요', full_incense: '향로가 가득 찼어요. 잠시만 기다려 주세요', full_lamp: '연등을 걸 자리가 없어요. 잠시만 기다려 주세요', pair_bow: '방금 그분께 인사했어요', gone: '그분은 이미 떠났어요', away_target: '그분은 잠시 자리를 비웠어요',
    lamp_done: '연등을 밝혔어요. 소원이 이루어지기를', sit_done: '좌선을 마쳤어요 · {m}분', sit_out: '좌선을 마쳤어요', my_cushion: '여기가 내 방석이에요', cushion_taken: '이 방석에는 이미 누가 앉아 있어요. 다른 방석을 골라 주세요', mat_taken: '이 절 방석에서 누가 절하고 있어요. 잠시 기다리거나 다른 방석을 써 주세요', garden_sow: '씨를 뿌렸어요. 물을 줘야 자라요', garden_water: '물을 줬어요. 채소가 천천히 자라요', garden_harvest: '수확했어요. 빈 이랑에 다시 심을 수 있어요', garden_changed: '방금 누군가 이 이랑을 돌봤어요. 다시 한번 보세요', garden_growing: '아직 자라는 중이에요. 약 {m}분 뒤에 익어요', garden_dry: '물독이 비었어요. 누군가 물을 길어 와야 해요', garden_tank: '물독: {n} / {c}', water_fetch: '물 두 통을 길었어요. 텃밭 북쪽 물독까지 지고 가세요', brick_pick: '벽돌 한 장을 안았어요. 공사장에 내려놓으세요', brick_back: '벽돌을 더미에 다시 놓았어요', brick_put: '벽돌 한 장을 내려놓았어요 · 공사장에 {n}장', brick_site: '공사장에 벽돌 {n}장 (최대 {cap}): 먼저 벽돌 더미에서 한 장 안으세요', full_brick: '공사장이 가득 찼어요. 지금은 나르지 않아도 돼요', brick_empty: '먼저 벽돌 더미에서 한 장 안으세요', water_back: '물을 우물에 다시 부었어요', water_empty: '물을 지고 있지 않아요. 먼저 우물에서 길어 오세요', full_water: '물독이 가득 찼어요', garden_pour: '물독에 부었어요', sweep_done: '낙엽 한 무더기를 쓸었어요', sweep_all: '여기는 깨끗해졌어요', sweep_clean: '여기는 이미 깨끗해요. 잠시 뒤에 낙엽이 다시 떨어져요', bowed_you: '누군가 합장 인사를 건넸어요', bow_back_btn: '답례하기', bowed_back: '상대가 답례했어요', med_bows: '좌선하는 동안 {n}명이 합장 인사를 건넸어요', circuit_t: '탑돌이', circuit_d: '탑을 오른쪽에 두고 시계 방향으로 돌아요. 다른 곳을 누르면 멈춰요.', laps: '{n}바퀴', circuit_go: '탑돌이를 시작해요: {n}바퀴', circuit_done: '탑돌이를 마쳤어요 · {n}바퀴',
    bell_morning: '새벽 종이 울립니다', bell_evening: '저녁 종이 울립니다', me: '나',
    a_gassho: '합장', a_muyu: '목탁', far: '너무 멀어요. 조금 더 가까이 가서 다시 해 보세요', blocked: '그곳으로는 갈 수 없어요', name_fmt: '{a}{b}',
    name_adj: ['혜', '정', '각', '요', '원', '묘', '순', '지', '홍', '진', '적', '징', '현', '융', '신', '수', '묵', '화', '은', '숭', '겸', '덕', '달', '회', '직', '관', '담', '열', '선', '인', '태', '보'],
    name_noun: ['명', '안', '심', '운', '림', '여', '희', '연', '월', '봉', '선', '천', '정', '암', '주', '송', '서', '풍', '야', '백', '람', '평', '하', '오', '죽', '신', '곡', '호', '위', '휘', '홍', '학'],
    sl_incense: '분향|향', sl_bell: '타종|종', sl_worship: '절|삼배', sl_gassho: '합장', sl_muyu: '목탁', sl_bow: '인사|반배', sl_lamp: '연등|등', sl_sit: '명상|좌선', sl_help: '도움말|명령어', sl_key: '단축키', cmd_ph: '명령어 입력 (예: /인사, /도움말)', cmd_label: '명령어', no_chat: '여기서는 채팅을 할 수 없어요. / 로 시작하는 명령어만 쓸 수 있어요', cmd_unknown: '없는 명령어예요: /{c}. /도움말 을 입력하면 모든 명령어를 볼 수 있어요', cmd_help: '명령어: {list}', pick_first: '먼저 한 사람을 선택하세요 (탭하거나 Tab)', key_set: '{a}의 단축키를 {k}(으)로 바꿨어요', key_bad: '단축키는 글자나 숫자 하나만 돼요', did_gassho: '합장했어요', did_muyu: '목탁을 쳤어요',
    scene_label: '절 마당. Tab으로 근처 사람을 차례로 선택하고 Enter로 인사',
    sel_who: '선택됨: {name}, 약 {m}m 거리. Enter로 인사, Esc로 취소', nobody_near: '근처에 다른 사람이 없어요',
    parts: ['깊은 밤', '새벽 전', '이른 아침', '오전', '정오', '오후', '해 질 녘', '밤', '깊은 밤'], sc: '{d}',
  },
};

// 画面效果词条，顺序与 keys 对齐。
const effectKeys=["title", "note", "reset", "smooth", "bevel", "bricks", "paving", "variation", "terrain", "grass", "gravel", "leaves", "contact", "normals", "detail", "amount", "distance", "size", "density", "strength", "anisotropy", "samples", "photo", "lamps", "sunShadows", "horizon", "treeCards", "geometryStream", "monkSmooth", "tiling", "tilingFar", "crowd", "relief", "height", "mist", "range", "monkModel"];
const effectWords={
  "zh": [
    "画面效果",
    "只影响此设备；重的效果可关闭。",
    "恢复画面默认值",
    "圆面平滑",
    "边缘倒角",
    "近景立体砖",
    "米制石板路",
    "材质色差",
    "地面材质混合",
    "草地散布",
    "碎石散布",
    "落叶散布",
    "接触阴影",
    "表面法线",
    "细分",
    "倒角（米）",
    "距离（米）",
    "石板尺寸",
    "密度",
    "强度",
    "各向异性过滤",
    "过滤倍率",
    "图片贴图",
    "近处的暖灯",
    "近处的日光投影",
    "远处地形与树林",
    "树木贴图",
    "建筑渐进加载",
    "人物曲面平滑",
    "地面防重复",
    "远处地面淡化重复",
    "远处人群（大致位置）",
    "地势起伏",
    "起伏幅度",
    "远处淡雾",
    "雾的距离",
    "动画人物模型"
  ],
  "zh-Hant": [
    "畫面效果",
    "只影響此裝置；較重的效果可關閉。",
    "恢復畫面預設值",
    "圓面平滑",
    "邊緣倒角",
    "近景立體磚",
    "米制石板路",
    "材質色差",
    "地面材質混合",
    "草地散布",
    "碎石散布",
    "落葉散布",
    "接觸陰影",
    "表面法線",
    "細分",
    "倒角（米）",
    "距離（米）",
    "石板尺寸",
    "密度",
    "強度",
    "各向異性過濾",
    "過濾倍率",
    "圖片貼圖",
    "近處的暖燈",
    "近處的日光投影",
    "遠處地形與樹林",
    "樹木貼圖",
    "建築漸進載入",
    "人物曲面平滑",
    "地面防重複",
    "遠處地面淡化重複",
    "遠處人群（大致位置）",
    "地勢起伏",
    "起伏幅度",
    "遠處淡霧",
    "霧的距離",
    "動畫人物模型"
  ],
  "en": [
    "Visual effects",
    "Applies only to this device. Turn off heavier effects if needed.",
    "Reset visual defaults",
    "Smooth curves",
    "Beveled edges",
    "Nearby 3D bricks",
    "Stone paving",
    "Color variation",
    "Ground blending",
    "Grass",
    "Gravel",
    "Fallen leaves",
    "Contact shadows",
    "Surface normals",
    "Segments",
    "Bevel (m)",
    "Distance (m)",
    "Slab size",
    "Density",
    "Strength",
    "Anisotropic filtering",
    "Filtering level",
    "Image textures",
    "Nearby warm lamps",
    "Nearby sunlight shadows",
    "Distant terrain and groves",
    "Tree textures",
    "Progressive buildings",
    "Smooth character surfaces",
    "Break up ground tiling",
    "Soften distant ground pattern",
    "Distant crowd (approximate positions)",
    "Gentle terrain relief",
    "Relief height",
    "Distant mist",
    "Mist distance",
    "Animated character model"
  ],
  "ja": [
    "画面効果",
    "この端末だけに適用します。重い効果はオフにできます。",
    "画面設定を初期値に戻す",
    "曲面を滑らかに",
    "角の面取り",
    "近くの立体レンガ",
    "石畳",
    "色の変化",
    "地面の材質混合",
    "草",
    "砂利",
    "落ち葉",
    "接地影",
    "表面の法線",
    "分割数",
    "面取り（m）",
    "距離（m）",
    "石板の大きさ",
    "密度",
    "強さ",
    "異方性フィルタリング",
    "フィルター倍率",
    "画像テクスチャ",
    "近くの灯明",
    "近くの日差しの影",
    "遠景の地形と林",
    "樹木テクスチャ",
    "建物の段階的読み込み",
    "人物の曲面をなめらかに",
    "地面の繰り返し模様を軽減",
    "遠くの地面の模様をやわらげる",
    "遠くの人々（おおよその位置）",
    "地形のゆるやかな起伏",
    "起伏の高さ",
    "遠景のかすみ",
    "かすみの距離",
    "アニメーション人物モデル"
  ],
  "ko": [
    "화면 효과",
    "이 기기에만 적용됩니다. 무거운 효과는 끌 수 있습니다.",
    "화면 기본값 복원",
    "곡면 부드럽게",
    "모서리 다듬기",
    "가까운 입체 벽돌",
    "돌길",
    "색상 변화",
    "지면 재질 혼합",
    "풀",
    "자갈",
    "낙엽",
    "접촉 그림자",
    "표면 노멀",
    "분할 수",
    "모서리 너비(m)",
    "거리(m)",
    "돌판 크기",
    "밀도",
    "강도",
    "이방성 필터링",
    "필터링 배율",
    "이미지 텍스처",
    "가까운 따뜻한 등불",
    "가까운 햇빛 그림자",
    "멀리 보이는 지형과 숲",
    "나무 텍스처",
    "건물 점진적 로딩",
    "인물 곡면 부드럽게",
    "바닥 반복 무늬 줄이기",
    "먼 바닥 무늬 부드럽게",
    "먼 곳의 사람들(대략적인 위치)",
    "완만한 지형 기복",
    "기복 높이",
    "먼 곳의 옅은 안개",
    "안개 거리",
    "애니메이션 인물 모델"
  ],
  "vi": [
    "Hiệu ứng hình ảnh",
    "Chỉ áp dụng trên thiết bị này. Có thể tắt hiệu ứng nặng.",
    "Khôi phục mặc định",
    "Làm mịn mặt cong",
    "Vát cạnh",
    "Gạch nổi ở gần",
    "Đường lát đá",
    "Biến đổi màu",
    "Trộn vật liệu nền",
    "Cỏ",
    "Sỏi",
    "Lá rụng",
    "Bóng tiếp xúc",
    "Pháp tuyến bề mặt",
    "Số đoạn",
    "Độ vát (m)",
    "Khoảng cách (m)",
    "Cỡ phiến đá",
    "Mật độ",
    "Cường độ",
    "Lọc bất đẳng hướng",
    "Mức lọc",
    "Hoạ tiết từ ảnh",
    "Đèn ấm ở gần",
    "Bóng nắng ở gần",
    "Địa hình và rừng cây ở xa",
    "Hoạ tiết cây",
    "Tải công trình theo từng phần",
    "Làm mịn bề mặt nhân vật",
    "Giảm lặp hoạ tiết mặt đất",
    "Làm dịu hoạ tiết mặt đất ở xa",
    "Đám đông ở xa (vị trí gần đúng)",
    "Địa hình nhấp nhô nhẹ",
    "Độ cao nhấp nhô",
    "Sương mờ ở xa",
    "Khoảng cách sương",
    "Mô hình nhân vật có hoạt ảnh"
  ],
  "th": [
    "เอฟเฟกต์ภาพ",
    "ใช้กับอุปกรณ์นี้เท่านั้น ปิดเอฟเฟกต์ที่หนักได้",
    "คืนค่าเริ่มต้นของภาพ",
    "พื้นผิวโค้งเรียบ",
    "ลบมุมขอบ",
    "อิฐสามมิติระยะใกล้",
    "ทางเดินหิน",
    "ความต่างของสี",
    "ผสมวัสดุพื้น",
    "หญ้า",
    "กรวด",
    "ใบไม้ร่วง",
    "เงาสัมผัส",
    "นอร์มอลพื้นผิว",
    "จำนวนส่วน",
    "ขอบลบมุม (ม.)",
    "ระยะทาง (ม.)",
    "ขนาดแผ่นหิน",
    "ความหนาแน่น",
    "ความเข้ม",
    "การกรองแบบแอนไอโซทรอปิก",
    "ระดับการกรอง",
    "พื้นผิวจากภาพ",
    "แสงประทีปใกล้ตัว",
    "เงาแดดใกล้ตัว",
    "ภูมิประเทศและแนวไม้ระยะไกล",
    "พื้นผิวต้นไม้",
    "ทยอยโหลดอาคาร",
    "พื้นผิวตัวละครแบบเรียบ",
    "ลดลายพื้นที่ซ้ำกัน",
    "ลดลายพื้นที่อยู่ไกล",
    "ฝูงชนที่อยู่ไกล (ตำแหน่งโดยประมาณ)",
    "พื้นดินสูงต่ำเล็กน้อย",
    "ความสูงของพื้นดิน",
    "หมอกจางระยะไกล",
    "ระยะหมอก",
    "โมเดลตัวละครแบบเคลื่อนไหว"
  ]
};
for(const [lang,values]of Object.entries(effectWords))effectKeys.forEach((key,i)=>{I18N[lang]["fx_"+key]=values[i];});

const loadKeys=["map", "geometry", "frame", "ready", "details", "paused", "complete", "partial", "diagnostics", "pause", "resume", "perf", "activity", "slow", "geometry_jobs"];
const loadWords={
  "zh": ["加载地图设定", "构建基础场景", "绘制首帧", "可以入寺", "场景细节 {n}/{m}", "细节准备已暂停 {n}/{m}", "细节已就绪", "细节已就绪，部分使用简化画面", "加载与性能", "暂停细节准备", "继续细节准备", "首帧 {s} 秒 · 提交 {f} FPS · 帧间隔 P95 {p} / MAX {x} ms · 绘制 {c} 次", "等候操作结束 {n}/{m}", "等候绘制余量 {n}/{m}", "建筑 {n}/{m} · 预生成 {a} · 缓存 {b} · Worker {w} · 本地重建 {h}"],
  "zh-Hant": ["載入地圖設定", "建立基本場景", "繪製首幀", "可以入寺", "場景細節 {n}/{m}", "細節準備已暫停 {n}/{m}", "細節已就緒", "細節已就緒，部分使用簡化畫面", "載入與效能", "暫停細節準備", "繼續細節準備", "首幀 {s} 秒 · 提交 {f} FPS · 幀間隔 P95 {p} / MAX {x} ms · 繪製 {c} 次", "等候操作結束 {n}/{m}", "等候繪製餘量 {n}/{m}", "建築 {n}/{m} · 預先產生 {a} · 快取 {b} · Worker {w} · 本機重建 {h}"],
  "en": ["Loading map settings", "Building the base scene", "Drawing the first frame", "Ready to enter", "Scene details {n}/{m}", "Detail preparation paused {n}/{m}", "Scene details ready", "Details ready with simplified visuals in some places", "Loading and performance", "Pause detail preparation", "Resume detail preparation", "First frame {s} s · Submitted {f} FPS · P95 frame interval {p} / MAX {x} ms · {c} draw calls", "Waiting for input to finish {n}/{m}", "Waiting for rendering headroom {n}/{m}", "Buildings {n}/{m} · Prebuilt {a} · Cached {b} · Worker {w} · Main thread {h}"],
  "ja": ["地図設定を読み込み中", "基本シーンを作成中", "最初のフレームを描画中", "入寺できます", "シーンの詳細 {n}/{m}", "詳細の準備を一時停止中 {n}/{m}", "詳細の準備完了", "一部を簡易表示して準備完了", "読み込みとパフォーマンス", "詳細の準備を一時停止", "詳細の準備を再開", "初回描画 {s} 秒 · 描画提出 {f} FPS · フレーム間隔 P95 {p} / MAX {x} ms · 描画呼び出し {c} 回", "操作が終わるまで待機中 {n}/{m}", "描画の余裕を待機中 {n}/{m}", "建物 {n}/{m} · 事前生成 {a} · キャッシュ {b} · Worker {w} · メインスレッド {h}"],
  "ko": ["지도 설정 불러오는 중", "기본 장면 만드는 중", "첫 프레임 그리는 중", "입장할 수 있습니다", "장면 세부 요소 {n}/{m}", "세부 요소 준비 일시 정지 {n}/{m}", "세부 요소 준비 완료", "일부 간소화된 화면으로 준비 완료", "불러오기 및 성능", "세부 요소 준비 일시 정지", "세부 요소 준비 재개", "첫 프레임 {s}초 · 제출 {f} FPS · 프레임 간격 P95 {p} / MAX {x} ms · 그리기 호출 {c}회", "조작이 끝나기를 기다리는 중 {n}/{m}", "그리기 여유를 기다리는 중 {n}/{m}", "건물 {n}/{m} · 사전 생성 {a} · 캐시 {b} · Worker {w} · 메인 스레드 {h}"],
  "vi": ["Đang tải thiết lập bản đồ", "Đang dựng cảnh cơ bản", "Đang vẽ khung hình đầu tiên", "Có thể vào chùa", "Chi tiết cảnh {n}/{m}", "Đã tạm dừng chuẩn bị chi tiết {n}/{m}", "Chi tiết đã sẵn sàng", "Đã sẵn sàng, một số chi tiết được giản lược", "Tải cảnh và hiệu năng", "Tạm dừng chuẩn bị chi tiết", "Tiếp tục chuẩn bị chi tiết", "Khung hình đầu {s} s · Gửi {f} FPS · Khoảng khung hình P95 {p} / MAX {x} ms · {c} lệnh vẽ", "Đang chờ thao tác kết thúc {n}/{m}", "Đang chờ thêm thời gian dựng hình {n}/{m}", "Công trình {n}/{m} · Tạo sẵn {a} · Bộ nhớ đệm {b} · Worker {w} · Luồng chính {h}"],
  "th": ["กำลังโหลดการตั้งค่าแผนที่", "กำลังสร้างฉากพื้นฐาน", "กำลังวาดเฟรมแรก", "พร้อมเข้าวัด", "รายละเอียดฉาก {n}/{m}", "หยุดเตรียมรายละเอียดชั่วคราว {n}/{m}", "รายละเอียดพร้อมแล้ว", "พร้อมแล้ว บางส่วนแสดงแบบย่อ", "การโหลดและประสิทธิภาพ", "หยุดเตรียมรายละเอียดชั่วคราว", "เตรียมรายละเอียดต่อ", "เฟรมแรก {s} วินาที · ส่งเฟรม {f} FPS · ช่วงเฟรม P95 {p} / MAX {x} ms · เรียกวาด {c} ครั้ง", "รอให้หยุดการควบคุม {n}/{m}", "รอเวลาให้การวาดเฟรม {n}/{m}", "อาคาร {n}/{m} · สร้างไว้ล่วงหน้า {a} · แคช {b} · Worker {w} · เธรดหลัก {h}"],
};
for(const [lang,words] of Object.entries(loadWords))loadKeys.forEach((key,i)=>{I18N[lang]["load_"+key]=words[i];});

const renderControlKeys=["clouds", "dpr", "mipmap", "lampShadows", "auto", "native", "baseMip"];
const renderControlWords={
  "zh": ["程序云", "渲染像素比", "地面 Mipmap", "近灯投影", "自动", "设备原生", "原始纹理（可能闪烁）"],
  "zh-Hant": ["程序雲", "渲染像素比", "地面 Mipmap", "近燈投影", "自動", "裝置原生", "原始紋理（可能閃爍）"],
  "en": ["Procedural clouds", "Render pixel ratio", "Ground mipmap", "Near-light shadows", "Automatic", "Device native", "Full-resolution texture (may shimmer)"],
  "ja": ["生成雲", "描画ピクセル比", "地面のミップマップ", "近くの灯りの影", "自動", "端末の解像度", "元のテクスチャ（ちらつく場合あり）"],
  "ko": ["절차적 구름", "렌더링 픽셀 비율", "지면 밉맵", "가까운 등불의 그림자", "자동", "기기 기본", "원본 텍스처 (깜박임이 생길 수 있음)"],
  "vi": ["Mây tạo tự động", "Tỷ lệ điểm ảnh hiển thị", "Mipmap mặt đất", "Bóng đèn gần", "Tự động", "Theo thiết bị", "Ảnh gốc (có thể nhấp nháy)"],
  "th": ["เมฆที่สร้างด้วยโปรแกรม", "อัตราส่วนพิกเซลเรนเดอร์", "Mipmap พื้นดิน", "เงาจากตะเกียงใกล้", "อัตโนมัติ", "ตามอุปกรณ์", "พื้นผิวต้นฉบับ (อาจกะพริบ)"],
};
const renderMetrics={
  "zh": ["rAF {r}/秒 · CPU 提交 {u} ms · {g} 个三角面", "几何 {g} · 纹理 {t} · 长任务 {l}"],
  "zh-Hant": ["rAF {r}/秒 · CPU 提交 {u} ms · {g} 個三角面", "幾何 {g} · 紋理 {t} · 長任務 {l}"],
  "en": ["rAF {r}/s · CPU submission {u} ms · {g} triangles", "Geometries {g} · textures {t} · long tasks {l}"],
  "ja": ["rAF {r}/秒 · CPU 描画送信 {u} ms · 三角形 {g}", "ジオメトリ {g} · テクスチャ {t} · 長時間タスク {l}"],
  "ko": ["rAF 초당 {r} · CPU 제출 {u} ms · 삼각형 {g}", "지오메트리 {g} · 텍스처 {t} · 긴 작업 {l}"],
  "vi": ["rAF {r}/giây · gửi lệnh CPU {u} ms · {g} tam giác", "Hình học {g} · kết cấu {t} · tác vụ dài {l}"],
  "th": ["rAF {r}/วินาที · CPU ส่งคำสั่ง {u} ms · {g} สามเหลี่ยม", "เรขาคณิต {g} · พื้นผิว {t} · งานยาว {l}"],
};
for(const [lang,values] of Object.entries(renderControlWords)){
  renderControlKeys.forEach((key,i)=>{I18N[lang]["fx_"+key]=values[i];});
  [I18N[lang].load_perfRender,I18N[lang].load_perfResources]=renderMetrics[lang];
}

const pbrWords={
  zh: ['附加贴图','PBR 距离简化','缺少贴图：{names}', "应用几何设置"],
  'zh-Hant': ['附加貼圖','PBR 距離簡化','缺少貼圖：{names}', "套用幾何設定"],
  en: ['Additional texture maps','PBR distance simplification','Missing texture maps: {names}', "Apply geometry settings"],
  ja: ['追加テクスチャ','距離で PBR を簡略化','不足しているテクスチャ: {names}', "形状の設定を適用"],
  ko: ['추가 텍스처 맵','거리별 PBR 단순화','누락된 텍스처 맵: {names}', "지오메트리 설정 적용"],
  vi: ['Bản đồ kết cấu bổ sung','Đơn giản hóa PBR theo khoảng cách','Thiếu bản đồ kết cấu: {names}', "Áp dụng thiết lập hình học"],
  th: ['แผนที่พื้นผิวเพิ่มเติม','ลดรายละเอียด PBR ตามระยะ','แผนที่พื้นผิวที่ขาด: {names}', "ใช้การตั้งค่าเรขาคณิต"],
};
for(const [lang,words] of Object.entries(pbrWords)){
  [I18N[lang].fx_allMaps,I18N[lang].fx_pbr,I18N[lang].load_missingMaps,I18N[lang].fx_applyRebuild]=words;
}

const warmWords={
  "zh": ["预编译着色器", "正在预编译", "已预编译", "预编译失败"],
  "zh-Hant": ["預編譯著色器", "正在預編譯", "已預編譯", "預編譯失敗"],
  "en": ["Precompile shaders", "Precompiling", "Precompiled", "Precompilation failed"],
  "ja": ["シェーダーを事前コンパイル", "事前コンパイル中", "事前コンパイル完了", "事前コンパイル失敗"],
  "ko": ["셰이더 사전 컴파일", "사전 컴파일 중", "사전 컴파일 완료", "사전 컴파일 실패"],
  "vi": ["Biên dịch trước shader", "Đang biên dịch", "Đã biên dịch trước", "Biên dịch thất bại"],
  "th": ["คอมไพล์เชดเดอร์ล่วงหน้า", "กำลังคอมไพล์", "คอมไพล์เสร็จแล้ว", "คอมไพล์ไม่สำเร็จ"],
};
for(const [lang,words] of Object.entries(warmWords)){
  [I18N[lang].load_prewarm,I18N[lang].load_warming,I18N[lang].load_warmed,I18N[lang].load_warmFailed]=words;
}

const monkLodWords={
  zh:['人物远近分级','近景人数上限（不含自己）'],
  'zh-Hant':['人物遠近分級','近景人數上限（不含自己）'],
  en:['Character detail by distance','Near model limit (excluding yourself)'],
  ja:['人物の距離別詳細','近景の人数上限（自分を除く）'],
  ko:['거리별 인물 상세도','가까운 인물 한도 (본인 제외)'],
  vi:['Chi tiết nhân vật theo khoảng cách','Giới hạn nhân vật gần (không tính bạn)'],
  th:['ระดับรายละเอียดตัวละครตามระยะ','จำนวนตัวละครระยะใกล้สูงสุด (ไม่รวมตัวเอง)'],
};
for(const [lang,words] of Object.entries(monkLodWords)){
  [I18N[lang].fx_monkLod,I18N[lang].fx_nearLimit]=words;
}

// 远处人群的画法（amzzoo/temple#333 第 3 步）：用图集（和远景人物同一张）或简化小人；"淡一点"让人看得出是大概的位置
const crowdWords={
  zh:['远处人群用图集（关掉是简化小人）','淡一点'],
  'zh-Hant':['遠處人群用圖集（關掉是簡化小人）','淡一點'],
  en:['Distant crowd from character atlas (off: simple figures)','Fainter'],
  ja:['遠くの人々をアトラスで描く（オフは簡易な人形）','薄さ'],
  ko:['먼 군중을 아틀라스로 그리기 (끄면 단순한 인형)','흐리게'],
  vi:['Đám đông ở xa dùng atlas nhân vật (tắt: hình người đơn giản)','Mờ hơn'],
  th:['ฝูงชนระยะไกลใช้แผนที่ภาพตัวละคร (ปิด: หุ่นแบบง่าย)','จางลง'],
};
for(const [lang,words] of Object.entries(crowdWords)){
  [I18N[lang].fx_crowdAtlas,I18N[lang].fx_faint]=words;
}

// 远景人物图集的解析度（amzzoo/temple#481）：完整 / 一半（少下载）
const monkAtlasWords={
  zh:['远景人物图集','完整','一半（少下载）'],
  'zh-Hant':['遠景人物圖集','完整','一半（少下載）'],
  en:['Distant monks image','Full','Half (less download)'],
  ja:['遠景の人物画像','フル','半分（ダウンロード少なめ）'],
  ko:['먼 인물 이미지','전체','절반 (다운로드 적게)'],
  vi:['Ảnh nhân vật ở xa','Đầy đủ','Một nửa (tải ít hơn)'],
  th:['ภาพตัวละครระยะไกล','เต็ม','ครึ่งหนึ่ง (ดาวน์โหลดน้อยลง)'],
};
for(const [lang,words] of Object.entries(monkAtlasWords)){
  [I18N[lang].fx_monkAtlas,I18N[lang].fx_atlasFull,I18N[lang].fx_atlasHalf]=words;
}

// 鸟（amzzoo/temple#382）：开关和只数
const birdWords={
  zh:['鸟（靠近才听得见鸟叫）','只数'],
  'zh-Hant':['鳥（靠近才聽得見鳥叫）','隻數'],
  en:['Birds (birdsong only up close)','Count'],
  ja:['鳥（近づくとさえずりが聞こえます）','羽数'],
  ko:['새 (가까이 가야 새소리가 들려요)','마릿수'],
  vi:['Chim (chỉ nghe tiếng chim khi lại gần)','Số con'],
  th:['นก (ได้ยินเสียงนกเมื่ออยู่ใกล้)','จำนวน'],
};
for(const [lang,words] of Object.entries(birdWords)){
  [I18N[lang].fx_birds,I18N[lang].fx_count]=words;
}

// 莲池（amzzoo/temple#382）：开关和多少（density 共用已有的词条）
const lotusWords={
  zh:'莲池的莲叶、莲花',
  'zh-Hant':'蓮池的蓮葉、蓮花',
  en:'Lotus leaves and flowers in the pond',
  ja:'池のハスの葉と花',
  ko:'연못의 연잎과 연꽃',
  vi:'Lá sen, hoa sen trong ao',
  th:'ใบบัวและดอกบัวในสระ',
};
for(const [lang,w] of Object.entries(lotusWords))I18N[lang].fx_lotus=w;

const renderTestKeys=["banner", "title", "count", "entrance", "plaza", "exit", "loading", "model_off", "assets_failed", "unavailable", "population", "wait_population", "scene", "actors"];
const renderTestWords={
  "zh": ["模拟渲染测试 · 人群仅在此浏览器生成", "人物渲染测试", "模拟他人", "山门视角", "广场视角", "退出测试", "场景资源仍在准备，性能读数会变化", "动画人物模型已关闭", "人物资源载入失败", "模拟渲染测试无法启动", "模拟 {count} · 视锥内 {visible} · 剔除 {culled} · VAT {vatOther} · 图集 {atlas} · 自己 {self} · 远处人群 {crowdDrawn} / {crowd}（{crowdMode}） · 人群上传 {crowdKB} KB/帧", "模拟 {count} · 自己 {self} · 远处人群 {crowd}", "全场景 {fps} FPS · 帧时间 {ms} / P95 {p95} ms · {frames} 帧 · DPR {dpr} · 绘制 {calls} · 三角形 {triangles} · 几何 {geometries} · 纹理 {textures} · GPU 利用率未知", "人物颜色绘制（含自己）{calls} 次 · 三角形 {triangles} · 使用几何 {geometries} / 纹理 {textures}"],
  "zh-Hant": ["模擬渲染測試 · 人群僅在此瀏覽器產生", "人物渲染測試", "模擬他人", "山門視角", "廣場視角", "退出測試", "場景資源仍在準備，效能讀數會變化", "動畫人物模型已關閉", "人物資源載入失敗", "模擬渲染測試無法啟動", "模擬 {count} · 視錐內 {visible} · 剔除 {culled} · VAT {vatOther} · 圖集 {atlas} · 自己 {self} · 遠處人群 {crowdDrawn} / {crowd}（{crowdMode}） · 人群上傳 {crowdKB} KB/幀", "模擬 {count} · 自己 {self} · 遠處人群 {crowd}", "全場景 {fps} FPS · 幀時間 {ms} / P95 {p95} ms · {frames} 幀 · DPR {dpr} · 繪製 {calls} · 三角形 {triangles} · 幾何 {geometries} · 紋理 {textures} · GPU 使用率未知", "人物顏色繪製（含自己）{calls} 次 · 三角形 {triangles} · 使用幾何 {geometries} / 紋理 {textures}"],
  "en": ["Simulated rendering test · Crowd runs only in this browser", "Character rendering test", "Simulated guests", "Gate view", "Plaza view", "Exit test", "Scene assets are still loading; measurements may change", "Animated character models are off", "Character assets failed to load", "The rendering test could not start", "Simulated {count} · in view {visible} · culled {culled} · VAT {vatOther} · atlas {atlas} · self {self} · far crowd {crowdDrawn} / {crowd} ({crowdMode}) · crowd upload {crowdKB} KB/frame", "Simulated {count} · self {self} · far crowd {crowd}", "Scene {fps} FPS · frame {ms} / P95 {p95} ms · {frames} frames · DPR {dpr} · draws {calls} · triangles {triangles} · geometries {geometries} · textures {textures} · GPU utilization unknown", "Character color draws (including yourself) {calls} · triangles {triangles} · active geometries {geometries} / textures {textures}"],
};
for(const [lang,dict] of Object.entries(I18N)){
  const words=renderTestWords[lang]??renderTestWords.en;
  renderTestKeys.forEach((key,i)=>{dict["test_"+key]=words[i];});
}

// 画质档（effects-config.js 的 PRESETS）：访客自己选，一次换一整组；调过任何一项就显示"自定"
const presetWords={
  zh:['画质','自定','省电','均衡','精细'],
  'zh-Hant':['畫質','自訂','省電','均衡','精細'],
  en:['Quality','Custom','Battery saver','Balanced','Detailed'],
  ja:['画質','カスタム','省電力','バランス','高精細'],
  ko:['화질','사용자 지정','절전','균형','정밀'],
  vi:['Chất lượng','Tùy chỉnh','Tiết kiệm pin','Cân bằng','Chi tiết'],
  th:['คุณภาพภาพ','กำหนดเอง','ประหยัดพลังงาน','สมดุล','ละเอียด'],
};
for(const [lang,words] of Object.entries(presetWords)){
  [I18N[lang].fx_preset,I18N[lang].fx_preset_custom,I18N[lang].fx_preset_saver,I18N[lang].fx_preset_balanced,I18N[lang].fx_preset_fine]=words;
}

export const LANGS = Object.keys(I18N);
export const CJK = new Set(['zh', 'zh-Hant', 'ja', 'ko']);

export function detectLang(saved) {
  const q = new URLSearchParams(location.search).get('lang');
  if (q && I18N[q]) return q;
  if (saved && I18N[saved]) return saved;
  const list = (navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || 'en']).map((s) => String(s).toLowerCase());
  for (const l of list) {
    if (l.startsWith('zh')) return /hant|tw|hk|mo/.test(l) ? 'zh-Hant' : 'zh';
    const base = l.split('-')[0];
    if (I18N[base]) return base;
  }
  return 'en';
}

export function format(s, v) {
  if (typeof s !== 'string' || !v) return s;
  for (const k in v) s = s.split('{' + k + '}').join(v[k]);
  return s;
}

// 服务器分配的名字编号 n → 这种语言里的名字（组合规则见 shared/rules.js 的 NAME_ADJ）
export function personName(lang, n) {
  const d = I18N[lang] || I18N.en, A = d.name_adj.length;
  n = Math.abs(n | 0) % (A * d.name_noun.length);
  return format(d.name_fmt, { a: d.name_adj[n % A], b: d.name_noun[Math.floor(n / A)] });
}

export const translator = (lang) => (k, v) => format(I18N[lang][k] ?? I18N.en[k] ?? k, v);
