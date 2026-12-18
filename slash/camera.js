// The video is mirrored with CSS. Inference operates on the unmirrored source.
const clamp = (n, max) => Math.max(0, Math.min(n, max));
const stopTracks = stream => stream?.getTracks().forEach(track => track.stop());

function geometry(video) {
  const w = video.clientWidth || innerWidth, h = video.clientHeight || innerHeight;
  const scale = Math.max(w / video.videoWidth, h / video.videoHeight);
  const width = video.videoWidth * scale, height = video.videoHeight * scale;
  return {w, h, width, height, left:(w - width) / 2, top:(h - height) / 2};
}

function poseHands(points, frame) {
  const hands = [];
  const {w, h, width, height, left, top} = frame;
  for (let id = 0; id < 2; id++) {
    // The worker returns MediaPipe landmarks 11..20. Blend wrist and fingers
    // to place the blade at the palm even when some fingers are hidden.
    const wrist = points[4 + id], shoulder = points[id];
    if (!wrist || wrist[2] < 0.42) continue;
    let [u, v] = wrist;
    for (const finger of [points[6 + id], points[8 + id]]) {
      if (finger[2] > 0.35) {
        u += (finger[0] - wrist[0]) * 0.29;
        v += (finger[1] - wrist[1]) * 0.29;
      }
    }
    const x = left + width * (1 - u), y = top + height * v;
    if (x < -w * 0.035 || x > w * 1.035 || y < -h * 0.035 || y > h * 1.035) continue;
    hands.push({id, x:clamp(x,w), y:clamp(y,h),
      raised:shoulder[2] >= 0.45 && v < shoulder[1] - 0.065});
  }
  return hands;
}

// Low-power fallback: track the largest area of change on each side of the
// preview. No background snapshot or camera pixels leave this in-memory canvas.
class Motion {
  constructor() {
    this.ctx = document.createElement('canvas').getContext('2d', {willReadFrequently:true});
    this.last = [];
  }
  detect(video, frame, now) {
    const {w,h,width,height,left,top} = frame;
    const scale = 144 / Math.max(w,h);
    const cols = 2 * Math.ceil(w * scale / 2), rows = Math.ceil(h * scale);
    const {ctx} = this;
    if (ctx.canvas.width !== cols || ctx.canvas.height !== rows) {
      ctx.canvas.width = cols;
      ctx.canvas.height = rows;
      this.prev = null;
      this.last = [];
    }
    ctx.setTransform(-cols/w, 0, 0, rows/h, cols, 0);
    ctx.drawImage(video, left, top, width, height);
    const previous = this.prev;
    this.prev = ctx.getImageData(0, 0, cols, rows).data;
    if (!previous) return [];

    const hot = new Uint8Array(cols * rows);
    let count = 0;
    for (let i = 0; i < hot.length; i++) {
      const p = i * 4;
      const diff = Math.abs(previous[p] - this.prev[p]) +
                   Math.abs(previous[p+1] - this.prev[p+1]) +
                   Math.abs(previous[p+2] - this.prev[p+2]);
      if (diff > 82) { hot[i] = 1; count++; }
    }
    // Exclude exposure changes and device motion affecting the entire view.
    if (count > hot.length * 0.39) {
      this.last = [];
      return [];
    }
    const result = [];
    const seen = new Uint8Array(hot.length);
    const queue = new Int32Array(hot.length);
    for (let id = 0; id < 2; id++) {
      const lo = id * cols/2, hi = lo + cols/2;
      let best = Math.max(9, hot.length * 0.0011);
      for (let y = 0; y < rows; y++) for (let x = lo; x < hi; x++) {
        const idx = y*cols + x;
        if (seen[idx] || !hot[idx]) continue;
        let n = 1, sx = 0, sy = 0;
        seen[idx] = 1;
        queue[0] = idx;
        for (let head = 0; head < n; head++) {
          const j = queue[head], px = j % cols, py = (j / cols) | 0;
          sx += px; sy += py;
          for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
            const k = j + dy*cols + dx;
            if (px+dx < lo || px+dx >= hi || !hot[k] || seen[k]) continue;
            seen[k] = 1;
            queue[n++] = k;
          }
        }
        if (n > best) {
          best = n;
          this.last[id] = {x:(sx/n + 0.5) * w/cols, y:(sy/n + 0.5) * h/rows, at:now};
        }
      }
      const hand = this.last[id];
      if (hand && now - hand.at < 130)
        result.push({id,x:hand.x,y:hand.y,raised:hand.y < h/2});
    }
    return result;
  }
}

export class Camera {
  constructor(video, callbacks) {
    this.video = video;
    this.cb = callbacks;
    this.session = 0;
    this.previous = [];
  }

  async start() {
    this.stop();
    const token = this.session;
    this.running = true;
    if (!window.isSecureContext)
      return this.fail('请使用 HTTPS 链接打开游戏。');
    if (!navigator.mediaDevices?.getUserMedia)
      return this.fail('当前浏览器无法使用摄像头，请在 Chrome、Edge 或 Safari 中打开。');
    this.cb.status('请允许浏览器使用摄像头');
    this.cb.progress(0);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio:false,
        video:{facingMode:{ideal:'user'},width:{ideal:640},height:{ideal:480},
          frameRate:{ideal:30, max:60}}
      });
      if (token !== this.session) return stopTracks(stream);
      this.stream = stream;
      stream.getVideoTracks()[0].onended = () => {
        if (token === this.session) this.fail('摄像头已断开，请重新连接后再试。');
      };
      this.video.muted = this.video.playsInline = true;
      this.video.srcObject = stream;
      this.cb.status('正在开启摄像头');
      this.timer = setTimeout(() => this.fail('摄像头没有画面，请检查设备后重试。'), 14000);
      await this.video.play();
      if (token !== this.session) return;
      clearTimeout(this.timer);
      this.playing = true;
      if (this.light || !window.Worker || !window.createImageBitmap ||
          !window.OffscreenCanvas || !window.DecompressionStream) return this.fallback();
      this.loadPose();
    } catch (e) {
      if (token !== this.session) return;
      const hints = {
        NotAllowedError:'摄像头权限未开启。请在浏览器的网站设置中允许访问，再重试。',
        NotFoundError:'未找到摄像头，请连接设备后重试。',
        NotReadableError:'摄像头可能正被占用，请关闭其他调用摄像头的应用后重试。',
        SecurityError:'浏览器已阻止摄像头访问，请检查网站权限。'
      };
      this.fail(hints[e.name] || '无法开启摄像头，请检查设备和浏览器权限。');
    }
  }

  loadPose() {
    this.cb.status('正在加载动作识别模型');
    try {
      const worker = this.worker = new Worker(new URL('./tracker.js', import.meta.url));
      const switchMode = () => { if (worker === this.worker) this.fallback(); };
      worker.onerror = worker.onmessageerror = switchMode;
      this.timer = setTimeout(switchMode, 45000);
      worker.onmessage = ({data}) => {
        if (worker !== this.worker) return;
        if (data.type === 'progress') {
          this.cb.progress(data.ratio);
          if (data.ratio >= 1) this.cb.status('正在启动动作识别');
        } else if (data.type === 'ready') {
          clearTimeout(this.timer);
          this.active = true;
          this.cb.ready(false);
        } else if (data.type === 'pose') {
          this.busy = false;
          const frame = geometry(this.video);
          this.emit(poseHands(data.arms, frame), frame, data.time);
        } else switchMode();
      };
    } catch { this.fallback(); }
  }

  fallback() {
    if (!this.running || this.motion) return;
    this.light = true;
    if (!this.playing) return;
    this.endWorker();
    this.previous = [];
    this.cb.hands([]);
    this.motion = new Motion();
    this.active = true;
    this.cb.progress(1);
    this.cb.status('轻量模式 · 请挥动双手');
    this.cb.ready(true);
  }

  emit(hands, frame, now) {
    // Tiny displacements are noise. Larger gestures need a much faster response.
    const size = Math.min(frame.w, frame.h);
    for (const p of hands) {
      const prev = this.previous.find(h => h.id === p.id);
      if (!prev || now - this.lastResult > 180) continue;
      const dx = p.x - prev.x, dy = p.y - prev.y;
      const speed = Math.hypot(dx,dy) / size;
      const weight = speed < 0.003 ? 0 : Math.min(0.93, 0.32 + speed * 13);
      p.x = prev.x + dx * weight;
      p.y = prev.y + dy * weight;
    }
    this.previous = hands;
    this.lastResult = now;
    this.cb.hands(hands);
  }

  update(now) {
    if (!this.active || document.hidden) return;
    const video = this.video;
    if (this.busy) {
      if (now - this.lastFrame > 4000) this.fallback();
      return;
    }
    if (video.readyState < 2 || !video.videoWidth || video.currentTime === this.lastVideo ||
        now - this.lastFrame < (this.motion ? 34 : 29)) return;
    this.lastVideo = video.currentTime;
    this.lastFrame = now;
    if (this.motion) {
      const frame = geometry(video);
      try { this.emit(this.motion.detect(video, frame, now), frame, now); }
      catch { this.fail('无法读取视频画面，请更换浏览器重试。'); }
      return;
    }
    this.busy = true;
    this.capture(this.worker, now);
  }

  async capture(worker, time) {
    try {
      const image = await createImageBitmap(this.video);
      if (worker !== this.worker) return image.close();
      worker.postMessage({image,time}, [image]);
    } catch { if (worker === this.worker) this.fallback(); }
  }

  endWorker() {
    clearTimeout(this.timer);
    this.worker?.terminate();
    this.worker = null;
    this.busy = false;
  }

  stop() {
    this.session++;
    this.endWorker();
    this.running = this.playing = this.active = this.light = false;
    this.motion = null;
    this.previous = [];
    this.lastFrame = this.lastVideo = -1;
    if (this.stream) {
      stopTracks(this.stream);
      this.video.pause();
      this.video.srcObject = this.stream = null;
    }
  }

  fail(hint) {
    this.stop();
    this.cb.error(hint);
  }
}
