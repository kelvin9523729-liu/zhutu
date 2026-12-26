/* 安裝到裝置、離線狀態、版本紀錄與更新前備份 */
const PWA = (() => {
  const { ACT, toast, dlg, save, fileDialog, restore } = zhutu.ui, $ = s => document.querySelector(s);
  const web = /^https?:$/.test(location.protocol), ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || /Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1;
  const app = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const when = t => new Date(t).toLocaleString('zh-TW', { dateStyle: 'medium', timeStyle: 'short', hour12: false });
  let ask = null, ready = false;

  function box() { // 「檔案」視窗裡的安裝區
    const off = ready ? '離線檔案已備妥，沒有網路也能開啟。' : '';
    let h;
    if (app()) h = `<p class="note">已經以 App 方式開啟。${off}</p>`;
    else if (!web) h = '<p class="note">目前是直接開啟檔案，無法安裝。請改從網址開啟。</p>';
    else if (!('serviceWorker' in navigator)) h = '<p class="note">安裝需要 https 網址，或這個瀏覽器不支援安裝。</p>';
    else if (ask) h = `<div class="btns"><button class="b pri" data-act="install">安裝築圖</button></div><p class="note">安裝後會有自己的圖示，並以獨立視窗開啟。${off}</p>`;
    else if (ios) h = `<p class="note">用 Safari 開啟這個網址，點「分享」，再選「加入主畫面」。${off}</p>`;
    else h = `<p class="note">在瀏覽器選單選「安裝應用程式」或「加到主畫面」。${off}</p>`;
    return '<h3>安裝成 App</h3>' + h;
  }
  async function install() {
    const p = ask; if (!p) return; ask = null; p.prompt();
    const { outcome } = await p.userChoice; if (outcome === 'accepted') { $('#dlg').close(); toast('已安裝築圖'); } else if ($('#dlg').open) fileDialog();
  }
  async function log() {
    let B = []; try { B = await Store.backups(); } catch (e) { }
    dlg('版本紀錄', `<p class="note" style="margin-top:0">目前版本 v${VERSION}</p><h3>更新前備份</h3>${B.length ? `<ul class="bk">${B.map(b => `<li><div><b>${esc(b.name)}</b><span>${b.why === 'restore' ? '還原前自動備份' : `更新前，v${esc(b.v)}`}・${when(b.time)}・${(b.hist || [0]).length} 步紀錄</span></div><button class="b" data-back="${b.id}">還原</button><button class="b" data-bdl="${b.id}">下載</button></li>`).join('')}</ul><p class="note">還原前會先備份目前的圖面。最多保留最近 ${Store.KEEP} 份，只存在這台裝置。</p>` : '<p class="note">還沒有備份。每次更新到新版時，會自動保留更新前的圖面與復原紀錄。</p>'}<h3>各版更新內容</h3><ol class="vlog">${CHANGES.map((r, i) => `<li><h4>v${r.v}　${esc(r.t)}${i ? '' : '<b>目前版本</b>'}</h4><time>${r.d}</time><ul>${r.c.map(t => `<li>${esc(t)}</li>`).join('')}</ul></li>`).join('')}</ol>`);
  }
  document.addEventListener('click', async e => {
    const b = e.target.closest('[data-back],[data-bdl]'); if (!b) return; const r = await Store.backup(+(b.dataset.back || b.dataset.bdl)); if (!r) return;
    if (b.dataset.bdl) return save(`${r.name}-備份-${new Date(r.time).toISOString().slice(0, 10)}.json`.replace(/[\\/:*?"<>|]/g, '_'), r.doc, 'application/json');
    try { await restore(r); $('#dlg').close(); toast(`已還原「${r.name}」`); } catch (x) { console.warn(x); toast('還原失敗，目前的圖面沒有變動'); }
  });
  ACT.install = install; ACT.version = log; $('#ver').textContent = 'v' + VERSION;
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); ask = e; if ($('#dlg').open && $('#dlg [data-act=json]')) fileDialog(); });
  addEventListener('appinstalled', () => { ask = null; });
  if (web && 'serviceWorker' in navigator) {
    navigator.serviceWorker.register('sw.js').catch(e => console.warn('離線功能無法啟用', e));
    navigator.serviceWorker.ready.then(() => { ready = true; });
  }
  if (app() && navigator.storage && navigator.storage.persist) navigator.storage.persist(); // 請瀏覽器不要自動清掉圖面
  /* 手機以橫式為主：直拿時提醒轉橫；支援的瀏覽器可直接鎖定橫向 */
  const turn = $('#turn'), go = turn.querySelector('.go'), so = screen.orientation;
  try { turn.hidden = sessionStorage.getItem('zhutu.turn') === '0'; } catch (e) { }
  go.hidden = ios || !(so && so.lock && document.fullscreenEnabled);
  go.onclick = async () => { try { await document.documentElement.requestFullscreen(); await so.lock('landscape'); } catch (e) { if (document.fullscreenElement) document.exitFullscreen(); toast('這台手機不能自動轉向，請把手機轉橫'); go.hidden = true; } };
  turn.querySelector('.no').onclick = () => { turn.hidden = true; try { sessionStorage.setItem('zhutu.turn', '0'); } catch (e) { } };
  addEventListener('orientationchange', () => setTimeout(() => ACT.fit && ACT.fit(), 350)); // 轉向後重新對齊畫面
  return { box, get ready() { return ready; }, get ask() { return !!ask; } };
})();
