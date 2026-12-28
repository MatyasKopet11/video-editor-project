const $ = id => document.getElementById(id);
const video = $("video");
const fileInput = $("fileInput");
const fileInput2 = $("fileInput2");
let objectUrl = null;
let start = 0;
let end = 0;
let recorder = null;
let chunks = [];

function timeLabel(seconds) {
  if (!Number.isFinite(seconds)) seconds = 0;
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2,"0")}:${s.toFixed(1).padStart(4,"0")}`;
}
function setStatus(message) { $("status").textContent = message; }
function loadFile(file) {
  if (!file || !file.type.startsWith("video/")) {
    setStatus("Vyber prosím video soubor.");
    return;
  }
  if (objectUrl) URL.revokeObjectURL(objectUrl);
  objectUrl = URL.createObjectURL(file);
  video.src = objectUrl;
  video.style.display = "block";
  $("emptyState").style.display = "none";
  $("fileName").textContent = file.name;
  setStatus("Načítám video…");
}
[fileInput, fileInput2].forEach(input => input.addEventListener("change", e => loadFile(e.target.files[0])));

video.addEventListener("loadedmetadata", () => {
  start = 0; end = video.duration;
  ["seek","startRange","endRange"].forEach(id => {
    $(id).disabled = false;
    $(id).max = 1000;
  });
  $("playBtn").disabled = false;
  $("previewTrimBtn").disabled = false;
  $("exportBtn").disabled = false;
  updateUI();
  setStatus("Video načteno");
});
video.addEventListener("timeupdate", () => {
  $("currentTime").textContent = timeLabel(video.currentTime);
  $("seek").value = video.duration ? video.currentTime / video.duration * 1000 : 0;
  if (!video.paused && video.currentTime >= end) {
    video.pause();
    video.currentTime = start;
    $("playBtn").textContent = "▶ Přehrát";
  }
});
video.addEventListener("error", () => setStatus("Video se nepodařilo načíst."));
function updateUI() {
  const d = video.duration || 0;
  $("duration").textContent = timeLabel(d);
  $("currentTime").textContent = timeLabel(video.currentTime || 0);
  $("startLabel").textContent = timeLabel(start);
  $("endLabel").textContent = timeLabel(end);
  $("startRange").value = d ? start / d * 1000 : 0;
  $("endRange").value = d ? end / d * 1000 : 1000;
  $("seek").value = d ? video.currentTime / d * 1000 : 0;
  $("timelineInfo").textContent = `${timeLabel(start)} – ${timeLabel(end)}`;
  $("scaleEnd").textContent = timeLabel(d);
  $("clipText").textContent = `${$("fileName").textContent} · výběr ${timeLabel(end-start)}`;
}
$("startRange").addEventListener("input", e => {
  const proposed = Number(e.target.value) / 1000 * video.duration;
  start = Math.min(proposed, Math.max(0, end - 0.2));
  if (video.currentTime < start || video.currentTime > end) video.currentTime = start;
  updateUI();
});
$("endRange").addEventListener("input", e => {
  const proposed = Number(e.target.value) / 1000 * video.duration;
  end = Math.max(proposed, Math.min(video.duration, start + 0.2));
  updateUI();
});
$("seek").addEventListener("input", e => {
  video.currentTime = Number(e.target.value) / 1000 * video.duration;
});
$("playBtn").addEventListener("click", async () => {
  if (video.paused) {
    if (video.currentTime < start || video.currentTime >= end) video.currentTime = start;
    await video.play();
    $("playBtn").textContent = "Ⅱ Pauza";
  } else {
    video.pause();
    $("playBtn").textContent = "▶ Přehrát";
  }
});
video.addEventListener("pause", () => $("playBtn").textContent = "▶ Přehrát");
$("previewTrimBtn").addEventListener("click", async () => {
  video.currentTime = start;
  await video.play();
  $("playBtn").textContent = "Ⅱ Pauza";
});
$("exportBtn").addEventListener("click", async () => {
  if (!video.captureStream && !video.mozCaptureStream) {
    setStatus("Export není v tomto prohlížeči podporován. Zkus Chrome nebo Edge.");
    return;
  }
  const capture = (video.captureStream || video.mozCaptureStream).call(video);
  const mime = ["video/webm;codecs=vp9,opus","video/webm;codecs=vp8,opus","video/webm"]
    .find(type => MediaRecorder.isTypeSupported(type));
  if (!mime) { setStatus("Prohlížeč nepodporuje export WebM."); return; }
  chunks = [];
  try {
    recorder = new MediaRecorder(capture, {mimeType:mime});
    recorder.ondataavailable = e => { if (e.data.size) chunks.push(e.data); };
    recorder.onstop = () => {
      const blob = new Blob(chunks, {type:mime});
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url; a.download = "clipforge-export.webm"; a.click();
      setTimeout(() => URL.revokeObjectURL(url), 30000);
      capture.getTracks().forEach(track => track.stop());
      setStatus("Export dokončen");
      $("exportBtn").disabled = false;
    };
    $("exportBtn").disabled = true;
    setStatus("Exportuji… nech kartu otevřenou.");
    video.pause();
    video.currentTime = start;
    await video.play();
    recorder.start();
    const stopAtEnd = () => {
      if (video.currentTime >= end || video.ended) {
        video.pause();
        if (recorder && recorder.state === "recording") recorder.stop();
        video.removeEventListener("timeupdate", stopAtEnd);
      }
    };
    video.addEventListener("timeupdate", stopAtEnd);
  } catch (err) {
    setStatus("Export se nepodařil: " + err.message);
    $("exportBtn").disabled = false;
  }
});
const preview = $("preview-wrap");
document.addEventListener("dragover", e => e.preventDefault());
document.addEventListener("drop", e => {
  e.preventDefault();
  const file = [...(e.dataTransfer?.files || [])].find(f => f.type.startsWith("video/"));
  if (file) loadFile(file);
});
