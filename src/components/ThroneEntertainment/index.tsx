import React, { useState } from "react";
import {
  FaToiletPaper,
  FaPumpSoap,
  FaCrown,
  FaRedo,
  FaDice,
  FaCheck,
  FaGamepad,
  FaBolt,
  FaUserSecret,
  FaTrophy,
} from "react-icons/fa";
import { translate } from "../../languages/translator";
import { AudioService } from "../../utils/audio";
import { AchievementService } from "../../utils/achievements";
import { FlappyCacoGame } from "../ThroneArcade/FlappyCacoGame";
import { BossDodgeGame } from "../ThroneArcade/BossDodgeGame";
import { CashRushGame } from "../ThroneArcade/CashRushGame";

type ArcadeTab = "flappy" | "dodge" | "reflex" | "extras";
type ClassicTab = "paper" | "shampoo" | "quiz";

function readBest(key: string): number {
  try {
    return parseInt(localStorage.getItem(key) || "0", 10) || 0;
  } catch {
    return 0;
  }
}

export function ThroneEntertainment() {
  const [activeTab, setActiveTab] = useState<ArcadeTab>("flappy");
  const [classicTab, setClassicTab] = useState<ClassicTab>("paper");

  const [bests, setBests] = useState(() => ({
    flappy: readBest("cocoladora_flappy_best"),
    dodge: readBest("cocoladora_dodge_best"),
    reflex: readBest("cocoladora_reflex_best"),
  }));

  // Classic Paper Roll State
  const [paperSheetsPulled, setPaperSheetsPulled] = useState(0);
  const [metersUnrolled, setMetersUnrolled] = useState(0);
  const [pullPulse, setPullPulse] = useState(false);

  // Shampoo Bottle State
  const [currentBottleIdx, setCurrentBottleIdx] = useState(0);

  // Quiz State
  const [quizAnswers, setQuizAnswers] = useState<Record<number, number>>({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);

  const pullPaper = () => {
    AudioService.playPaperTear();
    const nextCount = paperSheetsPulled + 1;
    setPaperSheetsPulled(nextCount);
    setMetersUnrolled(Number((nextCount * 0.12).toFixed(2)));
    setPullPulse(true);
    setTimeout(() => setPullPulse(false), 220);

    if (nextCount === 25) {
      AchievementService.unlock("roll_master");
    }
  };

  const resetPaper = () => {
    AudioService.playFlush();
    setPaperSheetsPulled(0);
    setMetersUnrolled(0);
  };

  const shampooBottles = [
    {
      name: "Bio-Elixir Ultra Complex 9000",
      type: "Shampoo Revitalizante com Extrato de Lágrimas de Chefe",
      instructions:
        "Modo de usar: Aplique nos cabelos molhados, massageie pensando na sua demissão e enxágue com água morna. Repita se o dia foi difícil.",
      ingredients: [
        "Aqua (Água)",
        "Sodium Laureth Sulfate",
        "Cocamidopropyl Betaine",
        "Glycerin",
        "Extrato de Café Forte",
        "Disodium EDTA",
        "Metilcloroisotiazolinona",
        "Pura Ansiedade Corporativa (0.05%)",
        "Parfum (Fragrância de Sexta-feira)",
        "Ácido Cítrico",
      ],
      warning:
        "Atenção: Não ingerir no expediente. Se os olhos arderem, continue lendo este rótulo.",
    },
    {
      name: "Dermo-Therapy Zero Stress & Glow",
      type: "Condicionador Reconstrutor de Fibras e Prazos Perdidos",
      instructions:
        "Modo de usar: Deixe agir por 3 minutos enquanto rola o feed do Instagram sem culpa.",
      ingredients: [
        "Aqua",
        "Cetearyl Alcohol",
        "Dimethicone",
        "Behentrimonium Chloride",
        "Extrato de Silêncio Absoluto",
        "Óleo de Argan e Boletos Pagos",
        "Polyquaternium-10",
        "Panthenol",
        "Phenoxyethanol",
      ],
      warning:
        "Em caso de contato com reuniões de alinhamento, lave imediatamente.",
    },
    {
      name: "Sabonete Líquido Lavanda & Paz Mental",
      type: "Gel de Banho Hidratante com Microesferas de Sabedoria",
      instructions:
        "Aplique uma pequena quantidade nas mãos e crie uma espuma densa antes de voltar para o computador.",
      ingredients: [
        "Aqua",
        "Sodium Lauroyl Sarcosinate",
        "Aloe Barbadensis Leaf Juice",
        "Extrato de Lavanda Silvestre",
        "Tocopheryl Acetate (Vitamina E)",
        "Zinco Piritiona",
        "Esperança de Bônus Anual (Traços)",
        "Linalool",
      ],
      warning:
        "Uso externo. Evite falar mal da empresa perto de microfones abertos.",
    },
  ];

  const nextBottle = () => {
    AudioService.playPop();
    const next = (currentBottleIdx + 1) % shampooBottles.length;
    setCurrentBottleIdx(next);
    AchievementService.unlock("shampoo_reader");
  };

  const quizQuestions = [
    {
      question: "Qual o seu objetivo principal ao entrar no banheiro?",
      options: [
        { text: "Bater meta de faturamento no trono", points: "corporativo" },
        { text: "Paz, sossego e silêncio absoluto", points: "monge" },
        {
          text: "Rolar TikTok e esquecer que tenho um emprego",
          points: "tiktoker",
        },
        {
          text: "Evitar aquela reunião que podia ser um e-mail",
          points: "ninja",
        },
      ],
    },
    {
      question: "Quanto tempo dura sua sessão média?",
      options: [
        { text: "5 a 10 min (rápido e cirúrgico)", points: "ninja" },
        {
          text: "15 a 20 min (o tempo de terminar um vídeo longo)",
          points: "tiktoker",
        },
        {
          text: "25 a 40 min (as pernas já perderam a sensibilidade)",
          points: "monge",
        },
        {
          text: "O tempo suficiente para lucrar pelo menos R$ 15,00",
          points: "corporativo",
        },
      ],
    },
    {
      question: "Qual sua postura quando alguém bate na porta?",
      options: [
        {
          text: "Tosso imediatamente pra provar que estou vivo",
          points: "ninja",
        },
        { text: "Ignoro e continuo vendo reels no mudo", points: "tiktoker" },
        { text: "'Ocupado!', com voz confiante de CEO", points: "corporativo" },
        {
          text: "Respiro fundo e agradeço pelo momento de paciência",
          points: "monge",
        },
      ],
    },
  ];

  const handleSelectQuizOption = (qIdx: number, optIdx: number) => {
    AudioService.playPop();
    setQuizAnswers((prev) => ({ ...prev, [qIdx]: optIdx }));
  };

  const calculatePersonaResult = () => {
    AudioService.playTada();
    setQuizSubmitted(true);
    AchievementService.unlock("throne_persona");
  };

  const resetQuiz = () => {
    AudioService.playPop();
    setQuizAnswers({});
    setQuizSubmitted(false);
  };

  const getPersonaResult = () => {
    const scores: Record<string, number> = {
      corporativo: 0,
      monge: 0,
      tiktoker: 0,
      ninja: 0,
    };
    Object.entries(quizAnswers).forEach(([qIdx, optIdx]) => {
      const q = quizQuestions[Number(qIdx)];
      const opt = q.options[optIdx];
      if (opt) {
        scores[opt.points] = (scores[opt.points] || 0) + 1;
      }
    });

    let topType = "corporativo";
    let max = -1;
    Object.entries(scores).forEach(([type, val]) => {
      if (val > max) {
        max = val;
        topType = type;
      }
    });

    const personas = {
      corporativo: {
        title: "O Investidor do Trono 📈",
        desc: "Você não vai ao banheiro, você realiza uma alocação estratégica de capital corporativo em tempo ocioso. Cada minuto é faturado com juros e correção monetária.",
      },
      monge: {
        title: "O Monge da Cabine 🧘‍♂️",
        desc: "Para você, o banheiro é um templo sagrado de descompressão. O mundo exterior pode desabar, mas dentro deste cubículo reina a paz suprema.",
      },
      tiktoker: {
        title: "O Curador de Algoritmos 📱",
        desc: "Você entrou pra uma pausa de 2 minutos e agora já assistiu a 4 tutorias de marcenaria e uma receita de bolo na frigideira. Suas pernas estão dormentes, mas a dopamina está alta.",
      },
      ninja: {
        title: "O Fantasma da Firma 🥷",
        desc: "Ninguém nunca te vê entrando ou saindo. Você entra nas sombras para escapar de reuniões inúteis e reaparece como se nada tivesse acontecido.",
      },
    };

    return personas[topType as keyof typeof personas] || personas.corporativo;
  };

  const answeredCount = Object.keys(quizAnswers).length;
  const isQuizComplete = answeredCount === quizQuestions.length;

  return (
    <section className="w-full max-w-6xl mx-auto px-4 sm:px-6">
      <div className="bezel-outer">
        <div className="bezel-inner text-secondary p-5 sm:p-8 lg:p-10">
          {/* Header + Personal High-Score Strip */}
          <div className="flex flex-col lg:flex-row lg:items-end justify-between pb-5 border-b border-primary/15 mb-6 gap-4">
            <div>
              <span className="inline-flex items-center gap-1.5 text-[10px] font-typewriter uppercase tracking-[0.2em] text-primary font-bold mb-1.5">
                <FaGamepad />
                <span>{translate("arcadeEyebrow")}</span>
              </span>
              <h2 className="font-display text-2xl sm:text-4xl text-secondary font-bold leading-tight tracking-tight">
                {translate("arcadeTitle")} 🕹️
              </h2>
              <p className="text-sm sm:text-base text-secondary-light mt-1 max-w-xl">
                {translate("arcadeSubtitle")}
              </p>
            </div>

            {/* Personal Arcade Record Pills */}
            <div className="flex flex-wrap items-center gap-2 text-xs font-typewriter">
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-espresso-soft text-gold-soft font-bold tabular-nums">
                <FaTrophy size={11} />
                <span>Flappy: {bests.flappy}</span>
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-background-dark border border-primary/15 text-primary-dark font-bold tabular-nums">
                <span>Chefe: {bests.dodge}</span>
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-background-dark border border-primary/15 text-primary-dark font-bold tabular-nums">
                <span>30s: {bests.reflex}</span>
              </span>
            </div>
          </div>

          {/* 4-Way Mobile-Safe Arcade Switcher */}
          <div className="grid grid-cols-2 sm:grid-cols-4 bg-background-dark p-1.5 rounded-2xl border border-primary/15 gap-1.5 mb-7">
            <button
              type="button"
              onClick={() => {
                AudioService.playPop();
                setActiveTab("flappy");
              }}
              className={`min-h-[44px] flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all duration-300 ease-agency ${
                activeTab === "flappy"
                  ? "bg-primary text-background shadow-md"
                  : "text-secondary-light hover:text-secondary"
              }`}
            >
              <span>🪽</span>
              <span className="truncate">{translate("arcadeFlappy")}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                AudioService.playPop();
                setActiveTab("dodge");
              }}
              className={`min-h-[44px] flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all duration-300 ease-agency ${
                activeTab === "dodge"
                  ? "bg-primary text-background shadow-md"
                  : "text-secondary-light hover:text-secondary"
              }`}
            >
              <FaUserSecret className="shrink-0" size={13} />
              <span className="truncate">{translate("arcadeDodge")}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                AudioService.playPop();
                setActiveTab("reflex");
              }}
              className={`min-h-[44px] flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all duration-300 ease-agency ${
                activeTab === "reflex"
                  ? "bg-primary text-background shadow-md"
                  : "text-secondary-light hover:text-secondary"
              }`}
            >
              <FaBolt className="shrink-0" size={12} />
              <span className="truncate">{translate("arcadeReflex")}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                AudioService.playPop();
                setActiveTab("extras");
              }}
              className={`min-h-[44px] flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all duration-300 ease-agency ${
                activeTab === "extras"
                  ? "bg-primary text-background shadow-md"
                  : "text-secondary-light hover:text-secondary"
              }`}
            >
              <FaToiletPaper className="shrink-0" size={13} />
              <span className="truncate">{translate("arcadeClassics")}</span>
            </button>
          </div>

          {/* GAME 1: Flappy Caco */}
          {activeTab === "flappy" && (
            <div className="animate-fade-in">
              <FlappyCacoGame
                onBestChange={(val) =>
                  setBests((prev) => ({ ...prev, flappy: val }))
                }
              />
            </div>
          )}

          {/* GAME 2: Boss Dodge */}
          {activeTab === "dodge" && (
            <div className="animate-fade-in">
              <BossDodgeGame
                onBestChange={(val) =>
                  setBests((prev) => ({ ...prev, dodge: val }))
                }
              />
            </div>
          )}

          {/* GAME 3: Cash Rush 30s */}
          {activeTab === "reflex" && (
            <div className="animate-fade-in">
              <CashRushGame
                onBestChange={(val) =>
                  setBests((prev) => ({ ...prev, reflex: val }))
                }
              />
            </div>
          )}

          {/* CLASSIC EXTRAS: Infinite Roll, Shampoo Reader, Persona Quiz */}
          {activeTab === "extras" && (
            <div className="animate-fade-in">
              <div className="grid grid-cols-3 max-w-md mx-auto bg-background-dark/80 p-1 rounded-full border border-primary/15 gap-1 mb-6">
                <button
                  type="button"
                  onClick={() => {
                    AudioService.playPop();
                    setClassicTab("paper");
                  }}
                  className={`py-1.5 px-2 rounded-full text-xs font-bold flex items-center justify-center gap-1.5 transition-colors ${
                    classicTab === "paper"
                      ? "bg-espresso-soft text-gold-soft shadow-sm"
                      : "text-secondary-light hover:text-secondary"
                  }`}
                >
                  <FaToiletPaper size={11} />
                  <span>{translate("tabPaperShort")}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    AudioService.playPop();
                    setClassicTab("shampoo");
                  }}
                  className={`py-1.5 px-2 rounded-full text-xs font-bold flex items-center justify-center gap-1.5 transition-colors ${
                    classicTab === "shampoo"
                      ? "bg-espresso-soft text-gold-soft shadow-sm"
                      : "text-secondary-light hover:text-secondary"
                  }`}
                >
                  <FaPumpSoap size={11} />
                  <span>{translate("tabShampooShort")}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    AudioService.playPop();
                    setClassicTab("quiz");
                  }}
                  className={`py-1.5 px-2 rounded-full text-xs font-bold flex items-center justify-center gap-1.5 transition-colors ${
                    classicTab === "quiz"
                      ? "bg-espresso-soft text-gold-soft shadow-sm"
                      : "text-secondary-light hover:text-secondary"
                  }`}
                >
                  <FaCrown size={11} />
                  <span>{translate("tabQuizShort")}</span>
                </button>
              </div>

              {classicTab === "paper" && (
                <div className="flex flex-col items-center justify-center py-3 text-center">
                  <div className="relative mb-6 select-none">
                    <button
                      type="button"
                      onClick={pullPaper}
                      aria-label="Puxar folha de papel higiênico"
                      className={`relative cursor-pointer transition-transform duration-300 ease-agency hover:scale-105 active:scale-95 focus:outline-none ${
                        pullPulse ? "animate-paper-pull" : ""
                      }`}
                    >
                      <div className="w-44 h-44 rounded-full bg-gradient-to-br from-[#fffef8] to-[#f1e7ce] border-[6px] border-primary/80 shadow-xl flex flex-col items-center justify-center p-4 relative overflow-hidden">
                        <div className="w-14 h-14 rounded-full bg-background-dark border-4 border-primary/50 shadow-inner flex items-center justify-center">
                          <span className="text-xl">🧻</span>
                        </div>
                        <div
                          className="absolute -bottom-1 w-28 bg-white border-x border-t border-primary/30 rounded-t-sm shadow-md transition-all duration-200 flex flex-col items-center justify-center font-typewriter text-[10px] font-bold text-primary/80"
                          style={{
                            height: `${Math.min(
                              92,
                              42 + (paperSheetsPulled % 10) * 5
                            )}px`,
                          }}
                        >
                          <span>PUXAR</span>
                          <span className="text-xs leading-none mt-0.5">▼</span>
                        </div>
                      </div>
                    </button>
                  </div>

                  <div className="bg-espresso-soft text-background px-6 py-4 rounded-2xl border border-primary/25 shadow-lg flex items-center gap-6 mb-4">
                    <div>
                      <span className="block text-[11px] uppercase tracking-wider text-background/60 font-semibold">
                        {translate("sheetsPulled")}
                      </span>
                      <span className="font-typewriter text-2xl sm:text-3xl font-bold text-gold-soft tabular-nums">
                        {paperSheetsPulled}
                      </span>
                    </div>
                    <div className="w-[1px] h-9 bg-background/15" />
                    <div>
                      <span className="block text-[11px] uppercase tracking-wider text-background/60 font-semibold">
                        {translate("metersUnrolled")}
                      </span>
                      <span className="font-typewriter text-2xl sm:text-3xl font-bold text-background tabular-nums">
                        {metersUnrolled} m
                      </span>
                    </div>
                  </div>

                  <p className="text-sm text-secondary-light max-w-md">
                    {translate("paperFidgetDesc")}
                  </p>

                  {paperSheetsPulled > 0 && (
                    <button
                      type="button"
                      onClick={resetPaper}
                      className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-secondary-light hover:text-red-700 px-3 py-1.5 rounded-full hover:bg-red-50 transition-colors"
                    >
                      <FaRedo size={11} />
                      <span>{translate("rewindRoll")}</span>
                    </button>
                  )}
                </div>
              )}

              {classicTab === "shampoo" && (
                <div className="flex flex-col items-center py-2">
                  <div className="w-full max-w-md bg-white border-2 border-primary/30 rounded-[1.5rem] p-5 sm:p-7 shadow-lg relative text-left">
                    <div className="flex items-center justify-between text-[10px] font-typewriter uppercase tracking-[0.2em] text-primary font-bold pb-3 mb-4 border-b border-primary/15">
                      <span>LABORATOIRES DE TRÔNE</span>
                      <span>
                        0{currentBottleIdx + 1}/0{shampooBottles.length}
                      </span>
                    </div>

                    <div className="mb-5">
                      <h3 className="font-display text-2xl sm:text-3xl text-secondary font-bold leading-tight">
                        {shampooBottles[currentBottleIdx].name}
                      </h3>
                      <span className="text-xs sm:text-sm text-primary font-medium block mt-1 italic">
                        {shampooBottles[currentBottleIdx].type}
                      </span>
                    </div>

                    <div className="mb-4">
                      <span className="text-xs font-bold uppercase tracking-wider text-secondary-light block mb-1.5">
                        Instruções
                      </span>
                      <p className="text-sm text-secondary bg-background-dark/60 p-3.5 rounded-xl border border-primary/10 leading-relaxed">
                        {shampooBottles[currentBottleIdx].instructions}
                      </p>
                    </div>

                    <div className="mb-4">
                      <span className="text-xs font-bold uppercase tracking-wider text-secondary-light block mb-1.5">
                        Composição Química / Ingredients
                      </span>
                      <div className="bg-background-dark/35 p-3.5 rounded-xl border border-primary/10 font-typewriter text-[11px] leading-relaxed text-secondary/85 max-h-36 overflow-y-auto">
                        {shampooBottles[currentBottleIdx].ingredients.join(" • ")}
                      </div>
                    </div>

                    <div className="text-xs text-primary-dark bg-amber-50/90 p-3 rounded-xl border border-gold/30 italic">
                      {shampooBottles[currentBottleIdx].warning}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={nextBottle}
                    className="mt-6 min-h-[44px] py-2.5 px-6 rounded-full text-sm sm:text-base font-bold bg-primary hover:bg-primary-dark text-background shadow-md transition-all duration-300 ease-agency active:scale-95 flex items-center gap-2"
                  >
                    <FaDice />
                    <span>{translate("nextBottle")}</span>
                  </button>
                </div>
              )}

              {classicTab === "quiz" && (
                <div className="py-2">
                  {!quizSubmitted ? (
                    <div className="flex flex-col gap-5 max-w-2xl mx-auto">
                      <div className="flex items-center justify-between gap-3 text-xs font-typewriter text-secondary-light">
                        <span>
                          Progresso: {answeredCount}/{quizQuestions.length}
                        </span>
                        <div className="flex-1 max-w-[180px] h-2 bg-background-dark rounded-full overflow-hidden">
                          <div
                            className="h-full bg-primary transition-all duration-500 ease-agency rounded-full"
                            style={{
                              width: `${
                                (answeredCount / quizQuestions.length) * 100
                              }%`,
                            }}
                          />
                        </div>
                      </div>

                      {quizQuestions.map((q, qIdx) => (
                        <div
                          key={qIdx}
                          className="bg-white p-4 sm:p-6 rounded-2xl border border-primary/15 shadow-sm"
                        >
                          <span className="font-typewriter text-[11px] uppercase tracking-wider text-primary font-bold block mb-1">
                            Pergunta 0{qIdx + 1} / 0{quizQuestions.length}
                          </span>
                          <h4 className="font-display text-lg sm:text-xl text-secondary font-bold mb-3.5 leading-snug">
                            {q.question}
                          </h4>

                          <div className="flex flex-col gap-2">
                            {q.options.map((opt, optIdx) => {
                              const selected = quizAnswers[qIdx] === optIdx;
                              return (
                                <button
                                  key={optIdx}
                                  type="button"
                                  onClick={() =>
                                    handleSelectQuizOption(qIdx, optIdx)
                                  }
                                  className={`text-left p-3.5 rounded-xl border text-sm transition-all duration-200 flex items-center justify-between gap-3 ${
                                    selected
                                      ? "bg-primary/10 border-primary text-primary-dark font-bold shadow-sm"
                                      : "bg-[#fffdf9] border-primary/15 text-secondary hover:bg-background-dark/60"
                                  }`}
                                >
                                  <span>{opt.text}</span>
                                  <span
                                    className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 border ${
                                      selected
                                        ? "bg-primary border-primary text-background"
                                        : "border-primary/25"
                                    }`}
                                  >
                                    {selected && <FaCheck size={9} />}
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      ))}

                      <button
                        type="button"
                        disabled={!isQuizComplete}
                        onClick={calculatePersonaResult}
                        className={`w-full min-h-[48px] py-3.5 px-6 rounded-full text-base font-bold shadow-lg transition-all duration-300 ease-agency flex items-center justify-center gap-2 ${
                          isQuizComplete
                            ? "bg-primary hover:bg-primary-dark text-background active:scale-[0.98] cursor-pointer"
                            : "bg-background-dark text-secondary-light/60 cursor-not-allowed shadow-none"
                        }`}
                      >
                        <FaCrown />
                        <span>{translate("revealPersona")}</span>
                      </button>
                    </div>
                  ) : (
                    <div className="max-w-md mx-auto bg-espresso-soft text-background border border-gold/30 rounded-2xl p-6 sm:p-8 shadow-xl text-center flex flex-col items-center animate-fade-in">
                      <div className="w-16 h-16 rounded-2xl bg-gold/15 border border-gold/30 flex items-center justify-center text-3xl mb-4">
                        👑
                      </div>
                      <span className="font-typewriter text-[10px] uppercase tracking-[0.2em] text-gold-soft font-bold">
                        SEU ARQUÉTIPO DO TRONO
                      </span>
                      <h3 className="font-display text-2xl sm:text-3xl text-background font-bold my-2 leading-tight">
                        {getPersonaResult().title}
                      </h3>
                      <p className="text-sm sm:text-base text-background/80 my-3 bg-background/[0.06] p-4 rounded-xl border border-background/10 leading-relaxed">
                        {getPersonaResult().desc}
                      </p>

                      <button
                        type="button"
                        onClick={resetQuiz}
                        className="mt-4 min-h-[44px] py-2.5 px-6 rounded-full text-sm font-bold bg-gold hover:bg-gold-soft text-espresso shadow transition-colors flex items-center gap-2"
                      >
                        <FaRedo size={11} />
                        <span>{translate("retakeQuiz")}</span>
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
