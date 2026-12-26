export const site = {
  name: "AGENDADO",
  description:
    "Websites, social media, AI automation and portfolio websites that help your business grow.",
  url: process.env.NEXT_PUBLIC_SITE_URL || "",
  whatsapp: process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "",
  email: process.env.NEXT_PUBLIC_CONTACT_EMAIL || "madebyagendado@gmail.com",
};

export const navigation = [
  { label: "Services", href: "/services" },
  { label: "Work", href: "/work" },
  { label: "About", href: "/about" },
  { label: "Process", href: "/process" },
  { label: "Pricing", href: "/pricing" },
];

export const services = [
  {
    id: "website-development",
    number: "01",
    title: "Website Development",
    short: "Websites",
    startingPrice: "₹1,999",
    priceLabel: "Starting at ₹1,999 — Per Project",
    headline: "Make every visit count.",
    description:
      "Basic responsive website up to 3 pages with contact form, WhatsApp integration and basic SEO setup.",
    problem: "My business needs a reliable website.",
    solution:
      "Launch a mobile-friendly website with up to 3 pages, a contact form, WhatsApp integration and basic SEO setup.",
    items: [
      "Basic responsive website",
      "Up to 3 pages",
      "Mobile-friendly design",
      "Basic contact form",
      "WhatsApp integration",
      "Basic SEO setup",
    ],
    cta: "Book website package",
    message:
      "Hi AGENDADO! I'm interested in the Website Development package (Starting at ₹1,999).",
  },
  {
    id: "social-media-management",
    number: "02",
    title: "Social Media Management",
    short: "Social Media",
    startingPrice: "₹1,499/month",
    priceLabel: "Starting at ₹1,499/month",
    headline: "Stay visible. Stay memorable.",
    description:
      "4 creative posts per month with basic captions, hashtags, monthly content planning and engagement monitoring.",
    problem: "I don't have time to manage social media.",
    solution:
      "Stay consistent with 4 creative posts per month, basic captions, hashtags, content planning and engagement monitoring.",
    items: [
      "4 creative posts per month",
      "Basic captions and hashtags",
      "Monthly content planning",
      "Social media account management",
      "Basic page engagement monitoring",
    ],
    note: "Additional posts, reels, paid advertisements and advanced content creation are charged separately.",
    cta: "Book social media plan",
    message:
      "Hi AGENDADO! I'm interested in Social Media Management (Starting at ₹1,499/month).",
  },
  {
    id: "ai-business-automation",
    number: "03",
    title: "AI & Business Automation",
    short: "Automation",
    startingPrice: "₹1,999",
    priceLabel: "Starting at ₹1,999 — Per Project/Setup",
    headline: "Less busywork. More business.",
    description:
      "One basic business automation workflow with form/enquiry automation, integration, automated notifications and setup.",
    problem: "I'm missing customer enquiries.",
    solution:
      "Automate your enquiry workflow with form routing, basic integrations, instant notifications and initial testing.",
    items: [
      "One basic business automation workflow",
      "Form or enquiry automation",
      "Basic workflow integration",
      "Automated notifications",
      "Initial setup and testing",
    ],
    cta: "Automate my business",
    message:
      "Hi AGENDADO! I'd like to explore AI & Business Automation (Starting at ₹1,999).",
  },
  {
    id: "portfolio-website",
    number: "04",
    title: "Portfolio Website",
    short: "Portfolio",
    startingPrice: "₹699",
    priceLabel: "Starting at ₹699 — Per Project",
    headline: "Showcase your work cleanly.",
    description:
      "Single-page personal portfolio website with About, Skills, Projects and Contact sections on a mobile-friendly layout.",
    problem: "I need a clean personal portfolio online.",
    solution:
      "Present your story, skills, projects and contact details in a fast, mobile-friendly single-page portfolio website.",
    items: [
      "Personal portfolio website",
      "Single-page design",
      "About section",
      "Skills section",
      "Projects section",
      "Contact information",
      "Mobile-friendly layout",
    ],
    cta: "Build my portfolio",
    message:
      "Hi AGENDADO! I'm interested in the Portfolio Website package (Starting at ₹699).",
  },
];

export const processSteps = [
  {
    title: "Discover",
    description:
      "Tell us about your business, your customers and what you want to achieve.",
  },
  {
    title: "Plan",
    description:
      "Agree on priorities, deliverables, budget and the project timeline.",
  },
  {
    title: "Create",
    description:
      "Design, develop and connect the right digital experience for your business.",
  },
  {
    title: "Launch",
    description:
      "Test the details, go live and plan what happens next.",
  },
];

export function whatsappUrl(serviceId?: string) {
  const phone = site.whatsapp.replace(/\D/g, "");

  if (!/^[1-9]\d{7,14}$/.test(phone)) return null;

  const service = services.find((item) => item.id === serviceId);

  const message =
    service?.message ||
    "Hi AGENDADO! I'd like to discuss a project for my business.";

  return `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
}
