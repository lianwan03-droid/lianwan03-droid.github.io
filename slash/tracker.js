// A classic worker lets MediaPipe load its own Emscripten glue via importScripts.
// Input is one transferred ImageBitmap at a time. Only arm landmarks come back.
let detector;
const expected = 2921704 + 5777746;
let received = 0;
const local = file => new URL('vision/' + file, self.location.href).href;
async function download(name, bytes) {
  const url = local(name);
  let cache;
  try { cache = await caches.open('neon-slash-model-v1'); } catch {}
  const key = url + '?size=' + bytes;
  let response;
  try { response = await cache?.match(key); } catch {}
  const hit = !!response;
  if (!hit) response = await fetch(url, { cache: 'force-cache' });
  if (!response.ok) throw new Error('Failed to load ' + name);
  const reader = response.body.getReader();
  const output = new Uint8Array(bytes);
  let offset = 0;
  while (true) {
    const {value, done} = await reader.read();
    if (done) break;
    output.set(value, offset);
    offset += value.length;
    received += value.length;
    postMessage({type:'progress', ratio:received/expected});
  }
  if (offset !== bytes) throw new Error('Incomplete ' + name);
  if (!hit && cache) cache.put(key, new Response(output)).catch(() => {});
  return output;
}
async function init() {
  const [{PoseLandmarker}, compressed, first, second] = await Promise.all([
    import('./vision/vision.js'),
    download('core.bin',2921704),
    download('pose-a.bin',2888873),
    download('pose-b.bin',2888873)
  ]);
  const model = new Uint8Array(first.length + second.length);
  model.set(first);
  model.set(second, first.length);
  const stream = new Blob([compressed]).stream().pipeThrough(new DecompressionStream('gzip'));
  const core = new Blob([await new Response(stream).arrayBuffer()], {type:'application/wasm'});
  const binary = URL.createObjectURL(core);
  try {
    detector = await PoseLandmarker.createFromOptions(
      {wasmLoaderPath:local('loader.js'), wasmBinaryPath:binary},
      {baseOptions:{modelAssetBuffer:model,delegate:'CPU'},
       runningMode:'VIDEO', numPoses:1, minPoseDetectionConfidence:0.46,
       minPosePresenceConfidence:0.45, minTrackingConfidence:0.5,
       outputSegmentationMasks:false}
    );
  } finally { URL.revokeObjectURL(binary); }
  postMessage({type:'ready'});
}
self.onmessage = ({data}) => {
  const {image, time} = data;
  try {
    const person = detector.detectForVideo(image, time).landmarks[0];
    const arms = person ? person.slice(11, 21).map(p => [p.x, p.y, p.visibility]) : [];
    postMessage({type:'pose', time, arms});
  } catch (error) { postMessage({type:'error',message:String(error)}); }
  finally { image.close(); }
};
init().catch(error => postMessage({type:'error',message:String(error)}));
