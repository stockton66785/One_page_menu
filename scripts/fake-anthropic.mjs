// 개발·테스트용 가짜 Anthropic API 서버.
// ANTHROPIC_BASE_URL=http://localhost:4010 ANTHROPIC_API_KEY=test 로 앱을 띄우면
// 실제 비용 없이 "AI 모드"의 요청·응답 처리 코드를 끝까지 검증할 수 있다.
import http from "node:http";

const PORT = Number(process.env.FAKE_AI_PORT || 4010);
const MODE = process.env.FAKE_AI_MODE || "ok"; // ok | not_menu | error | partial

function reply(res, input, name) {
  res.writeHead(200, { "content-type": "application/json" });
  res.end(
    JSON.stringify({
      id: "msg_fake",
      type: "message",
      role: "assistant",
      model: "fake",
      content: [{ type: "tool_use", id: "toolu_fake", name, input }],
      stop_reason: "tool_use",
      stop_sequence: null,
      usage: { input_tokens: 10, output_tokens: 10 },
    }),
  );
}

// ── Gemini 형식 (GEMINI_BASE_URL=http://localhost:4010) ──
function gemini(req, res, msg) {
  if (MODE === "quota") {
    res.writeHead(429, { "content-type": "application/json" });
    return res.end(JSON.stringify({ error: { code: 429, message: "quota" } }));
  }
  const parts = msg.contents?.[0]?.parts ?? [];
  const texts = parts.filter((p) => p.text).map((p) => p.text);
  const schemaText = texts[texts.length - 1];
  const schema = JSON.parse(schemaText.slice(schemaText.indexOf("{")));
  let out;
  if (schema.properties?.is_menu) {
    out =
      MODE === "not_menu"
        ? { is_menu: false, reason: "사진이 너무 어두워요.", categories: [] }
        : { is_menu: true, categories: [{ name: "안주", items: [{ name: "골뱅이무침", price: "22,000원", confidence: 0.95 }, { name: "모둠회", price: "시가", confidence: 0.9 }] }] };
  } else {
    const t = texts[0];
    const payload = JSON.parse(t.slice(t.indexOf("{")));
    const langs = Object.keys(schema.properties.items.items.properties.tr.properties);
    out = {
      categories: payload.categories.map((c) => ({ key: c.key, tr: Object.fromEntries(langs.map((l) => [l, `${c.korean}-${l}`])) })),
      items: payload.items.map((i) => ({
        key: i.key,
        roman: `Roman-${i.korean}`,
        spicy: false,
        allergens: ["shellfish"],
        tr: Object.fromEntries(langs.map((l) => [l, { name: `${i.korean} (${l}) gemini`, desc: "" }])),
      })),
    };
  }
  res.writeHead(200, { "content-type": "application/json" });
  // 실제 Gemini처럼 생각(thought) 파트와 코드 블록 감싸기를 섞어서 돌려준다
  res.end(JSON.stringify({ candidates: [{ content: { parts: [{ text: "thinking...", thought: true }, { text: "```json\n" + JSON.stringify(out) + "\n```" }] }, finishReason: "STOP" }] }));
}

http
  .createServer((req, res) => {
    let body = "";
    req.on("data", (c) => (body += c));
    req.on("end", () => {
      if (MODE === "error") {
        res.writeHead(500, { "content-type": "application/json" });
        res.end(JSON.stringify({ type: "error", error: { type: "api_error", message: "fake failure" } }));
        return;
      }
      const msg = JSON.parse(body || "{}");
      if (req.url.includes(":generateContent")) return gemini(req, res, msg);
      const tool = msg.tools?.[0]?.name;
      if (tool === "report_menu") {
        if (MODE === "not_menu") return reply(res, { is_menu: false, reason: "사진이 너무 어두워요.", categories: [] }, tool);
        return reply(
          res,
          {
            is_menu: true,
            categories: [
              {
                name: "안주",
                items: [
                  { name: "골뱅이무침", price: "22,000원", confidence: 0.95 },
                  { name: "오돌뼈", price: "18000", confidence: 0.9 },
                  { name: "닭발", price: "", confidence: 0.5, issue: "" },
                ],
              },
              { name: "주류", items: [{ name: "참이슬", price: "5000", confidence: 0.99 }] },
            ],
          },
          tool,
        );
      }
      if (tool === "report_translations") {
        const text = msg.messages?.[0]?.content?.[0]?.text ?? "";
        const payload = JSON.parse(text.slice(text.indexOf("{")));
        const langs = Object.keys(msg.tools[0].input_schema.properties.items.items.properties.tr.properties);
        let items = payload.items.map((i) => ({
          key: i.key,
          roman: `Roman-${i.korean}`,
          spicy: i.korean.includes("골뱅이"),
          allergens: ["soy", "not_a_code"],
          tr: Object.fromEntries(langs.map((l) => [l, { name: `${i.korean} (${l})`, desc: `desc ${l}` }])),
        }));
        if (MODE === "partial") items = items.slice(0, Math.max(1, items.length - 1));
        const categories = payload.categories.map((c) => ({ key: c.key, tr: Object.fromEntries(langs.map((l) => [l, `${c.korean}-${l}`])) }));
        return reply(res, { categories, items }, tool);
      }
      res.writeHead(400);
      res.end("{}");
    });
  })
  .listen(PORT, () => console.log(`fake anthropic on ${PORT} (${MODE})`));
