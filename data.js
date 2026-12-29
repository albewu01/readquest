/* =====================================================================
   1. CLASS 4W (23) & CLASS 4S (24) REAL ROSTER — ORDERED BY FIRST NAME
   ===================================================================== */
const RAW_STUDENTS = [
  // Class 4W (23 students)
  ["4W","Chan, Adrian",204,61,203,206,203],["4W","Young, Amelia",208,70,210,205,209],["4W","Wong, Ayu",201,54,204,198,201],
  ["4W","Li, Charlotte",178,11,180,176,178],["4W","Kan, Chester",183,18,185,182,182],["4W","Lam, Chloe",212,77,214,209,213],
  ["4W","Ng, Ethan",196,43,198,194,196],["4W","Ho, Hannah",206,66,208,207,203],["4W","Tam, Isaac",192,34,190,195,191],
  ["4W","Lau, Jasper",199,49,201,197,199],["4W","Cheung, Kayla",215,82,216,213,216],["4W","Mak, Leo",190,30,192,188,190],
  ["4W","Tse, Lucas",203,58,201,205,203],["4W","Wu, Martin",207,68,209,204,208],["4W","Chow, Maya",210,74,212,211,207],
  ["4W","Yuen, Nathan",194,38,196,193,193],["4W","Tang, Olivia",218,86,219,216,219],["4W","Fong, Owen",188,26,190,186,188],
  ["4W","Kwok, Ryan",197,45,195,199,197],["4W","Siu, Serena",205,63,207,204,204],["4W","Poon, Sophia",211,75,213,208,212],
  ["4W","Lu, William",181,15,183,180,180],["4W","Tsang, Zoe",200,51,202,199,199],
  // Class 4S (24 students)
  ["4S","Yip, Amelia",192,34,195,186,192],["4S","Baptiste, Andre",195,40,212,185,195],["4S","Yeung, Charlotte",200,51,207,209,178],
  ["4S","Liu, Clara",179,12,178,184,177],["4S","Li, Cody",195,40,193,189,201],["4S","Chan, Harvey",227,94,223,224,235],
  ["4S","Yeh, Hazel",193,36,194,205,186],["4S","Chan, Hewitt",209,70,199,213,209],["4S","Cheung, Ian",222,90,221,224,221],
  ["4S","Gu, Ivan",215,81,217,213,217],["4S","Lo, Jacque",183,18,177,193,184],["4S","Turnough, Jayden",186,22,191,172,190],
  ["4S","Kwan, Jorge",220,88,219,221,217],["4S","Chu, Kebius",197,45,199,200,192],["4S","Poon, Maren",189,28,192,179,190],
  ["4S","Leung, Moei",209,70,204,215,210],["4S","Cheung, Noah",180,14,172,184,180],["4S","Fang, Oliver",191,32,187,199,188],
  ["4S","Krapels, Pearl",223,91,237,220,215],["4S","Manrai, Ravya",207,66,203,209,208],["4S","Chan, Ronan",202,56,205,192,207],
  ["4S","Larsson, Skyler",193,36,192,194,192],["4S","Wang, Yi",211,74,204,221,212],["4S","Li, Yi Ki",218,85,220,216,218]
].map(([classId, name, rit, percentile, lit, info, vocab]) => ({ classId, name, rit, percentile, lit, info, vocab }));

function getFirstName(fullName) {
  if (!fullName) return "";
  if (fullName.includes(",")) return fullName.split(",")[1].trim();
  return fullName.trim().split(/\s+/)[0];
}

function formatFirstLastName(fullName) {
  if (!fullName) return "";
  if (fullName.includes(",")) {
    const parts = fullName.split(",");
    return `${parts[1].trim()} ${parts[0].trim()}`;
  }
  return fullName;
}

function buildInitialRoster() {
  const grouped = { "4W": [], "4S": [] };
  RAW_STUDENTS.forEach((s) => grouped[s.classId].push(s));

  const roster = [];
  ["4W", "4S"].forEach((cls) => {
    grouped[cls].sort((a, b) => getFirstName(a.name).localeCompare(getFirstName(b.name)));
    grouped[cls].forEach((s, idx) => {
      const num = String(idx + 1).padStart(2, "0");
      const code = `${cls}${num}`;
      const band =
        s.rit <= 185
          ? "eal-foundation"
          : s.rit <= 196
          ? "approaching-g4"
          : s.rit <= 209
          ? "core-g4"
          : "stretch-g4";

      const strands = [
        { name: "Informational Text", score: s.info },
        { name: "Literature", score: s.lit },
        { name: "Vocabulary Use & Functions", score: s.vocab }
      ].sort((a, b) => a.score - b.score);

      const seed = idx + (cls === "4S" ? 7 : 3);
      const hintsByStrategy = {};
      let hintsUsed = 0;
      if (band === "eal-foundation") {
        hintsByStrategy["Monitoring Comprehension"] = 2 + (seed % 2);
        hintsByStrategy["Visualizing"] = 1 + (seed % 2);
        hintsByStrategy["Determining Importance"] = seed % 2;
      } else if (band === "approaching-g4" || band === "core-g4") {
        const topStrat =
          strands[0].name === "Literature"
            ? "Making Inferences"
            : strands[0].name === "Informational Text"
            ? "Determining Importance"
            : "Monitoring Comprehension";
        const secondStrat = seed % 2 === 0 ? "Summarizing" : "Questioning";
        hintsByStrategy[topStrat] = 1 + (seed % 3);
        if (seed % 3 !== 0) hintsByStrategy[secondStrat] = 1;
      } else {
        if (seed % 3 === 0) hintsByStrategy["Connecting"] = 1;
        else if (seed % 4 === 0) hintsByStrategy["Making Inferences"] = 1;
      }
      Object.keys(hintsByStrategy).forEach((k) => {
        if (hintsByStrategy[k] <= 0) delete hintsByStrategy[k];
        else hintsUsed += hintsByStrategy[k];
      });

      let hintlessStreak = 0;
      if (band === "stretch-g4") {
        hintlessStreak = 2 + (seed % 4);
      } else if (band === "core-g4") {
        hintlessStreak = s.rit >= 205 ? 3 + (seed % 2) : seed % 3;
      } else if (band === "approaching-g4") {
        hintlessStreak = seed % 3;
      } else {
        hintlessStreak = seed % 4 === 0 ? 1 : 0;
      }

      roster.push({
        id: code,
        qrCode: code,
        classId: cls,
        name: s.name,
        rit: s.rit,
        percentile: s.percentile,
        lit: s.lit,
        info: s.info,
        vocab: s.vocab,
        band,
        priorityStrand: strands[0].name,
        ealMode: band === "eal-foundation",
        dyslexiaMode: false,
        l1: "zh",
        completedActivities: [],
        seenPassageTitles: [],
        activityBestScores: {},
        passedDailyPassage: false,
        qualityHookSubmitted: false,
        arcadeUnlocked: false,
        arcadeSeen: { wordle: [], wordsearch: [], hive: [], morpheme: [], connections: [], cloze: [] },
        arcadeIteration: { wordle: 1, wordsearch: 1, hive: 1, morpheme: 1, connections: 1, cloze: 1 },
        questionsAnswered: 0,
        questionsCorrect: 0,
        hintsUsed,
        hintsByStrategy,
        hintedQuestionIds: [],
        hintlessStreak,
        readingMinutes: 15,
        streak: 4
      });
    });
  });
  return roster;
}

/* =====================================================================
   2. INLINE EMOJI CLUES & MAP READING 2–5 AERO DAILY PASSAGE LIBRARY
   ===================================================================== */
const INLINE_EMOJI_CLUES = {
  lantern: "🏮", fog: "🌫️", harbour: "⚓", ferry: "⛴️", kayak: "🛶", sunset: "🌇",
  workshop: "🛠️", heartbeats: "💓", gears: "⚙️", tweezers: "🔧", wind: "💨", kite: "🪁",
  rooftops: "🏢", bamboo: "🎋", chopsticks: "🥢", whistle: "📣", raining: "🌧️", dog: "🐕",
  mud: "🟫", paws: "🐾", towel: "🧺", bath: "🛁", frog: "🐸", rock: "🪨", fly: "🪰",
  splash: "💦", pond: "💧", lily: "🪷", mangrove: "🌳", roots: "🌱", typhoons: "🌀",
  waves: "🌊", flooding: "🌊", honeybee: "🐝", flowers: "🌸", hive: "🍯", sun: "☀️",
  radar: "📡", rainstorms: "🌧️", drizzle: "🌦️", downpours: "⛈️", plants: "🪴", sunlight: "☀️",
  leaves: "🍃", water: "💧", soil: "🪨", seed: "🌰", elephant: "🐘", ears: "👂",
  trunk: "👃", trees: "🌳", playground: "🛝", library: "📚", storybook: "📖", glossary: "🔎",
  breeze: "🍃", gale: "💨", caps: "🧢", guidebook: "🗺️", pavilion: "🏛️", dictionary: "📕",
  river: "🏞️", ocean: "🌊", garden: "🌻", butterflies: "🦋", tomatoes: "🍅", otters: "🦦",
  kelp: "🌿", blanket: "🛏️", apples: "🍎", backpack: "🎒", smile: "😊", teeth: "🦷",
  brush: "🪥", morning: "🌅", night: "🌙", paddles: "🚣", drummer: "🥁", crosswalk: "🚶",
  solar: "☀️", lights: "💡"
};

const INITIAL_DAILY_AREAS = [
  {
    areaId: "lit-inference",
    areaTitle: "Literature • Key Ideas & Craft",
    strand: "Literature",
    typeClass: "type-literary",
    badgeClass: "literary",
    standardPassages: [
      {
        difficulty: 1,
        title: "The Lantern on Victoria Pier",
        skill: "Literature • Point of View & Character Inference",
        text: "I gripped the brass lantern tighter as thick grey fog rolled across Victoria Harbour. The last Star Ferry bell had already rung twice, and the wooden dock planks creaked beneath the rising tide. Most commuters had hurried up the covered walkway toward the bright trams, yet Maya stayed beside the cold iron railing, scanning the dark water for any sign of her older brother's red kayak.\n\n'He promised he would be back before sunset,' she whispered, pulling her jacket collar higher against the damp sea breeze. The pier attendant leaned out of the warm waiting room and offered us hot tea, reminding us that visibility was dropping fast. Still, Maya refused to step inside, holding her gaze steady on the harbor channel until a faint orange glow finally bobbed through the mist.",
        evidenceWords: ["gripped", "lantern", "scanning", "promised", "refusing"],
        questions: [
          {
            stem: "Which point of view is this story told from?",
            options: ["First-person point of view ('I')", "Third-person narrator who knows all thoughts", "Second-person instructions ('you')"],
            answer: 0,
            explanation: "The narrator uses the pronoun 'I' ('I gripped the brass lantern'), showing first-person point of view.",
            strategyHint: {
              strategy: "Monitoring Comprehension",
              text: "Check the narrator's pronouns outside the quotation marks to decide whether the storyteller is inside or outside the scene.",
              textZh: "策略提示——理解监控：检查引号外叙述者使用的人称代词，判断讲故事的人是在故事里面还是外面。"
            }
          },
          {
            stem: "What can you infer about how Maya is feeling?",
            options: ["She is worried and determined to wait for her brother", "She is angry that the ferry is late", "She is excited to go swimming in the fog"],
            answer: 0,
            explanation: "Scanning the dark water and refusing to go inside show that Maya is worried and loyal.",
            strategyHint: {
              strategy: "Making Inferences",
              text: "The text doesn't name Maya's emotion directly. Combine her actions and dialogue with what you know about waiting for someone late.",
              textZh: "策略提示——推论：文章没有直接说出玛雅的心情。把她的动作、对话和你对等人的生活经验结合起来思考。"
            }
          },
          {
            stem: "Which detail best supports the mood of suspense?",
            options: ["Fog rolling across the harbour as dark water hides the kayak", "The warm waiting room having chairs", "The brass handle being shiny"],
            answer: 0,
            explanation: "Fog, dark water, and an overdue kayak create tension and suspense.",
            strategyHint: {
              strategy: "Visualizing",
              text: "Build a mental movie of the pier—notice which sensory details about light, weather, and sound make the scene feel tense.",
              textZh: "策略提示——视觉化想象：在脑海中画出码头的画面，留意哪些关于光线、天气和声音的细节让气氛变得紧张。"
            }
          }
        ]
      },
      {
        difficulty: 2,
        title: "The Clockmaker's Apprentice",
        skill: "Literature • Figurative Language & Theme",
        text: "Old Mr. Ho's narrow workshop ticked like a hundred tiny heartbeats. Shelves lined with brass pendulums, glass domes, and coiled springs reached all the way to the ceiling. Every afternoon after school, Leo sat on a tall wooden stool and watched the master align microscopic gears with steady steel tweezers, amazed at how a single nudge could bring a silent timepiece back to life.\n\nWhen Mr. Ho finally handed him a pocket watch to repair, Leo held his breath and reached inside. His fingers slipped, and he accidentally bent a delicate spring out of shape. Leo's cheeks burned red as he stared down at the workbench, expecting a scolding. Instead, Mr. Ho simply smiled and slid over a fresh brass coil. 'Every master clockmaker learns through steady hands and patient mistakes,' he said quietly.",
        evidenceWords: ["workshop", "heartbeats", "microscopic", "delicate", "patient"],
        questions: [
          {
            stem: "What figurative language is used in 'ticked like a hundred tiny heartbeats'?",
            options: ["Simile", "Hyperbole", "Alliteration"],
            answer: 0,
            explanation: "Comparing the ticking clocks to heartbeats using the word 'like' is a simile.",
            strategyHint: {
              strategy: "Visualizing",
              text: "Picture the two things being compared in that phrase and notice the signal word that links them together.",
              textZh: "策略提示——视觉化想象：想想这句话把哪两样事物进行了比较，并注意连接它们的词语。"
            }
          },
          {
            stem: "What is the central theme of this passage?",
            options: ["Making mistakes is a valuable part of learning a craft", "Clocks are too difficult for young people to fix", "Tools should never be shared in a workshop"],
            answer: 0,
            explanation: "Mr. Ho's encouragement teaches that patience and mistakes help beginners grow.",
            strategyHint: {
              strategy: "Determining Importance",
              text: "Ask yourself: what big life lesson can any reader take away from how the mentor responds to Leo's mistake?",
              textZh: "策略提示——确定重点：问问自己：从师傅面对利奥失误时的态度中，读者能学到什么重要的人生道理？"
            }
          },
          {
            stem: "Why did Leo's cheeks burn red?",
            options: ["He felt embarrassed after bending the delicate spring", "The workshop heater was broken", "He had just finished running outside"],
            answer: 0,
            explanation: "His cheeks turned red right after making a mistake in front of the master.",
            strategyHint: {
              strategy: "Connecting",
              text: "Connect a physical reaction ('cheeks burned red') with the event right before it—how does someone usually feel in that moment?",
              textZh: "策略提示——建立联系：把身体反应（“脸颊发烫变红”）与刚发生的事情联系起来，想想人在那一刻通常有什么感受。"
            }
          }
        ]
      }
    ],
    stretchPassages: [
      {
        difficulty: 1,
        title: "The Tide-Pool Cartographer",
        skill: "Stretch Literature • Symbolism, Tone & Multi-Step Inference",
        text: "Every low tide, Clara knelt on the slick basalt boulders along Sai Kung's eastern cove with a waterproof notebook and a charcoal pencil. While other visitors hurried past in search of seashells, Clara mapped miniature worlds that would vanish by evening beneath the returning surf. She sketched each hollow in careful detail, recording water depth, shade angles, and the exact positions of barnacles and sea anemones.\n\nHer older brother scoffed that drawing puddles was pointless, insisting she should spend her Saturdays practicing something practical. Yet over two seasons of quiet observation, Clara noticed subtle patterns he completely missed. She recorded how tiny periwinkles clustered tightly inside shaded crevices a full day before a coastal heatwave, and how hermit crabs abandoned narrow upper pools hours before an incoming storm surge.\n\nOne muggy Saturday in August, the sky still looked deceptively pale, yet every upper tide pool stood eerily empty of crabs. Without waiting for a radio broadcast, Clara helped her uncle haul their family's wooden dinghy far above the high-water mark. When the typhoon signal finally hoisted at noon, the harbor master stared at their secured boat and asked how Clara had known to move it so early.",
        evidenceWords: ["basalt", "vanish", "scoffed", "crevices", "surge"],
        questions: [
          {
            stem: "What does the contrast between Clara and her brother reveal about Clara's character?",
            options: [
              "She values quiet observation that yields practical wisdom others overlook",
              "She draws tide pools only because she wants to win an art contest",
              "She ignores weather warnings until someone tells her what to do"
            ],
            answer: 0,
            explanation: "Her brother dismissed her sketching as pointless, yet her careful observations helped her anticipate the typhoon surge.",
            strategyHint: {
              strategy: "Making Inferences",
              text: "Compare her brother's opinion at the start with the harbor master's reaction at the end to infer what Clara's habit truly achieved.",
              textZh: "策略提示——推论：对比哥哥一开始的态度和结尾港务长的惊讶，推断克拉拉的习惯真正带来了什么价值。"
            }
          },
          {
            stem: "Why did the author describe the tide pools as 'miniature worlds that would vanish by evening'?",
            options: [
              "To emphasize how temporary and delicate the shoreline ecosystem is",
              "To prove that Clara was imagining things that were not really there",
              "To show that the ocean dries up permanently every night"
            ],
            answer: 0,
            explanation: "The phrase highlights that low-tide pools exist only briefly before the returning tide covers them.",
            strategyHint: {
              strategy: "Visualizing",
              text: "Picture how a shoreline changes between low tide and high tide—what feeling does calling them 'miniature worlds' create?",
              textZh: "策略提示——视觉化想象：想象涨潮和退潮时海岸的变化，把它们称为“微型世界”营造了怎样的画面感？"
            }
          },
          {
            stem: "How did Clara know to move her family's dinghy before the typhoon signal was hoisted?",
            options: [
              "She read natural warning signs from how the hermit crabs behaved",
              "The harbor master telephoned her house early in the morning",
              "Her brother told her the storm was arriving"
            ],
            answer: 0,
            explanation: "Clara had observed that hermit crabs abandon narrow pools hours before a storm surge.",
            strategyHint: {
              strategy: "Connecting",
              text: "Link the final question from the harbor master back to the animal behavior pattern Clara recorded earlier.",
              textZh: "策略提示——建立联系：把结尾港务长的疑问与前文克拉拉记录的动物行为规律联系起来。"
            }
          }
        ]
      }
    ],
    foundationPassages: [
      {
        difficulty: 1,
        title: "🐕 Max Gets Wet",
        skill: "Foundation • Simple Story Events",
        visualCues: "🌧️ Rain → 🐕 Muddy paws → 🧺 Towel → 🛁 Warm bath",
        l1: {
          zh: "故事大意：下雨了，小狗麦克斯在泥地里玩，爪子脏了。山姆拿毛巾给它擦干并洗了个热水澡。",
          yue: "故事大意：落雨啦，小狗 Max 踩到泥，Sam 用毛巾幫佢抹乾同沖涼。",
          tl: "Buod: Umuulan at naputikan ang asong si Max. Pinunasan siya ni Sam ng tuwalya.",
          ur: "خلاصہ: بارش ہو رہی ہے اور میکس کے پاؤں کیچڑ میں گندے ہو گئے۔ سیم نے تولیہ دیا۔"
        },
        glosses: ["🌧️ raining (下雨)", "🐾 paws (爪子)", "🧺 towel (毛巾)"],
        text: "It is raining outside. Max is a small brown dog. Max runs in the wet mud. Now his paws are dirty. Sam gets a big warm towel. Sam gives Max a bath. Now Max is clean and happy!",
        evidenceWords: ["raining", "dog", "mud", "towel", "clean"],
        questions: [
          {
            stem: "What kind of animal is Max?",
            options: ["A small dog", "A big cat", "A green frog"],
            answer: 0,
            explanation: "The story says Max is a small brown dog.",
            strategyHint: {
              strategy: "Questioning",
              text: "Ask 'Who is Max?' and scan the beginning of the story for words that describe him.",
              textZh: "策略提示——提问：问问自己“麦克斯是谁？”，在故事开头找描写他的词语。"
            }
          },
          {
            stem: "Why are Max's paws dirty?",
            options: ["He runs in the mud", "He eats an apple", "He sleeps on a bed"],
            answer: 0,
            explanation: "Max runs in the wet mud, which makes his paws dirty.",
            strategyHint: {
              strategy: "Monitoring Comprehension",
              text: "Think about cause and effect: what did Max do right before his paws became dirty?",
              textZh: "策略提示——理解监控：想想因果关系：在他的爪子变脏之前，麦克斯做了什么？"
            }
          },
          {
            stem: "How does Max feel at the end?",
            options: ["Clean and happy", "Cold and sad", "Hungry"],
            answer: 0,
            explanation: "After his bath, Max is clean and happy.",
            strategyHint: {
              strategy: "Summarizing",
              text: "Picture how Max changed from the middle of the story to the ending after Sam helped him.",
              textZh: "策略提示——总结：想想在山姆帮忙之后，麦克斯从故事中间到结尾发生了什么变化。"
            }
          }
        ]
      }
    ]
  },
  {
    areaId: "info-evidence",
    areaTitle: "Informational • Evidence & Features",
    strand: "Informational Text",
    typeClass: "type-informational",
    badgeClass: "informational",
    standardPassages: [
      {
        difficulty: 1,
        title: "Mangroves: Nature's Coastal Shield",
        skill: "Informational • Cause & Effect + Supporting Evidence",
        text: "Mangrove trees grow in sheltered coastal wetlands where salty ocean water meets muddy riverbanks. Unlike ordinary land trees, which would quickly wither in saltwater, mangroves stand on tangled, stilt-like roots that filter out most of the salt before it reaches their trunks. Some species even push special breathing roots upward through the mud so the tree can take in oxygen during high tide.\n\nThese remarkable forests also act as a natural wall during severe weather. When strong typhoons sweep in from the sea, dense webs of mangrove roots slow down powerful waves and trap loose sediment before the water reaches dry land. As a result, coastal villages located behind healthy mangrove forests experience far less flooding and soil erosion than bare, unprotected shorelines.",
        evidenceWords: ["mangrove", "roots", "typhoons", "waves", "erosion"],
        questions: [
          {
            stem: "How do mangrove roots protect nearby coastal villages?",
            options: ["They slow down strong typhoon waves and reduce flooding", "They block all rain from falling", "They turn ocean water into fresh drinking water for houses"],
            answer: 0,
            explanation: "Dense tangled roots slow down waves, reducing flooding and erosion.",
            strategyHint: {
              strategy: "Monitoring Comprehension",
              text: "Scan for a cause-and-effect signal phrase like 'As a result' and trace what happens right before and after it.",
              textZh: "策略提示——理解监控：找一找表示因果关系的信号词（如“As a result”），梳理它前后的原因和结果。"
            }
          },
          {
            stem: "How are mangroves different from ordinary land trees?",
            options: ["Their tangled roots can filter salt and grow in salty water", "They have no leaves", "They only grow on dry mountaintops"],
            answer: 0,
            explanation: "Mangroves stand on stilt-like roots that filter salt from ocean water.",
            strategyHint: {
              strategy: "Determining Importance",
              text: "Spot the comparison signal word ('Unlike') to separate what makes mangroves special from regular trees.",
              textZh: "策略提示——确定重点：找到表示对比的信号词（“Unlike”），区分红树林和普通陆地树木的不同之处。"
            }
          },
          {
            stem: "Which text structure is mainly used in this paragraph?",
            options: ["Cause and Effect", "Chronological Biography", "Step-by-Step Recipe"],
            answer: 0,
            explanation: "The author explains how mangrove roots cause waves to slow down, resulting in less flooding.",
            strategyHint: {
              strategy: "Summarizing",
              text: "Notice how the sentences connect: is the author telling a timeline, giving steps, or showing how one thing leads to another?",
              textZh: "策略提示——总结：观察句子之间的联系：作者是在讲时间顺序、操作步骤，还是在说明一件事如何导致另一件事？"
            }
          }
        ]
      }
    ],
    stretchPassages: [
      {
        difficulty: 1,
        title: "Biomimicry: How Kingfishers Redesigned Bullet Trains",
        skill: "Stretch Informational • Technical Cause/Effect & Evidence",
        text: "In the 1990s, Japan's Shinkansen bullet trains were among the fastest passenger trains on Earth, yet their speed created an unexpected acoustic problem. Whenever a blunt-nosed train shot into a narrow mountain tunnel at nearly 300 kilometers per hour, it compressed a dense cushion of air ahead of it. As that pressurized wave burst out the far end of the tunnel, it triggered a deafening sonic boom heard a quarter-mile away, rattling windows in nearby neighborhoods.\n\nChief engineer Eiji Nakatsu was tasked with quieting the trains without slowing them down. Fortunately, Nakatsu was also an avid birdwatcher, and he turned to biomimicry—the practice of solving human design challenges by studying nature. He noticed how a kingfisher dives headfirst from open air into much denser water with barely a ripple, thanks to its long, wedge-shaped beak that parts the water smoothly instead of pushing it forward.\n\nNakatsu's team tested beak-shaped nose cones in wind tunnels and reshaped the train's front end into a fifteen-meter tapered bill. The redesign eliminated the tunnel boom completely. Even more impressively, the smoother airflow meant the new bullet train used fifteen percent less electricity while traveling ten percent faster than earlier models.",
        evidenceWords: ["biomimicry", "sonic", "kingfisher", "tapered", "pressure"],
        questions: [
          {
            stem: "Why was the kingfisher a useful model for solving the bullet train problem?",
            options: [
              "Both the diving bird and the train move rapidly from a lighter medium into a denser space",
              "Kingfishers fly faster than bullet trains",
              "The bird's bright blue feathers made the train easier to spot in tunnels"
            ],
            answer: 0,
            explanation: "Just as a kingfisher's tapered beak slices smoothly from air into water, the beak-shaped nose sliced smoothly through compressed tunnel air.",
            strategyHint: {
              strategy: "Connecting",
              text: "Compare the physical challenge the bird faces when diving with the challenge the train faces when rushing into tunnel air.",
              textZh: "策略提示——建立联系：对比翠鸟俯冲入水时遇到的阻力与列车冲进隧道空气时遇到的难题。"
            }
          },
          {
            stem: "Which evidence best proves the redesign offered benefits BEYOND reducing noise?",
            options: [
              "The train used 15% less electricity while traveling 10% faster",
              "Eiji Nakatsu enjoyed watching birds on weekends",
              "Early tunnels were built through steep mountains"
            ],
            answer: 0,
            explanation: "Lower energy consumption and higher speed are measurable gains beyond noise reduction.",
            strategyHint: {
              strategy: "Determining Importance",
              text: "Scan the final sentence for quantitative data that shows extra advantages after the noise issue was solved.",
              textZh: "策略提示——确定重点：在最后一句中寻找具体数据，看看除了降噪之外还有哪些额外好处。"
            }
          },
          {
            stem: "Which text structure best describes how this passage is organized?",
            options: ["Problem, nature-inspired solution, and measurable results", "Chronological history of all Japanese birds", "Debate between two rival train companies"],
            answer: 0,
            explanation: "The passage introduces the sonic boom problem, explains the kingfisher-inspired nose, and reports the results.",
            strategyHint: {
              strategy: "Summarizing",
              text: "Map the three main moves of the paragraph from beginning to middle to end.",
              textZh: "策略提示——总结：梳理这段话开头、中间和结尾的三个逻辑推进步骤。"
            }
          }
        ]
      }
    ],
    foundationPassages: [
      {
        difficulty: 1,
        title: "🌱 What Plants Need to Grow",
        skill: "Foundation • Simple Science Facts",
        visualCues: "☀️ Sunlight + 💧 Water + 🪨 Soil → 🪴 Strong Plant",
        l1: {
          zh: "知识要点：植物需要阳光、水和土壤才能生长。根部吸水，叶子吸收阳光。",
          yue: "知識要點：植物需要陽光、水同泥土先可以長大。",
          tl: "Kaalaman: Kailangan ng halaman ang araw, tubig, at lupa.",
          ur: "معلومات: پودوں کو بڑھنے کے لیے دھوپ، پانی اور مٹی چاہیے۔"
        },
        glosses: ["☀️ sunlight (阳光)", "💧 water (水)", "🌱 roots (根)"],
        text: "Plants are living things. They need three main things to grow big and tall. First, plants need warm sunlight on their leaves. Next, their roots drink water from the soil. With sun, water, and soil, a tiny seed grows into a strong plant!",
        evidenceWords: ["plants", "sunlight", "leaves", "roots", "soil"],
        questions: [
          {
            stem: "What part of the plant drinks water from the soil?",
            options: ["The roots", "The petals", "The clouds"],
            answer: 0,
            explanation: "Plant roots drink water from the soil.",
            strategyHint: {
              strategy: "Questioning",
              text: "Ask 'Which plant part is underground in the soil?' and verify what it drinks.",
              textZh: "策略提示——提问：问问自己“植物的哪个部分长在泥土里？”，再去文中核对它吸收什么。"
            }
          },
          {
            stem: "Where do plants get warm sunlight?",
            options: ["On their leaves", "Under the rocks", "Inside a box"],
            answer: 0,
            explanation: "Plants take in warm sunlight on their leaves.",
            strategyHint: {
              strategy: "Visualizing",
              text: "Picture a plant standing outside in the sun—which green part faces the warm sky?",
              textZh: "策略提示——视觉化想象：想象一株站在阳光下的植物，哪一个绿色的部分正对着太阳？"
            }
          },
          {
            stem: "What does a tiny seed grow into?",
            options: ["A strong plant", "A fish", "A rock"],
            answer: 0,
            explanation: "With sun, water, and soil, a seed grows into a strong plant.",
            strategyHint: {
              strategy: "Summarizing",
              text: "Combine the three needs (sun, water, soil) to trace the final result at the end of the text.",
              textZh: "策略提示——总结：把阳光、水和土壤这三个条件合起来，看看文章最后长出了什么。"
            }
          }
        ]
      }
    ]
  },
  {
    areaId: "vocab-context",
    areaTitle: "Vocabulary • Context, Affixes & Reference",
    strand: "Vocabulary Use & Functions",
    typeClass: "type-vocabulary",
    badgeClass: "vocabulary",
    standardPassages: [
      {
        difficulty: 1,
        title: "The Unfamiliar Storybook",
        skill: "Vocabulary • Context Clues, Prefixes & Compound Words",
        text: "Unlike the noisy playground outside, where whistles blew and basketballs bounced nonstop, the school library felt peaceful and cool. Sunlight slanted through tall windows onto neat rows of wooden tables. Maya tucked herself into a quiet corner chair and opened a thick hardcover storybook about mountain explorers.\n\nHalfway down the second page, she paused at an unfamiliar word she had never heard in class. Before walking over to the dictionary stand, Maya flipped to the glossary in the back of the book. As she examined the word closely, spotting the prefix 'un-' helped her realize it meant 'not familiar' even before she read the full definition.",
        evidenceWords: ["playground", "peaceful", "storybook", "glossary", "unfamiliar"],
        questions: [
          {
            stem: "Using context clues, what does 'peaceful' mean?",
            options: ["Quiet and calm", "Loud and crowded", "Broken and messy"],
            answer: 0,
            explanation: "The contrast with 'noisy playground' shows that 'peaceful' means quiet and calm.",
            strategyHint: {
              strategy: "Monitoring Comprehension",
              text: "Scan the sentence for a contrast signal word, then think of the opposite of the noisy place being compared.",
              textZh: "策略提示——理解监控：在句子里寻找表示对比的信号词，再想想与吵闹场所相反的意思。"
            }
          },
          {
            stem: "How does the prefix 'un-' change the root word 'familiar'?",
            options: ["It changes the meaning to 'not familiar'", "It means 'familiar again'", "It makes the word plural"],
            answer: 0,
            explanation: "The prefix 'un-' means 'not' or the opposite of the root word.",
            strategyHint: {
              strategy: "Connecting",
              text: "Cover the prefix at the start of the word, think of the root word's meaning, then flip it using what you know about similar 'un-' words.",
              textZh: "策略提示——建立联系：遮住词头的前缀，先想词根的意思，再结合你认识的其他“un-”开头词语把意思反转过来。"
            }
          },
          {
            stem: "Which word from the passage is a compound word made of two root words?",
            options: ["storybook (story + book)", "glossary", "peaceful"],
            answer: 0,
            explanation: "'storybook' joins two complete root words: 'story' and 'book'.",
            strategyHint: {
              strategy: "Monitoring Comprehension",
              text: "Test each word by trying to split it down the middle—check whether both halves can stand alone as real words.",
              textZh: "策略提示——理解监控：试着把每个词从中间拆开，检查左右两半是否都能单独成为完整的词。"
            }
          }
        ]
      }
    ],
    stretchPassages: [
      {
        difficulty: 1,
        title: "Decoding Greek & Latin Roots in Space Science",
        skill: "Stretch Vocabulary • Classical Roots, Shades of Meaning & Reference",
        text: "When astronomers examine distant galaxies and nebulae, they rely on precision instruments whose technical names quietly reveal their functions. Rather than memorizing every scientific term from scratch, skilled readers break long words into classical Greek and Latin building blocks. A telescope, for example, combines the Greek roots 'tele' (far) and 'scop' (look or see), literally describing a tool for seeing across vast distances.\n\nIn the same way, a chronometer pairs 'chron' (time) with 'meter' (measure) to name a clock accurate enough for navigating across open oceans or tracking orbital launches. Knowing just a handful of recurring roots lets readers decode brand-new compound inventions—even ones they have never encountered in a textbook before.\n\nWord choice also signals how deeply a scientist works. While an amateur stargazer might merely glance at a star chart for a few seconds, an astrophysicist scrutinizes faint spectral lines for hours, verifying tiny shifts in wavelength. Whenever an unfamiliar term appears in a research journal, checking a dictionary entry provides its pronunciation, exact definition, and classical etymology.",
        evidenceWords: ["astronomers", "telescope", "chronometer", "scrutinizes", "wavelength"],
        questions: [
          {
            stem: "Based on the Greek roots in the passage, what would a 'chronoscope' most likely be used for?",
            options: [
              "Observing or viewing very brief intervals of time",
              "Measuring the weight of a planet",
              "Listening to music from far away"
            ],
            answer: 0,
            explanation: "'chron' means time and 'scop' means look/see, so a chronoscope observes time intervals.",
            strategyHint: {
              strategy: "Connecting",
              text: "Break the new word into its two Greek parts and match each part to the root meanings defined in the paragraph.",
              textZh: "策略提示——建立联系：把新词拆成两个希腊词根，并分别与文中给出的词根含义配对。"
            }
          },
          {
            stem: "How does the shade of meaning of 'scrutinizes' differ from 'glance'?",
            options: [
              "'Scrutinizes' means inspecting with intense, careful focus, whereas 'glance' is a quick look",
              "'Scrutinizes' means looking away quickly",
              "Both words have the exact same intensity"
            ],
            answer: 0,
            explanation: "The contrast with 'merely glance' and the clue 'for hours, verifying tiny shifts' show intense examination.",
            strategyHint: {
              strategy: "Monitoring Comprehension",
              text: "Use the contrast word ('While') and the time clue ('for hours') to compare the intensity of the two verbs.",
              textZh: "策略提示——理解监控：借助对比词（“While”）和时间线索（“for hours”），比较这两个动词的专注程度。"
            }
          },
          {
            stem: "If you wanted to check the pronunciation and Greek etymology of 'chronometer', which reference tool is best?",
            options: ["A dictionary entry", "A street atlas", "A weather almanac"],
            answer: 0,
            explanation: "Dictionaries provide pronunciation guides, parts of speech, definitions, and word origins (etymology).",
            strategyHint: {
              strategy: "Determining Importance",
              text: "Match the specific information needed (pronunciation + word origin) to the reference resource built for words.",
              textZh: "策略提示——确定重点：把需要查找的信息（发音和词源）与专门查词的工具书对应起来。"
            }
          }
        ]
      }
    ],
    foundationPassages: [
      {
        difficulty: 1,
        title: "🍎 Lina Shares Her Snack",
        skill: "Foundation • Simple Context Clues",
        visualCues: "🍎🍎 Two apples → 🎒 Friend forgot snack → 😊 Kind & generous",
        l1: {
          zh: "词语提示：generous（慷慨的、乐于分享的）。莉娜把苹果分给忘了带零食的朋友。",
          yue: "詞語提示：generous（大方、樂意分享）。Lina 分享蘋果俾朋友。",
          tl: "Salita: generous (mapagbigay). Nagbahagi si Lina ng mansanas.",
          ur: "لفظ: generous (سخی/بانٹنے والا)۔ لینا نے سیب بانٹا۔"
        },
        glosses: ["🍎 apples (苹果)", "🎒 backpack (书包)", "😊 generous (大方的)"],
        text: "Lina has two red apples in her backpack. Her friend Ben forgot his snack at home. Lina is generous, so she gives one apple to Ben. Ben smiles and says, 'Thank you!'",
        evidenceWords: ["apples", "backpack", "generous", "gives", "smiles"],
        questions: [
          {
            stem: "What does the word 'generous' mean here?",
            options: ["Kind and happy to share", "Mean and angry", "Fast at running"],
            answer: 0,
            explanation: "Giving an apple to a friend shows that 'generous' means happy to share.",
            strategyHint: {
              strategy: "Making Inferences",
              text: "Look at the action right after the word 'generous' to figure out what kind of person Lina is.",
              textZh: "策略提示——推论：看看“generous”后面的动作，想想莉娜是一个怎样的人。"
            }
          },
          {
            stem: "Which word is made of two smaller words put together?",
            options: ["backpack (back + pack)", "apple", "smile"],
            answer: 0,
            explanation: "'backpack' joins the two words 'back' and 'pack'.",
            strategyHint: {
              strategy: "Monitoring Comprehension",
              text: "Try splitting each choice into two smaller words that you already know.",
              textZh: "策略提示——理解监控：试着把每个选项拆成两个你已经认识的小词。"
            }
          },
          {
            stem: "Why did Ben need a snack?",
            options: ["He forgot his snack at home", "He dropped it in a pond", "He gave it to a dog"],
            answer: 0,
            explanation: "The text says Ben forgot his snack at home.",
            strategyHint: {
              strategy: "Questioning",
              text: "Ask 'What was Ben's problem?' and check the sentence that introduces him.",
              textZh: "策略提示——提问：问问自己“本遇到了什么问题？”，查看介绍他的那句话。"
            }
          }
        ]
      }
    ]
  },
  {
    areaId: "main-idea",
    areaTitle: "Main Idea & Author's Purpose",
    strand: "Informational Text",
    typeClass: "type-mainidea",
    badgeClass: "mainidea",
    standardPassages: [
      {
        difficulty: 1,
        title: "Why Cities Need Rooftop Gardens",
        skill: "Informational • Author's Purpose & Perspective",
        text: "Empty concrete rooftops cover huge stretches of busy cities, soaking up blazing summer sunshine and trapping heat well into the night. As a result, buildings underneath need extra air-conditioning just to keep classrooms and apartments comfortable. Leaving all that flat space bare and grey wastes a valuable opportunity right above our heads.\n\nTurning unused concrete roofs into green rooftop gardens solves several problems at once. Layers of soil and leafy plants shade the roof, cooling buildings down naturally while giving bees and butterflies a safe resting place high above traffic. Students can even grow crisp tomatoes and fragrant herbs for their school cafeteria. Every city school should consider planting a rooftop garden.",
        evidenceWords: ["concrete", "rooftop", "cools", "butterflies", "school"],
        questions: [
          {
            stem: "What is the author's main purpose for writing this passage?",
            options: ["To persuade schools to plant rooftop gardens", "To entertain readers with a fictional story about bees", "To warn students never to go onto roofs"],
            answer: 0,
            explanation: "Listing benefits and concluding 'Every city school should consider...' is persuasive.",
            strategyHint: {
              strategy: "Determining Importance",
              text: "Notice the author's opinion words (like 'should') and ask: is the writer trying to entertain, teach steps, or convince the reader?",
              textZh: "策略提示——确定重点：留意作者表达观点的词（如“should”），问问自己：作者是想娱乐读者、教步骤，还是说服读者？"
            }
          },
          {
            stem: "Which sentence best summarizes the main idea?",
            options: ["Rooftop gardens cool buildings, help wildlife, and provide fresh food", "Tomatoes only grow on tall buildings", "Concrete is gray"],
            answer: 0,
            explanation: "The passage focuses on three benefits of turning city roofs into gardens.",
            strategyHint: {
              strategy: "Summarizing",
              text: "Choose the big 'umbrella' idea that covers all three benefits in the paragraph instead of just one small detail.",
              textZh: "策略提示——总结：选一个像“大伞”一样能涵盖文中所有好处的主旨，而不是只讲一个小细节。"
            }
          },
          {
            stem: "What is the author's perspective on empty concrete rooftops?",
            options: ["They are wasted heat-trapping spaces that can be put to better use", "They are the best places to park buses", "They should never be changed"],
            answer: 0,
            explanation: "The author contrasts heat-trapping gray concrete with thriving green gardens.",
            strategyHint: {
              strategy: "Making Inferences",
              text: "Look at the descriptive words the author chooses for concrete roofs versus gardens to infer how the author feels about them.",
              textZh: "策略提示——推论：对比作者描写水泥屋顶和屋顶花园时用的形容词，推断作者对它们的看法。"
            }
          }
        ]
      }
    ],
    stretchPassages: [
      {
        difficulty: 1,
        title: "Should Cities Dim Skyscrapers During Bird Migration?",
        skill: "Stretch Informational • Evaluating Claims, Perspective & Synthesis",
        text: "Each spring and autumn, millions of songbirds embark on grueling nocturnal journeys spanning thousands of kilometers between breeding grounds and winter habitats. To stay on course in the dark, these travelers navigate using star patterns and Earth's magnetic field. When migrating flocks pass over densely populated coastal cities, however, towering glass skyscrapers blazing with floodlights can fatally disorient them.\n\nDrawn off course by artificial glare, exhausted birds often circle illuminated towers for hours or collide with reflective windows at dawn. Some commercial building managers hesitate to change their lighting schedules, worrying that turning off decorative spires and empty-office lights will make the downtown skyline appear less iconic for evening tourists.\n\nYet real-world data from cities participating in seasonal 'Lights Out' campaigns tells a compelling story. Major metropolitan areas that dim nonessential exterior lights during peak migration weeks report up to an eighty percent drop in bird collisions—while simultaneously saving building owners millions of dollars in wasted electricity bills. Protecting wildlife and cutting energy costs turn out to be goals that reinforce one another.",
        evidenceWords: ["navigate", "disorient", "collisions", "iconic", "simultaneously"],
        questions: [
          {
            stem: "Why does the author include the building managers' concern about tourists?",
            options: [
              "To acknowledge a counterargument before showing strong evidence that supports 'Lights Out'",
              "To prove that tourism is more important than wildlife",
              "To explain how skyscrapers are cleaned at night"
            ],
            answer: 0,
            explanation: "Addressing an opposing concern and answering it with data ('80% drop' and energy savings) strengthens the author's argument.",
            strategyHint: {
              strategy: "Questioning",
              text: "Ask: why would a writer mention the opposite point of view right before introducing the word 'However'?",
              textZh: "策略提示——提问：问问自己，作者为什么要在“However”之前先提到相反的担忧？"
            }
          },
          {
            stem: "Which statement best synthesizes the central claim of this passage?",
            options: [
              "Dimming unnecessary skyscraper lights during migration protects birds and saves energy",
              "Songbirds should migrate during the daytime instead of at night",
              "Glass buildings should no longer be built in cities"
            ],
            answer: 0,
            explanation: "The passage argues that dimming decorative lights during migration cuts collisions dramatically and lowers power costs.",
            strategyHint: {
              strategy: "Summarizing",
              text: "Combine the wildlife problem and the double benefit from the 'Lights Out' campaign into one central takeaway.",
              textZh: "策略提示——总结：把候鸟面临的问题和“熄灯行动”带来的双重好处合并成一句核心主旨。"
            }
          },
          {
            stem: "What evidence makes the 'Lights Out' campaign appealing even to people focused on budgets?",
            options: [
              "Participating cities save millions of dollars in electricity bills",
              "Songbirds use Earth's magnetic field",
              "Migration happens twice a year"
            ],
            answer: 0,
            explanation: "Saving millions in electricity costs provides a financial incentive alongside conservation.",
            strategyHint: {
              strategy: "Determining Importance",
              text: "Look for the specific detail in the final sentence that connects to saving money.",
              textZh: "策略提示——确定重点：在最后一句中找出与节约资金直接相关的具体证据。"
            }
          }
        ]
      }
    ],
    foundationPassages: [
      {
        difficulty: 1,
        title: "🪥 Brush Your Teeth",
        skill: "Foundation • Main Idea & Healthy Habits",
        visualCues: "🌅 Morning + 🌙 Night → 🪥 2 minutes → 🦷 Healthy smile",
        l1: {
          zh: "文章大意：每天早晚刷牙两次，每次两分钟，让牙齿强壮又健康。",
          yue: "文章大意：每日朝早同夜晚刷牙兩次，令牙齒強壯健康。",
          tl: "Pangunahing Ideya: Magsipilyo dalawang beses bawat araw.",
          ur: "مرکزی خیال: روزانہ دو بار دانت صاف کریں۔"
        },
        glosses: ["🪥 brush (刷)", "🦷 teeth (牙齿)", "🌅 morning (早上)"],
        text: "Brushing your teeth keeps them strong and healthy. You should brush in the morning after breakfast. You should brush again at night before bed. Brush gently for two minutes each time. A clean smile feels great!",
        evidenceWords: ["teeth", "healthy", "morning", "night", "minutes"],
        questions: [
          {
            stem: "What is this passage mostly about?",
            options: ["How and when to brush your teeth", "How to cook breakfast", "Where to buy a bed"],
            answer: 0,
            explanation: "Every sentence gives simple advice about brushing your teeth.",
            strategyHint: {
              strategy: "Summarizing",
              text: "Look at the title and the repeated topic across every sentence—what is the whole passage teaching?",
              textZh: "策略提示——总结：看看标题和每一句都在重复讲的事情，整篇文章主要在教什么？"
            }
          },
          {
            stem: "How many times a day should you brush?",
            options: ["Two times (morning and night)", "Zero times", "Ten times"],
            answer: 0,
            explanation: "The passage tells you to brush in the morning and again at night.",
            strategyHint: {
              strategy: "Monitoring Comprehension",
              text: "Check the two times of day mentioned in the passage and add them together.",
              textZh: "策略提示——理解监控：找出文章里提到的两个时间段，把它们加在一起。"
            }
          },
          {
            stem: "How long should you brush each time?",
            options: ["Two minutes", "Two hours", "Ten seconds"],
            answer: 0,
            explanation: "You should brush gently for two minutes each time.",
            strategyHint: {
              strategy: "Questioning",
              text: "Ask 'How many minutes?' and scan the text for a number word about time.",
              textZh: "策略提示——提问：问问自己“要刷几分钟？”，在文中寻找表示时间的数字词。"
            }
          }
        ]
      }
    ]
  }
];

function getQuestionStrategyHint(q, strand) {
  if (q && q.strategyHint && q.strategyHint.strategy && q.strategyHint.text) {
    return q.strategyHint;
  }
  if (strand === "Literature") {
    return {
      strategy: "Making Inferences",
      text: "Combine the character's actions and words with what you already know to infer the best answer.",
      textZh: "策略提示——推论：把人物的动作、对话与你的生活经验结合起来，推断出最合理的答案。"
    };
  }
  if (strand === "Vocabulary Use & Functions") {
    return {
      strategy: "Monitoring Comprehension",
      text: "Look at the words right before and after the target word for contrast, affix, or definition clues.",
      textZh: "策略提示——理解监控：看看目标词前后的句子，寻找对比、词缀或解释词义的线索。"
    };
  }
  return {
    strategy: "Determining Importance",
    text: "Focus on the key facts and signal words that directly answer what the question is asking.",
    textZh: "策略提示——确定重点：聚焦直接回答问题的关键事实和信号词。"
  };
}

/* =====================================================================
   3. KID'S DICTIONARY (SYNONYMS + PRONOUNCE + LIVE WIKTIONARY MORPHEMES)
   ===================================================================== */
const CHILDRENS_DICTIONARY = {
  flower: { pos: "noun", def: "The colorful blossom of a plant that grows seeds.", synonyms: ["blossom", "bloom"], prefix: null, roots: [{ part: "flower", meaning: "a plant blossom" }], suffix: null },
  draw: { pos: "verb", def: "To make a picture, sketch, or line using a pencil, pen, or crayon.", synonyms: ["sketch", "illustrate"], prefix: null, roots: [{ part: "draw", meaning: "to make a picture or pull" }], suffix: null },
  drawing: { pos: "noun / verb", def: "Making a picture or sketch with a pencil, pen, or crayon.", synonyms: ["sketching", "picture"], prefix: null, roots: [{ part: "draw", meaning: "to make a picture" }], suffix: { part: "-ing", meaning: "action happening now" } },
  launch: { pos: "verb", def: "To send something off into the air or water, or to start something new.", synonyms: ["start", "send", "begin"], prefix: null, roots: [{ part: "launch", meaning: "to send off or start" }], suffix: null },
  launched: { pos: "verb", def: "Sent off into the air or water, or started something new.", synonyms: ["started", "sent"], prefix: null, roots: [{ part: "launch", meaning: "to send off or start" }], suffix: { part: "-ed", meaning: "action in the past" } },
  connect: { pos: "verb", def: "To join, link, or bring two or more things together.", synonyms: ["link", "join", "attach"] },
  connected: { pos: "verb / adjective", def: "Joined, linked, or brought together with something else.", synonyms: ["linked", "joined"], prefix: null, roots: [{ part: "connect", meaning: "to join or link together" }], suffix: { part: "-ed", meaning: "action in the past / state" } },
  almost: { pos: "adverb", def: "Very nearly; close to, but not completely.", synonyms: ["nearly", "about"], prefix: null, roots: [{ part: "almost", meaning: "very nearly" }], suffix: null },
  together: { pos: "adverb", def: "With each other; in the same place or joined as one.", synonyms: ["jointly", "alongside"], prefix: null, roots: [{ part: "together", meaning: "with each other" }], suffix: null },
  generous: { pos: "adjective", def: "Kind and happy to share what you have with others.", synonyms: ["kind", "sharing", "giving"] },
  peaceful: { pos: "adjective", def: "Calm, quiet, and free from noise or worry.", synonyms: ["calm", "quiet", "gentle"], prefix: null, roots: [{ part: "peace", meaning: "calm and quiet" }], suffix: { part: "-ful", meaning: "full of" } },
  promise: { pos: "verb / noun", def: "To give your word that you will definitely do something.", synonyms: ["vow", "pledge"] },
  grip: { pos: "verb", def: "To hold onto something very tightly and firmly.", synonyms: ["hold", "grasp", "clutch"] },
  scan: { pos: "verb", def: "To look carefully and quickly across an area to search for something.", synonyms: ["search", "survey", "check"] },
  refuse: { pos: "verb", def: "To say no or show that you will not do or accept something.", synonyms: ["decline", "reject"] },
  whisper: { pos: "verb", def: "To speak very softly using your breath instead of your full voice.", synonyms: ["murmur", "mutter"] },
  unfamiliar: { pos: "adjective", def: "Not known or not seen before.", synonyms: ["new", "unknown", "strange"], prefix: { part: "un-", meaning: "not" }, roots: [{ part: "familiar", meaning: "well known" }], suffix: null },
  microscopic: { pos: "adjective", def: "So tiny that it can only be seen clearly with a microscope.", synonyms: ["tiny", "miniature"], prefix: { part: "micro-", meaning: "very small" }, roots: [{ part: "scope", meaning: "to look or see" }], suffix: { part: "-ic", meaning: "relating to" } },
  collapse: { pos: "verb", def: "To fall down or cave in suddenly because of too much weight or pressure.", synonyms: ["fall", "crumple", "cave in"], prefix: { part: "col-", meaning: "together" }, roots: [{ part: "lapse", meaning: "to fall or slip" }], suffix: null },
  dismissal: { pos: "noun", def: "The act of sending someone away or ending a session.", synonyms: ["release", "sending away"], prefix: { part: "dis-", meaning: "apart or away" }, roots: [{ part: "miss", meaning: "to send" }], suffix: { part: "-al", meaning: "act or process of" } },
  adventure: { pos: "noun", def: "An exciting, unusual experience or journey.", synonyms: ["journey", "quest"], prefix: null, roots: [{ part: "advent", meaning: "coming or arrival" }], suffix: { part: "-ure", meaning: "action, process, or result" } },
  triangle: { pos: "noun", def: "A polygon with three sides and three angles.", synonyms: ["three-sided shape"], prefix: { part: "tri-", meaning: "three" }, roots: [{ part: "angle", meaning: "a corner where two lines meet" }], suffix: null },
  raincoat: { pos: "noun", def: "A waterproof coat worn to stay dry in the rain.", synonyms: ["slicker", "mac"], prefix: null, roots: [{ part: "rain", meaning: "water falling from clouds" }, { part: "coat", meaning: "outer jacket" }], suffix: null },
  storybook: { pos: "noun", def: "A book filled with stories for children.", prefix: null, roots: [{ part: "story", meaning: "a tale about characters" }, { part: "book", meaning: "written pages bound together" }], suffix: null },
  backpack: { pos: "noun", def: "A bag carried on your back for school books and snacks.", prefix: null, roots: [{ part: "back", meaning: "the rear side of your body" }, { part: "pack", meaning: "a bag or bundle" }], suffix: null },
  sunlight: { pos: "noun", def: "Bright light that comes from the sun.", prefix: null, roots: [{ part: "sun", meaning: "the star that warms Earth" }, { part: "light", meaning: "brightness" }], suffix: null },
  guidebook: { pos: "noun", def: "A book of information and maps for travelers.", prefix: null, roots: [{ part: "guide", meaning: "to show the way" }, { part: "book", meaning: "written pages bound together" }], suffix: null },
  rooftop: { pos: "noun", def: "The outside top surface of a building's roof.", prefix: null, roots: [{ part: "roof", meaning: "top cover of a building" }, { part: "top", meaning: "the highest part" }], suffix: null }
};

const LIVE_DICT_CACHE = {};
const LIVE_MORPHEME_CACHE = {};

const COMMON_ROOT_WORDS = {
  mis: "to send", miss: "to send", mit: "to send", advent: "coming or arrival",
  ven: "to come", vent: "to come", lapse: "to fall or slip", angle: "a corner where two lines meet",
  scope: "to look or see", meter: "to measure", rain: "water falling from clouds", coat: "outer jacket",
  story: "a tale about characters", book: "written pages bound together", sun: "the star that lights Earth",
  light: "brightness", back: "the rear side", pack: "a bag or bundle", roof: "top cover of a building",
  top: "the highest part", guide: "to show the way", note: "a short written message",
  walk: "to move on foot", cross: "to go from one side to the other", play: "to have fun",
  ground: "solid surface of the earth", house: "a building where people live", boat: "a vessel for water"
};

const AFFIX_MEANINGS = {
  "un-": "not or opposite of", "re-": "again or back", "dis-": "not, apart, or away",
  "mis-": "wrongly", "pre-": "before", "post-": "after", "non-": "not",
  "sub-": "under or below", "super-": "above or extra", "trans-": "across or through",
  "inter-": "between or among", "auto-": "self", "bio-": "life or living things",
  "geo-": "earth", "hydro-": "water", "photo-": "light", "tele-": "far away",
  "micro-": "very small", "chron-": "time", "tri-": "three", "bi-": "two",
  "uni-": "one", "multi-": "many", "semi-": "half", "col-": "together", "co-": "together",
  "-s": "more than one (plural)", "-es": "more than one (plural)", "-ed": "action in the past",
  "-ing": "action happening now", "-er": "more / a person who", "-est": "the most",
  "-ly": "in a certain way", "-ful": "full of", "-less": "without", "-ness": "state of being",
  "-ment": "result or action of", "-tion": "the act or process of", "-ation": "the act or process of",
  "-able": "able to be", "-ible": "able to be", "-al": "relating to / act of",
  "-ic": "relating to", "-ity": "state or quality of", "-ure": "action, process, or result"
};

function cleanWiktionaryToken(raw) {
  return String(raw || "")
    .replace(/#[^|}]*/g, "")
    .replace(/<[^>]*>/g, "")
    .replace(/\[\[([^\]|]+)\|?[^\]]*\]\]/g, "$1")
    .trim();
}

function splitCompoundWordBackup(word) {
  if (!word || word.length < 6) return null;
  for (let i = 3; i <= word.length - 3; i++) {
    const left = word.slice(0, i);
    const right = word.slice(i);
    if (COMMON_ROOT_WORDS[left] && COMMON_ROOT_WORDS[right]) {
      return [
        { part: left, meaning: COMMON_ROOT_WORDS[left] },
        { part: right, meaning: COMMON_ROOT_WORDS[right] }
      ];
    }
  }
  return null;
}

function generateBaseCandidates(clean) {
  const list = [clean];
  if (clean.endsWith("ies") && clean.length > 4) list.push(clean.slice(0, -3) + "y");
  if (clean.endsWith("es") && clean.length > 4) {
    list.push(clean.slice(0, -2));
    list.push(clean.slice(0, -1));
  }
  if (clean.endsWith("s") && clean.length > 3 && !clean.endsWith("ss")) list.push(clean.slice(0, -1));
  if (clean.endsWith("ed") && clean.length > 4) {
    list.push(clean.slice(0, -1));
    const stem = clean.slice(0, -2);
    list.push(stem);
    if (stem.length >= 3 && stem[stem.length - 1] === stem[stem.length - 2] && !["l", "s", "z"].includes(stem[stem.length - 1])) {
      list.push(stem.slice(0, -1));
    }
  }
  if (clean.endsWith("ing") && clean.length > 5) {
    const stem = clean.slice(0, -3);
    list.push(stem + "e");
    list.push(stem);
  }
  if (clean.endsWith("ly") && clean.length > 4) list.push(clean.slice(0, -2));
  return [...new Set(list)];
}

function getBaseEntryFromDictionary(clean) {
  const candidates = generateBaseCandidates(clean);
  for (const cand of candidates) {
    if (CHILDRENS_DICTIONARY[cand]) return { key: cand, entry: CHILDRENS_DICTIONARY[cand] };
    if (LIVE_DICT_CACHE[cand]) return { key: cand, entry: LIVE_DICT_CACHE[cand] };
  }
  return null;
}

function analyzeWordMorphemes(rawWord) {
  const clean = (rawWord || "").toLowerCase().replace(/[^a-z]/g, "");
  if (!clean) return null;

  const prefixes = [
    { p: "micro", m: "very small" }, { p: "photo", m: "light" }, { p: "hydro", m: "water" },
    { p: "chron", m: "time" }, { p: "trans", m: "across or through" }, { p: "inter", m: "between" },
    { p: "multi", m: "many" }, { p: "super", m: "above or extra" }, { p: "tele", m: "far away" },
    { p: "auto", m: "self" }, { p: "semi", m: "half" }, { p: "tri", m: "three" },
    { p: "bio", m: "life" }, { p: "pre", m: "before" }, { p: "dis", m: "not or apart" },
    { p: "mis", m: "wrongly" }, { p: "non", m: "not" }, { p: "sub", m: "under" },
    { p: "col", m: "together" }, { p: "un", m: "not" }, { p: "re", m: "again" }, { p: "bi", m: "two" }
  ];
  const suffixes = [
    { s: "ation", m: "the act or process of" }, { s: "tion", m: "the act or process of" },
    { s: "ment", m: "result or action of" }, { s: "ness", m: "state of being" },
    { s: "less", m: "without" }, { s: "able", m: "able to be" }, { s: "ible", m: "able to be" },
    { s: "ing", m: "action happening now" }, { s: "ful", m: "full of" }, { s: "ure", m: "action or result" },
    { s: "ity", m: "state or quality of" }, { s: "ous", m: "full of" }, { s: "ed", m: "action in the past" },
    { s: "ly", m: "in a certain way" }, { s: "er", m: "more / a person who" }, { s: "al", m: "relating to" },
    { s: "ic", m: "relating to" }, { s: "s", m: "more than one (plural)" }
  ];

  let working = clean;
  let foundPrefix = null;
  let foundSuffix = null;

  for (const item of prefixes) {
    if (working.startsWith(item.p) && working.length - item.p.length >= 4) {
      foundPrefix = { part: `${item.p}-`, meaning: item.m };
      working = working.slice(item.p.length);
      break;
    }
  }
  for (const item of suffixes) {
    if (working.endsWith(item.s) && working.length - item.s.length >= 4) {
      foundSuffix = { part: `-${item.s}`, meaning: item.m };
      working = working.slice(0, -item.s.length);
      break;
    }
  }

  const dictMatch = getBaseEntryFromDictionary(clean);
  const wikt = LIVE_MORPHEME_CACHE[clean];
  const displayRoot = working || clean;

  let prefix = dictMatch && dictMatch.entry.prefix !== undefined ? dictMatch.entry.prefix : (wikt && wikt.prefix) || foundPrefix;
  let suffix = dictMatch && dictMatch.entry.suffix !== undefined ? dictMatch.entry.suffix : (wikt && wikt.suffix) || foundSuffix;
  let roots =
    (dictMatch && dictMatch.entry.roots) ||
    (wikt && wikt.roots && wikt.roots.length ? wikt.roots : null) ||
    splitCompoundWordBackup(displayRoot) || [
      {
        part: displayRoot,
        meaning:
          COMMON_ROOT_WORDS[displayRoot] ||
          (LIVE_DICT_CACHE[displayRoot] && LIVE_DICT_CACHE[displayRoot].def) ||
          "core base/root word"
      }
    ];

  if (dictMatch) {
    return {
      word: clean,
      verified: true,
      pendingLive: false,
      pos: dictMatch.entry.pos || "word",
      def: dictMatch.entry.def,
      synonyms: Array.isArray(dictMatch.entry.synonyms) ? dictMatch.entry.synonyms : [],
      prefix,
      roots,
      suffix
    };
  }

  return {
    word: clean,
    verified: false,
    pendingLive: true,
    pos: "word",
    def: "Looking up dictionary definition...",
    synonyms: [],
    prefix,
    roots,
    suffix
  };
}

async function fetchLiveDictionaryDefinition(cleanWord) {
  const candidates = generateBaseCandidates(cleanWord);
  for (const cand of candidates) {
    if (LIVE_DICT_CACHE[cand] || CHILDRENS_DICTIONARY[cand]) return true;
    try {
      const res = await fetch(`https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(cand)}`);
      if (!res.ok) continue;
      const data = await res.json();
      if (Array.isArray(data) && data[0] && Array.isArray(data[0].meanings)) {
        let bestChoice = null;
        for (const meaning of data[0].meanings) {
          const pos = meaning.partOfSpeech || "word";
          const meaningSyns = Array.isArray(meaning.synonyms) ? meaning.synonyms : [];
          const defs = Array.isArray(meaning.definitions) ? meaning.definitions : [];
          for (const d of defs) {
            const cleanDef = (d.definition || "").trim();
            if (!cleanDef || /^(see|alternative|plural of|synonym)/i.test(cleanDef)) continue;
            const defSyns = Array.isArray(d.synonyms) ? d.synonyms : [];
            const mergedSyns = [...new Set([...defSyns, ...meaningSyns])]
              .map((s) => String(s || "").trim().toLowerCase())
              .filter((s) => s && s !== cand && /^[a-z -]{2,20}$/.test(s))
              .slice(0, 5);
            bestChoice = { pos, def: cleanDef, synonyms: mergedSyns };
            break;
          }
          if (bestChoice) break;
        }
        if (bestChoice) {
          LIVE_DICT_CACHE[cand] = bestChoice;
          return true;
        }
      }
    } catch (e) {}
  }
  return false;
}

function parseWiktionaryEnglishEtymology(wikitext) {
  if (!wikitext) return null;
  const engMatch = wikitext.match(/==\s*English\s*==([\s\S]*?)(?:\n==[^=]|$)/i);
  if (!engMatch) return null;
  const section = engMatch[1];
  const tplMatch = section.match(/\{\{(prefix|pre|suffix|suf|affix|af|confix|con)\|en\|([^}]+)\}\}/i);
  if (!tplMatch) return null;

  const parts = tplMatch[2]
    .split("|")
    .map((p) => cleanWiktionaryToken(p))
    .filter((p) => p && !/^(t\d*|gloss\d*|alt\d*|lang|nocat)=/i.test(p));

  let prefix = null;
  let suffix = null;
  const roots = [];

  for (const part of parts) {
    const low = part.toLowerCase();
    if (low.endsWith("-")) {
      prefix = { part: low, meaning: AFFIX_MEANINGS[low] || "prefix" };
    } else if (low.startsWith("-")) {
      suffix = { part: low, meaning: AFFIX_MEANINGS[low] || "suffix" };
    } else if (/^[a-z]+$/.test(low)) {
      roots.push({ part: low, meaning: COMMON_ROOT_WORDS[low] || "core base/root word" });
    }
  }
  if (!prefix && !suffix && roots.length < 2) return null;
  return { prefix, roots, suffix };
}

async function fetchWiktionaryMorphemes(cleanWord) {
  if (!cleanWord || LIVE_MORPHEME_CACHE[cleanWord] !== undefined) return;
  try {
    const url = `https://en.wiktionary.org/w/api.php?action=query&prop=revisions&rvprop=content&rvslots=main&format=json&origin=*&titles=${encodeURIComponent(cleanWord)}`;
    const res = await fetch(url);
    if (!res.ok) return;
    const data = await res.json();
    const pages = data && data.query && data.query.pages ? Object.values(data.query.pages) : [];
    const text = pages[0] && pages[0].revisions && pages[0].revisions[0] && pages[0].revisions[0].slots && pages[0].revisions[0].slots.main
      ? pages[0].revisions[0].slots.main["*"]
      : "";
    LIVE_MORPHEME_CACHE[cleanWord] = parseWiktionaryEnglishEtymology(text);
  } catch (e) {
    LIVE_MORPHEME_CACHE[cleanWord] = null;
  }
}

function renderDictionaryCard(info) {
  const box = document.getElementById("dict-result-box");
  if (!box || !info) return;

  const isCompound = info.roots && info.roots.length > 1;
  const rootLabel = isCompound ? `ROOT WORDS (${info.roots.length})` : "ROOT WORD";
  const rootContent = info.roots
    .map(
      (r, idx) => `
      <div style="${isCompound ? "padding:4px 6px; background:#ffffff; border-radius:8px; border:1px solid var(--border);" : ""}">
        <div style="font-weight:800; color:var(--text); font-size:0.95rem;">${isCompound ? `Root ${idx + 1}: ` : ""}${r.part}</div>
        <div style="font-size:0.78rem; color:var(--muted);">${r.meaning}</div>
      </div>`
    )
    .join("");

  const synonymsHtml =
    info.synonyms && info.synonyms.length > 0
      ? `
      <div style="margin:0 0 12px; display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
        <span style="font-size:0.74rem; font-weight:800; color:var(--muted); text-transform:uppercase; letter-spacing:0.03em;">🔁 Synonyms:</span>
        ${info.synonyms
          .map(
            (syn) =>
              `<button class="btn btn-secondary btn-sm" style="min-height:28px; padding:2px 9px; font-size:0.78rem; border-radius:999px;" onclick="lookupDictionaryWord('${syn.replace(/'/g, "\\'")}')">${syn}</button>`
          )
          .join("")}
      </div>`
      : "";

  const badgeText = info.verified
    ? "Verified entry"
    : info.pendingLive
    ? "Searching..."
    : "Word parts";

  box.innerHTML = `
    <div style="border:1.5px solid var(--border); border-radius:16px; padding:14px; background:#ffffff;">
      <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; flex-wrap:wrap; margin-bottom:8px;">
        <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
          <strong style="font-size:1.25rem; color:#0f172a;">${info.word}</strong>
          <span class="pill blue">${info.pos}</span>
          <span class="pill ${info.verified ? "green" : "amber"}">${badgeText}</span>
        </div>
        <button class="btn btn-secondary btn-sm" style="min-height:34px; padding:4px 10px; font-size:0.8rem;" onclick="pronounceWord('${info.word.replace(/'/g, "\\'")}')">🔊 Pronounce</button>
      </div>

      <div class="dict-def-box">
        <div class="dict-def-label">📖 Kid's Dictionary Definition</div>
        <p class="dict-def-text">${info.def}</p>
      </div>

      ${synonymsHtml}

      <div class="morpheme-section-label">Word Parts Breakdown</div>
      <div class="morpheme-grid">
        <div class="morpheme-tile">
          <div style="font-size:0.68rem; font-weight:800; color:var(--muted);">PREFIX</div>
          <div style="font-weight:800; color:var(--text); font-size:0.95rem; margin-top:2px;">${info.prefix ? info.prefix.part : "None"}</div>
          <div style="font-size:0.78rem; color:var(--muted);">${info.prefix ? info.prefix.meaning : "No prefix"}</div>
        </div>
        <div class="morpheme-tile">
          <div style="font-size:0.68rem; font-weight:800; color:var(--muted);">${rootLabel}</div>
          <div class="root-parts-stack">${rootContent}</div>
        </div>
        <div class="morpheme-tile">
          <div style="font-size:0.68rem; font-weight:800; color:var(--muted);">SUFFIX</div>
          <div style="font-weight:800; color:var(--text); font-size:0.95rem; margin-top:2px;">${info.suffix ? info.suffix.part : "None"}</div>
          <div style="font-size:0.78rem; color:var(--muted);">${info.suffix ? info.suffix.meaning : "No suffix"}</div>
        </div>
      </div>
    </div>
  `;
}

async function lookupDictionaryWord(rawWord) {
  const input = document.getElementById("dict-search-input");
  const box = document.getElementById("dict-result-box");
  if (!box) return;
  if (input && rawWord) input.value = rawWord;

  const info = analyzeWordMorphemes(rawWord);
  if (!info) {
    box.innerHTML = `<p style="color:var(--muted); font-size:0.88rem;">Tap any word in the passage to inspect its parts.</p>`;
    return;
  }

  renderDictionaryCard(info);

  if (info.pendingLive) {
    await Promise.all([
      fetchLiveDictionaryDefinition(info.word),
      fetchWiktionaryMorphemes(info.word)
    ]);
    const updated = analyzeWordMorphemes(info.word);
    if (updated) {
      if (updated.pendingLive) {
        updated.pendingLive = false;
        updated.def = `A form of the base word "${updated.roots[0].part}" (connect to Wi-Fi for full dictionary lookup).`;
      }
      renderDictionaryCard(updated);
    }
  }
}
