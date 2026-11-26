import { initialCarousel, stageCarouselSave, validateSlides } from "./carousel";
import type { CarouselConfiguration } from "@/types/appearance";

const DB_NAME = "payoneer-appearance-v1";
export const LOCAL_AVATAR_KEY = "avatar:local-account";
export const APPEARANCE_EVENT = "payoneer:appearance-updated";

function database(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => request.result.createObjectStore("appearance");
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(new Error("Browser image storage is unavailable. Please allow site storage and try again."));
  });
}

export async function readLocal<T>(key: string): Promise<T | undefined> {
  const db = await database();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction("appearance", "readonly");
    const request = transaction.objectStore("appearance").get(key);
    transaction.oncomplete = () => { db.close(); resolve(request.result as T | undefined); };
    transaction.onerror = () => { db.close(); reject(new Error("Could not read browser image storage.")); };
  });
}

export async function writeLocal(key: string, value: unknown) {
  const db = await database();
  return new Promise<void>((resolve, reject) => {
    const transaction = db.transaction("appearance", "readwrite");
    const store = transaction.objectStore("appearance");
    if (value === null) store.delete(key); else store.put(value, key);
    transaction.oncomplete = () => { db.close(); window.dispatchEvent(new Event(APPEARANCE_EVENT)); resolve(); };
    transaction.onerror = () => { db.close(); reject(new Error("Could not save your image. Browser storage may be full.")); };
    transaction.onabort = () => { db.close(); reject(new Error("The image could not be saved. Your previous image is unchanged.")); };
  });
}

export async function loadLocalCarousel() {
  const stored = await readLocal<CarouselConfiguration>("carousel");
  if (!stored) return initialCarousel();
  if (validateSlides(stored.slides, true) || (stored.published !== null && validateSlides(stored.published, true)) || !Number.isInteger(stored.revision)) {
    throw new Error("The saved carousel could not be read. It has been preserved; use another browser or clear appearance data deliberately.");
  }
  return stored;
}

export async function saveLocalCarousel(slides: CarouselConfiguration["slides"], revision: number, publish: boolean) {
  const error = validateSlides(slides, true);
  if (error) throw new Error(error);
  const db = await database();
  // One read/write transaction prevents simultaneous tabs from overwriting a save.
  return new Promise<CarouselConfiguration>((resolve, reject) => {
    const transaction = db.transaction("appearance", "readwrite");
    const store = transaction.objectStore("appearance");
    const request = store.get("carousel");
    let configuration: CarouselConfiguration;
    let failure: Error | null = null;
    request.onsuccess = () => {
      const previous: CarouselConfiguration = request.result ?? initialCarousel();
      if (validateSlides(previous.slides, true) || (previous.published !== null && validateSlides(previous.published, true))) {
        failure = new Error("The saved carousel is incompatible. It has been preserved."); transaction.abort(); return;
      }
      if (previous.revision !== revision) {
        failure = new Error("This carousel changed in another tab. Reload the editor before saving."); transaction.abort(); return;
      }
      configuration = stageCarouselSave(previous, slides, publish);
      store.put(configuration, "carousel");
    };
    transaction.oncomplete = () => { db.close(); window.dispatchEvent(new Event(APPEARANCE_EVENT)); resolve(configuration); };
    transaction.onerror = transaction.onabort = () => { db.close(); reject(failure ?? new Error("The carousel could not be saved. Browser storage may be unavailable or full.")); };
  });
}
