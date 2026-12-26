"use client";

import { useState } from "react";

export function CodeInput() {
  const [code, setCode] = useState("");
  return (
    <div className="code-entry">
      <div className="code-slots" aria-hidden="true">
        {Array.from({ length: 6 }, (_, index) => <span key={index}>{code[index] || ""}</span>)}
      </div>
      <input name="token" aria-label="Six digit verification code" inputMode="numeric" autoComplete="one-time-code"
        value={code} maxLength={6} required onChange={(event) => setCode(event.target.value.replace(/\D/g, "").slice(0, 6))} />
    </div>
  );
}
