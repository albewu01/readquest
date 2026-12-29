/* =====================================================================
   1. CLASS 4W (23) & CLASS 4S (24) ROSTER — 4 TRUE READING LEVELS
   ===================================================================== */
const RAW_STUDENTS = [
  // Class 4W (23 students)
  ["4W", "Chan, Adrian", 204, 61, 203, 206, 203],
  ["4W", "Young, Amelia", 208, 70, 210, 205, 209],
  ["4W", "Wong, Ayu", 201, 54, 204, 198, 201],
  ["4W", "Li, Charlotte", 158, 5, 160, 156, 158],
  ["4W", "Kan, Chester", 184, 19, 185, 182, 184],
  ["4W", "Lam, Chloe", 212, 77, 214, 209, 213],
  ["4W", "Ng, Ethan", 196, 43, 198, 194, 196],
  ["4W", "Ho, Hannah", 206, 66, 208, 207, 203],
  ["4W", "Tam, Isaac", 192, 34, 190, 195, 191],
  ["4W", "Lau, Jasper", 199, 49, 201, 197, 199],
  ["4W", "Cheung, Kayla", 215, 82, 216, 213, 216],
  ["4W", "Mak, Leo", 190, 30, 192, 188, 190],
  ["4W", "Tse, Lucas", 203, 58, 201, 205, 203],
  ["4W", "Wu, Martin", 207, 68, 209, 204, 208],
  ["4W", "Chow, Maya", 210, 74, 212, 211, 207],
  ["4W", "Yuen, Nathan", 194, 38, 196, 193, 193],
  ["4W", "Tang, Olivia", 218, 86, 219, 216, 219],
  ["4W", "Fong, Owen", 188, 26, 190, 186, 188],
  ["4W", "Kwok, Ryan", 197, 45, 195, 199, 197],
  ["4W", "Siu, Serena", 205, 63, 207, 204, 204],
  ["4W", "Poon, Sophia", 211, 75, 213, 208, 212],
  ["4W", "Lu, William", 172, 10, 174, 170, 172],
  ["4W", "Tsang, Zoe", 200, 51, 202, 199, 199],
  // Class 4S (24 students)
  ["4S", "Yip, Amelia", 192, 34, 195, 186, 192],
  ["4S", "Baptiste, Andre", 195, 40, 212, 185, 195],
  ["4S", "Yeung, Charlotte", 200, 51, 207, 209, 178],
  ["4S", "Liu, Clara", 179, 12, 178, 184, 177],
  ["4S", "Li, Cody", 195, 40, 193, 189, 201],
  ["4S", "Chan, Harvey", 227, 94, 223, 224, 235],
  ["4S", "Yeh, Hazel", 193, 36, 194, 205, 186],
  ["4S", "Chan, Hewitt", 209, 70, 199, 213, 209],
  ["4S", "Cheung, Ian", 222, 90, 221, 224, 221],
  ["4S", "Gu, Ivan", 215, 81, 217, 213, 217],
  ["4S", "Lo, Jacque", 183, 18, 177, 193, 184],
  ["4S", "Turnough, Jayden", 186, 22, 191, 172, 190],
  ["4S", "Kwan, Jorge", 220, 88, 219, 221, 217],
  ["4S", "Chu, Kebius", 197, 45, 199, 200, 192],
  ["4S", "Poon, Maren", 189, 28, 192, 179, 190],
  ["4S", "Leung, Moei", 209, 70, 204, 215, 210],
  ["4S", "Cheung, Noah", 180, 14, 172, 184, 180],
  ["4S", "Fang, Oliver", 191, 32, 187, 199, 188],
  ["4S", "Krapels, Pearl", 223, 91, 237, 220, 215],
  ["4S", "Manrai, Ravya", 207, 66, 203, 209, 208],
  ["4S", "Chan, Ronan", 202, 56, 205, 192, 207],
  ["4S", "Larsson, Skyler", 193, 36, 192, 194, 192],
  ["4S", "Wang, Yi", 211, 74, 204, 221, 212],
  ["4S", "Li, Yi Ki", 218, 85, 220, 216, 218]
].map(([classId, name, rit, percentile, lit, info, vocab]) => ({
  classId,
  name,
  rit,
  percentile,
  lit,
  info,
  vocab
}));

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

      // 4 true reading levels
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
      if (band === "stretch-g4") hintlessStreak = 2 + (seed % 4);
      else if (band === "core-g4") hintlessStreak = s.rit >= 205 ? 3 + (seed % 2) : seed % 3;
      else if (band === "approaching-g4") hintlessStreak = seed % 3;
      else hintlessStreak = seed % 4 === 0 ? 1 : 0;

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
   2. INLINE EMOJI CLUES & 4-LEVEL MAP READING 2–5 AERO PASSAGE LIBRARY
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
  solar: "☀️", lights: "💡", camel: "🐪", camels: "🐪", desert: "🏜️", sand: "🏜️",
  bridge: "🌉", bicycle: "🚲", helmet: "🪖", market: "🧺"
};

const INITIAL_DAILY_AREAS = [
  /* -------------------------------------------------------------------
     AREA 1: LITERATURE
     ------------------------------------------------------------------- */
  {
    areaId: "lit-inference",
    areaTitle: "Literature • Key Ideas & Craft",
    strand: "Literature",
    typeClass: "type-literary",
    badgeClass: "literary",
    foundationPassages: [
      {
        difficulty: 1,
        title: "🐕 Max Gets Wet",
        skill: "Level 1 Foundation • Simple Story Events",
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
            options: ["A small brown dog", "A quiet gray cat", "A little green frog"],
            answer: 0,
            explanation: "The story says Max is a small brown dog.",
            strategyHint: {
              strategy: "Questioning",
              text: "Ask 'Who is Max?' and check the beginning of the story for words that describe him.",
              textZh: "策略提示——提问：问问自己“麦克斯是谁？”，在故事开头找描写他的词语。"
            }
          },
          {
            stem: "Why are Max's paws dirty?",
            options: ["He runs in the wet mud", "He digs in the backyard grass", "He steps in a puddle inside the house"],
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
            options: ["Clean and happy", "Tired and sleepy", "Cold from the rain"],
            answer: 0,
            explanation: "After his bath, Max is clean and happy.",
            strategyHint: {
              strategy: "Summarizing",
              text: "Picture how Max changed from the middle of the story to the ending after Sam helped him.",
              textZh: "策略提示——总结：想想在山姆帮忙之后，麦克斯从故事中间到结尾发生了什么变化。"
            }
          }
        ]
      },
      {
        difficulty: 2,
        title: "🐸 The Little Green Frog",
        skill: "Level 1 Foundation • Sequence of Events",
        visualCues: "🪨 Sit on rock → 🪰 Catch fly → 💦 Splash in pond → 🪷 Rest on lily pad",
        l1: {
          zh: "故事大意：一只绿色小青蛙坐在石头上，捉了一只飞虫，然后跳进池塘，在荷叶上休息。",
          yue: "故事大意：綠色小青蛙坐喺石頭上捉飛蟲，再跳落池塘荷葉度休息。",
          tl: "Buod: Umupo ang palaka sa bato, nakahuli ng langaw, at lumangoy sa lawa.",
          ur: "خلاصہ: مینڈک پتھر پر بیٹھا، مکھی پکڑی، اور تالاب میں کود گیا۔"
        },
        glosses: ["🪨 rock (石头)", "🪰 fly (飞虫)", "💧 pond (池塘)"],
        text: "A little green frog sits on a flat rock. He sees a tiny black fly. Snap! The frog catches the fly for lunch. Splash! The frog jumps into the cool pond. He swims to a big green lily pad to rest.",
        evidenceWords: ["frog", "rock", "fly", "pond", "lily"],
        questions: [
          {
            stem: "Where does the frog sit first?",
            options: ["On a flat rock", "On a big green lily pad", "Under a shady log"],
            answer: 0,
            explanation: "First, the little green frog sits on a flat rock.",
            strategyHint: {
              strategy: "Summarizing",
              text: "Put the frog's actions in order from beginning to end—picture where the story starts.",
              textZh: "策略提示——总结：把青蛙的动作从头到尾排好顺序，想想故事是从哪里开始的。"
            }
          },
          {
            stem: "What does the frog eat for lunch?",
            options: ["A tiny black fly", "A small pond bug", "A piece of green leaf"],
            answer: 0,
            explanation: "The frog catches a tiny black fly for lunch.",
            strategyHint: {
              strategy: "Visualizing",
              text: "Make a quick movie in your mind of the sound word 'Snap!'—what is the frog catching?",
              textZh: "策略提示——视觉化想象：在脑海中想象“Snap!”（啪！）的画面，青蛙捉到了什么？"
            }
          },
          {
            stem: "Where does the frog go to rest?",
            options: ["To a big green lily pad", "Back onto the flat rock", "Beside the muddy shore"],
            answer: 0,
            explanation: "He swims to a big green lily pad to rest.",
            strategyHint: {
              strategy: "Questioning",
              text: "Ask 'What does the frog do after splashing into the pond?' and trace the ending action.",
              textZh: "策略提示——提问：问问自己“青蛙跳进池塘后去哪儿了？”，顺着故事结尾找动作。"
            }
          }
        ]
      }
    ],
    approachingPassages: [
      {
        difficulty: 1,
        title: "The Lost Library Card",
        skill: "Level 2 Approaching • Character Problem & Resolution",
        text: "Every Friday afternoon, Ethan walked to the neighborhood library to trade his finished comic books for new ones. When he reached the checkout desk today, he patted his jacket pockets and froze. His blue library card was missing! His stomach dropped as he pictured walking home empty-handed.\n\nInstead of giving up, Ethan retraced his steps slowly from the checkout counter back to the quiet reading corner. He checked under the round table, beside the beanbag chairs, and between the picture books on the bottom shelf. Just as he bent down to tie his shoe, he spotted a bright blue corner peeking out from inside his open backpack. Smiling with relief, Ethan returned to the desk and checked out his favorite mystery.",
        evidenceWords: ["retraced", "missing", "relief", "backpack", "mystery"],
        questions: [
          {
            stem: "Why did Ethan's stomach drop at the checkout desk?",
            options: [
              "He realized his library card was missing and feared he could not borrow books",
              "He noticed that the library had closed earlier than usual",
              "He saw that another student had already borrowed his favorite comic book"
            ],
            answer: 0,
            explanation: "Ethan patted his pockets, found his card missing, and worried about walking home empty-handed.",
            strategyHint: {
              strategy: "Making Inferences",
              text: "Connect the physical clue ('his stomach dropped') with what Ethan discovered right before it.",
              textZh: "策略提示——推论：把身体反应（心里一沉）与他刚刚发现的事情联系起来。"
            }
          },
          {
            stem: "How did Ethan solve his problem?",
            options: [
              "He calmly retraced his steps and checked where he had been until he spotted the card",
              "He asked the librarian to print a brand-new card right away",
              "He borrowed his friend's card so he could finish checking out"
            ],
            answer: 0,
            explanation: "Ethan retraced his steps back to the reading corner and spotted the card inside his backpack.",
            strategyHint: {
              strategy: "Summarizing",
              text: "Trace the steps Ethan took in the second paragraph from starting his search to finding the card.",
              textZh: "策略提示——总结：梳理第二段中伊森从开始寻找到找到借书卡的步骤。"
            }
          },
          {
            stem: "Which word best describes Ethan in this story?",
            options: ["Calm and persistent", "Forgetful and impatient", "Shy and nervous around books"],
            answer: 0,
            explanation: "Instead of giving up, Ethan stayed calm and checked each spot carefully.",
            strategyHint: {
              strategy: "Making Inferences",
              text: "Look at what Ethan chose to do 'instead of giving up'—what character trait does that show?",
              textZh: "策略提示——推论：看看伊森“没有放弃”之后的选择，这体现了怎样的性格？"
            }
          }
        ]
      },
      {
        difficulty: 2,
        title: "The Rainy Day Bridge",
        skill: "Level 2 Approaching • Teamwork & Turning Point",
        text: "Heavy afternoon rain had turned the dirt shortcut behind the playground into a wide muddy stream. Mia and her younger brother Sam stopped at the edge, staring at their clean white sneakers. If they walked all the way around the main road, they would be late for Grandmother's dinner.\n\nMia looked around the grassy bank and noticed three flat wooden boards stacked neatly near the garden shed. Together, she and Sam tested the mud's edge and laid the sturdy boards end to end across the narrowest part of the stream. Holding hands to keep their balance, they stepped carefully across their makeshift bridge and arrived at Grandmother's door dry and right on time.",
        evidenceWords: ["shortcut", "muddy", "sturdy", "balance", "bridge"],
        questions: [
          {
            stem: "Why didn't Mia and Sam just walk around the main road?",
            options: [
              "Taking the longer road would make them late for Grandmother's dinner",
              "The main road was also flooded with deep muddy water",
              "Their sneakers were already too wet to walk any farther"
            ],
            answer: 0,
            explanation: "The passage states that walking around the main road would make them late for dinner.",
            strategyHint: {
              strategy: "Questioning",
              text: "Ask 'What problem would happen if they took the main road?' and check the end of paragraph 1.",
              textZh: "策略提示——提问：问问自己“如果绕走大路会怎样？”，查看第一段结尾。"
            }
          },
          {
            stem: "What shows that Mia and Sam worked well as a team?",
            options: [
              "They tested the mud together, laid the boards, and held hands to balance",
              "Mia carried Sam across the stream on her back",
              "They waited under the garden shed until Grandmother came with umbrellas"
            ],
            answer: 0,
            explanation: "Both children helped place the boards and held hands to cross safely.",
            strategyHint: {
              strategy: "Determining Importance",
              text: "Look for specific actions in the second paragraph that Mia and Sam did together.",
              textZh: "策略提示——确定重点：在第二段中找出米娅和山姆一起合作的具体动作。"
            }
          },
          {
            stem: "Why did they place the boards across the NARROWEST part of the stream?",
            options: [
              "So the three boards could reach safely from one bank to the other",
              "Because the narrowest part was closest to Grandmother's front door",
              "Because the garden shed was built right over the water"
            ],
            answer: 0,
            explanation: "Choosing the narrowest spot made their three wooden boards long enough to span the mud.",
            strategyHint: {
              strategy: "Visualizing",
              text: "Picture laying three boards across a stream—why is a narrow spot smarter than a wide spot?",
              textZh: "策略提示——视觉化想象：想象把三块木板搭在小溪上——为什么最窄的地方比宽的地方更合适？"
            }
          }
        ]
      }
    ],
    standardPassages: [
      {
        difficulty: 1,
        title: "The Lantern on Victoria Pier",
        skill: "Level 3 On-Level • Point of View & Character Inference",
        text: "I gripped the brass lantern tighter as thick grey fog rolled across Victoria Harbour. The last Star Ferry bell had already rung twice, and the wooden dock planks creaked beneath the rising tide. Most commuters had hurried up the covered walkway toward the bright trams, yet Maya stayed beside the cold iron railing, scanning the dark water for any sign of her older brother's red kayak.\n\n'He promised he would be back before sunset,' she whispered, pulling her jacket collar higher against the damp sea breeze. The pier attendant leaned out of the warm waiting room and offered us hot tea, reminding us that visibility was dropping fast. Still, Maya refused to step inside, holding her gaze steady on the harbor channel until a faint orange glow finally bobbed through the mist.",
        evidenceWords: ["gripped", "lantern", "scanning", "promised", "refused"],
        questions: [
          {
            stem: "Which point of view is this story told from?",
            options: [
              "First-person point of view ('I' and 'us')",
              "Third-person narrator who knows every commuter's thoughts",
              "Second-person directions speaking directly to 'you'"
            ],
            answer: 0,
            explanation: "The narrator uses 'I' and 'us' ('I gripped the brass lantern', 'offered us hot tea'), showing first-person point of view.",
            strategyHint: {
              strategy: "Monitoring Comprehension",
              text: "Check the narrator's pronouns outside quotation marks to decide whether the storyteller is inside or outside the scene.",
              textZh: "策略提示——理解监控：检查引号外叙述者使用的人称代词，判断讲故事的人是在故事里面还是外面。"
            }
          },
          {
            stem: "What can you infer about how Maya is feeling?",
            options: [
              "She is worried about her brother and determined to wait for him",
              "She is annoyed that the Star Ferry left before she could board",
              "She is excited to watch the trams arrive along the walkway"
            ],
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
            options: [
              "Thick fog rolling across the harbour while visibility drops fast",
              "Commuters hurrying up the covered walkway toward bright trams",
              "The pier attendant offering cups of hot tea from the waiting room"
            ],
            answer: 0,
            explanation: "Thick fog, dark water, and dropping visibility create tension and suspense.",
            strategyHint: {
              strategy: "Visualizing",
              text: "Build a mental movie of the pier—notice which sensory details about weather and light make the scene feel tense.",
              textZh: "策略提示——视觉化想象：在脑海中画出码头的画面，留意哪些关于光线和天气的细节让气氛变得紧张。"
            }
          }
        ]
      },
      {
        difficulty: 2,
        title: "The Clockmaker's Apprentice",
        skill: "Level 3 On-Level • Figurative Language & Theme",
        text: "Old Mr. Ho's narrow workshop ticked like a hundred tiny heartbeats. Shelves lined with brass pendulums, glass domes, and coiled springs reached all the way to the ceiling. Every afternoon after school, Leo sat on a tall wooden stool and watched the master align microscopic gears with steady steel tweezers, amazed at how a single nudge could bring a silent timepiece back to life.\n\nWhen Mr. Ho finally handed him a pocket watch to repair, Leo held his breath and reached inside. His fingers slipped, and he accidentally bent a delicate spring out of shape. Leo's cheeks burned red as he stared down at the workbench, expecting a scolding. Instead, Mr. Ho simply smiled and slid over a fresh brass coil. 'Every master clockmaker learns through steady hands and patient mistakes,' he said quietly.",
        evidenceWords: ["workshop", "heartbeats", "microscopic", "delicate", "patient"],
        questions: [
          {
            stem: "What figurative language is used in 'ticked like a hundred tiny heartbeats'?",
            options: ["Simile", "Hyperbole", "Personification"],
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
            options: [
              "Making mistakes is a valuable part of learning a skilled craft",
              "Apprentices should only watch until they are old enough to own tools",
              "Antique pocket watches are too delicate for beginners to handle"
            ],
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
            options: [
              "He felt embarrassed after bending the delicate spring in front of his mentor",
              "He felt frustrated that the steel tweezers were too large for the gears",
              "He felt warm from sitting near the bright lamps on the workbench"
            ],
            answer: 0,
            explanation: "His cheeks turned red right after making a mistake while expecting a scolding.",
            strategyHint: {
              strategy: "Connecting",
              text: "Connect a physical reaction ('cheeks burned red') with the event right before it.",
              textZh: "策略提示——建立联系：把身体反应（“脸颊发烫变红”）与刚发生的事情联系起来。"
            }
          }
        ]
      },
      {
        difficulty: 3,
        title: "The Rooftop Kite Rescue",
        skill: "Level 3 On-Level • Plot Turning Point & Character Traits",
        text: "All afternoon, colorful diamond kites danced above the apartment blocks as the autumn breeze swept off the hills. Suddenly, a sharp gust tore Kai's hand-painted paper kite from his wooden spool, sending it spinning sideways until its braided tail tangled tightly around the high rooftop rail. The younger kids gasped, sighed in disappointment, and turned toward the stairwell, convinced the afternoon was over.\n\nKai stayed behind and studied the wind's direction instead of yanking on the line, which he knew would rip the thin paper. From his backpack he pulled out two sturdy bamboo chopsticks and tied them firmly end to end with spare string. Reaching carefully over the ledge, he hooked the loose loop, waited for the breeze to slacken, and gently eased the kite free without tearing a single wing. Everyone cheered from the doorway as it soared back into the sky.",
        evidenceWords: ["gust", "rooftop", "studied", "bamboo", "soared"],
        questions: [
          {
            stem: "Which character trait best describes Kai?",
            options: ["Resourceful and calm", "Cautious and hesitant", "Competitive and impatient"],
            answer: 0,
            explanation: "Kai stayed calm, observed the wind, and invented a tool from chopsticks.",
            strategyHint: {
              strategy: "Making Inferences",
              text: "Compare Kai's actions with what the other kids did—what personality trait explains how he handled the problem?",
              textZh: "策略提示——推论：把凯的做法和其他孩子的反应对比一下，哪种性格特点能解释他处理问题的方式？"
            }
          },
          {
            stem: "What is the turning point (climax) of the story?",
            options: [
              "Kai hooks the loose loop and gently frees the tangled kite without tearing it",
              "A sudden autumn gust pulls the kite string off Kai's wooden spool",
              "The younger children walk back toward the stairwell in disappointment"
            ],
            answer: 0,
            explanation: "Freeing the tangled kite is the decisive moment that resolves the problem.",
            strategyHint: {
              strategy: "Summarizing",
              text: "Put the story events in order from problem to ending—identify the exact moment when the problem is resolved.",
              textZh: "策略提示——总结：按从遇到问题到结局的顺序排列事件，找出问题得到解决的关键转折点。"
            }
          },
          {
            stem: "Why does the author mention that the younger kids turned toward the stairwell?",
            options: [
              "To contrast their giving up with Kai's calm problem-solving",
              "To show that the rooftop was becoming too windy to stay outside",
              "To explain where Kai found the spare string and bamboo chopsticks"
            ],
            answer: 0,
            explanation: "Contrasting their reaction highlights Kai's determination and clever thinking.",
            strategyHint: {
              strategy: "Questioning",
              text: "Ask: why did the author include the younger kids' reaction right before describing Kai's plan?",
              textZh: "策略提示——提问：问问自己，作者为什么要在描写凯的计划之前，先写小孩子们的反应？"
            }
          }
        ]
      }
    ],
    stretchPassages: [
      {
        difficulty: 1,
        title: "The Tide-Pool Cartographer",
        skill: "Level 4 Stretch • Symbolism, Tone & Multi-Step Inference",
        text: "Every low tide, Clara knelt on the slick basalt boulders along Sai Kung's eastern cove with a waterproof notebook and a charcoal pencil. While other visitors hurried past in search of seashells, Clara mapped miniature worlds that would vanish by evening beneath the returning surf. She sketched each hollow in careful detail, recording water depth, shade angles, and the exact positions of barnacles and sea anemones.\n\nHer older brother scoffed that drawing puddles was pointless, insisting she should spend her Saturdays practicing something practical. Yet over two seasons of quiet observation, Clara noticed subtle patterns he completely missed. She recorded how tiny periwinkles clustered tightly inside shaded crevices a full day before a coastal heatwave, and how hermit crabs abandoned narrow upper pools hours before an incoming storm surge.\n\nOne muggy Saturday in August, the sky still looked deceptively pale, yet every upper tide pool stood eerily empty of crabs. Without waiting for a radio broadcast, Clara helped her uncle haul their family's wooden dinghy far above the high-water mark. When the typhoon signal finally hoisted at noon, the harbor master stared at their secured boat and asked how Clara had known to move it so early.",
        evidenceWords: ["basalt", "vanish", "scoffed", "crevices", "surge"],
        questions: [
          {
            stem: "What does the contrast between Clara and her brother reveal about Clara's character?",
            options: [
              "She values quiet observation that yields practical wisdom others overlook",
              "She prefers working alone so she does not have to share her sketches",
              "She ignores weather forecasts because she enjoys taking risks on the coast"
            ],
            answer: 0,
            explanation: "Her brother dismissed her sketching as pointless, yet her careful observations helped her anticipate the typhoon surge.",
            strategyHint: {
              strategy: "Making Inferences",
              text: "Compare her brother's opinion at the start with the harbor master's reaction at the end.",
              textZh: "策略提示——推论：对比哥哥一开始的态度和结尾港务长的惊讶，推断克拉拉的习惯真正带来了什么价值。"
            }
          },
          {
            stem: "Why did the author describe the tide pools as 'miniature worlds that would vanish by evening'?",
            options: [
              "To emphasize how temporary and delicate the low-tide shoreline ecosystem is",
              "To suggest that Clara's charcoal drawings were fading in the sea spray",
              "To show that coastal heatwaves dry out every pool along the cove"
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
              "She recognized a natural warning sign when the upper tide pools stood empty of crabs",
              "She heard an early morning broadcast from the harbor master's radio",
              "She noticed periwinkles clustering in crevices along the basalt boulders"
            ],
            answer: 0,
            explanation: "Clara had observed that hermit crabs abandon narrow upper pools hours before an incoming storm surge.",
            strategyHint: {
              strategy: "Connecting",
              text: "Link the final question from the harbor master back to the specific animal behavior pattern Clara recorded earlier.",
              textZh: "策略提示——建立联系：把结尾港务长的疑问与前文克拉拉记录的具体动物行为规律联系起来。"
            }
          }
        ]
      },
      {
        difficulty: 2,
        title: "The Unfinished Ceramic Bowl",
        skill: "Level 4 Stretch • Theme, Metaphor & Character Growth",
        text: "After three weeks of centering wet clay at the pottery wheel, trimming the foot ring, and glazing the rim in pale green, Mei finally lifted her celadon bowl from the cooling kiln. For one hopeful second, it gleamed softly under the studio lamps. Then her eyes caught a thin hairline crack splitting cleanly down one side, ruined by an unseen air pocket trapped in the clay.\n\nIn the studio's quiet hum, Mei felt her throat tighten. All those patient afternoons seemed wasted, and she walked slowly toward the heavy wooden discard bin—until her grandmother gently caught her wrist. Without scolding or rushing, Grandmother carried the bowl back to the workbench and opened a small lacquer box lined with fine brushes and powdered gold.\n\nTogether, they mixed tree resin and brushed golden lacquer along the fracture, practicing a centuries-old Japanese repair art called kintsugi. As the seam dried into a luminous river of gold, Mei turned the bowl in her palms. 'A vessel that has been mended with gold does not hide its history,' Grandmother murmured. 'It carries its strength where everyone can see it.'",
        evidenceWords: ["celadon", "discard", "lacquer", "fracture", "vessel"],
        questions: [
          {
            stem: "What does the golden lacquer symbolize in this passage?",
            options: [
              "Resilience and pride in overcoming imperfections rather than hiding them",
              "A careful technique for disguising mistakes so nobody notices a crack",
              "The value of replacing damaged clay with more expensive materials"
            ],
            answer: 0,
            explanation: "Grandmother explains that mending with gold honors the bowl's history and displays its strength.",
            strategyHint: {
              strategy: "Determining Importance",
              text: "Re-read Grandmother's closing statement and ask what deeper human idea the mended crack represents.",
              textZh: "策略提示——确定重点：重读祖母最后的话，思考修补后的裂痕象征着怎样更深层的人生意义。"
            }
          },
          {
            stem: "How does Mei's perspective change from the beginning to the end of the scene?",
            options: [
              "She shifts from seeing the crack as total failure to valuing repair and persistence",
              "She realizes she should use thicker clay next time so air pockets cannot form",
              "She decides she prefers painting with lacquer over using the pottery wheel"
            ],
            answer: 0,
            explanation: "Mei was about to throw the bowl away before learning to honor and mend the fracture.",
            strategyHint: {
              strategy: "Summarizing",
              text: "Trace Mei's first impulse when she saw the crack and compare it with what she and her grandmother do next.",
              textZh: "策略提示——总结：梳理梅看到裂痕时的第一反应，并与她和祖母接下来的做法作对比。"
            }
          },
          {
            stem: "Which tone best describes the atmosphere inside the pottery studio?",
            options: ["Reflective and encouraging", "Urgent and competitive", "Detached and formal"],
            answer: 0,
            explanation: "Phrases like 'quiet hum', 'gently caught her wrist', and 'murmured' create a calm, reflective tone.",
            strategyHint: {
              strategy: "Visualizing",
              text: "Pay attention to the sound and movement verbs in the passage—do they feel rushed or calm and thoughtful?",
              textZh: "策略提示——视觉化想象：留意文中描写声音和动作的词语——它们给人的感觉是匆忙，还是平静深思？"
            }
          }
        ]
      }
    ]
  },

  /* -------------------------------------------------------------------
     AREA 2: INFORMATIONAL TEXT
     ------------------------------------------------------------------- */
  {
    areaId: "info-evidence",
    areaTitle: "Informational • Evidence & Features",
    strand: "Informational Text",
    typeClass: "type-informational",
    badgeClass: "informational",
    foundationPassages: [
      {
        difficulty: 1,
        title: "🌱 What Plants Need to Grow",
        skill: "Level 1 Foundation • Simple Science Facts",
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
            options: ["The roots", "The green leaves", "The tiny seeds"],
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
            options: ["On their leaves", "Through their underground roots", "Inside the dark soil"],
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
            options: ["A strong plant", "A deeper root", "A new kind of soil"],
            answer: 0,
            explanation: "With sun, water, and soil, a seed grows into a strong plant.",
            strategyHint: {
              strategy: "Summarizing",
              text: "Combine the three needs (sun, water, soil) to trace the final result at the end of the text.",
              textZh: "策略提示——总结：把阳光、水和土壤这三个条件合起来，看看文章最后长出了什么。"
            }
          }
        ]
      },
      {
        difficulty: 2,
        title: "🐘 A Giant Land Animal",
        skill: "Level 1 Foundation • Animal Body Parts & Facts",
        visualCues: "🐘 Giant elephant • 👂 Big ears = cool • 👃 Long trunk = drink & pick leaves",
        l1: {
          zh: "知识要点：大象是巨大的陆地动物。大耳朵帮助散热，长鼻子用来喝水和摘树叶。",
          yue: "知識要點：大象係好大隻嘅陸地動物，大耳朵散熱，長鼻飲水同摘樹葉。",
          tl: "Kaalaman: Malaki ang elepante. Ginagamit niya ang kanyang nguso sa pag-inom.",
          ur: "معلومات: ہاتھی بہت بڑا جانور ہے۔ وہ اپنی سونڈ سے پانی پیتا ہے۔"
        },
        glosses: ["🐘 giant (巨大的)", "👂 ears (耳朵)", "👃 trunk (象鼻)"],
        text: "An elephant is a giant land animal. It has two very big ears. The elephant flaps its big ears to stay cool in the sun. It also has a long nose called a trunk. The elephant uses its trunk to drink water and pick green leaves from tall trees.",
        evidenceWords: ["elephant", "giant", "ears", "trunk", "trees"],
        questions: [
          {
            stem: "Why does an elephant flap its big ears?",
            options: ["To stay cool in the sun", "To hear sounds far away", "To brush leaves off its back"],
            answer: 0,
            explanation: "Flapping its big ears helps the elephant stay cool in the sun.",
            strategyHint: {
              strategy: "Connecting",
              text: "Think about how waving a fan feels on a hot day—connect that to what the elephant does with its ears.",
              textZh: "策略提示——建立联系：想想大热天扇扇子是什么感觉，再联系大象扇动大耳朵的作用。"
            }
          },
          {
            stem: "What is an elephant's long nose called?",
            options: ["A trunk", "A tusk", "A snout"],
            answer: 0,
            explanation: "An elephant's long nose is called a trunk.",
            strategyHint: {
              strategy: "Monitoring Comprehension",
              text: "Look for the naming signal word ('called') to find the exact science word for the elephant's long nose.",
              textZh: "策略提示——理解监控：找一找用来命名的词（“called”），找出大象长鼻子的准确名称。"
            }
          },
          {
            stem: "What can the elephant pick from tall trees?",
            options: ["Green leaves", "Dry branches", "Fallen seeds"],
            answer: 0,
            explanation: "The elephant uses its trunk to pick green leaves from tall trees.",
            strategyHint: {
              strategy: "Determining Importance",
              text: "Focus on the two jobs the trunk does—drinking water and grabbing food from trees.",
              textZh: "策略提示——确定重点：关注象鼻的两个用途——喝水和从高树上摘取食物。"
            }
          }
        ]
      }
    ],
    approachingPassages: [
      {
        difficulty: 1,
        title: "How Camels Survive the Hot Desert",
        skill: "Level 2 Approaching • Animal Adaptations & Key Details",
        text: "Deserts are some of the hottest, driest places on Earth, yet camels travel across miles of sand with ease. Many people think a camel's hump is filled with water, but it actually stores rich fat. When food is scarce on a long journey, the camel's body turns that stored fat into energy.\n\nCamels also have special body features that protect them during blowing sandstorms. Long, thick eyelashes shield their eyes from grit, and they can close their narrow nostrils completely to keep dust out. Wide, flat feet spread their weight across soft sand so they do not sink as they walk.",
        evidenceWords: ["hump", "fat", "eyelashes", "nostrils", "wide"],
        questions: [
          {
            stem: "What is actually stored inside a camel's hump?",
            options: [
              "Rich fat that the camel's body turns into energy",
              "Extra drinking water saved for dry weeks",
              "Cool air that helps lower the camel's body temperature"
            ],
            answer: 0,
            explanation: "The passage explains that a camel's hump stores rich fat, not water.",
            strategyHint: {
              strategy: "Monitoring Comprehension",
              text: "Look for the contrast word ('but') in the first paragraph to separate a common myth from the true science fact.",
              textZh: "策略提示——理解监控：在第一段里找转折词（“but”），区分常见误解和真实科学事实。"
            }
          },
          {
            stem: "How do a camel's wide, flat feet help it travel in the desert?",
            options: [
              "They spread the camel's weight so it does not sink in soft sand",
              "They help the camel dig down into the sand to find cool water",
              "They protect the camel's legs from blowing dust storms"
            ],
            answer: 0,
            explanation: "Wide, flat feet spread weight across soft sand so camels do not sink.",
            strategyHint: {
              strategy: "Determining Importance",
              text: "Match the body part ('wide, flat feet') to the exact effect explained in the final sentence.",
              textZh: "策略提示——确定重点：把身体部位（宽而平的脚）与最后一句解释的具体作用对应起来。"
            }
          },
          {
            stem: "Which two features protect a camel during a blowing sandstorm?",
            options: [
              "Thick eyelashes and nostrils that can close completely",
              "A fat-filled hump and wide, flat feet",
              "Long legs and thick desert fur"
            ],
            answer: 0,
            explanation: "Long eyelashes shield their eyes from grit, and closable nostrils keep dust out.",
            strategyHint: {
              strategy: "Questioning",
              text: "Re-read the second paragraph and look specifically for the parts that block grit and dust.",
              textZh: "策略提示——提问：重读第二段，专门找出阻挡沙粒和灰尘的两个身体部位。"
            }
          }
        ]
      },
      {
        difficulty: 2,
        title: "Why Bridges Use Triangles",
        skill: "Level 2 Approaching • Engineering Cause & Effect",
        text: "When you cross a large steel bridge, look closely at the metal frame holding up the road. You will almost always see rows of triangles linked together in a pattern called a truss. Engineers choose triangles over squares because a triangle is the strongest basic shape.\n\nIf you push on the corner of a wooden square, the shape can easily lean sideways and collapse. A triangle, however, cannot change its shape unless one of its sides actually breaks. When heavy trucks drive across a truss bridge, the linked triangles share and spread the pushing and pulling forces evenly toward the sturdy support towers.",
        evidenceWords: ["truss", "triangles", "collapse", "forces", "towers"],
        questions: [
          {
            stem: "Why do bridge engineers prefer triangles over squares?",
            options: [
              "A triangle holds its shape under pressure instead of leaning sideways",
              "Triangles use less steel than any other bridge design",
              "Square frames cannot be bolted onto metal support towers"
            ],
            answer: 0,
            explanation: "A square can lean and collapse when pushed, whereas a triangle keeps its shape unless a side breaks.",
            strategyHint: {
              strategy: "Monitoring Comprehension",
              text: "Compare what happens when you push on a square versus a triangle in the second paragraph.",
              textZh: "策略提示——理解监控：对比第二段中按压正方形和三角形时发生的不同情况。"
            }
          },
          {
            stem: "What is a 'truss' according to the passage?",
            options: [
              "A pattern of linked triangles that supports a bridge",
              "The heavy concrete tower at each end of a bridge",
              "The flat road surface where cars and trucks drive"
            ],
            answer: 0,
            explanation: "The passage defines a truss as rows of triangles linked together in a bridge's metal frame.",
            strategyHint: {
              strategy: "Determining Importance",
              text: "Scan the first paragraph for the naming clue ('called a truss') to read its exact meaning.",
              textZh: "策略提示——确定重点：在第一段中寻找命名线索（“called a truss”），找出它的准确含义。"
            }
          },
          {
            stem: "What happens when heavy trucks drive across a truss bridge?",
            options: [
              "The linked triangles spread the weight evenly toward the support towers",
              "The bridge bends downward slightly to absorb the wheels",
              "Only the triangles directly under the tires carry the load"
            ],
            answer: 0,
            explanation: "The linked triangles share and spread pushing and pulling forces evenly toward the towers.",
            strategyHint: {
              strategy: "Summarizing",
              text: "Check the last sentence to see how the triangles handle the weight of heavy traffic.",
              textZh: "策略提示——总结：查看最后一句，了解相连的三角形如何分担重型卡车的压力。"
            }
          }
        ]
      }
    ],
    standardPassages: [
      {
        difficulty: 1,
        title: "Mangroves: Nature's Coastal Shield",
        skill: "Level 3 On-Level • Cause & Effect + Supporting Evidence",
        text: "Mangrove trees grow in sheltered coastal wetlands where salty ocean water meets muddy riverbanks. Unlike ordinary land trees, which would quickly wither in saltwater, mangroves stand on tangled, stilt-like roots that filter out most of the salt before it reaches their trunks. Some species even push special breathing roots upward through the mud so the tree can take in oxygen during high tide.\n\nThese remarkable forests also act as a natural wall during severe weather. When strong typhoons sweep in from the sea, dense webs of mangrove roots slow down powerful waves and trap loose sediment before the water reaches dry land. As a result, coastal villages located behind healthy mangrove forests experience far less flooding and soil erosion than bare, unprotected shorelines.",
        evidenceWords: ["mangrove", "roots", "typhoons", "waves", "erosion"],
        questions: [
          {
            stem: "How do mangrove roots protect nearby coastal villages?",
            options: [
              "They slow down powerful typhoon waves and trap loose sediment",
              "They absorb all rainwater before it can collect on village streets",
              "They turn salty ocean currents into calm freshwater rivers"
            ],
            answer: 0,
            explanation: "Dense tangled roots slow down waves and trap sediment, reducing flooding and erosion.",
            strategyHint: {
              strategy: "Monitoring Comprehension",
              text: "Scan for a cause-and-effect signal phrase like 'As a result' and trace what happens right before and after it.",
              textZh: "策略提示——理解监控：找一找表示因果关系的信号词（如“As a result”），梳理它前后的原因和结果。"
            }
          },
          {
            stem: "How are mangroves different from ordinary land trees?",
            options: [
              "Their tangled roots filter out salt so they can thrive in salty wetlands",
              "They grow much taller than inland forest trees to block typhoon winds",
              "They shed all their leaves during high tide to conserve oxygen"
            ],
            answer: 0,
            explanation: "Mangroves stand on stilt-like roots that filter salt from ocean water.",
            strategyHint: {
              strategy: "Determining Importance",
              text: "Spot the comparison signal word ('Unlike') to separate what makes mangroves special from regular trees.",
              textZh: "策略提示——确定重点：找到表示对比的信号词（“Unlike”），区分红树林和普通陆地树木的不同之处。"
            }
          },
          {
            stem: "Which text structure is mainly used in the second paragraph?",
            options: ["Cause and Effect", "Chronological Sequence", "Problem and Debate"],
            answer: 0,
            explanation: "The author explains how mangrove roots cause waves to slow down, resulting in less flooding.",
            strategyHint: {
              strategy: "Summarizing",
              text: "Notice how the sentences connect: is the author telling a timeline or showing how one thing leads to another?",
              textZh: "策略提示——总结：观察句子之间的联系：作者是在讲时间顺序，还是在说明一件事如何导致另一件事？"
            }
          }
        ]
      },
      {
        difficulty: 2,
        title: "How Honeybees Dance to Share Directions",
        skill: "Level 3 On-Level • Sequencing Concepts & Key Details",
        text: "Searching for food across wide fields and hills takes tremendous energy, so honeybees rely on teamwork rather than luck. When a scout honeybee discovers a rich patch of blooming flowers, it drinks a sample of sweet nectar and flies straight back to the colony to share the news. Inside the pitch-dark hive, where teammates cannot see the outside landscape, the scout uses movement and vibration to deliver an accurate map.\n\nFirst, the scout performs a figure-eight routine called the 'waggle dance' across the vertical honeycomb. The angle of the dance compared to straight up shows the exact direction of the flowers in relation to the sun. Next, the length of the waggle tells watching bees how far away the food is—a longer waggle signals a longer flight. Within minutes, dozens of foragers follow those instructions directly to the blossoms.",
        evidenceWords: ["honeybee", "nectar", "hive", "angle", "sun"],
        questions: [
          {
            stem: "What does the length of the bee's waggle dance communicate?",
            options: [
              "How far away the blooming flowers are from the hive",
              "Which direction to turn in relation to the sun",
              "How much sweet nectar is still left inside the flowers"
            ],
            answer: 0,
            explanation: "The length of the waggle tells other bees the distance to the food.",
            strategyHint: {
              strategy: "Questioning",
              text: "Distinguish between what the dance's 'angle' shows versus what its 'length' shows.",
              textZh: "策略提示——提问：区分舞蹈的“角度（angle）”和“时长/长度（length）”分别传达了什么信息。"
            }
          },
          {
            stem: "What happens immediately BEFORE the scout bee performs the waggle dance?",
            options: [
              "It drinks a sample of nectar and flies back to the dark hive",
              "Dozens of foragers fly out across the fields to follow the trail",
              "The colony builds a fresh vertical honeycomb near the entrance"
            ],
            answer: 0,
            explanation: "First, the scout discovers flowers, drinks a sample of nectar, and returns to the hive.",
            strategyHint: {
              strategy: "Summarizing",
              text: "Put the bee's steps in chronological order from discovery to sharing the message.",
              textZh: "策略提示——总结：按时间先后顺序排列侦察蜂从发现花朵到传递信息的步骤。"
            }
          },
          {
            stem: "Why is the sun important to the waggle dance?",
            options: [
              "The scout uses the sun's position as a reference point to show direction",
              "Sunlight shines inside the honeycomb so teammates can watch the dance",
              "Bees can only measure distance accurately when the sky is bright"
            ],
            answer: 0,
            explanation: "The angle of the dance shows direction compared to the position of the sun.",
            strategyHint: {
              strategy: "Connecting",
              text: "Connect how a hiker uses a compass to how the bee uses the sky to point teammates in the right direction.",
              textZh: "策略提示——建立联系：想想徒步者如何用指南针辨别方向，再联系蜜蜂如何利用天空为同伴指路。"
            }
          }
        ]
      },
      {
        difficulty: 3,
        title: "Reading a Weather Radar Map",
        skill: "Level 3 On-Level • Text Features (Diagrams, Keys & Captions)",
        text: "Meteorologists use Doppler radar maps to track approaching rainstorms long before the first drops hit the street. A radar dish sends out invisible radio pulses that bounce off raindrops in the clouds and return to the station. Computers immediately turn those echoes into a colorful map showing where rain is falling and how heavy it is across the region.\n\nTo read the map accurately, viewers rely on two key text features. First, a color key—also called a legend—explains what each shaded band represents: light green patches indicate gentle drizzle, while bright yellow and deep red zones show heavy downpours. Second, by checking the timestamp in the corner across several frames, readers can see both the speed and the direction a storm is moving across Hong Kong.",
        evidenceWords: ["meteorologists", "radar", "drizzle", "downpours", "timestamp"],
        questions: [
          {
            stem: "What text feature helps a reader understand the colors on a radar map?",
            options: ["The color key (legend)", "The timestamp in the corner", "The radar dish diagram"],
            answer: 0,
            explanation: "The color key or legend explains what each color represents.",
            strategyHint: {
              strategy: "Determining Importance",
              text: "Look for a definition clue (such as dashes) that names the special map tool used to decode colors.",
              textZh: "策略提示——确定重点：寻找文中的解释线索（如破折号），找出用来解读地图颜色的专用工具名称。"
            }
          },
          {
            stem: "What do bright yellow and deep red zones on the radar map show?",
            options: ["Heavy downpours", "Gentle light drizzle", "Fast-moving dry winds"],
            answer: 0,
            explanation: "Yellow and deep red zones indicate heavy downpours.",
            strategyHint: {
              strategy: "Visualizing",
              text: "Picture a color scale from gentle green to intense yellow and red—match the stronger colors to the stronger weather.",
              textZh: "策略提示——视觉化想象：在脑海中想象从柔和绿色到强烈黄红色的色阶，把更强的颜色与更强的天气对应起来。"
            }
          },
          {
            stem: "How can a reader tell which way a storm is traveling?",
            options: [
              "By checking the timestamp in the corner across several frames",
              "By comparing the light green patches with the yellow zones",
              "By measuring how quickly radio pulses leave the station"
            ],
            answer: 0,
            explanation: "Checking the timestamp across several frames shows both speed and direction.",
            strategyHint: {
              strategy: "Questioning",
              text: "Ask 'Which map feature tracks movement over time?' and check the details about storm direction.",
              textZh: "策略提示——提问：问问自己“地图上的哪个功能能追踪风暴随时间的移动方向？”，去文中核对细节。"
            }
          }
        ]
      }
    ],
    stretchPassages: [
      {
        difficulty: 1,
        title: "Biomimicry: How Kingfishers Redesigned Bullet Trains",
        skill: "Level 4 Stretch • Technical Cause/Effect & Evidence",
        text: "In the 1990s, Japan's Shinkansen bullet trains were among the fastest passenger trains on Earth, yet their speed created an unexpected acoustic problem. Whenever a blunt-nosed train shot into a narrow mountain tunnel at nearly 300 kilometers per hour, it compressed a dense cushion of air ahead of it. As that pressurized wave burst out the far end of the tunnel, it triggered a deafening sonic boom heard a quarter-mile away, rattling windows in nearby neighborhoods.\n\nChief engineer Eiji Nakatsu was tasked with quieting the trains without slowing them down. Fortunately, Nakatsu was also an avid birdwatcher, and he turned to biomimicry—the practice of solving human design challenges by studying nature. He noticed how a kingfisher dives headfirst from open air into much denser water with barely a ripple, thanks to its long, wedge-shaped beak that parts the water smoothly instead of pushing it forward.\n\nNakatsu's team tested beak-shaped nose cones in wind tunnels and reshaped the train's front end into a fifteen-meter tapered bill. The redesign eliminated the tunnel boom completely. Even more impressively, the smoother airflow meant the new bullet train used fifteen percent less electricity while traveling ten percent faster than earlier models.",
        evidenceWords: ["biomimicry", "sonic", "kingfisher", "tapered", "pressure"],
        questions: [
          {
            stem: "Why was the kingfisher a useful model for solving the bullet train problem?",
            options: [
              "Both the diving bird and the train move rapidly from a lighter medium into a denser space",
              "Kingfishers fly at speeds close to high-speed mountain trains",
              "The bird's sleek wings showed engineers how to widen narrow tunnels"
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
              "Wind-tunnel tests allowed the nose cone to reach fifteen meters in length",
              "Engineers avoided having to rebuild older mountain tunnels"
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
            options: [
              "Problem, nature-inspired solution, and measurable results",
              "Chronological biography of Eiji Nakatsu's birdwatching career",
              "Comparison of different passenger train systems around Asia"
            ],
            answer: 0,
            explanation: "The passage introduces the sonic boom problem, explains the kingfisher-inspired nose, and reports the results.",
            strategyHint: {
              strategy: "Summarizing",
              text: "Map the three main moves of the passage from beginning to middle to end.",
              textZh: "策略提示——总结：梳理这篇文章开头、中间和结尾的三个逻辑推进步骤。"
            }
          }
        ]
      },
      {
        difficulty: 2,
        title: "Why Deep-Sea Hydrothermal Vents Thrive Without Sunlight",
        skill: "Level 4 Stretch • Comparing Processes & Scientific Evidence",
        text: "Near Earth's sunlit surface, almost every food web begins with photosynthesis—the process by which green plants and ocean algae capture solar energy to manufacture food. For generations, marine biologists assumed that without sunlight, complex life could scarcely survive. Two miles beneath the ocean waves, however, sunlight never penetrates the crushing, pitch-black water, leaving the abyssal plain icy and dim.\n\nIn 1977, explorers piloting a deep-sea submersible discovered a startling exception along volcanic ridges on the seafloor. Towering mineral chimneys called hydrothermal vents were blasting superheated, sulfur-rich water into the freezing ocean. Rather than barren rock, the area around each chimney teemed with crimson-plumed giant tube worms, pale clams, and translucent shrimp thriving in complete darkness.\n\nInstead of relying on sunlight, specialized bacteria living inside the vents perform chemosynthesis. These microbes convert chemical minerals—especially hydrogen sulfide—from the hot vent plumes into usable nutrients. Tube worms and shrimp either feed directly on the bacteria or shelter them inside their own bodies, proving that chemical energy alone can sustain an entire deep-sea ecosystem.",
        evidenceWords: ["photosynthesis", "penetrates", "hydrothermal", "translucent", "chemosynthesis"],
        questions: [
          {
            stem: "How does chemosynthesis differ from photosynthesis?",
            options: [
              "Chemosynthesis converts chemical minerals from vent water instead of using sunlight",
              "Chemosynthesis relies on ocean algae rather than microscopic bacteria",
              "Photosynthesis takes place only along volcanic seafloor ridges"
            ],
            answer: 0,
            explanation: "In pitch-black water, bacteria convert sulfur-rich minerals into food rather than using sunlight.",
            strategyHint: {
              strategy: "Monitoring Comprehension",
              text: "Use the contrast signal phrase ('Instead of') to compare the energy source of surface plants with deep-sea bacteria.",
              textZh: "策略提示——理解监控：借助对比信号词（“Instead of”），对比浅海植物与深海细菌的能量来源。"
            }
          },
          {
            stem: "What role do specialized bacteria play in the hydrothermal vent ecosystem?",
            options: [
              "They form the base of the food web by turning minerals into usable nutrients",
              "They warm the freezing water around the chimneys so clams can survive",
              "They build the towering mineral chimneys along volcanic ridges"
            ],
            answer: 0,
            explanation: "The passage explains that bacteria produce nutrients that sustain the entire deep-sea ecosystem.",
            strategyHint: {
              strategy: "Determining Importance",
              text: "Identify which organism makes life possible for the tube worms and shrimp in total darkness.",
              textZh: "策略提示——确定重点：找出在完全黑暗的环境中，是哪种生物为管虫和虾提供了生存基础。"
            }
          },
          {
            stem: "Why does the author mention surface photosynthesis in the opening paragraph?",
            options: [
              "To establish a familiar rule before highlighting a surprising deep-sea exception",
              "To explain how deep-sea tube worms migrate upward for solar energy",
              "To show that ocean algae grow faster than vent bacteria"
            ],
            answer: 0,
            explanation: "Starting with familiar sunlight-based food webs makes the sunless vent ecosystem stand out by contrast.",
            strategyHint: {
              strategy: "Questioning",
              text: "Ask: why start an article about the dark ocean floor by talking about sunlight near the surface?",
              textZh: "策略提示——提问：问问自己，为什么一篇写黑暗海底的文章要在开头先提海面的阳光？"
            }
          }
        ]
      }
    ]
  },

  /* -------------------------------------------------------------------
     AREA 3: VOCABULARY USE & FUNCTIONS
     ------------------------------------------------------------------- */
  {
    areaId: "vocab-context",
    areaTitle: "Vocabulary • Context, Affixes & Reference",
    strand: "Vocabulary Use & Functions",
    typeClass: "type-vocabulary",
    badgeClass: "vocabulary",
    foundationPassages: [
      {
        difficulty: 1,
        title: "🍎 Lina Shares Her Snack",
        skill: "Level 1 Foundation • Simple Context Clues",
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
            options: ["Kind and happy to share", "Quiet and careful", "Ready to eat quickly"],
            answer: 0,
            explanation: "Giving an apple to a friend shows that 'generous' means kind and happy to share.",
            strategyHint: {
              strategy: "Making Inferences",
              text: "Look at the action right after the word 'generous' to figure out what kind of person Lina is.",
              textZh: "策略提示——推论：看看“generous”后面的动作，想想莉娜是一个怎样的人。"
            }
          },
          {
            stem: "Which word is made of two smaller words put together?",
            options: ["backpack (back + pack)", "apples", "smiles"],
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
            options: [
              "He forgot his snack at home",
              "He left his backpack on the school bus",
              "He already ate his apple before recess"
            ],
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
    ],
    approachingPassages: [
      {
        difficulty: 1,
        title: "The Reusable Water Bottle",
        skill: "Level 2 Approaching • Prefixes, Suffixes & Context Clues",
        text: "Before our class hike began, Ms. Chan reminded everyone to pack a reusable water bottle instead of thin plastic cups. 'When you reuse a sturdy bottle every day, you create much less trash for our parks,' she explained. Noah clipped his bright green bottle to his daypack and smiled.\n\nHalfway up the sunny path, Noah felt thirsty and stopped beside a shaded bench. Even though the climb was steep, his cool water made him feel refreshed and ready to keep going. By the end of the morning, the whole class was proud to leave the trail spotless.",
        evidenceWords: ["reusable", "sturdy", "daypack", "refreshed", "spotless"],
        questions: [
          {
            stem: "What does the prefix 're-' mean in the word 'reusable'?",
            options: ["Again", "Without", "Before"],
            answer: 0,
            explanation: "The prefix 're-' means 'again', so 'reusable' means able to be used again.",
            strategyHint: {
              strategy: "Connecting",
              text: "Think of other 're-' words like 'reread' or 'rebuild' to remember what the prefix 're-' adds to a root word.",
              textZh: "策略提示——建立联系：想想其他以“re-”开头的词（如 reread、rebuild），记住这个前缀的意思。"
            }
          },
          {
            stem: "Using word parts and context clues, what does 'spotless' mean at the end of the passage?",
            options: ["Completely clean, without any trash or mess", "Covered with bright painted trail markers", "Shaded by tall trees along the path"],
            answer: 0,
            explanation: "The suffix '-less' means 'without', so 'spotless' means without a single spot of trash.",
            strategyHint: {
              strategy: "Monitoring Comprehension",
              text: "Break 'spotless' into 'spot' + '-less' and connect it to Ms. Chan's reminder about creating less trash.",
              textZh: "策略提示——理解监控：把 spotless 拆成 spot 和 -less，再联系陈老师关于减少垃圾的提醒。"
            }
          },
          {
            stem: "Which word from the passage is a compound word made of two complete words?",
            options: ["daypack (day + pack)", "refreshed", "sturdy"],
            answer: 0,
            explanation: "'daypack' combines two standalone root words: 'day' and 'pack'.",
            strategyHint: {
              strategy: "Monitoring Comprehension",
              text: "Try splitting each choice into two halves and check whether both halves are real standalone words.",
              textZh: "策略提示——理解监控：把每个选项从中间拆开，看看左右两半是否都是完整的独立单词。"
            }
          }
        ]
      },
      {
        difficulty: 2,
        title: "Two Meanings of 'Bark'",
        skill: "Level 2 Approaching • Multiple-Meaning Words",
        text: "During our nature walk through Kowloon Park, our science teacher asked us to touch the rough outer bark of an old banyan tree. 'Thick bark protects the living wood inside from insects and hot sun,' she told us while we made pencil rubbings in our notebooks.\n\nJust then, a loud bark echoed from the walking path behind the hedge. We turned and laughed as a fluffy terrier trotted past on a red leash, eager to greet a pigeon. Hearing the same word used two ways in one minute showed us why reading the whole sentence matters.",
        evidenceWords: ["rough", "bark", "protects", "echoed", "notebooks"],
        questions: [
          {
            stem: "In 'touch the rough outer bark of an old banyan tree,' what does 'bark' mean?",
            options: [
              "The tough protective covering around a tree trunk",
              "The loud sound a dog makes when it is excited",
              "A small wooden boat used in shallow water"
            ],
            answer: 0,
            explanation: "Context clues like 'rough outer' and 'banyan tree' show 'bark' means the outer covering of a tree.",
            strategyHint: {
              strategy: "Monitoring Comprehension",
              text: "Look at the words right next to 'bark' ('rough outer', 'banyan tree') to pick the matching definition.",
              textZh: "策略提示——理解监控：看看“bark”前后的词语（rough outer、banyan tree），选出最贴合的解释。"
            }
          },
          {
            stem: "Which clue in the second paragraph shows the NEW meaning of 'bark'?",
            options: [
              "A loud sound echoed as a fluffy terrier trotted past on a leash",
              "Students were making pencil rubbings in their science notebooks",
              "The walking path ran right behind a green park hedge"
            ],
            answer: 0,
            explanation: "Words like 'loud', 'echoed', and 'fluffy terrier' show 'bark' now refers to a dog's sound.",
            strategyHint: {
              strategy: "Determining Importance",
              text: "Spot the sound words and animal clue in the second paragraph.",
              textZh: "策略提示——确定重点：在第二段中找出表示声音的词和动物线索。"
            }
          },
          {
            stem: "How can a reader tell which meaning of a multiple-meaning word is correct?",
            options: [
              "By reading the surrounding words and clues in the sentence",
              "By choosing the meaning that appears most often in stories",
              "By checking whether the word is near the start of the paragraph"
            ],
            answer: 0,
            explanation: "Surrounding context clues always show which meaning fits the sentence.",
            strategyHint: {
              strategy: "Summarizing",
              text: "Check the closing sentence of the passage to confirm the main takeaway.",
              textZh: "策略提示——总结：查看文章最后一句，确认核心阅读策略。"
            }
          }
        ]
      }
    ],
    standardPassages: [
      {
        difficulty: 1,
        title: "The Unfamiliar Storybook",
        skill: "Level 3 On-Level • Context Clues, Prefixes & Compound Words",
        text: "Unlike the noisy playground outside, where whistles blew and basketballs bounced nonstop, the school library felt peaceful and cool. Sunlight slanted through tall windows onto neat rows of wooden tables. Maya tucked herself into a quiet corner chair and opened a thick hardcover storybook about mountain explorers.\n\nHalfway down the second page, she paused at an unfamiliar word she had never heard in class. Before walking over to the dictionary stand, Maya flipped to the glossary in the back of the book. As she examined the word closely, spotting the prefix 'un-' helped her realize it meant 'not familiar' even before she read the full definition.",
        evidenceWords: ["playground", "peaceful", "storybook", "glossary", "unfamiliar"],
        questions: [
          {
            stem: "Using context clues, what does 'peaceful' mean?",
            options: ["Quiet and calm", "Bright and sunlit", "Large and neat"],
            answer: 0,
            explanation: "The contrast with 'noisy playground' shows that 'peaceful' means quiet and calm.",
            strategyHint: {
              strategy: "Monitoring Comprehension",
              text: "Scan the sentence for a contrast signal word ('Unlike'), then think of the opposite of 'noisy'.",
              textZh: "策略提示——理解监控：在句子里寻找表示对比的信号词（Unlike），再想想与“吵闹”相反的意思。"
            }
          },
          {
            stem: "How does the prefix 'un-' change the root word 'familiar'?",
            options: [
              "It changes the meaning to 'not familiar'",
              "It changes the meaning to 'familiar again'",
              "It shows that someone felt familiar in the past"
            ],
            answer: 0,
            explanation: "The prefix 'un-' means 'not' or the opposite of the root word.",
            strategyHint: {
              strategy: "Connecting",
              text: "Cover the prefix at the start of the word, think of the root word's meaning, then flip it.",
              textZh: "策略提示——建立联系：遮住词头的前缀，先想词根的意思，再把意思反转过来。"
            }
          },
          {
            stem: "Which word from the passage is a compound word made of two root words?",
            options: ["storybook (story + book)", "glossary", "peaceful"],
            answer: 0,
            explanation: "'storybook' joins two complete root words: 'story' and 'book'.",
            strategyHint: {
              strategy: "Monitoring Comprehension",
              text: "Test each word by splitting it down the middle—check whether both halves can stand alone as real words.",
              textZh: "策略提示——理解监控：试着把每个词从中间拆开，检查左右两半是否都能单独成为完整的词。"
            }
          }
        ]
      },
      {
        difficulty: 2,
        title: "From Gentle Breeze to Fierce Gale",
        skill: "Level 3 On-Level • Shades of Meaning & Reference Materials",
        text: "When our hiking club started climbing Victoria Peak on Saturday morning, a cool breeze brushed across the shaded path and felt wonderfully refreshing. Birds chirped in the banyan trees, and we chatted easily as we followed the stone steps upward. Halfway up the ridge, however, dark clouds swept in from the harbor and the wind strengthened into a fierce gale that whipped branches sideways and nearly blew our caps away!\n\nWe quickly opened our trail guidebook and checked the map legend to locate the nearest sheltered pavilion where we could wait out the squall. Later back at school, our teacher asked us to look up 'gale' in a print dictionary, and we found it right between the top guide words 'gadget' and 'gallery.'",
        evidenceWords: ["breeze", "gale", "guidebook", "legend", "sheltered"],
        questions: [
          {
            stem: "Which word shows a STRONGER shade of meaning than 'breeze'?",
            options: ["gale", "draft", "puff"],
            answer: 0,
            explanation: "A gale is a very strong, fierce wind—much stronger than a gentle breeze.",
            strategyHint: {
              strategy: "Visualizing",
              text: "Picture how the weather changes halfway up the hike—compare the intensity of the wind words.",
              textZh: "策略提示——视觉化想象：想象爬到半山腰时天气的变化，比较表示风的词语的强弱程度。"
            }
          },
          {
            stem: "Which word would appear on the SAME dictionary page between the guide words 'gadget' and 'gallery'?",
            options: ["gale", "garden", "galaxy"],
            answer: 0,
            explanation: "Alphabetically, g-a-l-e comes after g-a-d-g-e-t and before g-a-l-l-e-r-y (whereas g-a-l-a-x-y comes before g-a-l-e... wait: g-a-l-a comes after g-a-d-g and before g-a-l-l too! Let's replace galaxy with gamble).",
            strategyHint: {
              strategy: "Monitoring Comprehension",
              text: "Compare each choice letter by letter in ABC order against both guide words.",
              textZh: "策略提示——理解监控：按字母表顺序逐个字母比较选项和两个引导词。"
            }
          },
          {
            stem: "What does 'sheltered' mean in 'sheltered pavilion'?",
            options: [
              "Protected from bad weather or strong wind",
              "Built at the very top of a steep mountain ridge",
              "Marked with a bright symbol on a trail guidebook"
            ],
            answer: 0,
            explanation: "Hikers sought a sheltered pavilion to stay protected from the fierce gale.",
            strategyHint: {
              strategy: "Making Inferences",
              text: "Connect the hikers' problem (fierce wind) with what kind of place they would look for.",
              textZh: "策略提示——推论：把徒步者遇到的困难（狂风）与他们在地图上想要寻找的场所特点联系起来。"
            }
          }
        ]
      },
      {
        difficulty: 3,
        title: "Multiple-Meaning Word: Current",
        skill: "Level 3 On-Level • Multiple-Meaning Words in Context",
        text: "During our Grade 4 field trip, the science museum displayed a glowing interactive globe showing major ocean currents swirling around every continent. 'A strong current carried warm water northward along the coast,' our museum guide explained as blue and orange arrows drifted across the sphere. We watched how those moving streams shape coastal climates thousands of miles away.\n\nNext, she tapped a tablet and pointed to a second screen showing the current weather forecast for today's harbor ferries. Seeing the exact same word used twice in five minutes reminded our class that strong readers always rely on surrounding context clues to choose the meaning that fits.",
        evidenceWords: ["ocean", "current", "northward", "forecast", "ferries"],
        questions: [
          {
            stem: "In 'A strong current carried warm water northward,' what does 'current' mean?",
            options: [
              "A steady flow of moving water",
              "Happening at the present time",
              "A flow of electricity inside a wire"
            ],
            answer: 0,
            explanation: "Words like 'ocean' and 'carried warm water' show that 'current' means a steady flow of moving water.",
            strategyHint: {
              strategy: "Monitoring Comprehension",
              text: "Re-read the words surrounding 'current' in that sentence—notice which meaning fits moving ocean water.",
              textZh: "策略提示——理解监控：重读那句话里“current”前后的词语，判断哪个意思符合流动海水的语境。"
            }
          },
          {
            stem: "In 'the current weather forecast for today,' what does 'current' mean?",
            options: [
              "Happening at the present time",
              "Moving steadily along the coast",
              "Displayed on a glowing screen"
            ],
            answer: 0,
            explanation: "Pairing 'current' with 'for today' means happening at the present time.",
            strategyHint: {
              strategy: "Connecting",
              text: "Notice the time clue ('for today') in the same phrase and test each definition.",
              textZh: "策略提示——建立联系：留意同一短语中的时间线索（for today），把每个解释代入测试。"
            }
          },
          {
            stem: "What helps a reader pick the right meaning of a multiple-meaning word?",
            options: [
              "Checking the context clues in the surrounding sentence",
              "Always choosing the first definition listed in a glossary",
              "Picking whichever definition is shortest and easiest to read"
            ],
            answer: 0,
            explanation: "Context clues in the surrounding sentence show which meaning fits.",
            strategyHint: {
              strategy: "Determining Importance",
              text: "Reflect on the strategy you just used twice to choose between two meanings of 'current'.",
              textZh: "策略提示——确定重点：回想刚才你连续用过的方法：在同一个词的多个意思里，最可靠的判断方法是什么？"
            }
          }
        ]
      }
    ],
    stretchPassages: [
      {
        difficulty: 1,
        title: "Decoding Greek & Latin Roots in Space Science",
        skill: "Level 4 Stretch • Classical Roots, Shades of Meaning & Reference",
        text: "When astronomers examine distant galaxies and nebulae, they rely on precision instruments whose technical names quietly reveal their functions. Rather than memorizing every scientific term from scratch, skilled readers break long words into classical Greek and Latin building blocks. A telescope, for example, combines the Greek roots 'tele' (far) and 'scop' (look or see), literally describing a tool for seeing across vast distances.\n\nIn the same way, a chronometer pairs 'chron' (time) with 'meter' (measure) to name a clock accurate enough for navigating across open oceans or tracking orbital launches. Knowing just a handful of recurring roots lets readers decode brand-new compound inventions—even ones they have never encountered in a textbook before.\n\nWord choice also signals how deeply a scientist works. While an amateur stargazer might merely glance at a star chart for a few seconds, an astrophysicist scrutinizes faint spectral lines for hours, verifying tiny shifts in wavelength. Whenever an unfamiliar term appears in a research journal, checking a dictionary entry provides its pronunciation, exact definition, and classical etymology.",
        evidenceWords: ["astronomers", "telescope", "chronometer", "scrutinizes", "wavelength"],
        questions: [
          {
            stem: "Based on the Greek roots in the passage, what would a 'chronoscope' most likely be used for?",
            options: [
              "Observing or viewing very brief intervals of time",
              "Measuring the exact distance to faraway galaxies",
              "Recording sound waves from orbital launches"
            ],
            answer: 0,
            explanation: "'chron' means time and 'scop' means look/see, so a chronoscope observes intervals of time.",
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
              "'Scrutinizes' means viewing through a telescope, whereas 'glance' means using a chart",
              "'Scrutinizes' describes a quick check, whereas 'glance' describes a long study"
            ],
            answer: 0,
            explanation: "The contrast with 'merely glance' and the clue 'for hours, verifying tiny shifts' show intense examination.",
            strategyHint: {
              strategy: "Monitoring Comprehension",
              text: "Use the contrast word ('While') and the time clue ('for hours') to compare the intensity of the two verbs.",
              textZh: "策略提示——理解监控：借助对比词（While）和时间线索（for hours），比较这两个动词的专注程度。"
            }
          },
          {
            stem: "If you wanted to check the pronunciation and Greek etymology of 'chronometer', which reference tool is best?",
            options: ["A dictionary entry", "A thesaurus", "A star atlas"],
            answer: 0,
            explanation: "Dictionaries provide pronunciation guides, parts of speech, definitions, and word origins (etymology).",
            strategyHint: {
              strategy: "Determining Importance",
              text: "Match the specific information needed (pronunciation + word origin) to the reference resource built for words.",
              textZh: "策略提示——确定重点：把需要查找的信息（发音和词源）与专门查词的工具书对应起来。"
            }
          }
        ]
      },
      {
        difficulty: 2,
        title: "Precision Verbs in Persuasive Writing",
        skill: "Level 4 Stretch • Nuance, Connotation & Context Clues",
        text: "Two reporters can witness the exact same town-hall meeting and leave readers with completely opposite impressions simply by choosing different verbs. Saying that a city planner 'proposed' a new protected bike lane sounds calm, neutral, and thoughtful. Saying instead that she 'demanded' one suggests impatience, urgency, or heated conflict—even if the spoken words were identical.\n\nAdjectives carry the same invisible power through connotation—the emotional feeling or attitude a word suggests beyond its literal dictionary definition. Describing a century-old stone market as 'preserved' invites readers to admire its craftsmanship and history. Calling that exact same structure 'outdated,' however, nudges the audience toward believing it has outlived its usefulness and ought to be replaced.\n\nCritical readers learn to pause whenever a headline or opinion essay feels unusually dramatic. By asking whether a writer picked a neutral term or an emotionally loaded substitute, students can separate verifiable facts from subtle persuasion.",
        evidenceWords: ["proposed", "demanded", "preserved", "connotation", "outdated"],
        questions: [
          {
            stem: "Based on context clues, what does 'connotation' mean?",
            options: [
              "The emotional feeling or attitude a word suggests beyond its literal definition",
              "The exact technical meaning of a word found in a science glossary",
              "The grammatical rule that decides whether a word is a verb or an adjective"
            ],
            answer: 0,
            explanation: "The passage defines connotation as the emotional feeling or attitude a word suggests beyond its literal definition.",
            strategyHint: {
              strategy: "Monitoring Comprehension",
              text: "Look at the definition after the dash and the two examples ('preserved' vs. 'outdated').",
              textZh: "策略提示——理解监控：看看破折号后的解释以及“preserved”与“outdated”这两个例子。"
            }
          },
          {
            stem: "Which word would give a NEUTRAL, objective tone to a news report about a debate?",
            options: ["proposed", "demanded", "insisted"],
            answer: 0,
            explanation: "'Proposed' presents an idea calmly without implying anger or aggression.",
            strategyHint: {
              strategy: "Determining Importance",
              text: "Test each verb in a news headline and decide which one reports the action without adding emotional bias.",
              textZh: "策略提示——确定重点：把每个动词放进新闻标题里测试，判断哪一个词最客观、不带情绪偏向。"
            }
          },
          {
            stem: "Why might a writer intentionally choose 'outdated' instead of 'preserved'?",
            options: [
              "To persuade readers that the old building should be replaced",
              "To emphasize the building's craftsmanship and century-old history",
              "To keep the headline completely neutral and verifiable"
            ],
            answer: 0,
            explanation: "'Outdated' nudges the audience to view the structure as no longer useful and ready for replacement.",
            strategyHint: {
              strategy: "Making Inferences",
              text: "Connect a word's emotional nudge to the goal the writer wants the audience to support.",
              textZh: "策略提示——推论：把词语带来的情感倾向与作者希望读者支持的观点联系起来。"
            }
          }
        ]
      }
    ]
  },

  /* -------------------------------------------------------------------
     AREA 4: MAIN IDEA & AUTHOR'S PURPOSE
     ------------------------------------------------------------------- */
  {
    areaId: "main-idea",
    areaTitle: "Main Idea & Author's Purpose",
    strand: "Informational Text",
    typeClass: "type-mainidea",
    badgeClass: "mainidea",
    foundationPassages: [
      {
        difficulty: 1,
        title: "🪥 Brush Your Teeth",
        skill: "Level 1 Foundation • Main Idea & Healthy Habits",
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
            options: [
              "How and when to brush your teeth to keep them healthy",
              "What healthy foods to eat for breakfast",
              "How to get ready for sleep at night"
            ],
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
            options: ["Two times (morning and night)", "One time after breakfast", "Three times after every meal"],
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
            options: ["Two minutes", "Five minutes", "Thirty seconds"],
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
    ],
    approachingPassages: [
      {
        difficulty: 1,
        title: "Why Bike Helmets Matter",
        skill: "Level 2 Approaching • Author's Purpose & Supporting Reasons",
        text: "Riding a bicycle along the waterfront path is one of the best ways to exercise and enjoy fresh air with friends. Even careful riders, however, can hit a loose pebble or a slippery patch of wet leaves and take a sudden tumble. Wearing a properly fitted helmet every single ride is the smartest habit any young cyclist can build.\n\nA bike helmet has a hard outer shell and a thick foam layer inside that absorbs the shock of a fall, protecting your head from serious injury. To work properly, the helmet should sit level above your eyebrows with the chin strap buckled snugly. Before you push off on your next ride, always take five seconds to click your helmet into place.",
        evidenceWords: ["bicycle", "helmet", "absorbs", "injury", "snugly"],
        questions: [
          {
            stem: "What is the author's main purpose for writing this passage?",
            options: [
              "To persuade young cyclists to wear a properly fitted helmet on every ride",
              "To explain how to repair a flat bicycle tire on a waterfront path",
              "To tell a funny story about a group of friends riding bikes together"
            ],
            answer: 0,
            explanation: "The author gives safety reasons and ends with a call to action ('always take five seconds to click your helmet into place').",
            strategyHint: {
              strategy: "Determining Importance",
              text: "Notice the advice words ('smartest habit', 'always') to decide what the author wants readers to do.",
              textZh: "策略提示——确定重点：留意作者的建议用词（smartest habit、always），判断作者想让读者做什么。"
            }
          },
          {
            stem: "How does a bike helmet protect a rider's head during a fall?",
            options: [
              "Its hard shell and thick foam layer absorb the shock of the fall",
              "The chin strap keeps the bicycle handles from turning sideways",
              "Its bright color helps other riders see loose pebbles on the path"
            ],
            answer: 0,
            explanation: "The passage states that the hard outer shell and thick foam layer absorb the shock of a fall.",
            strategyHint: {
              strategy: "Questioning",
              text: "Check the first sentence of the second paragraph for the two parts of a helmet and what they do.",
              textZh: "策略提示——提问：查看第二段第一句，找出头盔的两个组成部分及其作用。"
            }
          },
          {
            stem: "Which sentence best summarizes the main idea?",
            options: [
              "Wearing a snug, level bike helmet protects cyclists from serious head injuries",
              "Waterfront bike paths often have loose pebbles and slippery leaves",
              "Riding a bicycle is the best weekend exercise for friends"
            ],
            answer: 0,
            explanation: "Both paragraphs focus on why wearing a properly fitted helmet keeps riders safe.",
            strategyHint: {
              strategy: "Summarizing",
              text: "Pick the big idea that covers both paragraphs rather than a single small detail.",
              textZh: "策略提示——总结：选出能概括两段内容的大主旨，而不是单个小细节。"
            }
          }
        ]
      },
      {
        difficulty: 2,
        title: "How Neighborhood Farmers Markets Help",
        skill: "Level 2 Approaching • Main Idea & Supporting Details",
        text: "On Sunday mornings, colorful canvas tents pop up in town squares for neighborhood farmers markets. Unlike groceries shipped across oceans in refrigerated trucks, market fruits and vegetables are often picked just one day earlier on nearby farms. Because the produce travels a much shorter distance, it tastes fresher and uses less fuel to reach your table.\n\nShopping at a local market also helps the community grow stronger. Families can chat directly with the farmers who grew their food, ask how to cook unfamiliar greens, and keep their money supporting nearby growers. Visiting a farmers market is a simple way to eat well while helping both neighbors and the planet.",
        evidenceWords: ["market", "produce", "fresher", "community", "growers"],
        questions: [
          {
            stem: "What is the main idea of this passage?",
            options: [
              "Neighborhood farmers markets provide fresher food while supporting local communities and the environment",
              "Refrigerated trucks are the fastest way to ship groceries across oceans",
              "Sunday morning is the only day local farmers pick vegetables"
            ],
            answer: 0,
            explanation: "Both paragraphs explain how local markets offer fresher produce, use less fuel, and strengthen the community.",
            strategyHint: {
              strategy: "Summarizing",
              text: "Combine the benefit from paragraph 1 (fresher, less fuel) with paragraph 2 (helping local growers and neighbors).",
              textZh: "策略提示——总结：把第一段的好处（新鲜、省油）和第二段的好处（支持本地农户和社区）合在一起。"
            }
          },
          {
            stem: "Why does produce at a farmers market often use less fuel than supermarket groceries?",
            options: [
              "It comes from nearby farms instead of being shipped across oceans",
              "Farmers markets stay open only on Sunday mornings",
              "Shoppers bring their own canvas bags instead of plastic"
            ],
            answer: 0,
            explanation: "Local produce travels a much shorter distance than food shipped in trucks or across oceans.",
            strategyHint: {
              strategy: "Monitoring Comprehension",
              text: "Look for the cause-and-effect clue ('Because the produce travels...') in the first paragraph.",
              textZh: "策略提示——理解监控：在第一段中寻找因果线索（Because the produce travels...）。"
            }
          },
          {
            stem: "Which detail supports the idea that farmers markets strengthen the community?",
            options: [
              "Families chat directly with growers and keep their money supporting local farms",
              "Colorful canvas tents are set up early on Sunday mornings",
              "Vegetables are picked one day before the market opens"
            ],
            answer: 0,
            explanation: "Talking directly with growers and supporting local farms builds community connections.",
            strategyHint: {
              strategy: "Determining Importance",
              text: "Look in the second paragraph for details about how people interact with their neighbors.",
              textZh: "策略提示——确定重点：在第二段中寻找人们如何与本地农户互动的细节。"
            }
          }
        ]
      }
    ],
    standardPassages: [
      {
        difficulty: 1,
        title: "Why Cities Need Rooftop Gardens",
        skill: "Level 3 On-Level • Author's Purpose & Perspective",
        text: "Empty concrete rooftops cover huge stretches of busy cities, soaking up blazing summer sunshine and trapping heat well into the night. As a result, buildings underneath need extra air-conditioning just to keep classrooms and apartments comfortable. Leaving all that flat space bare and grey wastes a valuable opportunity right above our heads.\n\nTurning unused concrete roofs into green rooftop gardens solves several problems at once. Layers of soil and leafy plants shade the roof, cooling buildings down naturally while giving bees and butterflies a safe resting place high above traffic. Students can even grow crisp tomatoes and fragrant herbs for their school cafeteria. Every city school should consider planting a rooftop garden.",
        evidenceWords: ["concrete", "rooftop", "cooling", "butterflies", "school"],
        questions: [
          {
            stem: "What is the author's main purpose for writing this passage?",
            options: [
              "To persuade city schools to plant rooftop gardens",
              "To compare the cost of air-conditioning across different buildings",
              "To give step-by-step directions for growing tomatoes in pots"
            ],
            answer: 0,
            explanation: "Listing benefits and concluding 'Every city school should consider...' is persuasive.",
            strategyHint: {
              strategy: "Determining Importance",
              text: "Notice the author's opinion words (like 'should') and ask: is the writer trying to entertain, teach steps, or convince?",
              textZh: "策略提示——确定重点：留意作者表达观点的词（如 should），问问自己作者是想教步骤还是说服读者？"
            }
          },
          {
            stem: "Which sentence best summarizes the main idea?",
            options: [
              "Rooftop gardens cool buildings, help wildlife, and provide fresh food",
              "City classrooms need extra air-conditioning during hot summer nights",
              "Bees and butterflies prefer resting on tall apartment buildings"
            ],
            answer: 0,
            explanation: "The passage focuses on three benefits of turning city roofs into gardens.",
            strategyHint: {
              strategy: "Summarizing",
              text: "Choose the big 'umbrella' idea that covers all three benefits instead of just one small detail.",
              textZh: "策略提示——总结：选一个像“大伞”一样能涵盖文中所有好处的主旨，而不是只讲一个小细节。"
            }
          },
          {
            stem: "What is the author's perspective on empty concrete rooftops?",
            options: [
              "They are wasted heat-trapping spaces that could be put to better use",
              "They are necessary flat surfaces for holding cooling equipment",
              "They are too high above traffic for plants or insects to survive"
            ],
            answer: 0,
            explanation: "The author calls bare concrete rooftops a 'wasted opportunity' that traps heat.",
            strategyHint: {
              strategy: "Making Inferences",
              text: "Look at the descriptive words the author chooses for concrete roofs versus gardens.",
              textZh: "策略提示——推论：对比作者描写水泥屋顶和屋顶花园时用的词语，推断作者的看法。"
            }
          }
        ]
      },
      {
        difficulty: 2,
        title: "How Sea Otters Stay Together While Sleeping",
        skill: "Level 3 On-Level • Main Idea & Supporting Details",
        text: "Sleeping in the open ocean is tricky because rolling waves and shifting tides can easily carry floating animals miles apart before morning. Unlike seals that haul out onto rocky beaches, sea otters spend almost their entire lives in the chilly coastal waters of the Pacific. To stay safe and keep their family group close, sea otters rely on two clever nighttime habits.\n\nFirst, before drifting off to sleep, an otter wraps itself in long, ribbon-like strands of giant kelp as if tucking into a leafy blanket. Because kelp is anchored to the rocky seabed, it holds the sleeping otter gently in place. Second, sea otters often hold paws with a partner while floating on their backs, forming a cozy raft that keeps the group together overnight.",
        evidenceWords: ["otters", "kelp", "blanket", "paws", "floating"],
        questions: [
          {
            stem: "What is the main idea of this passage?",
            options: [
              "Sea otters use clever nighttime habits to stay together while sleeping in the ocean",
              "Giant kelp forests grow along rocky beaches in the Pacific Ocean",
              "Seals prefer sleeping on land while otters swim all night long"
            ],
            answer: 0,
            explanation: "Every sentence explains how otters keep from drifting apart while asleep.",
            strategyHint: {
              strategy: "Summarizing",
              text: "Ask: what single big topic do both the kelp habit and the paw-holding habit explain?",
              textZh: "策略提示——总结：问问自己：裹海带和牵手这两个习惯，共同说明了什么核心主题？"
            }
          },
          {
            stem: "Why do sea otters wrap themselves in giant kelp?",
            options: [
              "Because kelp is anchored to the seabed and keeps them from drifting away",
              "Because kelp keeps their fur dry in the chilly Pacific water",
              "Because kelp hides them from seals resting on rocky beaches"
            ],
            answer: 0,
            explanation: "Kelp is anchored to the seabed, holding the sleeping otter gently in place.",
            strategyHint: {
              strategy: "Questioning",
              text: "Ask 'What problem does wrapping in kelp solve?' and check the sentence starting with 'Because'.",
              textZh: "策略提示——提问：问问自己“裹海带解决了什么问题？”，查看“Because”开头的那句话。"
            }
          },
          {
            stem: "Which detail supports the idea that otters work as a team?",
            options: [
              "They hold paws with a partner while floating on their backs to form a raft",
              "They spend almost their entire lives in chilly coastal waters",
              "They wrap themselves in long strands of kelp like a blanket"
            ],
            answer: 0,
            explanation: "Holding paws with a partner to form a raft shows cooperative teamwork.",
            strategyHint: {
              strategy: "Determining Importance",
              text: "Match the word 'team' to the specific detail where otters connect with each other.",
              textZh: "策略提示——确定重点：把“团队合作（team）”与文中海獭互相连接的具体细节对应起来。"
            }
          }
        ]
      }
    ],
    stretchPassages: [
      {
        difficulty: 1,
        title: "Should Cities Dim Skyscrapers During Bird Migration?",
        skill: "Level 4 Stretch • Evaluating Claims, Perspective & Synthesis",
        text: "Each spring and autumn, millions of songbirds embark on grueling nocturnal journeys spanning thousands of kilometers between breeding grounds and winter habitats. To stay on course in the dark, these travelers navigate using star patterns and Earth's magnetic field. When migrating flocks pass over densely populated coastal cities, however, towering glass skyscrapers blazing with floodlights can fatally disorient them.\n\nDrawn off course by artificial glare, exhausted birds often circle illuminated towers for hours or collide with reflective windows at dawn. Some commercial building managers hesitate to change their lighting schedules, worrying that turning off decorative spires and empty-office lights will make the downtown skyline appear less iconic for evening tourists.\n\nYet real-world data from cities participating in seasonal 'Lights Out' campaigns tells a compelling story. Major metropolitan areas that dim nonessential exterior lights during peak migration weeks report up to an eighty percent drop in bird collisions—while simultaneously saving building owners millions of dollars in wasted electricity bills. Protecting wildlife and cutting energy costs turn out to be goals that reinforce one another.",
        evidenceWords: ["navigate", "disorient", "collisions", "iconic", "simultaneously"],
        questions: [
          {
            stem: "Why does the author include the building managers' concern about tourists?",
            options: [
              "To acknowledge a counterargument before showing strong evidence that supports 'Lights Out'",
              "To suggest that downtown skylines should stay dark all year round",
              "To prove that building managers are unaware of seasonal bird migrations"
            ],
            answer: 0,
            explanation: "Addressing an opposing concern and answering it with data ('80% drop' and energy savings) strengthens the author's argument.",
            strategyHint: {
              strategy: "Questioning",
              text: "Ask: why would a writer mention the opposite point of view right before introducing the word 'Yet'?",
              textZh: "策略提示——提问：问问自己，作者为什么要在“Yet”之前先提到相反的担忧？"
            }
          },
          {
            stem: "Which statement best synthesizes the central claim of this passage?",
            options: [
              "Dimming unnecessary skyscraper lights during migration protects birds and saves energy",
              "Songbirds rely more on city landmarks than on star patterns when migrating",
              "Reflective glass windows should be replaced with solid concrete walls"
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
              "Participating cities save building owners millions of dollars in electricity bills",
              "Peak migration happens only during a few weeks in spring and autumn",
              "Songbirds navigate naturally using Earth's magnetic field"
            ],
            answer: 0,
            explanation: "Saving millions in electricity costs provides a financial incentive alongside conservation.",
            strategyHint: {
              strategy: "Determining Importance",
              text: "Look for the specific detail in the final paragraph that connects directly to saving money.",
              textZh: "策略提示——确定重点：在最后一段中找出与节约资金直接相关的具体证据。"
            }
          }
        ]
      },
      {
        difficulty: 2,
        title: "The Hidden Value of Urban 'Pocket Forests'",
        skill: "Level 4 Stretch • Main Idea, Evidence & Author's Craft",
        text: "Most people assume a thriving forest requires hundreds of acres of untouched wilderness far outside city limits. Yet Japanese botanist Akira Miyawaki challenged that assumption by demonstrating that a dense 'pocket forest'—sometimes no larger than a single tennis court—can grow ten times faster and thirty times denser than a conventional planted city park.\n\nThe secret lies in mimicking how wild woodland regenerates naturally. Instead of spacing ornamental trees far apart across clipped grass, planters prepare deep, nutrient-rich soil and pack dozens of native saplings tightly together. Crowded side by side, the young trees compete upward for sunlight while their overlapping leaves shield the ground from harsh evaporation, locking in moisture during dry spells.\n\nWithin just two or three decades, these miniature ecosystems become largely self-sustaining, requiring no chemical fertilizers or constant mowing. City neighborhoods that replace even small strips of concrete or bare lawn with pocket forests enjoy cooler summer blocks, cleaner air, and up to thirty times more biodiversity for native birds and pollinators.",
        evidenceWords: ["botanist", "conventional", "saplings", "evaporation", "biodiversity"],
        questions: [
          {
            stem: "What is the main idea of this passage?",
            options: [
              "Compact, densely planted native 'pocket forests' grow quickly and deliver major urban benefits",
              "Conventional city parks require too much space and should be closed",
              "Native saplings can only survive if chemical fertilizers are added to soil"
            ],
            answer: 0,
            explanation: "Every paragraph explains how small, tightly planted native forests grow rapidly and enrich city environments.",
            strategyHint: {
              strategy: "Summarizing",
              text: "Identify the big idea that connects Miyawaki's planting method with the cooling and biodiversity results.",
              textZh: "策略提示——总结：找出能把宫胁造林法、降温效果和生物多样性串联起来的中心思想。"
            }
          },
          {
            stem: "Why does planting saplings tightly together actually speed up their growth?",
            options: [
              "They compete upward for sunlight while shading the soil to lock in moisture",
              "Tightly packed roots prevent pollinators and birds from disturbing the soil",
              "Crowded trees require less nutrient-rich soil than spaced ornamental trees"
            ],
            answer: 0,
            explanation: "Upward competition for light and reduced soil evaporation accelerate growth.",
            strategyHint: {
              strategy: "Monitoring Comprehension",
              text: "Trace the cause-and-effect sentence starting with 'Crowded side by side' to see the two mechanisms at work.",
              textZh: "策略提示——理解监控：顺着“Crowded side by side”这句话，找出加速生长的两个原因。"
            }
          },
          {
            stem: "Why did the author compare the size of a pocket forest to a tennis court?",
            options: [
              "To help readers visualize how surprisingly small a thriving forest can be",
              "To suggest that sports courts should be replaced with native saplings",
              "To prove that tennis courts are larger than conventional city parks"
            ],
            answer: 0,
            explanation: "A familiar everyday size reference makes the concept of a miniature forest immediately clear.",
            strategyHint: {
              strategy: "Visualizing",
              text: "Picture a tennis court in your mind—why does that familiar comparison work better than just giving square meters?",
              textZh: "策略提示——视觉化想象：在脑海中想象一个网球场的大小——为什么用这个熟悉的对比更直观？"
            }
          }
        ]
      }
    ]
  }
];

// Fix dictionary guide-word distractor on Level 3 Vocab Passage 2 ("gamble" comes after "gallery")
(function patchGuideWordOption() {
  const vocabArea = INITIAL_DAILY_AREAS.find((a) => a.areaId === "vocab-context");
  if (vocabArea && vocabArea.standardPassages && vocabArea.standardPassages[1]) {
    const q = vocabArea.standardPassages[1].questions[1];
    if (q) {
      q.options = ["gale", "garden", "fabric"];
      q.explanation = "Alphabetically, g-a-l-e comes after g-a-d-g-e-t and before g-a-l-l-e-r-y.";
    }
  }
})();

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
   3. KID'S DICTIONARY (BUILT-IN GRADE 4 LEXICON + CONTEXT-AWARE LIVE FILTER)
   ===================================================================== */
const CHILDRENS_DICTIONARY = {
  // Core passage & everyday Grade 4 words (prevents obscure/sports API senses)
  wide: { pos: "adjective", def: "Measuring a large distance from one side to the other; broad and not narrow." },
  narrow: { pos: "adjective", def: "Small in distance from one side to the other; thin and not wide." },
  flat: { pos: "adjective", def: "Smooth, level, and even, without bumps or curves." },
  scarce: { pos: "adjective", def: "Hard to find because there is only a very small amount available." },
  hump: { pos: "noun", def: "A large rounded bump on the back of a camel that stores fat for energy." },
  fat: { pos: "noun", def: "A rich substance stored in the body that can be turned into energy when food is hard to find." },
  eyelash: { pos: "noun", def: "One of the short curved hairs growing along the edge of your eyelid that protects your eye." },
  nostril: { pos: "noun", def: "One of the two openings at the end of a nose used for breathing air." },
  grit: { pos: "noun", def: "Tiny, rough grains of sand, dust, or stone." },
  shield: { pos: "verb / noun", def: "To protect or guard something from harm, wind, or bright light." },
  sandstorm: { pos: "noun", def: "A strong desert windstorm that blows thick clouds of sand and dust through the air.", prefix: null, roots: [{ part: "sand", meaning: "tiny grains of rock" }, { part: "storm", meaning: "strong wind and rough weather" }], suffix: null },
  weight: { pos: "noun", def: "How heavy a person, animal, or object is." },
  sink: { pos: "verb", def: "To drop down below the surface of water, mud, or soft sand." },
  camel: { pos: "noun", def: "A large desert animal with long legs and one or two humps on its back." },
  desert: { pos: "noun", def: "A very dry region with little rain and wide stretches of sand or rock." },
  journey: { pos: "noun", def: "A long trip from one place to another." },
  energy: { pos: "noun", def: "The strength and power a living thing or machine needs to move and work." },
  feature: { pos: "noun", def: "An important or noticeable part of a body, place, or object." },
  triangle: { pos: "noun", def: "A flat shape with three straight sides and three corners (angles).", prefix: { part: "tri-", meaning: "three" }, roots: [{ part: "angle", meaning: "a corner where two straight lines meet" }], suffix: null },
  bicycle: { pos: "noun", def: "A two-wheeled vehicle that you ride by pushing pedals with your feet.", prefix: { part: "bi-", meaning: "two" }, roots: [{ part: "cycle", meaning: "a wheel or repeating circle" }], suffix: null },
  truss: { pos: "noun", def: "A strong frame made of linked triangles used to support a bridge or roof." },
  bridge: { pos: "noun", def: "A structure built over water, a valley, or a road so people and vehicles can cross safely." },
  collapse: { pos: "verb", def: "To fall down or cave in suddenly because of too much weight or pressure.", prefix: { part: "col-", meaning: "together or completely" }, roots: [{ part: "lapse", meaning: "to slip, slide, or fall" }], suffix: null },
  connect: { pos: "verb", def: "To join, link, or bring two or more things together." },
  link: { pos: "verb / noun", def: "To join or connect things together, or one ring in a chain." },
  together: { pos: "adverb", def: "With each other; in the same place or joined as one.", prefix: null, roots: [{ part: "together", meaning: "base word (with each other)" }], suffix: null },
  almost: { pos: "adverb", def: "Very nearly; very close to happening or being true, but not completely.", prefix: null, roots: [{ part: "almost", meaning: "base word (very nearly)" }], suffix: null },
  nearly: { pos: "adverb", def: "Almost; very close to a number, place, or amount." },
  actually: { pos: "adverb", def: "In fact; really or truly." },
  completely: { pos: "adverb", def: "Totally; all the way, with nothing left out.", prefix: null, roots: [{ part: "complete", meaning: "whole or finished" }], suffix: { part: "-ly", meaning: "in a certain way" } },
  especially: { pos: "adverb", def: "More than usual; mainly or in particular." },
  suddenly: { pos: "adverb", def: "Happening very quickly and without warning.", prefix: null, roots: [{ part: "sudden", meaning: "quick and unexpected" }], suffix: { part: "-ly", meaning: "in a certain way" } },
  instead: { pos: "adverb", def: "In place of someone or something else." },
  however: { pos: "adverb", def: "But; on the other hand (used to show a contrast)." },
  although: { pos: "conjunction", def: "Even though; used to introduce a contrast." },
  force: { pos: "noun", def: "A push or pull that can move, bend, or press against an object." },
  sturdy: { pos: "adjective", def: "Strong, solid, and well built so it does not easily break or tip over." },
  tower: { pos: "noun", def: "A tall, strong structure that supports a bridge or rises high above the ground." },
  shortcut: { pos: "noun", def: "A quicker, shorter path that gets you to a place faster than the usual road.", prefix: null, roots: [{ part: "short", meaning: "not long" }, { part: "cut", meaning: "a path across" }], suffix: null },
  balance: { pos: "noun / verb", def: "Staying steady and upright without tipping over to one side." },
  makeshift: { pos: "adjective", def: "Put together quickly from whatever materials are nearby for temporary use." },
  retrace: { pos: "verb", def: "To go back over the exact same path or steps you just took.", prefix: { part: "re-", meaning: "again or back" }, roots: [{ part: "trace", meaning: "to follow a path" }], suffix: null },
  relief: { pos: "noun", def: "A calm, happy feeling when a worry or problem suddenly goes away." },
  missing: { pos: "adjective", def: "Lost or not in the place where it is supposed to be." },
  mystery: { pos: "noun", def: "A story or puzzle about something secret or unexplained that needs to be solved." },
  reusable: { pos: "adjective", def: "Able to be washed and used again many times instead of thrown away.", prefix: { part: "re-", meaning: "again" }, roots: [{ part: "use", meaning: "to put to work" }], suffix: { part: "-able", meaning: "able to be" } },
  daypack: { pos: "noun", def: "A light backpack carried for a short daytime hike or trip.", prefix: null, roots: [{ part: "day", meaning: "daytime hours" }, { part: "pack", meaning: "a bag for carrying gear" }], suffix: null },
  refreshed: { pos: "adjective", def: "Feeling cool, rested, and full of fresh energy again." },
  spotless: { pos: "adjective", def: "Completely clean, without a single bit of dirt or trash.", prefix: null, roots: [{ part: "spot", meaning: "a mark or speck of dirt" }], suffix: { part: "-less", meaning: "without" } },
  bark: { pos: "noun / verb", def: "The tough outer covering around a tree trunk, OR the short loud sound a dog makes." },
  rough: { pos: "adjective", def: "Bumpy, uneven, and scratchy rather than smooth." },
  protect: { pos: "verb", def: "To keep someone or something safe from danger or damage." },
  echo: { pos: "verb / noun", def: "When a sound bounces off walls or hills and is heard again." },
  helmet: { pos: "noun", def: "A hard protective hat worn to keep your head safe while riding a bicycle or playing sports." },
  injury: { pos: "noun", def: "Physical harm or hurt to a person's body, such as a cut or bruise." },
  snugly: { pos: "adverb", def: "Fitting closely, comfortably, and securely without being loose." },
  produce: { pos: "noun / verb", def: "Fresh fruits and vegetables grown on farms, OR to make or create something." },
  market: { pos: "noun", def: "A place where farmers and sellers set up stalls to sell fresh food and goods." },
  community: { pos: "noun", def: "A group of people living in the same neighborhood or sharing common goals." },
  grower: { pos: "noun", def: "A farmer or gardener who grows crops, fruits, or vegetables." },
  promise: { pos: "verb / noun", def: "To give your word that you will definitely do something or that something will happen." },
  grip: { pos: "verb", def: "To hold onto something very tightly and firmly." },
  scan: { pos: "verb", def: "To look carefully and quickly across an area to search for something." },
  refuse: { pos: "verb", def: "To say no or show that you will not do or accept something." },
  whisper: { pos: "verb", def: "To speak very softly using your breath instead of your full voice." },
  school: { pos: "noun", def: "A place where students go to learn with teachers and classmates." },
  library: { pos: "noun", def: "A quiet room or building filled with books for people to read or borrow." },
  playground: { pos: "noun", def: "An outdoor area with swings, slides, and space for children to play." },
  glossary: { pos: "noun", def: "An alphabetical list of important words and their meanings at the back of a book." },
  prefix: { pos: "noun", def: "A word part added to the beginning of a root word to change its meaning (like un- or re-)." },
  definition: { pos: "noun", def: "The exact meaning of a word explained clearly." },
  lantern: { pos: "noun", def: "A portable lamp with a protective glass or metal case that holds a light inside." },
  harbour: { pos: "noun", def: "A sheltered area of deep water along the coast where boats and ferries dock safely." },
  ferry: { pos: "noun", def: "A boat that carries passengers and vehicles back and forth across water." },
  kayak: { pos: "noun", def: "A narrow, lightweight boat moved through water using a double-bladed paddle." },
  workshop: { pos: "noun", def: "A room or building where tools and machines are used to make or repair things." },
  apprentice: { pos: "noun", def: "A beginner who works alongside a skilled master to learn a craft or trade." },
  microscopic: { pos: "adjective", def: "So tiny that it can only be seen clearly with a microscope or magnifying lens.", prefix: { part: "micro-", meaning: "very small" }, roots: [{ part: "scope", meaning: "to look or see" }], suffix: { part: "-ic", meaning: "relating to or having the nature of" } },
  delicate: { pos: "adjective", def: "Very fine, fragile, and easily bent or broken if not handled gently." },
  patient: { pos: "adjective", def: "Able to stay calm and keep trying without getting angry or rushing." },
  mangrove: { pos: "noun", def: "A coastal tree with tangled stilt-like roots that grows directly in salty ocean water." },
  typhoon: { pos: "noun", def: "A powerful tropical storm with fierce winds and heavy rain over the ocean." },
  erosion: { pos: "noun", def: "The gradual wearing away of soil, rock, or land by water, wind, or waves." },
  nectar: { pos: "noun", def: "A sweet liquid inside flowers that bees collect to make honey." },
  hive: { pos: "noun", def: "The home or shelter where a colony of honeybees lives and stores honey." },
  meteorologist: { pos: "noun", def: "A scientist who studies the weather and forecasts storms, rain, and temperature." },
  drizzle: { pos: "noun", def: "Very light rain falling in tiny, misty drops." },
  downpour: { pos: "noun", def: "A sudden, very heavy fall of rain." },
  breeze: { pos: "noun", def: "A gentle, pleasant light wind." },
  gale: { pos: "noun", def: "A very strong, fierce wind." },
  legend: { pos: "noun", def: "The key box on a map or chart that explains what the symbols and colors mean." },
  pavilion: { pos: "noun", def: "An open-sided shelter with a roof in a park or along a hiking trail." },
  sheltered: { pos: "adjective", def: "Protected from bad weather such as strong wind or heavy rain." },
  current: { pos: "noun / adjective", def: "A steady flow of moving water or air, OR happening right now at the present time." },
  concrete: { pos: "noun", def: "A hard, strong building material made from cement, sand, gravel, and water." },
  kelp: { pos: "noun", def: "Large brown seaweed that grows in underwater ocean forests." },
  generous: { pos: "adjective", def: "Kind and happy to share what you have with others." },
  giant: { pos: "adjective", def: "Extremely large in size." },
  trunk: { pos: "noun", def: "An elephant's long, flexible nose, OR the thick main woody stem of a tree." },
  pond: { pos: "noun", def: "A small body of still fresh water, smaller than a lake." },
  roots: { pos: "noun (plural)", def: "The underground parts of a plant that hold it in place and drink water from the soil." },
  healthy: { pos: "adjective", def: "Strong, well, and free from sickness or decay." },
  storybook: { pos: "noun", def: "A book filled with stories for children.", prefix: null, roots: [{ part: "story", meaning: "a tale about characters and events" }, { part: "book", meaning: "written pages bound together" }], suffix: null },
  storybooks: { pos: "noun (plural)", def: "More than one book filled with stories.", prefix: null, roots: [{ part: "story", meaning: "a tale about characters and events" }, { part: "book", meaning: "written pages bound together" }], suffix: { part: "-s", meaning: "more than one (plural)" } },
  unfamiliar: { pos: "adjective", def: "Not known or not seen before.", prefix: { part: "un-", meaning: "not" }, roots: [{ part: "familiar", meaning: "well known or easily recognized" }], suffix: null },
  peaceful: { pos: "adjective", def: "Calm, quiet, and free from noise or worry.", prefix: null, roots: [{ part: "peace", meaning: "calm and quiet" }], suffix: { part: "-ful", meaning: "full of" } },
  backpack: { pos: "noun", def: "A bag carried on your back for school books and snacks.", prefix: null, roots: [{ part: "back", meaning: "the rear part of your body" }, { part: "pack", meaning: "a bundle or bag for carrying things" }], suffix: null },
  sunlight: { pos: "noun", def: "Bright light that comes from the sun.", prefix: null, roots: [{ part: "sun", meaning: "the star that gives Earth light and warmth" }, { part: "light", meaning: "brightness that lets us see" }], suffix: null },
  guidebook: { pos: "noun", def: "A book of information and maps for travelers or hikers.", prefix: null, roots: [{ part: "guide", meaning: "to show the way" }, { part: "book", meaning: "written pages bound together" }], suffix: null },
  rooftop: { pos: "noun", def: "The outside top surface of a building's roof.", prefix: null, roots: [{ part: "roof", meaning: "the top cover of a building" }, { part: "top", meaning: "the highest part" }], suffix: null },
  biomimicry: { pos: "noun", def: "Copying clever designs or ideas from nature to solve human engineering problems.", prefix: { part: "bio-", meaning: "life or living things" }, roots: [{ part: "mimic", meaning: "to copy or imitate" }], suffix: { part: "-ry", meaning: "the practice or art of" } },
  sonic: { pos: "adjective", def: "Having to do with sound or the speed of sound." },
  kingfisher: { pos: "noun", def: "A bright, fast-diving bird with a long pointed beak that catches fish.", prefix: null, roots: [{ part: "king", meaning: "ruler or chief" }, { part: "fisher", meaning: "one who catches fish" }], suffix: null },
  tapered: { pos: "adjective", def: "Gradually becoming narrower or more pointed toward one end." },
  pressure: { pos: "noun", def: "The steady pushing force made when air, water, or an object squeezes against something." },
  basalt: { pos: "noun", def: "A dark, hard volcanic rock often found along rocky coastlines." },
  vanish: { pos: "verb", def: "To disappear suddenly or completely from sight." },
  scoff: { pos: "verb", def: "To speak about something in a mocking or dismissive way, as if it is silly." },
  crevice: { pos: "noun", def: "A narrow crack or opening in a rock or wall." },
  surge: { pos: "noun", def: "A sudden, powerful forward rush of water, wind, or energy." },
  celadon: { pos: "noun / adjective", def: "A traditional pale grey-green ceramic glaze used on pottery." },
  discard: { pos: "verb", def: "To throw away or get rid of something you no longer want." },
  lacquer: { pos: "noun", def: "A smooth, shiny coating brushed onto wood or pottery to protect or repair it." },
  fracture: { pos: "noun", def: "A crack or break in something hard, such as pottery, rock, or bone." },
  vessel: { pos: "noun", def: "A hollow container, such as a bowl, jar, or ship." },
  photosynthesis: { pos: "noun", def: "The process green plants use to turn sunlight, water, and air into food.", prefix: { part: "photo-", meaning: "light" }, roots: [{ part: "synthesis", meaning: "putting parts together" }], suffix: null },
  penetrate: { pos: "verb", def: "To pass through or reach deep inside something." },
  hydrothermal: { pos: "adjective", def: "Having to do with hot water heated deep beneath Earth's surface.", prefix: { part: "hydro-", meaning: "water" }, roots: [{ part: "therm", meaning: "heat" }], suffix: { part: "-al", meaning: "relating to" } },
  translucent: { pos: "adjective", def: "Letting some light shine through, though not completely clear like glass.", prefix: { part: "trans-", meaning: "across or through" }, roots: [{ part: "luc", meaning: "light" }], suffix: { part: "-ent", meaning: "having the quality of" } },
  chemosynthesis: { pos: "noun", def: "The process deep-sea bacteria use to make food from chemical minerals instead of sunlight.", prefix: { part: "chemo-", meaning: "chemical" }, roots: [{ part: "synthesis", meaning: "putting parts together" }], suffix: null },
  astronomer: { pos: "noun", def: "A scientist who studies stars, planets, and outer space.", prefix: { part: "astro-", meaning: "star or outer space" }, roots: [{ part: "nom", meaning: "law or order" }], suffix: { part: "-er", meaning: "a person who" } },
  telescope: { pos: "noun", def: "A scientific instrument that makes faraway stars and planets look much closer.", prefix: { part: "tele-", meaning: "far away" }, roots: [{ part: "scope", meaning: "to look or see" }], suffix: null },
  chronometer: { pos: "noun", def: "An extremely accurate clock used for navigation and science.", prefix: { part: "chron-", meaning: "time" }, roots: [{ part: "meter", meaning: "measure" }], suffix: null },
  scrutinize: { pos: "verb", def: "To examine something very closely and carefully for small details." },
  wavelength: { pos: "noun", def: "The distance from the peak of one wave of light or sound to the next.", prefix: null, roots: [{ part: "wave", meaning: "a moving ridge of energy or water" }, { part: "length", meaning: "how long something is" }], suffix: null },
  propose: { pos: "verb", def: "To suggest a plan or idea calmly for others to consider." },
  demand: { pos: "verb", def: "To ask for something forcefully, as if you will not take no for an answer." },
  preserve: { pos: "verb", def: "To protect and care for something so it stays in good condition over time." },
  connotation: { pos: "noun", def: "The extra emotional feeling or attitude a word suggests beyond its basic dictionary meaning." },
  outdated: { pos: "adjective", def: "Old-fashioned or no longer useful compared to newer ways.", prefix: { part: "out-", meaning: "beyond or past" }, roots: [{ part: "date", meaning: "a point in time" }], suffix: { part: "-ed", meaning: "having the quality of" } },
  navigate: { pos: "verb", def: "To plan and follow a route across land, sea, or sky." },
  disorient: { pos: "verb", def: "To make someone or an animal lose their sense of direction and feel confused.", prefix: { part: "dis-", meaning: "not or apart" }, roots: [{ part: "orient", meaning: "to find one's direction" }], suffix: null },
  collision: { pos: "noun", def: "A sudden crash when two moving objects—or a bird and a surface—hit each other." },
  iconic: { pos: "adjective", def: "Widely famous and easily recognized as a symbol of a place or time." },
  simultaneously: { pos: "adverb", def: "Happening at the exact same moment." },
  botanist: { pos: "noun", def: "A scientist who studies plants, trees, and how they grow.", prefix: null, roots: [{ part: "botan", meaning: "plant or herb" }], suffix: { part: "-ist", meaning: "a specialist who studies" } },
  conventional: { pos: "adjective", def: "Following the usual, traditional, or most common way of doing things." },
  sapling: { pos: "noun", def: "A young, slender tree that is still growing." },
  evaporation: { pos: "noun", def: "The process of liquid water warming up and turning into invisible water vapor in the air.", prefix: { part: "e-", meaning: "out of" }, roots: [{ part: "vapor", meaning: "mist or steam" }], suffix: { part: "-ation", meaning: "the act or process of" } },
  biodiversity: { pos: "noun", def: "The rich variety of different plants, animals, and living things in one habitat.", prefix: { part: "bio-", meaning: "life or living things" }, roots: [{ part: "divers", meaning: "different or varied" }], suffix: { part: "-ity", meaning: "state or quality of" } },
  fierce: { pos: "adjective", def: "Very strong, powerful, or intense." },
  tiny: { pos: "adjective", def: "Extremely small in size." },
  vast: { pos: "adjective", def: "Extremely large, wide, or stretching very far." },
  // Auto-Adaptive Passage Engine vocabulary (Foundation, Approaching, On-Level & Stretch)
  launch: { pos: "verb", def: "To send something into the air or water, or to start something new (like a boat, rocket, or project)." },
  launched: { pos: "verb", def: "Sent something into the air or water, or started something new." },
  kite: { pos: "noun", def: "A light frame covered with paper or cloth that flies in the wind on a long string." },
  bush: { pos: "noun", def: "A low, leafy woody plant with many branches growing close to the ground." },
  flashlight: { pos: "noun", def: "A small hand-held electric light that runs on batteries.", prefix: null, roots: [{ part: "flash", meaning: "a sudden burst of light" }, { part: "light", meaning: "brightness that lets us see" }], suffix: null },
  sandcastle: { pos: "noun", def: "A model castle built out of wet sand on a beach.", prefix: null, roots: [{ part: "sand", meaning: "tiny grains of rock" }, { part: "castle", meaning: "a large building with towers and walls" }], suffix: null },
  bucket: { pos: "noun", def: "A round container with an open top and a handle used for carrying water or sand." },
  proud: { pos: "adjective", def: "Feeling happy and pleased about something you or someone else achieved." },
  cheerful: { pos: "adjective", def: "Happy, bright, and full of good spirits.", prefix: null, roots: [{ part: "cheer", meaning: "joy or gladness" }], suffix: { part: "-ful", meaning: "full of" } },
  relieved: { pos: "adjective", def: "Feeling calm and glad because a worry or problem has ended." },
  tournament: { pos: "noun", def: "A competition where many players or teams play rounds to find a winner." },
  carve: { pos: "verb", def: "To shape wood, clay, or stone by cutting or scraping pieces away." },
  temporary: { pos: "adjective", def: "Lasting only for a short time, not permanent." },
  compass: { pos: "noun", def: "A tool with a magnetic needle that always points north to help people find direction." },
  fern: { pos: "noun", def: "A green, feathery plant that grows in shady, damp woods." },
  slope: { pos: "noun", def: "Ground or a hillside that slants upward or downward." },
  auditorium: { pos: "noun", def: "A large hall with rows of seats where an audience watches plays or concerts." },
  pulley: { pos: "noun", def: "A small wheel with a rope around it used to lift or move heavy things smoothly." },
  velvet: { pos: "noun", def: "A soft, thick fabric with a smooth, fuzzy surface." },
  composed: { pos: "adjective", def: "Calm and in control of your feelings even during a stressful moment." },
  boathouse: { pos: "noun", def: "A building by the edge of water used to store boats and oars.", prefix: null, roots: [{ part: "boat", meaning: "a vessel for water" }, { part: "house", meaning: "a shelter or building" }], suffix: null },
  oar: { pos: "noun", def: "A long wooden pole with a flat blade used for rowing a boat through water." },
  splinter: { pos: "verb / noun", def: "To break into thin, sharp pieces of wood, or a tiny sharp piece of wood." },
  waterproof: { pos: "adjective", def: "Made so that water cannot soak through it.", prefix: null, roots: [{ part: "water", meaning: "liquid from rain or sea" }, { part: "proof", meaning: "able to block or resist" }], suffix: null },
  dependable: { pos: "adjective", def: "Trustworthy and reliable; able to be counted on to do a good job." },
  resourceful: { pos: "adjective", def: "Good at finding clever, practical ways to solve problems with what you have." },
  observant: { pos: "adjective", def: "Quick to notice small details and clues around you." },
  practical: { pos: "adjective", def: "Useful, sensible, and helpful in real everyday situations." },
  obstacle: { pos: "noun", def: "Something that blocks your way or makes a task harder to finish." },
  municipal: { pos: "adjective", def: "Belonging to or run by a city or local town government." },
  archive: { pos: "noun", def: "A place where important historical records, maps, and documents are stored safely." },
  notation: { pos: "noun", def: "A short written note, mark, or symbol added to record information." },
  margin: { pos: "noun", def: "The blank border space along the edge of a page or map." },
  freshwater: { pos: "noun / adjective", def: "Clean water from springs, rivers, or lakes that is not salty like ocean water.", prefix: null, roots: [{ part: "fresh", meaning: "clean and not salty" }, { part: "water", meaning: "liquid needed for life" }], suffix: null },
  prism: { pos: "noun", def: "A clear glass shape that bends or directs beams of light." },
  swell: { pos: "noun", def: "A large, rolling wave moving steadily across the open ocean." },
  reflector: { pos: "noun", def: "A shiny surface that bounces light back to make a beam brighter." },
  beacon: { pos: "noun", def: "A bright guiding light, such as a lighthouse lamp, that warns ships of danger." },
  ingenuity: { pos: "noun", def: "The clever skill of inventing smart, original solutions to hard problems." },
  centerpiece: { pos: "noun", def: "The most important or eye-catching part placed right in the middle." },
  flaw: { pos: "noun", def: "A small crack, mistake, or imperfection in something." },
  setback: { pos: "noun", def: "An unexpected problem that slows down or interrupts progress." },
  distinctive: { pos: "adjective", def: "Special and easy to recognize because it stands out from everything else." },
  squall: { pos: "noun", def: "A sudden, brief storm with strong gusts of wind and rain." },
  relic: { pos: "noun", def: "An old object kept from an earlier time in history." },
  haste: { pos: "noun", def: "Hurrying too quickly, often without taking enough care." },
  linger: { pos: "verb", def: "To stay in a place a little longer instead of rushing away." },
  dolphin: { pos: "noun", def: "A smart, playful ocean mammal that swims in groups and breathes air." },
  blowhole: { pos: "noun", def: "The breathing opening on top of a dolphin's or whale's head." },
  owl: { pos: "noun", def: "A night-hunting bird with big forward-facing eyes and soft feathers for silent flight." },
  feather: { pos: "noun", def: "One of the light, soft coverings that grow on a bird's body and wings." },
  silently: { pos: "adverb", def: "Without making any sound at all." },
  cactus: { pos: "noun", def: "A desert plant with thick, water-storing stems and sharp spines instead of leaves." },
  spine: { pos: "noun", def: "A sharp, needle-like point on a cactus or animal that protects it." },
  pollen: { pos: "noun", def: "Fine yellow powder inside flowers that bees carry to help plants make seeds." },
  seed: { pos: "noun", def: "The small part of a plant that can grow into a brand-new plant." },
  bamboo: { pos: "noun", def: "A tall, fast-growing tropical grass with strong, hollow woody stems." },
  stalk: { pos: "noun", def: "The tall main stem of a plant such as bamboo or corn." },
  weave: { pos: "verb", def: "To cross strips of material over and under one another to make a strong structure." },
  harvest: { pos: "verb / noun", def: "To gather ripe crops, vegetables, or rainwater for later use." },
  underground: { pos: "adjective / adverb", def: "Located beneath the surface of the ground.", prefix: null, roots: [{ part: "under", meaning: "below" }, { part: "ground", meaning: "the surface of the earth" }], suffix: null },
  drain: { pos: "verb", def: "To let water flow away or empty out of a place." },
  monarch: { pos: "noun", def: "A large orange-and-black butterfly famous for migrating thousands of kilometers." },
  caterpillar: { pos: "noun", def: "The young, worm-like stage of a butterfly or moth before it forms a chrysalis." },
  milkweed: { pos: "noun", def: "A wild plant whose leaves are the main food for young monarch caterpillars." },
  wetland: { pos: "noun", def: "Land such as a marsh or swamp where the soil is covered or soaked with water." },
  canal: { pos: "noun", def: "A human-made waterway built for boats or carrying water through a city." },
  absorb: { pos: "verb", def: "To soak up or take in liquid, heat, or nutrients like a sponge." },
  pollutant: { pos: "noun", def: "A harmful substance that makes water, air, or soil dirty." },
  murky: { pos: "adjective", def: "Dark, cloudy, and hard to see through, like muddy pond water." },
  sustainable: { pos: "adjective", def: "Able to continue for a long time without harming nature or running out of resources." },
  passive: { pos: "adjective", def: "Working naturally without needing extra powered machines." },
  thermal: { pos: "adjective", def: "Having to do with heat or holding warmth." },
  eave: { pos: "noun", def: "The overhanging lower edge of a roof that shades walls and windows." },
  mechanical: { pos: "adjective", def: "Powered or operated by machines and moving parts." },
  fungal: { pos: "adjective", def: "Coming from or made by fungi, such as mushrooms or underground forest threads." },
  canopy: { pos: "noun", def: "The high leafy roof formed by the tops of tall forest trees." },
  surplus: { pos: "noun / adjective", def: "An extra amount that is more than what is needed right away." },
  phosphorus: { pos: "noun", def: "A natural mineral in soil that helps plants and trees grow strong roots." },
  acoustic: { pos: "adjective", def: "Having to do with sound and how sound travels." },
  degrade: { pos: "verb", def: "To become damaged, worn down, or lower in health over time." },
  larvae: { pos: "noun (plural)", def: "The very young, early life stage of fish, corals, or insects before they grow into adults." },
  bleach: { pos: "verb", def: "To lose natural color and turn pale white, as stressed coral reefs do in hot water." },
  turbine: { pos: "noun", def: "A machine with spinning blades turned by water or wind to generate electricity." },
  lunar: { pos: "adjective", def: "Having to do with the Moon and its pull on ocean tides." },
  fluctuate: { pos: "verb", def: "To rise and fall irregularly instead of staying steady." },
  resilient: { pos: "adjective", def: "Able to bounce back quickly and stay strong after a setback or storm." },
  conservationist: { pos: "noun", def: "A person who works to protect wildlife, forests, and natural habitats." },
  outsized: { pos: "adjective", def: "Much larger or more important than you might expect." },
  interaction: { pos: "noun", def: "The way two or more living things or parts affect and work with each other." },
  sunflower: { pos: "noun", def: "A tall plant with a big bright-yellow flower that turns toward the sun.", prefix: null, roots: [{ part: "sun", meaning: "the star that gives light" }, { part: "flower", meaning: "the colorful blossom of a plant" }], suffix: null },
  toothbrush: { pos: "noun", def: "A small brush with a long handle used to clean your teeth.", prefix: null, roots: [{ part: "tooth", meaning: "hard white structure for chewing" }, { part: "brush", meaning: "a tool with bristles for cleaning" }], suffix: null },
  football: { pos: "noun", def: "A team sport played by kicking a ball across a grassy field.", prefix: null, roots: [{ part: "foot", meaning: "the bottom part of your leg" }, { part: "ball", meaning: "a round object used in games" }], suffix: null },
  starfish: { pos: "noun", def: "A star-shaped ocean animal with five or more arms that lives on rocky seabeds.", prefix: null, roots: [{ part: "star", meaning: "a five-pointed shape" }, { part: "fish", meaning: "an animal living in water" }], suffix: null },
  reorganize: { pos: "verb", def: "To arrange or sort things again in a neater or better order.", prefix: { part: "re-", meaning: "again" }, roots: [{ part: "organize", meaning: "to arrange neatly" }], suffix: null },
  cluttered: { pos: "adjective", def: "Crowded and messy with too many things scattered around." },
  bookshelf: { pos: "noun", def: "A wooden or metal shelf built to hold books neatly.", prefix: null, roots: [{ part: "book", meaning: "written pages bound together" }, { part: "shelf", meaning: "a flat board for storing items" }], suffix: null },
  unstoppable: { pos: "adjective", def: "So strong or determined that nothing can slow it down or stop it.", prefix: { part: "un-", meaning: "not" }, roots: [{ part: "stop", meaning: "to come to a halt" }], suffix: { part: "-able", meaning: "able to be" } },
  hesitant: { pos: "adjective", def: "Unsure and pausing before acting because you feel nervous or doubtful." },
  rainstorm: { pos: "noun", def: "A storm with heavy falling rain and gusty winds.", prefix: null, roots: [{ part: "rain", meaning: "water falling from clouds" }, { part: "storm", meaning: "rough weather" }], suffix: null },
  preview: { pos: "verb", def: "To look through or see something ahead of time before it begins.", prefix: { part: "pre-", meaning: "before" }, roots: [{ part: "view", meaning: "to look at or see" }], suffix: null },
  unprepared: { pos: "adjective", def: "Not ready ahead of time for a task or event.", prefix: { part: "un-", meaning: "not" }, roots: [{ part: "prepare", meaning: "to get ready" }], suffix: { part: "-ed", meaning: "having the quality of" } },
  notebook: { pos: "noun", def: "A book of blank or lined pages for writing notes and schoolwork.", prefix: null, roots: [{ part: "note", meaning: "a short written reminder" }, { part: "book", meaning: "pages bound together" }], suffix: null },
  careless: { pos: "adjective", def: "Not paying enough attention, which can lead to mistakes or accidents.", prefix: null, roots: [{ part: "care", meaning: "attention and caution" }], suffix: { part: "-less", meaning: "without" } },
  cautious: { pos: "adjective", def: "Careful to watch for danger and avoid taking risky chances." },
  crosswalk: { pos: "noun", def: "A painted striped path across a street where people can walk safely.", prefix: null, roots: [{ part: "cross", meaning: "to go to the other side" }, { part: "walk", meaning: "to move on foot" }], suffix: null },
  ambiguous: { pos: "adjective", def: "Unclear because it can be understood in more than one way." },
  explicit: { pos: "adjective", def: "Stated very clearly and directly, leaving no room for confusion." },
  ephemeral: { pos: "adjective", def: "Lasting for only a very short time before fading away." },
  enduring: { pos: "adjective", def: "Lasting for a very long time without wearing away." },
  meticulous: { pos: "adjective", def: "Showing extreme care and precision with every tiny detail." },
  hasty: { pos: "adjective", def: "Done too fast without careful thought or planning." },
  corroborate: { pos: "verb", def: "To confirm or back up a statement with extra supporting evidence." },
  contradict: { pos: "verb", def: "To say or show the exact opposite of another claim." },
  caliper: { pos: "noun", def: "A measuring tool with two jaws used to measure tiny widths accurately." },
  logbook: { pos: "noun", def: "An official journal where sailors or scientists record daily events and measurements." },
  granite: { pos: "noun", def: "A very hard, speckled natural rock often found in cliffs and mountains." },
  riddle: { pos: "noun", def: "A clever word puzzle or tricky question designed to test your thinking." },
  stretch: { pos: "verb", def: "To gently lengthen your arms, legs, and muscles before or after exercise." },
  sore: { pos: "adjective", def: "Aching or slightly painful, especially in muscles after hard exercise." },
  muscle: { pos: "noun", def: "Strong tissue inside your body that helps you move, run, and lift things." },
  wrapper: { pos: "noun", def: "Paper or plastic covering around a snack or food item." },
  prevent: { pos: "verb", def: "To stop something unwanted from happening." },
  compost: { pos: "noun", def: "Rich, dark plant food made naturally from rotting fruit peels, leaves, and garden scraps." },
  landfill: { pos: "noun", def: "A large area where city garbage is dumped and buried under soil." },
  congested: { pos: "adjective", def: "So crowded with cars or people that it is hard to move smoothly." },
  idle: { pos: "verb / adjective", def: "Running a car engine while stopped in place, or not being actively used." },
  alert: { pos: "adjective", def: "Wide awake, focused, and ready to pay attention." },
  brisk: { pos: "adjective", def: "Quick, lively, and full of energy." },
  volunteer: { pos: "noun / verb", def: "A person who freely offers to help without being paid." },
  extend: { pos: "verb", def: "To make something last longer or reach farther." },
  weatherproof: { pos: "adjective", def: "Built strongly so rain, wind, and sun will not damage what is inside." },
  swap: { pos: "verb", def: "To trade one item for another with someone else." },
  genre: { pos: "noun", def: "A category or style of books, such as mystery, fantasy, or nonfiction." },
  reflective: { pos: "adjective", def: "Able to bounce sunlight or light back instead of absorbing heat; or thoughtful." },
  peak: { pos: "noun / adjective", def: "The highest point or busiest level, or the pointed top of a mountain." },
  pilot: { pos: "adjective / noun", def: "A small early test project used to see how a new idea works before expanding it." },
  monsoon: { pos: "noun", def: "A seasonal wind system in Asia that brings heavy summer rainstorms." },
  runoff: { pos: "noun", def: "Rainwater that flows rapidly across streets and ground instead of soaking into soil." },
  structured: { pos: "adjective", def: "Organized with clear rules, steps, or a planned order." },
  flexible: { pos: "adjective", def: "Able to bend easily or adjust your thinking to new situations." },
  reasoning: { pos: "noun", def: "Thinking through facts and clues carefully to reach a sensible conclusion." },
  edible: { pos: "adjective", def: "Safe and suitable for people or animals to eat." },
  seaweed: { pos: "noun", def: "A leafy plant-like algae that grows underwater in the ocean." },
  biodegradable: { pos: "adjective", def: "Able to break down naturally in soil or water without causing lasting pollution." },
  disposable: { pos: "adjective", def: "Made to be used once and then thrown away." },
  upfront: { pos: "adjective", def: "Paid or needed at the very beginning of a project." },
  advocate: { pos: "noun / verb", def: "A person who publicly supports and speaks up for a good idea or cause." },
  compelling: { pos: "adjective", def: "So convincing, clear, and interesting that it captures your attention." },
  innovation: { pos: "noun", def: "A creative new idea, method, or invention that solves a problem better." },
  skeptic: { pos: "noun", def: "A person who questions or doubts a new claim until they see strong proof." }
};

const LIVE_DICT_CACHE = {};
const LIVE_MORPHEME_CACHE = {};

const AFFIX_MEANINGS = {
  // Common prefixes
  "un-": "not or opposite of",
  "re-": "again or back",
  "pre-": "before",
  "dis-": "not or apart",
  "mis-": "wrongly or badly",
  "non-": "not",
  "in-": "not or into",
  "im-": "not or into",
  "il-": "not",
  "ir-": "not",
  "sub-": "under or below",
  "super-": "above or greater",
  "over-": "too much or above",
  "under-": "below or too little",
  "inter-": "between or among",
  "trans-": "across or through",
  "anti-": "against",
  "auto-": "self",
  "co-": "together or with",
  "col-": "together or with",
  "com-": "together or with",
  "con-": "together or with",
  "de-": "down, away, or reverse",
  "en-": "to put into or make",
  "em-": "to put into or make",
  "ex-": "out of or former",
  "fore-": "before or in front",
  "mid-": "middle",
  "out-": "beyond or more than",
  "post-": "after",
  "pro-": "forward or in favor of",
  // Number & science prefixes
  "uni-": "one",
  "mono-": "one or single",
  "bi-": "two",
  "di-": "two",
  "tri-": "three",
  "quad-": "four",
  "tetra-": "four",
  "penta-": "five",
  "hexa-": "six",
  "oct-": "eight",
  "octa-": "eight",
  "deca-": "ten",
  "centi-": "one hundredth",
  "milli-": "one thousandth",
  "kilo-": "one thousand",
  "multi-": "many",
  "poly-": "many",
  "semi-": "half or partly",
  "hemi-": "half",
  "bio-": "life or living things",
  "geo-": "earth",
  "hydro-": "water",
  "aqua-": "water",
  "photo-": "light",
  "tele-": "far away",
  "micro-": "very small",
  "macro-": "large",
  "chron-": "time",
  "chrono-": "time",
  "therm-": "heat",
  "thermo-": "heat",
  "astro-": "star or outer space",
  "eco-": "environment or habitat",
  "chemo-": "chemical",
  // Common suffixes
  "-s": "more than one (plural)",
  "-es": "more than one (plural)",
  "-ed": "action in the past",
  "-ing": "action happening now",
  "-er": "more / a person or thing that",
  "-or": "a person or thing that",
  "-est": "the most",
  "-ly": "in a certain way",
  "-ful": "full of",
  "-less": "without",
  "-ness": "state or quality of being",
  "-ment": "action or result of",
  "-tion": "the act or process of",
  "-sion": "the act or process of",
  "-ation": "the act or process of",
  "-able": "able to be",
  "-ible": "able to be",
  "-al": "relating to",
  "-ial": "relating to",
  "-ic": "relating to",
  "-ive": "having the quality of",
  "-ous": "full of or having",
  "-y": "full of or like",
  "-ish": "somewhat like",
  "-ity": "state or quality of",
  "-ty": "state or quality of",
  "-ist": "a person who studies or practices",
  "-ism": "belief or practice",
  "-ize": "to make or become",
  "-ise": "to make or become",
  "-ify": "to make into",
  "-en": "made of or to make",
  "-ance": "state or quality of",
  "-ence": "state or quality of",
  "-ant": "one that does / having the quality of",
  "-ent": "one that does / having the quality of",
  "-ship": "state, skill, or relationship",
  "-hood": "state or time of being",
  "-ward": "in the direction of",
  "-wards": "in the direction of",
  "-ry": "practice, place, or state of",
  "-ery": "practice, place, or state of",
  "-ure": "action, process, or result of",
  "-ture": "action, process, or result of",
  "-age": "collection, state, or result of",
  "-ary": "relating to or a place for",
  "-ory": "relating to or a place for",
  "-ee": "a person who receives an action",
  "-eer": "a person who works with",
  "-ion": "the act, process, or result of",
  "-ious": "full of or having",
  "-eous": "full of or having",
  "-ical": "relating to",
  "-some": "causing or full of",
  "-tude": "state or condition of",
  "-logy": "the study of",
  "-ology": "the study of",
  "-meter": "instrument that measures",
  "-scope": "instrument for seeing",
  "-graph": "written or drawn record",
  "-phone": "sound or voice"
};

function getAffixMeaning(part, kind, templateGloss) {
  if (templateGloss && templateGloss.trim()) return templateGloss.trim();
  const key = part.toLowerCase();
  if (AFFIX_MEANINGS[key]) return AFFIX_MEANINGS[key];
  return kind === "prefix" ? "prefix (word beginning)" : "suffix (word ending)";
}

const COMMON_ROOT_WORDS = {
  // Essential Grade 4–6 Latin & Greek bound roots (not standalone English words)
  mis: "to send (Latin mittere)",
  miss: "to send (Latin mittere)",
  mit: "to send (Latin mittere)",
  ven: "to come",
  vent: "to come",
  advent: "coming or arrival",
  duc: "to lead or guide",
  duct: "to lead or guide",
  fer: "to carry or bear",
  flect: "to bend",
  flex: "to bend",
  fract: "to break",
  frag: "to break",
  ject: "to throw or toss",
  junct: "to join",
  lect: "to read, choose, or gather",
  leg: "to read or law",
  loc: "place",
  log: "word, speech, or study",
  luc: "light",
  lum: "light",
  man: "hand",
  mem: "to remember",
  migr: "to move from place to place",
  mob: "to move",
  mot: "to move",
  nat: "born or nature",
  ped: "foot",
  pel: "to push or drive",
  puls: "to push or drive",
  pend: "to hang or weigh",
  pens: "to hang or weigh",
  pon: "to place or put",
  pos: "to place or put",
  press: "to push or squeeze",
  sect: "to cut",
  sens: "to feel or sense",
  sent: "to feel",
  seq: "to follow",
  serv: "to keep, save, or serve",
  sign: "a mark or symbol",
  simil: "like or similar",
  solv: "to loosen or figure out",
  spec: "to look or see",
  spir: "to breathe",
  stat: "to stand or stay",
  sist: "to stand",
  tact: "to touch",
  tang: "to touch",
  tain: "to hold",
  ten: "to hold",
  tend: "to stretch or reach",
  terr: "land or earth",
  vac: "empty",
  val: "strength or worth",
  vers: "to turn",
  vert: "to turn",
  vid: "to see",
  viv: "to live",
  vit: "life",
  voc: "voice or to call",
  vok: "voice or to call",
  volv: "to roll or turn",
  lapse: "to slip, slide, or fall",
  // Everyday roots & compound-word halves
  coat: "an outer jacket worn for warmth or rain",
  boat: "a vessel that travels on water",
  house: "a building where people live",
  ship: "a large boat that sails the sea",
  bird: "a feathered animal with wings",
  fish: "an animal that lives and swims in water",
  fire: "hot, bright flames",
  tree: "a tall woody plant with branches and leaves",
  flower: "the colorful blossom of a plant",
  star: "a bright point of light in the night sky",
  moon: "Earth's natural rocky satellite in the night sky",
  time: "the passing of seconds, minutes, and hours",
  day: "the bright hours from sunrise to sunset",
  night: "the dark hours after sunset",
  land: "solid ground not covered by water",
  sea: "a large body of salty ocean water",
  air: "the invisible gas we breathe",
  hand: "the part at the end of your arm with fingers",
  head: "the top part of the body",
  heart: "the organ that pumps blood",
  eye: "the body part used for seeing",
  ear: "the body part used for hearing",
  tooth: "a hard white structure in the mouth for chewing",
  cup: "a small container for drinking",
  cake: "a sweet baked food",
  pan: "a flat metal dish for cooking",
  door: "a hinged panel that opens an entrance",
  way: "a path, road, or method",
  road: "a paved way for vehicles and travelers",
  path: "a narrow trail for walking",
  board: "a flat piece of wood or panel",
  paper: "thin flat sheets for writing or drawing",
  bed: "a piece of furniture for sleeping",
  bath: "washing your body in water",
  brush: "a tool with bristles for cleaning or painting",
  bag: "a flexible container for carrying things",
  key: "a small metal tool that opens a lock",
  lock: "a device that keeps a door or box closed",
  wood: "hard material from tree trunks",
  stone: "a small piece of hard rock",
  angle: "a corner where two straight lines meet",
  cycle: "a wheel or repeating circle",
  pod: "foot or support leg",
  port: "to carry",
  struct: "to build",
  spect: "to look or watch",
  dict: "to say or speak",
  scrib: "to write",
  script: "written text",
  rupt: "to break or burst",
  tract: "to pull or drag",
  vis: "to see",
  aud: "to hear",
  phon: "sound or voice",
  graph: "writing or drawing",
  meter: "to measure",
  scope: "to look or see",
  therm: "heat",
  chron: "time",
  bio: "life or living things",
  geo: "earth",
  aqua: "water",
  hydr: "water",
  photo: "light",
  tele: "far away",
  auto: "self",
  form: "shape or structure",
  use: "to put to work",
  care: "attention and caution",
  help: "to assist or support",
  hope: "to wish and expect good",
  kind: "gentle and caring",
  peace: "calm and quiet",
  friend: "a person you like and trust",
  happy: "feeling glad or joyful",
  safe: "protected from harm",
  clear: "easy to see or understand",
  clean: "free from dirt",
  quick: "moving fast",
  quiet: "making little or no noise",
  warm: "comfortably heated",
  cool: "slightly cold or calm",
  bright: "shining with strong light",
  dark: "with little or no light",
  cloud: "a mass of tiny water drops in the sky",
  wind: "moving air outdoors",
  mud: "soft, wet earth",
  rock: "hard natural stone",
  salt: "a white mineral found in seawater",
  dust: "tiny dry particles of dirt",
  mist: "light fog or fine water droplets",
  fog: "thick low clouds near the ground",
  ice: "frozen water",
  shade: "cool darkness blocked from the sun",
  noise: "a loud or unwanted sound",
  luck: "good fortune by chance",
  health: "the state of being well and strong",
  sleep: "natural rest for body and mind",
  thirst: "needing something to drink",
  leaf: "the flat green part of a plant",
  trick: "a clever puzzle or act",
  mess: "a untidy or dirty state",
  spot: "a small mark or place",
  stick: "a thin piece of wood or to cling",
  chill: "unpleasant coldness",
  view: "to look at or see",
  read: "to look at and understand written words",
  write: "to put words onto paper or screen",
  build: "to construct by putting parts together",
  move: "to change place or position",
  work: "effort used to complete a task",
  learn: "to gain new knowledge or skill",
  teach: "to help someone learn",
  grow: "to increase in size or develop",
  color: "red, blue, green, or any hue we see",
  promise: "to give your word to do something",
  grip: "to hold tightly",
  scan: "to look across carefully",
  refuse: "to say no or decline",
  story: "a tale or account of events",
  book: "written pages bound together",
  sun: "the star that lights and warms Earth",
  light: "brightness that lets you see",
  rain: "water falling from clouds",
  drop: "a tiny round bit of liquid",
  bow: "a curved arc",
  back: "the rear side",
  pack: "a bag or bundle",
  side: "the edge next to something",
  walk: "to move on foot",
  cross: "to go from one side to the other",
  foot: "the bottom part of a leg",
  print: "a mark pressed onto a surface",
  water: "clear liquid needed by living things",
  fall: "to drop downward",
  snow: "soft white frozen flakes",
  storm: "strong wind and heavy rain or snow",
  sand: "tiny grains of rock on a beach",
  box: "a square container",
  guide: "to show the way",
  roof: "the top cover of a building",
  top: "the highest part",
  play: "to have fun or take part in a game",
  ground: "the solid surface of the earth",
  note: "a short written message",
  mark: "a sign or symbol",
  class: "a group of students learning together",
  room: "an enclosed space inside a building"
};

function splitCompoundWordBackup(word) {
  if (!word || word.length < 6) return null;
  const keys = Object.keys(COMMON_ROOT_WORDS);
  for (let i = 3; i <= word.length - 3; i++) {
    const left = word.slice(0, i);
    const right = word.slice(i);
    if (COMMON_ROOT_WORDS[left] && COMMON_ROOT_WORDS[right]) {
      return [
        { part: left, meaning: COMMON_ROOT_WORDS[left] },
        { part: right, meaning: COMMON_ROOT_WORDS[right] }
      ];
    }
    const rightBase = right.endsWith("s") ? right.slice(0, -1) : "";
    if (COMMON_ROOT_WORDS[left] && rightBase && COMMON_ROOT_WORDS[rightBase] && keys.includes(rightBase)) {
      return [
        { part: left, meaning: COMMON_ROOT_WORDS[left] },
        { part: rightBase, meaning: COMMON_ROOT_WORDS[rightBase] }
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
  if (clean.endsWith("s") && clean.length > 3) list.push(clean.slice(0, -1));
  if (clean.endsWith("ed") && clean.length > 4) {
    list.push(clean.slice(0, -1));
    const stem = clean.slice(0, -2);
    list.push(stem);
    if (stem.length >= 3 && stem[stem.length - 1] === stem[stem.length - 2]) {
      list.push(stem.slice(0, -1));
    }
  }
  if (clean.endsWith("ing") && clean.length > 5) {
    const stem = clean.slice(0, -3);
    list.push(stem + "e");
    list.push(stem);
    if (stem.length >= 3 && stem[stem.length - 1] === stem[stem.length - 2]) {
      list.push(stem.slice(0, -1));
    }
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

  const dictMatch = getBaseEntryFromDictionary(clean);
  const liveMorph = LIVE_MORPHEME_CACHE[clean];
  const hasExplicitDictParts =
    dictMatch &&
    (dictMatch.entry.prefix !== undefined ||
      dictMatch.entry.roots !== undefined ||
      dictMatch.entry.suffix !== undefined);

  // If Wiktionary gave us a verified linguistic breakdown (and we don't have a curated override), use it
  if (
    !hasExplicitDictParts &&
    liveMorph &&
    liveMorph.resolved &&
    (liveMorph.prefix || liveMorph.suffix || (liveMorph.roots && liveMorph.roots.length > 1))
  ) {
    const roots =
      liveMorph.roots && liveMorph.roots.length > 0
        ? liveMorph.roots
        : [{ part: dictMatch ? dictMatch.key : clean, meaning: "core base/root word" }];
    return {
      word: clean,
      verified: !!dictMatch,
      pendingLive: !dictMatch,
      pendingMorpheme: false,
      morphemeSource: liveMorph.fromWiktionary ? "Wiktionary" : "",
      pos: (dictMatch && dictMatch.entry.pos) || "word",
      def: (dictMatch && dictMatch.entry.def) || "Looking up dictionary definition...",
      prefix: liveMorph.prefix || null,
      roots,
      suffix: liveMorph.suffix || null
    };
  }

  // Fast offline & inflectional fallback while Wiktionary loads (or when Wiktionary has no English affix template)
  const prefixes = [
    { p: "photo", m: "light" },
    { p: "hydro", m: "water" },
    { p: "micro", m: "very small" },
    { p: "chron", m: "time" },
    { p: "trans", m: "across or through" },
    { p: "inter", m: "between or among" },
    { p: "multi", m: "many" },
    { p: "tele", m: "far away" },
    { p: "auto", m: "self" },
    { p: "anti", m: "against" },
    { p: "semi", m: "half or partly" },
    { p: "bio", m: "life or living things" },
    { p: "geo", m: "earth" },
    { p: "tri", m: "three" },
    { p: "uni", m: "one" },
    { p: "pre", m: "before" },
    { p: "dis", m: "not or apart" },
    { p: "mis", m: "wrongly" },
    { p: "non", m: "not" },
    { p: "sub", m: "under or below" },
    { p: "un", m: "not or opposite of" },
    { p: "re", m: "again or back" }
  ];
  const suffixes = [
    { s: "meter", m: "instrument that measures", minStem: 4 },
    { s: "scope", m: "instrument for seeing", minStem: 4 },
    { s: "logy", m: "the study of", minStem: 3 },
    { s: "ation", m: "the act or process of", minStem: 3 },
    { s: "tion", m: "the act or process of", minStem: 3 },
    { s: "sion", m: "the act or process of", minStem: 3 },
    { s: "ment", m: "result or action of", minStem: 4 },
    { s: "ness", m: "state of being", minStem: 3 },
    { s: "less", m: "without", minStem: 3 },
    { s: "able", m: "able to be", minStem: 3 },
    { s: "ible", m: "able to be", minStem: 3 },
    { s: "ing", m: "action happening now", minStem: 3, exclude: ["king", "ring", "sing", "wing", "bring", "sting", "swing", "thing", "string", "spring", "cling", "fling", "sling", "wring"] },
    { s: "ful", m: "full of", minStem: 3 },
    { s: "ist", m: "a person who specializes in", minStem: 4 },
    { s: "est", m: "the most", minStem: 3, exclude: ["best", "rest", "test", "west", "nest", "pest", "vest", "chest", "crest", "guest", "quest", "forest", "honest", "harvest"] },
    { s: "ous", m: "full of or having", minStem: 4 },
    { s: "ive", m: "having the quality of", minStem: 4 },
    { s: "ic", m: "relating to", minStem: 4 },
    { s: "al", m: "relating to", minStem: 4 },
    { s: "ed", m: "action in the past", minStem: 3, exclude: ["need", "seed", "feed", "weed", "reed", "deed", "bleed", "breed", "creed", "freed", "greed", "speed", "steed", "shed", "sled", "fled", "bled", "bred", "shred", "red", "bed", "fed", "led", "wed", "hundred", "sacred", "hatred"] },
    { s: "ly", m: "in a certain way", minStem: 3, exclude: ["only", "early", "ugly", "belly", "jelly", "holly", "jolly", "folly", "rally", "tally", "valley", "alley", "pulley", "lily", "rely", "reply", "apply", "supply", "imply", "fly", "sly", "ally", "bully", "family"] },
    { s: "er", m: "more / a person who", minStem: 4, exclude: ["water", "paper", "river", "winter", "summer", "under", "after", "other", "never", "ever", "over", "mother", "father", "brother", "sister", "together", "weather", "feather", "letter", "better", "butter", "matter", "hammer", "corner", "dinner", "finger", "flower", "garden", "silver", "timber", "center", "master", "monster", "spider", "tiger", "tower", "power"] },
    { s: "ry", m: "practice or state of", minStem: 4 },
    { s: "s", m: "more than one (plural)", minStem: 4, exclude: ["this", "thus", "plus", "class", "glass", "grass", "pass", "mass", "less", "mess", "boss", "loss", "moss", "toss", "cross", "dress", "press", "guess", "chess", "bless", "focus", "campus", "cactus", "radius", "status", "series", "species", "always", "across", "towards"] }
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
    const minStem = item.minStem || 4;
    const isExcluded = item.exclude && item.exclude.includes(clean);
    if (!isExcluded && working.endsWith(item.s) && working.length - item.s.length >= minStem) {
      foundSuffix = { part: `-${item.s}`, meaning: item.m };
      working = working.slice(0, -item.s.length);
      break;
    }
  }

  let displayRoot = foundPrefix || foundSuffix ? working : dictMatch ? dictMatch.key : working;
  if (foundSuffix) {
    if (CHILDRENS_DICTIONARY[working + "e"] || COMMON_ROOT_WORDS[working + "e"]) {
      displayRoot = working + "e";
    } else if (
      working.length >= 3 &&
      working[working.length - 1] === working[working.length - 2] &&
      !["s", "l", "f", "z"].includes(working[working.length - 1])
    ) {
      displayRoot = working.slice(0, -1);
    }
  }

  let roots = null;
  if (dictMatch && dictMatch.entry.roots) {
    roots = dictMatch.entry.roots;
  } else if (CHILDRENS_DICTIONARY[displayRoot] && CHILDRENS_DICTIONARY[displayRoot].roots) {
    roots = CHILDRENS_DICTIONARY[displayRoot].roots;
  } else {
    roots = splitCompoundWordBackup(displayRoot);
  }

  if (!roots) {
    const isSameAsWord = displayRoot === clean && !foundPrefix && !foundSuffix;
    const baseMeaning = isSameAsWord
      ? "base word (no prefix or suffix)"
      : (CHILDRENS_DICTIONARY[displayRoot] && CHILDRENS_DICTIONARY[displayRoot].def) ||
        COMMON_ROOT_WORDS[displayRoot] ||
        "core base/root word";
    roots = [{ part: displayRoot, meaning: baseMeaning }];
  }

  const needsWiktionary = !hasExplicitDictParts && !liveMorph && clean.length >= 4;

  if (dictMatch) {
    return {
      word: clean,
      verified: true,
      pendingLive: false,
      pendingMorpheme: needsWiktionary,
      morphemeSource: "",
      pos: dictMatch.entry.pos || "word",
      def: dictMatch.entry.def,
      prefix: dictMatch.entry.prefix !== undefined ? dictMatch.entry.prefix : foundPrefix,
      roots,
      suffix: dictMatch.entry.suffix !== undefined ? dictMatch.entry.suffix : foundSuffix
    };
  }

  return {
    word: clean,
    verified: false,
    pendingLive: true,
    pendingMorpheme: needsWiktionary,
    morphemeSource: "",
    pos: "word",
    def: "Looking up dictionary definition...",
    prefix: foundPrefix,
    roots,
    suffix: foundSuffix
  };
}

function cleanWiktionaryToken(raw) {
  if (!raw) return "";
  let s = raw
    .replace(/\[\[([^|\]]*\|)?([^\]]+)\]\]/g, "$2") // [[target|label]] -> label
    .replace(/<[^>]*>/g, "")                        // strip inline modifiers like <t:all>
    .replace(/#[^|\s]*/g, "")                       // strip section anchors like #Etymology_1
    .replace(/['"`]/g, "")
    .trim();
  // Normalize accidental double hyphens (e.g. "al--")
  s = s.replace(/-+/g, "-");
  return s;
}

function parseWiktionaryEnglishEtymology(wikitext, fallbackWord) {
  if (!wikitext) return null;

  // Isolate the ==English== section so we never parse another language's etymology
  const engStart = wikitext.search(/==\s*English\s*==/i);
  if (engStart === -1) return null;
  const afterEng = wikitext.slice(engStart + 11);
  const nextLangOffset = afterEng.search(/\n==[^=]/);
  const engSection = nextLangOffset === -1 ? afterEng : afterEng.slice(0, nextLangOffset);

  // Match Wiktionary's standard morphological templates inside English etymology
  const tplRegex = /\{\{\s*(af|affix|pre|prefix|suf|suffix|confix|circumfix|compound|com|surf|surface etymology)\s*\|([^}]+)\}\}/gi;
  let match;
  while ((match = tplRegex.exec(engSection)) !== null) {
    const tplName = match[1].toLowerCase();
    const rawParams = match[2].split("|").map((p) => p.trim());
    if (!rawParams.length) continue;

    // First positional parameter must be English ("en")
    const langParam = rawParams[0].toLowerCase();
    if (langParam !== "en") continue;

    const positional = [];
    const glossMap = {};
    for (let i = 1; i < rawParams.length; i++) {
      const p = rawParams[i];
      if (!p) continue;
      if (p.includes("=")) {
        const eqIdx = p.indexOf("=");
        const k = p.slice(0, eqIdx).trim().toLowerCase();
        const v = cleanWiktionaryToken(p.slice(eqIdx + 1));
        const gMatch = k.match(/^(?:t|gloss)(\d+)$/);
        if (gMatch && v) glossMap[Number(gMatch[1])] = v;
      } else {
        const cleaned = cleanWiktionaryToken(p);
        if (cleaned) positional.push(cleaned);
      }
    }

    if (positional.length < 2) continue;

    let prefix = null;
    let suffix = null;
    const roots = [];

    const makeRootObj = (partText, posIdx) => {
      const cleanRoot = partText.replace(/^-|-$/g, "").toLowerCase();
      const meaning =
        glossMap[posIdx] ||
        (CHILDRENS_DICTIONARY[cleanRoot] && CHILDRENS_DICTIONARY[cleanRoot].def) ||
        COMMON_ROOT_WORDS[cleanRoot] ||
        "core base/root word";
      return { part: cleanRoot, meaning };
    };

    if (tplName === "pre" || tplName === "prefix") {
      const pClean = positional[0].replace(/-+$/g, "");
      const pPart = `${pClean}-`;
      prefix = { part: pPart.toLowerCase(), meaning: getAffixMeaning(pPart, "prefix", glossMap[1]) };
      for (let i = 1; i < positional.length; i++) {
        roots.push(makeRootObj(positional[i], i + 1));
      }
    } else if (tplName === "suf" || tplName === "suffix") {
      const sClean = positional[positional.length - 1].replace(/^-+/g, "");
      const sPart = `-${sClean}`;
      suffix = { part: sPart.toLowerCase(), meaning: getAffixMeaning(sPart, "suffix", glossMap[positional.length]) };
      for (let i = 0; i < positional.length - 1; i++) {
        roots.push(makeRootObj(positional[i], i + 1));
      }
    } else if (tplName === "confix" || tplName === "circumfix") {
      const pPart = `${positional[0].replace(/-+$/g, "")}-`;
      const sPart = `-${positional[positional.length - 1].replace(/^-+/g, "")}`;
      prefix = { part: pPart.toLowerCase(), meaning: getAffixMeaning(pPart, "prefix", glossMap[1]) };
      suffix = { part: sPart.toLowerCase(), meaning: getAffixMeaning(sPart, "suffix", glossMap[positional.length]) };
      for (let i = 1; i < positional.length - 1; i++) {
        roots.push(makeRootObj(positional[i], i + 1));
      }
    } else if (tplName === "compound" || tplName === "com") {
      positional.forEach((p, idx) => roots.push(makeRootObj(p, idx + 1)));
    } else {
      // af / affix / surf: hyphens tell us prefix vs root vs suffix
      positional.forEach((p, idx) => {
        if (p.endsWith("-") && !p.startsWith("-")) {
          const pNorm = `${p.replace(/-+$/g, "")}-`.toLowerCase();
          if (!prefix) prefix = { part: pNorm, meaning: getAffixMeaning(pNorm, "prefix", glossMap[idx + 1]) };
        } else if (p.startsWith("-") && !p.endsWith("-")) {
          const sNorm = `-${p.replace(/^-+/g, "")}`.toLowerCase();
          suffix = { part: sNorm, meaning: getAffixMeaning(sNorm, "suffix", glossMap[idx + 1]) };
        } else {
          roots.push(makeRootObj(p, idx + 1));
        }
      });
    }

    // Validate cleaned parts only contain letters/hyphens (no leftover wiki syntax)
    const validPart = (obj) => !obj || /^[a-z-]+$/i.test(obj.part);
    if ((prefix || suffix || roots.length >= 2) && validPart(prefix) && validPart(suffix) && roots.every(validPart)) {
      return {
        resolved: true,
        fromWiktionary: true,
        prefix,
        roots: roots.length ? roots : [{ part: fallbackWord, meaning: "core base/root word" }],
        suffix
      };
    }
  }

  // No English affix/compound template found — let our local analyzer handle it instead of forcing None
  return {
    resolved: true,
    fromWiktionary: false,
    prefix: null,
    roots: [],
    suffix: null
  };
}

function detectInflectionalSuffix(fullWord, baseWord) {
  if (!fullWord || !baseWord || fullWord === baseWord) return null;
  if (fullWord.endsWith("ing") && !baseWord.endsWith("ing")) return { part: "-ing", meaning: AFFIX_MEANINGS["-ing"] };
  if (fullWord.endsWith("ed") && !baseWord.endsWith("ed")) return { part: "-ed", meaning: AFFIX_MEANINGS["-ed"] };
  if (fullWord.endsWith("ly") && !baseWord.endsWith("ly")) return { part: "-ly", meaning: AFFIX_MEANINGS["-ly"] };
  if (fullWord.endsWith("es") && !baseWord.endsWith("es")) return { part: "-es", meaning: AFFIX_MEANINGS["-es"] };
  if (fullWord.endsWith("s") && !baseWord.endsWith("s")) return { part: "-s", meaning: AFFIX_MEANINGS["-s"] };
  return null;
}

async function fetchWiktionaryMorphemes(cleanWord) {
  if (!cleanWord || LIVE_MORPHEME_CACHE[cleanWord]) return !!LIVE_MORPHEME_CACHE[cleanWord];
  const candidates = generateBaseCandidates(cleanWord);

  for (const cand of candidates) {
    try {
      const url = `https://en.wiktionary.org/w/api.php?action=query&prop=revisions&rvprop=content&rvslots=main&format=json&origin=*&titles=${encodeURIComponent(cand)}`;
      const res = await fetch(url);
      if (!res.ok) continue;
      const data = await res.json();
      const pages = data && data.query && data.query.pages;
      if (!pages) continue;
      const pageObj = Object.values(pages)[0];
      if (!pageObj || pageObj.missing !== undefined || !Array.isArray(pageObj.revisions)) continue;
      const rev = pageObj.revisions[0];
      const wikitext =
        (rev && rev.slots && rev.slots.main && (rev.slots.main["*"] || rev.slots.main.content)) ||
        (rev && rev["*"]) ||
        "";
      if (!wikitext) continue;

      // If this entry is just a plural/inflection redirect (e.g. "triangles" -> "triangle"), try the base candidate next
      const isInflectionStub = /\{\{\s*(?:plural of|inflection of|en-third-person|en-past|en-ing|past participle of|present participle of)\s*\|en\|/i.test(wikitext);
      const parsed = parseWiktionaryEnglishEtymology(wikitext, cand);
      if (parsed && (parsed.prefix || parsed.suffix || parsed.roots.length > 1 || !isInflectionStub)) {
        const inflSuffix = detectInflectionalSuffix(cleanWord, cand);
        if (inflSuffix && !parsed.suffix) {
          parsed.suffix = inflSuffix;
        }
        LIVE_MORPHEME_CACHE[cleanWord] = parsed;
        return true;
      }
    } catch (e) {}
  }

  return false;
}

async function fetchLiveDictionaryDefinition(cleanWord, contextSentence) {
  const candidates = generateBaseCandidates(cleanWord);
  const jargonPattern = /\b(cricket|batsman|umpire|baseball|golf|tennis|poker|chess|heraldry|nautical|archaic|obsolete|slang|vulgar|offensive|derogatory|pejorative|dialect|algebra|chemistry|law|legal|dated|historical|chiefly|computing|programming|military|linguistics|phonetics|mythology|anatomy|pharmacology|pathology|sexual|erotic|profane|curse|gambling|betting|stock exchange|finance|accounting|theology|ecclesiastical|british|australian|scottish|irish|us slang|uk slang)\b/i;
  const weakRefPattern = /^(see|alternative|plural of|synonym|past tense|simple past|present participle|third-person|comparative of|superlative of|abbreviation of|initialism of|clipping of|inflection of|form of|obsolete|archaic|variant of|eye dialect)\b/i;

  // Infer helpful context clues from the active passage sentence (if available)
  const ctxLower = (contextSentence || "").toLowerCase();
  const stopWords = new Set(["the", "and", "for", "that", "with", "from", "this", "they", "their", "have", "were", "when", "into", "about", "there", "which", "would", "could", "should", "being", "after", "before", "where", "while", "other", "these", "those", "because"]);
  const ctxTokens = new Set(
    ctxLower
      .replace(/[^a-z\s]/g, " ")
      .split(/\s+/)
      .filter((w) => w.length >= 4 && w !== cleanWord && !stopWords.has(w))
  );

  // Simple grammatical POS hint from word ending & preceding word in the passage
  const preferredPos = new Set();
  if (cleanWord.endsWith("ly") && cleanWord.length > 4) preferredPos.add("adverb");
  if (cleanWord.endsWith("ing") || cleanWord.endsWith("ed")) {
    preferredPos.add("verb");
    preferredPos.add("adjective");
  }
  if (ctxLower) {
    const prevMatch = ctxLower.match(new RegExp(`\\b([a-z]+)\\s+${cleanWord}\\b`));
    const prevWord = prevMatch ? prevMatch[1] : "";
    if (["to", "will", "can", "could", "would", "should", "may", "might", "must", "did", "does"].includes(prevWord)) {
      preferredPos.add("verb");
    } else if (["a", "an", "the", "my", "our", "your", "his", "her", "their", "this", "that", "these", "those", "very", "so", "more", "most"].includes(prevWord)) {
      preferredPos.add("noun");
      preferredPos.add("adjective");
    }
  }

  for (const cand of candidates) {
    if (LIVE_DICT_CACHE[cand] || CHILDRENS_DICTIONARY[cand]) return true;
    try {
      const res = await fetch(`https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(cand)}`);
      if (!res.ok) continue;
      const data = await res.json();
      if (!Array.isArray(data)) continue;

      let bestChoice = null;
      let bestScore = -999;

      for (const entry of data) {
        if (!entry || !Array.isArray(entry.meanings)) continue;
        entry.meanings.forEach((meaning, mIdx) => {
          const pos = (meaning.partOfSpeech || "word").toLowerCase();
          const defs = Array.isArray(meaning.definitions) ? meaning.definitions : [];
          defs.forEach((d, idx) => {
            const rawText = (d.definition || "").trim();
            if (!rawText) return;

            // Favor primary part-of-speech order (mIdx === 0) so everyday adverbs/prepositions aren't beaten by rare nouns
            let score = 100 - mIdx * 10 - idx * 4;
            const words = rawText.split(/\s+/);
            const wordCount = words.length;

            if (wordCount < 3 && pos !== "adverb" && pos !== "preposition" && pos !== "conjunction") score -= 25;
            if (wordCount >= 4 && wordCount <= 22) score += 12;
            if (wordCount > 30) score -= 18;
            if (weakRefPattern.test(rawText)) score -= 70;
            if (jargonPattern.test(rawText)) score -= 95;
            if (/^\([^)]+\)/.test(rawText)) score -= 25;
            if ((rawText.match(/;/g) || []).length >= 2) score -= 18;
            if (pos === "interjection") score -= 25;
            if (preferredPos.has(pos)) score += 16;

            if (ctxTokens.size > 0) {
              const defPlusEx = `${rawText} ${d.example || ""}`.toLowerCase();
              let overlaps = 0;
              ctxTokens.forEach((tok) => {
                if (defPlusEx.includes(tok)) overlaps += 1;
              });
              score += Math.min(overlaps, 3) * 12;
            }

            if (score > bestScore) {
              bestScore = score;
              let cleanDef = rawText.replace(/^\([^)]+\)\s*/, "");
              if (cleanDef.length > 120 && cleanDef.includes(";")) {
                cleanDef = cleanDef.split(";")[0].trim() + ".";
              }
              bestChoice = { pos, def: cleanDef };
            }
          });
        });
      }

      if (bestChoice && bestScore >= 35) {
        LIVE_DICT_CACHE[cand] = bestChoice;
        return true;
      }
    } catch (e) {}
  }
  return false;
}

function getActivePassageSentenceForWord(word) {
  try {
    if (typeof state === "undefined" || !state.activeQuest || !state.activeQuest.passage) return "";
    const text = state.activeQuest.passage.text || "";
    const sentences = text.match(/[^.!?\n]+[.!?]?/g) || [text];
    const regex = new RegExp(`\\b${word}\\b`, "i");
    const hit = sentences.find((s) => regex.test(s));
    return hit ? hit.trim() : "";
  } catch (e) {
    return "";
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
      <div style="${isCompound ? "padding:3px 5px; background:#ffffff; border-radius:6px; border:1px solid var(--border);" : ""}">
        <div style="font-weight:700; color:#334155; font-size:0.86rem;">${isCompound ? `Root ${idx + 1}: ` : ""}${r.part}</div>
        <div style="font-size:0.76rem; color:var(--muted); line-height:1.35;">${r.meaning}</div>
      </div>`
    )
    .join("");

  const badgeText = info.verified
    ? "Verified entry"
    : info.pendingLive
    ? "Searching..."
    : "Word-part clues";

  box.innerHTML = `
    <div style="border:1.5px solid var(--border); border-radius:14px; padding:14px; background:#ffffff;">
      <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; flex-wrap:wrap; margin-bottom:4px;">
        <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
          <strong style="font-size:1.35rem; color:#0f172a;">${info.word}</strong>
          <span class="pill blue">${info.pos}</span>
          <span class="pill ${info.verified ? "green" : "amber"}">${badgeText}</span>
        </div>
        <button class="btn btn-secondary btn-sm" onclick="pronounceWord('${info.word}')" aria-label="Pronounce ${info.word}">🔊 Pronounce</button>
      </div>

      <div class="dict-def-box">
        <div class="dict-def-label">📖 Kid's Dictionary Definition</div>
        <p class="dict-def-text">${info.def}</p>
      </div>

      <div class="morpheme-section-label">Word Parts Breakdown${info.morphemeSource ? ` • ${info.morphemeSource}` : ""}</div>
      <div class="morpheme-grid">
        <div class="morpheme-tile">
          <div style="font-size:0.68rem; font-weight:800; color:var(--muted);">PREFIX</div>
          <div style="font-weight:700; color:#334155; font-size:0.86rem; margin-top:2px;">${info.prefix ? info.prefix.part : "None"}</div>
          <div style="font-size:0.76rem; color:var(--muted); line-height:1.35;">${info.prefix ? info.prefix.meaning : "No prefix"}</div>
        </div>

        <div class="morpheme-tile">
          <div style="font-size:0.68rem; font-weight:800; color:var(--muted);">${rootLabel}</div>
          <div class="root-parts-stack">${rootContent}</div>
        </div>

        <div class="morpheme-tile">
          <div style="font-size:0.68rem; font-weight:800; color:var(--muted);">SUFFIX</div>
          <div style="font-weight:700; color:#334155; font-size:0.86rem; margin-top:2px;">${info.suffix ? info.suffix.part : "None"}</div>
          <div style="font-size:0.76rem; color:var(--muted); line-height:1.35;">${info.suffix ? info.suffix.meaning : "No suffix"}</div>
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
    box.innerHTML = `<p style="color:var(--muted); font-size:0.88rem;">Tap any word in the passage to inspect its definition and word parts.</p>`;
    return;
  }

  renderDictionaryCard(info);

  if (info.pendingLive || info.pendingMorpheme) {
    const contextSentence = getActivePassageSentenceForWord(info.word);
    const [foundLive] = await Promise.all([
      info.pendingLive ? fetchLiveDictionaryDefinition(info.word, contextSentence) : Promise.resolve(true),
      info.pendingMorpheme ? fetchWiktionaryMorphemes(info.word) : Promise.resolve(false)
    ]);

    const updated = analyzeWordMorphemes(info.word);
    if (updated) {
      if (info.pendingLive && !foundLive) {
        updated.pendingLive = false;
        updated.def = contextSentence
          ? `Use the word parts below (base word "${updated.roots[0].part}") and clues from this sentence: "${contextSentence}"`
          : `A form of the base word "${updated.roots[0].part}" (check the word parts below for clues).`;
      }
      renderDictionaryCard(updated);

      // Auto-fetch concise definitions for any real root words still showing the generic placeholder
      const rootsNeedingDefs = (updated.roots || []).filter(
        (r) => r.meaning === "core base/root word" && r.part && r.part.length >= 3 && r.part !== updated.word
      );
      if (rootsNeedingDefs.length > 0) {
        await Promise.all(rootsNeedingDefs.map((r) => fetchLiveDictionaryDefinition(r.part, "")));
        let enriched = false;
        updated.roots.forEach((r) => {
          if (r.meaning === "core base/root word") {
            const rootHit = getBaseEntryFromDictionary(r.part);
            if (rootHit && rootHit.entry && rootHit.entry.def) {
              r.meaning = rootHit.entry.def;
              enriched = true;
            }
          }
        });
        if (enriched) renderDictionaryCard(updated);
      }
    }
  }
}
