import Link from "next/link";

export type PagePlaceholderLink = {
  href: string;
  label: string;
};

export function PagePlaceholder({
  eyebrow = "FUTO LIFE · REDESIGN",
  title,
  description,
  links = [],
}: {
  eyebrow?: string;
  title: string;
  description: string;
  links?: PagePlaceholderLink[];
}) {
  return (
    <main className="page-placeholder">
      <span className="page-placeholder-eyebrow">{eyebrow}</span>
      <h1>{title}</h1>
      <p>{description}</p>
      {links.length > 0 && (
        <nav className="page-placeholder-links" aria-label="Related pages">
          {links.map((link) => (
            <Link
              className="page-placeholder-link"
              href={link.href}
              key={link.href}
            >
              {link.label}
              <span aria-hidden="true">↗</span>
            </Link>
          ))}
        </nav>
      )}
    </main>
  );
}
