"use client";

import { useState } from "react";
import type { Lang } from "@/content/visit";
import Guide from "./Guide";
import Museum from "./Museum";
import Offline from "./Offline";

// The page opens in its route's language (/ or /en); the language button then swaps it in place, without reloading.
export default function Visit({ initial }: { initial: Lang }) {
  const [lang, setLang] = useState(initial);
  return (
    <>
      <Museum lang={lang} onLang={setLang} />
      <Guide lang={lang} />
      <Offline lang={lang} />
    </>
  );
}
