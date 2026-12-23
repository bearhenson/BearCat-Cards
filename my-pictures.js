/* The player's own pictures. Each is shrunk and kept in this browser
   (IndexedDB); nothing is uploaded anywhere.

     await MyPictures.ready;
     await MyPictures.add(fileInput.files);  // how many couldn't be read
     MyPictures.list;                        // [{ id, source: "mine", title, src }]
*/
(() => {
  "use strict";

  const LONGEST = 2000; // px on the longer side: enough to fill a table
  const MOST = 24;

  let list = [];

  function store(mode, work) {
    return new Promise((resolve, reject) => {
      const open = indexedDB.open("bearcat-cards", 1);
      open.onupgradeneeded = () => open.result.createObjectStore("pictures", { keyPath: "id" });
      open.onerror = () => reject(open.error);
      open.onsuccess = () => {
        const tx = open.result.transaction("pictures", mode);
        const req = work(tx.objectStore("pictures"));
        tx.oncomplete = () => { open.result.close(); resolve(req.result); };
        tx.onerror = tx.onabort = () => { open.result.close(); reject(tx.error); };
      };
    });
  }

  const picture = (id, blob) => ({ id, source: "mine", title: "Your picture", src: URL.createObjectURL(blob) });

  async function shrink(file) {
    const url = URL.createObjectURL(file);
    try {
      const img = new Image();
      img.src = url;
      await img.decode();
      const k = Math.min(1, LONGEST / Math.max(img.naturalWidth, img.naturalHeight));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(img.naturalWidth * k));
      canvas.height = Math.max(1, Math.round(img.naturalHeight * k));
      canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
      const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.86));
      if (!blob) throw new Error("no picture");
      return blob;
    } finally { URL.revokeObjectURL(url); }
  }

  globalThis.MyPictures = {
    MOST,
    get list() { return list; },
    /** Resolves once the saved pictures are here, or can't be had. */
    ready: Promise.resolve().then(() => store("readonly", (s) => s.getAll()))
      .then((rows) => { list = rows.sort((a, b) => b.added - a.added).map((r) => picture(r.id, r.blob)); }, () => {}),
    /** Adds pictures, newest first: { added, unread, full, kept }. */
    async add(files) {
      const result = { added: [], unread: 0, full: 0, kept: true };
      for (const file of files) {
        if (list.length >= MOST) { result.full++; continue; }
        try {
          const blob = await shrink(file);
          const id = "mine-" + crypto.getRandomValues(new Uint32Array(2)).join("-");
          // Still usable until the page closes if it can't be stored.
          await store("readwrite", (s) => s.put({ id, blob, added: Date.now() })).catch(() => { result.kept = false; });
          list = [picture(id, blob), ...list];
          result.added.push(list[0]);
        } catch { result.unread++; }
      }
      return result;
    },
    async remove(id) {
      await store("readwrite", (s) => s.delete(id)).catch(() => {});
      list = list.filter((p) => p.id !== id);
    },
  };
})();
