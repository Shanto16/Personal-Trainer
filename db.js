// All data stays on this phone, in IndexedDB.
const DB = (() => {
  const open = new Promise((ok, no) => {
    const r = indexedDB.open('rs-fit', 1);
    r.onupgradeneeded = () => {
      r.result.createObjectStore('kv');
      r.result.createObjectStore('photos', {keyPath:'id'});
    };
    r.onsuccess = () => ok(r.result);
    r.onerror = () => no(r.error);
  });
  // Runs fn inside one transaction and resolves when it has been saved.
  async function tx(stores, mode, fn) {
    const db = await open;
    return new Promise((ok, no) => {
      const t = db.transaction(stores, mode);
      const req = fn(t);
      t.oncomplete = () => ok(req && req.result);
      t.onerror = t.onabort = () => no(t.error);
    });
  }
  return {
    get: k => tx('kv', 'readonly', t => t.objectStore('kv').get(k)),
    set: (k, v) => tx('kv', 'readwrite', t => t.objectStore('kv').put(v, k)),
    addPhoto: p => tx('photos', 'readwrite', t => t.objectStore('photos').put(p)),
    delPhoto: id => tx('photos', 'readwrite', t => t.objectStore('photos').delete(id)),
    photos: async who => (await tx('photos', 'readonly', t => t.objectStore('photos').getAll()))
      .filter(p => p.who === who).sort((a, b) => a.id.localeCompare(b.id)),
    async backup() {
      const db = await open;
      const t = db.transaction(['kv','photos']);
      const all = r => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
      const kv = t.objectStore('kv');
      const [keys, vals, photos] = await Promise.all([all(kv.getAllKeys()), all(kv.getAll()), all(t.objectStore('photos').getAll())]);
      return {app:'rs-fit', version:1, made:new Date().toISOString(), kv:keys.map((k, i) => [k, vals[i]]), photos};
    },
    restore(d) {
      if (!d || d.app !== 'rs-fit' || !Array.isArray(d.kv) || !Array.isArray(d.photos)) throw new Error('This is not a backup from this app.');
      return tx(['kv','photos'], 'readwrite', t => {
        const kv = t.objectStore('kv'), ph = t.objectStore('photos');
        kv.clear(); ph.clear();
        d.kv.forEach(([k, v]) => kv.put(v, k));
        d.photos.forEach(p => ph.put(p));
      });
    }
  };
})();
