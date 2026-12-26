const timerMain = document.getElementById('timerMain'), msDisplay = document.getElementById('milliseconds'), statusEl = document.getElementById('status'), startBtn = document.getElementById('startBtn'), stopBtn = document.getElementById('stopBtn'), historyEl = document.getElementById('historyList');
let running = false, startedAt = null, elapsedMs = 0, tick = null, chart = null, period = 'week', sessions = [];
function fmt(ms) { ms = Math.max(0, Math.floor(ms)); const h = Math.floor(ms / 3600000), m = Math.floor(ms % 3600000 / 60000), s = Math.floor(ms % 60000 / 1000), x = ms % 1000; return { main: [h, m, s].map(v => String(v).padStart(2, '0')).join(':'), ms: '.' + String(x).padStart(3, '0') }; }
function elapsed() { return elapsedMs + (running && startedAt !== null ? Date.now() - startedAt : 0); }
function renderTimer() { const v = fmt(elapsed()); timerMain.textContent = v.main; msDisplay.textContent = v.ms; }
function setUI(active) { running = active; startBtn.disabled = active; stopBtn.disabled = !active; statusEl.textContent = active ? 'Ընթացքի մեջ է' : 'Պատրաստ է'; document.getElementById('statusDot').classList.toggle('running', active); }
let lastAnnouncedTenSecond = 0;
function russianDuration(totalSeconds) {
  const minutes = Math.floor(totalSeconds / 60), seconds = totalSeconds % 60;
  const word = (n, forms) => { const n10 = n % 10, n100 = n % 100; if (n100 >= 11 && n100 <= 14) return forms[2]; if (n10 === 1) return forms[0]; if (n10 >= 2 && n10 <= 4) return forms[1]; return forms[2]; };
  let parts = [];
  if (minutes > 0) parts.push(`${minutes} ${word(minutes, ['минута', 'минуты', 'минут'])}`);
  if (seconds > 0 || minutes === 0) parts.push(`${seconds} ${word(seconds, ['секунда', 'секунды', 'секунд'])}`);
  return parts.join(' ');
}
function announceElapsedTime(totalSeconds) {
  if (!('speechSynthesis' in window) || !('SpeechSynthesisUtterance' in window)) return;
  const utterance = new SpeechSynthesisUtterance(russianDuration(totalSeconds));
  utterance.lang = 'ru-RU';
  utterance.rate = 0.95;
  const voices = window.speechSynthesis.getVoices();
  const russianVoice = voices.find(v => v.lang && v.lang.toLowerCase().startsWith('ru'));
  if (russianVoice) utterance.voice = russianVoice;
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(utterance);
}
function startTimer() {
  if (running) return;
  startedAt = Date.now();
  lastAnnouncedTenSecond = 0;
  setUI(true);
  renderTimer();
  tick = setInterval(() => {
    renderTimer();
    const completedTenSeconds = Math.floor(elapsed() / 10000);
    if (completedTenSeconds > lastAnnouncedTenSecond) {
      lastAnnouncedTenSecond = completedTenSeconds;
      if (completedTenSeconds > 0) announceElapsedTime(completedTenSeconds * 10);
    }
  }, 30);
}
async function stopTimer() { if (!running) return; elapsedMs = elapsed(); clearInterval(tick); tick = null; startedAt = null; setUI(false); renderTimer(); const seconds = Math.floor(elapsedMs / 1000); if (seconds <= 0) { elapsedMs = 0; renderTimer(); return; } try { const r = await fetch('/api/sessions', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ duration_seconds: seconds }) }); if (!r.ok) throw new Error('Save failed'); elapsedMs = 0; renderTimer(); await loadData(); } catch (e) { console.error(e); statusEl.textContent = 'Չհաջողվեց պահպանել տվյալները'; } }
function duration(s) { const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), v = s % 60; return h ? `${h} ժ ${m} ր` : m ? `${m} ր ${v} վ` : `${v} վ`; }
function dateKey(d) { return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }
function renderHistory() {
  historyEl.replaceChildren();
  if (!sessions.length) { historyEl.textContent = 'Դեռ պահպանված չափումներ չկան։'; return; }
  sessions.forEach(s => {
    const row = document.createElement('div'); row.className = 'history-item';
    const date = document.createElement('span'); date.textContent = new Date(s.created_at).toLocaleString('hy-AM');
    const val = document.createElement('strong'); val.textContent = duration(s.duration_seconds);
    const del = document.createElement('button'); del.className = 'history-delete'; del.textContent = 'Ջնջել';
    del.title = 'Ջնջել այս չափումը';
    del.addEventListener('click', () => deleteOneSession(s.id));
    row.append(date, val, del); historyEl.append(row);
  });
}
async function deleteOneSession(id) {
  if (!confirm('Ջնջե՞լ այս արդյունքը։')) return;
  try {
    const r = await fetch(`/api/sessions/${id}`, { method: 'DELETE' });
    if (!r.ok) throw new Error('Delete failed');
    await loadData();
  } catch (e) { console.error(e); alert('Չհաջողվեց ջնջել արդյունքը։'); }
}
async function deleteAllSessions() {
  if (!sessions.length) return;
  if (!confirm('Ջնջե՞լ ամբողջ պատմությունը։ Այս գործողությունը հնարավոր չէ հետարկել։')) return;
  try {
    const r = await fetch('/api/sessions', { method: 'DELETE' });
    if (!r.ok) throw new Error('Delete all failed');
    await loadData();
  } catch (e) { console.error(e); alert('Չհաջողվեց ջնջել պատմությունը։'); }
}
function updateStats() { const total = sessions.reduce((a, s) => a + s.duration_seconds, 0), n = sessions.length; document.getElementById('totalTime').textContent = duration(total); document.getElementById('sessionCount').textContent = n; document.getElementById('averageTime').textContent = duration(n ? Math.round(total / n) : 0); }
function monday(d) { const x = new Date(d), day = (x.getDay() + 6) % 7; x.setDate(x.getDate() - day); x.setHours(0, 0, 0, 0); return x; }
function getChartData() { const sums = {}; sessions.forEach(s => { const k = dateKey(new Date(s.created_at)); sums[k] = (sums[k] || 0) + s.duration_seconds / 60; }); const labels = [], values = [], now = new Date(); if (period === 'week') { const start = monday(now), names = ['Երկ', 'Երք', 'Չրք', 'Հնգ', 'Ուրբ', 'Շբթ', 'Կիր']; for (let i = 0; i < 7; i++) { const d = new Date(start); d.setDate(start.getDate() + i); labels.push(names[i]); values.push(+(sums[dateKey(d)] || 0).toFixed(1)); } } else { const count = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate(); for (let i = 1; i <= count; i++) { const d = new Date(now.getFullYear(), now.getMonth(), i); labels.push(String(i)); values.push(+(sums[dateKey(d)] || 0).toFixed(1)); } } return { labels, values }; }
function drawChart() { if (typeof Chart === 'undefined') return; const d = getChartData(); if (chart) chart.destroy(); chart = new Chart(document.getElementById('timeChart'), { type: 'line', data: { labels: d.labels, datasets: [{ label: 'Րոպեներ', data: d.values, borderColor: '#aab5ff', backgroundColor: 'rgba(170,181,255,.13)', borderWidth: 3, pointRadius: period === 'month' ? 2 : 4, tension: .35, fill: true }] }, options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false }, tooltip: { callbacks: { label: c => `${c.parsed.y} րոպե` } } }, scales: { x: { grid: { display: false }, ticks: { color: '#a2acc8', autoSkip: period === 'month', maxTicksLimit: 16 } }, y: { beginAtZero: true, grid: { color: 'rgba(190,201,255,.1)' }, ticks: { color: '#a2acc8' }, title: { display: true, text: 'Րոպեներ', color: '#a2acc8' } } } } }); document.getElementById('chartNote').textContent = period === 'week' ? 'Շաբաթվա օրերի ընդհանուր ժամանակը՝ րոպեներով։' : 'Ամսվա օրերի ընդհանուր ժամանակը՝ րոպեներով։'; }
async function loadData() { try { const r = await fetch('/api/sessions'); if (!r.ok) throw new Error('Load failed'); sessions = await r.json(); renderHistory(); updateStats(); drawChart(); } catch (e) { console.error(e); historyEl.textContent = 'Չհաջողվեց բեռնել տվյալները։ Ստուգիր սերվերը։'; } }
startBtn.addEventListener('click', startTimer); stopBtn.addEventListener('click', stopTimer); document.getElementById('refreshBtn').addEventListener('click', loadData); document.getElementById('deleteAllBtn').addEventListener('click', deleteAllSessions);
document.getElementById('weekBtn').addEventListener('click', () => { period = 'week'; document.getElementById('weekBtn').classList.add('active'); document.getElementById('monthBtn').classList.remove('active'); drawChart(); });
document.getElementById('monthBtn').addEventListener('click', () => { period = 'month'; document.getElementById('monthBtn').classList.add('active'); document.getElementById('weekBtn').classList.remove('active'); drawChart(); });
renderTimer(); loadData();
