"use client";

import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Banner, Button, LinkButton, Page, Spinner } from "@/components/ui";
import { loadDoc } from "@/lib/api";
import { DEFAULT_DESIGN, emptyDraft, hasProgress, useDraft } from "@/lib/store";
import { rememberDoc } from "@/lib/history";
import type { MenuDoc } from "@/lib/types";

export function EditClient() {
  const params = useParams<{ id: string }>();
  const id = params.id;
  const router = useRouter();
  const { draft, dispatch, hydrated } = useDraft();
  const [state, setState] = useState<"loading" | "error" | "confirm">("loading");
  const [message, setMessage] = useState("");
  const [doc, setDoc] = useState<MenuDoc | null>(null);

  const open = (d: MenuDoc) => {
    dispatch({
      type: "load",
      draft: { ...emptyDraft(), ...d, design: { ...DEFAULT_DESIGN, ...d.design, picked: true }, savedId: id, savedAt: Date.now(), dirty: false, updatedAt: Date.now() },
    });
    rememberDoc({ id, shopName: d.shopName, count: d.categories.reduce((n, c) => n + c.items.length, 0), at: Date.now() });
    router.replace("/make/done");
  };

  useEffect(() => {
    if (!hydrated || !id) return;
    let alive = true;
    loadDoc(id).then((r) => {
      if (!alive) return;
      if (!r.ok) {
        setMessage(r.error === "not_found" ? "이 링크의 메뉴판을 찾을 수 없어요. 주소가 정확한지 확인해 주세요." : r.message);
        setState("error");
        return;
      }
      setDoc(r.doc);
      if (hasProgress(draft) && draft.savedId !== id && !draft.savedId) setState("confirm");
      else open(r.doc);
    });
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated, id]);

  return (
    <Page>
      <div className="flex-1 flex flex-col items-center justify-center px-8 text-center gap-4">
        {state === "loading" ? (
          <>
            <span className="text-brand">
              <Spinner size={40} />
            </span>
            <p className="text-[16px] font-bold">메뉴판을 불러오고 있어요</p>
          </>
        ) : state === "error" ? (
          <>
            <Banner tone="warn">{message}</Banner>
            <LinkButton href="/" variant="secondary" size="md" className="w-full">
              처음 화면으로
            </LinkButton>
          </>
        ) : (
          <>
            <h1 className="text-[20px] font-extrabold">저장한 메뉴판을 열까요?</h1>
            <p className="text-[15px] text-ink-2 leading-relaxed">이 휴대폰에서 만들던 다른 메뉴판이 있어요. 저장한 메뉴판을 열면 만들던 내용은 지워져요.</p>
            <Button className="w-full" onClick={() => doc && open(doc)}>
              저장한 메뉴판 열기
            </Button>
            <LinkButton href="/" variant="secondary" size="md" className="w-full">
              만들던 것 계속하기
            </LinkButton>
          </>
        )}
      </div>
    </Page>
  );
}
