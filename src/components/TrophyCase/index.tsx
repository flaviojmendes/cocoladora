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
      {/* Compact Floating Island Trophy Pill */}
      <button
        type="button"
        onClick={() => {
          AudioService.playPop();
          setIsOpen(true);
        }}
        aria-label="Conquistas do Trono"
        className="inline-flex items-center gap-1.5 h-8 sm:h-9 px-2.5 sm:px-3 rounded-full bg-background/[0.07] hover:bg-background/[0.14] border border-background/[0.12] text-background text-xs font-semibold transition-all duration-300 ease-agency active:scale-95"
      >
        <FaTrophy className="text-gold-soft shrink-0" size={12} />
        <span className="hidden md:inline">{translate("trophyCase")}</span>
        <span className="bg-gold/25 text-gold-soft font-bold font-typewriter text-[11px] px-1.5 py-0.5 rounded-full tabular-nums">
          {unlockedCount}/{achievements.length}
        </span>
      </button>

      {/* Mobile-Safe Achievement Toast */}
      {toastAchievement && (
        <div className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-6 sm:bottom-6 z-50 sm:max-w-sm animate-fade-in">
          <div className="bezel-outer">
            <div className="bezel-dark-inner p-4 flex items-center gap-3.5 text-background">
              <div className="w-11 h-11 rounded-2xl bg-gold/20 border border-gold/30 flex items-center justify-center text-2xl shrink-0">
                {toastAchievement.icon}
              </div>
              <div className="min-w-0">
                <span className="text-[10px] uppercase font-typewriter tracking-widest text-gold-soft font-bold block">
                  {translate("achievementUnlocked")}
                </span>
                <h4 className="font-display text-lg text-background font-bold leading-tight truncate">
                  {translate(toastAchievement.titleKey)}
                </h4>
                <p className="text-xs text-background/75 leading-snug mt-0.5">
                  {translate(toastAchievement.descKey)}
                </p>
              </div>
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
        <div className="flex flex-col gap-5">
          {/* Progress Bar */}
          <div className="bg-background-dark/80 p-4 rounded-2xl border border-primary/15">
            <div className="flex justify-between items-center mb-2 text-xs sm:text-sm">
              <span className="text-secondary font-bold">
                {translate("conquestsUnlocked")}: {unlockedCount} /{" "}
                {achievements.length}
              </span>
              <span className="font-typewriter font-bold text-primary tabular-nums">
                {progressPercent}%
              </span>
            </div>
            <div className="w-full h-2.5 bg-white rounded-full overflow-hidden border border-primary/15">
              <div
                className="h-full bg-gradient-to-r from-primary via-gold to-gold-soft transition-all duration-700 ease-agency rounded-full"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>

          {/* Grid of Trophies */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[55dvh] overflow-y-auto pr-0.5">
            {achievements.map((ach) => (
              <div
                key={ach.id}
                className={`p-3.5 rounded-2xl border flex items-start gap-3 transition-all ${
                  ach.unlocked
                    ? "bg-white border-gold/50 text-secondary shadow-sm"
                    : "bg-background-dark/45 border-primary/10 text-secondary-light opacity-75"
                }`}
              >
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center text-xl shrink-0 ${
                    ach.unlocked ? "bg-amber-100/80" : "bg-background-dark"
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
                    <h5
                      className={`font-display text-base font-bold leading-tight ${
                        ach.unlocked ? "text-secondary" : "text-secondary-light"
                      }`}
                    >
                      {translate(ach.titleKey)}
                    </h5>
                    {ach.unlocked && (
                      <FaCheckCircle className="text-emerald-600 text-xs shrink-0" />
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
