export const PHOTO_MAPS = {
  brick: ['color', 'normal', 'rough'],
  ground: ['color', 'normal', 'rough'],
  stone: ['color', 'normal', 'rough', 'ao'],
  paving: ['color', 'normal', 'rough', 'ao'],
  wood: ['color', 'normal', 'rough'],
};

export const photoFile = (kind, map) => `textures/${kind}-${map}.webp`; // 相对网站根目录（服务器的路由用）
export const photoPath = (kind, map) => new URL('../' + photoFile(kind, map), import.meta.url).href; // 相对这个模块（#301）：网站根目录和 GitHub Pages 的子路径都对
export const PHOTO_COUNT=Object.values(PHOTO_MAPS).reduce((sum,channels)=>sum+channels.length,0);

// Each image is shared by every mesh using this material. A late download
// belongs to the mode that started it and is released if the mode changed.
export function createPhotoTextures(load, refresh, report=()=>{}) {
  const maps = new Map();
  // 已经载好、可是同一组还没到齐的贴图（还不在 maps 里）：关掉的时候要「当场」放掉。
  // 等那一组到齐再放的话，画面可能已经整个拆掉了（#414 换地图，renderer.dispose 以后再 dispose 贴图找不到 GPU 上那份，就漏了）
  const arrived = new Set(), released = new WeakSet(); // released：关掉时已经当场放掉的，之后那一组到齐时不再放第二次
  let enabled = false, generation = 0;
  function setEnabled(next) {
    if (next === enabled) return;
    enabled = next;
    const started = ++generation;
    let done=0,failed=0;
    const missing=[];
    report({done,failed});
    if (!enabled) {
      for (const material of maps.values()) {
        for (const texture of Object.values(material)) texture.dispose();
      }
      maps.clear();
      for (const texture of arrived) { released.add(texture); texture.dispose(); }
      arrived.clear();
      return;
    }
    for (const [kind, channels] of Object.entries(PHOTO_MAPS)) {
      Promise.allSettled(channels.map(channel =>
        Promise.resolve().then(() => load(photoPath(kind, channel), channel, kind))
          .then(texture => { if (started === generation) arrived.add(texture); return texture; })
      )).then(results => {
        for (const result of results) if (result.status === 'fulfilled') arrived.delete(result.value);
        const material = {};
        results.forEach((result, i) => {
          if (result.status !== 'fulfilled') {
            if(started===generation)missing.push(photoPath(kind,channels[i]).split('/').at(-1));
            return;
          }
          if (started === generation) material[channels[i]] = result.value;
          else if (!released.has(result.value)) result.value.dispose();
        });
        if (started !== generation) return;
        maps.set(kind, material);
        done+=results.length;
        failed+=results.length-Object.keys(material).length;
        refresh();
        report(missing.length?{done,failed,missing:[...missing].sort()}:{done,failed});
      });
    }
  }
  return {get: kind => maps.get(kind), setEnabled};
}
