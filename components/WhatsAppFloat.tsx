"use client";

import { usePathname } from "next/navigation";
import { waLink } from "@/lib/whatsapp";
import { mpTrackDedup } from "@/lib/metaPixel";

const WA_GREEN = "#25D366";

/**
 * Fixed WhatsApp order button, bottom-right on every storefront page.
 * Hidden on the admin (`/management`) area. Sits above the mobile tab bar
 * on small screens via a larger bottom offset under the 901px breakpoint.
 */
export function WhatsAppFloat({ number }: { number: string }) {
  const pathname = usePathname();
  if (pathname?.startsWith("/management")) return null;

  const text = "আসসালামু আলাইকুম, আমি Stylee Land থেকে অর্ডার করতে চাই।";

  return (
    <a
      href={waLink(number, text)}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="WhatsApp-এ অর্ডার করুন"
      onClick={() => mpTrackDedup("Contact", { channel: "whatsapp", source: "float" })}
      className="vs-pressable fixed right-4 z-60 flex h-14 w-14 items-center justify-center rounded-full text-white shadow-lg shadow-black/25 transition-transform hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink focus-visible:ring-offset-2 bottom-[calc(env(safe-area-inset-bottom)+72px)] min-[901px]:bottom-5"
      style={{ backgroundColor: WA_GREEN }}
    >
      <svg width="30" height="30" viewBox="0 0 32 32" fill="currentColor" aria-hidden>
        <path d="M16.003 3.2c-7.06 0-12.8 5.74-12.8 12.8 0 2.257.59 4.46 1.712 6.403L3.2 28.8l6.57-1.723a12.74 12.74 0 0 0 6.233 1.588h.005c7.06 0 12.8-5.74 12.8-12.8s-5.74-12.8-12.805-12.8Zm0 23.04h-.004a10.62 10.62 0 0 1-5.412-1.48l-.388-.23-4.03 1.057 1.075-3.93-.253-.403a10.6 10.6 0 0 1-1.625-5.654c0-5.86 4.77-10.63 10.635-10.63 2.84 0 5.51 1.107 7.517 3.117a10.56 10.56 0 0 1 3.112 7.52c0 5.86-4.77 10.63-10.634 10.63Zm5.83-7.96c-.32-.16-1.89-.933-2.183-1.04-.293-.107-.507-.16-.72.16-.213.32-.826 1.04-1.013 1.253-.187.213-.373.24-.693.08-.32-.16-1.35-.498-2.57-1.586-.95-.847-1.592-1.893-1.779-2.213-.187-.32-.02-.493.14-.652.144-.143.32-.373.48-.56.16-.187.213-.32.32-.533.107-.213.053-.4-.027-.56-.08-.16-.72-1.733-.986-2.373-.26-.624-.524-.54-.72-.55l-.613-.01c-.213 0-.56.08-.853.4-.293.32-1.12 1.093-1.12 2.666 0 1.573 1.146 3.093 1.306 3.306.16.213 2.253 3.44 5.46 4.826.763.33 1.36.527 1.824.674.767.244 1.464.21 2.016.127.615-.092 1.89-.773 2.156-1.52.266-.746.266-1.386.186-1.52-.08-.133-.293-.213-.613-.373Z" />
      </svg>
    </a>
  );
}
