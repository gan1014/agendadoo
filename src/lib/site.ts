export const site = {
  name: "AGENDADO",
  description:
    "Websites, automation and digital marketing that help your business grow.",
  url: process.env.NEXT_PUBLIC_SITE_URL || "",
  whatsapp: process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "",
  email: process.env.NEXT_PUBLIC_CONTACT_EMAIL || "",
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
    headline: "Make every visit count.",
    description:
      "Turn visitors into customers with a website that builds trust.",
    problem: "My website isn't generating enquiries.",
    solution:
      "Give visitors a clear reason to choose you and an easy way to get in touch.",
    items: [
      "Business websites",
      "High-converting landing pages",
      "Portfolio websites",
      "Custom web applications",
      "Mobile-first development",
      "Search engine foundations",
    ],
    cta: "Build my website",
    message:
      "Hi AGENDADO! I'm interested in building a website for my business.",
  },
  {
    id: "ai-business-automation",
    number: "02",
    title: "AI & Business Automation",
    short: "Automation",
    headline: "Less busywork. More business.",
    description:
      "Save time by automating enquiries, follow-ups and repetitive tasks.",
    problem: "I'm missing customer enquiries.",
    solution:
      "Connect your messages, organise incoming leads and automate routine follow-ups.",
    items: [
      "AI chatbots",
      "WhatsApp automation",
      "Lead management",
      "Automated follow-ups",
      "Workflow automation",
      "Business tool integrations",
    ],
    cta: "Automate my business",
    message:
      "Hi AGENDADO! I'd like to explore automation for my business.",
  },
  {
    id: "social-media-management",
    number: "03",
    title: "Social Media Management",
    short: "Social Media",
    headline: "Stay visible. Stay memorable.",
    description:
      "Build a consistent presence with content that feels like your brand.",
    problem: "I don't have time to create content.",
    solution:
      "Plan your content, maintain a consistent visual identity and keep your channels active.",
    items: [
      "Instagram management",
      "Creative social posts",
      "Short-form reels",
      "Content calendars",
      "Brand consistency",
      "Content planning",
    ],
    cta: "Grow my presence",
    message:
      "Hi AGENDADO! I'm interested in social media management.",
  },
  {
    id: "digital-marketing",
    number: "04",
    title: "Digital Marketing",
    short: "Marketing",
    headline: "Get found by the right people.",
    description:
      "Improve your visibility and create more opportunities for enquiries.",
    problem: "People aren't finding my business online.",
    solution:
      "Improve your search presence and reach potential customers with focused campaigns.",
    items: [
      "Marketing strategy",
      "SEO fundamentals",
      "Search visibility",
      "Lead generation campaigns",
      "Campaign planning",
      "Performance reporting",
    ],
    cta: "Start my campaign",
    message:
      "Hi AGENDADO! I'd like to improve my business's online visibility.",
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
