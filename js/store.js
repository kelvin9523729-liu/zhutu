/* 本機資料庫：復原紀錄（kv/hist）與更新前備份（backup）。只存在這台裝置。 */
const Store = {
  KEEP: 20, MAX: 12e6, // 最多保留 20 份備份；復原紀錄合計約 1200 萬字元
  open() {
    return Store.db ||= new Promise((ok, no) => {
      const r = indexedDB.open('zhutu', 1);
      r.onupgradeneeded = () => { r.result.createObjectStore('kv'); r.result.createObjectStore('backup', { keyPath: 'id', autoIncrement: true }); };
      r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); r.onblocked = () => no(new Error('blocked'));
    });
  },
  async run(name, write, fn) {
    const t = (await Store.open()).transaction(name, write ? 'readwrite' : 'readonly'), q = fn(t.objectStore(name));
    return new Promise((ok, no) => { t.oncomplete = () => ok(q && q.result); t.onerror = t.onabort = () => no(t.error); });
  },
  getHist: () => Store.run('kv', false, s => s.get('hist')),
  putHist(hist, hi) { // 太大時從最舊的開始捨棄，目前這一步一定保留
    let a = 0, n = hist.reduce((s, h) => s + h.length, 0); while (n > Store.MAX && a < hi) n -= hist[a++].length;
    return Store.run('kv', true, s => s.put({ hist: hist.slice(a), hi: hi - a }, 'hist'));
  },
  backups: async () => (await Store.run('backup', false, s => s.getAll())).reverse(),
  backup: id => Store.run('backup', false, s => s.get(id)),
  async addBackup(b) {
    const id = await Store.run('backup', true, s => s.add({ time: Date.now(), ...b }));
    const ks = await Store.run('backup', false, s => s.getAllKeys()); for (const k of ks.slice(0, Math.max(0, ks.length - Store.KEEP))) await Store.run('backup', true, s => s.delete(k));
    return id;
  }
};
