import { test } from 'node:test';
import assert from 'node:assert/strict';
import { I18N, personName } from '../public/i18n.js';
import { NAME_ADJ, NAME_NOUN } from '../shared/rules.js';

const ph = (s) => (typeof s === 'string' ? (s.match(/\{[a-z]+\}/g) || []).sort().join(',') : 'array:' + s.length);

test('每种语言的词条与简体中文一致，占位符一致', () => {
  const base = I18N.zh;
  for (const [lang, dict] of Object.entries(I18N)) {
    for (const k of Object.keys(base)) {
      assert.ok(k in dict, `${lang} 缺少 ${k}`);
      if (k === 'sc') continue; // 时辰格式：中日用地支，其他语言只用时段
      assert.equal(ph(dict[k]), ph(base[k]), `${lang}.${k} 的占位符不一致`);
    }
    for (const k of Object.keys(dict)) assert.ok(k in base, `${lang} 多了 ${k}`);
    assert.equal(dict.parts.length, 9, `${lang}.parts 要有 9 个时段`);
    assert.match(dict.sc, /\{d\}/, `${lang}.sc 要包含 {d}`);
  }
});

test('名字表：每种语言的形容词、名词数量和规则一致；组合出来的名字都不重复', () => {
  for (const [lang, dict] of Object.entries(I18N)) {
    assert.equal(dict.name_adj.length, NAME_ADJ, `${lang}.name_adj`);
    assert.equal(dict.name_noun.length, NAME_NOUN, `${lang}.name_noun`);
    assert.match(dict.name_fmt, /\{a\}/); assert.match(dict.name_fmt, /\{b\}/);
    const all = new Set();
    for (let n = 0; n < NAME_ADJ * NAME_NOUN; n++) all.add(personName(lang, n));
    assert.equal(all.size, NAME_ADJ * NAME_NOUN, `${lang} 有重复的名字`);
    for (const w of [...dict.name_adj, ...dict.name_noun]) assert.ok(w.trim() && w === w.trim(), `${lang}: "${w}"`);
  }
});

// 真实的佛、菩萨、祖师、历史人物的名号（以及常见的别称）。法名不能和这些相同，也不能是它们的一部分。
// 简体、繁体、日文写法、韩文读音各列一份。清单不求完整，维护者看到漏了就加。
const REAL_NAMES = [
  // 简体
  '释迦', '释尊', '佛陀', '如来', '观音', '观世音', '观自在', '文殊', '普贤', '地藏', '弥勒', '药师', '弥陀', '阿弥陀', '势至', '韦驮',
  '燃灯', '定光', '妙音', '妙善', '迦叶', '阿难', '目连', '舍利', '玄奘', '唐僧', '悟空', '达摩', '鉴真', '鸠摩', '法显', '义净',
  '慧能', '惠能', '神秀', '慧可', '僧璨', '道信', '弘忍', '怀让', '道一', '马祖', '百丈', '黄檗', '临济', '云门', '赵州', '德山',
  '洞山', '曹山', '沩山', '仰山', '慧远', '道安', '智顗', '智者', '寒山', '拾得', '济公', '弘一', '虚云', '印光', '太虚', '憨山',
  '莲池', '藕益', '蕅益', '紫柏', '星云', '圣严', '证严', '净空', '空海', '最澄', '法然', '亲鸾', '日莲', '道元', '荣西', '一休',
  '良宽', '白隐', '元晓', '义湘', '知讷', '圆测',
  // 繁体
  '釋迦', '釋尊', '觀音', '觀世音', '觀自在', '文殊', '普賢', '彌勒', '藥師', '彌陀', '阿彌陀', '勢至', '韋馱', '燃燈', '迦葉', '目連',
  '達摩', '鑑真', '鳩摩', '法顯', '義淨', '懷讓', '馬祖', '雲門', '趙州', '溈山', '濟公', '虛雲', '蓮池', '星雲', '聖嚴', '證嚴',
  '淨空', '親鸞', '日蓮', '榮西', '良寬', '白隱', '元曉', '知訥', '圓測',
  // 日文写法
  '釈迦', '釈尊', '観音', '観世音', '弥勒', '薬師', '達磨', '鑑真', '親鸞', '日蓮', '栄西', '良寛', '白隠', '円測',
  // 韩文读音
  '석가', '석존', '관음', '관세음', '문수', '보현', '지장', '미륵', '약사', '아미타', '달마', '혜능', '원효', '의상', '지눌', '원측',
  '경허', '성철', '법정', '서산', '사명', '휴정', '만해', '도선', '진표', '자장', '혜초', '의천', '현장', '혜원', '도안', '홍일',
  // #73 放大名字表时查到的（新罗圆光、日本凝然、近代镜峰、雪峰义存、关羽、元均）
  '圆光', '圓光', '凝然', '镜峰', '鏡峰', '雪峰', '关羽', '關羽', '원광', '경봉', '설봉', '관우', '원균',
];

// 读起来是不好的常用词、或者会让人误会的名字（法名不能等于这些）。韩文按读音列，中日按字列。看到再加。
const BAD_NAMES = [
  // 寺名本身：访客可能以为是寺里的身份
  '静山', '靜山',
  // 韩文：读起来是常用词（括号是汉字）
  '오명', // 汚名：污名
  '유산', // 流産 / 遺産：流产、遗产
  '소주', // 燒酒：烧酒
  '소심', // 小心：胆小、小气
  '연연', // 戀戀：放不下、执着
  '오산', // 誤算：算错
  '소행', // 所行：多半指坏事
  '오심', // 誤審：误判
  '정조', // 貞操：贞操；也是朝鲜正祖
  '적화', // 赤化：赤化（政治意味）
  '징계', // 懲戒：惩戒
  '요행', // 僥倖：侥幸
  '지진', // 地震
  '홍등', // 紅燈：红灯区
  '정자', // 精子
  '관계', // 關係：关系
  '무명', // 無明 / 無名
  '자조', // 自嘲
  '초조', // 焦燥：焦躁
  '적조', // 赤潮
  '징조', // 徵兆：征兆
  '연봉', // 年俸：年薪
  '요청', // 要請：请求
  '각각', // 各各
  // #73 放大名字表时查到的韩文读音
  '청주', // 淸酒：清酒（和烧酒一样是酒）
  '영정', // 影幀：遗像
  '유암', // 乳癌：乳腺癌
  '항암', // 抗癌
  '상여', // 喪輿：灵柩车
  '낭심', // 囊心：阴囊
  '종정', // 宗正：宗团最高领袖的称号
  '승하', // 昇遐：君王驾崩
  '문신', // 文身：刺青
  '요도', // 尿道
  '요로', // 尿路
  '묘석', // 墓石：墓碑
  '수태', // 受胎：受孕
  '화형', // 火刑
  '수해', // 水害：水灾
  '경련', // 痙攣：抽筋
  '원성', // 怨聲：怨言
  '요구', // 要求（和 요청 一样是常用词）
  '수저', // 汤匙筷子
  '선악', // 善惡
  '묘지', // 墓地
  '정욕', // 情慾
  '수간', // 獸姦
  '민주', // 民主
  '아주', // 很（副词）
  '단명', // 短命
  '한심', // 寒心：没出息
  '낙심', // 落心：灰心
];

test('法名（中文简繁、日文、韩文）：两个字，所有编号都不重复，不是真实佛菩萨或历史人物的名号，也不是不好的常用词', () => {
  for (const lang of ['zh', 'zh-Hant', 'ja', 'ko']) {
    const seen = new Set();
    for (let n = 0; n < NAME_ADJ * NAME_NOUN; n++) {
      const name = personName(lang, n);
      assert.equal([...name].length, 2, `${lang} #${n} "${name}" 不是两个字`);
      assert.ok(!seen.has(name), `${lang} #${n} "${name}" 重复`);
      seen.add(name);
      for (const real of REAL_NAMES) assert.ok(!name.includes(real) && !real.includes(name), `${lang} #${n} "${name}" 撞上真实名号「${real}」`);
      assert.ok(!BAD_NAMES.includes(name), `${lang} #${n} "${name}" 读起来是不好的词或会让人误会`);
    }
  }
});

test('文案里没有可执行的 HTML（只允许 <br>）', () => {
  for (const [lang, dict] of Object.entries(I18N)) {
    for (const [k, v] of Object.entries(dict)) {
      if (typeof v !== 'string') continue;
      assert.equal(v.replace(/<br>/g, '').includes('<'), false, `${lang}.${k}`);
    }
  }
});

test('画面效果词条和开关对得上（#142 评审：建筑渐进载入、人物曲面平滑曾经互换）', () => {
  const expect = {
    zh: { monkSmooth: '人物曲面平滑', geometryStream: '建筑渐进加载', treeCards: '树木贴图' },
    en: { monkSmooth: 'Smooth character surfaces', geometryStream: 'Progressive buildings', treeCards: 'Tree textures' },
  };
  for (const [lang, words] of Object.entries(expect))
    for (const [key, text] of Object.entries(words)) assert.equal(I18N[lang]['fx_' + key], text, `${lang} fx_${key}`);
  // 每种语言的效果词条数和 zh 一样，没有错位
  const n = Object.keys(I18N.zh).filter(k => k.startsWith('fx_')).length;
  for (const lang of Object.keys(I18N)) assert.equal(Object.keys(I18N[lang]).filter(k => k.startsWith('fx_') && I18N[lang][k] !== undefined).length, n, lang);
});

// #91：缅甸文、高棉文、僧伽罗文、印地文。英文是对照的基准。
const SCRIPTS = { my: /[က-႟]/, km: /[ក-៿]/, si: /[඀-෿]/, hi: /[ऀ-ॿ]/ };

test('每种语言的词条与英文完全一致，占位符一致（#91）', () => {
  const base = I18N.en;
  for (const [lang, dict] of Object.entries(I18N)) {
    assert.deepEqual(Object.keys(dict).sort(), Object.keys(base).sort(), `${lang} 的词条和英文不一样`);
    for (const k of Object.keys(base)) if (k !== 'sc') assert.equal(ph(dict[k]), ph(base[k]), `${lang}.${k} 的占位符不一致`);
  }
});

test('新加的四种语言都翻译了，用自己的文字；语言名和 lang 属性不重复（#91）', () => {
  const same = new Set(['plaque', 'sc', 'name_fmt']);
  for (const [lang, re] of Object.entries(SCRIPTS)) {
    const dict = I18N[lang];
    assert.ok(dict, `缺少 ${lang}`);
    assert.equal(dict._html, lang);
    for (const [k, v] of Object.entries(dict)) {
      if (k.startsWith('test_') || same.has(k)) continue; // test_* 只有中英文，其余回落英文
      assert.notDeepEqual(v, I18N.en[k], `${lang}.${k} 还是英文`);
    }
    for (const k of ['_n', 'name', 'enter', 'a_incense', 'a_bell', 'a_worship', 'a_lamp', 'a_sit', 'a_gassho', 'a_muyu', 'bow_pop'])
      assert.match(dict[k], re, `${lang}.${k} 不是这种语言的文字`);
    for (const w of [...dict.name_adj, ...dict.name_noun, ...dict.parts]) assert.match(w, re, `${lang}: "${w}"`);
  }
  const names = Object.values(I18N).map((d) => d._n), htmls = Object.values(I18N).map((d) => d._html);
  assert.equal(new Set(names).size, names.length, '语言名重复');
  assert.equal(new Set(htmls).size, htmls.length, 'lang 属性重复');
});

test('浏览器语言 my-MM、km-KH、si-LK、hi-IN 自动选对语言（#91）', async () => {
  const { detectLang } = await import('../public/i18n.js');
  const had = Object.getOwnPropertyDescriptor(globalThis, 'navigator'), hadLoc = Object.getOwnPropertyDescriptor(globalThis, 'location');
  Object.defineProperty(globalThis, 'location', { value: { search: '' }, configurable: true, writable: true });
  try {
    for (const [tag, want] of [['my-MM', 'my'], ['km-KH', 'km'], ['si-LK', 'si'], ['hi-IN', 'hi'], ['hi', 'hi']]) {
      Object.defineProperty(globalThis, 'navigator', { value: { languages: [tag], language: tag }, configurable: true });
      assert.equal(detectLang(), want, tag);
    }
    globalThis.location.search = '?lang=km';
    assert.equal(detectLang(), 'km');
  } finally {
    if (had) Object.defineProperty(globalThis, 'navigator', had); else delete globalThis.navigator;
    if (hadLoc) Object.defineProperty(globalThis, 'location', hadLoc); else delete globalThis.location;
  }
});
