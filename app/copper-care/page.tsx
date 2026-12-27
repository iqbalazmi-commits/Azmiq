import type { Metadata } from "next";
import { EditorialPage } from "@/components/shop/EditorialPage";
import { CONTENT } from "@/lib/content";

const PAGE = CONTENT["copper-care"];

export const metadata: Metadata = {
  title: "How to Clean a Copper Water Bottle — Copper Care Guide",
  description:
    "How to clean pure copper drinkware inside and out: lemon and salt for bare copper, a soft cloth for lacquer, hand washing, drying and what never to put in a copper bottle.",
  alternates: { canonical: "/copper-care" },
  openGraph: {
    title: "How to Clean a Copper Water Bottle — Copper Care Guide | AZMIQ",
    description:
      "How to clean pure copper drinkware inside and out: lemon and salt for bare copper, a soft cloth for lacquer, hand washing, drying and what never to put in a copper bottle.",
    url: "/copper-care",
  },
};

export default function Page() {
  return <EditorialPage page={PAGE} path="/copper-care" />;
}
