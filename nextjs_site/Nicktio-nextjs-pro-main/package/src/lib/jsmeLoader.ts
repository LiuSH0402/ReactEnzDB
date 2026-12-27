export type JsmeEditor = {
  smiles: () => string;
  reset: () => void;
  readGenericMolecularInput: (input: string) => void;
  setSize: (width: string, height: string, resizeParent?: boolean) => void;
};
declare global {
  interface Window {
    JSApplet?: { JSME: new (id: string, width: string, height: string, options?: { options?: string }) => JsmeEditor };
    jsmeOnLoad?: () => void;
  }
}
let pending: Promise<void> | null = null;
export function loadJsme(): Promise<void> {
  if (typeof window === "undefined") return Promise.reject(new Error("JSME is browser-only"));
  if (window.JSApplet?.JSME) return Promise.resolve();
  if (pending) return pending;
  pending = new Promise((resolve, reject) => {
    let settled = false;
    let script = document.querySelector<HTMLScriptElement>("script[data-jsme='1']");
    const previous = window.jsmeOnLoad;
    const finish = (error?: Error) => {
      if (settled) return;
      settled = true; clearTimeout(timer);
      if (window.jsmeOnLoad === ready) window.jsmeOnLoad = previous;
      if (error) { pending = null; script?.remove(); reject(error); }
      else resolve();
    };
    const ready = () => { previous?.(); finish(window.JSApplet?.JSME ? undefined : new Error("JSME was not initialized")); };
    const timer = setTimeout(() => finish(new Error("JSME load timed out")), 45_000);
    window.jsmeOnLoad = ready;
    if (!script) {
      script = document.createElement("script");
      script.src = "/jsme/jsme.nocache.js"; script.async = true; script.dataset.jsme = "1";
      script.onerror = () => finish(new Error("JSME script failed to load"));
      document.head.appendChild(script);
    }
  });
  return pending;
}
