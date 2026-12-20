import { ref, watch, type Ref } from 'vue';

/** An on/off choice shared by every screen and kept on this device. */
export function savedChoice(key: string, fallback: boolean): Ref<boolean> {
  let saved: string | null = null;
  try {
    saved = localStorage.getItem(key);
  } catch {
    // Private mode: start from the fallback.
  }
  const choice = ref(saved === null ? fallback : saved === 'true');
  watch(
    choice,
    (value) => {
      try {
        localStorage.setItem(key, String(value));
      } catch {
        // Private mode: the choice lasts until the page closes.
      }
    },
    { flush: 'sync' },
  );
  return choice;
}
