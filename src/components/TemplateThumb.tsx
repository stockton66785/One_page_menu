import type { TemplateId } from "@/lib/types";

/** 템플릿 고르기 카드에 들어가는 작은 모양 그림 */
export function TemplateThumb({ id, accent }: { id: TemplateId; accent: string }) {
  if (id === "nopo")
    return (
      <span className="relative h-[84px] rounded-md flex flex-col items-center gap-1 p-2.5" style={{ background: "#F3EBDD" }} aria-hidden="true">
        <span className="w-[40%] h-[5px] rounded-sm" style={{ background: "#2B2118" }} />
        <span className="w-[90%] h-px mb-1" style={{ background: accent }} />
        <span className="w-[90%] grid grid-cols-2 gap-x-2 gap-y-1">
          {Array.from({ length: 6 }).map((_, i) => (
            <span key={i} className="h-[3px]" style={{ background: "#6B5B49" }} />
          ))}
        </span>
      </span>
    );
  if (id === "pocha")
    return (
      <span className="h-[84px] rounded-md flex flex-col gap-[5px] p-2.5" style={{ background: "#141414" }} aria-hidden="true">
        <span className="w-[60%] h-[10px] rounded-sm" style={{ background: "#F4F1EA" }} />
        <span className="w-full h-[2px]" style={{ background: accent }} />
        {[0, 1, 2].map((i) => (
          <span key={i} className="flex gap-1.5 items-center">
            <span className="w-2 h-1.5" style={{ background: accent }} />
            <span className="flex-1 h-[3px]" style={{ background: "#8A877F" }} />
          </span>
        ))}
      </span>
    );
  if (id === "cafe")
    return (
      <span className="h-[84px] rounded-md flex flex-col items-center gap-[5px] p-2.5 border border-[#E6E4DC]" style={{ background: "#FBFAF6" }} aria-hidden="true">
        <span className="w-2.5 h-2.5 rounded-full border-[1.5px]" style={{ borderColor: accent }} />
        <span className="w-[40%] h-[3px]" style={{ background: "#2A2A28" }} />
        {[0, 1, 2].map((i) => (
          <span key={i} className="w-[70%] h-[3px] border-b-[1.5px] border-dotted border-[#A8A79E]" />
        ))}
      </span>
    );
  return (
    <span className="h-[84px] rounded-md grid grid-cols-2 gap-1.5 p-2.5" style={{ background: accent }} aria-hidden="true">
      {[0, 1, 2, 3].map((i) => (
        <span key={i} className="bg-white border-[1.5px] border-[#111] rounded" />
      ))}
    </span>
  );
}
