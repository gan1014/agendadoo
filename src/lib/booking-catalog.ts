export type ServiceId =
  | "website-development"
  | "social-media-management"
  | "ai-business-automation"
  | "portfolio-website";

export interface ServicePackageOption {
  id: string;
  label: string;
  summary: string;
  priceDelta: number;
}

export interface ServiceFeatureOption {
  id: string;
  label: string;
  priceDelta: number;
}

export interface ServiceQuantityConfig {
  label: string;
  unitSingular: string;
  unitPlural: string;
  min: number;
  max: number;
  step: number;
  defaultValue: number;
  includedUnits: number;
  pricePerExtraUnit: number;
}

export interface ServiceCustomQuoteOption {
  id: string;
  label: string;
}

export interface ServiceCatalogItem {
  id: ServiceId;
  number: string;
  artIndex: number;
  title: string;
  short: string;
  tagline: string;
  description: string;
  startingPrice: number;
  priceSuffix?: string;
  priceUnitLabel: string;
  includedFeatures: string[];
  packageNote?: string;
  packages: ServicePackageOption[];
  quantityConfig: ServiceQuantityConfig;
  features: ServiceFeatureOption[];
  customQuoteOptions: ServiceCustomQuoteOption[];
  timelines: string[];
  placeholders: {
    description: string;
    specialRequirements: string;
  };
}

export interface SelectedServiceConfig {
  serviceId: ServiceId;
  packageId: string;
  quantity: number;
  featureIds: string[];
  timeline: string;
  description: string;
  specialRequirements: string;
}

export interface CalculatedServiceLine {
  serviceId: ServiceId;
  title: string;
  startingPrice: number;
  priceSuffix: string;
  priceUnitLabel: string;
  includedFeatures: string[];
  packageId: string;
  packageLabel: string;
  packageDelta: number;
  quantity: number;
  quantityLabel: string;
  quantityDelta: number;
  features: { id: string; label: string; priceDelta: number }[];
  featuresDelta: number;
  timeline: string;
  description: string;
  specialRequirements: string;
  subtotal: number;
}

export const CURRENCY = "INR";

export const ADDITIONAL_CHARGES_POLICY =
  "The displayed price covers only the services and features listed in the selected package. Any additional requirements, customisations, special features, extra services or changes beyond the package scope will incur additional charges. We will discuss and confirm the additional cost with you before starting any extra work.";

export const THIRD_PARTY_CHARGES_POLICY =
  "Domain registration, hosting, paid APIs, premium plugins and third-party subscriptions are charged separately unless explicitly included in your package.";

export const ESTIMATE_CONFIRMATION_NOTE =
  "Your final quotation may change depending on your requirements. Our team will review your booking and confirm the final price before starting the work.";

export const QUOTATION_DISCLAIMER =
  "This quotation is an initial estimate based on the information provided. Final pricing will be confirmed after reviewing your requirements. Additional features, customisations, external services and other requirements may incur additional charges. No additional work will begin without your approval.";

export const SERVICE_CATALOG: ServiceCatalogItem[] = [
  {
    id: "website-development",
    number: "01",
    artIndex: 0,
    title: "Website Development",
    short: "Websites",
    tagline: "Responsive 3-page business website with contact form & WhatsApp.",
    description:
      "Basic responsive website up to 3 pages with contact form, WhatsApp integration and basic SEO setup.",
    startingPrice: 1999,
    priceSuffix: "",
    priceUnitLabel: "Per Project",
    includedFeatures: [
      "Basic responsive website",
      "Up to 3 pages",
      "Mobile-friendly design",
      "Basic contact form",
      "WhatsApp integration",
      "Basic SEO setup",
    ],
    packages: [
      {
        id: "starter-website",
        label: "Basic Website (Up to 3 Pages)",
        summary: "Responsive 3-page site with contact form, WhatsApp & basic SEO",
        priceDelta: 0,
      },
      {
        id: "business-website",
        label: "Business Website (Multi-Page)",
        summary: "Expanded multi-page brand presence with custom sections",
        priceDelta: 1500,
      },
      {
        id: "custom-web-app",
        label: "Custom Web App",
        summary: "Interactive portal, booking flow, or bespoke build",
        priceDelta: 4000,
      },
    ],
    quantityConfig: {
      label: "Estimated pages / screens",
      unitSingular: "page",
      unitPlural: "pages",
      min: 1,
      max: 25,
      step: 1,
      defaultValue: 3,
      includedUnits: 3,
      pricePerExtraUnit: 399,
    },
    features: [
      { id: "cms-editing", label: "CMS & easy content editing", priceDelta: 799 },
      { id: "booking-payments", label: "Booking / payment integration", priceDelta: 1499 },
      { id: "conversion-copy", label: "Conversion copywriting", priceDelta: 999 },
      { id: "multilingual", label: "Multilingual support", priceDelta: 999 },
    ],
    customQuoteOptions: [
      { id: "ecommerce-store", label: "E-commerce requirements" },
      { id: "custom-design", label: "Custom design requirements" },
      { id: "extra-integrations", label: "Extra features / third-party APIs" },
    ],
    timelines: ["1–2 weeks", "2–4 weeks", "4+ weeks (Flexible)"],
    placeholders: {
      description:
        "Describe your business, website type, and what your new website needs to achieve...",
      specialRequirements:
        "e.g. Domain/hosting guidance, custom forms, CRM or payment gateway integration...",
    },
  },
  {
    id: "social-media-management",
    number: "02",
    artIndex: 2,
    title: "Social Media Management",
    short: "Social Media",
    tagline: "4 creative posts/month with captions, hashtags & engagement.",
    description:
      "4 creative posts per month with basic captions, hashtags, monthly content planning and engagement monitoring.",
    startingPrice: 1499,
    priceSuffix: "/month",
    priceUnitLabel: "Per Month",
    includedFeatures: [
      "4 creative posts per month",
      "Basic captions and hashtags",
      "Monthly content planning",
      "Social media account management",
      "Basic page engagement monitoring",
    ],
    packageNote:
      "Additional posts, reels, paid advertisements and advanced content creation are charged separately.",
    packages: [
      {
        id: "starter-4-posts",
        label: "Monthly Starter (4 Posts/Month)",
        summary: "4 creative posts/month, captions, hashtags & engagement monitoring",
        priceDelta: 0,
      },
      {
        id: "growth-8-posts",
        label: "Growth Plan (8 Posts/Month)",
        summary: "8 creative posts/month with expanded content calendar",
        priceDelta: 1200,
      },
      {
        id: "reels-studio",
        label: "Reels & Content Studio",
        summary: "Posts + short-form reels editing and creative direction",
        priceDelta: 2500,
      },
    ],
    quantityConfig: {
      label: "Creative posts per month",
      unitSingular: "post/mo",
      unitPlural: "posts/mo",
      min: 4,
      max: 30,
      step: 1,
      defaultValue: 4,
      includedUnits: 4,
      pricePerExtraUnit: 299,
    },
    features: [
      { id: "instagram-mgmt", label: "Instagram account management", priceDelta: 0 },
      { id: "linkedin-presence", label: "LinkedIn brand presence", priceDelta: 799 },
      { id: "short-form-reels", label: "Short-form reels editing", priceDelta: 1499 },
      { id: "paid-ads-setup", label: "Paid ads campaign setup", priceDelta: 1499 },
    ],
    customQuoteOptions: [
      { id: "paid-ads-mgmt", label: "Paid advertising assistance" },
      { id: "custom-content", label: "Additional content requirements" },
    ],
    timelines: ["Start this week", "Within 2 weeks", "Next month"],
    placeholders: {
      description:
        "Share your social platforms, brand tone, and what kind of audience you want to reach...",
      specialRequirements:
        "e.g. Extra reels, paid ads budget management, festival campaigns...",
    },
  },
  {
    id: "ai-business-automation",
    number: "03",
    artIndex: 1,
    title: "AI & Business Automation",
    short: "Automation",
    tagline: "Automated enquiry workflow with integrations & instant alerts.",
    description:
      "One basic business automation workflow with form/enquiry automation, integration, notifications and setup.",
    startingPrice: 1999,
    priceSuffix: "",
    priceUnitLabel: "Per Project/Setup",
    includedFeatures: [
      "One basic business automation workflow",
      "Form or enquiry automation",
      "Basic workflow integration",
      "Automated notifications",
      "Initial setup and testing",
    ],
    packages: [
      {
        id: "basic-workflow",
        label: "Basic Automation Setup",
        summary: "One basic workflow for enquiry routing & automated notifications",
        priceDelta: 0,
      },
      {
        id: "crm-pipeline",
        label: "Lead & CRM Pipeline",
        summary: "Connect forms, WhatsApp, and automated follow-up sequences",
        priceDelta: 1500,
      },
      {
        id: "custom-ai-agent",
        label: "Custom AI Assistant",
        summary: "Bespoke AI workflow with tool & API integrations",
        priceDelta: 3500,
      },
    ],
    quantityConfig: {
      label: "Automated workflows",
      unitSingular: "workflow",
      unitPlural: "workflows",
      min: 1,
      max: 10,
      step: 1,
      defaultValue: 1,
      includedUnits: 1,
      pricePerExtraUnit: 799,
    },
    features: [
      { id: "crm-sync", label: "CRM / Google Sheets sync", priceDelta: 699 },
      { id: "auto-followup", label: "Automated follow-up sequences", priceDelta: 999 },
      { id: "calendar-booking", label: "Calendar & appointment booking", priceDelta: 899 },
      { id: "whatsapp-api", label: "WhatsApp Business API setup", priceDelta: 1299 },
    ],
    customQuoteOptions: [
      { id: "third-party-integrations", label: "Third-party integrations" },
      { id: "custom-automation", label: "Custom automation requirements" },
    ],
    timelines: ["1–2 weeks", "2–4 weeks", "4+ weeks (Flexible)"],
    placeholders: {
      description:
        "Which business process, enquiry flow, or manual task do you want to automate?",
      specialRequirements:
        "e.g. WhatsApp Business API, Google Sheets, Notion, HubSpot, custom webhooks...",
    },
  },
  {
    id: "portfolio-website",
    number: "04",
    artIndex: 3,
    title: "Portfolio Website",
    short: "Portfolio",
    tagline: "Single-page personal portfolio with About, Skills & Projects.",
    description:
      "Single-page personal portfolio website with About, Skills, Projects and Contact sections on a mobile-friendly layout.",
    startingPrice: 699,
    priceSuffix: "",
    priceUnitLabel: "Per Project",
    includedFeatures: [
      "Personal portfolio website",
      "Single-page design",
      "About section",
      "Skills section",
      "Projects section",
      "Contact information",
      "Mobile-friendly layout",
    ],
    packages: [
      {
        id: "single-page-portfolio",
        label: "Single-Page Portfolio",
        summary: "About, skills, projects & contact sections on a clean mobile layout",
        priceDelta: 0,
      },
      {
        id: "interactive-portfolio",
        label: "Interactive Showcase",
        summary: "Enhanced motion, project filters & custom visual styling",
        priceDelta: 600,
      },
      {
        id: "expanded-portfolio",
        label: "Expanded Portfolio + Case Studies",
        summary: "Dedicated project case study views & resume integration",
        priceDelta: 1200,
      },
    ],
    quantityConfig: {
      label: "Pages / dedicated sections",
      unitSingular: "page",
      unitPlural: "pages",
      min: 1,
      max: 10,
      step: 1,
      defaultValue: 1,
      includedUnits: 1,
      pricePerExtraUnit: 299,
    },
    features: [
      { id: "resume-download", label: "Downloadable CV / resume section", priceDelta: 199 },
      { id: "contact-form-alert", label: "Contact form with email alerts", priceDelta: 299 },
      { id: "custom-domain-help", label: "Custom domain connection setup", priceDelta: 299 },
      { id: "theme-toggle", label: "Dark / light theme toggle", priceDelta: 249 },
    ],
    customQuoteOptions: [
      { id: "extra-sections", label: "Additional custom sections" },
      { id: "custom-features", label: "Custom features" },
      { id: "portfolio-integrations", label: "Additional integrations" },
    ],
    timelines: ["3–5 days", "1–2 weeks", "2+ weeks (Flexible)"],
    placeholders: {
      description:
        "Share your profession, design style preferences, and the projects or skills you want highlighted...",
      specialRequirements:
        "e.g. Resume PDF download, Behance/GitHub links, custom domain setup...",
    },
  },
];

export function getServiceCatalogItem(serviceId: string): ServiceCatalogItem | undefined {
  return SERVICE_CATALOG.find((item) => item.id === serviceId);
}

export function getDefaultServiceSelection(serviceId: ServiceId): SelectedServiceConfig {
  const item = getServiceCatalogItem(serviceId)!;
  return {
    serviceId,
    packageId: item.packages[0].id,
    quantity: item.quantityConfig.defaultValue,
    featureIds: item.id === "social-media-management" ? ["instagram-mgmt"] : [],
    timeline: item.timelines[0],
    description: "",
    specialRequirements: "",
  };
}

export function calculateServiceLine(
  selection: SelectedServiceConfig
): CalculatedServiceLine | null {
  const catalog = getServiceCatalogItem(selection.serviceId);
  if (!catalog) return null;

  const pkg =
    catalog.packages.find((p) => p.id === selection.packageId) ||
    catalog.packages[0];

  const clampedQty = Math.min(
    catalog.quantityConfig.max,
    Math.max(catalog.quantityConfig.min, Math.round(selection.quantity))
  );

  const extraUnits = Math.max(
    0,
    clampedQty - catalog.quantityConfig.includedUnits
  );
  const quantityDelta = extraUnits * catalog.quantityConfig.pricePerExtraUnit;

  const uniqueFeatureIds = Array.from(new Set(selection.featureIds));
  const selectedFeatures = catalog.features.filter((f) =>
    uniqueFeatureIds.includes(f.id)
  );
  const featuresDelta = selectedFeatures.reduce(
    (sum, f) => sum + f.priceDelta,
    0
  );

  const subtotal =
    catalog.startingPrice + pkg.priceDelta + quantityDelta + featuresDelta;

  const unitWord =
    clampedQty === 1
      ? catalog.quantityConfig.unitSingular
      : catalog.quantityConfig.unitPlural;

  return {
    serviceId: catalog.id,
    title: catalog.title,
    startingPrice: catalog.startingPrice,
    priceSuffix: catalog.priceSuffix || "",
    priceUnitLabel: catalog.priceUnitLabel,
    includedFeatures: catalog.includedFeatures,
    packageId: pkg.id,
    packageLabel: pkg.label,
    packageDelta: pkg.priceDelta,
    quantity: clampedQty,
    quantityLabel: `${clampedQty} ${unitWord}`,
    quantityDelta,
    features: selectedFeatures,
    featuresDelta,
    timeline: catalog.timelines.includes(selection.timeline)
      ? selection.timeline
      : catalog.timelines[0],
    description: selection.description.trim(),
    specialRequirements: selection.specialRequirements.trim(),
    subtotal,
  };
}

export function calculateBookingEstimate(selections: SelectedServiceConfig[]) {
  const lines: CalculatedServiceLine[] = [];
  for (const selection of selections) {
    const line = calculateServiceLine(selection);
    if (line) lines.push(line);
  }
  const estimatedTotal = lines.reduce((sum, line) => sum + line.subtotal, 0);
  return {
    lines,
    estimatedTotal,
    currency: CURRENCY,
  };
}

export function formatPrice(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: CURRENCY,
    maximumFractionDigits: 0,
  }).format(amount);
}
