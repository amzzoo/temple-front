// 静山寺 · 界面文字。一种语言一段；缺的词条自动用英文。
// 占位符：{n} {m} {r} {c} {t} {sc} {z}（地支）{d}（一天中的时段）
// test/i18n.test.js 会检查每种语言的词条和占位符是否齐全。

export const I18N = {
  zh: {
    portal_in: "前往{place}，那里有 {n} 人", // 走近传送入口时那张图的真实人数（amzzoo/temple#414 第 4 步）
    map_nalanda: "那烂陀寺", map_bamboo: "竹林精舍", go_to: "前往{place}", go_going: "正在前往{place}…", go_target: "这里去不了", go_wait: "刚传送过，请稍候再走", go_worship: "礼拜中，拜完再走", go_busy: "山门人多，{s} 秒后再试", // 多地图传送（amzzoo/temple#414）
    lecture_title: "讲堂", lecture_start: "开始听", lecture_stop: "停止听", lecture_retry: "重试", lecture_offline: "连接中，请稍候再听", lecture_error: "媒体暂时无法播放，请重试",
    lecture_wait: "下次开讲：{t}", lecture_listening: "正在收听，与讲堂同步", lecture_loading: "正在接入讲堂…", lecture_join: "点击开始听，接上当前进度", lecture_empty: "暂无节目", lecture_recorded: "录播", lecture_far: "走近讲堂或露天说法场就听得到", lecture_links: "外部收听（会离开本站，新分页打开）", lecture_about: "来源与授权", lecture_close: "收起", lecture_unlock: "启用声音", lecture_unlock_hint: "浏览器还没让这页播放声音：点「启用声音」就听得到", lecture_stopped: "已停止，点「开始听」再听",
    env_title: "环境预览", env_note: "测试预览，仅影响此窗口的画面。", env_dawn: "日出", env_noon: "正午", env_dusk: "日落",
    env_night: "夜间", env_weather: "天气", env_reset: "恢复实时／默认", weather_clear: "晴天", weather_overcast: "阴天", weather_rain: "雨天", weather_fog: "雾天",
    _n: '简体中文', _html: 'zh-CN', name: '静山寺', plaque: '静 山 寺', tagline: '山中一座小寺<br>与大家静静同在', enter: '入寺', tip: '戴上耳机，效果更好',
    full: '寺中已满（{n} 人），请稍后再来', busy: '这个网络已有太多人在寺中，请稍后再来', origin: '请从静山寺的正式网址进入', version: '静山寺已更新，请刷新页面', replaced: '静山寺已在另一个窗口打开', refresh: '刷新', new_version: '寺里有更新，刷新一下就能看到（不刷新也能接着用）', later: '以后再说', flood: '操作太频繁，连接已断开。请稍后刷新页面',
    watch_btn: '观礼', watching: '观礼中：寺中已满（{n} 人），你没有自己的蒲团、不算在人数里；山门附近看到的访客都是真的人。候补第 {pos} 位：有空位时照排队的先后请大家入寺', watch_idle: '观礼中：寺中已满（{n} 人），你没有自己的蒲团、不算在人数里；山门附近看到的访客都是真的人。想入寺可以排队，有空位时照排队的先后请大家入寺', watch_wait: '排队入寺', watch_idle_free: '观礼中：寺里现在有 {free} 个空位，按「排队入寺」就能进去；有人在候补的话照排队的先后。你还没入寺，不算在人数里；山门附近看到的访客都是真的人', watch_unwait: '取消候补', watch_timeout: '轮到你时没有入寺，已退出候补；想入寺可以再排', watch_line_full: '候补的人太多，暂时排不进去，请稍后再试', watch_line_busy: '同一个网络排队的人太多，暂时排不进去，请稍后再试', watch_turn: '轮到你了：座位替你留 {s} 秒，请入寺', watch_enter: '入寺', watch_full: '寺中还是满的，请继续观礼', watch_http: '观礼的人很多：你看的是大家同一份、每 {s} 秒更新一次的画面（{age} 秒前），不算在人数里；画面上的访客都是真的人', watch_stale: '画面更新暂停，正在重试……', watch_live: '改看实时', watch_http_pos: '观礼的人很多：你看的是大家同一份、每 {s} 秒更新一次的画面（{age} 秒前），不算在人数里；画面上的访客都是真的人。候补第 {pos} 位：轮到你时会请你入寺', watch_q_no: '观礼的人很多：你看的是大家同一份、每 {s} 秒更新一次的画面（{age} 秒前）。候补的人太多，暂时排不进去，请稍后再来',
    queue: '山门外人多，请稍候（排在第 {n} 位）', connecting: '正在入寺…', offline: '暂时连不上寺里，正在重试…', offline_act: '还没连上寺里，暂时不能这样做',
    move_click: '寺里人多，暂时只能点地面走（键盘走路先停用）', move_free: '可以用键盘走路了',
    demo_banner: '演示：这里的其他人都是模拟的，不是真人', demo_count: '演示',
    online: '此刻 {n} 人', door_in: '可以进去，里面有 {n} 人', sound_on: '声音已开', sound_off: '已静音', time_btn: "环境预览", time_slider: '时辰', lang_btn: '语言', forum: '论坛', forum_tip: '论坛：交流、建议与问题反馈',
    a_incense: '上香', a_bell: '敲钟', a_worship: '礼拜', a_lamp: '点灯', a_sit: '静坐', hint: '点地面走过去 · 拖动转视角', no_webgl: '这个浏览器不能显示 3D 画面（WebGL）。请换用最新版的 Chrome、Edge、Safari 或 Firefox。', bow_pop: '向对方鞠躬',
    sit_t: '静坐', sit_d: '选一段时间。钟声响起时开始，<br>再次响起时圆满。', min: '{n} 分', cancel: '取消', lamp_t: '点一盏灯', lamp_d: '灯会在灯台上亮一个小时，大家都看得到。', lamp_ph: '写下心愿（只留在你心里，不会上传，也不会保存）', lamp_go: '点亮',
    sit_run: '静 坐 中', sit_stop: '出定',
    t_prev: '预览 {t} · {sc}', t_now_label: '寺里此刻 · {sc}', t_now_btn: '回到此刻',
    slow_incense: '香已上好，稍候再上', slow_bell: '钟声尚在回荡，稍候再敲', slow_worship: '稍歇片刻，再行礼拜', slow_lamp: '灯已点亮，稍候再点一盏', slow_wait: '稍候片刻',
    mine_incense: '你的香还在燃着', mine_lamp: '你的灯还亮着', full_incense: '香炉已满，稍候再上', full_lamp: '灯台已满，稍候再点', pair_bow: '刚向对方鞠过躬了', gone: '对方已经离开了', away_target: '对方暂离中',
    lamp_done: '灯已点亮，愿所愿皆安', sit_done: '静坐圆满 · {m} 分钟', sit_out: '出定', my_cushion: '这是你的蒲团', cushion_taken: '这个蒲团已经有人坐了，换一个吧', mat_taken: '这个礼拜垫有人正在礼拜，稍候或换一个', garden_sow: '种下了，浇过水才会长', garden_water: '浇过水了，菜慢慢长', garden_harvest: '收了一畦菜，空出来可以再种', garden_changed: '这块菜畦刚有人照料过，再看一眼', garden_growing: '菜还在长，约 {m} 分钟后成熟', garden_dry: '水缸里没水了，要等人挑水来', garden_tank: '水缸：{n} / {c} 份水', water_fetch: '打了两桶水，挑到菜园北头的水缸倒进去', brick_pick: '抱起一块砖，走到工地放下', brick_back: '把砖放回砖堆了', brick_put: '放下了一块砖 · 工地上共 {n} 块', brick_site: '工地上共有 {n} 块砖（最多 {cap}）：先到砖堆抱一块', full_brick: '工地已经放满了，先不用搬', brick_empty: '先到砖堆抱一块砖', water_back: '水倒回井里了', water_empty: '没挑着水，先去井边打水', full_water: '水缸满了', garden_pour: '倒进水缸了', sweep_done: '扫掉了一堆落叶', sweep_all: '这里扫干净了', sweep_clean: '这里已经扫干净了，落叶过一阵会再落下来', bowed_you: '有一位访客向你鞠躬', bow_back_btn: '回礼', bowed_back: '对方向你回礼', med_bows: '静坐时有 {n} 位访客向你鞠躬', circuit_t: '绕塔', circuit_d: '顺时针绕佛塔，佛塔在右手边。点别处就停下。', laps: '{n} 圈', circuit_go: '开始绕塔：{n} 圈', circuit_done: '绕塔圆满 · {n} 圈',
    bell_morning: '晨钟响起', bell_evening: '暮钟响起', me: '你',
    a_gassho: '合掌', a_muyu: '木鱼', far: '离得太远了，走近一些再试', blocked: '那里走不过去', name_fmt: '{a}{b}',
    name_adj: ['慧', '静', '觉', '了', '圆', '妙', '淳', '智', '弘', '真', '寂', '澄', '玄', '融', '慎', '守', '默', '和', '恩', '崇', '谦', '德', '达', '怀', '直', '宽', '澹', '悦', '善', '仁', '泰', '普'],
    name_noun: ['明', '安', '心', '云', '林', '如', '曦', '然', '月', '峰', '禅', '泉', '定', '岩', '舟', '松', '屿', '风', '野', '柏', '岚', '萍', '霞', '梧', '竹', '晨', '谷', '湖', '苇', '晖', '泓', '鹤'],
    sl_incense: '上香|香', sl_bell: '敲钟|钟', sl_worship: '礼拜|拜|三拜', sl_gassho: '合掌', sl_muyu: '木鱼|敲木鱼', sl_bow: '鞠躬', sl_lamp: '点灯|灯', sl_sit: '静坐|打坐|坐', sl_help: '帮助|命令', sl_key: '快捷键', cmd_ph: '输入命令，例如 /鞠躬 或 /帮助', cmd_label: '动作命令', no_chat: '这里不能聊天，只能输入 / 开头的动作命令', cmd_unknown: '没有这个命令：/{c}。输入 /帮助 看全部命令', cmd_help: '命令：{list}', pick_first: '请先选中一个人（点他，或按 Tab）', key_set: '{a} 的快捷键改成 {k}', key_bad: '快捷键只能是一个字母或数字', did_gassho: '你合掌', did_muyu: '你敲木鱼',
    scene_label: '寺院庭院。按 Tab 依次选中附近的人，按 Enter 鞠躬',
    badge_test: '测试', badge_maint: '维护', // 名牌旁的小字（#579）：服务器给的测试 / 维护标识
    sel_who: '已选中：{name}，约 {m} 米。按 Enter 鞠躬，Esc 取消', nobody_near: '附近没有其他人',
    parts: ['深夜', '黎明前', '清晨', '上午', '正午', '午后', '黄昏', '夜', '深夜'], sc: '{z}时 · {d}',
  },
  'zh-Hant': {
    portal_in: "前往{place}，那裡有 {n} 人", // 走近传送入口时那张图的真实人数（amzzoo/temple#414 第 4 步）
    map_nalanda: "那爛陀寺", map_bamboo: "竹林精舍", go_to: "前往{place}", go_going: "正在前往{place}…", go_target: "這裡去不了", go_wait: "剛傳送過，請稍候再走", go_worship: "禮拜中，拜完再走", go_busy: "山門人多，{s} 秒後再試", // 多地图传送（amzzoo/temple#414）
    lecture_title: "講堂", lecture_start: "開始聽", lecture_stop: "停止聽", lecture_retry: "重試", lecture_offline: "連線中，請稍候再聽", lecture_error: "媒體暫時無法播放，請重試",
    lecture_wait: "下次開講：{t}", lecture_listening: "正在收聽，與講堂同步", lecture_loading: "正在接入講堂…", lecture_join: "點擊開始聽，接上目前進度", lecture_empty: "暫無節目", lecture_recorded: "錄播", lecture_far: "走近講堂或露天說法場就聽得到", lecture_links: "外部收聽（會離開本站，新分頁打開）", lecture_about: "來源與授權", lecture_close: "收起", lecture_unlock: "啟用聲音", lecture_unlock_hint: "瀏覽器還沒讓這頁播放聲音：點「啟用聲音」就聽得到", lecture_stopped: "已停止，點「開始聽」再聽",
    env_title: "環境預覽", env_note: "測試預覽，只影響此視窗的畫面。", env_dawn: "日出", env_noon: "正午", env_dusk: "日落",
    env_night: "夜間", env_weather: "天氣", env_reset: "恢復即時／預設", weather_clear: "晴天", weather_overcast: "陰天", weather_rain: "雨天", weather_fog: "霧天",
    _n: '繁體中文', _html: 'zh-Hant', name: '靜山寺', plaque: '靜 山 寺', tagline: '山中一座小寺<br>與大家靜靜同在', enter: '入寺', tip: '戴上耳機，效果更好',
    full: '寺中已滿（{n} 人），請稍後再來', busy: '這個網路已有太多人在寺中，請稍後再來', origin: '請從靜山寺的正式網址進入', version: '靜山寺已更新，請重新整理頁面', replaced: '靜山寺已在另一個視窗開啟', refresh: '重新整理', new_version: '寺裡有更新，重新整理就能看到（不重新整理也能繼續用）', later: '以後再說', flood: '操作太頻繁，連線已中斷。請稍後重新整理頁面',
    watch_btn: '觀禮', watching: '觀禮中：寺中已滿（{n} 人），你沒有自己的蒲團、不算在人數裡；山門附近看到的訪客都是真的人。候補第 {pos} 位：有空位時照排隊的先後請大家入寺', watch_idle: '觀禮中：寺中已滿（{n} 人），你沒有自己的蒲團、不算在人數裡；山門附近看到的訪客都是真的人。想入寺可以排隊，有空位時照排隊的先後請大家入寺', watch_wait: '排隊入寺', watch_idle_free: '觀禮中：寺裡現在有 {free} 個空位，按「排隊入寺」就能進去；有人在候補的話照排隊的先後。你還沒入寺，不算在人數裡；山門附近看到的訪客都是真的人', watch_unwait: '取消候補', watch_timeout: '輪到你時沒有入寺，已退出候補；想入寺可以再排', watch_line_full: '候補的人太多，暫時排不進去，請稍後再試', watch_line_busy: '同一個網路排隊的人太多，暫時排不進去，請稍後再試', watch_turn: '輪到你了：座位替你留 {s} 秒，請入寺', watch_enter: '入寺', watch_full: '寺中還是滿的，請繼續觀禮', watch_http: '觀禮的人很多：你看的是大家同一份、每 {s} 秒更新一次的畫面（{age} 秒前），不算在人數裡；畫面上的訪客都是真的人', watch_stale: '畫面更新暫停，正在重試……', watch_live: '改看即時', watch_http_pos: '觀禮的人很多：你看的是大家同一份、每 {s} 秒更新一次的畫面（{age} 秒前），不算在人數裡；畫面上的訪客都是真的人。候補第 {pos} 位：輪到你時會請你入寺', watch_q_no: '觀禮的人很多：你看的是大家同一份、每 {s} 秒更新一次的畫面（{age} 秒前）。候補的人太多，暫時排不進去，請稍後再來',
    queue: '山門外人多，請稍候（排在第 {n} 位）', connecting: '正在入寺…', offline: '暫時連不上寺裡，正在重試…', offline_act: '還沒連上寺裡，暫時不能這樣做',
    move_click: '寺裡人多，暫時只能點地面走（鍵盤走路先停用）', move_free: '可以用鍵盤走路了',
    demo_banner: '展示：這裡的其他人都是模擬的，不是真人', demo_count: '展示',
    online: '此刻 {n} 人', door_in: '可以進去，裡面有 {n} 人', sound_on: '聲音已開', sound_off: '已靜音', time_btn: "環境預覽", time_slider: '時辰', lang_btn: '語言', forum: '論壇', forum_tip: '論壇：交流、建議與問題回報',
    a_incense: '上香', a_bell: '敲鐘', a_worship: '禮拜', a_lamp: '點燈', a_sit: '靜坐', hint: '點地面走過去 · 拖動轉視角', no_webgl: '這個瀏覽器不能顯示 3D 畫面（WebGL）。請換用最新版的 Chrome、Edge、Safari 或 Firefox。', bow_pop: '向對方鞠躬',
    sit_t: '靜坐', sit_d: '選一段時間。鐘聲響起時開始，<br>再次響起時圓滿。', min: '{n} 分', cancel: '取消', lamp_t: '點一盞燈', lamp_d: '燈會在燈台上亮一個小時，大家都看得到。', lamp_ph: '寫下心願（只留在你心裡，不會上傳，也不會儲存）', lamp_go: '點亮',
    sit_run: '靜 坐 中', sit_stop: '出定',
    t_prev: '預覽 {t} · {sc}', t_now_label: '寺裡此刻 · {sc}', t_now_btn: '回到此刻',
    slow_incense: '香已上好，稍候再上', slow_bell: '鐘聲尚在迴盪，稍候再敲', slow_worship: '稍歇片刻，再行禮拜', slow_lamp: '燈已點亮，稍候再點一盞', slow_wait: '稍候片刻',
    mine_incense: '你的香還在燃著', mine_lamp: '你的燈還亮著', full_incense: '香爐已滿，稍候再上', full_lamp: '燈台已滿，稍候再點', pair_bow: '剛向對方鞠過躬了', gone: '對方已經離開了', away_target: '對方暫離中',
    lamp_done: '燈已點亮，願所願皆安', sit_done: '靜坐圓滿 · {m} 分鐘', sit_out: '出定', my_cushion: '這是你的蒲團', cushion_taken: '這個蒲團已經有人坐了，換一個吧', mat_taken: '這個禮拜墊有人正在禮拜，稍候或換一個', garden_sow: '種下了，澆過水才會長', garden_water: '澆過水了，菜慢慢長', garden_harvest: '收了一畦菜，空出來可以再種', garden_changed: '這塊菜畦剛有人照料過，再看一眼', garden_growing: '菜還在長，約 {m} 分鐘後成熟', garden_dry: '水缸裡沒水了，要等人挑水來', garden_tank: '水缸：{n} / {c} 份水', water_fetch: '打了兩桶水，挑到菜園北頭的水缸倒進去', brick_pick: '抱起一塊磚，走到工地放下', brick_back: '把磚放回磚堆了', brick_put: '放下了一塊磚 · 工地上共 {n} 塊', brick_site: '工地上共有 {n} 塊磚（最多 {cap}）：先到磚堆抱一塊', full_brick: '工地已經放滿了，先不用搬', brick_empty: '先到磚堆抱一塊磚', water_back: '水倒回井裡了', water_empty: '沒挑著水，先去井邊打水', full_water: '水缸滿了', garden_pour: '倒進水缸了', sweep_done: '掃掉了一堆落葉', sweep_all: '這裡掃乾淨了', sweep_clean: '這裡已經掃乾淨了，落葉過一陣會再落下來', bowed_you: '有一位訪客向你鞠躬', bow_back_btn: '回禮', bowed_back: '對方向你回禮', med_bows: '靜坐時有 {n} 位訪客向你鞠躬', circuit_t: '繞塔', circuit_d: '順時針繞佛塔，佛塔在右手邊。點別處就停下。', laps: '{n} 圈', circuit_go: '開始繞塔：{n} 圈', circuit_done: '繞塔圓滿 · {n} 圈',
    bell_morning: '晨鐘響起', bell_evening: '暮鐘響起', me: '你',
    a_gassho: '合掌', a_muyu: '木魚', far: '離得太遠了，走近一些再試', blocked: '那裡走不過去', name_fmt: '{a}{b}',
    name_adj: ['慧', '靜', '覺', '了', '圓', '妙', '淳', '智', '弘', '真', '寂', '澄', '玄', '融', '慎', '守', '默', '和', '恩', '崇', '謙', '德', '達', '懷', '直', '寬', '澹', '悅', '善', '仁', '泰', '普'],
    name_noun: ['明', '安', '心', '雲', '林', '如', '曦', '然', '月', '峰', '禪', '泉', '定', '巖', '舟', '松', '嶼', '風', '野', '柏', '嵐', '萍', '霞', '梧', '竹', '晨', '谷', '湖', '葦', '暉', '泓', '鶴'],
    sl_incense: '上香|香', sl_bell: '敲鐘|鐘', sl_worship: '禮拜|拜|三拜', sl_gassho: '合掌', sl_muyu: '木魚|敲木魚', sl_bow: '鞠躬', sl_lamp: '點燈|燈', sl_sit: '靜坐|打坐|坐', sl_help: '說明|指令', sl_key: '快捷鍵', cmd_ph: '輸入指令，例如 /鞠躬 或 /說明', cmd_label: '動作指令', no_chat: '這裡不能聊天，只能輸入 / 開頭的動作指令', cmd_unknown: '沒有這個指令：/{c}。輸入 /說明 看全部指令', cmd_help: '指令：{list}', pick_first: '請先選取一個人（點他，或按 Tab）', key_set: '{a} 的快捷鍵改成 {k}', key_bad: '快捷鍵只能是一個字母或數字', did_gassho: '你合掌', did_muyu: '你敲木魚',
    badge_test: '測試', badge_maint: '維護', // 名牌旁的小字（#579）：服务器给的测试 / 维护标识
    scene_label: '寺院庭院。按 Tab 依次選取附近的人，按 Enter 鞠躬',
    sel_who: '已選取：{name}，約 {m} 公尺。按 Enter 鞠躬，Esc 取消', nobody_near: '附近沒有其他人',
    parts: ['深夜', '黎明前', '清晨', '上午', '正午', '午後', '黃昏', '夜', '深夜'], sc: '{z}時 · {d}',
  },
  en: {
    portal_in: "{place}: {n} here now", // 走近传送入口时那张图的真实人数（amzzoo/temple#414 第 4 步）
    map_nalanda: "Nalanda", map_bamboo: "Bamboo Grove", go_to: "Go to {place}", go_going: "Going to {place}…", go_target: "You can't go there from here", go_wait: "You just travelled. Please wait a moment", go_worship: "Finish your bows first", go_busy: "The gate is busy. Try again in {s} s", // 多地图传送（amzzoo/temple#414）
    lecture_title: "Lecture hall", lecture_start: "Start listening", lecture_stop: "Stop listening", lecture_retry: "Retry", lecture_offline: "Connecting. Please wait.", lecture_error: "Unable to play this recording. Please retry.",
    lecture_wait: "Next session: {t}", lecture_listening: "Listening in sync with the hall", lecture_loading: "Joining the session…", lecture_join: "Start listening to join the current session", lecture_empty: "No program scheduled", lecture_recorded: "Recorded", lecture_far: "Walk near the lecture hall or the open-air teaching ground to hear it", lecture_links: "Listen elsewhere (leaves this site, opens a new tab)", lecture_about: "Source & permission", lecture_close: "Close", lecture_unlock: "Turn on sound", lecture_unlock_hint: "The browser has not allowed sound on this page yet. Press “Turn on sound” to listen", lecture_stopped: "Stopped. Press “Start listening” to hear it again",
    env_title: "Environment preview", env_note: "Test preview. Changes only the view in this window.", env_dawn: "Sunrise", env_noon: "Noon", env_dusk: "Sunset",
    env_night: "Night", env_weather: "Weather", env_reset: "Live / default", weather_clear: "Clear", weather_overcast: "Overcast", weather_rain: "Rain", weather_fog: "Fog",
    _n: 'English', _html: 'en', name: 'Jingshan Temple', plaque: '静 山 寺', tagline: 'A small temple in the mountains<br>Sit quietly, together', enter: 'Enter', tip: 'Best with headphones',
    full: 'The temple is full ({n} people). Please come back a little later.', busy: 'Too many people from this network are already here. Please come back later.', origin: 'Please enter through the official Jingshan Temple address', version: 'Jingshan Temple has been updated. Please refresh.', replaced: 'Jingshan Temple is open in another window', refresh: 'Refresh', new_version: 'The temple has been updated. Refresh to see the latest (you can keep going without it).', later: 'Later', flood: 'Too many actions, so you were disconnected. Please refresh later.',
    watch_btn: 'Watch', watching: 'Watching: the temple is full ({n} people). You have no cushion of your own and are not counted; the visitors you see near the gate are real people. You are number {pos} in line; when a place frees up, people are invited in the order they joined the line.', watch_idle: 'Watching: the temple is full ({n} people). You have no cushion of your own and are not counted; the visitors you see near the gate are real people. To go in, join the line; when a place frees up, people are invited in the order they joined.', watch_wait: 'Join the line', watch_idle_free: 'Watching: there are {free} free places now. Press “Join the line” to go in; if others are waiting, people go in the order they joined. You have not entered yet and are not counted; the visitors you see near the gate are real people.', watch_unwait: 'Leave the line', watch_timeout: 'It was your turn but you did not enter, so you left the line. You can join again.', watch_line_full: 'The waiting line is full for now. Please try again later.', watch_line_busy: 'Too many people on this network are already in line. Please try again later.', watch_turn: 'It is your turn: a place is held for you for {s} seconds. Please enter.', watch_enter: 'Enter', watch_full: 'Still full. Please keep watching.', watch_http: 'Many people are watching: you see a shared view updated every {s} s ({age} s ago). You are not counted; every visitor shown is a real person', watch_stale: 'Updates paused, retrying…', watch_live: 'Watch live', watch_http_pos: 'Many people are watching: you see a shared view updated every {s} s ({age} s ago). You are not counted; every visitor shown is a real person. You are number {pos} in line: you will be invited in when it is your turn', watch_q_no: 'Many people are watching: you see a shared view updated every {s} s ({age} s ago). The waiting line is full for now; please come back later',
    queue: 'Many people are at the gate. Please wait a moment (you are number {n} in line).', connecting: 'Entering the temple…', offline: "Can't reach the temple right now. Retrying…", offline_act: "Not connected yet, so you can't do that right now",
    move_click: 'The temple is busy: for now, click the ground to walk (keyboard walking is paused).', move_free: 'Keyboard walking is available again.',
    demo_banner: 'Demo: the other people here are simulated, not real', demo_count: 'Demo',
    online: '{n} now', door_in: 'You can go in · {n} inside', sound_on: 'Sound on', sound_off: 'Muted', time_btn: "Environment preview", time_slider: 'Time of day', lang_btn: 'Language', forum: 'Forum', forum_tip: 'Forum: discussion, suggestions and bug reports',
    a_incense: 'Incense', a_bell: 'Bell', a_worship: 'Prostrate', a_lamp: 'Lamp', a_sit: 'Sit', hint: 'Tap the ground to walk · Drag to look around', no_webgl: 'This browser cannot show the 3D temple (WebGL). Please use a recent Chrome, Edge, Safari or Firefox.', bow_pop: 'Bow to them',
    sit_t: 'Sit', sit_d: 'Choose a length of time. A bell begins your sitting,<br>and a bell ends it.', min: '{n} min', cancel: 'Cancel', lamp_t: 'Light a lamp', lamp_d: 'Your lamp will glow on the stand for an hour, for everyone to see.', lamp_ph: 'Write a wish (it stays with you, never uploaded or saved)', lamp_go: 'Light it',
    sit_run: 'Sitting', sit_stop: 'End',
    t_prev: 'Preview {t} · {sc}', t_now_label: 'Now at the temple · {sc}', t_now_btn: 'Back to now',
    slow_incense: 'Your incense is burning. Wait a moment before offering more.', slow_bell: 'The bell is still ringing. Wait a moment.', slow_worship: 'Rest a moment before prostrating again.', slow_lamp: 'Your lamp is lit. Wait a while before lighting another.', slow_wait: 'Wait a moment',
    mine_incense: 'Your incense is still burning', mine_lamp: 'Your lamp is still lit', full_incense: 'The incense burner is full. Please wait a little.', full_lamp: 'The lamp stand is full. Please wait a little.', pair_bow: 'You just bowed to them', gone: 'They have already left', away_target: 'They are away right now',
    lamp_done: 'Your lamp is lit. May your wish come true.', sit_done: 'Sitting complete · {m} min', sit_out: 'Sitting ended', my_cushion: 'This is your cushion', cushion_taken: 'Someone is already sitting on this cushion — try another', mat_taken: 'Someone is prostrating on this mat — wait a moment or use another', garden_sow: 'Seeds sown. They need water to grow', garden_water: 'Watered. The crop will grow slowly', garden_harvest: 'Harvested. The bed is free to sow again', garden_changed: 'Someone just tended this bed. Take another look', garden_growing: 'Still growing, ripe in about {m} min', garden_dry: 'The water jar is empty. Someone needs to fetch water', garden_tank: 'Water jar: {n} / {c}', water_fetch: 'Two buckets drawn. Carry them to the water jar at the north end of the garden', brick_pick: 'You picked up a brick. Carry it to the building site', brick_back: 'You put the brick back on the pile', brick_put: 'You set down a brick · {n} at the site', brick_site: 'The site has {n} bricks (up to {cap}). Pick one up at the pile first', full_brick: 'The site is full for now — no need to carry more', brick_empty: 'Pick up a brick at the pile first', water_back: 'The water went back into the well', water_empty: 'You are not carrying water. Draw some at the well first', full_water: 'The water jar is full', garden_pour: 'Poured into the water jar', sweep_done: 'Swept away a pile of leaves', sweep_all: 'This spot is clean now', sweep_clean: 'Already swept clean. Leaves will fall again in a while', bowed_you: 'Someone bowed to you', bow_back_btn: 'Bow back', bowed_back: 'They bowed back to you', med_bows: '{n} visitors bowed to you while you were sitting', circuit_t: 'Circle the stupa', circuit_d: 'Walk clockwise around the stupa, keeping it on your right. Tap anywhere else to stop.', laps: '{n} rounds', circuit_go: 'Circling the stupa: {n} rounds', circuit_done: 'Circling complete · {n} rounds',
    bell_morning: 'The morning bell rings', bell_evening: 'The evening bell rings', me: 'You',
    a_gassho: 'Palms together', a_muyu: 'Wooden fish', far: 'Too far away. Walk a little closer and try again.', blocked: 'You can\'t walk there', name_fmt: '{a} {b}',
    name_adj: ['Quiet', 'Distant', 'Gentle', 'Clear', 'Pale', 'Drifting', 'Hidden', 'Bright', 'Evening', 'Dawn', 'Soft', 'Mountain', 'Rain-washed', 'Moonlit', 'Slow', 'Little', 'Still', 'Silent', 'Summer', 'Autumn', 'Spring', 'Winter', 'Amber', 'Silver', 'Misty', 'Wandering', 'Humble', 'Tender', 'Calm', 'Deep', 'Starlit', 'Green'],
    name_noun: ['Stream', 'Cloud', 'Wind', 'Pine', 'Leaf', 'Bamboo', 'Brook', 'Snow', 'Star', 'Dew', 'Bell', 'Sparrow', 'Lotus', 'Stone', 'Lantern', 'Mist', 'River', 'Moon', 'Rain', 'Willow', 'Heron', 'Valley', 'Lake', 'Reed', 'Plum', 'Cedar', 'Crane', 'Pebble', 'Hill', 'Shore', 'Meadow', 'Ember'],
    badge_test: 'test', badge_maint: 'maintainer', // 名牌旁的小字（#579）：服务器给的测试 / 维护标识
    sl_incense: 'incense|offer', sl_bell: 'bell|ring', sl_worship: 'worship|prostrate', sl_gassho: 'gassho|palms', sl_muyu: 'muyu|woodenfish', sl_bow: 'bow', sl_lamp: 'lamp|light', sl_sit: 'sit|meditate', sl_help: 'help|commands', sl_key: 'key|keys', cmd_ph: 'Type a command, e.g. /bow or /help', cmd_label: 'Action command', no_chat: 'There is no chat here. Only commands starting with / work', cmd_unknown: 'Unknown command: /{c}. Type /help to see all commands', cmd_help: 'Commands: {list}', pick_first: 'Select someone first (tap them, or press Tab)', key_set: 'Shortcut for {a} is now {k}', key_bad: 'A shortcut must be a single letter or digit', did_gassho: 'You put your palms together', did_muyu: 'You strike the wooden fish',
    scene_label: 'Temple courtyard. Press Tab to select people nearby, Enter to bow',
    sel_who: 'Selected: {name}, about {m} m away. Press Enter to bow, Esc to cancel', nobody_near: 'No one else is nearby',
    parts: ['Late night', 'Before dawn', 'Early morning', 'Morning', 'Midday', 'Afternoon', 'Dusk', 'Night', 'Late night'], sc: '{d}',
  },
  th: {
    portal_in: "ไป{place} ตอนนี้มี {n} คน", // 走近传送入口时那张图的真实人数（amzzoo/temple#414 第 4 步）
    map_nalanda: "นาลันทา", map_bamboo: "เวฬุวัน", go_to: "ไปยัง{place}", go_going: "กำลังไป{place}…", go_target: "ไปที่นั่นจากที่นี่ไม่ได้", go_wait: "เพิ่งเดินทางมา โปรดรอสักครู่", go_worship: "กราบให้เสร็จก่อน", go_busy: "ประตูคนแน่น ลองใหม่ใน {s} วินาที", // 多地图传送（amzzoo/temple#414）
    lecture_title: "หอบรรยายธรรม", lecture_start: "เริ่มฟัง", lecture_stop: "หยุดฟัง", lecture_retry: "ลองอีกครั้ง", lecture_offline: "กำลังเชื่อมต่อ โปรดรอสักครู่", lecture_error: "ยังเล่นสื่อนี้ไม่ได้ โปรดลองอีกครั้ง",
    lecture_wait: "ครั้งถัดไป: {t}", lecture_listening: "กำลังฟังพร้อมกับหอบรรยาย", lecture_loading: "กำลังเข้าร่วม…", lecture_join: "กดเริ่มฟังเพื่อเข้าร่วมช่วงที่กำลังบรรยาย", lecture_empty: "ยังไม่มีกำหนดการ", lecture_recorded: "บันทึกไว้", lecture_far: "เดินเข้าใกล้ศาลาเทศน์หรือลานแสดงธรรมกลางแจ้งก็จะได้ยิน", lecture_links: "ฟังที่เว็บไซต์อื่น (ออกจากเว็บนี้ เปิดแท็บใหม่)", lecture_about: "แหล่งที่มาและการอนุญาต", lecture_close: "ปิด", lecture_unlock: "เปิดเสียง", lecture_unlock_hint: "เบราว์เซอร์ยังไม่อนุญาตให้หน้านี้เล่นเสียง กด “เปิดเสียง” เพื่อฟัง", lecture_stopped: "หยุดแล้ว กด “เริ่มฟัง” เพื่อฟังอีกครั้ง",
    env_title: "ตัวอย่างสภาพแวดล้อม", env_note: "ตัวอย่างทดสอบ เปลี่ยนเฉพาะภาพในหน้าต่างนี้", env_dawn: "พระอาทิตย์ขึ้น", env_noon: "เที่ยงวัน", env_dusk: "พระอาทิตย์ตก",
    env_night: "กลางคืน", env_weather: "สภาพอากาศ", env_reset: "เวลาจริง / ค่าเริ่มต้น", weather_clear: "ท้องฟ้าแจ่มใส", weather_overcast: "เมฆครึ้ม", weather_rain: "ฝน", weather_fog: "หมอก",
    _n: 'ไทย', _html: 'th', name: 'วัดจิ้งซาน', plaque: '静 山 寺', tagline: 'วัดเล็ก ๆ กลางขุนเขา<br>นั่งสงบนิ่งไปด้วยกัน', enter: 'เข้าวัด', tip: 'ใส่หูฟังจะได้บรรยากาศดีที่สุด',
    full: 'ในวัดเต็มแล้ว ({n} คน) โปรดกลับมาใหม่ภายหลัง', busy: 'มีผู้คนจากเครือข่ายนี้อยู่ในวัดมากเกินไป โปรดกลับมาใหม่ภายหลัง', origin: 'โปรดเข้าผ่านที่อยู่เว็บทางการของวัดจิ้งซาน', version: 'วัดจิ้งซานมีการอัปเดต โปรดรีเฟรชหน้า', replaced: 'วัดจิ้งซานเปิดอยู่ในหน้าต่างอื่น', refresh: 'รีเฟรช', new_version: 'วัดมีการปรับปรุงใหม่ รีเฟรชเพื่อดูเวอร์ชันล่าสุด (ไม่รีเฟรชก็ใช้ต่อได้)', later: 'ภายหลัง', flood: 'ทำรายการถี่เกินไป การเชื่อมต่อถูกตัด โปรดรีเฟรชภายหลัง',
    watch_btn: 'ชมจากด้านนอก', watching: 'กำลังชม: ในวัดเต็มแล้ว ({n} คน) คุณไม่มีเบาะของตัวเองและไม่ถูกนับรวม ผู้มาเยือนที่เห็นใกล้ประตูวัดเป็นคนจริง คุณอยู่ลำดับที่ {pos} เมื่อมีที่ว่างจะเชิญเข้าวัดตามลำดับการต่อคิว', watch_idle: 'กำลังชม: ในวัดเต็มแล้ว ({n} คน) คุณไม่มีเบาะของตัวเองและไม่ถูกนับรวม ผู้มาเยือนที่เห็นใกล้ประตูวัดเป็นคนจริง หากอยากเข้าวัดให้ต่อคิว เมื่อมีที่ว่างจะเชิญตามลำดับการต่อคิว', watch_wait: 'ต่อคิวเข้าวัด', watch_idle_free: 'กำลังชม: ตอนนี้มีที่ว่าง {free} ที่ กด “ต่อคิวเข้าวัด” เพื่อเข้าไปได้ ถ้ามีคนรออยู่จะเข้าตามลำดับการต่อคิว คุณยังไม่ได้เข้าวัดและไม่ถูกนับรวม ผู้มาเยือนที่เห็นใกล้ประตูวัดเป็นคนจริง', watch_unwait: 'ออกจากคิว', watch_timeout: 'ถึงคิวแล้วแต่ไม่ได้เข้าวัด จึงออกจากคิวแล้ว ต่อคิวใหม่ได้', watch_line_full: 'คิวเต็มแล้ว ยังต่อคิวไม่ได้ กรุณาลองใหม่ภายหลัง', watch_line_busy: 'มีคนจากเครือข่ายนี้ต่อคิวมากเกินไป ยังต่อคิวไม่ได้ กรุณาลองใหม่ภายหลัง', watch_turn: 'ถึงคิวของคุณแล้ว: กันที่ไว้ให้ {s} วินาที โปรดเข้าวัด', watch_enter: 'เข้าวัด', watch_full: 'ยังเต็มอยู่ โปรดชมต่อ', watch_http: 'มีผู้ชมจำนวนมาก: คุณเห็นภาพเดียวกับทุกคนซึ่งอัปเดตทุก {s} วินาที ({age} วินาทีที่แล้ว) ไม่นับรวมในจำนวนคน ผู้มาเยือนทุกคนในภาพเป็นคนจริง', watch_stale: 'หยุดอัปเดตชั่วคราว กำลังลองใหม่…', watch_live: 'ดูแบบสด', watch_http_pos: 'มีผู้ชมจำนวนมาก: คุณเห็นภาพเดียวกับทุกคนซึ่งอัปเดตทุก {s} วินาที ({age} วินาทีที่แล้ว) ไม่นับรวมในจำนวนคน ผู้มาเยือนทุกคนในภาพเป็นคนจริง คุณอยู่ลำดับที่ {pos} ในคิว: เมื่อถึงคิวจะเชิญคุณเข้า', watch_q_no: 'มีผู้ชมจำนวนมาก: คุณเห็นภาพเดียวกับทุกคนซึ่งอัปเดตทุก {s} วินาที ({age} วินาทีที่แล้ว) ตอนนี้คิวเต็ม โปรดกลับมาใหม่ภายหลัง',
    queue: 'มีผู้คนรออยู่หน้าประตูวัดมาก โปรดรอสักครู่ (คุณอยู่ลำดับที่ {n})', connecting: 'กำลังเข้าวัด…', offline: 'ยังเชื่อมต่อวัดไม่ได้ กำลังลองใหม่…', offline_act: 'ยังไม่ได้เชื่อมต่อ จึงยังทำไม่ได้ในตอนนี้',
    move_click: 'ตอนนี้วัดมีผู้คนมาก ชั่วคราวให้คลิกที่พื้นเพื่อเดิน (ปิดการเดินด้วยแป้นพิมพ์ไว้ก่อน)', move_free: 'เดินด้วยแป้นพิมพ์ได้อีกครั้งแล้ว',
    demo_banner: 'โหมดตัวอย่าง: คนอื่นในวัดเป็นการจำลอง ไม่ใช่คนจริง', demo_count: 'ตัวอย่าง',
    online: 'ขณะนี้ {n} คน', door_in: 'เข้าไปได้ ข้างในมี {n} คน', sound_on: 'เปิดเสียง', sound_off: 'ปิดเสียง', time_btn: "ตัวอย่างสภาพแวดล้อม", time_slider: 'ช่วงเวลา', lang_btn: 'ภาษา', forum: 'เว็บบอร์ด', forum_tip: 'เว็บบอร์ด: พูดคุย เสนอแนะ และแจ้งปัญหา',
    a_incense: 'ธูป', a_bell: 'ระฆัง', a_worship: 'กราบ', a_lamp: 'ประทีป', a_sit: 'สมาธิ', hint: 'แตะพื้นเพื่อเดินไป · ลากเพื่อหมุนมุมมอง', no_webgl: 'เบราว์เซอร์นี้แสดงภาพ 3D (WebGL) ไม่ได้ กรุณาใช้ Chrome, Edge, Safari หรือ Firefox รุ่นล่าสุด', bow_pop: 'ไหว้',
    sit_t: 'นั่งสมาธิ', sit_d: 'เลือกระยะเวลา เริ่มเมื่อระฆังดัง<br>และจบเมื่อระฆังดังอีกครั้ง', min: '{n} นาที', cancel: 'ยกเลิก', lamp_t: 'จุดประทีป', lamp_d: 'ประทีปจะส่องสว่างบนแท่นหนึ่งชั่วโมง ทุกคนมองเห็นได้', lamp_ph: 'เขียนคำอธิษฐาน (เก็บไว้ในใจคุณเท่านั้น ไม่มีการอัปโหลดหรือบันทึก)', lamp_go: 'จุด',
    sit_run: 'กำลังนั่งสมาธิ', sit_stop: 'ออกจากสมาธิ',
    t_prev: 'ตัวอย่าง {t} · {sc}', t_now_label: 'ขณะนี้ที่วัด · {sc}', t_now_btn: 'กลับสู่ปัจจุบัน',
    slow_incense: 'จุดธูปแล้ว โปรดรอสักครู่ก่อนจุดอีก', slow_bell: 'เสียงระฆังยังกังวานอยู่ โปรดรอสักครู่', slow_worship: 'พักสักครู่ก่อนกราบอีกครั้ง', slow_lamp: 'จุดประทีปแล้ว โปรดรอสักพักก่อนจุดดวงใหม่', slow_wait: 'โปรดรอสักครู่',
    mine_incense: 'ธูปของคุณยังจุดอยู่', mine_lamp: 'ประทีปของคุณยังสว่างอยู่', full_incense: 'กระถางธูปเต็มแล้ว โปรดรอสักครู่', full_lamp: 'แท่นประทีปเต็มแล้ว โปรดรอสักครู่', pair_bow: 'คุณเพิ่งไหว้อีกฝ่ายไป', gone: 'อีกฝ่ายออกไปแล้ว', away_target: 'อีกฝ่ายไม่อยู่ชั่วคราว',
    lamp_done: 'จุดประทีปแล้ว ขอให้สมดังปรารถนา', sit_done: 'นั่งสมาธิครบ · {m} นาที', sit_out: 'ออกจากสมาธิแล้ว', my_cushion: 'นี่คือเบาะของคุณ', cushion_taken: 'มีคนนั่งเบาะนี้อยู่แล้ว ลองเบาะอื่นนะ', mat_taken: 'มีคนกำลังกราบบนเบาะนี้อยู่ รอสักครู่หรือใช้เบาะอื่น', garden_sow: 'หว่านเมล็ดแล้ว ต้องรดน้ำจึงจะงอก', garden_water: 'รดน้ำแล้ว ผักจะค่อย ๆ โต', garden_harvest: 'เก็บผักแล้ว แปลงว่างพร้อมปลูกใหม่', garden_changed: 'มีคนเพิ่งดูแลแปลงนี้ ลองดูอีกครั้ง', garden_growing: 'ผักยังโตอยู่ อีกราว {m} นาทีจะสุก', garden_dry: 'โอ่งน้ำว่างแล้ว ต้องรอคนไปตักน้ำมา', garden_tank: 'โอ่งน้ำ: {n} / {c}', water_fetch: 'ตักน้ำได้สองถังแล้ว หาบไปเทในโอ่งทางเหนือของสวนผัก', brick_pick: 'ยกอิฐขึ้นหนึ่งก้อน นำไปวางที่ไซต์ก่อสร้าง', brick_back: 'วางอิฐคืนกองแล้ว', brick_put: 'วางอิฐหนึ่งก้อน · ที่ไซต์มี {n} ก้อน', brick_site: 'ที่ไซต์มีอิฐ {n} ก้อน (สูงสุด {cap}) ไปยกอิฐที่กองก่อน', full_brick: 'ไซต์ก่อสร้างเต็มแล้ว ยังไม่ต้องขน', brick_empty: 'ไปยกอิฐที่กองก่อน', water_back: 'เทน้ำกลับลงบ่อแล้ว', water_empty: 'ยังไม่ได้หาบน้ำ ไปตักที่บ่อก่อน', full_water: 'โอ่งน้ำเต็มแล้ว', garden_pour: 'เทลงโอ่งแล้ว', sweep_done: 'กวาดใบไม้ไปหนึ่งกอง', sweep_all: 'ตรงนี้สะอาดแล้ว', sweep_clean: 'ตรงนี้กวาดสะอาดแล้ว อีกสักพักใบไม้จะร่วงลงมาอีก', bowed_you: 'มีผู้มาเยือนไหว้คุณ', bow_back_btn: 'ไหว้ตอบ', bowed_back: 'อีกฝ่ายไหว้ตอบคุณ', med_bows: 'ระหว่างนั่งสมาธิ มีผู้มาเยือน {n} คนไหว้คุณ', circuit_t: 'เวียนรอบสถูป', circuit_d: 'เดินเวียนขวารอบสถูป ให้สถูปอยู่ทางขวามือ แตะที่อื่นเพื่อหยุด', laps: '{n} รอบ', circuit_go: 'เริ่มเวียนรอบสถูป: {n} รอบ', circuit_done: 'เวียนรอบสถูปครบ · {n} รอบ',
    bell_morning: 'ระฆังยามเช้าดังขึ้น', bell_evening: 'ระฆังยามเย็นดังขึ้น', me: 'คุณ',
    a_gassho: 'พนมมือ', a_muyu: 'เคาะมู่หยู', far: 'อยู่ไกลเกินไป เดินเข้าไปใกล้อีกนิดแล้วลองใหม่', blocked: 'เดินไปตรงนั้นไม่ได้', name_fmt: '{b}{a}',
    name_adj: ['เงียบสงบ', 'แห่งภูเขาไกล', 'แผ่วเบา', 'ใสสะอาด', 'จางจาง', 'ล่องลอย', 'ซ่อนเร้น', 'สดใส', 'ยามเย็น', 'ยามรุ่ง', 'นุ่มนวล', 'แห่งขุนเขา', 'หลังฝน', 'ใต้แสงจันทร์', 'เชื่องช้า', 'น้อย', 'นิ่งสงบ', 'ไร้เสียง', 'ฤดูร้อน', 'ฤดูใบไม้ร่วง', 'ฤดูใบไม้ผลิ', 'ฤดูหนาว', 'สีอำพัน', 'สีเงิน', 'ในม่านหมอก', 'พเนจร', 'ถ่อมตน', 'อ่อนโยน', 'สงบเย็น', 'ลึกซึ้ง', 'ใต้แสงดาว', 'เขียวขจี'],
    badge_test: 'ทดสอบ', badge_maint: 'ผู้ดูแล', // 名牌旁的小字（#579）：服务器给的测试 / 维护标识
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
    lecture_wait: "Buổi tiếp theo: {t}", lecture_listening: "Đang nghe đồng bộ với giảng đường", lecture_loading: "Đang tham gia…", lecture_join: "Bắt đầu nghe để theo buổi giảng hiện tại", lecture_empty: "Chưa có chương trình", lecture_recorded: "Bản ghi", lecture_far: "Đến gần giảng đường hoặc pháp đường ngoài trời là nghe được", lecture_links: "Nghe ở trang khác (rời trang này, mở thẻ mới)", lecture_about: "Nguồn và giấy phép", lecture_close: "Đóng", lecture_unlock: "Bật âm thanh", lecture_unlock_hint: "Trình duyệt chưa cho trang này phát âm thanh. Bấm “Bật âm thanh” để nghe", lecture_stopped: "Đã dừng. Bấm “Bắt đầu nghe” để nghe lại",
    env_title: "Xem trước môi trường", env_note: "Bản xem thử, chỉ thay đổi hình ảnh trong cửa sổ này.", env_dawn: "Bình minh", env_noon: "Giữa trưa", env_dusk: "Hoàng hôn",
    env_night: "Ban đêm", env_weather: "Thời tiết", env_reset: "Thời gian thực / mặc định", weather_clear: "Trời quang", weather_overcast: "Âm u", weather_rain: "Mưa", weather_fog: "Sương mù",
    _n: 'Tiếng Việt', _html: 'vi', name: 'Tĩnh Sơn Tự', plaque: '静 山 寺', tagline: 'Một ngôi chùa nhỏ giữa núi<br>Lặng lẽ ngồi cùng nhau', enter: 'Vào chùa', tip: 'Đeo tai nghe để cảm nhận trọn vẹn',
    full: 'Chùa đã đủ người ({n} người). Xin quay lại sau.', busy: 'Có quá nhiều người từ mạng này đang ở chùa. Xin quay lại sau.', origin: 'Xin vào từ địa chỉ chính thức của Tĩnh Sơn Tự', version: 'Tĩnh Sơn Tự đã được cập nhật. Xin tải lại trang.', replaced: 'Tĩnh Sơn Tự đang mở ở một cửa sổ khác', refresh: 'Tải lại', new_version: 'Chùa vừa được cập nhật. Tải lại để xem bản mới (không tải lại vẫn dùng tiếp được).', later: 'Để sau', flood: 'Thao tác quá nhanh nên đã bị ngắt kết nối. Xin tải lại trang sau.',
    watch_btn: 'Chiêm ngưỡng', watching: 'Đang chiêm ngưỡng: chùa đã đủ người ({n} người). Bạn không có bồ đoàn riêng và không được tính vào số người; những vị khách bạn thấy gần cổng là người thật. Bạn đang ở vị trí thứ {pos} trong hàng chờ; khi có chỗ trống sẽ mời vào theo thứ tự xếp hàng.', watch_idle: 'Đang chiêm ngưỡng: chùa đã đủ người ({n} người). Bạn không có bồ đoàn riêng và không được tính vào số người; những vị khách bạn thấy gần cổng là người thật. Muốn vào chùa hãy xếp hàng; khi có chỗ trống sẽ mời vào theo thứ tự xếp hàng.', watch_wait: 'Xếp hàng vào chùa', watch_idle_free: 'Đang chiêm ngưỡng: hiện có {free} chỗ trống. Bấm “Xếp hàng vào chùa” để vào; nếu có người đang chờ thì vào theo thứ tự xếp hàng. Bạn chưa vào chùa nên không được tính; những vị khách bạn thấy gần cổng là người thật.', watch_unwait: 'Rời hàng chờ', watch_timeout: 'Đã đến lượt nhưng bạn chưa vào nên đã rời hàng chờ. Bạn có thể xếp hàng lại.', watch_line_full: 'Hàng chờ đã đầy, tạm thời chưa xếp được. Vui lòng thử lại sau.', watch_line_busy: 'Quá nhiều người từ mạng này đang xếp hàng, tạm thời chưa xếp được. Vui lòng thử lại sau.', watch_turn: 'Đến lượt bạn: chỗ được giữ cho bạn trong {s} giây, xin mời vào chùa.', watch_enter: 'Vào chùa', watch_full: 'Vẫn còn đầy, xin tiếp tục chiêm ngưỡng.', watch_http: 'Rất đông người đang chiêm ngưỡng: bạn xem hình ảnh chung, cập nhật mỗi {s} giây ({age} giây trước). Bạn không được tính vào số người; mọi vị khách trong hình đều là người thật', watch_stale: 'Tạm dừng cập nhật, đang thử lại…', watch_live: 'Xem trực tiếp', watch_http_pos: 'Rất đông người đang chiêm ngưỡng: bạn xem hình ảnh chung, cập nhật mỗi {s} giây ({age} giây trước). Bạn không được tính vào số người; mọi vị khách trong hình đều là người thật. Bạn đứng thứ {pos} trong hàng chờ: đến lượt bạn sẽ được mời vào', watch_q_no: 'Rất đông người đang chiêm ngưỡng: bạn xem hình ảnh chung, cập nhật mỗi {s} giây ({age} giây trước). Hàng chờ hiện đã đầy, vui lòng quay lại sau',
    queue: 'Trước cổng chùa đang đông người, xin đợi một lát (bạn đứng thứ {n}).', connecting: 'Đang vào chùa…', offline: 'Tạm thời chưa kết nối được với chùa, đang thử lại…', offline_act: 'Chưa kết nối, tạm thời chưa thể làm việc này',
    move_click: 'Chùa đang đông người: tạm thời hãy bấm xuống đất để đi (tạm tắt đi bằng bàn phím).', move_free: 'Đã có thể đi bằng bàn phím trở lại.',
    demo_banner: 'Chế độ thử: những người khác ở đây là mô phỏng, không phải người thật', demo_count: 'Thử',
    online: '{n} người lúc này', door_in: 'Có thể vào · bên trong có {n} người', sound_on: 'Đang bật âm thanh', sound_off: 'Đã tắt âm thanh', time_btn: "Xem trước môi trường", time_slider: 'Thời khắc', lang_btn: 'Ngôn ngữ', forum: 'Diễn đàn', forum_tip: 'Diễn đàn: trao đổi, góp ý và báo lỗi',
    a_incense: 'Hương', a_bell: 'Chuông', a_worship: 'Lễ bái', a_lamp: 'Đèn', a_sit: 'Thiền', hint: 'Chạm mặt đất để đi tới · Kéo để xoay góc nhìn', no_webgl: 'Trình duyệt này không hiển thị được hình 3D (WebGL). Hãy dùng Chrome, Edge, Safari hoặc Firefox bản mới.', bow_pop: 'Cúi chào',
    sit_t: 'Ngồi thiền', sit_d: 'Chọn thời gian. Bắt đầu khi tiếng chuông vang lên,<br>kết thúc khi chuông vang lần nữa.', min: '{n} phút', cancel: 'Hủy', lamp_t: 'Thắp một ngọn đèn', lamp_d: 'Đèn sẽ sáng trên đài trong một giờ, mọi người đều thấy.', lamp_ph: 'Viết điều ước (chỉ ở trong lòng bạn, không tải lên, không lưu lại)', lamp_go: 'Thắp đèn',
    sit_run: 'Đang ngồi thiền', sit_stop: 'Xả thiền',
    t_prev: 'Xem trước {t} · {sc}', t_now_label: 'Bây giờ ở chùa · {sc}', t_now_btn: 'Về hiện tại',
    slow_incense: 'Hương đã thắp, xin đợi một lát', slow_bell: 'Tiếng chuông còn ngân, xin đợi một lát', slow_worship: 'Nghỉ một lát rồi hãy lễ tiếp', slow_lamp: 'Đèn đã thắp, xin đợi một lúc rồi hãy thắp thêm', slow_wait: 'Xin đợi một lát',
    mine_incense: 'Nén hương của bạn vẫn đang cháy', mine_lamp: 'Ngọn đèn của bạn vẫn đang sáng', full_incense: 'Lư hương đã đầy, xin đợi một lát', full_lamp: 'Đài đèn đã đầy, xin đợi một lát', pair_bow: 'Bạn vừa cúi chào người ấy', gone: 'Người ấy đã rời đi', away_target: 'Người ấy đang tạm vắng',
    lamp_done: 'Đèn đã thắp, cầu mong điều ước thành tựu', sit_done: 'Ngồi thiền viên mãn · {m} phút', sit_out: 'Đã xả thiền', my_cushion: 'Đây là bồ đoàn của bạn', cushion_taken: 'Bồ đoàn này đã có người ngồi, hãy chọn chỗ khác', mat_taken: 'Có người đang lễ bái trên tấm đệm này, chờ một chút hoặc dùng tấm khác', garden_sow: 'Đã gieo hạt, cần tưới nước mới lớn', garden_water: 'Đã tưới nước, rau sẽ lớn dần', garden_harvest: 'Đã thu hoạch, luống trống có thể gieo lại', garden_changed: 'Có người vừa chăm luống này, hãy xem lại', garden_growing: 'Rau đang lớn, khoảng {m} phút nữa là chín', garden_dry: 'Chum nước đã cạn, cần người gánh nước về', garden_tank: 'Chum nước: {n} / {c}', water_fetch: 'Đã múc hai thùng nước, gánh đến chum nước ở đầu bắc vườn rau', brick_pick: 'Đã nhấc một viên gạch, mang đến công trường đặt xuống', brick_back: 'Đã đặt gạch lại đống', brick_put: 'Đã đặt một viên gạch · công trường có {n} viên', brick_site: 'Công trường có {n} viên gạch (tối đa {cap}). Hãy lấy một viên ở đống gạch trước', full_brick: 'Công trường đã đủ gạch, tạm chưa cần mang', brick_empty: 'Hãy lấy một viên gạch ở đống gạch trước', water_back: 'Đã đổ nước lại vào giếng', water_empty: 'Bạn chưa gánh nước, hãy ra giếng múc trước', full_water: 'Chum nước đã đầy', garden_pour: 'Đã đổ vào chum nước', sweep_done: 'Đã quét đi một đống lá', sweep_all: 'Chỗ này đã sạch', sweep_clean: 'Chỗ này đã quét sạch, lát nữa lá sẽ lại rơi', bowed_you: 'Có người cúi chào bạn', bow_back_btn: 'Chào lại', bowed_back: 'Người ấy đã chào lại bạn', med_bows: 'Trong lúc bạn ngồi thiền, có {n} người cúi chào bạn', circuit_t: 'Đi nhiễu tháp', circuit_d: 'Đi theo chiều kim đồng hồ quanh tháp, tháp ở bên tay phải. Chạm chỗ khác để dừng.', laps: '{n} vòng', circuit_go: 'Bắt đầu đi nhiễu: {n} vòng', circuit_done: 'Đi nhiễu viên mãn · {n} vòng',
    bell_morning: 'Chuông sớm vang lên', bell_evening: 'Chuông chiều vang lên', me: 'Bạn',
    a_gassho: 'Chắp tay', a_muyu: 'Gõ mõ', far: 'Còn xa quá, hãy đến gần thêm một chút rồi thử lại', blocked: 'Không đi tới đó được', name_fmt: '{b} {a}',
    badge_test: 'thử nghiệm', badge_maint: 'bảo trì', // 名牌旁的小字（#579）：服务器给的测试 / 维护标识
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
    lecture_wait: "次の講話：{t}", lecture_listening: "講堂と同じ進行で再生中", lecture_loading: "講話に参加しています…", lecture_join: "聴き始めると現在の進行に合流します", lecture_empty: "予定された講話はありません", lecture_recorded: "録画・録音", lecture_far: "講堂や屋外の説法場に近づくと聞こえます", lecture_links: "外部サイトで聞く（このサイトを離れ、新しいタブで開きます）", lecture_about: "出典と許諾", lecture_close: "閉じる", lecture_unlock: "音を出す", lecture_unlock_hint: "ブラウザがまだこのページの音声再生を許可していません。「音を出す」を押すと聞こえます", lecture_stopped: "停止しました。「聴き始める」を押すとまた聞けます",
    env_title: "環境プレビュー", env_note: "テスト表示。このウィンドウの見た目だけを変更します。", env_dawn: "日の出", env_noon: "正午", env_dusk: "日没",
    env_night: "夜間", env_weather: "天気", env_reset: "現在時刻・初期設定", weather_clear: "晴れ", weather_overcast: "曇り", weather_rain: "雨", weather_fog: "霧",
    _n: '日本語', _html: 'ja', name: '静山寺', plaque: '静 山 寺', tagline: '山の中の小さなお寺<br>みんなで静かに、ともに', enter: '参拝する', tip: 'ヘッドホンの使用がおすすめです',
    full: '満員です（{n} 人）。しばらくしてからお越しください。', busy: 'このネットワークからの参拝者が多すぎます。しばらくしてからお越しください', origin: '静山寺の正式なアドレスからお入りください', version: '静山寺が更新されました。ページを再読み込みしてください', replaced: '静山寺は別のウィンドウで開いています', refresh: '再読み込み', new_version: '寺が更新されました。再読み込みすると最新の内容になります（このままでも使えます）。', later: 'あとで', flood: '操作が多すぎるため、接続を切りました。しばらくしてから再読み込みしてください',
    watch_btn: '参観', watching: '参観中：満員です（{n} 人）。あなたの座布団はなく、人数にも数えません。山門の近くに見える参拝者は実在の人です。順番待ち {pos} 番目です。空きができたら並んだ順にご案内します', watch_idle: '参観中：満員です（{n} 人）。あなたの座布団はなく、人数にも数えません。山門の近くに見える参拝者は実在の人です。入るには順番待ちに並んでください。空きができたら並んだ順にご案内します', watch_wait: '順番待ちに並ぶ', watch_idle_free: '参観中：いま空きが {free} 人分あります。「順番待ちに並ぶ」を押すと入れます（待っている人がいれば並んだ順）。まだ入寺していないので人数には数えません。山門の近くに見える参拝者は実在の人です', watch_unwait: '順番待ちをやめる', watch_timeout: '順番が来ましたが入寺しなかったため、順番待ちから外れました。もう一度並べます', watch_line_full: '順番待ちがいっぱいで、今は並べません。しばらくしてからお試しください', watch_line_busy: '同じネットワークから並んでいる人が多すぎて、今は並べません。しばらくしてからお試しください', watch_turn: '順番が来ました：席を {s} 秒間お取り置きしています。お寺にお入りください', watch_enter: '入寺', watch_full: 'まだ満員です。このまま参観してください', watch_http: '参観者が多いため、{s} 秒ごとに更新される共通の画面を表示しています（{age} 秒前）。人数には含まれません。映っている参拝者はすべて実在の人です', watch_stale: '更新が止まっています。再試行中…', watch_live: 'ライブで見る', watch_http_pos: '参観者が多いため、{s} 秒ごとに更新される共通の画面を表示しています（{age} 秒前）。人数には含まれません。映っている参拝者はすべて実在の人です。順番待ち {pos} 番目：順番が来たらご案内します', watch_q_no: '参観者が多いため、{s} 秒ごとに更新される共通の画面を表示しています（{age} 秒前）。順番待ちがいっぱいのため、しばらくしてからお越しください',
    queue: '山門の外が混み合っています。少しお待ちください（{n} 番目）', connecting: 'お寺に入っています…', offline: 'お寺につながりません。再接続しています…', offline_act: 'まだつながっていないため、いまはできません',
    move_click: 'お寺が混み合っているため、しばらくは地面をクリックして歩いてください（キーボードでの移動は一時停止中）', move_free: 'キーボードで歩けるようになりました',
    demo_banner: 'デモ：ここにいる他の人はシミュレーションで、実在の人ではありません', demo_count: 'デモ',
    online: 'いま {n} 人', door_in: '中に入れます · いま {n} 人', sound_on: '音あり', sound_off: 'ミュート', time_btn: "環境プレビュー", time_slider: '時刻', lang_btn: '言語', forum: 'フォーラム', forum_tip: 'フォーラム：交流・ご意見・不具合の報告',
    a_incense: '焼香', a_bell: '鐘', a_worship: '礼拝', a_lamp: '灯明', a_sit: '坐禅', hint: '地面をタップして歩く · ドラッグで見回す', no_webgl: 'このブラウザでは 3D 画面（WebGL）を表示できません。最新の Chrome・Edge・Safari・Firefox をお使いください。', bow_pop: 'お辞儀する',
    sit_t: '坐禅', sit_d: '時間を選んでください。鐘の音で始まり、<br>もう一度鐘が鳴ったら終わりです。', min: '{n} 分', cancel: 'キャンセル', lamp_t: '灯明をともす', lamp_d: '灯明は一時間ともり、みんなに見えます。', lamp_ph: '願いごとを書く（あなたの心の中だけに。送信も保存もされません）', lamp_go: 'ともす',
    sit_run: '坐禅中', sit_stop: '終える',
    t_prev: 'プレビュー {t} · {sc}', t_now_label: 'いまのお寺 · {sc}', t_now_btn: '現在に戻る',
    slow_incense: 'お線香をあげました。少し待ってからどうぞ', slow_bell: '鐘の余韻が残っています。少しお待ちください', slow_worship: '少し休んでから、もう一度礼拝を', slow_lamp: '灯明をともしました。しばらくしてからどうぞ', slow_wait: '少しお待ちください',
    mine_incense: 'あなたのお線香はまだ燃えています', mine_lamp: 'あなたの灯明はまだともっています', full_incense: '香炉がいっぱいです。少しお待ちください', full_lamp: '灯台がいっぱいです。少しお待ちください', pair_bow: 'さきほどお辞儀したばかりです', gone: 'その方はもう帰られました', away_target: 'その方はいま席を外しています',
    lamp_done: '灯明をともしました。願いが叶いますように', sit_done: '坐禅を終えました · {m} 分', sit_out: '坐禅を終えました', my_cushion: 'ここがあなたの坐蒲です', cushion_taken: 'この坐蒲にはもう人が座っています。別の坐蒲へどうぞ', mat_taken: 'この礼拝用の敷物では今だれかが礼拝しています。少し待つか、別の敷物へどうぞ', garden_sow: '種をまきました。水をやると育ちます', garden_water: '水をやりました。少しずつ育ちます', garden_harvest: '収穫しました。畝が空いたのでまた種をまけます', garden_changed: 'この畝はいま誰かが手入れしました。もう一度見てください', garden_growing: 'まだ育っています。あと約 {m} 分で実ります', garden_dry: '水がめが空です。誰かが水を運んでくるのを待ちましょう', garden_tank: '水がめ：{n} / {c}', water_fetch: '桶ふたつに水をくみました。畑の北の水がめまで運びましょう', brick_pick: 'れんがを一つ抱えました。工事場に置きに行きましょう', brick_back: 'れんがを山に戻しました', brick_put: 'れんがを一つ置きました · 工事場に {n} 個', brick_site: '工事場のれんがは {n} 個（最大 {cap}）：先にれんがの山で一つ抱えてください', full_brick: '工事場はいっぱいです。今は運ばなくて大丈夫です', brick_empty: '先にれんがの山で一つ抱えてください', water_back: '水を井戸に戻しました', water_empty: '水を担いでいません。まず井戸でくみましょう', full_water: '水がめはいっぱいです', garden_pour: '水がめに注ぎました', sweep_done: '落ち葉をひと山掃きました', sweep_all: 'ここはきれいになりました', sweep_clean: 'ここはもう掃き終わっています。しばらくするとまた葉が落ちてきます', bowed_you: 'ある参拝者があなたにお辞儀しました', bow_back_btn: 'お辞儀を返す', bowed_back: '相手がお辞儀を返しました', med_bows: '坐禅中に {n} 人があなたにお辞儀しました', circuit_t: '仏塔を巡る', circuit_d: '仏塔を右手に見て時計回りに巡ります。ほかの場所をタップすると止まります。', laps: '{n} 周', circuit_go: '仏塔を巡ります：{n} 周', circuit_done: '右繞を終えました · {n} 周',
    bell_morning: '朝の鐘が鳴りました', bell_evening: '夕べの鐘が鳴りました', me: 'あなた',
    badge_test: 'テスト', badge_maint: '管理', // 名牌旁的小字（#579）：服务器给的测试 / 维护标识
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
    lecture_wait: "다음 강의: {t}", lecture_listening: "강당과 같은 진행으로 듣는 중", lecture_loading: "강의에 참여하는 중…", lecture_join: "듣기를 시작하면 현재 진행에 맞춰집니다", lecture_empty: "예정된 강의가 없습니다", lecture_recorded: "녹화·녹음", lecture_far: "강당이나 야외 설법장에 가까이 가면 들려요", lecture_links: "다른 사이트에서 듣기 (이 사이트를 떠나 새 탭에서 열려요)", lecture_about: "출처와 허가", lecture_close: "닫기", lecture_unlock: "소리 켜기", lecture_unlock_hint: "브라우저가 아직 이 페이지의 소리 재생을 허용하지 않았어요. 「소리 켜기」를 누르면 들려요", lecture_stopped: "멈췄어요. 「듣기 시작」을 누르면 다시 들어요",
    env_title: "환경 미리 보기", env_note: "시험용 미리 보기이며 이 창의 화면만 바뀝니다.", env_dawn: "일출", env_noon: "정오", env_dusk: "일몰",
    env_night: "밤", env_weather: "날씨", env_reset: "현재 시각 / 기본값", weather_clear: "맑음", weather_overcast: "흐림", weather_rain: "비", weather_fog: "안개",
    _n: '한국어', _html: 'ko', name: '정산사', plaque: '静 山 寺', tagline: '산속의 작은 절<br>함께 고요히 머무는 곳', enter: '절에 들어가기', tip: '이어폰을 끼면 더 좋아요',
    full: '절이 가득 찼습니다({n}명). 잠시 후 다시 와 주세요.', busy: '이 네트워크에서 들어온 사람이 너무 많아요. 잠시 후 다시 와 주세요', origin: '정산사 공식 주소로 들어와 주세요', version: '정산사가 업데이트되었어요. 페이지를 새로고침해 주세요', replaced: '정산사가 다른 창에서 열려 있어요', refresh: '새로고침', new_version: '절이 업데이트되었습니다. 새로고침하면 최신 내용을 볼 수 있습니다(그대로 계속 써도 됩니다).', later: '나중에', flood: '너무 자주 눌러 연결이 끊겼어요. 잠시 후 새로고침해 주세요',
    watch_btn: '참관', watching: '참관 중: 절이 가득 찼습니다({n}명). 내 방석이 없고 인원에도 세지 않아요. 산문 근처에 보이는 방문객은 모두 실제 사람입니다. 대기 {pos}번째예요. 자리가 나면 줄 선 순서대로 안내해요', watch_idle: '참관 중: 절이 가득 찼습니다({n}명). 내 방석이 없고 인원에도 세지 않아요. 산문 근처에 보이는 방문객은 모두 실제 사람입니다. 들어가려면 줄을 서 주세요. 자리가 나면 줄 선 순서대로 안내해요', watch_wait: '줄 서서 들어가기', watch_idle_free: '참관 중: 지금 빈자리가 {free}개 있어요. 「줄 서서 들어가기」를 누르면 들어갈 수 있어요(기다리는 사람이 있으면 줄 선 순서대로). 아직 들어오지 않아 인원에 세지 않아요. 산문 근처에 보이는 방문객은 모두 실제 사람입니다', watch_unwait: '줄에서 나가기', watch_timeout: '차례가 왔지만 들어오지 않아 줄에서 빠졌어요. 다시 줄을 설 수 있어요', watch_line_full: '대기 줄이 가득 차서 지금은 줄을 설 수 없어요. 잠시 후 다시 해 주세요', watch_line_busy: '같은 네트워크에서 줄 선 사람이 너무 많아 지금은 줄을 설 수 없어요. 잠시 후 다시 해 주세요', watch_turn: '차례가 되었어요: 자리를 {s}초 동안 맡아 두었어요. 들어와 주세요', watch_enter: '들어가기', watch_full: '아직 가득 찼어요. 계속 참관해 주세요', watch_http: '참관하는 사람이 많아 {s}초마다 갱신되는 공용 화면을 보고 있습니다({age}초 전). 인원수에 포함되지 않으며, 화면 속 방문객은 모두 실제 사람입니다', watch_stale: '갱신이 멈췄습니다. 다시 시도하는 중…', watch_live: '실시간으로 보기', watch_http_pos: '참관하는 사람이 많아 {s}초마다 갱신되는 공용 화면을 보고 있습니다({age}초 전). 인원수에 포함되지 않으며, 화면 속 방문객은 모두 실제 사람입니다. 대기 {pos}번째: 차례가 되면 들어오시도록 안내합니다', watch_q_no: '참관하는 사람이 많아 {s}초마다 갱신되는 공용 화면을 보고 있습니다({age}초 전). 대기 줄이 가득 차서 지금은 줄을 설 수 없습니다. 잠시 후 다시 와 주세요',
    queue: '산문 밖에 사람이 많아요. 잠시만 기다려 주세요({n}번째)', connecting: '절에 들어가는 중…', offline: '지금은 절에 연결할 수 없어요. 다시 시도하는 중…', offline_act: '아직 연결되지 않아 지금은 할 수 없어요',
    move_click: '절에 사람이 많아 잠시 땅을 클릭해서 걸어 주세요(키보드 걷기는 잠시 꺼 둡니다)', move_free: '다시 키보드로 걸을 수 있어요',
    demo_banner: '데모: 여기 있는 다른 사람들은 실제 사람이 아닌 시뮬레이션입니다', demo_count: '데모',
    online: '지금 {n}명', door_in: '들어갈 수 있어요 · 안에 {n}명', sound_on: '소리 켬', sound_off: '음소거', time_btn: "환경 미리 보기", time_slider: '시간대', lang_btn: '언어', forum: '커뮤니티', forum_tip: '커뮤니티: 소통, 제안, 문제 신고',
    a_incense: '분향', a_bell: '타종', a_worship: '삼배', a_lamp: '연등', a_sit: '좌선', hint: '바닥을 누르면 걸어가요 · 끌어서 둘러보기', no_webgl: '이 브라우저에서는 3D 화면(WebGL)을 볼 수 없어요. 최신 Chrome, Edge, Safari, Firefox를 사용해 주세요.', bow_pop: '합장 인사하기',
    sit_t: '좌선', sit_d: '시간을 고르세요. 종소리와 함께 시작하고,<br>다시 종이 울리면 끝납니다.', min: '{n}분', cancel: '취소', lamp_t: '연등 밝히기', lamp_d: '연등은 한 시간 동안 빛나며, 모두가 볼 수 있어요.', lamp_ph: '소원을 적어 보세요 (마음속에만 남고, 업로드되거나 저장되지 않아요)', lamp_go: '밝히기',
    sit_run: '좌선 중', sit_stop: '마치기',
    t_prev: '미리 보기 {t} · {sc}', t_now_label: '지금 이 절 · {sc}', t_now_btn: '현재로 돌아가기',
    slow_incense: '향을 올렸어요. 잠시 후 다시 올려 주세요', slow_bell: '종소리가 아직 울리고 있어요. 잠시만요', slow_worship: '잠시 쉬었다가 다시 삼배하세요', slow_lamp: '연등을 밝혔어요. 잠시 후 다시 밝혀 주세요', slow_wait: '잠시만 기다려 주세요',
    mine_incense: '올린 향이 아직 타고 있어요', mine_lamp: '밝힌 연등이 아직 켜져 있어요', full_incense: '향로가 가득 찼어요. 잠시만 기다려 주세요', full_lamp: '연등을 걸 자리가 없어요. 잠시만 기다려 주세요', pair_bow: '방금 그분께 인사했어요', gone: '그분은 이미 떠났어요', away_target: '그분은 잠시 자리를 비웠어요',
    lamp_done: '연등을 밝혔어요. 소원이 이루어지기를', sit_done: '좌선을 마쳤어요 · {m}분', sit_out: '좌선을 마쳤어요', my_cushion: '여기가 내 방석이에요', cushion_taken: '이 방석에는 이미 누가 앉아 있어요. 다른 방석을 골라 주세요', mat_taken: '이 절 방석에서 누가 절하고 있어요. 잠시 기다리거나 다른 방석을 써 주세요', garden_sow: '씨를 뿌렸어요. 물을 줘야 자라요', garden_water: '물을 줬어요. 채소가 천천히 자라요', garden_harvest: '수확했어요. 빈 이랑에 다시 심을 수 있어요', garden_changed: '방금 누군가 이 이랑을 돌봤어요. 다시 한번 보세요', garden_growing: '아직 자라는 중이에요. 약 {m}분 뒤에 익어요', garden_dry: '물독이 비었어요. 누군가 물을 길어 와야 해요', garden_tank: '물독: {n} / {c}', water_fetch: '물 두 통을 길었어요. 텃밭 북쪽 물독까지 지고 가세요', brick_pick: '벽돌 한 장을 안았어요. 공사장에 내려놓으세요', brick_back: '벽돌을 더미에 다시 놓았어요', brick_put: '벽돌 한 장을 내려놓았어요 · 공사장에 {n}장', brick_site: '공사장에 벽돌 {n}장 (최대 {cap}): 먼저 벽돌 더미에서 한 장 안으세요', full_brick: '공사장이 가득 찼어요. 지금은 나르지 않아도 돼요', brick_empty: '먼저 벽돌 더미에서 한 장 안으세요', water_back: '물을 우물에 다시 부었어요', water_empty: '물을 지고 있지 않아요. 먼저 우물에서 길어 오세요', full_water: '물독이 가득 찼어요', garden_pour: '물독에 부었어요', sweep_done: '낙엽 한 무더기를 쓸었어요', sweep_all: '여기는 깨끗해졌어요', sweep_clean: '여기는 이미 깨끗해요. 잠시 뒤에 낙엽이 다시 떨어져요', bowed_you: '누군가 합장 인사를 건넸어요', bow_back_btn: '답례하기', bowed_back: '상대가 답례했어요', med_bows: '좌선하는 동안 {n}명이 합장 인사를 건넸어요', circuit_t: '탑돌이', circuit_d: '탑을 오른쪽에 두고 시계 방향으로 돌아요. 다른 곳을 누르면 멈춰요.', laps: '{n}바퀴', circuit_go: '탑돌이를 시작해요: {n}바퀴', circuit_done: '탑돌이를 마쳤어요 · {n}바퀴',
    badge_test: '테스트', badge_maint: '관리', // 名牌旁的小字（#579）：服务器给的测试 / 维护标识
    bell_morning: '새벽 종이 울립니다', bell_evening: '저녁 종이 울립니다', me: '나',
    a_gassho: '합장', a_muyu: '목탁', far: '너무 멀어요. 조금 더 가까이 가서 다시 해 보세요', blocked: '그곳으로는 갈 수 없어요', name_fmt: '{a}{b}',
    name_adj: ['혜', '정', '각', '요', '원', '묘', '순', '지', '홍', '진', '적', '징', '현', '융', '신', '수', '묵', '화', '은', '숭', '겸', '덕', '달', '회', '직', '관', '담', '열', '선', '인', '태', '보'],
    name_noun: ['명', '안', '심', '운', '림', '여', '희', '연', '월', '봉', '선', '천', '정', '암', '주', '송', '서', '풍', '야', '백', '람', '평', '하', '오', '죽', '신', '곡', '호', '위', '휘', '홍', '학'],
    sl_incense: '분향|향', sl_bell: '타종|종', sl_worship: '절|삼배', sl_gassho: '합장', sl_muyu: '목탁', sl_bow: '인사|반배', sl_lamp: '연등|등', sl_sit: '명상|좌선', sl_help: '도움말|명령어', sl_key: '단축키', cmd_ph: '명령어 입력 (예: /인사, /도움말)', cmd_label: '명령어', no_chat: '여기서는 채팅을 할 수 없어요. / 로 시작하는 명령어만 쓸 수 있어요', cmd_unknown: '없는 명령어예요: /{c}. /도움말 을 입력하면 모든 명령어를 볼 수 있어요', cmd_help: '명령어: {list}', pick_first: '먼저 한 사람을 선택하세요 (탭하거나 Tab)', key_set: '{a}의 단축키를 {k}(으)로 바꿨어요', key_bad: '단축키는 글자나 숫자 하나만 돼요', did_gassho: '합장했어요', did_muyu: '목탁을 쳤어요',
    scene_label: '절 마당. Tab으로 근처 사람을 차례로 선택하고 Enter로 인사',
    sel_who: '선택됨: {name}, 약 {m}m 거리. Enter로 인사, Esc로 취소', nobody_near: '근처에 다른 사람이 없어요',
    parts: ['깊은 밤', '새벽 전', '이른 아침', '오전', '정오', '오후', '해 질 녘', '밤', '깊은 밤'], sc: '{d}',
  },
  my: {
    portal_in: "{place}၊ ယခု {n} ဦး ရှိသည်",
    map_nalanda: "နာလန္ဒာ", map_bamboo: "ဝေဠုဝန်", go_to: "{place} သို့ သွားမည်", go_going: "{place} သို့ သွားနေသည်…", go_target: "ဤနေရာမှ ထိုနေရာသို့ မသွားနိုင်ပါ", go_wait: "ယခုလေးတင် ခရီးသွားခဲ့သည်။ ခဏစောင့်ပါ", go_worship: "ရှိခိုးခြင်းကို အရင်ပြီးဆုံးပါ", go_busy: "မုခ်ဦးတွင် လူများနေသည်။ {s} စက္ကန့်အကြာတွင် ထပ်ကြိုးစားပါ",
    lecture_title: "တရားဟောဆောင်", lecture_start: "နာကြားမည်", lecture_stop: "နာကြားခြင်း ရပ်မည်", lecture_retry: "ထပ်ကြိုးစားမည်", lecture_offline: "ချိတ်ဆက်နေသည်။ ခဏစောင့်ပါ။", lecture_error: "ဤအသံသွင်းကို ဖွင့်၍မရပါ။ ထပ်ကြိုးစားပါ။",
    lecture_wait: "နောက်တရားပွဲ၊ {t}", lecture_listening: "တရားဟောဆောင်နှင့်အတူ တစ်ပြိုင်နက် နာကြားနေသည်", lecture_loading: "ဝင်ရောက်နေသည်…", lecture_join: "လက်ရှိတရားပွဲသို့ ဝင်ရန် နာကြားမည်ကို နှိပ်ပါ", lecture_empty: "အစီအစဉ် မရှိပါ", lecture_recorded: "အသံသွင်း", lecture_far: "နာကြားရန် တရားဟောဆောင် သို့မဟုတ် ပြင်ပတရားဟောကွင်းအနီးသို့ လျှောက်သွားပါ", lecture_links: "အခြားနေရာတွင် နာကြားရန် (ဤဆိုက်မှထွက်၍ တဘ်အသစ်ဖွင့်မည်)", lecture_about: "ရင်းမြစ်နှင့် ခွင့်ပြုချက်", lecture_close: "ပိတ်ရန်", lecture_unlock: "အသံဖွင့်မည်", lecture_unlock_hint: "ဘရောက်ဇာက ဤစာမျက်နှာတွင် အသံကို မခွင့်ပြုသေးပါ။ နာကြားရန် “အသံဖွင့်မည်” ကို နှိပ်ပါ", lecture_stopped: "ရပ်ထားသည်။ ထပ်နာကြားရန် “နာကြားမည်” ကို နှိပ်ပါ",
    env_title: "ပတ်ဝန်းကျင် ကြိုတင်ကြည့်ရှုမှု", env_note: "စမ်းသပ်ကြည့်ရှုမှုသာ ဖြစ်သည်။ ဤဝင်းဒိုး၏ မြင်ကွင်းကိုသာ ပြောင်းသည်။", env_dawn: "နေထွက်", env_noon: "မွန်းတည့်", env_dusk: "နေဝင်",
    env_night: "ည", env_weather: "ရာသီဥတု", env_reset: "အချိန်နှင့်တပြေးညီ / မူလ", weather_clear: "ကြည်လင်", weather_overcast: "တိမ်ထူ", weather_rain: "မိုးရွာ", weather_fog: "မြူဆိုင်း",
    _n: "မြန်မာ", _html: "my", name: "ကျင်းရှန်ကျောင်းတော်", plaque: "静 山 寺", tagline: "တောင်ပေါ်ရှိ ကျောင်းတော်ငယ်လေး<br>အတူတကွ ငြိမ်သက်စွာ ထိုင်ကြမည်", enter: "ဝင်ရောက်မည်", tip: "နားကြပ်ဖြင့် အကောင်းဆုံး",
    full: "ကျောင်းတော် ပြည့်နေပါသည် ({n} ဦး)။ ခဏနေမှ ပြန်လာပါ။", busy: "ဤကွန်ရက်မှ လူအများအပြား ရှိနှင့်ပြီး ဖြစ်သည်။ နောက်မှ ပြန်လာပါ။", origin: "ကျင်းရှန်ကျောင်းတော်၏ တရားဝင်လိပ်စာမှ ဝင်ရောက်ပါ", version: "ကျင်းရှန်ကျောင်းတော်ကို အဆင့်မြှင့်ထားသည်။ စာမျက်နှာကို ပြန်ဖွင့်ပါ။", replaced: "ကျင်းရှန်ကျောင်းတော်ကို အခြားတဘ်တွင် ဖွင့်ထားသည်", refresh: "ပြန်ဖွင့်မည်", new_version: 'ကျောင်းတော်ကို အသစ်ပြင်ဆင်ထားပါသည်။ နောက်ဆုံးအခြေအနေကို ကြည့်ရန် ပြန်လည်ဖွင့်ပါ (မဖွင့်လည်း ဆက်သုံးနိုင်ပါသည်)။', later: 'နောက်မှ', flood: "လုပ်ဆောင်ချက်များလွန်း၍ ချိတ်ဆက်မှု ပြတ်သွားသည်။ ခဏနေမှ စာမျက်နှာကို ပြန်ဖွင့်ပါ။",
    watch_btn: "ကြည့်ရှုမည်", watching: "ကြည့်ရှုနေသည်၊ ကျောင်းတော် ပြည့်နေသည် ({n} ဦး)။ သင့်တွင် ကိုယ်ပိုင်ထိုင်ဖျာ မရှိသေးဘဲ အရေအတွက်ထဲ မပါပါ။ မုခ်ဦးအနီးတွင် မြင်ရသော ဧည့်သည်များသည် လူအစစ်များ ဖြစ်သည်။ သင်သည် တန်းစီတွင် နံပါတ် {pos} ဖြစ်သည်။ နေရာလွတ်လျှင် တန်းစီသည့်အစဉ်အတိုင်း ဖိတ်ခေါ်မည်။", watch_idle: "ကြည့်ရှုနေသည်၊ ကျောင်းတော် ပြည့်နေသည် ({n} ဦး)။ သင့်တွင် ကိုယ်ပိုင်ထိုင်ဖျာ မရှိသေးဘဲ အရေအတွက်ထဲ မပါပါ။ မုခ်ဦးအနီးတွင် မြင်ရသော ဧည့်သည်များသည် လူအစစ်များ ဖြစ်သည်။ ဝင်ရောက်ရန် တန်းစီပါ။ နေရာလွတ်လျှင် တန်းစီသည့်အစဉ်အတိုင်း ဖိတ်ခေါ်မည်။", watch_wait: "တန်းစီမည်", watch_idle_free: "ကြည့်ရှုနေသည်၊ ယခု နေရာလွတ် {free} ခု ရှိသည်။ ဝင်ရောက်ရန် “တန်းစီမည်” ကို နှိပ်ပါ။ အခြားသူများ စောင့်နေလျှင် တန်းစီသည့်အစဉ်အတိုင်း ဝင်ရမည်။ သင် မဝင်ရသေးဘဲ အရေအတွက်ထဲ မပါပါ။ မုခ်ဦးအနီးတွင် မြင်ရသော ဧည့်သည်များသည် လူအစစ်များ ဖြစ်သည်။", watch_unwait: "တန်းစီမှ ထွက်မည်", watch_timeout: "သင့်အလှည့်ရောက်သော်လည်း မဝင်ခဲ့၍ တန်းစီမှ ထွက်သွားပြီ။ ထပ်မံ တန်းစီနိုင်ပါသည်။", watch_line_full: "စောင့်ဆိုင်းတန်း ယခု ပြည့်နေသည်။ နောက်မှ ထပ်ကြိုးစားပါ။", watch_line_busy: "ဤကွန်ရက်မှ လူအများအပြား တန်းစီနေပြီ ဖြစ်သည်။ နောက်မှ ထပ်ကြိုးစားပါ။", watch_turn: "သင့်အလှည့် ရောက်ပြီ၊ သင့်အတွက် နေရာတစ်ခုကို {s} စက္ကန့် ချန်ထားသည်။ ဝင်ရောက်ပါ။", watch_enter: "ဝင်ရောက်မည်", watch_full: "ပြည့်နေဆဲ ဖြစ်သည်။ ဆက်ကြည့်ရှုပါ။", watch_http: "လူများစွာ ကြည့်ရှုနေသည်၊ {s} စက္ကန့်တိုင်း အသစ်ပြောင်းသော အများသုံးမြင်ကွင်းကို ကြည့်နေသည် ({age} စက္ကန့်က)။ သင် အရေအတွက်ထဲ မပါပါ။ ပြသထားသော ဧည့်သည်တိုင်း လူအစစ် ဖြစ်သည်", watch_stale: "အသစ်ပြောင်းခြင်း ရပ်သွားသည်၊ ထပ်ကြိုးစားနေသည်…", watch_live: "တိုက်ရိုက်ကြည့်မည်", watch_http_pos: "လူများစွာ ကြည့်ရှုနေသည်၊ {s} စက္ကန့်တိုင်း အသစ်ပြောင်းသော အများသုံးမြင်ကွင်းကို ကြည့်နေသည် ({age} စက္ကန့်က)။ သင် အရေအတွက်ထဲ မပါပါ။ ပြသထားသော ဧည့်သည်တိုင်း လူအစစ် ဖြစ်သည်။ သင်သည် တန်းစီတွင် နံပါတ် {pos} ဖြစ်ပြီး အလှည့်ရောက်လျှင် ဖိတ်ခေါ်မည်", watch_q_no: "လူများစွာ ကြည့်ရှုနေသည်၊ {s} စက္ကန့်တိုင်း အသစ်ပြောင်းသော အများသုံးမြင်ကွင်းကို ကြည့်နေသည် ({age} စက္ကန့်က)။ စောင့်ဆိုင်းတန်း ယခု ပြည့်နေသည်။ နောက်မှ ပြန်လာပါ",
    queue: "မုခ်ဦးတွင် လူများနေသည်။ ခဏစောင့်ပါ (တန်းစီတွင် နံပါတ် {n})။", connecting: "ကျောင်းတော်သို့ ဝင်ရောက်နေသည်…", offline: "ယခု ကျောင်းတော်နှင့် ချိတ်ဆက်၍ မရပါ။ ထပ်ကြိုးစားနေသည်…", offline_act: "မချိတ်ဆက်ရသေး၍ ယခု မလုပ်နိုင်ပါ",
    move_click: "ကျောင်းတော်တွင် လူများနေသည်၊ ယခုအတွက် မြေပြင်ကို နှိပ်၍ လျှောက်ပါ (ကီးဘုတ်ဖြင့် လျှောက်ခြင်းကို ခေတ္တရပ်ထားသည်)။", move_free: "ကီးဘုတ်ဖြင့် ပြန်လျှောက်နိုင်ပြီ။",
    demo_banner: "သရုပ်ပြ၊ ဤနေရာရှိ အခြားသူများသည် အတုပြုလုပ်ထားခြင်းဖြစ်ပြီး လူအစစ် မဟုတ်ပါ", demo_count: "သရုပ်ပြ",
    online: "ယခု {n} ဦး", door_in: "ဝင်နိုင်သည် · အထဲတွင် {n} ဦး", sound_on: "အသံဖွင့်", sound_off: "အသံပိတ်", time_btn: "ပတ်ဝန်းကျင် ကြိုတင်ကြည့်ရှုမှု", time_slider: "နေ့၏အချိန်", lang_btn: "ဘာသာစကား", forum: "ဖိုရမ်", forum_tip: "ဖိုရမ်၊ ဆွေးနွေးချက်၊ အကြံပြုချက်နှင့် ချို့ယွင်းချက် အစီရင်ခံစာ",
    a_incense: "အမွှေးတိုင်", a_bell: "ခေါင်းလောင်း", a_worship: "ရှိခိုး", a_lamp: "ဆီမီး", a_sit: "တရားထိုင်", hint: "လျှောက်ရန် မြေပြင်ကို နှိပ်ပါ · ပတ်ဝန်းကျင်ကြည့်ရန် ဆွဲပါ", no_webgl: "ဤဘရောက်ဇာသည် 3D ကျောင်းတော် (WebGL) ကို ပြသ၍ မရပါ။ Chrome၊ Edge၊ Safari သို့မဟုတ် Firefox ဗားရှင်းသစ်ကို သုံးပါ။", bow_pop: "ဦးညွှတ်မည်",
    sit_t: "တရားထိုင်", sit_d: "အချိန်ရွေးပါ။ ခေါင်းလောင်းသံဖြင့် စတင်ပြီး<br>ခေါင်းလောင်းသံဖြင့် အဆုံးသတ်မည်။", min: "{n} မိနစ်", cancel: "မလုပ်တော့ပါ", lamp_t: "ဆီမီး ထွန်းမည်", lamp_d: "သင့်ဆီမီးသည် ဆီမီးစင်ပေါ်တွင် တစ်နာရီကြာ လင်းနေမည်ဖြစ်ပြီး လူတိုင်း မြင်ရမည်။", lamp_ph: "ဆုတောင်းတစ်ခု ရေးပါ (သင့်ထံတွင်သာ ရှိမည်၊ မည်သည့်အခါမျှ မပို့၊ မသိမ်းပါ)", lamp_go: "ထွန်းမည်",
    sit_run: "တရားထိုင်နေသည်", sit_stop: "အဆုံးသတ်မည်",
    t_prev: "ကြိုတင်ကြည့်ရှု {t} · {sc}", t_now_label: "ကျောင်းတော်၌ ယခု · {sc}", t_now_btn: "ယခုအချိန်သို့ ပြန်မည်",
    slow_incense: "သင့်အမွှေးတိုင် လောင်နေဆဲ ဖြစ်သည်။ ထပ်မံပူဇော်ရန် ခဏစောင့်ပါ။", slow_bell: "ခေါင်းလောင်းသံ မြည်နေဆဲ ဖြစ်သည်။ ခဏစောင့်ပါ။", slow_worship: "ထပ်မံရှိခိုးရန် ခဏနားပါ။", slow_lamp: "သင့်ဆီမီး လင်းနေပြီ။ နောက်တစ်ခု ထွန်းရန် ခဏစောင့်ပါ။", slow_wait: "ခဏစောင့်ပါ",
    mine_incense: "သင့်အမွှေးတိုင် လောင်နေဆဲ", mine_lamp: "သင့်ဆီမီး လင်းနေဆဲ", full_incense: "အမွှေးတိုင်ခွက် ပြည့်နေသည်။ ခဏစောင့်ပါ။", full_lamp: "ဆီမီးစင် ပြည့်နေသည်။ ခဏစောင့်ပါ။", pair_bow: "ယခုလေးတင် ဦးညွှတ်ခဲ့ပြီ", gone: "ထိုသူ ထွက်သွားပြီ", away_target: "ထိုသူ ယခု ဤနေရာတွင် မရှိပါ",
    badge_test: 'စမ်းသပ်', badge_maint: 'ထိန်းသိမ်း', // 名牌旁的小字（#579）：服务器给的测试 / 维护标识
    lamp_done: "သင့်ဆီမီး လင်းပြီ။ ဆုတောင်း ပြည့်ပါစေ။", sit_done: "တရားထိုင်ခြင်း ပြီးဆုံး · {m} မိနစ်", sit_out: "တရားထိုင်ခြင်း ပြီးဆုံးပြီ", my_cushion: "ဤသည် သင့်ထိုင်ဖျာ ဖြစ်သည်", cushion_taken: "ဤထိုင်ဖျာတွင် တစ်ဦးဦး ထိုင်နေပြီ — အခြားတစ်ခု ရွေးပါ", mat_taken: "ဤဖျာပေါ်တွင် တစ်ဦးဦး ရှိခိုးနေသည် — ခဏစောင့်ပါ သို့မဟုတ် အခြားတစ်ခု သုံးပါ", garden_sow: "မျိုးစေ့ ကြဲပြီ။ ပေါက်ရန် ရေလိုသည်", garden_water: "ရေလောင်းပြီ။ အပင် ဖြည်းဖြည်း ကြီးထွားမည်", garden_harvest: "ရိတ်သိမ်းပြီ။ ဤကွက်ကို ပြန်စိုက်နိုင်ပြီ", garden_changed: "တစ်ဦးဦး ဤကွက်ကို ယခုလေးတင် ပြုစုခဲ့သည်။ ပြန်ကြည့်ပါ", garden_growing: "ကြီးထွားနေဆဲ၊ {m} မိနစ်ခန့်တွင် ရင့်မှည့်မည်", garden_dry: "ရေစည် ကုန်နေသည်။ တစ်ဦးဦး ရေခပ်ရမည်", garden_tank: "ရေစည်၊ {n} / {c}", water_fetch: "ရေနှစ်ပုံး ခပ်ပြီ။ ဥယျာဉ်၏ မြောက်ဘက်စွန်းရှိ ရေစည်သို့ ယူသွားပါ", brick_pick: "အုတ်တစ်ချပ် ကောက်ယူပြီ။ ဆောက်လုပ်ရေးနေရာသို့ ယူသွားပါ", brick_back: "အုတ်ကို ပုံထဲ ပြန်ထားပြီ", brick_put: "အုတ်တစ်ချပ် ချထားပြီ · နေရာတွင် {n} ချပ်", brick_site: "နေရာတွင် အုတ် {n} ချပ် ရှိသည် (အများဆုံး {cap})။ ပုံမှ တစ်ချပ် အရင်ယူပါ", full_brick: "နေရာ ယခု ပြည့်နေသည် — ထပ်မယူလာရန် မလိုပါ", brick_empty: "ပုံမှ အုတ်တစ်ချပ် အရင်ယူပါ", water_back: "ရေကို ရေတွင်းသို့ ပြန်ထည့်ပြီ", water_empty: "ရေ မသယ်ထားပါ။ ရေတွင်းမှ အရင်ခပ်ပါ", full_water: "ရေစည် ပြည့်နေသည်", garden_pour: "ရေစည်ထဲ လောင်းထည့်ပြီ", sweep_done: "သစ်ရွက်တစ်ပုံ လှည်းပြီ", sweep_all: "ဤနေရာ သန့်ရှင်းသွားပြီ", sweep_clean: "လှည်းပြီးသား ဖြစ်သည်။ မကြာမီ သစ်ရွက်များ ထပ်ကြွေမည်", bowed_you: "တစ်ဦးဦး သင့်ကို ဦးညွှတ်သည်", bow_back_btn: "ပြန်ဦးညွှတ်မည်", bowed_back: "ထိုသူ သင့်ကို ပြန်ဦးညွှတ်သည်", med_bows: "သင်တရားထိုင်နေစဉ် ဧည့်သည် {n} ဦး သင့်ကို ဦးညွှတ်ခဲ့သည်", circuit_t: "စေတီကို လက်ယာရစ် လှည့်ပတ်မည်", circuit_d: "စေတီကို သင့်ညာဘက်တွင်ထား၍ နာရီလက်တံအတိုင်း လှည့်ပတ်ပါ။ ရပ်ရန် အခြားနေရာကို နှိပ်ပါ။", laps: "{n} ပတ်", circuit_go: "စေတီကို လက်ယာရစ် လှည့်ပတ်နေသည်၊ {n} ပတ်", circuit_done: "လက်ယာရစ် ပြီးဆုံး · {n} ပတ်",
    bell_morning: "နံနက်ခေါင်းလောင်း မြည်နေသည်", bell_evening: "ညနေခေါင်းလောင်း မြည်နေသည်", me: "သင်",
    a_gassho: "လက်အုပ်ချီ", a_muyu: "သစ်သားငါး", far: "ဝေးလွန်းသည်။ နီးနီးသွားပြီး ထပ်ကြိုးစားပါ။", blocked: "ထိုနေရာသို့ မလျှောက်နိုင်ပါ", name_fmt: "{b}{a}",
    name_adj: ["ငြိမ်", "ဝေး", "နူးညံ့", "ကြည်", "ဖျော့", "လွင့်", "ချမ်း", "လင်း", "အေး", "နွေး", "ဖြူ", "ပြာ", "စိမ်း", "ငယ်", "လှ", "သန့်", "နက်", "မြင့်", "ရှည်", "ချို", "မွှေး", "တိတ်", "ဝင်း", "စင်", "ဖွေး", "ရွှန်း", "လန်း", "ကျယ်", "ညို", "ပြေ", "ညက်", "ထွန်း"],
    name_noun: ["ချောင်း", "တိမ်", "လေ", "ထင်းရှူး", "သစ်ရွက်", "ဝါး", "စမ်း", "နှင်း", "ကြယ်", "ဆည်းလည်း", "စာကလေး", "ကြာ", "ကျောက်", "မီးအိမ်", "မြူ", "မြစ်", "လ", "မိုး", "မိုးမခ", "ဗျိုင်း", "ချိုင့်ဝှမ်း", "ကန်", "ကျူ", "ပိတောက်", "ကံ့ကော်", "ကြိုးကြာ", "ကျောက်စရစ်", "တောင်ကုန်း", "ကမ်း", "မြက်ခင်း", "ပိုးစုန်းကြူး", "သောင်"],
    sl_incense: "အမွှေးတိုင်|ပူဇော်", sl_bell: "ခေါင်းလောင်း|ခေါင်းလောင်းထိုး", sl_worship: "ရှိခိုး|ကန်တော့", sl_gassho: "လက်အုပ်ချီ|လက်အုပ်", sl_muyu: "သစ်သားငါး|မူယူ", sl_bow: "ဦးညွှတ်|နှုတ်ဆက်", sl_lamp: "ဆီမီး|မီးထွန်း", sl_sit: "တရားထိုင်|ထိုင်", sl_help: "အကူအညီ|အမိန့်များ", sl_key: "ကီး|ခလုတ်", cmd_ph: "အမိန့်ရိုက်ပါ၊ ဥပမာ /ဦးညွှတ် သို့မဟုတ် /အကူအညီ", cmd_label: "လုပ်ဆောင်ချက် အမိန့်", no_chat: "ဤနေရာတွင် စကားပြောခြင်း မရှိပါ။ / ဖြင့်စသော အမိန့်များသာ အလုပ်လုပ်သည်", cmd_unknown: "မသိသော အမိန့်၊ /{c}။ အမိန့်အားလုံး ကြည့်ရန် /အကူအညီ ရိုက်ပါ", cmd_help: "အမိန့်များ၊ {list}", pick_first: "တစ်ဦးဦးကို အရင်ရွေးပါ (ထိုသူကို နှိပ်ပါ သို့မဟုတ် Tab နှိပ်ပါ)", key_set: "{a} အတွက် ကီးသည် ယခု {k} ဖြစ်သည်", key_bad: "ကီးသည် စာလုံး သို့မဟုတ် ဂဏန်း တစ်လုံးတည်း ဖြစ်ရမည်", did_gassho: "လက်အုပ်ချီ၍ ဦးညွှတ်ခဲ့သည်", did_muyu: "သစ်သားငါးကို ခေါက်ခဲ့သည်",
    scene_label: "ကျောင်းဝင်း။ အနီးရှိသူများကို ရွေးရန် Tab၊ ဦးညွှတ်ရန် Enter နှိပ်ပါ",
    sel_who: "ရွေးထားသည်၊ {name}၊ {m} မီတာခန့် အကွာ။ ဦးညွှတ်ရန် Enter၊ ပယ်ဖျက်ရန် Esc နှိပ်ပါ", nobody_near: "အနီးတွင် အခြားသူ မရှိပါ",
    parts: ["ညနက်", "အရုဏ်မတက်မီ", "နံနက်စောစော", "နံနက်", "မွန်းတည့်", "နေ့လယ်", "ညနေစောင်း", "ည", "ညနက်"], sc: "{d}",
  },
  km: {
    portal_in: "{place}៖ ឥឡូវមាន {n} នាក់",
    map_nalanda: "នាលន្ទា", map_bamboo: "វេឡុវ័ន", go_to: "ទៅ{place}", go_going: "កំពុងទៅ{place}…", go_target: "មិនអាចទៅទីនោះពីទីនេះបានទេ", go_wait: "អ្នកទើបតែធ្វើដំណើរ។ សូមរង់ចាំបន្តិច", go_worship: "សូមក្រាបឱ្យចប់សិន", go_busy: "ខ្លោងទ្វារមានមនុស្សច្រើន។ សូមព្យាយាមម្តងទៀតក្នុងរយៈពេល {s} វិនាទី",
    lecture_title: "សាលាធម៌", lecture_start: "ចាប់ផ្តើមស្តាប់", lecture_stop: "ឈប់ស្តាប់", lecture_retry: "ព្យាយាមម្តងទៀត", lecture_offline: "កំពុងភ្ជាប់។ សូមរង់ចាំ។", lecture_error: "មិនអាចចាក់ការថតនេះបានទេ។ សូមព្យាយាមម្តងទៀត។",
    lecture_wait: "ការសម្តែងធម៌បន្ទាប់៖ {t}", lecture_listening: "កំពុងស្តាប់ស្របពេលជាមួយសាលា", lecture_loading: "កំពុងចូលរួម…", lecture_join: "ចាប់ផ្តើមស្តាប់ ដើម្បីចូលរួមការសម្តែងធម៌បច្ចុប្បន្ន", lecture_empty: "មិនមានកម្មវិធី", lecture_recorded: "បានថតទុក", lecture_far: "ដើរទៅជិតសាលាធម៌ ឬទីលានសម្តែងធម៌ក្រៅ ដើម្បីស្តាប់", lecture_links: "ស្តាប់នៅកន្លែងផ្សេង (ចាកចេញពីគេហទំព័រនេះ បើកផ្ទាំងថ្មី)", lecture_about: "ប្រភព និងការអនុញ្ញាត", lecture_close: "បិទ", lecture_unlock: "បើកសំឡេង", lecture_unlock_hint: "កម្មវិធីរុករកមិនទាន់អនុញ្ញាតឱ្យមានសំឡេងលើទំព័រនេះទេ។ ចុច “បើកសំឡេង” ដើម្បីស្តាប់", lecture_stopped: "បានឈប់។ ចុច “ចាប់ផ្តើមស្តាប់” ដើម្បីស្តាប់ម្តងទៀត",
    env_title: "មើលបរិយាកាសជាមុន", env_note: "ការមើលជាមុនសម្រាប់សាកល្បង។ ប្តូរតែទិដ្ឋភាពក្នុងផ្ទាំងនេះប៉ុណ្ណោះ។", env_dawn: "ថ្ងៃរះ", env_noon: "ថ្ងៃត្រង់", env_dusk: "ថ្ងៃលិច",
    env_night: "យប់", env_weather: "អាកាសធាតុ", env_reset: "ពេលពិត / លំនាំដើម", weather_clear: "មេឃស្រឡះ", weather_overcast: "មេឃស្រទំ", weather_rain: "ភ្លៀង", weather_fog: "អ័ព្ទ",
    _n: "ខ្មែរ", _html: "km", name: "វត្តជីងសាន", plaque: "静 山 寺", tagline: "វត្តតូចមួយនៅលើភ្នំ<br>អង្គុយស្ងៀមស្ងាត់ជាមួយគ្នា", enter: "ចូលវត្ត", tip: "ល្អបំផុតពេលពាក់កាស",
    full: "វត្តពេញហើយ ({n} នាក់)។ សូមត្រឡប់មកវិញបន្តិចទៀត។", busy: "មានមនុស្សច្រើនពេកពីបណ្តាញនេះនៅទីនេះរួចហើយ។ សូមត្រឡប់មកវិញពេលក្រោយ។", origin: "សូមចូលតាមអាសយដ្ឋានផ្លូវការរបស់វត្តជីងសាន", version: "វត្តជីងសានត្រូវបានធ្វើបច្ចុប្បន្នភាព។ សូមផ្ទុកទំព័រឡើងវិញ។", replaced: "វត្តជីងសានកំពុងបើកនៅក្នុងផ្ទាំងផ្សេង", refresh: "ផ្ទុកឡើងវិញ", new_version: 'វត្តត្រូវបានធ្វើបច្ចុប្បន្នភាព។ សូមផ្ទុកឡើងវិញដើម្បីមើលកំណែថ្មី (មិនផ្ទុកឡើងវិញក៏ប្រើបន្តបាន)។', later: 'ពេលក្រោយ', flood: "សកម្មភាពច្រើនពេក ដូច្នេះការតភ្ជាប់ត្រូវបានផ្តាច់។ សូមផ្ទុកទំព័រឡើងវិញពេលក្រោយ។",
    watch_btn: "មើល", watching: "កំពុងមើល៖ វត្តពេញហើយ ({n} នាក់)។ អ្នកមិនទាន់មានកន្ទេលអង្គុយផ្ទាល់ខ្លួន ហើយមិនត្រូវបានរាប់ទេ។ ភ្ញៀវដែលអ្នកឃើញនៅជិតខ្លោងទ្វារជាមនុស្សពិត។ អ្នកនៅលេខ {pos} ក្នុងជួរ។ ពេលមានកន្លែងទំនេរ មនុស្សនឹងត្រូវបានអញ្ជើញចូលតាមលំដាប់ដែលបានចូលជួរ។", watch_idle: "កំពុងមើល៖ វត្តពេញហើយ ({n} នាក់)។ អ្នកមិនទាន់មានកន្ទេលអង្គុយផ្ទាល់ខ្លួន ហើយមិនត្រូវបានរាប់ទេ។ ភ្ញៀវដែលអ្នកឃើញនៅជិតខ្លោងទ្វារជាមនុស្សពិត។ ដើម្បីចូល សូមចូលជួរ។ ពេលមានកន្លែងទំនេរ មនុស្សនឹងត្រូវបានអញ្ជើញចូលតាមលំដាប់ដែលបានចូលជួរ។", watch_wait: "ចូលជួរ", watch_idle_free: "កំពុងមើល៖ ឥឡូវមានកន្លែងទំនេរ {free}។ ចុច “ចូលជួរ” ដើម្បីចូល។ បើមានអ្នកផ្សេងកំពុងរង់ចាំ នឹងចូលតាមលំដាប់ដែលបានចូលជួរ។ អ្នកមិនទាន់ចូល ហើយមិនត្រូវបានរាប់ទេ។ ភ្ញៀវដែលអ្នកឃើញនៅជិតខ្លោងទ្វារជាមនុស្សពិត។", watch_unwait: "ចាកចេញពីជួរ", watch_timeout: "ដល់វេនអ្នកហើយ ប៉ុន្តែអ្នកមិនបានចូល ដូច្នេះអ្នកបានចាកចេញពីជួរ។ អ្នកអាចចូលជួរម្តងទៀតបាន។", watch_line_full: "ជួររង់ចាំពេញហើយសម្រាប់ពេលនេះ។ សូមព្យាយាមម្តងទៀតពេលក្រោយ។", watch_line_busy: "មានមនុស្សច្រើនពេកពីបណ្តាញនេះនៅក្នុងជួររួចហើយ។ សូមព្យាយាមម្តងទៀតពេលក្រោយ។", watch_turn: "ដល់វេនអ្នកហើយ៖ កន្លែងមួយត្រូវបានរក្សាទុកសម្រាប់អ្នករយៈពេល {s} វិនាទី។ សូមចូល។", watch_enter: "ចូល", watch_full: "នៅតែពេញ។ សូមបន្តមើល។", watch_http: "មានមនុស្សច្រើនកំពុងមើល៖ អ្នកឃើញទិដ្ឋភាពរួមដែលធ្វើបច្ចុប្បន្នភាពរៀងរាល់ {s} វិនាទី ({age} វិនាទីមុន)។ អ្នកមិនត្រូវបានរាប់ទេ។ ភ្ញៀវដែលបង្ហាញទាំងអស់ជាមនុស្សពិត", watch_stale: "ការធ្វើបច្ចុប្បន្នភាពបានផ្អាក កំពុងព្យាយាមម្តងទៀត…", watch_live: "មើលផ្ទាល់", watch_http_pos: "មានមនុស្សច្រើនកំពុងមើល៖ អ្នកឃើញទិដ្ឋភាពរួមដែលធ្វើបច្ចុប្បន្នភាពរៀងរាល់ {s} វិនាទី ({age} វិនាទីមុន)។ អ្នកមិនត្រូវបានរាប់ទេ។ ភ្ញៀវដែលបង្ហាញទាំងអស់ជាមនុស្សពិត។ អ្នកនៅលេខ {pos} ក្នុងជួរ៖ អ្នកនឹងត្រូវបានអញ្ជើញចូលពេលដល់វេនអ្នក", watch_q_no: "មានមនុស្សច្រើនកំពុងមើល៖ អ្នកឃើញទិដ្ឋភាពរួមដែលធ្វើបច្ចុប្បន្នភាពរៀងរាល់ {s} វិនាទី ({age} វិនាទីមុន)។ ជួររង់ចាំពេញហើយសម្រាប់ពេលនេះ។ សូមត្រឡប់មកវិញពេលក្រោយ",
    queue: "មានមនុស្សច្រើននៅខ្លោងទ្វារ។ សូមរង់ចាំបន្តិច (អ្នកនៅលេខ {n} ក្នុងជួរ)។", connecting: "កំពុងចូលវត្ត…", offline: "មិនអាចភ្ជាប់ទៅវត្តបានទេពេលនេះ។ កំពុងព្យាយាមម្តងទៀត…", offline_act: "មិនទាន់ភ្ជាប់ ដូច្នេះមិនអាចធ្វើវាបានទេពេលនេះ",
    move_click: "វត្តមានមនុស្សច្រើន៖ សម្រាប់ពេលនេះ សូមចុចលើដីដើម្បីដើរ (ការដើរដោយក្តារចុចត្រូវបានផ្អាក)។", move_free: "អាចដើរដោយក្តារចុចបានវិញហើយ។",
    demo_banner: "បង្ហាញសាកល្បង៖ មនុស្សផ្សេងទៀតនៅទីនេះជាការក្លែងធ្វើ មិនមែនមនុស្សពិតទេ", demo_count: "សាកល្បង",
    online: "ឥឡូវ {n} នាក់", door_in: "អ្នកអាចចូលបាន · ខាងក្នុងមាន {n} នាក់", sound_on: "មានសំឡេង", sound_off: "បិទសំឡេង", time_btn: "មើលបរិយាកាសជាមុន", time_slider: "ពេលវេលាក្នុងថ្ងៃ", lang_btn: "ភាសា", forum: "វេទិកា", forum_tip: "វេទិកា៖ ការពិភាក្សា សំណូមពរ និងរបាយការណ៍កំហុស",
    a_incense: "អុជធូប", a_bell: "វាយជួង", a_worship: "ក្រាប", a_lamp: "ប្រទីប", a_sit: "សមាធិ", hint: "ប៉ះលើដីដើម្បីដើរ · អូសដើម្បីមើលជុំវិញ", no_webgl: "កម្មវិធីរុករកនេះមិនអាចបង្ហាញវត្ត 3D (WebGL) បានទេ។ សូមប្រើ Chrome, Edge, Safari ឬ Firefox ជំនាន់ថ្មី។", bow_pop: "ឱនគោរពពួកគេ",
    sit_t: "អង្គុយសមាធិ", sit_d: "ជ្រើសរយៈពេល។ សំឡេងជួងចាប់ផ្តើមការអង្គុយរបស់អ្នក<br>ហើយសំឡេងជួងបញ្ចប់វា។", min: "{n} នាទី", cancel: "បោះបង់", lamp_t: "អុជប្រទីប", lamp_d: "ប្រទីបរបស់អ្នកនឹងភ្លឺនៅលើជើងប្រទីបរយៈពេលមួយម៉ោង ឱ្យអ្នកទាំងអស់គ្នាឃើញ។", lamp_ph: "សរសេរសេចក្តីប្រាថ្នា (វានៅជាមួយអ្នក មិនដែលផ្ញើឡើង ឬរក្សាទុកឡើយ)", lamp_go: "អុជ",
    sit_run: "កំពុងសមាធិ", sit_stop: "បញ្ចប់",
    t_prev: "មើលជាមុន {t} · {sc}", t_now_label: "ឥឡូវនៅវត្ត · {sc}", t_now_btn: "ត្រឡប់ទៅពេលឥឡូវ",
    slow_incense: "ធូបរបស់អ្នកកំពុងឆេះ។ សូមរង់ចាំបន្តិចមុននឹងថ្វាយបន្ថែម។", slow_bell: "ជួងនៅតែបន្លឺ។ សូមរង់ចាំបន្តិច។", slow_worship: "សម្រាកបន្តិចមុននឹងក្រាបម្តងទៀត។", slow_lamp: "ប្រទីបរបស់អ្នកកំពុងភ្លឺ។ សូមរង់ចាំមួយរយៈមុននឹងអុជមួយទៀត។", slow_wait: "សូមរង់ចាំបន្តិច",
    badge_test: 'សាកល្បង', badge_maint: 'ថែទាំ', // 名牌旁的小字（#579）：服务器给的测试 / 维护标识
    mine_incense: "ធូបរបស់អ្នកនៅតែឆេះ", mine_lamp: "ប្រទីបរបស់អ្នកនៅតែភ្លឺ", full_incense: "ជើងធូបពេញហើយ។ សូមរង់ចាំបន្តិច។", full_lamp: "ជើងប្រទីបពេញហើយ។ សូមរង់ចាំបន្តិច។", pair_bow: "អ្នកទើបតែឱនគោរពពួកគេ", gone: "ពួកគេបានចាកចេញហើយ", away_target: "ពួកគេមិននៅទីនេះទេពេលនេះ",
    lamp_done: "ប្រទីបរបស់អ្នកបានភ្លឺហើយ។ សូមឱ្យសេចក្តីប្រាថ្នារបស់អ្នកបានសម្រេច។", sit_done: "សមាធិបានបញ្ចប់ · {m} នាទី", sit_out: "ការអង្គុយសមាធិបានបញ្ចប់", my_cushion: "នេះជាកន្ទេលអង្គុយរបស់អ្នក", cushion_taken: "មានគេអង្គុយលើកន្ទេលនេះរួចហើយ — សូមសាកមួយផ្សេង", mat_taken: "មានគេកំពុងក្រាបលើកន្ទេលនេះ — សូមរង់ចាំបន្តិច ឬប្រើមួយផ្សេង", garden_sow: "បានសាបព្រោះគ្រាប់ពូជ។ វាត្រូវការទឹកដើម្បីដុះ", garden_water: "បានស្រោចទឹក។ ដំណាំនឹងលូតលាស់បន្តិចម្តងៗ", garden_harvest: "បានប្រមូលផល។ រងនេះទំនេរសម្រាប់សាបព្រោះម្តងទៀត", garden_changed: "មានគេទើបតែថែរក្សារងនេះ។ សូមមើលម្តងទៀត", garden_growing: "នៅកំពុងលូតលាស់ ប្រហែល {m} នាទីទៀតនឹងទុំ", garden_dry: "ពាងទឹកទទេ។ ត្រូវមានគេទៅដងទឹក", garden_tank: "ពាងទឹក៖ {n} / {c}", water_fetch: "បានដងទឹកពីរធុង។ សូមយកទៅពាងទឹកនៅចុងខាងជើងនៃសួនច្បារ", brick_pick: "អ្នកបានលើកឥដ្ឋមួយដុំ។ សូមយកវាទៅការដ្ឋានសាងសង់", brick_back: "អ្នកបានដាក់ឥដ្ឋត្រឡប់ទៅគំនរវិញ", brick_put: "អ្នកបានដាក់ឥដ្ឋមួយដុំ · នៅការដ្ឋានមាន {n}", brick_site: "ការដ្ឋានមានឥដ្ឋ {n} ដុំ (អតិបរមា {cap})។ សូមលើកមួយដុំពីគំនរជាមុនសិន", full_brick: "ការដ្ឋានពេញហើយសម្រាប់ពេលនេះ — មិនចាំបាច់យកមកទៀតទេ", brick_empty: "សូមលើកឥដ្ឋមួយដុំពីគំនរជាមុនសិន", water_back: "ទឹកបានត្រឡប់ទៅអណ្តូងវិញ", water_empty: "អ្នកមិនកំពុងកាន់ទឹកទេ។ សូមដងទឹកពីអណ្តូងជាមុនសិន", full_water: "ពាងទឹកពេញហើយ", garden_pour: "បានចាក់ចូលពាងទឹក", sweep_done: "បានបោសស្លឹកឈើមួយគំនរ", sweep_all: "កន្លែងនេះស្អាតហើយ", sweep_clean: "បានបោសស្អាតរួចហើយ។ ស្លឹកឈើនឹងជ្រុះម្តងទៀតក្នុងពេលបន្តិចទៀត", bowed_you: "មានគេឱនគោរពអ្នក", bow_back_btn: "ឱនគោរពតប", bowed_back: "ពួកគេបានឱនគោរពតបអ្នក", med_bows: "មានភ្ញៀវ {n} នាក់បានឱនគោរពអ្នក ពេលអ្នកកំពុងអង្គុយសមាធិ", circuit_t: "ដើរប្រទក្សិណចេតិយ", circuit_d: "ដើរតាមទិសទ្រនិចនាឡិកាជុំវិញចេតិយ ដោយទុកចេតិយនៅខាងស្តាំអ្នក។ ប៉ះកន្លែងផ្សេងដើម្បីឈប់។", laps: "{n} ជុំ", circuit_go: "កំពុងដើរប្រទក្សិណចេតិយ៖ {n} ជុំ", circuit_done: "ប្រទក្សិណបានបញ្ចប់ · {n} ជុំ",
    bell_morning: "ជួងពេលព្រឹកកំពុងបន្លឺ", bell_evening: "ជួងពេលល្ងាចកំពុងបន្លឺ", me: "អ្នក",
    a_gassho: "សំពះ", a_muyu: "គោះត្រីឈើ", far: "ឆ្ងាយពេក។ សូមដើរទៅជិតបន្តិចទៀត ហើយព្យាយាមម្តងទៀត។", blocked: "មិនអាចដើរទៅទីនោះបានទេ", name_fmt: "{b}{a}",
    name_adj: ["ស្ងប់", "ឆ្ងាយ", "ទន់ភ្លន់", "ថ្លា", "ស្លេក", "អណ្តែត", "កំបាំង", "ភ្លឺ", "ពេលល្ងាច", "ពេលព្រឹក", "ទន់", "លើភ្នំ", "ក្រោយភ្លៀង", "ក្រោមពន្លឺចន្ទ", "យឺត", "តូច", "ស្ងៀម", "ស្ងាត់", "រដូវក្តៅ", "រដូវផ្ការីក", "រដូវរងា", "រដូវវស្សា", "មាស", "ប្រាក់", "ស្រទំ", "ធ្វើដំណើរ", "សុភាព", "ស្រទន់", "ជ្រៅ", "ពេញផ្កាយ", "បៃតង", "ស្រស់"],
    name_noun: ["ស្ទឹង", "ពពក", "ខ្យល់", "ស្រល់", "ស្លឹកឈើ", "ឫស្សី", "អូរ", "សន្សើម", "កណ្តឹង", "ចាប", "ផ្កាឈូក", "ថ្ម", "ចង្កៀង", "អ័ព្ទ", "ទន្លេ", "ដើមត្នោត", "ក្រសា", "ជ្រលងភ្នំ", "បឹង", "ដើមត្រែង", "ផ្ការំដួល", "ផ្កាម្លិះ", "ក្រៀល", "គ្រួស", "ទួល", "ឆ្នេរ", "វាលស្មៅ", "អំពិលអំពែក", "រលក", "ព្រៃ", "ត្រពាំង", "ស្រះ"],
    sl_incense: "អុជធូប|ធូប", sl_bell: "វាយជួង|ជួង", sl_worship: "ក្រាប|ថ្វាយបង្គំ", sl_gassho: "សំពះ|ប្រណម្យ", sl_muyu: "គោះត្រីឈើ|ត្រីឈើ", sl_bow: "ឱនគោរព|គោរព", sl_lamp: "អុជប្រទីប|ប្រទីប", sl_sit: "សមាធិ|អង្គុយសមាធិ", sl_help: "ជំនួយ|ពាក្យបញ្ជា", sl_key: "គ្រាប់ចុច|ផ្លូវកាត់", cmd_ph: "វាយពាក្យបញ្ជា ឧ. /ឱនគោរព ឬ /ជំនួយ", cmd_label: "ពាក្យបញ្ជាសកម្មភាព", no_chat: "នៅទីនេះគ្មានការជជែកទេ។ មានតែពាក្យបញ្ជាដែលចាប់ផ្តើមដោយ / ប៉ុណ្ណោះដែលដំណើរការ", cmd_unknown: "ពាក្យបញ្ជាមិនស្គាល់៖ /{c}។ វាយ /ជំនួយ ដើម្បីមើលពាក្យបញ្ជាទាំងអស់", cmd_help: "ពាក្យបញ្ជា៖ {list}", pick_first: "សូមជ្រើសរើសនរណាម្នាក់ជាមុនសិន (ប៉ះលើពួកគេ ឬចុច Tab)", key_set: "គ្រាប់ចុចកាត់សម្រាប់ {a} ឥឡូវគឺ {k}", key_bad: "គ្រាប់ចុចកាត់ត្រូវតែជាអក្សរ ឬលេខតែមួយ", did_gassho: "អ្នកបានលើកដៃសំពះ", did_muyu: "អ្នកបានគោះត្រីឈើ",
    scene_label: "ទីធ្លាវត្ត។ ចុច Tab ដើម្បីជ្រើសមនុស្សនៅក្បែរ ចុច Enter ដើម្បីឱនគោរព",
    sel_who: "បានជ្រើស៖ {name} ចម្ងាយប្រហែល {m} ម៉ែត្រ។ ចុច Enter ដើម្បីឱនគោរព ចុច Esc ដើម្បីបោះបង់", nobody_near: "គ្មាននរណាម្នាក់ទៀតនៅក្បែរទេ",
    parts: ["យប់ជ្រៅ", "មុនព្រលឹម", "ព្រឹកព្រលឹម", "ពេលព្រឹក", "ថ្ងៃត្រង់", "ពេលរសៀល", "ពេលព្រលប់", "ពេលយប់", "យប់ជ្រៅ"], sc: "{d}",
  },
  si: {
    portal_in: "{place}: දැන් මෙහි {n} දෙනෙක්",
    map_nalanda: "නාලන්දා", map_bamboo: "වේළුවනය", go_to: "{place} වෙත යන්න", go_going: "{place} වෙත යමින්…", go_target: "මෙතැන සිට එහි යා නොහැක", go_wait: "ඔබ දැන් ම පැමිණියා. මොහොතක් රැඳී සිටින්න", go_worship: "පළමුව වන්දනාව අවසන් කරන්න", go_busy: "දොරටුවේ සෙනඟ වැඩියි. තත්පර {s} කින් නැවත උත්සාහ කරන්න",
    lecture_title: "ධර්ම ශාලාව", lecture_start: "ඇසීම අරඹන්න", lecture_stop: "ඇසීම නවත්වන්න", lecture_retry: "නැවත උත්සාහ කරන්න", lecture_offline: "සම්බන්ධ වෙමින්. කරුණාකර රැඳී සිටින්න.", lecture_error: "මෙම පටිගත කිරීම වාදනය කළ නොහැක. නැවත උත්සාහ කරන්න.",
    lecture_wait: "ඊළඟ දේශනය: {t}", lecture_listening: "ශාලාව සමඟ එකවර අසමින්", lecture_loading: "දේශනයට සම්බන්ධ වෙමින්…", lecture_join: "දැනට පවතින දේශනයට එක්වීමට ඇසීම අරඹන්න", lecture_empty: "වැඩසටහනක් නැත", lecture_recorded: "පටිගත කළ", lecture_far: "ඇසීමට ධර්ම ශාලාව හෝ එළිමහන් දේශනා භූමිය අසලට යන්න", lecture_links: "වෙනත් තැනක අසන්න (මෙම අඩවියෙන් ඉවත්ව නව ටැබයක විවෘත වේ)", lecture_about: "මූලාශ්‍රය සහ අවසරය", lecture_close: "වසන්න", lecture_unlock: "ශබ්දය සක්‍රිය කරන්න", lecture_unlock_hint: "බ්‍රවුසරය තවම මෙම පිටුවේ ශබ්දයට ඉඩ දී නැත. ඇසීමට “ශබ්දය සක්‍රිය කරන්න” ඔබන්න", lecture_stopped: "නවතා ඇත. නැවත ඇසීමට “ඇසීම අරඹන්න” ඔබන්න",
    env_title: "පරිසර පෙරදසුන", env_note: "පරීක්ෂණ පෙරදසුනකි. මෙම කවුළුවේ දර්ශනය පමණක් වෙනස් වේ.", env_dawn: "හිරු උදාව", env_noon: "මධ්‍යාහ්නය", env_dusk: "හිරු බැසීම",
    env_night: "රාත්‍රිය", env_weather: "කාලගුණය", env_reset: "සජීවී / පෙරනිමි", weather_clear: "පැහැදිලි", weather_overcast: "වළාකුළු සහිත", weather_rain: "වැසි", weather_fog: "මීදුම",
    _n: "සිංහල", _html: "si", name: "ජිංෂාන් විහාරය", plaque: "静 山 寺", tagline: "කඳුකරයේ කුඩා විහාරයක්<br>එකට, නිසංසලව වාඩි වෙමු", enter: "ඇතුළු වන්න", tip: "හෙඩ්ෆෝන් සමඟ වඩාත් හොඳයි",
    full: "විහාරය පිරී ඇත ({n} දෙනෙක්). කරුණාකර ටික වේලාවකින් නැවත එන්න.", busy: "මෙම ජාලයෙන් බොහෝ දෙනෙක් දැනටමත් මෙහි සිටිති. කරුණාකර පසුව එන්න.", origin: "කරුණාකර ජිංෂාන් විහාරයේ නිල ලිපිනයෙන් ඇතුළු වන්න", version: "ජිංෂාන් විහාරය යාවත්කාලීන කර ඇත. කරුණාකර පිටුව නැවුම් කරන්න.", replaced: "ජිංෂාන් විහාරය වෙනත් කවුළුවක විවෘතව ඇත", refresh: "නැවුම් කරන්න", new_version: 'විහාරය යාවත්කාලීන කර ඇත. නවතම දේ බැලීමට නැවුම් කරන්න (නැවුම් නොකර ද දිගටම භාවිත කළ හැක).', later: 'පසුව', flood: "ක්‍රියා වැඩි ගණනක් නිසා සම්බන්ධතාවය විසන්ධි විය. කරුණාකර ටික වේලාවකින් පිටුව නැවුම් කරන්න.",
    watch_btn: "නරඹන්න", watching: "නරඹමින්: විහාරය පිරී ඇත ({n} දෙනෙක්). ඔබට තමන්ගේම ආසනයක් නැති අතර ඔබ ගණනට ඇතුළත් නොවේ; දොරටුව අසල පෙනෙන අමුත්තන් සැබෑ අයයි. පෝලිමේ ඔබේ අංකය {pos}; ඉඩක් නිදහස් වූ විට පෝලිමට එක් වූ පිළිවෙළට අයට ඇතුළට ආරාධනා කෙරේ.", watch_idle: "නරඹමින්: විහාරය පිරී ඇත ({n} දෙනෙක්). ඔබට තමන්ගේම ආසනයක් නැති අතර ඔබ ගණනට ඇතුළත් නොවේ; දොරටුව අසල පෙනෙන අමුත්තන් සැබෑ අයයි. ඇතුළට යාමට පෝලිමට එක් වන්න; ඉඩක් නිදහස් වූ විට එක් වූ පිළිවෙළට ආරාධනා කෙරේ.", watch_wait: "පෝලිමට එක් වන්න", watch_idle_free: "නරඹමින්: දැන් නිදහස් ඉඩ {free} ක් ඇත. ඇතුළට යාමට “පෝලිමට එක් වන්න” ඔබන්න; අන් අය රැඳී සිටී නම්, එක් වූ පිළිවෙළට ඇතුළු වේ. ඔබ තවම ඇතුළු වී නැති අතර ගණනට ඇතුළත් නොවේ; දොරටුව අසල පෙනෙන අමුත්තන් සැබෑ අයයි.", watch_unwait: "පෝලිමෙන් ඉවත් වන්න", watch_timeout: "ඔබේ වාරය පැමිණි නමුත් ඔබ ඇතුළු නොවූ නිසා පෝලිමෙන් ඉවත් විය. ඔබට නැවත එක් විය හැක.", watch_line_full: "රැඳී සිටීමේ පෝලිම දැනට පිරී ඇත. කරුණාකර පසුව නැවත උත්සාහ කරන්න.", watch_line_busy: "මෙම ජාලයෙන් බොහෝ දෙනෙක් දැනටමත් පෝලිමේ සිටිති. කරුණාකර පසුව නැවත උත්සාහ කරන්න.", watch_turn: "ඔබේ වාරයයි: තත්පර {s} ක් ඔබ වෙනුවෙන් ඉඩක් තබා ඇත. කරුණාකර ඇතුළු වන්න.", watch_enter: "ඇතුළු වන්න", watch_full: "තවමත් පිරී ඇත. කරුණාකර දිගටම නරඹන්න.", watch_http: "බොහෝ දෙනෙක් නරඹමින් සිටිති: ඔබ දකින්නේ තත්පර {s} කට වරක් යාවත්කාලීන වන පොදු දර්ශනයකි (තත්පර {age} කට පෙර). ඔබ ගණනට ඇතුළත් නොවේ; පෙනෙන සෑම අමුත්තෙක්ම සැබෑ පුද්ගලයෙකි", watch_stale: "යාවත්කාලීන කිරීම් නැවතී ඇත, නැවත උත්සාහ කරමින්…", watch_live: "සජීවීව නරඹන්න", watch_http_pos: "බොහෝ දෙනෙක් නරඹමින් සිටිති: ඔබ දකින්නේ තත්පර {s} කට වරක් යාවත්කාලීන වන පොදු දර්ශනයකි (තත්පර {age} කට පෙර). ඔබ ගණනට ඇතුළත් නොවේ; පෙනෙන සෑම අමුත්තෙක්ම සැබෑ පුද්ගලයෙකි. පෝලිමේ ඔබේ අංකය {pos}: ඔබේ වාරය පැමිණි විට ඇතුළට ආරාධනා කෙරේ", watch_q_no: "බොහෝ දෙනෙක් නරඹමින් සිටිති: ඔබ දකින්නේ තත්පර {s} කට වරක් යාවත්කාලීන වන පොදු දර්ශනයකි (තත්පර {age} කට පෙර). රැඳී සිටීමේ පෝලිම දැනට පිරී ඇත; කරුණාකර පසුව එන්න",
    queue: "දොරටුවේ බොහෝ දෙනෙක් සිටිති. කරුණාකර මොහොතක් රැඳී සිටින්න (පෝලිමේ ඔබේ අංකය {n}).", connecting: "විහාරයට ඇතුළු වෙමින්…", offline: "දැනට විහාරයට සම්බන්ධ විය නොහැක. නැවත උත්සාහ කරමින්…", offline_act: "තවම සම්බන්ධ වී නැති නිසා දැන් එය කළ නොහැක",
    move_click: "විහාරයේ සෙනඟ වැඩියි: දැනට ඇවිදීමට බිම ක්ලික් කරන්න (යතුරුපුවරුවෙන් ඇවිදීම නවතා ඇත).", move_free: "යතුරුපුවරුවෙන් ඇවිදීම නැවත භාවිත කළ හැක.",
    demo_banner: "ආදර්ශනය: මෙහි සිටින අනෙක් අය අනුකරණය කළ අය මිස සැබෑ අය නොවේ", demo_count: "ආදර්ශනය",
    online: "දැන් {n} දෙනෙක්", door_in: "ඇතුළට යා හැක · ඇතුළේ {n} දෙනෙක්", sound_on: "ශබ්දය ඇත", sound_off: "නිහඬයි", time_btn: "පරිසර පෙරදසුන", time_slider: "දවසේ වේලාව", lang_btn: "භාෂාව", forum: "සංසදය", forum_tip: "සංසදය: සාකච්ඡා, යෝජනා සහ දෝෂ වාර්තා",
    a_incense: "සුවඳ දුම්", a_bell: "ඝණ්ටාරය", a_worship: "වන්දනා", a_lamp: "පහන", a_sit: "භාවනා", hint: "ඇවිදීමට බිම තට්ටු කරන්න · වටපිට බැලීමට අදින්න", no_webgl: "මෙම බ්‍රවුසරයට ත්‍රිමාණ විහාරය (WebGL) පෙන්විය නොහැක. කරුණාකර නවතම Chrome, Edge, Safari හෝ Firefox භාවිත කරන්න.", bow_pop: "ඔවුන්ට ආචාර කරන්න",
    sit_t: "භාවනා", sit_d: "කාලය තෝරන්න. ඝණ්ටාර නාදයකින් භාවනාව ඇරඹේ,<br>ඝණ්ටාර නාදයකින් අවසන් වේ.", min: "මිනිත්තු {n}", cancel: "අවලංගු කරන්න", lamp_t: "පහනක් දල්වන්න", lamp_d: "ඔබේ පහන පැයක් පුරා පහන් රාක්කයේ දැල්වෙයි, සැමට පෙනෙන සේ.", lamp_ph: "පැතුමක් ලියන්න (එය ඔබ ළඟම රැඳේ, කිසිදා උඩුගත කිරීම හෝ සුරැකීම නොකෙරේ)", lamp_go: "දල්වන්න",
    sit_run: "භාවනාවේ", sit_stop: "අවසන් කරන්න",
    t_prev: "පෙරදසුන {t} · {sc}", t_now_label: "විහාරයේ දැන් · {sc}", t_now_btn: "දැනට ආපසු",
    badge_test: 'පරීක්ෂණ', badge_maint: 'නඩත්තු', // 名牌旁的小字（#579）：服务器给的测试 / 维护标识
    slow_incense: "ඔබේ සුවඳ දුම් දැවෙමින් පවතී. තවත් පූජා කිරීමට පෙර මොහොතක් රැඳී සිටින්න.", slow_bell: "ඝණ්ටාරය තවමත් නාද වේ. මොහොතක් රැඳී සිටින්න.", slow_worship: "නැවත වන්දනා කිරීමට පෙර මොහොතක් විවේක ගන්න.", slow_lamp: "ඔබේ පහන දැල්වී ඇත. තවත් එකක් දැල්වීමට පෙර ටික වේලාවක් රැඳී සිටින්න.", slow_wait: "මොහොතක් රැඳී සිටින්න",
    mine_incense: "ඔබේ සුවඳ දුම් තවමත් දැවෙයි", mine_lamp: "ඔබේ පහන තවමත් දැල්වෙයි", full_incense: "දුම්කබල පිරී ඇත. කරුණාකර මදක් රැඳී සිටින්න.", full_lamp: "පහන් රාක්කය පිරී ඇත. කරුණාකර මදක් රැඳී සිටින්න.", pair_bow: "ඔබ දැන් ම ඔවුන්ට ආචාර කළා", gone: "ඔවුන් දැනටමත් පිටව ගොස් ඇත", away_target: "ඔවුන් දැන් මෙහි නැත",
    lamp_done: "ඔබේ පහන දැල්වුණා. ඔබේ පැතුම ඉටු වේවා.", sit_done: "භාවනාව අවසන් · මිනිත්තු {m}", sit_out: "භාවනාව නිමා විය", my_cushion: "මේ ඔබේ ආසනයයි", cushion_taken: "මෙම ආසනයේ දැනටමත් කෙනෙක් වාඩි වී සිටී — වෙනත් එකක් තෝරන්න", mat_taken: "මෙම පැදුරේ කෙනෙක් වන්දනා කරමින් සිටී — මොහොතක් රැඳී සිටින්න හෝ වෙනත් එකක් භාවිත කරන්න", garden_sow: "බීජ වපුරා ඇත. වැඩීමට ජලය අවශ්‍යයි", garden_water: "වතුර දැම්මා. බෝගය සෙමින් වැඩෙයි", garden_harvest: "අස්වනු නෙළුවා. පාත්තිය නැවත වැපිරීමට නිදහස්", garden_changed: "කෙනෙක් දැන් ම මෙම පාත්තිය රැකබලා ගත්තා. නැවත බලන්න", garden_growing: "තවමත් වැඩෙමින්, මිනිත්තු {m} කින් පමණ ඉදෙයි", garden_dry: "වතුර කළය හිස් ය. කෙනෙක් වතුර ගෙන ආ යුතුයි", garden_tank: "වතුර කළය: {n} / {c}", water_fetch: "බාල්දි දෙකක් වතුර ගත්තා. ඒවා උයනේ උතුරු කෙළවරේ වතුර කළයට ගෙන යන්න", brick_pick: "ඔබ ගඩොලක් ගත්තා. එය ඉදිකිරීම් භූමියට ගෙන යන්න", brick_back: "ඔබ ගඩොල ආපසු ගොඩට තැබුවා", brick_put: "ඔබ ගඩොලක් තැබුවා · භූමියේ {n}", brick_site: "භූමියේ ගඩොල් {n} ක් ඇත (උපරිම {cap}). පළමුව ගොඩෙන් එකක් ගන්න", full_brick: "භූමිය දැනට පිරී ඇත — තවත් ගෙන ඒමට අවශ්‍ය නැත", brick_empty: "පළමුව ගොඩෙන් ගඩොලක් ගන්න", water_back: "වතුර නැවත ළිඳට ගියා", water_empty: "ඔබ වතුර ගෙන යන්නේ නැත. පළමුව ළිඳෙන් වතුර ගන්න", full_water: "වතුර කළය පිරී ඇත", garden_pour: "වතුර කළයට වත් කළා", sweep_done: "කොළ ගොඩක් අතුගා දැමුවා", sweep_all: "මෙම ස්ථානය දැන් පිරිසිදුයි", sweep_clean: "දැනටමත් අතුගා පිරිසිදුයි. ටික වේලාවකින් නැවත කොළ වැටෙයි", bowed_you: "කෙනෙක් ඔබට ආචාර කළා", bow_back_btn: "ආපසු ආචාර කරන්න", bowed_back: "ඔවුන් ඔබට ආපසු ආචාර කළා", med_bows: "ඔබ භාවනා කරන අතරතුර අමුත්තන් {n} දෙනෙක් ඔබට ආචාර කළා", circuit_t: "චෛත්‍යය ප්‍රදක්ෂිණා කරන්න", circuit_d: "චෛත්‍යය ඔබේ දකුණු පසින් තබාගෙන දක්ෂිණාවර්තව ඇවිදින්න. නැවැත්වීමට වෙනත් තැනක් තට්ටු කරන්න.", laps: "වට {n}", circuit_go: "චෛත්‍ය ප්‍රදක්ෂිණාව: වට {n}", circuit_done: "ප්‍රදක්ෂිණාව අවසන් · වට {n}",
    bell_morning: "උදෑසන ඝණ්ටාරය නාද වේ", bell_evening: "සවස ඝණ්ටාරය නාද වේ", me: "ඔබ",
    a_gassho: "ඇඳිලි බැඳීම", a_muyu: "ලී මාළුව", far: "වැඩි දුරයි. ටිකක් ළංවී නැවත උත්සාහ කරන්න.", blocked: "එතැනට ඇවිදිය නොහැක", name_fmt: "{a} {b}",
    name_adj: ["නිසල", "ඈත", "මෘදු", "පැහැදිලි", "ලා", "පාවෙන", "සැඟවුණු", "දීප්තිමත්", "සැඳෑ", "උදෑසන", "සියුම්", "කඳුකර", "වැසි සේදූ", "සීතල", "කුඩා", "නිහඬ", "ගිම්හාන", "සරත්", "වසන්ත", "හේමන්ත", "රන්වන්", "රිදී", "සැරිසරන", "නිහතමානී", "සෞම්‍ය", "ශාන්ත", "ගැඹුරු", "තරු පිරි", "හරිත", "සෙමින් ගලන", "නිර්මල", "සොඳුරු"],
    name_noun: ["දිය දහර", "වලාකුළ", "සුළඟ", "පයිනස්", "කොළය", "උණ පඳුර", "ඇළ", "හිම", "තරුව", "පිනි", "සීනුව", "කුරුල්ලා", "නෙළුම", "ගල", "පහන", "මීදුම", "ගංගාව", "සඳ", "වැස්ස", "නා ගස", "කොකා", "මිටියාවත", "වැව", "පන් පඳුර", "සපු මල", "ඇසළ මල", "මොනරා", "කැට ගල", "කන්ද", "වෙරළ", "තණබිම", "කණාමැදිරියා"],
    sl_incense: "සුවඳ දුම්|දුම්", sl_bell: "ඝණ්ටාරය|ඝණ්ටාර", sl_worship: "වන්දනා|වඳින්න", sl_gassho: "ඇඳිලි|ඇඳිලි බැඳීම", sl_muyu: "ලී මාළුව|මුයු", sl_bow: "ආචාර|හිස නමන්න", sl_lamp: "පහන|පහන් පූජා", sl_sit: "භාවනා|වාඩි වන්න", sl_help: "උදව්|විධාන", sl_key: "යතුර|කෙටිමඟ", cmd_ph: "විධානයක් ලියන්න, උදා. /ආචාර හෝ /උදව්", cmd_label: "ක්‍රියා විධානය", no_chat: "මෙහි කතාබහක් නැත. / වලින් ආරම්භ වන විධාන පමණක් ක්‍රියා කරයි", cmd_unknown: "නොදන්නා විධානය: /{c}. සියලු විධාන බැලීමට /උදව් ලියන්න", cmd_help: "විධාන: {list}", pick_first: "පළමුව කෙනෙක් තෝරන්න (ඔවුන් මත තට්ටු කරන්න, හෝ Tab ඔබන්න)", key_set: "{a} සඳහා කෙටිමඟ දැන් {k}", key_bad: "කෙටිමඟ එක් අකුරක් හෝ ඉලක්කමක් විය යුතුය", did_gassho: "ඔබ ඇඳිලි බැඳ වැන්දා", did_muyu: "ඔබ ලී මාළුවට තට්ටු කළා",
    scene_label: "විහාර මළුව. අසල සිටින අය තේරීමට Tab, ආචාර කිරීමට Enter ඔබන්න",
    sel_who: "තෝරා ඇත: {name}, මීටර {m} ක් පමණ දුරින්. ආචාර කිරීමට Enter, අවලංගු කිරීමට Esc ඔබන්න", nobody_near: "අසල වෙන කිසිවෙක් නැත",
    parts: ["රෑ බෝවූ වේලාව", "හිරු උදාවට පෙර", "අලුයම", "උදෑසන", "මධ්‍යාහ්නය", "දහවල්", "සැන්දෑව", "රාත්‍රිය", "රෑ බෝවූ වේලාව"], sc: "{d}",
  },
  hi: {
    portal_in: "{place}: अभी यहाँ {n} लोग",
    map_nalanda: "नालंदा", map_bamboo: "वेणुवन", go_to: "{place} जाएँ", go_going: "{place} जा रहे हैं…", go_target: "यहाँ से वहाँ नहीं जा सकते", go_wait: "आप अभी-अभी आए हैं। कृपया थोड़ा रुकें", go_worship: "पहले अपना दंडवत पूरा करें", go_busy: "द्वार पर भीड़ है। {s} सेकंड बाद फिर कोशिश करें",
    lecture_title: "प्रवचन-कक्ष", lecture_start: "सुनना शुरू करें", lecture_stop: "सुनना बंद करें", lecture_retry: "फिर कोशिश करें", lecture_offline: "जुड़ रहे हैं। कृपया प्रतीक्षा करें।", lecture_error: "यह रिकॉर्डिंग चल नहीं पा रही। कृपया फिर कोशिश करें।",
    lecture_wait: "अगला प्रवचन: {t}", lecture_listening: "प्रवचन-कक्ष के साथ-साथ सुन रहे हैं", lecture_loading: "प्रवचन से जुड़ रहे हैं…", lecture_join: "चल रहे प्रवचन से जुड़ने के लिए सुनना शुरू करें", lecture_empty: "कोई कार्यक्रम निर्धारित नहीं", lecture_recorded: "रिकॉर्ड किया हुआ", lecture_far: "सुनने के लिए प्रवचन-कक्ष या खुले धर्मोपदेश-स्थल के पास जाएँ", lecture_links: "कहीं और सुनें (यह साइट छोड़कर नए टैब में खुलेगा)", lecture_about: "स्रोत और अनुमति", lecture_close: "बंद करें", lecture_unlock: "आवाज़ चालू करें", lecture_unlock_hint: "ब्राउज़र ने अभी इस पेज पर आवाज़ की अनुमति नहीं दी है। सुनने के लिए “आवाज़ चालू करें” दबाएँ", lecture_stopped: "बंद है। फिर से सुनने के लिए “सुनना शुरू करें” दबाएँ",
    env_title: "परिवेश पूर्वावलोकन", env_note: "परीक्षण पूर्वावलोकन। केवल इस विंडो का दृश्य बदलता है।", env_dawn: "सूर्योदय", env_noon: "दोपहर", env_dusk: "सूर्यास्त",
    env_night: "रात", env_weather: "मौसम", env_reset: "वर्तमान / डिफ़ॉल्ट", weather_clear: "साफ़", weather_overcast: "बादल", weather_rain: "बारिश", weather_fog: "कोहरा",
    _n: "हिन्दी", _html: "hi", name: "जिंगशान विहार", plaque: "静 山 寺", tagline: "पहाड़ों में एक छोटा-सा विहार<br>साथ मिलकर, शांत बैठें", enter: "प्रवेश करें", tip: "हेडफ़ोन के साथ सबसे अच्छा",
    full: "विहार भरा हुआ है ({n} लोग)। कृपया थोड़ी देर बाद आएँ।", busy: "इस नेटवर्क से बहुत से लोग पहले से यहाँ हैं। कृपया बाद में आएँ।", origin: "कृपया जिंगशान विहार के आधिकारिक पते से प्रवेश करें", version: "जिंगशान विहार अपडेट हो गया है। कृपया पेज रीफ़्रेश करें।", replaced: "जिंगशान विहार किसी दूसरी विंडो में खुला है", refresh: "रीफ़्रेश करें", new_version: 'विहार अपडेट हुआ है। नया देखने के लिए रिफ़्रेश करें (बिना रिफ़्रेश किए भी चलता रहेगा)।', later: 'बाद में', flood: "बहुत अधिक क्रियाएँ होने से आपका कनेक्शन कट गया। कृपया थोड़ी देर बाद पेज रीफ़्रेश करें।",
    watch_btn: "देखें", watching: "देख रहे हैं: विहार भरा हुआ है ({n} लोग)। आपका अपना आसन नहीं है और आपकी गिनती नहीं होती; द्वार के पास दिखने वाले आगंतुक असली लोग हैं। कतार में आपका क्रमांक {pos} है; जगह खाली होने पर लोगों को कतार में जुड़ने के क्रम से बुलाया जाता है।", watch_idle: "देख रहे हैं: विहार भरा हुआ है ({n} लोग)। आपका अपना आसन नहीं है और आपकी गिनती नहीं होती; द्वार के पास दिखने वाले आगंतुक असली लोग हैं। भीतर जाने के लिए कतार में जुड़ें; जगह खाली होने पर लोगों को जुड़ने के क्रम से बुलाया जाता है।", watch_wait: "कतार में जुड़ें", watch_idle_free: "देख रहे हैं: अभी {free} जगहें खाली हैं। भीतर जाने के लिए “कतार में जुड़ें” दबाएँ; यदि और लोग प्रतीक्षा में हैं, तो जुड़ने के क्रम से प्रवेश होगा। आपने अभी प्रवेश नहीं किया है और आपकी गिनती नहीं होती; द्वार के पास दिखने वाले आगंतुक असली लोग हैं।", watch_unwait: "कतार छोड़ें", watch_timeout: "आपकी बारी आई थी पर आपने प्रवेश नहीं किया, इसलिए आप कतार से हट गए। आप फिर से जुड़ सकते हैं।", watch_line_full: "प्रतीक्षा-कतार अभी भरी हुई है। कृपया बाद में फिर कोशिश करें।", watch_line_busy: "इस नेटवर्क से बहुत से लोग पहले से कतार में हैं। कृपया बाद में फिर कोशिश करें।", watch_turn: "आपकी बारी है: आपके लिए {s} सेकंड तक जगह रखी गई है। कृपया प्रवेश करें।", watch_enter: "प्रवेश करें", watch_full: "अभी भी भरा है। कृपया देखते रहें।", watch_http: "बहुत से लोग देख रहे हैं: आप हर {s} सेकंड में अपडेट होने वाला साझा दृश्य देख रहे हैं ({age} सेकंड पहले)। आपकी गिनती नहीं होती; दिखने वाला हर आगंतुक असली व्यक्ति है", watch_stale: "अपडेट रुके हुए हैं, फिर कोशिश कर रहे हैं…", watch_live: "लाइव देखें", watch_http_pos: "बहुत से लोग देख रहे हैं: आप हर {s} सेकंड में अपडेट होने वाला साझा दृश्य देख रहे हैं ({age} सेकंड पहले)। आपकी गिनती नहीं होती; दिखने वाला हर आगंतुक असली व्यक्ति है। कतार में आपका क्रमांक {pos} है: बारी आने पर आपको भीतर बुलाया जाएगा", watch_q_no: "बहुत से लोग देख रहे हैं: आप हर {s} सेकंड में अपडेट होने वाला साझा दृश्य देख रहे हैं ({age} सेकंड पहले)। प्रतीक्षा-कतार अभी भरी हुई है; कृपया बाद में आएँ",
    queue: "द्वार पर बहुत लोग हैं। कृपया थोड़ा रुकें (कतार में आपका क्रमांक {n} है)।", connecting: "विहार में प्रवेश हो रहा है…", offline: "अभी विहार से संपर्क नहीं हो पा रहा। फिर कोशिश कर रहे हैं…", offline_act: "अभी जुड़े नहीं हैं, इसलिए यह अभी नहीं कर सकते",
    move_click: "विहार में भीड़ है: अभी चलने के लिए ज़मीन पर क्लिक करें (कीबोर्ड से चलना रुका है)।", move_free: "कीबोर्ड से चलना फिर उपलब्ध है।",
    demo_banner: "डेमो: यहाँ के दूसरे लोग सिम्युलेटेड हैं, असली नहीं", demo_count: "डेमो",
    online: "अभी {n} लोग", door_in: "आप भीतर जा सकते हैं · भीतर {n} लोग", sound_on: "आवाज़ चालू", sound_off: "आवाज़ बंद", time_btn: "परिवेश पूर्वावलोकन", time_slider: "दिन का समय", lang_btn: "भाषा", forum: "फ़ोरम", forum_tip: "फ़ोरम: चर्चा, सुझाव और त्रुटि-रिपोर्ट",
    a_incense: "धूप", a_bell: "घंटा", a_worship: "दंडवत", a_lamp: "दीप", a_sit: "ध्यान", hint: "चलने के लिए ज़मीन पर टैप करें · चारों ओर देखने के लिए खींचें", no_webgl: "यह ब्राउज़र 3D विहार (WebGL) नहीं दिखा सकता। कृपया Chrome, Edge, Safari या Firefox का नया संस्करण इस्तेमाल करें।", bow_pop: "उन्हें प्रणाम करें",
    sit_t: "ध्यान", sit_d: "समय चुनें। घंटे की ध्वनि से ध्यान आरंभ होगा,<br>और घंटे की ध्वनि से पूरा होगा।", min: "{n} मिनट", cancel: "रद्द करें", lamp_t: "दीप जलाएँ", lamp_d: "आपका दीप एक घंटे तक दीपाधार पर जलेगा, सबको दिखेगा।", lamp_ph: "एक मनोकामना लिखें (यह आपके पास ही रहती है, कभी अपलोड या सहेजी नहीं जाती)", lamp_go: "जलाएँ",
    sit_run: "ध्यान में", sit_stop: "समाप्त",
    badge_test: 'परीक्षण', badge_maint: 'रखरखाव', // 名牌旁的小字（#579）：服务器给的测试 / 维护标识
    t_prev: "पूर्वावलोकन {t} · {sc}", t_now_label: "मंदिर में अभी · {sc}", t_now_btn: "अभी पर लौटें",
    slow_incense: "आपकी धूप जल रही है। और अर्पित करने से पहले थोड़ा रुकें।", slow_bell: "घंटा अभी भी गूँज रहा है। थोड़ा रुकें।", slow_worship: "फिर से दंडवत करने से पहले थोड़ा विश्राम करें।", slow_lamp: "आपका दीप जल रहा है। दूसरा जलाने से पहले कुछ देर रुकें।", slow_wait: "थोड़ा रुकें",
    mine_incense: "आपकी धूप अभी भी जल रही है", mine_lamp: "आपका दीप अभी भी जल रहा है", full_incense: "धूपदान भरा हुआ है। कृपया थोड़ा रुकें।", full_lamp: "दीपाधार भरा हुआ है। कृपया थोड़ा रुकें।", pair_bow: "आपने अभी-अभी उन्हें प्रणाम किया", gone: "वे जा चुके हैं", away_target: "वे अभी यहाँ नहीं हैं",
    lamp_done: "आपका दीप जल गया। आपकी मनोकामना पूरी हो।", sit_done: "ध्यान पूरा · {m} मिनट", sit_out: "ध्यान समाप्त", my_cushion: "यह आपका आसन है", cushion_taken: "इस आसन पर कोई पहले से बैठा है — कोई दूसरा चुनें", mat_taken: "इस चटाई पर कोई दंडवत कर रहा है — थोड़ा रुकें या दूसरी चुनें", garden_sow: "बीज बो दिए। उगने के लिए पानी चाहिए", garden_water: "पानी दिया। फ़सल धीरे-धीरे बढ़ेगी", garden_harvest: "फ़सल काट ली। क्यारी फिर बोने के लिए खाली है", garden_changed: "किसी ने अभी इस क्यारी की देखभाल की है। फिर से देखें", garden_growing: "अभी बढ़ रही है, लगभग {m} मिनट में पकेगी", garden_dry: "पानी का घड़ा खाली है। किसी को पानी लाना होगा", garden_tank: "पानी का घड़ा: {n} / {c}", water_fetch: "दो बाल्टियाँ भर लीं। उन्हें बगीचे के उत्तरी छोर पर पानी के घड़े तक ले जाएँ", brick_pick: "आपने एक ईंट उठाई। उसे निर्माण-स्थल तक ले जाएँ", brick_back: "आपने ईंट वापस ढेर पर रख दी", brick_put: "आपने एक ईंट रखी · स्थल पर {n}", brick_site: "स्थल पर {n} ईंटें हैं (अधिकतम {cap})। पहले ढेर से एक ईंट उठाएँ", full_brick: "स्थल अभी भरा है — और लाने की ज़रूरत नहीं", brick_empty: "पहले ढेर से एक ईंट उठाएँ", water_back: "पानी वापस कुएँ में चला गया", water_empty: "आपके पास पानी नहीं है। पहले कुएँ से पानी भरें", full_water: "पानी का घड़ा भरा है", garden_pour: "पानी के घड़े में डाल दिया", sweep_done: "पत्तों का एक ढेर बुहार दिया", sweep_all: "यह जगह अब साफ़ है", sweep_clean: "पहले से साफ़ है। कुछ देर में फिर पत्ते गिरेंगे", bowed_you: "किसी ने आपको प्रणाम किया", bow_back_btn: "प्रणाम लौटाएँ", bowed_back: "उन्होंने आपका प्रणाम लौटाया", med_bows: "आपके ध्यान के दौरान {n} आगंतुकों ने आपको प्रणाम किया", circuit_t: "स्तूप की परिक्रमा", circuit_d: "स्तूप को अपने दाहिनी ओर रखते हुए दक्षिणावर्त चलें। रुकने के लिए कहीं और टैप करें।", laps: "{n} चक्कर", circuit_go: "स्तूप की परिक्रमा: {n} चक्कर", circuit_done: "परिक्रमा पूरी · {n} चक्कर",
    bell_morning: "प्रातः का घंटा बज रहा है", bell_evening: "संध्या का घंटा बज रहा है", me: "आप",
    a_gassho: "अंजलि", a_muyu: "काष्ठ-मीन", far: "बहुत दूर हैं। थोड़ा पास जाकर फिर कोशिश करें।", blocked: "वहाँ नहीं जा सकते", name_fmt: "{a} {b}",
    name_adj: ["शांत", "सौम्य", "निर्मल", "उज्ज्वल", "कोमल", "मधुर", "स्थिर", "मौन", "गहन", "विनम्र", "सरल", "शीतल", "धवल", "पावन", "अचल", "सुदूर", "निश्चल", "सहज", "स्निग्ध", "विमल", "सुरम्य", "मंद", "हरित", "शारदीय", "वासंती", "सांध्य", "नीरव", "अमल", "तरल", "मृदु", "सजल", "घुमंतू"],
    name_noun: ["झरना", "बादल", "पवन", "देवदार", "पत्ता", "बाँस", "सरिता", "हिम", "नक्षत्र", "ओस", "घंटी", "गौरैया", "कमल", "शिला", "दीपक", "कुहासा", "धारा", "चंद्र", "वर्षा", "वट", "बगुला", "घाटी", "झील", "सरकंडा", "पलाश", "चीड़", "सारस", "कंकड़", "पहाड़ी", "तट", "मैदान", "जुगनू"],
    sl_incense: "धूप|अगरबत्ती", sl_bell: "घंटा|घंटी", sl_worship: "दंडवत|साष्टांग", sl_gassho: "अंजलि|हाथ जोड़ें", sl_muyu: "काष्ठ-मीन|मुयू", sl_bow: "प्रणाम|नमन", sl_lamp: "दीप|दीया", sl_sit: "ध्यान|बैठें", sl_help: "सहायता|आदेश", sl_key: "कुंजी|शॉर्टकट", cmd_ph: "कोई आदेश लिखें, जैसे /प्रणाम या /सहायता", cmd_label: "क्रिया-आदेश", no_chat: "यहाँ बातचीत नहीं होती। केवल / से शुरू होने वाले आदेश काम करते हैं", cmd_unknown: "अज्ञात आदेश: /{c}। सभी आदेश देखने के लिए /सहायता लिखें", cmd_help: "आदेश: {list}", pick_first: "पहले किसी को चुनें (उन पर टैप करें या Tab दबाएँ)", key_set: "{a} का शॉर्टकट अब {k} है", key_bad: "शॉर्टकट एक अक्षर या अंक होना चाहिए", did_gassho: "आपने अंजलि में हाथ जोड़े", did_muyu: "आपने काष्ठ-मीन बजाया",
    scene_label: "विहार का आँगन। पास के लोगों को चुनने के लिए Tab, प्रणाम के लिए Enter दबाएँ",
    sel_who: "चुना गया: {name}, लगभग {m} मीटर दूर। प्रणाम के लिए Enter, रद्द करने के लिए Esc दबाएँ", nobody_near: "आसपास कोई और नहीं है",
    parts: ["देर रात", "भोर से पहले", "तड़के", "सुबह", "मध्याह्न", "दोपहर बाद", "संध्या", "रात", "देर रात"], sc: "{d}",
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
  ],
  "my": ["ရုပ်ပုံ အထူးပြုချက်များ", "ဤစက်ပစ္စည်းတွင်သာ သက်ရောက်သည်။ လိုအပ်လျှင် လေးလံသော အထူးပြုချက်များကို ပိတ်ပါ။", "ရုပ်ပုံကို မူလအတိုင်း ပြန်ထားမည်", "ချောမွေ့သော အကွေး", "ဘေဗယ်အနား", "အနီးရှိ 3D အုတ်များ", "ကျောက်ခင်းလမ်း", "အရောင်ကွဲပြားမှု", "မြေပြင် ရောစပ်မှု", "မြက်", "ကျောက်စရစ်", "ကြွေကျသစ်ရွက်", "ထိတွေ့အရိပ်", "မျက်နှာပြင် Normal", "အပိုင်း", "ဘေဗယ် (မီ)", "အကွာအဝေး (မီ)", "ကျောက်ပြား အရွယ်", "သိပ်သည်းမှု", "ပြင်းအား", "Anisotropic စစ်ထုတ်မှု", "စစ်ထုတ်မှု အဆင့်", "ဓာတ်ပုံ အသားပြင်", "အနီးရှိ နွေးသော မီးအိမ်", "အနီးရှိ နေရောင်အရိပ်", "အဝေးမြေပြင်နှင့် သစ်တော", "သစ်ပင် အသားပြင်", "အဆောက်အအုံ အဆင့်လိုက် ဖွင့်မည်", "ချောမွေ့သော ဇာတ်ကောင်", "မြေပြင်ပုံစံ ထပ်ခြင်းကို ဖျက်မည်", "အဝေးမြေပြင်ပုံစံကို ပျော့စေမည်", "အဝေးရှိ လူအုပ် (ခန့်မှန်းတည်နေရာ)", "မြေမျက်နှာသွင်ပြင် ပျော့ပျော့", "မြေမျက်နှာ အမြင့်", "အဝေးမြူ", "မြူ အကွာအဝေး", "လှုပ်ရှားသော ဇာတ်ကောင်ပုံစံ"],
  "km": ["បែបផែនរូបភាព", "អនុវត្តតែលើឧបករណ៍នេះ។ បិទបែបផែនធ្ងន់ៗបើចាំបាច់។", "កំណត់រូបភាពទៅលំនាំដើមវិញ", "ខ្សែកោងរលោង", "គែមកាត់ទេរ", "ឥដ្ឋ 3D នៅជិត", "ផ្លូវក្រាលថ្ម", "ភាពខុសគ្នានៃពណ៌", "ការលាយផ្ទៃដី", "ស្មៅ", "គ្រួស", "ស្លឹកឈើជ្រុះ", "ស្រមោលប៉ះ", "Normal ផ្ទៃ", "ចំណែក", "កាត់ទេរ (ម)", "ចម្ងាយ (ម)", "ទំហំក្តារថ្ម", "ដង់ស៊ីតេ", "កម្លាំង", "តម្រង Anisotropic", "កម្រិតតម្រង", "វាយនភាពរូបថត", "ចង្កៀងកក់ក្តៅនៅជិត", "ស្រមោលពន្លឺថ្ងៃនៅជិត", "ដី និងព្រៃនៅឆ្ងាយ", "វាយនភាពដើមឈើ", "ផ្ទុកអគារជាដំណាក់កាល", "ផ្ទៃតួអង្គរលោង", "បំបែកលំនាំដីដដែលៗ", "បន្ទន់លំនាំដីនៅឆ្ងាយ", "ហ្វូងមនុស្សនៅឆ្ងាយ (ទីតាំងប្រហាក់ប្រហែល)", "ដីខ្ពស់ទាបស្រាល", "កម្ពស់ខ្ពស់ទាប", "អ័ព្ទនៅឆ្ងាយ", "ចម្ងាយអ័ព្ទ", "គំរូតួអង្គមានចលនា"],
  "si": ["දෘශ්‍ය ප්‍රයෝග", "මෙම උපාංගයට පමණක් අදාළයි. අවශ්‍ය නම් බර ප්‍රයෝග අක්‍රිය කරන්න.", "දෘශ්‍ය පෙරනිමි යළි පිහිටුවන්න", "සුමට වක්‍ර", "බෙවල් කළ දාර", "අසල ත්‍රිමාණ ගඩොල්", "ගල් අතුරණ", "වර්ණ විචලනය", "බිම් මිශ්‍රණය", "තණකොළ", "බොරළු", "වැටුණු කොළ", "ස්පර්ශ සෙවණැලි", "මතුපිට නෝමල්", "ඛණ්ඩ", "බෙවල් (මී.)", "දුර (මී.)", "ගල් පුවරු ප්‍රමාණය", "ඝනත්වය", "තීව්‍රතාව", "ඇනිසොට්‍රොපික් පෙරහන", "පෙරහන් මට්ටම", "රූප වයනය", "අසල උණුසුම් පහන්", "අසල හිරු එළි සෙවණැලි", "ඈත භූමිය සහ වනාන්තර", "ගස් වයනය", "ගොඩනැගිලි ක්‍රමයෙන් පූරණය", "චරිතවල සුමට මතුපිට", "බිම් රටාවේ පුනරාවර්තනය බිඳින්න", "ඈත බිම් රටාව මෘදු කරන්න", "ඈත සෙනඟ (දළ ස්ථාන)", "මෘදු භූ උස්පහත්", "උස්පහත් උස", "ඈත මීදුම", "මීදුම් දුර", "සජීවිකරණ චරිත ආකෘතිය"],
  "hi": ["दृश्य प्रभाव", "केवल इस डिवाइस पर लागू। ज़रूरत हो तो भारी प्रभाव बंद करें।", "दृश्य डिफ़ॉल्ट पर लौटाएँ", "चिकने वक्र", "किनारों पर बेवल", "पास की 3D ईंटें", "पत्थर का फ़र्श", "रंगों में विविधता", "ज़मीन का मिश्रण", "घास", "बजरी", "गिरे पत्ते", "संपर्क-छाया", "सतह नॉर्मल", "खंड", "बेवल (मी)", "दूरी (मी)", "पटिया का आकार", "घनत्व", "तीव्रता", "एनिसोट्रोपिक फ़िल्टरिंग", "फ़िल्टरिंग स्तर", "चित्र टेक्सचर", "पास के गर्म दीप", "पास की धूप की छाया", "दूर का भू-भाग और वन", "पेड़ों के टेक्सचर", "इमारतें क्रमशः लोड करें", "पात्रों की चिकनी सतह", "ज़मीन का दोहराव तोड़ें", "दूर की ज़मीन का पैटर्न नरम करें", "दूर की भीड़ (अनुमानित स्थान)", "हल्की ऊँच-नीच", "ऊँच-नीच की ऊँचाई", "दूर का कुहासा", "कुहासे की दूरी", "एनिमेटेड पात्र मॉडल"]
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
  "my": ["မြေပုံဆက်တင် ဖွင့်နေသည်", "အခြေခံမြင်ကွင်း တည်ဆောက်နေသည်", "ပထမဘောင် ဆွဲနေသည်", "ဝင်ရောက်ရန် အသင့်", "မြင်ကွင်းအသေးစိတ် {n}/{m}", "အသေးစိတ်ပြင်ဆင်ခြင်း ခေတ္တရပ် {n}/{m}", "မြင်ကွင်းအသေးစိတ် အသင့်", "အသင့်၊ အချို့နေရာ ရိုးရှင်းသောမြင်ကွင်း", "ဖွင့်ခြင်းနှင့် စွမ်းဆောင်ရည်", "အသေးစိတ်ပြင်ဆင်ခြင်း ခေတ္တရပ်မည်", "အသေးစိတ်ပြင်ဆင်ခြင်း ဆက်လုပ်မည်", "ပထမဘောင် {s} စက္ကန့် · ပြသ {f} FPS · P95 ဘောင်ကြား {p} / MAX {x} ms · ဆွဲခေါ်ချက် {c}", "ထည့်သွင်းမှု ပြီးရန် စောင့်နေ {n}/{m}", "ပုံဆွဲချိန် စောင့်နေ {n}/{m}", "အဆောက်အအုံ {n}/{m} · ကြိုတည်ဆောက် {a} · ကက်ရှ် {b} · Worker {w} · ပင်မ thread {h}"],
  "km": ["កំពុងផ្ទុកការកំណត់ផែនទី", "កំពុងសាងសង់ទិដ្ឋភាពមូលដ្ឋាន", "កំពុងគូរស៊ុមដំបូង", "រួចរាល់ដើម្បីចូល", "ព័ត៌មានលម្អិតទិដ្ឋភាព {n}/{m}", "ការរៀបចំលម្អិតបានផ្អាក {n}/{m}", "ព័ត៌មានលម្អិតរួចរាល់", "រួចរាល់ ដោយមានរូបភាពសាមញ្ញនៅកន្លែងខ្លះ", "ការផ្ទុក និងដំណើរការ", "ផ្អាកការរៀបចំលម្អិត", "បន្តការរៀបចំលម្អិត", "ស៊ុមដំបូង {s} វិ · បញ្ជូន {f} FPS · ចន្លោះស៊ុម P95 {p} / MAX {x} ms · ការហៅគូរ {c}", "កំពុងរង់ចាំការបញ្ចូលបញ្ចប់ {n}/{m}", "កំពុងរង់ចាំលទ្ធភាពគូរ {n}/{m}", "អគារ {n}/{m} · បង្កើតជាមុន {a} · ឃ្លាំងសម្ងាត់ {b} · Worker {w} · ខ្សែដំណើរការមេ {h}"],
  "si": ["සිතියම් සැකසුම් පූරණය වෙමින්", "මූලික දර්ශනය ගොඩනඟමින්", "පළමු රාමුව අඳිමින්", "ඇතුළු වීමට සූදානම්", "දර්ශන විස්තර {n}/{m}", "විස්තර සූදානම නවතා ඇත {n}/{m}", "දර්ශන විස්තර සූදානම්", "විස්තර සූදානම්, සමහර තැන් සරල දර්ශනයෙන්", "පූරණය සහ කාර්යසාධනය", "විස්තර සූදානම නවත්වන්න", "විස්තර සූදානම දිගටම කරන්න", "පළමු රාමුව තත්. {s} · ඉදිරිපත් {f} FPS · P95 රාමු පරතරය {p} / MAX {x} ms · ඇඳීම් ඇමතුම් {c}", "ආදානය අවසන් වන තෙක් රැඳී {n}/{m}", "විදැහුම් ඉඩ සඳහා රැඳී {n}/{m}", "ගොඩනැගිලි {n}/{m} · පෙර සැකසූ {a} · හැඹිලිය {b} · Worker {w} · ප්‍රධාන නූල {h}"],
  "hi": ["मानचित्र सेटिंग लोड हो रही हैं", "मूल दृश्य बन रहा है", "पहला फ़्रेम बन रहा है", "प्रवेश के लिए तैयार", "दृश्य विवरण {n}/{m}", "विवरण की तैयारी रुकी है {n}/{m}", "दृश्य विवरण तैयार", "विवरण तैयार, कुछ जगह सरल दृश्य के साथ", "लोडिंग और प्रदर्शन", "विवरण की तैयारी रोकें", "विवरण की तैयारी जारी रखें", "पहला फ़्रेम {s} से. · सबमिट {f} FPS · P95 फ़्रेम-अंतराल {p} / MAX {x} ms · {c} ड्रॉ कॉल", "इनपुट खत्म होने की प्रतीक्षा {n}/{m}", "रेंडरिंग की गुंजाइश की प्रतीक्षा {n}/{m}", "इमारतें {n}/{m} · पहले से बनी {a} · कैश {b} · Worker {w} · मुख्य थ्रेड {h}"]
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
  "my": ["လုပ်ထုံးဖြင့် ဖန်တီးသော တိမ်", "ပြသ pixel အချိုး", "မြေပြင် Mipmap", "အနီးရှိ မီးအိမ်အရိပ်", "အလိုအလျောက်", "စက်၏ မူလ", "အပြည့်အဝ ကြည်လင်သော အသားပြင် (လက်လက်တောက်နိုင်)"],
  "km": ["ពពកបង្កើតដោយកម្មវិធី", "សមាមាត្រភីកសែលបង្ហាញ", "Mipmap ផ្ទៃដី", "ស្រមោលចង្កៀងនៅជិត", "ស្វ័យប្រវត្តិ", "តាមឧបករណ៍", "វាយនភាពគុណភាពពេញ (អាចភ្លឹបភ្លែត)"],
  "si": ["ක්‍රියාපටිපාටික වලාකුළු", "විදැහුම් පික්සල අනුපාතය", "බිම් Mipmap", "අසල පහන් සෙවණැලි", "ස්වයංක්‍රීය", "උපාංගයේ මුල් අගය", "සම්පූර්ණ විභේදන වයනය (දිලිසිය හැක)"],
  "hi": ["प्रक्रियात्मक बादल", "रेंडर पिक्सेल अनुपात", "ज़मीन का मिपमैप", "पास के दीपों की छाया", "स्वचालित", "डिवाइस के अनुसार", "पूर्ण-रिज़ॉल्यूशन टेक्सचर (झिलमिला सकता है)"]
};
const renderMetrics={
  "zh": ["rAF {r}/秒 · CPU 提交 {u} ms · {g} 个三角面", "几何 {g} · 纹理 {t} · 长任务 {l}"],
  "zh-Hant": ["rAF {r}/秒 · CPU 提交 {u} ms · {g} 個三角面", "幾何 {g} · 紋理 {t} · 長任務 {l}"],
  "en": ["rAF {r}/s · CPU submission {u} ms · {g} triangles", "Geometries {g} · textures {t} · long tasks {l}"],
  "ja": ["rAF {r}/秒 · CPU 描画送信 {u} ms · 三角形 {g}", "ジオメトリ {g} · テクスチャ {t} · 長時間タスク {l}"],
  "ko": ["rAF 초당 {r} · CPU 제출 {u} ms · 삼각형 {g}", "지오메트리 {g} · 텍스처 {t} · 긴 작업 {l}"],
  "vi": ["rAF {r}/giây · gửi lệnh CPU {u} ms · {g} tam giác", "Hình học {g} · kết cấu {t} · tác vụ dài {l}"],
  "th": ["rAF {r}/วินาที · CPU ส่งคำสั่ง {u} ms · {g} สามเหลี่ยม", "เรขาคณิต {g} · พื้นผิว {t} · งานยาว {l}"],
  "my": ["rAF {r}/စက္ကန့် · CPU ပေးပို့ {u} ms · တြိဂံ {g}", "ဂျီဩမေတြီ {g} · အသားပြင် {t} · ကြာရှည်လုပ်ငန်း {l}"],
  "km": ["rAF {r}/វិ · CPU បញ្ជូន {u} ms · ត្រីកោណ {g}", "ធរណីមាត្រ {g} · វាយនភាព {t} · កិច្ចការវែង {l}"],
  "si": ["rAF {r}/තත්. · CPU ඉදිරිපත් කිරීම {u} ms · ත්‍රිකෝණ {g}", "ජ්‍යාමිතික {g} · වයනය {t} · දිගු කාර්ය {l}"],
  "hi": ["rAF {r}/से. · CPU सबमिशन {u} ms · {g} त्रिकोण", "ज्यामिति {g} · टेक्सचर {t} · लंबे कार्य {l}"]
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
  "my": ["ထပ်ဆောင်း အသားပြင်မြေပုံ", "အကွာအဝေးအလိုက် PBR ရိုးရှင်းစေမည်", "မရှိသော အသားပြင်မြေပုံ၊ {names}", "ဂျီဩမေတြီ ဆက်တင် အသုံးချမည်"],
  "km": ["ផែនទីវាយនភាពបន្ថែម", "បង្រួម PBR តាមចម្ងាយ", "ខ្វះផែនទីវាយនភាព៖ {names}", "អនុវត្តការកំណត់ធរណីមាត្រ"],
  "si": ["අමතර වයන සිතියම්", "දුර අනුව PBR සරල කිරීම", "නැති වයන සිතියම්: {names}", "ජ්‍යාමිතික සැකසුම් යොදන්න"],
  "hi": ["अतिरिक्त टेक्सचर मैप", "दूरी के अनुसार PBR सरलीकरण", "गायब टेक्सचर मैप: {names}", "ज्यामिति सेटिंग लागू करें"]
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
  "my": ["Shader ကြိုတင်ပြုစုမည်", "ပြုစုနေသည်", "ကြိုတင်ပြုစုပြီး", "ပြုစုမှု မအောင်မြင်"],
  "km": ["ចងក្រង Shader ជាមុន", "កំពុងចងក្រង", "បានចងក្រងជាមុន", "ការចងក្រងបរាជ័យ"],
  "si": ["ෂේඩර පෙර සම්පාදනය", "සම්පාදනය වෙමින්", "පෙර සම්පාදනය කළා", "සම්පාදනය අසාර්ථකයි"],
  "hi": ["शेडर पहले से कंपाइल करें", "कंपाइल हो रहे हैं", "पहले से कंपाइल हो गए", "कंपाइल विफल"]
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
  "my": ["အကွာအဝေးအလိုက် ဇာတ်ကောင်အသေးစိတ်", "အနီးရှိ ပုံစံ ကန့်သတ်ချက် (သင်မပါ)"],
  "km": ["លម្អិតតួអង្គតាមចម្ងាយ", "ដែនកំណត់តួអង្គនៅជិត (មិនរាប់អ្នក)"],
  "si": ["දුර අනුව චරිත විස්තර", "අසල ආකෘති සීමාව (ඔබ හැර)"],
  "hi": ["दूरी के अनुसार पात्र-विवरण", "पास के मॉडल की सीमा (आपको छोड़कर)"]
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
  "my": ["အဝေးရှိ လူအုပ်ကို ဇာတ်ကောင် atlas ဖြင့် (ပိတ်၊ ရိုးရှင်းသော ပုံ)", "ပိုပေါ့"],
  "km": ["ហ្វូងមនុស្សនៅឆ្ងាយពីអាត្លាសតួអង្គ (បិទ៖ រូបសាមញ្ញ)", "ស្រាលជាង"],
  "si": ["ඈත සෙනඟ චරිත ඇට්ලසයෙන් (අක්‍රිය: සරල රූප)", "වඩා ලා"],
  "hi": ["दूर की भीड़ पात्र-एटलस से (बंद: सरल आकृतियाँ)", "हल्का"]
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
  "my": ["အဝေးရှိ ရဟန်းပုံ", "အပြည့်", "တစ်ဝက် (ဒေါင်းလုဒ် နည်း)"],
  "km": ["រូបព្រះសង្ឃនៅឆ្ងាយ", "ពេញ", "ពាក់កណ្តាល (ទាញយកតិច)"],
  "si": ["ඈත භික්ෂූන්ගේ රූපය", "සම්පූර්ණ", "අඩක් (අඩු බාගැනීම)"],
  "hi": ["दूर के भिक्षुओं का चित्र", "पूर्ण", "आधा (कम डाउनलोड)"]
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
  "my": ["ငှက်များ (အနီးတွင်သာ တွန်သံကြားရ)", "အရေအတွက်"],
  "km": ["បក្សី (ឮសំឡេងយំតែពេលនៅជិត)", "ចំនួន"],
  "si": ["කුරුල්ලන් (කිචිබිචිය ළඟදී පමණි)", "ගණන"],
  "hi": ["पक्षी (चहचहाहट केवल पास से)", "संख्या"]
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
  "my": "ကန်ထဲရှိ ကြာရွက်နှင့် ကြာပန်း",
  "km": "ស្លឹកឈូក និងផ្កាឈូកក្នុងស្រះ",
  "si": "පොකුණේ නෙළුම් කොළ සහ මල්",
  "hi": "तालाब में कमल के पत्ते और फूल"
};
for(const [lang,w] of Object.entries(lotusWords))I18N[lang].fx_lotus=w;
// 竹林精舍外围的密竹林（amzzoo/temple#511）
const bambooWords={
  zh:'竹林精舍外围的竹林',
  'zh-Hant':'竹林精舍外圍的竹林',
  en:'Bamboo forest around the Bamboo Grove',
  ja:'竹林精舎のまわりの竹林',
  ko:'죽림정사 둘레의 대숲',
  vi:'Rừng tre quanh Trúc Lâm Tinh Xá',
  th:'ป่าไผ่รอบเวฬุวัน',
  "my": "ဝေဠုဝန်ကျောင်း ပတ်လည်ရှိ ဝါးတော",
  "km": "ព្រៃឫស្សីជុំវិញវេឡុវ័ន",
  "si": "වේළුවනාරාමය වටා ඇති උණ වනය",
  "hi": "वेणुवन के चारों ओर बाँस का वन"
};
for(const [lang,w] of Object.entries(bambooWords))I18N[lang].fx_bamboo=w;

// 墙脚风化、青苔（amzzoo/temple#74）：开关和强度（strength 共用已有的词条）
const weatheringWords={
  "zh": "墙脚风化、青苔",
  "zh-Hant": "牆腳風化、青苔",
  "en": "Weathering and moss at wall bases",
  "ja": "壁の根元の風化とコケ",
  "ko": "벽 밑동의 풍화와 이끼",
  "vi": "Phong hóa và rêu ở chân tường",
  "th": "ความผุกร่อนและตะไคร่ที่โคนกำแพง",
  "my": "နံရံခြေရင်းရှိ ဟောင်းနွမ်းမှုနှင့် ရေညှိ",
  "km": "ការពុកផុយ និងស្លែនៅជើងជញ្ជាំង",
  "si": "බිත්ති පාමුල දිරාපත්වීම සහ පාසි",
  "hi": "दीवारों के निचले हिस्से पर घिसाव और काई"
};
for(const [lang,w] of Object.entries(weatheringWords))I18N[lang].fx_weathering=w;

// 远处灯火柔光（amzzoo/temple#74）：开关和强度（strength 共用已有的词条）
const lampGlowWords={
  "zh": "远处灯火柔光",
  "zh-Hant": "遠處燈火柔光",
  "en": "Soft glow of distant lamps",
  "ja": "遠くの灯火のやわらかな光",
  "ko": "먼 등불의 은은한 빛",
  "vi": "Ánh sáng dịu của đèn ở xa",
  "th": "แสงนวลของตะเกียงที่อยู่ไกล",
  "my": "အဝေးရှိ မီးအိမ်များ၏ နူးညံ့သော အလင်း",
  "km": "ពន្លឺទន់ៗនៃចង្កៀងនៅឆ្ងាយ",
  "si": "දුර ඇති පහන්වල මෘදු එළිය",
  "hi": "दूर के दीपों की कोमल रोशनी"
};
for(const [lang,w] of Object.entries(lampGlowWords))I18N[lang].fx_lampGlow=w;
// 远处灯火照明（amzzoo/temple#74）：油灯、灯台、香炉照到地面和墙壁的暖光
const lampLightWords={
  "zh": "远处灯火照明",
  "zh-Hant": "遠處燈火照明",
  "en": "Light from distant lamps",
  "ja": "遠くの灯火の照らし",
  "ko": "먼 등불의 조명",
  "vi": "Ánh sáng chiếu từ đèn ở xa",
  "th": "แสงส่องจากตะเกียงที่อยู่ไกล",
  "my": "အဝေးရှိ မီးအိမ်များ၏ အလင်းရောင်",
  "km": "ពន្លឺបំភ្លឺពីចង្កៀងនៅឆ្ងាយ",
  "si": "දුර ඇති පහන්වල ආලෝකය",
  "hi": "दूर के दीपों का प्रकाश"
};
for(const [lang,w] of Object.entries(lampLightWords))I18N[lang].fx_lampLight=w;

// 静态投影（amzzoo/temple#74）
const staticShadowWords={
  "zh": "静态投影（建筑、树的影子）",
  "zh-Hant": "靜態投影（建築、樹的影子）",
  "en": "Static shadows (buildings, trees)",
  "ja": "静的な影（建物・木）",
  "ko": "정적 그림자(건물·나무)",
  "vi": "Bóng tĩnh (nhà, cây)",
  "th": "เงาคงที่ (อาคาร ต้นไม้)",
  "my": "ငြိမ်သော အရိပ် (အဆောက်အအုံ၊ သစ်ပင်)",
  "km": "ស្រមោលថេរ (អគារ ដើមឈើ)",
  "si": "ස්ථිතික සෙවණැලි (ගොඩනැගිලි, ගස්)",
  "hi": "स्थिर छाया (भवन, पेड़)"
};
for(const [lang,w] of Object.entries(staticShadowWords))I18N[lang].fx_staticShadows=w;

// 室内遮光（amzzoo/temple#74）
const indoorShadeWords={
  "zh": "室内遮光（殿里屋顶挡太阳）",
  "zh-Hant": "室內遮光（殿裡屋頂擋太陽）",
  "en": "Indoor shade (roofs block the sun inside halls)",
  "ja": "室内の陰（殿内で屋根が日差しを遮る）",
  "ko": "실내 그늘(전각 안에서 지붕이 햇빛을 가림)",
  "vi": "Bóng trong điện (mái che nắng)",
  "th": "ร่มในอาคาร (หลังคาบังแดดในวิหาร)",
  "my": "အတွင်းအရိပ် (ခန်းမထဲတွင် အမိုးက နေရောင်ကို ကာသည်)",
  "km": "ម្លប់ក្នុងអគារ (ដំបូលបាំងថ្ងៃក្នុងវិហារ)",
  "si": "ගෘහස්ථ සෙවණ (ශාලා තුළ වහලය හිරු එළිය වළක්වයි)",
  "hi": "भीतर छाया (कक्ष में छत धूप रोकती है)"
};
for(const [lang,w] of Object.entries(indoorShadeWords))I18N[lang].fx_indoorShade=w;

// 地面多材质（amzzoo/temple#74）
const groundMixWords={
  "zh": "地面多材质（黄土、落叶、碎石、苔藓）",
  "zh-Hant": "地面多材質（黃土、落葉、碎石、苔蘚）",
  "en": "Mixed ground (earth, leaf litter, gravel, moss)",
  "ja": "地面の質感の混在（土・落ち葉・砂利・苔）",
  "ko": "지면 혼합(흙·낙엽·자갈·이끼)",
  "vi": "Mặt đất hỗn hợp (đất, lá rụng, sỏi, rêu)",
  "th": "พื้นผสม (ดิน ใบไม้ร่วง กรวด ตะไคร่)",
  "my": "ရောနှောမြေမျက်နှာပြင် (မြေ၊ သစ်ရွက်ကြွေ၊ ကျောက်စရစ်၊ ရေညှိ)",
  "km": "ដីចម្រុះ (ដី ស្លឹកឈើជ្រុះ ក្រួស ស្លែ)",
  "si": "මිශ්‍ර බිම (පස, වැටුණු කොළ, බොරළු, පාසි)",
  "hi": "मिश्रित ज़मीन (मिट्टी, पत्ते, बजरी, काई)"
};
for(const [lang,w] of Object.entries(groundMixWords))I18N[lang].fx_groundMix=w;
// 分叉树干（amzzoo/temple#74）
const branchesWords={
  "zh": "分叉树干",
  "zh-Hant": "分叉樹幹",
  "en": "Branching tree trunks",
  "ja": "枝分かれした幹",
  "ko": "갈라지는 나뭇가지",
  "vi": "Thân cây phân nhánh",
  "th": "ลำต้นแตกกิ่ง",
  "my": "အကိုင်းခွဲသော ပင်စည်",
  "km": "ដើមឈើមានមែកបែក",
  "si": "අතු බෙදෙන කඳ",
  "hi": "शाखाओं में बँटता तना"
};
for(const [lang,w] of Object.entries(branchesWords))I18N[lang].fx_branches=w;
// 新院落（temple-front#143）：院落画面、花粉、扫地和上香的新动作（distance、density 共用已有的词条）
const courtyardWords={
  zh:['院落细节（讲堂、大殿、山门、花草）','晴天飘的花粉','扫地、上香的细动作'],
  'zh-Hant':['院落細節（講堂、大殿、山門、花草）','晴天飄的花粉','掃地、上香的細動作'],
  en:['Courtyard detail (halls, gate, plants)','Drifting pollen on clear days','Detailed sweeping and incense motions'],
  ja:['境内の細部（講堂・大殿・山門・草花）','晴れた日に舞う花粉','掃除と焼香の細かな動き'],
  ko:['경내 세부 (강당, 대전, 산문, 화초)','맑은 날 떠다니는 꽃가루','쓸기와 향 올리기의 세밀한 동작'],
  vi:['Chi tiết sân chùa (giảng đường, chính điện, cổng, cây cỏ)','Phấn hoa bay khi trời trong','Động tác quét sân, dâng hương chi tiết'],
  th:['รายละเอียดลานวัด (ศาลาธรรม วิหาร ซุ้มประตู ต้นไม้ดอกไม้)','ละอองเกสรลอยในวันฟ้าใส','ท่ากวาดลานและจุดธูปแบบละเอียด'],
  my:['ကျောင်းဝင်းအသေးစိတ် (တရားဟောခန်းမ၊ ဂန္ဓကုဋီ၊ မုခ်ဦး၊ ပန်းပင်များ)','ကြည်လင်သောနေ့တွင် လွင့်နေသော ဝတ်မှုန်','တံမြက်လှည်းခြင်း၊ အမွှေးတိုင်ပူဇော်ခြင်း အသေးစိတ်လှုပ်ရှားမှု'],
  km:['លម្អិតទីធ្លាវត្ត (សាលាធម៌ ព្រះវិហារ ក្លោងទ្វារ រុក្ខជាតិ)','លម្អងផ្កាអណ្តែតនៅថ្ងៃមេឃស្រឡះ','ចលនាបោសទីធ្លា និងអុជធូបលម្អិត'],
  si:['මළු විස්තර (දේශනා ශාලා, මහ විහාරය, දොරටුව, මල් පැළ)','පැහැදිලි දිනවල පාවෙන මල් රේණු','ඇමදීමේ සහ හඳුන්කූරු පිදීමේ සියුම් චලන'],
  hi:['प्रांगण का विवरण (सभागृह, मुख्य मंदिर, द्वार, पौधे)','साफ़ मौसम में उड़ता पराग','झाड़ू और अगरबत्ती की बारीक गतियाँ'],
};
for(const [lang,w] of Object.entries(courtyardWords))[I18N[lang].fx_courtyard,I18N[lang].fx_pollen,I18N[lang].fx_ritualMotion]=w;
// 寺里的僧人（temple-front#146）：留给他们的坐垫（访客坐不了）、画面设定里的开关
const monkWords={
  zh:['这是僧人的坐垫，换一个吧','寺里的僧人（经行、打坐，不是访客）'],
  'zh-Hant':['這是僧人的坐墊，換一個吧','寺裡的僧人（經行、打坐，不是訪客）'],
  en:["This cushion is for the temple's monks — try another",'Temple monks (walking and sitting meditation; not visitors)'],
  ja:['ここは僧侶の坐蒲です。別の坐蒲へどうぞ','お寺の僧侶（経行・坐禅。参拝者ではありません）'],
  ko:['스님들의 방석이에요. 다른 방석을 골라 주세요','절의 스님 (경행·좌선, 방문객이 아님)'],
  vi:['Bồ đoàn này dành cho chư tăng, hãy chọn chỗ khác','Tăng sĩ của chùa (thiền hành, tọa thiền; không phải khách)'],
  th:['เบาะนี้สำหรับพระสงฆ์ ลองเบาะอื่นนะ','พระสงฆ์ประจำวัด (เดินจงกรม นั่งสมาธิ ไม่ใช่ผู้มาเยือน)'],
  my:['ဤထိုင်ဖျာသည် ရဟန်းများအတွက်ဖြစ်သည် — အခြားတစ်ခု ရွေးပါ','ကျောင်းနေ ရဟန်းများ (စင်္ကြံလျှောက်၊ တရားထိုင်၊ ဧည့်သည် မဟုတ်ပါ)'],
  km:['កន្ទេលនេះសម្រាប់ព្រះសង្ឃ — សូមសាកមួយផ្សេង','ព្រះសង្ឃក្នុងវត្ត (ដើរចង្ក្រម អង្គុយសមាធិ មិនមែនភ្ញៀវទេ)'],
  si:['මෙම ආසනය භික්ෂූන් වහන්සේලා සඳහා ය — වෙනත් එකක් තෝරන්න','විහාරයේ භික්ෂූන් (සක්මන්, භාවනා; අමුත්තන් නොවේ)'],
  hi:['यह आसन भिक्षुओं के लिए है — कोई दूसरा चुनें','मठ के भिक्षु (चंक्रमण, ध्यान; आगंतुक नहीं)'],
};
for(const [lang,w] of Object.entries(monkWords))[I18N[lang].monk_cushion,I18N[lang].fx_templeMonks]=w;
// 选中一位僧人时的名牌：名字、旁边的灰色小字
const monkNameWords={
  zh:["寺里的僧人","不是访客"],
  'zh-Hant':["寺裡的僧人","不是訪客"],
  en:["Temple monk","not a visitor"],
  ja:["お寺の僧侶","参拝者ではありません"],
  ko:["절의 스님","방문객이 아닙니다"],
  vi:["Tăng sĩ của chùa","không phải khách"],
  th:["พระสงฆ์ประจำวัด","ไม่ใช่ผู้มาเยือน"],
  my:["ကျောင်းနေ ရဟန်း","ဧည့်သည် မဟုတ်ပါ"],
  km:["ព្រះសង្ឃក្នុងវត្ត","មិនមែនភ្ញៀវទេ"],
  si:["විහාරයේ භික්ෂුව","අමුත්තෙක් නොවේ"],
  hi:["मठ के भिक्षु","आगंतुक नहीं"],
};
for(const [lang,w] of Object.entries(monkNameWords))[I18N[lang].monk_name,I18N[lang].monk_tag]=w;
// 向寺里的僧人鞠躬：他现在不回礼（打坐、经行、走路、做事都说得通）；他点头的那一刻（不写合掌、鞠躬、已回礼：他只点头，temple-front#146 的 7772326123）
const monkBowWords={
  zh:["僧人这时不方便回礼","僧人向你点头"],
  'zh-Hant':["僧人這時不方便回禮","僧人向你點頭"],
  en:["The monk can't return a bow just now","The monk nods to you"],
  ja:["僧侶はいま礼を返せません","僧侶があなたにうなずきました"],
  ko:["스님이 지금은 답례하실 수 없어요","스님이 당신에게 고개를 끄덕입니다"],
  vi:["Lúc này nhà sư không tiện đáp lễ","Nhà sư gật đầu với bạn"],
  th:["ตอนนี้พระท่านไม่สะดวกตอบรับ","พระท่านพยักหน้าให้คุณ"],
  my:["ရဟန်းသည် ယခု ပြန်လည်နှုတ်ဆက်ရန် အဆင်မပြေသေးပါ","ရဟန်းက သင့်အား ခေါင်းညိတ်ပြသည်"],
  km:["ព្រះសង្ឃមិនអាចតបបានទេនៅពេលនេះ","ព្រះសង្ឃងក់ក្បាលមករកអ្នក"],
  si:["භික්ෂුවට මේ මොහොතේ ප්‍රතිචාර දැක්විය නොහැක","භික්ෂුව ඔබ දෙසට හිස සලයි"],
  hi:["भिक्षु अभी उत्तर नहीं दे सकते","भिक्षु ने आपकी ओर सिर हिलाया"],
};
for(const [lang,w] of Object.entries(monkBowWords))[I18N[lang].monk_busy,I18N[lang].monk_nod]=w;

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
  "my": ["အရည်အသွေး", "စိတ်ကြိုက်", "ဘက်ထရီ ချွေတာ", "မျှတ", "အသေးစိတ်"],
  "km": ["គុណភាព", "ផ្ទាល់ខ្លួន", "សន្សំថ្ម", "មានតុល្យភាព", "លម្អិត"],
  "si": ["ගුණත්වය", "අභිරුචි", "බැටරි ඉතිරි", "සමබර", "සවිස්තර"],
  "hi": ["गुणवत्ता", "कस्टम", "बैटरी बचत", "संतुलित", "विस्तृत"]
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
// 分堂（amzzoo/temple#76 P2）：这间讲堂还没有节目、也没有外部链接（门牌和收听面板上写的）
const preparingWords={zh:'筹备中','zh-Hant':'籌備中',en:'In preparation',th:'อยู่ระหว่างเตรียมการ',vi:'Đang chuẩn bị',ja:'準備中',ko:'준비 중',my:'ပြင်ဆင်ဆဲ',km:'កំពុងរៀបចំ',si:'සූදානම් වෙමින්',hi:'तैयारी जारी है'};
for(const [lang,w] of Object.entries(preparingWords))I18N[lang].lecture_preparing=w;
const offsiteWords={zh:'站外收听','zh-Hant':'站外收聽',en:'Listen on another site',th:'ฟังที่เว็บไซต์อื่น',vi:'Nghe ở trang khác',ja:'外部サイトで聴く',ko:'외부 사이트에서 듣기',my:'အခြားဆိုက်တွင် နားထောင်ရန်',km:'ស្ដាប់នៅគេហទំព័រផ្សេង',si:'වෙනත් වෙබ් අඩවියක සවන් දෙන්න',hi:'दूसरी साइट पर सुनें'};
for(const [lang,w] of Object.entries(offsiteWords))I18N[lang].lecture_offsite=w;
// 来访统计（temple-front#158、amzzoo/temple#645）：鼠标移到「此刻 N 人」上（触屏点一下）才出来的小表。
// 维护者 2026-12-17（7804315074）：每天、每周、每月各来过几位、停留多久；每周前 3 个国家；「停留」不写中位数，2 分钟以内写到秒。
// h24 / d7 / d30：记满了的那一段；since：还没记满，从几点起；n1：只有一位时（英文分单复数，别的语言和 n 一样）
const dayWords={
  zh:{h24:'近 24 小时',d7:'近 7 天',d30:'近 30 天',since:'从 {t} 起',n:'{n} 位访客',n1:'{n} 位访客',stay:'停留 {d}',cc:'国家',note:'只数访客，不算寺里的僧人和测试。换设备或新开分页会算成另一位；数字不会即时更新。'},
  'zh-Hant':{h24:'近 24 小時',d7:'近 7 天',d30:'近 30 天',since:'從 {t} 起',n:'{n} 位訪客',n1:'{n} 位訪客',stay:'停留 {d}',cc:'國家',note:'只數訪客，不算寺裡的僧人和測試。換裝置或新開分頁會算成另一位；數字不會即時更新。'},
  en:{h24:'Last 24 h',d7:'Last 7 days',d30:'Last 30 days',since:'Since {t}',n:'{n} visitors',n1:'{n} visitor',stay:'stay {d}',cc:'Countries',note:"Counts visitors only, not the temple's monks or tests. Another device or a new tab counts as another visitor. The numbers are not updated live."},
  th:{h24:'24 ชม. ที่ผ่านมา',d7:'7 วันที่ผ่านมา',d30:'30 วันที่ผ่านมา',since:'ตั้งแต่ {t}',n:'ผู้มาเยือน {n} คน',n1:'ผู้มาเยือน {n} คน',stay:'อยู่ {d}',cc:'ประเทศ',note:'นับเฉพาะผู้มาเยือน ไม่รวมพระในวัดและการทดสอบ ใช้เครื่องอื่นหรือเปิดแท็บใหม่จะนับเป็นอีกคน ตัวเลขไม่ได้อัปเดตทันที'},
  vi:{h24:'24 giờ qua',d7:'7 ngày qua',d30:'30 ngày qua',since:'Từ {t}',n:'{n} khách',n1:'{n} khách',stay:'ở lại {d}',cc:'Quốc gia',note:'Chỉ đếm khách, không tính các sư trong chùa và lượt thử nghiệm. Dùng thiết bị khác hoặc mở thẻ mới sẽ tính là một khách khác. Số liệu không cập nhật tức thời.'},
  ja:{h24:'直近24時間',d7:'直近7日',d30:'直近30日',since:'{t} から',n:'参拝者 {n} 人',n1:'参拝者 {n} 人',stay:'滞在 {d}',cc:'国',note:'数えるのは参拝者だけで、寺の僧やテストは含みません。別の端末や新しいタブは別の人として数えます。数字はリアルタイムには更新されません。'},
  ko:{h24:'최근 24시간',d7:'최근 7일',d30:'최근 30일',since:'{t}부터',n:'방문객 {n}명',n1:'방문객 {n}명',stay:'머문 시간 {d}',cc:'국가',note:'방문객만 셉니다. 절의 스님과 테스트는 세지 않습니다. 다른 기기나 새 탭은 다른 사람으로 셉니다. 숫자는 실시간으로 바뀌지 않습니다.'},
  my:{h24:'ပြီးခဲ့သော 24 နာရီ',d7:'ပြီးခဲ့သော 7 ရက်',d30:'ပြီးခဲ့သော 30 ရက်',since:'{t} မှစ၍',n:'ဧည့်သည် {n} ဦး',n1:'ဧည့်သည် {n} ဦး',stay:'နေထိုင်ချိန် {d}',cc:'နိုင်ငံ',note:'ဧည့်သည်များကိုသာ ရေတွက်သည်။ ကျောင်းရှိ ရဟန်းများနှင့် စမ်းသပ်မှုများ မပါဝင်ပါ။ အခြားစက် သို့မဟုတ် တဘ်အသစ်ကို နောက်တစ်ဦးအဖြစ် ရေတွက်သည်။ ဂဏန်းများသည် ချက်ချင်း မပြောင်းပါ။'},
  km:{h24:'24 ម៉ោងចុងក្រោយ',d7:'7 ថ្ងៃចុងក្រោយ',d30:'30 ថ្ងៃចុងក្រោយ',since:'ចាប់ពី {t}',n:'ភ្ញៀវ {n} នាក់',n1:'ភ្ញៀវ {n} នាក់',stay:'ស្នាក់នៅ {d}',cc:'ប្រទេស',note:'រាប់តែភ្ញៀវ មិនរាប់ព្រះសង្ឃក្នុងវត្ត និងការសាកល្បងទេ។ ឧបករណ៍ផ្សេង ឬផ្ទាំងថ្មី រាប់ជាភ្ញៀវម្នាក់ទៀត។ លេខមិនធ្វើបច្ចុប្បន្នភាពភ្លាមៗទេ។'},
  si:{h24:'පසුගිය පැය 24',d7:'පසුගිය දින 7',d30:'පසුගිය දින 30',since:'{t} සිට',n:'අමුත්තන් {n}',n1:'අමුත්තන් {n}',stay:'රැඳී සිටීම {d}',cc:'රටවල්',note:'ගණන් ගන්නේ අමුත්තන් පමණි; විහාරයේ භික්ෂූන් සහ පරීක්ෂණ ඇතුළත් නැත. වෙනත් උපාංගයක් හෝ නව ටැබයක් තවත් අමුත්තෙකු ලෙස ගණන් ගැනේ. සංඛ්‍යා එසැණින් යාවත්කාලීන නොවේ.'},
  hi:{h24:'पिछले 24 घंटे',d7:'पिछले 7 दिन',d30:'पिछले 30 दिन',since:'{t} से',n:'{n} आगंतुक',n1:'{n} आगंतुक',stay:'ठहराव {d}',cc:'देश',note:'केवल आगंतुक गिने जाते हैं; मंदिर के भिक्षु और परीक्षण शामिल नहीं। दूसरा उपकरण या नया टैब अलग आगंतुक गिना जाता है। संख्याएँ तुरंत अपडेट नहीं होतीं।'},
};
for(const [lang,w] of Object.entries(dayWords))for(const [k,v] of Object.entries(w))I18N[lang]['day_'+k]=v;

// 停留多久：不到 2 分钟写到秒（「1 分钟 5 秒钟」），2 分钟以上不写秒，一个半小时以上写小时（一位小数）。不到一秒是 ''（第一位访客刚进来，还说不上）
export function stayText(lang, ms) {
  if (!(ms >= 1000)) return '';
  const loc = I18N[lang]._html + '-u-nu-latn', s = Math.round(ms / 1000);
  const f = (unit, v, dp = 0) => new Intl.NumberFormat(loc, { style: 'unit', unit, unitDisplay: 'long', maximumFractionDigits: dp }).format(v);
  const d = s < 60 ? f('second', s) : s < 120 ? [f('minute', 1), s > 60 && f('second', s - 60)].filter(Boolean).join(' ') : s < 5400 ? f('minute', Math.round(s / 60)) : f('hour', s / 3600, 1);
  return lang.startsWith('zh') ? d.replace(/(\d)(?=\p{Script=Han})/gu, '$1 ') : d; // 中文：数字和字之间空一格，和别处一样（各浏览器给的不一致）
}

// 服务器给的 day / week / month {n, med, since}（week 另有 cc：[[国家代码, 几位], …]）→ 小表的行；now 是服务器此刻的时间（毫秒）。
//   一段：{ span: '近 7 天' 或 '从 12/16 22:15 起', n: '80 位访客', stay: '停留 3 分钟' 或 '' }；国家：{ span: '国家', cc: '中国 12 · 新加坡 5 · 美国 3' }
// 没有的段（旧的服务器、演示模式）、还没有人来过的段都不写，不写 0。记录比这一段短（since 晚于这段的开头，留一分钟的误差）就写「从几点起」；
// 和上一行从同一刻起的段是同一批人，不重复写（刚开始记录的头一天，三段都是从同一刻起）。国家跟在近 7 天那一行后面，最多 3 个，查不到的（ZZ）不排。
// 数字一律用 0–9，和在寺人数一样
const SPANS = [['day', 'h24', 86_400_000], ['week', 'd7', 7 * 86_400_000], ['month', 'd30', 30 * 86_400_000]];
export function dayRows(lang, st, now) {
  const tr = translator(lang), loc = I18N[lang]._html + '-u-nu-latn', rows = [];
  let last = null;
  for (const [key, label, len] of SPANS) {
    const x = st?.[key];
    if (!x || !(x.n > 0) || !Number.isFinite(x.since)) continue;
    const full = x.since - (now - len) <= 60_000, same = last !== null && Math.abs(x.since - last) <= 60_000;
    if (!(same && !full)) {
      const n = x.n.toLocaleString(loc), one = new Intl.PluralRules(loc).select(x.n) === 'one';
      rows.push({ span: full ? tr('day_' + label) : tr('day_since', { t: new Intl.DateTimeFormat(loc, { month: 'numeric', day: 'numeric', hour: 'numeric', minute: '2-digit' }).format(x.since) }),
        n: tr(one ? 'day_n1' : 'day_n', { n }), stay: stayText(lang, x.med) && tr('day_stay', { d: stayText(lang, x.med) }) });
    }
    last = x.since;
    const cc = key === 'week' && ccText(loc, x.cc);
    if (cc) rows.push({ span: tr('day_cc'), cc });
  }
  return rows;
}
// 小表在窄屏上只在词和词之间折行（配 index.html 的 word-break:keep-all；线上 360px 曾把「秒钟」折成「秒」「钟」）：
// 数字和后面的单位粘在一起（「18 秒钟」「1,238 位访客」；后面是数字就不粘，日期和时刻之间照样能折）；国家那行反过来，数字和前面的国名粘在一起（「新加坡 4,100」）
export const glueNumbers = (s, cc = false) => cc ? s.replace(/ (?=\d)/g, '\u00a0') : s.replace(/(\d) (?=\D)/g, '$1\u00a0');
function ccText(loc, cc) {
  if (!Array.isArray(cc)) return '';
  let names = null;
  try { names = new Intl.DisplayNames(loc, { type: 'region' }); } catch { /* 很旧的浏览器：照代码写 */ }
  const name = (c) => { try { return names?.of(c) || c; } catch { return c; } };
  return cc.filter((x) => Array.isArray(x) && /^[A-Z]{2}$/.test(x[0]) && x[0] !== 'ZZ' && x[1] > 0).sort((a, b) => b[1] - a[1]).slice(0, 3)
    .map(([c, n]) => `${name(c)} ${n.toLocaleString(loc)}`).join(' · ');
}
