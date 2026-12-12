import { useStore } from '../model/store';

/** Hands the saved file to the browser's Downloads. */
export function downloadResult() {
  const r = useStore.getState().result;
  if (!r) return;
  const a = document.createElement('a');
  a.href = r.url;
  a.download = r.name;
  document.body.appendChild(a);
  a.click();
  a.remove();
}
