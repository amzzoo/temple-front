// 影子用的共用深度材质（#74）：three 把它放在 WebGLShadowMap 里面、不公开，换地图（#414）借用同一个 renderer 时它也跟着留下。
// 它的 map uniform 留着上一个画面最后一个投影物的贴图；r185 换 map 不会让它重选程式（version 没变），
// 所以新画面第一个没有 map 的投影物照旧用「有 map」的程式，把那张已经放掉的贴图重新上传，GPU 上多一张没人放的贴图
// （量到每换一次地图多一张 512×512 的 stone-color）。
// 影子回圈经过 onBeforeShadow 时记下用过的深度材质；拆画面时标成要重选程式（needsUpdate），
// 新画面第一次用就照当时的 map 选程式，不再碰旧贴图。记录每拆一次就清空，下一个画面重新记。
const used = new WeakMap(); // renderer → 这个画面的影子回圈用过的深度材质

export function trackShadowDepth(Object3D) {
  const proto = Object3D.prototype, base = proto.onBeforeShadow;
  if (base.tracksShadowDepth) return;
  function onBeforeShadow(renderer, object, camera, shadowCamera, geometry, depthMaterial, group) {
    if (depthMaterial) {
      let set = used.get(renderer);
      if (!set) used.set(renderer, (set = new Set()));
      set.add(depthMaterial);
    }
    return base.call(this, renderer, object, camera, shadowCamera, geometry, depthMaterial, group);
  }
  onBeforeShadow.tracksShadowDepth = true;
  proto.onBeforeShadow = onBeforeShadow;
}

// 拆画面、renderer 要留给下一个画面时叫：回传标了几个
export function resetShadowDepth(renderer) {
  const set = used.get(renderer);
  if (!set) return 0;
  for (const m of set) m.needsUpdate = true;
  const n = set.size;
  set.clear();
  return n;
}
