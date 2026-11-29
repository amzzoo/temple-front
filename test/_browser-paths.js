// 让测试能直接 import public/ 里的程序：
// 浏览器里 public/*.js 用 './shared/…'（public/scene3d/*.js 用 '../shared/…'）取共享规则，
// 服务器的固定路由把网址 /shared/… 对应到 shared/。这里照样对应过去：落在 public/shared/ 的就改成 shared/。
// 用法：在测试文件最前面 import './_browser-paths.js'，之后用 await import('../public/xxx.js')。
import * as nodeModule from 'node:module';

function toShared(s, parentURL) {
  if (!parentURL?.includes('/public/') || !(s.startsWith('./') || s.startsWith('../'))) return s;
  const u = new URL(s, parentURL).href;
  return u.includes('/public/shared/') ? u.replace('/public/shared/', '/shared/') : s;
}
if (nodeModule.registerHooks) nodeModule.registerHooks({ resolve: (s, c, next) => next(toShared(s, c.parentURL), c) });
else nodeModule.register('data:text/javascript,' + encodeURIComponent(`export async function resolve(s, c, next) {
  if (c.parentURL && c.parentURL.includes('/public/') && (s.startsWith('./') || s.startsWith('../'))) {
    const u = new URL(s, c.parentURL).href;
    if (u.includes('/public/shared/')) return next(u.replace('/public/shared/', '/shared/'), c);
  }
  return next(s, c);
}`));
