import type { Metadata } from "next";
import { DeliveryMap } from "@/components/ecosystem/DeliveryMap";
import { EcosystemTabs } from "@/components/ecosystem/EcosystemTabs";
import { PageIntro } from "@/components/ui/PageIntro";
import { deliveryNetworkNote, deliveryRegions } from "@/content/delivery-network";

export const metadata: Metadata = { title: "Global Delivery Network" };

export default function DeliveryNetworkPage() {
  return (
    <>
      <PageIntro
        kicker="02 · Global Delivery Network"
        trail={[{ label: "Technology Ecosystem", href: "/ecosystem" }]}
        title={
          <>
            Global reach,
            <br />
            <span className="text-gold-gradient">one point of coordination.</span>
          </>
        }
        intro={
          <p>
            Potential implementation and delivery coverage across five regions. Every engagement is
            coordinated through Mohamed Mysara.
          </p>
        }
        aside={<EcosystemTabs />}
      />
      <section className="mx-auto w-full max-w-[1600px] px-6 pb-28 md:px-12 xl:px-20">
        <DeliveryMap regions={deliveryRegions} note={deliveryNetworkNote} />
      </section>
    </>
  );
}
