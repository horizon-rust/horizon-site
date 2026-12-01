import { permanentRedirect } from "next/navigation";

// Checkout is off: the shop is closed (council decision D31). Old checkout links land on /shop's notice.
export default function PayPage() {
  permanentRedirect("/shop");
}
