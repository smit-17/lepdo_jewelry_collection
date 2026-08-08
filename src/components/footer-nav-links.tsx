import { Link, useRouterState } from "@tanstack/react-router";
import { Heart, FolderHeart, Home } from "lucide-react";

import { cn } from "@/lib/utils";
import { useFavourites, useHydrated, useSelection } from "@/lib/local-store";

function Count({ value }: { value: number }) {
  if (!value) return null;
  return (
    <span className="absolute -right-2 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-accent px-1 text-[10px] font-semibold text-accent-foreground">
      {value}
    </span>
  );
}

export function FooterNavLinks() {
  const hydrated = useHydrated();
  const favourites = useFavourites();
  const selection = useSelection();
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  const items = [
    { to: "/", label: "Home", icon: Home, count: 0 },
    { to: "/saved", label: "Favourites", icon: Heart, count: hydrated ? favourites.count : 0 },
    {
      to: "/selection",
      label: "Selected Collection",
      icon: FolderHeart,
      count: hydrated ? selection.count : 0,
    },
  ] as const;

  return (
    <nav aria-label="Footer navigation">
      <ul className="flex flex-wrap items-center justify-center gap-5 text-sm">
        {items.map(({ to, label, icon: Icon, count }) => {
          const active = pathname === to;
          return (
            <li key={to}>
              <Link
                to={to}
                aria-label={label}
                className={cn(
                  "inline-flex items-center gap-1.5 transition-colors hover:text-accent",
                  active && "text-accent",
                )}
              >
                <span className="relative">
                  <Icon className="size-4" />
                  <Count value={count} />
                </span>
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
