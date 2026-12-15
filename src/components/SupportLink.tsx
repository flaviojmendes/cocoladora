import { FaExternalLinkAlt } from "react-icons/fa";
import { SiKofi } from "react-icons/si";
import { translate } from "../languages/translator";

export function SupportLink() {
  return (
    <a
      href="https://ko-fi.com/flaviojmendes"
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex items-center gap-2 rounded-xl border border-primary/40 bg-gold-soft/25 px-3 py-2.5 text-sm font-bold text-ink transition-colors hover:bg-gold-soft focus-visible:outline-2 focus-visible:outline-primary"
    >
      <SiKofi className="shrink-0 text-red-700" size={21} />
      {translate("supportKofi")}
      <FaExternalLinkAlt size={11} className="text-primary shrink-0" />
      <span className="sr-only">{translate("supportNewTab")}</span>
    </a>
  );
}
