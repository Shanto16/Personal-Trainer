// Camera with a body outline. takePhoto(element, kind, done) is reused in later parts.
const OUTLINE = `<svg viewBox="0 0 300 400" preserveAspectRatio="xMidYMid slice" fill="none" stroke="#fff" stroke-width="2" stroke-dasharray="7 6" opacity=".75"><circle cx="150" cy="62" r="28"/><path d="M137 90v14q-45 4-52 30l-16 92h17l20-76 8 55-10 50 8 130h28l8-120h4l8 120h28l8-130-10-50 8-55 20 76h17l-16-92q-7-26-52-30V90"/></svg>`;
let camStream = null, camRun = 0;
function stopCam() {
  camRun++;
  camStream?.getTracks().forEach(t => t.stop());
  camStream = null;
}
function shrink(source, w, h) { // centre crop to 3:4, 720x960 JPEG
  const c = document.createElement('canvas'); c.width = 720; c.height = 960;
  const s = Math.max(720 / w, 960 / h);
  c.getContext('2d').drawImage(source, (720 - w * s) / 2, (960 - h * s) / 2, w * s, h * s);
  return c.toDataURL('image/jpeg', .8);
}
function takePhoto(el, kind, done) {
  let facing = 'user';
  el.innerHTML = `<p class="soft">Stand inside the outline, facing the camera. Use the same spot and light each time.</p>
  <div class="cam"><video autoplay muted playsinline></video>${OUTLINE}<div class="count"></div></div>
  <p class="soft" id="msg" role="status"></p>
  <button id="shot">Take photo in 10 seconds</button>
  <button class="alt" id="flip">Switch camera</button>
  <label class="btn alt">Choose from gallery<input type="file" accept="image/*" id="file" hidden></label>
  <button class="alt" id="skip">Skip</button>`;
  const video = el.querySelector('video'), msg = el.querySelector('#msg'), count = el.querySelector('.count');
  async function start() {
    stopCam(); const run = camRun;
    try {
      const s = await navigator.mediaDevices.getUserMedia({video:{facingMode:facing, width:{ideal:1280}}, audio:false});
      if (run !== camRun) return s.getTracks().forEach(t => t.stop());
      camStream = s; video.srcObject = s;
      video.classList.toggle('mirror', facing === 'user');
    } catch { msg.textContent = 'The camera is not available. Allow camera access, or choose a photo from the gallery.'; }
  }
  async function save(data) {
    stopCam();
    await DB.addPhoto({id:new Date().toISOString(), who:S.who, date:today(), kind, data});
    done();
  }
  el.querySelector('#shot').onclick = async e => {
    if (!video.videoWidth) return msg.textContent = 'The camera is not ready yet.';
    const btn = e.target, run = camRun; btn.disabled = true;
    for (let i = 10; i > 0; i--) {
      count.textContent = i;
      await new Promise(r => setTimeout(r, 1000));
      if (run !== camRun) { count.textContent = ''; btn.disabled = false; return; }
    }
    save(shrink(video, video.videoWidth, video.videoHeight));
  };
  el.querySelector('#flip').onclick = () => { facing = facing === 'user' ? 'environment' : 'user'; start(); };
  el.querySelector('#file').onchange = e => {
    const img = new Image(), url = URL.createObjectURL(e.target.files[0]);
    img.onload = () => { URL.revokeObjectURL(url); save(shrink(img, img.width, img.height)); };
    img.onerror = () => { URL.revokeObjectURL(url); msg.textContent = 'That picture could not be opened. Try a JPEG or PNG.'; };
    img.src = url;
  };
  el.querySelector('#skip').onclick = () => { stopCam(); done(); };
  start();
}
