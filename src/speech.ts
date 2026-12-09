// Chinese text-to-speech through the WebView's Web Speech API (uses Windows voices).
let zhVoice: SpeechSynthesisVoice | undefined;

function pickVoice() {
  zhVoice = speechSynthesis.getVoices().find((v) => v.lang.toLowerCase().startsWith("zh"));
}

if ("speechSynthesis" in window) {
  pickVoice();
  speechSynthesis.addEventListener("voiceschanged", pickVoice);
}

/** True when Windows has a Chinese voice installed; without one, audio would be read wrongly. */
export const hasChineseVoice = () => !!zhVoice;

export function speak(text: string) {
  if (!("speechSynthesis" in window)) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = "zh-CN";
  if (zhVoice) u.voice = zhVoice;
  u.rate = 0.9;
  speechSynthesis.speak(u);
}
