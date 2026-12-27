// Camera QR scanner for the student portal. A valid class code is handed to scan.html,
// which already handles location, sign-in and marking attendance.
(() => {
  const modal = document.querySelector('#scanner-modal');
  const video = document.querySelector('#scanner-video');
  const message = document.querySelector('#scanner-message');
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('2d', { willReadFrequently: true });
  let stream = null;
  let frame = 0;
  let attempt = 0;

  // Only the token is taken from the QR, so a scanned code can never send the student to another site.
  function readToken(text) {
    try { return new URL(text).searchParams.get('token')?.match(/^[a-f0-9]{64}$/i)?.[0] || null; }
    catch { return null; }
  }

  function stop() {
    attempt++;
    cancelAnimationFrame(frame);
    stream?.getTracks().forEach(track => track.stop());
    stream = null;
    video.srcObject = null;
    modal.hidden = true;
  }

  function tick() {
    if (!stream) return;
    if (video.readyState === video.HAVE_ENOUGH_DATA) {
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      context.drawImage(video, 0, 0);
      const image = context.getImageData(0, 0, canvas.width, canvas.height);
      const code = window.jsQR(image.data, image.width, image.height);
      if (code) {
        const token = readToken(code.data);
        if (token) { stop(); location.href = `scan.html?token=${token}`; return; }
        message.textContent = 'This is not a class attendance QR code.';
      }
    }
    frame = requestAnimationFrame(tick);
  }

  async function start() {
    stop();
    const current = attempt;
    modal.hidden = false;
    message.textContent = 'Starting camera…';
    try {
      if (!window.jsQR) throw new Error('Scanner did not load');
      const media = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false });
      // The student may have closed the window while the permission prompt was open
      if (current !== attempt) { media.getTracks().forEach(track => track.stop()); return; }
      stream = media;
      video.srcObject = media;
      await video.play();
      message.textContent = 'Point the camera at the class QR code.';
      tick();
    } catch (error) {
      if (current !== attempt) return;
      message.textContent = error.name === 'NotAllowedError'
        ? 'Camera access was blocked. Allow it in your browser settings, then try again.'
        : 'Could not start the scanner. Scan the code with your phone camera app instead.';
    }
  }

  document.querySelector('#open-scanner').addEventListener('click', start);
  document.querySelector('#close-scanner').addEventListener('click', stop);
  modal.addEventListener('click', event => { if (event.target === modal) stop(); });
  document.addEventListener('keydown', event => { if (event.key === 'Escape' && !modal.hidden) stop(); });
  window.addEventListener('pagehide', stop);
})();
