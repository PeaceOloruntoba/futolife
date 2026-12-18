"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";

const avatars = ["Chinenye", "Tobi", "Amaka", "Emeka", "Adaeze", "Kelechi"];

export function AvatarPicker() {
  const [selected, setSelected] = useState(avatars[0]);
  return (
    <>
      <h1>Pick your campus look</h1>
      <p className="auth-intro">Choose a student avatar for campus free roam.</p>
      <div className="avatar-grid" role="group" aria-label="Campus avatars">
        {avatars.map((name) => (
          <button key={name} type="button" aria-pressed={selected === name} onClick={() => setSelected(name)}>
            <Image src={`/images/avatar-${name.toLowerCase()}.webp`} alt="" width={130} height={111} />
            <span>{name}</span>
          </button>
        ))}
      </div>
      <Link className="auth-primary avatar-continue" href="/explore">Let’s go →</Link>
      <Link className="auth-text-link" href="/explore">Skip for now</Link>
    </>
  );
}
