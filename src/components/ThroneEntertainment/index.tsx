import React, { useState } from "react";
import {
  FaToiletPaper,
  FaPumpSoap,
  FaCrown,
  FaRedo,
  FaDice,
  FaCheck,
  FaBolt,
  FaUserSecret,
  FaTrophy,
  FaShieldAlt,
  FaThLarge,
} from "react-icons/fa";
import { getCurrentLanguage, translate } from "../../languages/translator";
import { AudioService } from "../../utils/audio";
import { AchievementService } from "../../utils/achievements";
import { FlappyCacoGame } from "../ThroneArcade/FlappyCacoGame";
import { BossDodgeGame } from "../ThroneArcade/BossDodgeGame";
import { CashRushGame } from "../ThroneArcade/CashRushGame";
import { ThroneDefenseGame } from "../ThroneArcade/ThroneDefenseGame";
import { Throne2048Game } from "../ThroneArcade/Throne2048Game";

type ArcadeTab = "flappy" | "dodge" | "reflex" | "td" | "g2048" | "extras";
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
    td: readBest("cocoladora_td_best"),
    g2048: readBest("cocoladora_2048_best"),
  }));

  const [paperSheetsPulled, setPaperSheetsPulled] = useState(0);
  const [metersUnrolled, setMetersUnrolled] = useState(0);
  const [pullPulse, setPullPulse] = useState(false);
  const [currentBottleIdx, setCurrentBottleIdx] = useState(0);
  const [quizAnswers, setQuizAnswers] = useState<Record<number, number>>({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);

  const pullPaper = () => {
    AudioService.playPaperTear();
    const nextCount = paperSheetsPulled + 1;
    setPaperSheetsPulled(nextCount);
    setMetersUnrolled(Number((nextCount * 0.12).toFixed(2)));
    setPullPulse(true);
    setTimeout(() => setPullPulse(false), 220);
    if (nextCount === 25) AchievementService.unlock("roll_master");
  };

  const resetPaper = () => {
    AudioService.playFlush();
    setPaperSheetsPulled(0);
    setMetersUnrolled(0);
  };

  const isEn = getCurrentLanguage() === "en";

  const shampooBottles = isEn
    ? [
        {
          name: "Bio-Elixir Ultra Complex 9000",
          type: "Revitalizing Shampoo with Boss Tears Extract",
          instructions:
            "Directions: Apply to wet hair, massage while daydreaming about quitting, and rinse with warm water. Repeat if it was a rough sprint.",
          ingredients: [
            "Aqua (Water)",
            "Sodium Laureth Sulfate",
            "Cocamidopropyl Betaine",
            "Glycerin",
            "Strong Office Coffee Extract",
            "Disodium EDTA",
            "Methylchloroisothiazolinone",
            "Pure Corporate Anxiety (0.05%)",
            "Parfum (Friday Afternoon Scent)",
            "Citric Acid",
          ],
          warning:
            "Caution: Do not ingest during work hours. If eyes sting, keep reading this label.",
        },
        {
          name: "Dermo-Therapy Zero Stress & Glow",
          type: "Rebuilding Conditioner for Hair & Missed Deadlines",
          instructions:
            "Directions: Leave on for 3 minutes while scrolling Instagram guilt-free.",
          ingredients: [
            "Aqua",
            "Cetearyl Alcohol",
            "Dimethicone",
            "Behentrimonium Chloride",
            "Absolute Silence Extract",
            "Argan Oil & Paid Bills",
            "Polyquaternium-10",
            "Panthenol",
            "Phenoxyethanol",
          ],
          warning:
            "In case of contact with alignment meetings, rinse immediately.",
        },
        {
          name: "Lavender & Peace of Mind Hand Wash",
          type: "Moisturizing Gel with Micro-Beads of Wisdom",
          instructions:
            "Apply a small amount to hands and work into a rich lather before heading back to Slack.",
          ingredients: [
            "Aqua",
            "Sodium Lauroyl Sarcosinate",
            "Aloe Barbadensis Leaf Juice",
            "Wild Lavender Extract",
            "Tocopheryl Acetate (Vitamin E)",
            "Zinc Pyrithione",
            "Hope of an Annual Bonus (Traces)",
            "Linalool",
          ],
          warning:
            "External use only. Avoid venting about management near open microphones.",
        },
      ]
    : [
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
    setCurrentBottleIdx((currentBottleIdx + 1) % shampooBottles.length);
    AchievementService.unlock("shampoo_reader");
  };

  const quizQuestions = isEn
    ? [
        {
          question: "What is your main goal when heading to the restroom?",
          options: [
            { text: "Hit my daily paid-throne earnings target", points: "corporativo" },
            { text: "Peace, quiet, and absolute silence", points: "monge" },
            {
              text: "Scroll TikTok and forget I have a job",
              points: "tiktoker",
            },
            {
              text: "Dodge that meeting that could have been an email",
              points: "ninja",
            },
          ],
        },
        {
          question: "How long does your average session last?",
          options: [
            { text: "5 to 10 min (quick and surgical)", points: "ninja" },
            {
              text: "15 to 20 min (enough to finish a long YouTube video)",
              points: "tiktoker",
            },
            {
              text: "25 to 40 min (my legs have lost all feeling)",
              points: "monge",
            },
            {
              text: "Just long enough to earn at least $5 on the clock",
              points: "corporativo",
            },
          ],
        },
        {
          question: "How do you react when someone knocks on the door?",
          options: [
            {
              text: "Cough immediately to prove I am alive",
              points: "ninja",
            },
            { text: "Ignore it and keep watching reels on mute", points: "tiktoker" },
            { text: "'Occupied!' with confident CEO energy", points: "corporativo" },
            {
              text: "Take a deep breath and practice inner patience",
              points: "monge",
            },
          ],
        },
      ]
    : [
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
      const opt = quizQuestions[Number(qIdx)].options[optIdx];
      if (opt) scores[opt.points] = (scores[opt.points] || 0) + 1;
    });

    let topType = "corporativo";
    let max = -1;
    Object.entries(scores).forEach(([type, val]) => {
      if (val > max) {
        max = val;
        topType = type;
      }
    });

    const personas = isEn
      ? {
          corporativo: {
            title: "The Throne Investor 📈",
            desc: "You don't just take a restroom break — you execute a strategic capital reallocation on company time. Every minute compounds with interest.",
          },
          monge: {
            title: "The Stall Monk 🧘‍♂️",
            desc: "To you, the restroom is a sacred decompression temple. The outside world can burn, yet supreme peace reigns inside this cubicle.",
          },
          tiktoker: {
            title: "The Algorithm Curator 📱",
            desc: "You stepped in for a 2-minute break and somehow watched 4 woodworking tutorials and a skillet cake recipe. Your legs are numb, but dopamine is thriving.",
          },
          ninja: {
            title: "The Office Phantom 🥷",
            desc: "Nobody ever sees you enter or leave. You slip into the shadows to dodge pointless meetings and reappear as if nothing happened.",
          },
        }
      : {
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
    <section className="w-full max-w-5xl mx-auto px-4 sm:px-6">
      <div className="print-sheet text-ink p-4 sm:p-7">
        {/* Clean Header + Record Strip */}
        <div className="flex flex-col md:flex-row md:items-end justify-between pb-4 border-b-2 border-ink/10 mb-5 gap-3">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl text-ink font-bold leading-tight">
              {translate("arcadeTitle")} 🕹️
            </h2>
            <p className="text-sm text-secondary-light mt-1">
              {translate("arcadeSubtitle")}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-typewriter font-bold">
            <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-paper border-2 border-ink text-ink tabular-nums">
              <FaTrophy className="text-primary" size={10} />
              <span>Flappy {bests.flappy}</span>
            </span>
            <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-paper border-2 border-ink text-ink tabular-nums">
              <span>
                {translate("arcadeDodgeShort")} {bests.dodge}
              </span>
            </span>
            <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-paper border-2 border-ink text-ink tabular-nums">
              <span>
                {translate("arcadeReflexShort")} {bests.reflex}
              </span>
            </span>
            <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-paper border-2 border-ink text-ink tabular-nums">
              <span>TD {bests.td}</span>
            </span>
            <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-paper border-2 border-ink text-ink tabular-nums">
              <span>2048 {bests.g2048}</span>
            </span>
          </div>
        </div>

        {/* 5 Playable Games + Classic Extras Cartridge Bar */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 mb-6">
          <button
            type="button"
            onClick={() => {
              AudioService.playPop();
              setActiveTab("flappy");
            }}
            className={`min-h-[44px] flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-xl border-2 border-ink text-xs font-bold transition-all ${
              activeTab === "flappy"
                ? "bg-gold text-ink shadow-[2px_2px_0_#1E1814]"
                : "bg-paper text-ink/75 hover:text-ink hover:bg-paper-deep"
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
            className={`min-h-[44px] flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-xl border-2 border-ink text-xs font-bold transition-all ${
              activeTab === "dodge"
                ? "bg-gold text-ink shadow-[2px_2px_0_#1E1814]"
                : "bg-paper text-ink/75 hover:text-ink hover:bg-paper-deep"
            }`}
          >
            <FaUserSecret className="shrink-0" size={12} />
            <span className="truncate">{translate("arcadeDodge")}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              AudioService.playPop();
              setActiveTab("reflex");
            }}
            className={`min-h-[44px] flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-xl border-2 border-ink text-xs font-bold transition-all ${
              activeTab === "reflex"
                ? "bg-gold text-ink shadow-[2px_2px_0_#1E1814]"
                : "bg-paper text-ink/75 hover:text-ink hover:bg-paper-deep"
            }`}
          >
            <FaBolt className="shrink-0" size={11} />
            <span className="truncate">{translate("arcadeReflex")}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              AudioService.playPop();
              setActiveTab("td");
            }}
            className={`min-h-[44px] flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-xl border-2 border-ink text-xs font-bold transition-all ${
              activeTab === "td"
                ? "bg-gold text-ink shadow-[2px_2px_0_#1E1814]"
                : "bg-paper text-ink/75 hover:text-ink hover:bg-paper-deep"
            }`}
          >
            <FaShieldAlt className="shrink-0" size={11} />
            <span className="truncate">{translate("arcadeTD")}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              AudioService.playPop();
              setActiveTab("g2048");
            }}
            className={`min-h-[44px] flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-xl border-2 border-ink text-xs font-bold transition-all ${
              activeTab === "g2048"
                ? "bg-gold text-ink shadow-[2px_2px_0_#1E1814]"
                : "bg-paper text-ink/75 hover:text-ink hover:bg-paper-deep"
            }`}
          >
            <FaThLarge className="shrink-0" size={11} />
            <span className="truncate">{translate("arcade2048")}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              AudioService.playPop();
              setActiveTab("extras");
            }}
            className={`min-h-[44px] flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-xl border-2 border-ink text-xs font-bold transition-all ${
              activeTab === "extras"
                ? "bg-gold text-ink shadow-[2px_2px_0_#1E1814]"
                : "bg-paper text-ink/75 hover:text-ink hover:bg-paper-deep"
            }`}
          >
            <FaToiletPaper className="shrink-0" size={12} />
            <span className="truncate">{translate("arcadeClassics")}</span>
          </button>
        </div>

        {/* Game Views */}
        {activeTab === "flappy" && (
          <div className="animate-fade-in">
            <FlappyCacoGame
              onBestChange={(val) =>
                setBests((prev) => ({ ...prev, flappy: val }))
              }
            />
          </div>
        )}

        {activeTab === "dodge" && (
          <div className="animate-fade-in">
            <BossDodgeGame
              onBestChange={(val) =>
                setBests((prev) => ({ ...prev, dodge: val }))
              }
            />
          </div>
        )}

        {activeTab === "reflex" && (
          <div className="animate-fade-in">
            <CashRushGame
              onBestChange={(val) =>
                setBests((prev) => ({ ...prev, reflex: val }))
              }
            />
          </div>
        )}

        {activeTab === "td" && (
          <div className="animate-fade-in">
            <ThroneDefenseGame
              onBestChange={(val) =>
                setBests((prev) => ({ ...prev, td: val }))
              }
            />
          </div>
        )}

        {activeTab === "g2048" && (
          <div className="animate-fade-in">
            <Throne2048Game
              onBestChange={(val) =>
                setBests((prev) => ({ ...prev, g2048: val }))
              }
            />
          </div>
        )}

        {/* Classic Extras */}
        {activeTab === "extras" && (
          <div className="animate-fade-in">
            <div className="grid grid-cols-3 max-w-sm mx-auto bg-paper p-1 rounded-xl border-2 border-ink gap-1 mb-6">
              <button
                type="button"
                onClick={() => {
                  AudioService.playPop();
                  setClassicTab("paper");
                }}
                className={`py-1.5 px-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-colors ${
                  classicTab === "paper"
                    ? "bg-ink text-paper"
                    : "text-ink/70 hover:text-ink"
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
                className={`py-1.5 px-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-colors ${
                  classicTab === "shampoo"
                    ? "bg-ink text-paper"
                    : "text-ink/70 hover:text-ink"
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
                className={`py-1.5 px-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-colors ${
                  classicTab === "quiz"
                    ? "bg-ink text-paper"
                    : "text-ink/70 hover:text-ink"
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
                    aria-label={translate("pullPaperAria")}
                    className={`relative cursor-pointer transition-transform hover:scale-105 active:scale-95 focus:outline-none ${
                      pullPulse ? "animate-paper-pull" : ""
                    }`}
                  >
                    <div className="w-44 h-44 rounded-full bg-paper border-4 border-ink shadow-[4px_4px_0_#1E1814] flex flex-col items-center justify-center p-4 relative overflow-hidden">
                      <div className="w-14 h-14 rounded-full bg-paper-deep border-2 border-ink flex items-center justify-center">
                        <span className="text-xl">🧻</span>
                      </div>
                      <div
                        className="absolute -bottom-1 w-28 bg-white border-x-2 border-t-2 border-ink transition-all duration-200 flex flex-col items-center justify-center font-typewriter text-[10px] font-bold text-ink"
                        style={{
                          height: `${Math.min(
                            92,
                            42 + (paperSheetsPulled % 10) * 5
                          )}px`,
                        }}
                      >
                        <span>{translate("pullPaperBtn")}</span>
                        <span className="text-xs leading-none mt-0.5">▼</span>
                      </div>
                    </div>
                  </button>
                </div>

                <div className="bg-ink text-paper px-6 py-3.5 rounded-xl border-2 border-ink flex items-center gap-6 mb-4">
                  <div>
                    <span className="block text-[11px] uppercase tracking-wider text-paper/65 font-semibold">
                      {translate("sheetsPulled")}
                    </span>
                    <span className="font-typewriter text-2xl sm:text-3xl font-bold text-gold-soft tabular-nums">
                      {paperSheetsPulled}
                    </span>
                  </div>
                  <div className="w-[1px] h-9 bg-paper/20" />
                  <div>
                    <span className="block text-[11px] uppercase tracking-wider text-paper/65 font-semibold">
                      {translate("metersUnrolled")}
                    </span>
                    <span className="font-typewriter text-2xl sm:text-3xl font-bold text-paper tabular-nums">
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
                    className="mt-4 inline-flex items-center gap-1.5 text-xs font-bold text-secondary-light hover:text-red-700"
                  >
                    <FaRedo size={11} />
                    <span>{translate("rewindRoll")}</span>
                  </button>
                )}
              </div>
            )}

            {classicTab === "shampoo" && (
              <div className="flex flex-col items-center py-2">
                <div className="w-full max-w-md bg-paper border-2 border-ink rounded-2xl p-5 sm:p-6 shadow-[4px_4px_0_#1E1814] text-left">
                  <div className="flex items-center justify-between text-[10px] font-typewriter uppercase tracking-widest text-primary font-bold pb-3 mb-3 border-b-2 border-ink/15">
                    <span>LABORATOIRES DE TRÔNE</span>
                    <span>
                      0{currentBottleIdx + 1}/0{shampooBottles.length}
                    </span>
                  </div>

                  <div className="mb-4">
                    <h3 className="font-display text-2xl text-ink font-bold leading-tight">
                      {shampooBottles[currentBottleIdx].name}
                    </h3>
                    <span className="text-xs text-primary font-semibold block mt-1 italic">
                      {shampooBottles[currentBottleIdx].type}
                    </span>
                  </div>

                  <div className="mb-4">
                    <span className="text-xs font-bold uppercase text-secondary-light block mb-1">
                      {translate("shampooInstructionsLabel")}
                    </span>
                    <p className="text-sm text-ink bg-white p-3 rounded-xl border border-ink/20 leading-relaxed">
                      {shampooBottles[currentBottleIdx].instructions}
                    </p>
                  </div>

                  <div className="mb-4">
                    <span className="text-xs font-bold uppercase text-secondary-light block mb-1">
                      {translate("shampooIngredientsLabel")}
                    </span>
                    <div className="bg-white p-3 rounded-xl border border-ink/20 font-typewriter text-[11px] leading-relaxed text-ink/85 max-h-36 overflow-y-auto">
                      {shampooBottles[currentBottleIdx].ingredients.join(" • ")}
                    </div>
                  </div>

                  <div className="text-xs text-ink bg-gold/25 p-3 rounded-xl border border-ink/25 italic">
                    {shampooBottles[currentBottleIdx].warning}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={nextBottle}
                  className="press-btn mt-5 py-2.5 px-6 rounded-xl text-sm font-bold bg-primary text-background flex items-center gap-2"
                >
                  <FaDice />
                  <span>{translate("nextBottle")}</span>
                </button>
              </div>
            )}

            {classicTab === "quiz" && (
              <div className="py-2">
                {!quizSubmitted ? (
                  <div className="flex flex-col gap-4 max-w-2xl mx-auto">
                    <div className="flex items-center justify-between gap-3 text-xs font-typewriter text-secondary-light">
                      <span>
                        {translate("quizProgress")}: {answeredCount}/{quizQuestions.length}
                      </span>
                      <div className="flex-1 max-w-[160px] h-2 bg-paper rounded-full overflow-hidden border border-ink">
                        <div
                          className="h-full bg-primary transition-all duration-300"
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
                        className="bg-paper p-4 sm:p-5 rounded-xl border-2 border-ink"
                      >
                        <h4 className="font-display text-lg text-ink font-bold mb-3">
                          {qIdx + 1}. {q.question}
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
                                className={`text-left p-3 rounded-xl border-2 text-sm font-medium transition-all flex items-center justify-between gap-3 ${
                                  selected
                                    ? "bg-gold border-ink text-ink font-bold shadow-[2px_2px_0_#1E1814]"
                                    : "bg-white border-ink/20 text-ink hover:border-ink"
                                }`}
                              >
                                <span>{opt.text}</span>
                                {selected && <FaCheck size={12} className="shrink-0" />}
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
                      className={`w-full py-3.5 px-6 rounded-xl text-base font-bold flex items-center justify-center gap-2 ${
                        isQuizComplete
                          ? "press-btn bg-primary text-background cursor-pointer"
                          : "bg-paper-deep text-secondary-light border-2 border-ink/20 cursor-not-allowed"
                      }`}
                    >
                      <FaCrown />
                      <span>{translate("revealPersona")}</span>
                    </button>
                  </div>
                ) : (
                  <div className="max-w-md mx-auto bg-paper border-2 border-ink rounded-2xl p-6 shadow-[4px_4px_0_#1E1814] text-center flex flex-col items-center animate-fade-in">
                    <div className="text-4xl mb-2">👑</div>
                    <h3 className="font-display text-2xl sm:text-3xl text-ink font-bold mb-2">
                      {getPersonaResult().title}
                    </h3>
                    <p className="text-sm sm:text-base text-ink/85 my-2 bg-white p-4 rounded-xl border-2 border-ink/15 leading-relaxed">
                      {getPersonaResult().desc}
                    </p>

                    <button
                      type="button"
                      onClick={resetQuiz}
                      className="press-btn mt-4 py-2.5 px-6 rounded-xl text-sm font-bold bg-gold text-ink flex items-center gap-2"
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
    </section>
  );
}
