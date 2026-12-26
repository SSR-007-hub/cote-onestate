// calculs lourds, à part de la page pour ne jamais la figer
importScripts('ort.wasm.min.js');
// certains téléphones refusent de réserver 4 Go d'un coup : on redemande moins
const Mem = WebAssembly.Memory; WebAssembly.Memory = function (o) { for (const m of [o.maximum, 32768, 16384, 8192]) try { return new Mem({...o, maximum:Math.min(o.maximum || m, m)}) } catch (e) { var der = e } throw der }; WebAssembly.Memory.prototype = Mem.prototype;
const ici = self.location.href.replace(/[^/]*$/, ''), S = {}; let bin;
ort.env.wasm.numThreads = 1; ort.env.wasm.proxy = false;
const lire = async f => {
  const u = ici + f, c = await self.caches?.open('ia-1').catch(() => null), m = await c?.match(u).catch(() => null); if (m) { const b = new Uint8Array(await m.arrayBuffer()); if (b.length > 1e6) return b; await c.delete(u) }
  const r = await fetch(u); if (!r.ok) throw Error('reseau'); const tot = {'photo.onnx':44173029, 'petit.onnx':4574861, 'nom.onnx':24232452, 'ort-wasm-simd-threaded.wasm':14848852}[f] || 1, B = [], R = r.body.getReader(); let n = 0, vu = 0;
  for (;;) { const {done, value} = await R.read(); if (done) break; B.push(value); n += value.length; if (n - vu > 5e5) { vu = n; postMessage({f, n:Math.min(n, tot), tot}) } }
  const b = new Uint8Array(await new Blob(B).arrayBuffer()); await c?.put(u, new Response(b)).catch(() => {}); return b };
const moteur = () => bin ??= lire('ort-wasm-simd-threaded.wasm').then(b => { ort.env.wasm.wasmPaths = {mjs:ici + 'ort-wasm-simd-threaded.mjs'}; ort.env.wasm.wasmBinary = b.buffer });
const session = f => S[f] ??= (async () => { const [b] = await Promise.all([lire(f), moteur()]); return ort.InferenceSession.create(b, {executionProviders:['wasm'], graphOptimizationLevel:'all'}) })().catch(e => { delete S[f]; bin = null; throw e });
onmessage = async ({data:{id, f, x, dims}}) => {
  try { if (!x) { await lire(f); return postMessage({id, ok:1}) }
    const s = await session(f), o = await s.run({[s.inputNames[0]]:new ort.Tensor('float32', x, dims)}), y = o[s.outputNames[0]].data; postMessage({id, y:new Float32Array(y)}) }
  catch (e) { postMessage({id, err:String(e?.message || e)}) } };
