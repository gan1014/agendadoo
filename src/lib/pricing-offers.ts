/**
 * Central configuration for Pricing & Packages and Exclusive Offers.
 *
 * IMAGE MANAGEMENT:
 * To replace any package or offer image, place your new image file inside
 * `public/packages/` or `public/offers/` (e.g. `.jpg`, `.png`, `.webp`)
 * and update the corresponding path in `PACKAGE_IMAGES` or `OFFER_IMAGES` below.
 */

export const PACKAGE_IMAGES = {
  starter: "/packages/starter.jpg",
  growth: "/packages/growth.jpg",
  premium: "/packages/premium.jpg",
  pro: "/packages/pro.jpg",
  advanced: "/packages/advanced.jpg",
  "30-day-challenge": "/packages/30-day-challenge.jpg",
} as const;

export const OFFER_IMAGES = {
  "new-year-business-launch": "/offers/new-year-business-launch.jpg",
} as const;

export type PackageId = keyof typeof PACKAGE_IMAGES;
export type OfferId = keyof typeof OFFER_IMAGES;

export interface PricingPackageItem {
  id: PackageId;
  number: string;
  name: string;
  price: number;
  priceDisplay: string;
  billingLabel: string;
  badge?: string;
  shortDescription: string;
  image: string;
  imageAlt: string;
  imagePosition?: string;
  deliverables: string[];
}

export interface ExclusiveOfferItem {
  id: string;
  title: string;
  price: number;
  priceDisplay: string;
  originalPrice?: string;
  shortDescription: string;
  validity?: string;
  image: string;
  imageAlt: string;
  imagePosition?: string;
  deliverables: string[];
}

export const PRICING_PACKAGES: PricingPackageItem[] = [
  {
    id: "starter",
    number: "01",
    name: "Starter",
    price: 2999,
    priceDisplay: "₹2,999",
    billingLabel: "/ MONTH",
    shortDescription:
      "A consistent monthly foundation to keep your brand active with short-form reels, captions, hashtags, and scheduled posting.",
    image: PACKAGE_IMAGES.starter,
    imageAlt: "Agendado Starter monthly social media package",
    imagePosition: "center 52%",
    deliverables: [
      "3 Reels",
      "Captions & Hashtags",
      "Content Ideas",
      "Posting & Scheduling",
    ],
  },
  {
    id: "growth",
    number: "02",
    name: "Growth",
    price: 5699,
    priceDisplay: "₹5,699",
    billingLabel: "/ MONTH",
    badge: "MOST POPULAR",
    shortDescription:
      "Balanced monthly growth combining reels, creative posters, story designs, and performance reporting.",
    image: PACKAGE_IMAGES.growth,
    imageAlt: "Agendado Growth monthly social media package",
    imagePosition: "center 38%",
    deliverables: [
      "6 Reels",
      "6 Creative Posters",
      "6 Story Designs",
      "Captions & Hashtags",
      "Monthly Performance Report",
    ],
  },
  {
    id: "premium",
    number: "03",
    name: "Premium",
    price: 7749,
    priceDisplay: "₹7,749",
    billingLabel: "/ MONTH",
    shortDescription:
      "Structured content research, full account management, and steady multi-format publishing every month.",
    image: PACKAGE_IMAGES.premium,
    imageAlt: "Agendado Premium monthly social media package",
    imagePosition: "center 58%",
    deliverables: [
      "9 Reels",
      "9 Creative Posters",
      "9 Story Designs",
      "Content Research & Planning",
      "Account Management",
      "Monthly Performance Report",
    ],
  },
  {
    id: "pro",
    number: "04",
    name: "Pro",
    price: 9869,
    priceDisplay: "₹9,869",
    billingLabel: "/ MONTH",
    shortDescription:
      "High-output monthly content engine with dedicated content strategy, account management, and regular reporting.",
    image: PACKAGE_IMAGES.pro,
    imageAlt: "Agendado Pro monthly social media package",
    imagePosition: "center 44%",
    deliverables: [
      "12 Reels",
      "12 Creative Posters",
      "15 Story Designs",
      "Content Strategy",
      "Account Management",
      "Performance Report",
    ],
  },
  {
    id: "advanced",
    number: "05",
    name: "Advanced",
    price: 11499,
    priceDisplay: "₹11,499",
    billingLabel: "/ MONTH",
    badge: "BEST VALUE",
    shortDescription:
      "Complete social media management at scale with 15 reels, 15 posters, 20 story designs, and end-to-end strategy.",
    image: PACKAGE_IMAGES.advanced,
    imageAlt: "Agendado Advanced monthly social media package",
    imagePosition: "center 72%",
    deliverables: [
      "15 Reels",
      "15 Creative Posters",
      "20 Story Designs",
      "Content Research & Strategy",
      "Complete Account Management",
      "Monthly Performance Report",
    ],
  },
  {
    id: "30-day-challenge",
    number: "06",
    name: "30-Day Challenge",
    price: 19499,
    priceDisplay: "₹19,499",
    billingLabel: "/ MONTH",
    shortDescription:
      "An intensive 30-day sprint with daily reels, scripts, a full 30-day content calendar, and daily posting.",
    image: PACKAGE_IMAGES["30-day-challenge"],
    imageAlt: "Agendado 30-Day Challenge monthly social media package",
    imagePosition: "center 76%",
    deliverables: [
      "30 Reels",
      "30-Day Content Calendar",
      "Reel Ideas & Scripts",
      "Daily Posting",
      "Account Management",
      "Performance Tracking",
    ],
  },
];

export const EXCLUSIVE_OFFERS: ExclusiveOfferItem[] = [
  {
    id: "new-year-business-launch",
    title: "New Year Business Launch",
    price: 9999,
    priceDisplay: "₹9,999",
    shortDescription: "Premium Website + Social Media Starter Package.",
    image: OFFER_IMAGES["new-year-business-launch"],
    imageAlt: "Agendado New Year Business Launch ₹9,999 exclusive offer",
    imagePosition: "center 32%",
    deliverables: [
      "Premium business website.",
      "Modern animations and interactions.",
      "Responsive mobile design.",
      "WhatsApp integration.",
      "Basic SEO setup.",
      "Social media starter package.",
    ],
  },
];

export interface BookableItemSummary {
  kind: "package" | "offer";
  id: string;
  name: string;
  price: number;
  priceLabel: string;
  shortDescription: string;
  image: string;
  imageAlt: string;
  imagePosition?: string;
  deliverables: string[];
  badge?: string;
  originalPrice?: string;
  validity?: string;
}

export function packageToBookable(pkg: PricingPackageItem): BookableItemSummary {
  return {
    kind: "package",
    id: pkg.id,
    name: pkg.name,
    price: pkg.price,
    priceLabel: `${pkg.priceDisplay} ${pkg.billingLabel}`,
    shortDescription: pkg.shortDescription,
    image: pkg.image,
    imageAlt: pkg.imageAlt,
    imagePosition: pkg.imagePosition,
    deliverables: pkg.deliverables,
    badge: pkg.badge,
  };
}

export function offerToBookable(offer: ExclusiveOfferItem): BookableItemSummary {
  return {
    kind: "offer",
    id: offer.id,
    name: offer.title,
    price: offer.price,
    priceLabel: offer.priceDisplay,
    shortDescription: offer.shortDescription,
    image: offer.image,
    imageAlt: offer.imageAlt,
    imagePosition: offer.imagePosition,
    deliverables: offer.deliverables,
    originalPrice: offer.originalPrice,
    validity: offer.validity,
  };
}

export function buildPackageWhatsappUrl(params: {
  phone: string;
  itemName: string;
  priceLabel: string;
  customerName?: string;
  businessName?: string;
  businessCategory?: string;
  whatsapp?: string;
  email?: string;
  additionalRequirements?: string;
  bookingReference?: string;
}): string | null {
  const digits = params.phone.replace(/\D/g, "");
  if (!/^[1-9]\d{7,14}$/.test(digits)) return null;

  const lines = [
    `Hi AGENDADO! I'd like to book: ${params.itemName} (${params.priceLabel}).`,
    ...(params.bookingReference
      ? [`Booking Reference: ${params.bookingReference}`]
      : []),
    ...(params.customerName ? [`Name: ${params.customerName}`] : []),
    ...(params.businessName ? [`Business: ${params.businessName}`] : []),
    ...(params.businessCategory
      ? [`Category: ${params.businessCategory}`]
      : []),
    ...(params.whatsapp ? [`WhatsApp: ${params.whatsapp}`] : []),
    ...(params.email ? [`Email: ${params.email}`] : []),
    ...(params.additionalRequirements
      ? [`Requirements: ${params.additionalRequirements}`]
      : []),
  ];

  return `https://wa.me/${digits}?text=${encodeURIComponent(lines.join("\n"))}`;
}
