import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import * as THREE from '../public/vendor/three.module.min.js';
import { createEnvironment, sceneHour, DAWN, DUSK, environmentAt, formatHour, WEATHER_TYPES, mistAt, MIST_OFF, MIST_AMOUNT, DISTANT_MIST } from '../public/scene3d/environment.js';
import { normalizeEffects } from '../public/scene3d/effects-config.js';
import { skyAt, mix } from '../public/scene3d/sky.js';
import { createRain } from '../public/scene3d/weather.js';
import { buildWorld } from '../shared/world.js';

test('环境预览冻结展示时间，恢复实时后读取当前时钟，不改真实时钟', () => {
  let clock = new Date(2026, 10, 26, 9, 30);
  const env = createEnvironment({ now: () => clock });
  const realNow = Date.now;
  assert.equal(env.hour(), 9.5); assert.equal(env.previewing, false);
  env.setHour('18'); env.setWeather('rain');
  clock = new Date(2026, 10, 26, 10, 15);
  assert.equal(env.hour(), 18); assert.equal(env.weather, 'rain');
  env.reset();
  assert.equal(env.hour(), 10.25); assert.equal(env.weather, 'clear');
  assert.equal(env.previewing, false); assert.equal(Date.now, realNow);
});

test('预览参数处理零点、午夜、无效 URL 和只预览天气', () => {
  const env = createEnvironment({ initialHour: '0', initialWeather: 'fog' });
  assert.equal(env.hour(), 0); assert.equal(env.manualTime, true);
  env.setHour(24); assert.equal(env.hour(), 0);
  env.setHour('not-a-time'); assert.equal(env.hour(), 0);
  assert.equal(createEnvironment({ initialHour: 'invalid' }).manualTime, false);
  assert.equal(createEnvironment({ initialHour: '' }).manualTime, false);
  assert.equal(createEnvironment({ initialWeather: 'rain' }).previewing, true);
  assert.equal(createEnvironment({ initialWeather: 'invalid' }).previewing, false);
  assert.equal(formatHour(6.5), '06:30'); assert.equal(formatHour(24), '00:00');
});

test('天气保留日夜与灯笼变化，阴雨减弱直射光，雾缩短能见度', () => {
  const lum = (c) => ((c >> 16) & 255) + ((c >> 8) & 255) + (c & 255);
  for (const weather of WEATHER_TYPES) {
    const noon = environmentAt(12.5, weather), night = environmentAt(0, weather);
    assert.ok(lum(noon.sky) > lum(night.sky) * 2, weather);
    assert.equal(noon.glow, 0); assert.equal(night.glow, 1);
    for (let h = 0; h <= 24; h += 0.25) {
      const k = environmentAt(h, weather);
      for (const value of Object.values(k)) assert.ok(Number.isFinite(value), `${weather}/${h}`);
      assert.ok(k.fogNear < k.fogFar);
    }
  }
  const clear = environmentAt(12.5), overcast = environmentAt(12.5, 'overcast');
  assert.deepEqual([clear.fogNear, clear.fogFar], [65, 260]);
  assert.deepEqual([overcast.fogNear, overcast.fogFar], [65, 260]);
  assert.equal(clear.sky, skyAt(12.5).sky);
  assert.ok(overcast.sunI < clear.sunI);
  assert.equal(overcast.rainOpacity, 0);
  assert.ok(environmentAt(12.5, 'rain').rainOpacity > 0);
  assert.ok(environmentAt(12.5, 'fog').fogFar < clear.fogFar);
  assert.deepEqual(environmentAt(0, 'invalid'), environmentAt(0));
});

test('雨使用一个可复用网格；非雨天不更新缓冲；低功耗减少雨线并可释放资源', () => {
  const scene = new THREE.Scene(), rain = createRain(scene), small = createRain(scene, true);
  const geometry = rain.mesh.geometry, attr = geometry.attributes.position;
  assert.ok(small.count < rain.count); assert.equal(rain.mesh.visible, false);
  rain.update(1000, { x: 7, z: 9 }, 0.4);
  assert.equal(rain.mesh.visible, true); assert.equal(rain.mesh.position.x, 7);
  assert.equal(attr.count, rain.count * 2);
  for (const v of attr.array) assert.ok(Number.isFinite(v));
  const version = attr.version;
  rain.update(2000, { x: 7, z: 9 }, 0);
  assert.equal(rain.mesh.visible, false); assert.equal(attr.version, version);
  rain.update(3000, { x: 8, z: 10 }, 0.3);
  assert.equal(rain.mesh.geometry, geometry); assert.equal(geometry.attributes.position, attr);
  let disposed = 0;
  geometry.addEventListener('dispose', () => disposed++);
  rain.mesh.material.addEventListener('dispose', () => disposed++);
  rain.dispose(); small.dispose();
  assert.equal(disposed, 2); assert.equal(scene.children.length, 0);
});

test('晴天从山门看得清大殿：新院落只拉近雾的起点，远端照淡雾档位，雾不过半（amzzoo/temple#638）', () => {
  const src = readFileSync(new URL('../public/scene3d/index.js', import.meta.url), 'utf8');
  assert.equal(src.match(/fog\.far\s*[-+*]?=(?!=)/g), null, '雾的远端只由 mistAt 决定');
  const near = Number(src.match(/fog\.near\+=\((\d+)-/)[1]), far = mistAt(environmentAt(12, 'clear'), 'clear', normalizeEffects(null).mist, MIST_AMOUNT)[1];
  const w = buildWorld(), d = w.spawn.z - w.regions.hall.door.z + 9; // 镜头在人后面约 9 米
  assert.ok((d - near) / (far - near) < 0.5, `雾 ${(d - near) / (far - near)}`);
});

test('远处淡雾的档位（#74）：默认和原来一样；晴天、阴天乘上倍数；关掉几乎没有雾；雨、雾天气照旧', () => {
  const d = normalizeEffects(null).mist;
  assert.deepEqual(d, { on: true, range: 1 });
  const clear = environmentAt(12, 'clear'), rain = environmentAt(12, 'rain'), fog = environmentAt(12, 'fog'), over = environmentAt(12, 'overcast');
  assert.deepEqual(mistAt(clear, 'clear', d), [...DISTANT_MIST], '默认 = 原来的 65–260 m');
  assert.deepEqual(mistAt(clear, 'clear', { on: true, range: 2 }), [130, 520]);
  assert.deepEqual(mistAt(over, 'overcast', { on: true, range: 0.5 }), [over.fogNear * 0.5, over.fogFar * 0.5]);
  assert.deepEqual(mistAt(clear, 'clear', { on: false, range: 1 }), [...MIST_OFF]);
  assert.equal(normalizeEffects({ mist: { range: 0.25 } }).mist.range, 0.25, '浓雾（原型 18–120 m）选得到（#74）');
  assert.equal(normalizeEffects({ mist: { range: 0.1 } }).mist.range, 0.25);
  for (const o of [{ on: false, range: 1 }, { on: true, range: 2 }]) {
    assert.deepEqual(mistAt(rain, 'rain', o), [rain.fogNear, rain.fogFar], '雨天照旧');
    assert.deepEqual(mistAt(fog, 'fog', o), [fog.fogNear, fog.fogFar], '雾天照旧');
  }
  assert.ok(MIST_OFF[1] > 2 * DISTANT_MIST[1], '关掉比调到最远还远');
  // 后台 scene.mist（temple-front#146）：大家一起的浓淡，乘在访客自己的远近上；0 = 没有雾
  const far = (amount, o = d, w = clear, name = 'clear') => mistAt(w, name, o, amount)[1];
  assert.ok(MIST_AMOUNT > 1 && far(MIST_AMOUNT) < DISTANT_MIST[1], '默认比原来浓一点点');
  assert.equal(far(2), 130); assert.equal(far(2, { on: true, range: 2 }), 260);
  assert.deepEqual(mistAt(clear, 'clear', d, 0), [...MIST_OFF]); assert.ok(far(0.001) <= MIST_OFF[1], '再淡也不超过关掉那样');
  assert.equal(far(3, d, rain, 'rain'), rain.fogFar, '雨天照旧');
  assert.deepEqual(normalizeEffects({ mist: { on: true, range: 9 } }).mist, { on: true, range: 2 });
});


test('夜间环境补光不改变原有天气昼夜色调与雨量曲线', () => {
  const anchors = [[0,.55],[4.5,.6],[5.75,.9],[6.75,1.2],[9,1.6],[12.5,1.75],[16,1.55],[17.75,1.15],[18.75,.8],[20,.6],[24,.55]];
  for(let j=0;j<1440;j++){
    const h=j/60, i=anchors.findIndex(([t])=>t>h)-1;
    const [t,a]=anchors[i], [u,b]=anchors[i+1];
    const day=(a+(b-a)*(h-t)/(u-t)-.55)/1.2;
    const k=skyAt(h);
    assert.ok(Math.abs(k.weatherDay-day)<1e-12);
    for(const w of ['rain','fog','overcast']){
      const v=environmentAt(h,w), gray=mix(0x111926,w==='fog'?0xb4bec4:0x83929e,day);
      for(const [actual,expected] of [[v.sky,mix(k.sky,gray,.8)],[v.fog,mix(k.fog,gray,.9)]]){
        for(const shift of [0,8,16])assert.ok(Math.abs(((actual>>shift)&255)-((expected>>shift)&255))<=1);
      }
      assert.ok(Math.abs(v.rainOpacity-(w==='rain'?.15+day*.3:0))<1e-12);
    }
  }
  assert.equal(skyAt(0).weatherDay,0);
  assert.equal(skyAt(12.5).weatherDay,1);
});

test('夜晚很快过完（#146）：白天照当地时间；当地的长夜 = 5 分钟的夜 + 一个白天 + 5 分钟的夜，两头接得上', () => {
  const MIN = 1 / 60, isNight = (h) => h < DAWN || h > DUSK;
  for (let h = DAWN; h <= DUSK; h += 0.25) assert.equal(sceneHour(h, 5), h);
  for (const minutes of [1, 5, 30, 200]) {
    let night = 0, prev = sceneHour(0, minutes); const step = 1 / 3600;
    const fastest = Math.max(11 / (minutes / 60), 13 / (11 - minutes / 30)) * step * 1.01; // 夜里最快，白天最多这么快
    for (let i = 1; i <= 86400; i++) {
      const local = (i * step) % 24, h = sceneHour(local, minutes), d = (h - prev + 24) % 24;
      assert.ok(h >= 0 && h < 24, `${local} → ${h}`);
      assert.ok(d <= Math.max(fastest, step * 1.01), `${minutes} 分钟：${local} 点跳了 ${d} 小时`); // 只往前走、不跳
      if (isNight(h)) night++; prev = h;
    }
    assert.ok(Math.abs(night / 60 - minutes * 2) < 0.2, `${minutes} 分钟的夜，一天两次：量到 ${night / 60}`);
  }
  assert.ok(Math.abs(sceneHour(DUSK + 2.5 * MIN, 5) - 0.25) < 1e-6, '天黑后两分半是半夜');
  assert.ok(!isNight(sceneHour(20, 5)) && !isNight(sceneHour(0, 5)), '晚上八点、半夜来的人看到白天');
});

test('夜晚几分钟（#146）：0 或坏掉的值照当地时间；长到放不下两个夜（330 分钟起）就不缩短；手动预览时辰不受影响；后台改了马上换', () => {
  for (const bad of [0, -3, NaN, undefined, null, '5分钟']) assert.equal(sceneHour(22, bad), 22);
  for (const long of [330, 660, 9999, Infinity]) assert.equal(sceneHour(22, long), 22);
  assert.notEqual(sceneHour(22, 300), 22);
  let minutes = 5; const env = createEnvironment({ now: () => new Date(2026, 11, 16, 23, 0), nightMinutes: () => minutes });
  assert.notEqual(env.hour(), 23); minutes = 0; assert.equal(env.hour(), 23);
  minutes = 5; env.setHour(22); assert.equal(env.hour(), 22, '预览夜间看得到夜间');
});
