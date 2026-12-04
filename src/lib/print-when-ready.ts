const IMAGE_LOAD_TIMEOUT_MS = 4000;

const waitForImage = (img: HTMLImageElement) =>
  img.complete
    ? Promise.resolve()
    : new Promise<void>((resolve) => {
        img.addEventListener("load", () => resolve(), { once: true });
        img.addEventListener("error", () => resolve(), { once: true });
      });

/** Resolves once every <img> under `root` has loaded (or failed), capped so a dead URL never blocks printing. */
export const waitForImages = (root: ParentNode): Promise<void> => {
  const pending = Array.from(root.querySelectorAll("img")).map(waitForImage);
  if (pending.length === 0) return Promise.resolve();
  return Promise.race([
    Promise.all(pending).then(() => undefined),
    new Promise<void>((resolve) => setTimeout(resolve, IMAGE_LOAD_TIMEOUT_MS)),
  ]);
};

/** Prints a popup window that was filled via document.write, after its images (e.g. the school logo) are ready. */
export const printWindowWhenReady = async (win: Window) => {
  await waitForImages(win.document);
  win.focus();
  win.print();
};

const nextFrame = () => new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));

/** Waits until a mounted print root has its images, fonts and final layout painted, so window.print() never snapshots a blank page. */
export const waitForPrintReady = async (root: ParentNode) => {
  await Promise.all([waitForImages(root), document.fonts?.ready]);
  await nextFrame();
  await nextFrame();
};
