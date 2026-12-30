const storageKey = "jaybox:v1:dice-cup-texture";
const filePrefix = "jaybox-dice-cup-";
const maxSize = 5 * 1024 * 1024;

export interface Texture { path: string; extension: "png" | "jpg" }

function isOwned(path: unknown): path is string {
  if (typeof path !== "string" || !wx.env?.USER_DATA_PATH) return false;
  const directory = wx.env.USER_DATA_PATH + "/";
  return path.startsWith(directory) && /^jaybox-dice-cup-[a-z0-9-]+\.(png|jpg)$/.test(path.slice(directory.length));
}

export function loadTexture(): string {
  try {
    const path: unknown = wx.getStorageSync(storageKey);
    if (!isOwned(path)) return "";
    wx.getFileSystemManager().accessSync(path);
    return path;
  } catch { return ""; }
}

export function chooseTexture(): Promise<Texture | null> {
  return new Promise((resolve, reject) => wx.chooseMedia({
    count: 1, mediaType: ["image"], sourceType: ["album"], sizeType: ["original"],
    fail: error => /cancel/i.test(error.errMsg) ? resolve(null) : reject(error),
    success: ({ tempFiles }) => {
      const file = tempFiles[0];
      if (!file?.tempFilePath || file.size > maxSize) {
        reject(new Error("Missing or oversized texture"));
        return;
      }
      wx.getImageInfo({
        src: file.tempFilePath,
        success: ({ type }) => {
          if (type === "png" || type === "jpeg") {
            resolve({ path: file.tempFilePath, extension: type === "png" ? "png" : "jpg" });
          } else reject(new Error("Unsupported texture format"));
        },
        fail: reject
      });
    }
  }));
}

export function replaceTexture(image: Texture | null): string {
  const old = wx.getStorageSync(storageKey);
  const fs = wx.getFileSystemManager();
  const next = image
    ? wx.env.USER_DATA_PATH + "/" + filePrefix + Date.now().toString(36) + "-" +
      Math.random().toString(36).slice(2, 10) + "." + image.extension
    : "";
  if (image) fs.copyFileSync(image.path, next);
  const remove = (path: string) => {
    try { fs.unlinkSync(path); } catch { /* Missing files and cleanup failures do not affect the selection. */ }
  };
  try { wx.setStorageSync(storageKey, next); }
  catch (error) {
    if (next) remove(next);
    throw error;
  }
  if (isOwned(old) && old !== next) remove(old);
  return next;
}
