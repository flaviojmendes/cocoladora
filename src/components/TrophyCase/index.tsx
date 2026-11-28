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
      {/* Crisp Trophy Utility Button */}
      <button
        type="button"
        onClick={() => {
          AudioService.playPop();
          setIsOpen(true);
        }}
        aria-label={translate("trophyCase")}
        className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg bg-background hover:bg-gold border-2 border-ink text-ink text-xs font-typewriter font-bold transition-colors"
      >
        <FaTrophy className="text-primary shrink-0" size={12} />
        <span className="tabular-nums">
          {unlockedCount}/{achievements.length}
        </span>
      </button>

      {/* Mobile-Safe Achievement Toast */}
      {toastAchievement && (
        <div className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-6 sm:bottom-6 z-50 sm:max-w-sm animate-fade-in">
          <div className="bg-ink text-paper border-2 border-ink rounded-xl p-4 shadow-[4px_4px_0_#E0A229] flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-lg bg-gold text-ink flex items-center justify-center text-2xl shrink-0">
              {toastAchievement.icon}
            </div>
            <div className="min-w-0">
              <span className="text-[10px] uppercase font-typewriter tracking-wider text-gold-soft font-bold block">
                {translate("achievementUnlocked")}
              </span>
              <h4 className="font-display text-lg text-paper font-bold leading-tight truncate">
                {translate(toastAchievement.titleKey)}
              </h4>
              <p className="text-xs text-paper/80 leading-snug mt-0.5">
                {translate(toastAchievement.descKey)}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Trophy Case Modal */}
      <Modal
        isOpen={isOpen}
        onClose={() => {
          AudioService.playPop();
          setIsOpen(false);
        }}
        title={translate("throneHallOfFame")}
      >
        <div className="flex flex-col gap-4">
          <div className="bg-paper p-4 rounded-xl border-2 border-ink">
            <div className="flex justify-between items-center mb-2 text-xs sm:text-sm">
              <span className="text-ink font-bold">
                {translate("conquestsUnlocked")}: {unlockedCount} /{" "}
                {achievements.length}
              </span>
              <span className="font-typewriter font-bold text-primary tabular-nums">
                {progressPercent}%
              </span>
            </div>
            <div className="w-full h-2.5 bg-white rounded-full overflow-hidden border border-ink">
              <div
                className="h-full bg-primary transition-all duration-500"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[55dvh] overflow-y-auto pr-0.5">
            {achievements.map((ach) => (
              <div
                key={ach.id}
                className={`p-3.5 rounded-xl border-2 flex items-start gap-3 ${
                  ach.unlocked
                    ? "bg-white border-ink text-ink shadow-[2px_2px_0_#1E1814]"
                    : "bg-paper border-ink/15 text-secondary-light opacity-75"
                }`}
              >
                <div
                  className={`w-10 h-10 rounded-lg border flex items-center justify-center text-xl shrink-0 ${
                    ach.unlocked
                      ? "bg-gold/30 border-ink"
                      : "bg-paper-deep border-ink/15"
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
                    <h5 className="font-display text-base font-bold leading-tight text-ink">
                      {translate(ach.titleKey)}
                    </h5>
                    {ach.unlocked && (
                      <FaCheckCircle className="text-emerald-700 text-xs shrink-0" />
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
