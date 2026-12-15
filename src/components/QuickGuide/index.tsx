import { useEffect, useRef, useState } from "react";
import { FaArrowRight, FaQuestionCircle } from "react-icons/fa";
import { translate } from "../../languages/translator";

const guideKey = "cocoladora_quick_guide_v1";
const steps = [
  { title: "guideCalculate", body: "guideCalculateBody", image: "/caco.webp" },
  { title: "guideRadar", body: "guideRadarBody", image: "/sam.webp" },
  { title: "guideArcade", body: "guideArcadeBody", image: "/dora.webp" },
];

function firstVisit() {
  if (window.location.hash) return false;
  try {
    return !localStorage.getItem(guideKey);
  } catch {
    return true;
  }
}

export function QuickGuide() {
  const [open, setOpen] = useState(firstVisit);
  const [index, setIndex] = useState(0);
  const toggle = useRef<HTMLButtonElement>(null);
  const step = steps[index];
  const last = index === steps.length - 1;

  useEffect(() => {
    if (!open) return;
    try {
      localStorage.setItem(guideKey, "seen");
    } catch {
      // The guide still works when browser storage is disabled.
    }
  }, [open]);

  function dismiss() {
    setOpen(false);
    toggle.current?.focus({ preventScroll: true });
  }

  return (
    <div className="mt-2">
      <button
        ref={toggle}
        type="button"
        aria-expanded={open}
        aria-controls="quick-guide"
        className="inline-flex items-center gap-1.5 text-primary text-sm font-bold py-1 hover:underline"
        onClick={() => {
          if (open) dismiss();
          else {
            setIndex(0);
            setOpen(true);
          }
        }}
      >
        <FaQuestionCircle />
        {translate("guideTitle")}
      </button>
      <section
        id="quick-guide"
        hidden={!open}
        aria-label={translate("guideTitle")}
        className="print-sheet-sm mt-1.5 mb-2 px-3 py-2.5 sm:px-5 sm:py-4"
      >
        <div className="flex items-center gap-3 sm:gap-5">
          <img
            src={step.image}
            alt=""
            className="hidden min-[360px]:block w-14 h-16 sm:w-20 sm:h-20 object-contain shrink-0"
          />
          <div className="flex-1" aria-live="polite" aria-atomic="true">
            <h2 className="font-display font-bold text-lg sm:text-xl leading-tight">
              <span className="font-typewriter text-xs text-primary mr-2">
                {index + 1}/{steps.length}
              </span>
              {translate(step.title)}
            </h2>
            <p className="text-sm text-secondary-light mt-1">
              {translate(step.body)}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 mt-2 sm:mt-1">
          <button
            type="button"
            onClick={dismiss}
            className="text-secondary-light text-sm font-semibold py-2 mr-auto hover:underline"
          >
            {translate("guideSkip")}
          </button>
          {index > 0 && (
            <button
              type="button"
              onClick={() => setIndex(index - 1)}
              className="text-sm font-bold px-2 py-2 hover:underline"
            >
              {translate("guideBack")}
            </button>
          )}
          <button
            type="button"
            onClick={() => (last ? dismiss() : setIndex(index + 1))}
            className="press-btn bg-gold rounded-lg px-3 py-2 text-sm font-bold inline-flex items-center gap-2"
          >
            {translate(last ? "guideDone" : "guideNext")}
            {!last && <FaArrowRight size={12} />}
          </button>
        </div>
      </section>
    </div>
  );
}
