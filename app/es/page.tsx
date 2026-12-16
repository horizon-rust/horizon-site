import { HomePage } from "@/components/home-page";
import { format, getMessages, languageAlternates } from "@/components/i18n";
import { MC_VERSION, pageMetadata } from "@/components/site";

const { meta } = getMessages("es");

export const metadata = pageMetadata({
  title: format(meta.title, { mcVersion: MC_VERSION }),
  description: format(meta.description, { mcVersion: MC_VERSION }),
  path: "/es",
  locale: "es",
  languages: languageAlternates("/"),
});

export default function Home() {
  return <HomePage locale="es" />;
}
