import { Suspense } from "react";
import { EditClient } from "./EditClient";

export default function EditPage() {
  return (
    <Suspense fallback={null}>
      <EditClient />
    </Suspense>
  );
}
