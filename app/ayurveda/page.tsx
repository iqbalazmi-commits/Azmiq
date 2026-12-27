import type { Metadata } from "next";
import { EditorialPage } from "@/components/shop/EditorialPage";
import { CONTENT } from "@/lib/content";

const PAGE = CONTENT["ayurveda"];

export const metadata: Metadata = {
  title: "Tamra Jal — Storing Water in a Copper Bottle",
  description:
    "What tamra jal is, how the overnight copper-vessel tradition works, which copper bottle or jug to use, and how to clean it. No health claims, explained plainly.",
  alternates: { canonical: "/ayurveda" },
  openGraph: {
    title: "Tamra Jal — Storing Water in a Copper Bottle | AZMIQ",
    description:
      "What tamra jal is, how the overnight copper-vessel tradition works, which copper bottle or jug to use, and how to clean it. No health claims, explained plainly.",
    url: "/ayurveda",
  },
};

export default function Page() {
  return <EditorialPage page={PAGE} path="/ayurveda" />;
}
