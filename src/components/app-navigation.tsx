import Link from "next/link";

const items = [
  ["/explore", "Explore", "✦"],
  ["/map", "Map", "⌖"],
  ["/hub", "Hub", "◉"],
  ["/chats", "Chats", "▤"],
  ["/me", "Me", "◌"],
];

export function AppNavigation() {
  return (
    <nav className="bottom-nav" aria-label="Main navigation">
      {items.map(([href, label, icon]) => (
        <Link href={href} key={href}>
          <span aria-hidden="true">{icon}</span>{label}
        </Link>
      ))}
    </nav>
  );
}
