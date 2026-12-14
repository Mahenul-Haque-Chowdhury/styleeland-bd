import { AnnouncementBar } from "@/components/AnnouncementBar";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { MobileTabBar } from "@/components/MobileTabBar";
import { WhatsAppFloat } from "@/components/WhatsAppFloat";
import { OrderProvider } from "@/components/OrderProvider";
import { CartProvider } from "@/components/CartProvider";
import { CartPickerProvider } from "@/components/CartPickerProvider";
import { CartPickerModal } from "@/components/CartPickerModal";
import { getCategories, getSiteSetting } from "@/lib/products";

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const [categories, menuFeatureImage, whatsappNumber] = await Promise.all([
    getCategories(),
    getSiteSetting("menuFeatureImage"),
    getSiteSetting("whatsappNumber"),
  ]);

  return (
    <OrderProvider>
      <CartProvider>
        <CartPickerProvider>
          {/* `site-root` scopes the storefront-only soft-corner rule in
              globals.css; the admin panel (/management) is outside it. */}
          <div className="site-root">
            <div className="min-h-screen pb-16 min-[901px]:pb-0">
              <AnnouncementBar />
              <Header categories={categories} menuFeatureImage={menuFeatureImage} />
              {children}
              <Footer />
              <MobileTabBar />
            </div>
            <WhatsAppFloat number={whatsappNumber ?? ""} />
            <CartPickerModal />
          </div>
        </CartPickerProvider>
      </CartProvider>
    </OrderProvider>
  );
}
