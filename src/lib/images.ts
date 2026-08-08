/** Curated stock photography (Unsplash) used for editorial sections. */
const U = (id: string, w = 1200) =>
  `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${w}&q=80`;

export const HERO_IMAGE = U("1616837874254-8d5aaa63e273", 1600);
export const STORY_IMAGE = U("1620656798579-1984d9e87df7", 1200);
export const CRAFT_IMAGE = U("1602173574767-37ac01994b2a", 1200);
export const MEN_IMAGE = U("1611591437281-460bfbe1220a", 1200);
export const WOMEN_IMAGE = U("1599643478518-a784e5dc4c8f", 1200);
export const CTA_IMAGE = U("1605100804763-247f67b3557e", 1600);
