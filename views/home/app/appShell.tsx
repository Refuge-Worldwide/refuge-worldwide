import cn from "classnames";
import Image from "next/image";
import Link from "next/link";
import { CSSProperties, ReactNode, useState } from "react";
import { AiOutlineUser } from "react-icons/ai";
import { SHOP_URL } from "../../../constants";
import { useDirectusUser } from "../../../hooks/useDirectusUser";
import Search from "../../../icons/search";
import { APP_THEMES, THEME_NAMES, useAppTheme } from "./theme";

type NavItem = {
  label: string;
  href: string;
  external?: boolean;
  popup?: boolean;
};

// Same destinations as the existing site navigation.
const NAV: NavItem[] = [
  { label: "Radio", href: "/radio" },
  { label: "News", href: "/news" },
  { label: "Artists", href: "/artists" },
  { label: "Events", href: "/events" },
  { label: "About", href: "/about" },
  { label: "Support", href: "/support" },
  { label: "Shop", href: SHOP_URL, external: true },
];

const pill =
  "flex items-center border border-[color:var(--rw-fg)] px-2.5 pt-[6px] pb-[4px] font-serif text-[16px] leading-[18px] whitespace-nowrap";
const pillSolid = "bg-[var(--rw-fg)] text-[color:var(--rw-bg)]";
const pillOutline = "bg-[var(--rw-bg)] text-[color:var(--rw-fg)]";

function NavPill({ item, className }: { item: NavItem; className?: string }) {
  const classes = cn(
    pill,
    pillSolid,
    "hover:bg-[var(--rw-bg)] hover:text-[color:var(--rw-fg)]",
    className
  );
  return item.external ? (
    <a
      href={item.href}
      target="_blank"
      rel="noopener noreferrer"
      className={classes}
    >
      {item.label}
    </a>
  ) : (
    <Link href={item.href} className={classes}>
      {item.label}
    </Link>
  );
}

/** Row of colour swatches, mirrors the app's ColourPicker. */
function ColourPicker({
  theme,
  onSelect,
}: {
  theme: string;
  onSelect: (name: (typeof THEME_NAMES)[number]) => void;
}) {
  return (
    <div role="group" aria-label="Colour theme" className="flex items-center">
      {THEME_NAMES.map((name) => (
        <button
          key={name}
          onClick={() => onSelect(name)}
          aria-label={`${name} theme`}
          aria-pressed={theme === name}
          style={{ backgroundColor: APP_THEMES[name].background }}
          className="flex h-[26px] w-[18px] items-center justify-center outline outline-1 -outline-offset-1 outline-[color:var(--rw-fg)]/30"
        >
          {theme === name && (
            <span
              style={{ backgroundColor: APP_THEMES[name].text }}
              className="h-2 w-2 rounded-full"
            />
          )}
        </button>
      ))}
    </div>
  );
}

/**
 * Website header with the app's visual language: themed full-bleed colour,
 * pill navigation top right, and the colour picker alongside it.
 */
export default function AppShell({ children }: { children: ReactNode }) {
  const { theme, colors, select } = useAppTheme();
  const [open, setOpen] = useState(false);
  const { user } = useDirectusUser();

  const vars = {
    "--rw-fg": colors.text,
    "--rw-bg": colors.background,
  } as CSSProperties;

  return (
    <div
      style={vars}
      className="min-h-screen bg-[var(--rw-bg)] text-[color:var(--rw-fg)] font-medium text-[17px] leading-[19px] pb-24"
    >
      <header className="relative z-40">
        <div className="flex items-start justify-between gap-4 px-3 py-3 md:px-8">
          <Link
            href="/"
            className="block shrink-0"
            aria-label="Refuge Worldwide"
          >
            <img
              src={`/images/app/logo-${theme}-text.png`}
              alt=""
              width={56}
              height={56}
              className="h-14 w-14 object-contain"
            />
          </Link>

          <div className="flex flex-col items-end gap-3">
            <div className="flex items-center gap-3">
              <ColourPicker theme={theme} onSelect={select} />

              <button
                className={cn(pill, pillSolid, "lg:hidden")}
                aria-expanded={open}
                aria-controls="rw-menu"
                onClick={() => setOpen((v) => !v)}
              >
                {open ? "Close" : "Menu"}
              </button>
            </div>

            {/* Desktop: pill nav sits under the picker, top right */}
            <nav aria-label="Main" className="hidden lg:block">
              <ul className="flex items-stretch gap-1.5">
                {NAV.map((item) => (
                  <li key={item.label} className="flex">
                    <NavPill item={item} />
                  </li>
                ))}
                <li className="flex">
                  <Link
                    href="/search"
                    aria-label="Search"
                    className={cn(pill, pillOutline, "!px-2")}
                  >
                    <Search />
                  </Link>
                </li>
                <li className="flex">
                  <Link
                    href={user ? "/account" : "/signin"}
                    aria-label={user ? "Account" : "Sign in"}
                    className={cn(pill, pillOutline, "!px-2")}
                  >
                    <AiOutlineUser size={24} aria-hidden />
                  </Link>
                </li>
              </ul>
            </nav>
          </div>
        </div>

        {/* Mobile / tablet dropdown */}
        {open && (
          <nav
            id="rw-menu"
            aria-label="Main"
            className="absolute inset-x-0 top-full bg-[var(--rw-bg)] px-3 pb-6 pt-2 lg:hidden"
          >
            <ul className="flex flex-wrap justify-end gap-1.5">
              {[
                ...NAV,
                { label: "Search", href: "/search" },
                user
                  ? { label: "Account", href: "/account" }
                  : { label: "Sign in", href: "/signin" },
              ].map((item) => (
                <li
                  key={item.label}
                  className="flex"
                  onClick={() => setOpen(false)}
                >
                  <NavPill item={item} />
                </li>
              ))}
            </ul>
          </nav>
        )}
      </header>

      {children}
    </div>
  );
}
