import React, { useState, useEffect } from "react";
import { FaTrophy, FaLock, FaCheckCircle } from "react-icons/fa";
import { Achievement, AchievementService } from "../../utils/achievements";
import { translate } from "../../languages/translator";
import { Modal } from "../Modal";
import { AudioService } from "../../utils/audio";

export function TrophyCase() {
  const [isOpen, setIsOpen] = useState(false);
  const [achievements, setAchievements] = useState<Achievement[]>([]);
  const [toastAchievement, setToastAchievement] = useState<Achievement | null>(
    null
  );

  useEffect(() => {
    setAchievements(AchievementService.getAchievements());

    const unsubscribe = AchievementService.subscribe((unlockedAch) => {
      setAchievements(AchievementService.getAchievements());
      setToastAchievement(unlockedAch);
      setTimeout(() => {
        setToastAchievement(null);
      }, 5000);
    });

    return () => unsubscribe();
  }, []);

  const unlockedCount = achievements.filter((a) => a.unlocked).length;
  const progressPercent = Math.round(
    (unlockedCount / (achievements.length || 1)) * 100
  );

  return (
    <>
      <button
        type="button"
        onClick={() => {
          AudioService.playPop();
          setIsOpen(true);
        }}
        aria-label="Conquistas do Trono"
        className="inline-flex items-center gap-1.5 h-9 px-2.5 rounded-lg bg-white hover:bg-wall border border-grout shadow-sm text-ink text-xs font-typewriter font-semibold transition-colors"
      >
        <FaTrophy className="text-brass shrink-0" size={12} />
        <span className="tabular-nums">
          {unlockedCount}/{achievements.length}
        </span>
      </button>

      {toastAchievement && (
        <div className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-6 sm:bottom-6 z-50 sm:max-w-sm animate-fade-in">
          <div className="bg-ink text-white border border-white/10 rounded-2xl p-4 shadow-xl flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-primary text-white flex items-center justify-center text-2xl shrink-0">
              {toastAchievement.icon}
            </div>
            <div className="min-w-0">
              <span className="text-[10px] uppercase font-typewriter tracking-wider text-brass-light font-semibold block">
                {translate("achievementUnlocked")}
              </span>
              <h4 className="font-display text-lg text-white font-semibold leading-tight truncate">
                {translate(toastAchievement.titleKey)}
              </h4>
              <p className="text-xs text-white/75 leading-snug mt-0.5">
                {translate(toastAchievement.descKey)}
              </p>
            </div>
          </div>
        </div>
      )}

      <Modal
        isOpen={isOpen}
        onClose={() => {
          AudioService.playPop();
          setIsOpen(false);
        }}
        title={translate("throneHallOfFame")}
      >
        <div className="flex flex-col gap-4">
          <div className="bg-wall p-4 rounded-xl border border-grout">
            <div className="flex justify-between items-center mb-2 text-xs sm:text-sm">
              <span className="text-ink font-semibold">
                {translate("conquestsUnlocked")}: {unlockedCount} /{" "}
                {achievements.length}
              </span>
              <span className="font-typewriter font-semibold text-primary tabular-nums">
                {progressPercent}%
              </span>
            </div>
            <div className="w-full h-2 bg-white rounded-full overflow-hidden border border-grout">
              <div
                className="h-full bg-primary transition-all duration-500 rounded-full"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[55dvh] overflow-y-auto pr-0.5">
            {achievements.map((ach) => (
              <div
                key={ach.id}
                className={`p-3.5 rounded-xl border flex items-start gap-3 ${
                  ach.unlocked
                    ? "bg-white border-primary/30 text-ink shadow-sm"
                    : "bg-wall border-grout text-secondary-light opacity-75"
                }`}
              >
                <div
                  className={`w-10 h-10 rounded-lg border flex items-center justify-center text-xl shrink-0 ${
                    ach.unlocked
                      ? "bg-emerald-50 border-primary/20"
                      : "bg-background-dark border-grout"
                  }`}
                >
                  {ach.unlocked ? (
                    ach.icon
                  ) : (
                    <FaLock className="text-secondary-light/50 text-sm" />
                  )}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-1">
                    <h5 className="font-display text-base font-semibold leading-tight text-ink">
                      {translate(ach.titleKey)}
                    </h5>
                    {ach.unlocked && (
                      <FaCheckCircle className="text-primary text-xs shrink-0" />
                    )}
                  </div>
                  <p className="text-xs mt-1 leading-snug text-secondary-light">
                    {translate(ach.descKey)}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </Modal>
    </>
  );
}
