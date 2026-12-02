// 국어의 로마자 표기법(문화체육관광부 고시) 기본 규칙을 단순화한 변환기.
// AI 결과가 없을 때의 대체값으로만 쓴다. (자음동화 등 일부 음운 규칙은 반영하지 않음)

const INITIAL = ["g", "kk", "n", "d", "tt", "r", "m", "b", "pp", "s", "ss", "", "j", "jj", "ch", "k", "t", "p", "h"];
const VOWEL = ["a", "ae", "ya", "yae", "eo", "e", "yeo", "ye", "o", "wa", "wae", "oe", "yo", "u", "wo", "we", "wi", "yu", "eu", "ui", "i"];
// 받침(대표음)
const FINAL = ["", "k", "k", "k", "n", "n", "n", "t", "l", "k", "m", "l", "l", "l", "p", "l", "m", "p", "p", "t", "t", "ng", "t", "t", "k", "t", "p", "t"];
// 뒤 음절이 모음(ㅇ)으로 시작할 때 넘어가는 소리
const FINAL_LIAISON = ["", "g", "kk", "gs", "n", "nj", "nh", "d", "r", "lg", "lm", "lb", "ls", "lt", "lp", "lh", "m", "b", "bs", "s", "ss", "ng", "j", "ch", "k", "t", "p", "h"];

function decompose(ch: string): [number, number, number] | null {
  const code = ch.charCodeAt(0) - 0xac00;
  if (code < 0 || code > 11171) return null;
  return [Math.floor(code / 588), Math.floor((code % 588) / 28), code % 28];
}

export function romanize(text: string): string {
  const chars = Array.from(text);
  let out = "";
  for (let i = 0; i < chars.length; i++) {
    const d = decompose(chars[i]);
    if (!d) {
      out += chars[i];
      continue;
    }
    const [ini, vow, fin] = d;
    // 앞 음절 받침이 넘어온 경우 초성 ㅇ은 이미 처리됨
    let initial = INITIAL[ini];
    if (ini === 5 && (i === 0 || !decompose(chars[i - 1]))) initial = "r";
    if (ini === 5 && i > 0) {
      const prev = decompose(chars[i - 1]);
      if (prev && prev[2] === 8) initial = "l"; // ㄹㄹ → ll
    }
    out += initial + VOWEL[vow];
    if (fin) {
      const next = i + 1 < chars.length ? decompose(chars[i + 1]) : null;
      if (next && next[0] === 11 && fin !== 21) {
        // 연음: 다음 음절 초성으로 이동
        out += FINAL_LIAISON[fin];
        // 다음 음절의 초성 ㅇ은 빈 소리이므로 그대로 진행
      } else {
        out += FINAL[fin];
      }
    }
  }
  // 첫 글자 대문자
  return out
    .split(" ")
    .map((w) => (w ? w[0].toUpperCase() + w.slice(1) : w))
    .join(" ");
}
