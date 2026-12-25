// Talks to admin/server.js.
const call = async (path, options = {}) => {
  let res;
  try { res = await fetch(`/admin-api${path}`, { ...options, headers: { 'x-admin': '1' } }); }
  catch { throw new Error('The admin has stopped. Open it again with “Open admin.bat”, then save. Keep this page open until then.'); }
  const data = await res.json();
  if (!res.ok) throw new Error(data.error);
  return data;
};

export const load = () => call('/content');
export const save = data => call('/content', { method: 'PUT', body: JSON.stringify(data) });
export const gitStatus = () => call('/git');
export const gitPublish = () => call('/git', { method: 'POST' });

// WebP keeps see-through parts, JPEG doesn't.
export const upload = async (canvas, name, clear = false) => {
  const blob = await new Promise(ok => canvas.toBlob(ok, clear ? 'image/webp' : 'image/jpeg', 0.84));
  if (clear && blob.type !== 'image/webp') throw new Error('This browser can’t save see-through pictures. Use Chrome or Edge for this photo.');
  return (await call(`/image?name=${encodeURIComponent(name)}`, { method: 'POST', body: blob })).file;
};

export const uploadPdf = async file => (await call(`/image?name=${encodeURIComponent(file.name.replace(/\.pdf$/i, ''))}`, { method: 'POST', body: file })).file;

// Any photo or the first page of a PDF, drawn on a canvas no wider than `max`.
export async function readImage(file, max = 1200, clear = false) {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (file.type === 'application/pdf' || /\.pdf$/i.test(file.name)) {
    const pdf = await import('pdfjs-dist');
    pdf.GlobalWorkerOptions.workerSrc = (await import('pdfjs-dist/build/pdf.worker.min.mjs?url')).default;
    const page = await (await pdf.getDocument({ data: await file.arrayBuffer() }).promise).getPage(1);
    const viewport = page.getViewport({ scale: max / page.getViewport({ scale: 1 }).width });
    canvas.width = viewport.width;
    canvas.height = viewport.height;
    await page.render({ canvas, canvasContext: ctx, viewport }).promise;
    return canvas;
  }
  let image;
  try { image = await createImageBitmap(file); }
  catch { throw new Error(`“${file.name}” can’t be opened here. Use a JPG, PNG, WebP or PDF.`); }
  const scale = Math.min(1, max / image.width);
  canvas.width = Math.round(image.width * scale);
  canvas.height = Math.round(image.height * scale);
  if (!clear) {
    ctx.fillStyle = '#fff'; // see-through PNGs get a white background
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }
  ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
  return canvas;
}
