type NavigationLink = { label: string; href: string; section?: string; note?: string };
type NavigationItem = NavigationLink & { match?: string[]; children?: readonly NavigationLink[] };
type FooterGroup = { title: string; links: readonly NavigationLink[] };

// All public browse entry points use this list, including the legacy menu adapter.
export const browseDataLinks = [
  { label: "Reactions", href: "/reactions" },
  { label: "Enzymes", href: "/enzymes" },
  { label: "Hosts", href: "/hosts" },
  { label: "Reaction–enzyme associations", href: "/relations" },
] as const;

export const primaryNavigation: readonly NavigationItem[] = [
  { label: "Home", href: "/" },
  { label: "Search", href: "/search" },
  {
    label: "Browse",
    href: "/browse",
    match: browseDataLinks.map((item) => item.href),
    children: browseDataLinks,
  },
  { label: "Tools", href: "/tools" },
  { label: "Statistics", href: "/statistics" },
  { label: "Downloads", href: "/downloads" },
  { label: "API", href: "/documentation/api" },
  { label: "Help", href: "/help" },
  { label: "About", href: "/about" },
];

export const footerNavigationGroups: readonly FooterGroup[] = [
  {
    title: "Explore",
    links: [
      { label: "Search", href: "/search" },
      { label: "Tools", href: "/tools" },
      { label: "Statistics", href: "/statistics" },
      { label: "Help", href: "/help" },
    ],
  },
  { title: "Data", links: browseDataLinks },
  {
    title: "Resources",
    links: [
      { label: "Downloads", href: "/downloads" },
      { label: "API", href: "/documentation/api" },
      { label: "About", href: "/about" },
    ],
  },
];
