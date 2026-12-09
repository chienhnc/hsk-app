// Hanzi Writer wrapper: stroke animation and stroke-by-stroke writing quiz, using bundled offline data.
import HanziWriter from "hanzi-writer";

const loadChar = (char: string, onLoad: (d: any) => void, onError: (e?: unknown) => void) => {
  fetch(`/strokes/${char}.json`)
    .then((r) => (r.ok ? r.json() : Promise.reject(`Không có dữ liệu nét cho chữ ${char}`)))
    .then(onLoad, onError);
};

export const isHan = (c: string) => /\p{Script=Han}/u.test(c);

function make(host: HTMLElement, char: string, showOutline: boolean) {
  host.innerHTML = "";
  return HanziWriter.create(host, char, {
    width: 240,
    height: 240,
    padding: 10,
    showOutline,
    showCharacter: false,
    strokeColor: "#1a1a1a",
    radicalColor: "#c0392b",
    drawingColor: "#2c3e50",
    charDataLoader: loadChar,
  });
}

/** Plays the stroke-order animation once. */
export function animateChar(host: HTMLElement, char: string) {
  return make(host, char, true).animateCharacter();
}

/**
 * Lets the user draw `char`; resolves with mistakes and whether a hint was needed
 * (a hint is shown after 3 misses on the same stroke).
 */
export function quizChar(host: HTMLElement, char: string, outline: boolean): Promise<{ mistakes: number; hinted: boolean }> {
  return new Promise((resolve) => {
    let hinted = false;
    make(host, char, outline).quiz({
      showHintAfterMisses: 3,
      onMistake: (s) => {
        if (s.mistakesOnStroke >= 3) hinted = true;
      },
      onComplete: (s) => resolve({ mistakes: s.totalMistakes, hinted }),
    });
  });
}
