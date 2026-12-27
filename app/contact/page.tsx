import type { Metadata } from "next";
import { EditorialPage } from "@/components/shop/EditorialPage";
import { CONTENT } from "@/lib/content";

const PAGE = CONTENT["contact"];

export const metadata: Metadata = {
  title: "Contact AZMIQ — Orders, Delivery & Returns Help",
  description:
    "Contact AZMIQ about an order, delivery, tracking, a return, sizing, or a question about copper bottles and leather jackets. Email shop@azmiq.com or phone +44 7741 856782.",
  alternates: { canonical: "/contact" },
  openGraph: {
    title: "Contact AZMIQ — Orders, Delivery & Returns Help | AZMIQ",
    description:
      "Contact AZMIQ about an order, delivery, tracking, a return, sizing, or a question about copper bottles and leather jackets. Email shop@azmiq.com or phone +44 7741 856782.",
    url: "/contact",
  },
};

export default function Page() {
  return <EditorialPage page={PAGE} path="/contact" />;
}
