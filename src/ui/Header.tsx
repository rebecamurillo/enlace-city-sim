import { useRef, useState } from "react";
import logoMark from "../assets/enlace-logo-mark.png";
import { ABOUT_LINK, BRAND_NAME, CLAIM } from "../copy";
import { AboutDialog } from "./AboutDialog";

export function Header() {
  const [aboutOpen, setAboutOpen] = useState(false);
  const aboutRef = useRef<HTMLButtonElement>(null);

  return (
    <header className="col-span-2 flex items-center gap-md px-lg bg-graphite border-b border-line">
      <img src={logoMark.src} alt="" className="h-6 w-6" />
      <span className="text-brand font-semibold">{BRAND_NAME}</span>
      <p className="flex-1 min-w-0 truncate text-claim text-pewter">{CLAIM}</p>
      <button
        type="button"
        ref={aboutRef}
        className="text-teal underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal"
        onClick={() => setAboutOpen(true)}
      >
        {ABOUT_LINK}
      </button>
      <AboutDialog
        open={aboutOpen}
        onClose={() => {
          setAboutOpen(false);
          aboutRef.current?.focus();
        }}
      />
    </header>
  );
}
