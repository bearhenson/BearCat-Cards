/* Every picture the player has chosen, to use again: their own, and photos
   from NASA and Unsplash. It's all kept in this browser (IndexedDB). Their own
   are shrunk first and never uploaded anywhere. Of the others only the details
   are kept, credits included, and the photo comes from its own site each time.

     await MyPictures.ready;
     await MyPictures.add(fileInput.files);  // how many couldn't be read
     MyPictures.keep(photo);                 // one from pictures.js
     MyPictures.list;                        // [{ id, source: "mine", title, src }, or a photo]
*/
(() => {
  "use strict";

  const LONGEST = 2000; // px on the longer side: enough to fill a table
  const MOST = 24;      // of their own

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
      .then((rows) => {
        const kept = rows.sort((a, b) => b.added - a.added).map((r) => (r.blob ? picture(r.id, r.blob) : Pictures.checkPhoto(r.photo, r.photo?.cat)));
        list = [...list, ...kept.filter((p) => p && !list.some((x) => x.id === p.id))];
      }, () => {}),
    /** Keeps a NASA or Unsplash photo, unless it's here already. */
    keep(photo) {
      if (list.some((p) => p.id === photo.id)) return;
      list = [photo, ...list];
      store("readwrite", (s) => s.put({ id: photo.id, photo: { ...photo, src: undefined }, added: Date.now() })).catch(() => {});
    },
    /** Adds pictures, newest first: { added, unread, full, kept }. */
    async add(files) {
      const result = { added: [], unread: 0, full: 0, kept: true };
      for (const file of files) {
        if (list.filter((p) => p.source === "mine").length >= MOST) { result.full++; continue; }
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
