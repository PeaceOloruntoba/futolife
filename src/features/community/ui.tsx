import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";

export function CampusBrand() {
  return <Link href="/explore" className="community-brand" aria-label="FUTO Life campus"><Image src="/images/logo.webp" width={60} height={60} alt="" /></Link>;
}

export function Avatar({ name = "Chinenye", size = 44, avatarUrl }: { name?: string; size?: number; avatarUrl?: string | null }) {
  const known = ["chinenye", "tobi", "amaka", "emeka", "adaeze", "kelechi"];
  const slug = name.toLowerCase().split(" ")[0];
  const image = known.includes(slug) ? slug : "chinenye";
  return <Image className="community-avatar" src={avatarUrl || `/images/avatar-${image}.webp`} width={size} height={size} unoptimized={Boolean(avatarUrl)} alt="" style={{ width: size, height: size }} />;
}

export function CommunityHeading({ eyebrow, title, description, action }: { eyebrow: string; title: string; description?: string; action?: ReactNode }) {
  return <header className="community-heading">
    <div><p className="community-kicker">{eyebrow}</p><h1>{title}</h1>{description && <p className="community-description">{description}</p>}</div>
    {action}
  </header>;
}

export function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (value: boolean) => void }) {
  return <div className="community-toggle"><span>{label}</span><button type="button" role="switch" aria-label={label} aria-checked={checked} onClick={() => onChange(!checked)}>{checked ? "● ON" : "OFF ○"}</button></div>;
}

export function Choice({ options, value, onChange }: { options: string[]; value: string; onChange: (value: string) => void }) {
  return <div className="community-choices">{options.map(option => <button type="button" key={option} aria-pressed={value === option} onClick={() => onChange(option)}>{option}</button>)}</div>;
}
