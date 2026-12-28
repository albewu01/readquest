/* =====================================================================
   1. CLASS 4W (23 VERIFIED) & CLASS 4S (24) ROSTER — ORDERED BY FIRST NAME
   ===================================================================== */
const RAW_STUDENTS = [
  // Class 4W (23 students — verified MAP RIT, %ile, Lit, Info, Vocab)
  ["4W", "Au, Martin", 211, 74, 208, 211, 215],
  ["4W", "Chan, Adrian", 213, 78, 207, 213, 223],
  ["4W", "Chan, Briannie", 195, 40, 201, 185, 196],
  ["4W", "Chan, Norman", 211, 74, 210, 210, 213],
  ["4W", "Chau, Cassie", 195, 40, 204, 184, 198],
  ["4W", "Chow, Latitia", 181, 15, 184, 182, 178],
  ["4W", "Chu, Mica", 189, 28, 186, 187, 194],
  ["4W", "Ho, Elliott", 191, 32, 187, 191, 194],
  ["4W", "Kan, Chester", 184, 19, 191, 191, 169],
  ["4W", "Li, Charlotte", 158, 1, 158, 161, 156],
  ["4W", "Li, Vernice", 194, 38, 198, 191, 194],
  ["4W", "Lo, Lucas", 192, 34, 192, 194, 188],
  ["4W", "Lu, William", 172, 6, 170, 172, 174],
  ["4W", "Mak, Ocean", 189, 28, 185, 190, 192],
  ["4W", "Ong, Henry", 214, 79, 214, 213, 214],
  ["4W", "Parker, Sebastian", 221, 89, 218, 221, 226],
  ["4W", "Shukit, Issa", 190, 30, 185, 198, 185],
  ["4W", "Wang, Nathaniel", 217, 84, 222, 214, 217],
  ["4W", "Wong, Ayu", 207, 66, 220, 203, 199],
  ["4W", "Wong, Emma", 202, 56, 199, 205, 199],
  ["4W", "Young, Amelia", 205, 62, 205, 201, 208],
  ["4W", "Yuen, Poppy", 197, 45, 194, 192, 203],
  ["4W", "Zhang, Yihang", 188, 26, 183, 187, 193],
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
  RAW_STUDENTS.forEach((s) => {
    if (!grouped[s.classId]) grouped[s.classId] = [];
    grouped[s.classId].push(s);
  });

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
        hintlessStreak = s.rit >= 204 ? 3 + (seed % 2) : seed % 3;
      } else if (band === "approaching-g4") {
        hintlessStreak = s.rit >= 194 ? 2 + (seed % 2) : seed % 2;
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
    approachingPassages: [
      {
        difficulty: 1,
        title: "The Rainy-Day Paper Boat",
        skill: "Approaching Literature • Character Feelings & Sequence",
        text: "Heavy afternoon rain tapped against the classroom window, canceling our outdoor recess. Sam sighed and rested his chin on his desk because he had been looking forward to soccer all week. Seeing his gloomy face, Mia tore a clean sheet from her notebook and folded it into a crisp paper boat.\n\nAt dismissal, the rain slowed to a light drizzle, leaving a bright stream rushing along the school courtyard drain. Sam and Mia launched two paper boats side by side and cheered as they raced past the garden bench. By the time Sam's mom arrived with an umbrella, he had completely forgotten about missing soccer.",
        evidenceWords: ["gloomy", "folded", "drizzle", "launched", "cheered"],
        questions: [
          {
            stem: "Why was Sam feeling gloomy at the start of the story?",
            options: [
              "Heavy rain canceled outdoor recess and soccer",
              "He wanted to stay inside and finish his notebook",
              "His friends had already started playing without him"
            ],
            answer: 0,
            explanation: "Sam sighed because rain canceled recess and he had wanted to play soccer all week.",
            strategyHint: {
              strategy: "Making Inferences",
              text: "Look at what happened right before Sam sighed and rested his chin on his desk.",
              textZh: "策略提示——推论：看看山姆叹气并托着下巴之前发生了什么事。"
            }
          },
          {
            stem: "What does Mia's action show about her character?",
            options: [
              "She is thoughtful and tries to cheer up her friend",
              "She is worried about getting her shoes wet in the rain",
              "She wants to win a race before dismissal"
            ],
            answer: 0,
            explanation: "Mia noticed Sam was gloomy and made paper boats to help him have fun.",
            strategyHint: {
              strategy: "Connecting",
              text: "Think about why a friend would make a game when someone else looks sad.",
              textZh: "策略提示——建立联系：想想为什么朋友会在你难过时为你折纸船做游戏。"
            }
          },
          {
            stem: "How did Sam's mood change by the end of the passage?",
            options: [
              "He went from disappointed to cheerful and excited",
              "He stayed upset until his mom arrived with an umbrella",
              "He felt nervous that his paper boat might sink"
            ],
            answer: 0,
            explanation: "Racing the paper boats made him cheer and forget about missing soccer.",
            strategyHint: {
              strategy: "Summarizing",
              text: "Compare Sam's feelings in the first paragraph with how he acts in the last sentence.",
              textZh: "策略提示——总结：对比第一段和最后一句中山姆的心情变化。"
            }
          }
        ]
      },
      {
        difficulty: 2,
        title: "The Missing Library Bookmark",
        skill: "Approaching Literature • Problem & Solution",
        text: "When Leo opened his backpack after lunch, his heart sank. The hand-painted dragon bookmark his grandfather had given him was gone! Leo checked every pocket twice, worried it had fallen out somewhere on the busy hallway stairs.\n\nInstead of giving up, Leo retraced his steps calmly from the cafeteria back to the school library. Near the comic book shelf, he spotted a bright red tassel peeking out from under a wooden chair. Leo tucked the bookmark safely inside his pencil case and smiled all the way back to class.",
        evidenceWords: ["backpack", "retraced", "calmly", "tassel", "safely"],
        questions: [
          {
            stem: "Why was the dragon bookmark so important to Leo?",
            options: [
              "His grandfather had given it to him",
              "He needed it to check out a comic book",
              "He had just painted it during art class"
            ],
            answer: 0,
            explanation: "The passage says it was a hand-painted bookmark from his grandfather.",
            strategyHint: {
              strategy: "Questioning",
              text: "Ask 'Who gave Leo the bookmark?' and scan the first paragraph for that detail.",
              textZh: "策略提示——提问：问问自己“书签是谁送给利奥的？”，在第一段找答案。"
            }
          },
          {
            stem: "How did Leo solve his problem?",
            options: [
              "He stayed calm and retraced his steps back to the library",
              "He asked the librarian to check the lost-and-found box",
              "He searched the cafeteria tables with his classmates"
            ],
            answer: 0,
            explanation: "Leo calmly retraced his steps and found the bookmark under a library chair.",
            strategyHint: {
              strategy: "Summarizing",
              text: "Look at the beginning of the second paragraph to find the plan Leo used.",
              textZh: "策略提示——总结：看看第二段开头利奥采取了什么办法。"
            }
          },
          {
            stem: "What does the phrase 'his heart sank' mean here?",
            options: [
              "He suddenly felt worried and disappointed",
              "He felt relieved after checking his backpack",
              "He was surprised to see a red tassel"
            ],
            answer: 0,
            explanation: "'His heart sank' is an expression showing sudden worry or sadness.",
            strategyHint: {
              strategy: "Visualizing",
              text: "Connect the phrase with the next sentence—how do you feel right when you realize something special is missing?",
              textZh: "策略提示——视觉化想象：结合下一句想想，当你发现珍贵的东西不见时是什么感受？"
            }
          }
        ]
      }
    ],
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
            options: [
              "First-person point of view ('I')",
              "Third-person narrator who knows every character's thoughts",
              "Third-person narrator focusing only on Maya"
            ],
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
            options: [
              "She is worried and determined to wait for her brother",
              "She is annoyed that the last ferry departed early",
              "She is eager to warm up inside the waiting room"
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
              "Thick grey fog hiding the dark water where the kayak should appear",
              "Commuters hurrying up the covered walkway toward bright trams",
              "The pier attendant offering hot tea from the waiting room"
            ],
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
            options: ["Simile", "Metaphor", "Personification"],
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
              "Making mistakes is a valuable part of learning a craft",
              "Apprentices should only watch until they are older",
              "Delicate pocket watches are harder to fix than wall clocks"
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
              "He felt embarrassed after bending the delicate spring",
              "He was frustrated that the tweezers slipped out of his hand",
              "He felt proud that Mr. Ho trusted him with a watch"
            ],
            answer: 0,
            explanation: "His cheeks turned red right after making a mistake in front of the master.",
            strategyHint: {
              strategy: "Connecting",
              text: "Connect a physical reaction ('cheeks burned red') with the event right before it—how does someone usually feel in that moment?",
              textZh: "策略提示——建立联系：把身体反应（“脸颊发烫变红”）与刚发生的事情联系起来，想想人在那一刻通常有什么感受。"
            }
          }
        ]
      },
      {
        difficulty: 3,
        title: "The Rooftop Kite Rescue",
        skill: "Literature • Plot Turning Point & Character Traits",
        text: "All afternoon, colorful diamond kites danced above the apartment blocks as the autumn breeze swept off the hills. Suddenly, a sharp gust tore Kai's hand-painted paper kite from his wooden spool, sending it spinning sideways until its braided tail tangled tightly around the high rooftop rail. The younger kids gasped, sighed in disappointment, and turned toward the stairwell, convinced the afternoon was over.\n\nKai stayed behind and studied the wind's direction instead of yanking on the line, which he knew would rip the thin paper. From his backpack he pulled out two sturdy bamboo chopsticks and tied them firmly end to end with spare string. Reaching carefully over the ledge, he hooked the loose loop, waited for the breeze to slacken, and gently eased the kite free without tearing a single wing. Everyone cheered from the doorway as it soared back into the sky.",
        evidenceWords: ["gust", "rooftop", "studied", "bamboo", "soared"],
        questions: [
          {
            stem: "Which character trait best describes Kai?",
            options: ["Resourceful and calm", "Cautious and hesitant", "Competitive and bold"],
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
              "Kai hooks the loose loop and eases the kite free safely",
              "A sharp gust rips the kite line from Kai's wooden spool",
              "The younger kids cheer from the doorway as it flies"
            ],
            answer: 0,
            explanation: "Freeing the tangled kite is the decisive moment that resolves the problem.",
            strategyHint: {
              strategy: "Summarizing",
              text: "Put the story events in order from problem to ending—identify the exact moment when the problem shifts toward being solved.",
              textZh: "策略提示——总结：按从遇到问题到结局的顺序排列事件，找出问题开始得到解决的关键转折点。"
            }
          },
          {
            stem: "Why does the author mention that the younger kids turned toward the stairs?",
            options: [
              "To contrast their giving up with Kai's calm problem-solving",
              "To show that the breeze was growing too cold to stay outside",
              "To explain why Kai had to ask them for spare string"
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
        skill: "Stretch Literature • Symbolism, Tone & Multi-Step Inference",
        text: "Every low tide, Clara knelt on the slick basalt boulders along Sai Kung's eastern cove with a waterproof notebook and a charcoal pencil. While other visitors hurried past in search of seashells, Clara mapped miniature worlds that would vanish by evening beneath the returning surf. She sketched each hollow in careful detail, recording water depth, shade angles, and the exact positions of barnacles and sea anemones.\n\nHer older brother scoffed that drawing puddles was pointless, insisting she should spend her Saturdays practicing something practical. Yet over two seasons of quiet observation, Clara noticed subtle patterns he completely missed. She recorded how tiny periwinkles clustered tightly inside shaded crevices a full day before a coastal heatwave, and how hermit crabs abandoned narrow upper pools hours before an incoming storm surge.\n\nOne muggy Saturday in August, the sky still looked deceptively pale, yet every upper tide pool stood eerily empty of crabs. Without waiting for a radio broadcast, Clara helped her uncle haul their family's wooden dinghy far above the high-water mark. When the typhoon signal finally hoisted at noon, the harbor master stared at their secured boat and asked how Clara had known to move it so early.",
        evidenceWords: ["basalt", "vanish", "scoffed", "crevices", "surge"],
        questions: [
          {
            stem: "What does the contrast between Clara and her brother reveal about Clara's character?",
            options: [
              "She values quiet observation that yields practical wisdom others overlook",
              "She sketches tide pools mainly to prove her brother wrong",
              "She prefers collecting coastal data over spending time with family"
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
              "To show that Clara had to hurry before the cove grew too dark to draw",
              "To suggest that the sea creatures migrated out to deep water each night"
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
              "She noticed the sky turning dark and heard a radio warning",
              "She saw the harbor master securing other wooden boats along the cove"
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
      },
      {
        difficulty: 2,
        title: "The Unfinished Ceramic Bowl",
        skill: "Stretch Literature • Theme, Metaphor & Character Growth",
        text: "After three weeks of centering wet clay at the pottery wheel, trimming the foot ring, and glazing the rim in pale green, Mei finally lifted her celadon bowl from the cooling kiln. For one hopeful second, it gleamed softly under the studio lamps. Then her eyes caught a thin hairline crack splitting cleanly down one side, ruined by an unseen air pocket trapped in the clay.\n\nIn the studio's quiet hum, Mei felt her throat tighten. All those patient afternoons seemed wasted, and she walked slowly toward the heavy wooden discard bin—until her grandmother gently caught her wrist. Without scolding or rushing, Grandmother carried the bowl back to the workbench and opened a small lacquer box lined with fine brushes and powdered gold.\n\nTogether, they mixed tree resin and brushed golden lacquer along the fracture, practicing a centuries-old Japanese repair art called kintsugi. As the seam dried into a luminous river of gold, Mei turned the bowl in her palms. 'A vessel that has been mended with gold does not hide its history,' Grandmother murmured. 'It carries its strength where everyone can see it.'",
        evidenceWords: ["celadon", "discard", "lacquer", "fracture", "vessel"],
        questions: [
          {
            stem: "What does the golden lacquer symbolize in this passage?",
            options: [
              "Resilience and pride in overcoming imperfections rather than hiding them",
              "The importance of following traditional studio rules without mistakes",
              "A careful technique for disguising cracks so no one notices them"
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
              "She realizes she should have checked the clay for air pockets earlier",
              "She decides that glazing takes more skill than shaping clay on the wheel"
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
            options: ["Reflective and encouraging", "Suspenseful and urgent", "Formal and strict"],
            answer: 0,
            explanation: "Phrases like 'quiet hum', 'gently caught her wrist', and 'murmured' create a calm, reflective tone.",
            strategyHint: {
              strategy: "Visualizing",
              text: "Pay attention to the sound and movement verbs in the passage—do they feel rushed and loud, or calm and thoughtful?",
              textZh: "策略提示——视觉化想象：留意文中描写声音和动作的词语——它们给人的感觉是匆忙吵闹，还是平静深思？"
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
            options: ["A small brown dog", "A small brown cat", "A big white dog"],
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
            options: ["He runs in the wet mud", "He splashes in the warm bath", "He shakes water off his towel"],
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
            options: ["Clean and happy", "Wet and muddy", "Cold and tired"],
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
        skill: "Foundation • Sequence of Events",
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
            options: ["On a flat rock", "On a green lily pad", "Inside the cool pond"],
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
            options: ["A tiny black fly", "A small green leaf", "A drop of cool water"],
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
            options: ["A big green lily pad", "The flat rock by the pond", "The bottom of the pond"],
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
    ]
  },
  {
    areaId: "info-evidence",
    areaTitle: "Informational • Evidence & Features",
    strand: "Informational Text",
    typeClass: "type-informational",
    badgeClass: "informational",
    approachingPassages: [
      {
        difficulty: 1,
        title: "How Camels Survive the Hot Desert",
        skill: "Approaching Informational • Key Facts & Cause/Effect",
        text: "Deserts are some of the hottest, driest places on Earth, yet camels travel across miles of sand with ease. Many people think a camel's hump is filled with water, but it actually stores rich fat. When food is scarce on a long journey, the camel's body turns that stored fat into energy.\n\nCamels also have special body features that protect them during blowing sandstorms. Long, thick eyelashes shield their eyes from grit, and they can close their narrow nostrils completely to keep dust out. Wide, flat feet spread their weight across soft sand so they do not sink as they walk.",
        evidenceWords: ["hump", "fat", "eyelashes", "nostrils", "wide"],
        questions: [
          {
            stem: "What is actually stored inside a camel's hump?",
            options: [
              "Fat that gives the camel energy",
              "Extra water saved for long desert trips",
              "Air that helps cool the camel's body"
            ],
            answer: 0,
            explanation: "The passage corrects a common myth and explains that a camel's hump stores fat for energy.",
            strategyHint: {
              strategy: "Monitoring Comprehension",
              text: "Watch for the contrast word 'but' in the first paragraph to separate the myth from the true fact.",
              textZh: "策略提示——理解监控：留意第一段中的转折词“but”，区分常见误解和真实事实。"
            }
          },
          {
            stem: "How do camels keep blowing sand out of their eyes and noses?",
            options: [
              "With long eyelashes and nostrils that can close tightly",
              "By turning their backs to the wind until the storm ends",
              "By tucking their heads close to their humps as they walk"
            ],
            answer: 0,
            explanation: "Thick eyelashes shield their eyes and closable nostrils block dust during sandstorms.",
            strategyHint: {
              strategy: "Determining Importance",
              text: "Scan the second paragraph for the two body parts that protect camels during sandstorms.",
              textZh: "策略提示——确定重点：在第二段中找出沙尘暴时保护骆驼的两个身体部位。"
            }
          },
          {
            stem: "Why do camels have wide, flat feet?",
            options: [
              "To spread their weight so they do not sink into soft sand",
              "To protect their legs from hot desert rocks",
              "To help them run faster when food is scarce"
            ],
            answer: 0,
            explanation: "Wide feet distribute a camel's weight across soft desert sand.",
            strategyHint: {
              strategy: "Questioning",
              text: "Look at the final sentence and trace the cause-and-effect word 'so'.",
              textZh: "策略提示——提问：看最后一句，顺着表示结果的词“so”找原因。"
            }
          }
        ]
      },
      {
        difficulty: 2,
        title: "Why Bridges Use Triangle Shapes",
        skill: "Approaching Informational • Science Explanations & Details",
        text: "Next time you cross a metal bridge over a river or highway, look closely at the steel beams along the sides. Almost every truss bridge is built from rows of connected triangles rather than plain squares. Engineers choose triangles because a triangle is the strongest geometric shape for carrying heavy weight.\n\nIf you push down on the top corner of a hollow square, its sides can lean and collapse sideways. A triangle, however, spreads the pushing force evenly across all three straight sides so it holds its shape. By linking dozens of steel triangles together, builders create sturdy bridges that safely carry buses, trains, and trucks every day.",
        evidenceWords: ["truss", "triangles", "engineers", "collapse", "sturdy"],
        questions: [
          {
            stem: "Why do bridge engineers prefer triangles over plain squares?",
            options: [
              "Triangles spread weight evenly and hold their shape without collapsing",
              "Triangles are lighter and use less steel than any other shape",
              "Squares can only be used on short wooden footbridges"
            ],
            answer: 0,
            explanation: "A triangle spreads pushing force across all three sides, whereas a hollow square can lean and collapse.",
            strategyHint: {
              strategy: "Monitoring Comprehension",
              text: "Compare what happens when you push on a square versus a triangle in the second paragraph.",
              textZh: "策略提示——理解监控：对比第二段中按压正方形和三角形时的不同结果。"
            }
          },
          {
            stem: "What happens if you push down on a hollow square?",
            options: [
              "Its sides can lean and collapse sideways",
              "Its corners lock tightly and spread the weight",
              "Its top beam bends upward toward the middle"
            ],
            answer: 0,
            explanation: "The passage notes that pushing on a hollow square causes its sides to lean and collapse.",
            strategyHint: {
              strategy: "Visualizing",
              text: "Picture pushing on a square made of four drinking straws—notice how easily it tilts sideways.",
              textZh: "策略提示——视觉化想象：想象按压一个由四根吸管拼成的正方形，它会怎样倾斜？"
            }
          },
          {
            stem: "Which heading best fits the second paragraph?",
            options: [
              "How Triangles Stay Strong Under Weight",
              "Why Steel Beams Are Built Over Rivers",
              "Different Vehicles That Cross Highway Bridges"
            ],
            answer: 0,
            explanation: "Paragraph 2 explains why triangles resist collapsing under pushing force.",
            strategyHint: {
              strategy: "Summarizing",
              text: "Think of a short title that sums up the main idea of paragraph 2 only.",
              textZh: "策略提示——总结：想一个能概括第二段核心内容的简短小标题。"
            }
          }
        ]
      }
    ],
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
            options: [
              "They slow down strong typhoon waves and reduce flooding",
              "They absorb all the rainwater before it reaches the shore",
              "They block harsh sea winds from blowing inland"
            ],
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
            options: [
              "Their tangled roots can filter salt and grow in salty water",
              "Their trunks stay completely dry even during high tide",
              "Their leaves store fresh water for nearby coastal animals"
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
            options: ["Cause and Effect", "Chronological Timeline", "Step-by-Step Instructions"],
            answer: 0,
            explanation: "The author explains how mangrove roots cause waves to slow down, resulting in less flooding.",
            strategyHint: {
              strategy: "Summarizing",
              text: "Notice how the sentences connect: is the author telling a timeline, giving steps, or showing how one thing leads to another?",
              textZh: "策略提示——总结：观察句子之间的联系：作者是在讲时间顺序、操作步骤，还是在说明一件事如何导致另一件事？"
            }
          }
        ]
      },
      {
        difficulty: 2,
        title: "How Honeybees Dance to Share Directions",
        skill: "Informational • Sequencing Concepts & Key Details",
        text: "Searching for food across wide fields and hills takes tremendous energy, so honeybees rely on teamwork rather than luck. When a scout honeybee discovers a rich patch of blooming flowers, it drinks a sample of sweet nectar and flies straight back to the colony to share the news. Inside the pitch-dark hive, where teammates cannot see the outside landscape, the scout uses movement and vibration to deliver an accurate map.\n\nFirst, the scout performs a figure-eight routine called the 'waggle dance' across the vertical honeycomb. The angle of the dance compared to straight up shows the exact direction of the flowers in relation to the sun. Next, the length of the waggle tells watching bees how far away the food is—a longer waggle signals a longer flight. Within minutes, dozens of foragers follow those instructions directly to the blossoms.",
        evidenceWords: ["honeybee", "nectar", "hive", "angle", "sun"],
        questions: [
          {
            stem: "What does the length of the bee's waggle dance communicate?",
            options: [
              "How far away the flowers are from the hive",
              "Which direction the flowers are from the sun",
              "How much sweet nectar is left in the blossoms"
            ],
            answer: 0,
            explanation: "The length of the waggle tells other bees the distance to the food.",
            strategyHint: {
              strategy: "Questioning",
              text: "Set a search goal: distinguish between what the dance's 'angle' shows versus what its 'length' shows.",
              textZh: "策略提示——提问：明确查找目标：区分舞蹈的“角度（angle）”和“时长/长度（length）”分别传达了什么信息。"
            }
          },
          {
            stem: "What happens immediately BEFORE the scout bee performs the waggle dance?",
            options: [
              "It finds nectar-rich flowers and flies back to the hive",
              "Watching foragers fly out toward the brightest blossoms",
              "The colony builds a fresh vertical honeycomb"
            ],
            answer: 0,
            explanation: "First, the scout discovers flowers and returns to the hive.",
            strategyHint: {
              strategy: "Summarizing",
              text: "Put the bee's steps in chronological order from discovery to sharing the message.",
              textZh: "策略提示——总结：按时间先后顺序排列侦察蜂从发现花朵到传递信息的步骤。"
            }
          },
          {
            stem: "Why is the sun important to the waggle dance?",
            options: [
              "The bee uses the sun as a reference point to show direction",
              "The sun lights up the inside of the hive so bees can see",
              "Bees use the sun's heat to warm up before flying"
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
        skill: "Informational • Text Features (Diagrams, Keys & Captions)",
        text: "Meteorologists use Doppler radar maps to track approaching rainstorms long before the first drops hit the street. A radar dish sends out invisible radio pulses that bounce off raindrops in the clouds and return to the station. Computers immediately turn those echoes into a colorful map showing where rain is falling and how heavy it is across the region.\n\nTo read the map accurately, viewers rely on two key text features. First, a color key—also called a legend—explains what each shaded band represents: light green patches indicate gentle drizzle, while bright yellow and deep red zones show heavy downpours. Second, by checking the timestamp in the corner across several frames, readers can see both the speed and the direction a storm is moving across Hong Kong.",
        evidenceWords: ["meteorologists", "radar", "drizzle", "downpours", "timestamp"],
        questions: [
          {
            stem: "What text feature helps a reader understand the colors on a radar map?",
            options: ["The color key (legend)", "The corner timestamp", "The radio pulse dish"],
            answer: 0,
            explanation: "The color key or legend explains what each color represents.",
            strategyHint: {
              strategy: "Determining Importance",
              text: "Look for a definition clue (such as dashes) that names the special map tool used to decode colors.",
              textZh: "策略提示——确定重点：寻找文中的解释线索（如破折号），找出用来解读地图颜色的专用工具名称。"
            }
          },
          {
            stem: "What do bright yellow and red zones on the radar map show?",
            options: ["Heavy downpours", "Gentle morning drizzle", "Fast-moving dry winds"],
            answer: 0,
            explanation: "Yellow and red zones indicate heavy downpours.",
            strategyHint: {
              strategy: "Visualizing",
              text: "Picture a color scale from gentle green to intense yellow and red—match the stronger colors to the stronger weather.",
              textZh: "策略提示——视觉化想象：在脑海中想象从柔和绿色到强烈黄红色的色阶，把更强的颜色与更强的天气对应起来。"
            }
          },
          {
            stem: "How can a reader tell which way a storm is traveling?",
            options: [
              "By checking the timestamp in the corner as frames change",
              "By comparing the light green patches to the red zones",
              "By measuring how far the radar dish sits from the clouds"
            ],
            answer: 0,
            explanation: "Checking the timestamp shows how the storm moves over time.",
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
        skill: "Stretch Informational • Technical Cause/Effect & Evidence",
        text: "In the 1990s, Japan's Shinkansen bullet trains were among the fastest passenger trains on Earth, yet their speed created an unexpected acoustic problem. Whenever a blunt-nosed train shot into a narrow mountain tunnel at nearly 300 kilometers per hour, it compressed a dense cushion of air ahead of it. As that pressurized wave burst out the far end of the tunnel, it triggered a deafening sonic boom heard a quarter-mile away, rattling windows in nearby neighborhoods.\n\nChief engineer Eiji Nakatsu was tasked with quieting the trains without slowing them down. Fortunately, Nakatsu was also an avid birdwatcher, and he turned to biomimicry—the practice of solving human design challenges by studying nature. He noticed how a kingfisher dives headfirst from open air into much denser water with barely a ripple, thanks to its long, wedge-shaped beak that parts the water smoothly instead of pushing it forward.\n\nNakatsu's team tested beak-shaped nose cones in wind tunnels and reshaped the train's front end into a fifteen-meter tapered bill. The redesign eliminated the tunnel boom completely. Even more impressively, the smoother airflow meant the new bullet train used fifteen percent less electricity while traveling ten percent faster than earlier models.",
        evidenceWords: ["biomimicry", "sonic", "kingfisher", "tapered", "pressure"],
        questions: [
          {
            stem: "Why was the kingfisher a useful model for solving the bullet train problem?",
            options: [
              "Both the diving bird and the train move rapidly from a lighter medium into a denser space",
              "Both the bird and the train rely on wind tunnels to increase their top speed",
              "The kingfisher's wings helped engineers reduce noise along the sides of the train"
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
              "Wind-tunnel tests showed the tapered nose cone fit through narrow tunnels",
              "Chief engineer Eiji Nakatsu applied observations from birdwatching to engineering"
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
              "Comparison of different Japanese train routes over time",
              "Debate between engineers who favored speed versus quietness"
            ],
            answer: 0,
            explanation: "The passage introduces the sonic boom problem, explains the kingfisher-inspired nose, and reports the results.",
            strategyHint: {
              strategy: "Summarizing",
              text: "Map the three main moves of the paragraph from beginning to middle to end.",
              textZh: "策略提示——总结：梳理这段话开头、中间和结尾的三个逻辑推进步骤。"
            }
          }
        ]
      },
      {
        difficulty: 2,
        title: "Why Deep-Sea Hydrothermal Vents Thrive Without Sunlight",
        skill: "Stretch Informational • Comparing Processes & Scientific Evidence",
        text: "Near Earth's sunlit surface, almost every food web begins with photosynthesis—the process by which green plants and ocean algae capture solar energy to manufacture food. For generations, marine biologists assumed that without sunlight, complex life could scarcely survive. Two miles beneath the ocean waves, however, sunlight never penetrates the crushing, pitch-black water, leaving the abyssal plain icy and dim.\n\nIn 1977, explorers piloting a deep-sea submersible discovered a startling exception along volcanic ridges on the seafloor. Towering mineral chimneys called hydrothermal vents were blasting superheated, sulfur-rich water into the freezing ocean. Rather than barren rock, the area around each chimney teemed with crimson-plumed giant tube worms, pale clams, and translucent shrimp thriving in complete darkness.\n\nInstead of relying on sunlight, specialized bacteria living inside the vents perform chemosynthesis. These microbes convert chemical minerals—especially hydrogen sulfide—from the hot vent plumes into usable nutrients. Tube worms and shrimp either feed directly on the bacteria or shelter them inside their own bodies, proving that chemical energy alone can sustain an entire deep-sea ecosystem.",
        evidenceWords: ["photosynthesis", "penetrates", "hydrothermal", "translucent", "chemosynthesis"],
        questions: [
          {
            stem: "How does chemosynthesis differ from photosynthesis?",
            options: [
              "Chemosynthesis uses chemical minerals from vent water instead of sunlight to create energy",
              "Chemosynthesis occurs only in warm shallow water where algae cannot grow",
              "Photosynthesis depends on volcanic ridges to release nutrients into the sea"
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
              "They form the base of the food web by turning minerals into food",
              "They cool the superheated vent water so clams and shrimp can approach safely",
              "They filter out hydrogen sulfide so tube worms can absorb sunlight"
            ],
            answer: 0,
            explanation: "The passage explains that bacteria produce food that sustains the entire deep-sea ecosystem.",
            strategyHint: {
              strategy: "Determining Importance",
              text: "Identify which organism makes life possible for the tube worms and shrimp in total darkness.",
              textZh: "策略提示——确定重点：找出在完全黑暗的环境中，是哪种生物为管虫和虾提供了生存基础。"
            }
          },
          {
            stem: "Why does the author mention surface photosynthesis in the opening sentence?",
            options: [
              "To establish a familiar rule before highlighting a surprising deep-sea exception",
              "To explain why marine biologists prefer studying sunlit coral reefs",
              "To show that ocean algae can also survive along volcanic ridges"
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
            options: ["The roots", "The green leaves", "The tiny seed"],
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
            options: ["On their leaves", "Through their roots", "Inside the soil"],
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
            options: ["A strong plant", "A tall leaf", "A pile of soil"],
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
        skill: "Foundation • Animal Body Parts & Facts",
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
            options: ["To stay cool in the sun", "To hear leaves falling from trees", "To fan water onto its back"],
            answer: 0,
            explanation: "Flapping its big ears helps the elephant stay cool.",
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
            options: ["Green leaves", "Cool water", "Flat rocks"],
            answer: 0,
            explanation: "The elephant uses its trunk to pick green leaves.",
            strategyHint: {
              strategy: "Determining Importance",
              text: "Focus on the two jobs the trunk does—drinking water and grabbing food from trees.",
              textZh: "策略提示——确定重点：关注象鼻的两个用途——喝水和从高树上摘取食物。"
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
    approachingPassages: [
      {
        difficulty: 1,
        title: "The Helpful Weather Forecast",
        skill: "Approaching Vocabulary • Prefixes, Suffixes & Context Clues",
        text: "Before our class picnic on Saturday, Ms. Lin checked the morning forecast on her tablet. 'The sky looks sunny now, but dark clouds are moving in fast,' she warned us. Because the weather was unpredictable, she reminded every student to pack a lightweight raincoat inside their backpack.\n\nSure enough, heavy rain started falling right after lunch! Instead of getting soaked, we stayed dry and cheerful under the park shelter. Checking the forecast ahead of time turned out to be a very helpful habit.",
        evidenceWords: ["forecast", "unpredictable", "raincoat", "soaked", "helpful"],
        questions: [
          {
            stem: "Using context clues, what does 'soaked' mean in this passage?",
            options: [
              "Completely wet from heavy rain",
              "Chilled by a sudden breeze",
              "Crowded under a park shelter"
            ],
            answer: 0,
            explanation: "The contrast 'Instead of getting soaked, we stayed dry' shows that 'soaked' means very wet.",
            strategyHint: {
              strategy: "Monitoring Comprehension",
              text: "Look at the contrast phrase 'Instead of getting soaked, we stayed dry' to find the opposite word.",
              textZh: "策略提示——理解监控：看对比句“Instead of getting soaked, we stayed dry”，找出它的反义词。"
            }
          },
          {
            stem: "What does the suffix '-ful' mean in the word 'helpful'?",
            options: ["Full of help", "Without any help", "Able to help again"],
            answer: 0,
            explanation: "The suffix '-ful' means 'full of' (helpful = full of help).",
            strategyHint: {
              strategy: "Connecting",
              text: "Think of other '-ful' words you know, like 'careful' or 'thankful', to remember what the ending means.",
              textZh: "策略提示——建立联系：想想你认识的其他以“-ful”结尾的词（如 careful、thankful）。"
            }
          },
          {
            stem: "Which word from the passage is a compound word made of two smaller words?",
            options: ["raincoat (rain + coat)", "cheerful", "morning"],
            answer: 0,
            explanation: "'raincoat' combines two complete words: 'rain' and 'coat'.",
            strategyHint: {
              strategy: "Monitoring Comprehension",
              text: "Split each choice in half and check whether both pieces are real standalone words.",
              textZh: "策略提示——理解监控：把每个选项拆成两半，检查两边是否都是完整的独立单词。"
            }
          }
        ]
      },
      {
        difficulty: 2,
        title: "Rebuilding the Sandcastle",
        skill: "Approaching Vocabulary • Prefix 're-' & Shades of Meaning",
        text: "At low tide, Noah and his sister built a tall sandcastle decorated with smooth seashells. Suddenly, a giant wave rolled higher up the beach than expected and washed the front wall away. Noah frowned for a moment, but then he grabbed his shovel to rebuild the wall even thicker than before.\n\nInstead of just tapping the wet sand lightly, they packed it firmly with their buckets. By sunset, their rebuilt fortress stood strong against the gentle evening waves.",
        evidenceWords: ["rebuild", "giant", "firmly", "fortress", "gentle"],
        questions: [
          {
            stem: "How does the prefix 're-' change the root word 'build' in 'rebuild'?",
            options: ["It means to build again", "It means to build before", "It means to build carefully"],
            answer: 0,
            explanation: "The prefix 're-' means 'again', so 'rebuild' means to build again.",
            strategyHint: {
              strategy: "Connecting",
              text: "Remember what Noah did after the wave washed the wall away—connect that action to the prefix 're-'.",
              textZh: "策略提示——建立联系：想想海浪冲垮城墙后诺亚做了什么，再联系前缀“re-”的意思。"
            }
          },
          {
            stem: "Which word is a STRONGER word for 'castle' used at the end of the passage?",
            options: ["fortress", "sandcastle", "shelter"],
            answer: 0,
            explanation: "A 'fortress' is a strong, heavily protected castle or wall.",
            strategyHint: {
              strategy: "Determining Importance",
              text: "Check the last sentence for a powerful noun that describes their thicker, stronger sandcastle.",
              textZh: "策略提示——确定重点：在最后一句中找出用来形容更坚固沙堡的有力名词。"
            }
          },
          {
            stem: "Which word in paragraph 2 contrasts with the 'giant' wave from paragraph 1?",
            options: ["gentle", "thick", "smooth"],
            answer: 0,
            explanation: "The passage contrasts the giant wave that knocked the wall down with the gentle evening waves.",
            strategyHint: {
              strategy: "Monitoring Comprehension",
              text: "Compare the two waves described in paragraph 1 and paragraph 2.",
              textZh: "策略提示——理解监控：对比第一段和第二段中描写的两种海浪。"
            }
          }
        ]
      }
    ],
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
            options: ["Quiet and calm", "Cool and shaded", "Neat and organized"],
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
            options: [
              "It changes the meaning to 'not familiar'",
              "It changes the meaning to 'familiar again'",
              "It changes the meaning to 'very familiar'"
            ],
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
            options: ["storybook (story + book)", "glossary", "unfamiliar"],
            answer: 0,
            explanation: "'storybook' joins two complete root words: 'story' and 'book'.",
            strategyHint: {
              strategy: "Monitoring Comprehension",
              text: "Test each word by trying to split it down the middle—check whether both halves can stand alone as real words.",
              textZh: "策略提示——理解监控：试着把每个词从中间拆开，检查左右两半是否都能单独成为完整的词。"
            }
          }
        ]
      },
      {
        difficulty: 2,
        title: "From Gentle Breeze to Fierce Gale",
        skill: "Vocabulary • Shades of Meaning & Reference Materials",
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
              text: "Picture how the weather changes halfway up the hike—compare the intensity of the two wind words on a scale from gentle to fierce.",
              textZh: "策略提示——视觉化想象：想象爬到半山腰时天气的变化，把两个表示风的词语按从轻柔到猛烈的程度排一排。"
            }
          },
          {
            stem: "Which word would appear on the SAME dictionary page between the guide words 'gadget' and 'gallery'?",
            options: ["gale", "garden", "gaze"],
            answer: 0,
            explanation: "Alphabetically, g-a-l-e comes after g-a-d-g-e-t and before g-a-l-l-e-r-y.",
            strategyHint: {
              strategy: "Monitoring Comprehension",
              text: "Compare each choice letter by letter in ABC order against both guide words to check if it falls strictly between them.",
              textZh: "策略提示——理解监控：按字母表顺序逐个字母比较选项和两个引导词，看看哪个词正好排在它们中间。"
            }
          },
          {
            stem: "What does 'sheltered' mean in 'sheltered pavilion'?",
            options: [
              "Protected from bad weather or strong wind",
              "Built near the bottom of the hiking trail",
              "Crowded with hikers waiting for the clouds to pass"
            ],
            answer: 0,
            explanation: "Hikers sought a sheltered pavilion to stay protected from the fierce gale.",
            strategyHint: {
              strategy: "Making Inferences",
              text: "Connect the hikers' problem (fierce wind) with what kind of place they would search for on a trail map.",
              textZh: "策略提示——推论：把徒步者遇到的困难（狂风）与他们在地图上想要寻找的场所特点联系起来。"
            }
          }
        ]
      },
      {
        difficulty: 3,
        title: "Multiple-Meaning Word: Current",
        skill: "Vocabulary • Multiple-Meaning Words in Context",
        text: "During our Grade 4 field trip, the science museum displayed a glowing interactive globe showing major ocean currents swirling around every continent. 'A strong current carried warm water northward along the coast,' our museum guide explained as blue and orange arrows drifted across the sphere. We watched how those moving streams shape coastal climates thousands of miles away.\n\nNext, she tapped a tablet and pointed to a second screen showing the current weather forecast for today's harbor ferries. Seeing the exact same word used twice in five minutes reminded our class that strong readers always rely on surrounding context clues to choose the meaning that fits.",
        evidenceWords: ["ocean", "current", "northward", "forecast", "ferries"],
        questions: [
          {
            stem: "In 'A strong current carried warm water northward,' what does 'current' mean?",
            options: [
              "A steady flow of moving water",
              "Happening at the present time",
              "A glowing path on a museum screen"
            ],
            answer: 0,
            explanation: "Words like 'ocean' and 'carried warm water' show that 'current' means a flow of water.",
            strategyHint: {
              strategy: "Monitoring Comprehension",
              text: "Re-read the words surrounding 'current' in that sentence—notice which meaning makes sense with moving ocean water.",
              textZh: "策略提示——理解监控：重读那句话里“current”前后的词语，判断哪个意思符合流动海水的语境。"
            }
          },
          {
            stem: "In 'the current weather forecast for today,' what does 'current' mean?",
            options: [
              "Happening at the present time",
              "A warm stream moving along the coast",
              "A signal sent from a harbor ferry"
            ],
            answer: 0,
            explanation: "Pairing 'current' with 'for today' means happening right now.",
            strategyHint: {
              strategy: "Connecting",
              text: "Notice the time clue in the same phrase and test each definition to see which fits a forecast for today.",
              textZh: "策略提示——建立联系：留意同一短语中的时间线索，把每个解释代入句子中测试哪个最贴合今天的预报。"
            }
          },
          {
            stem: "What helps a reader pick the right meaning of a multiple-meaning word?",
            options: [
              "Checking the context clues in the surrounding sentence",
              "Choosing the meaning that appears first in a dictionary",
              "Picking the definition that relates most closely to science"
            ],
            answer: 0,
            explanation: "Context clues in the sentence show which meaning fits.",
            strategyHint: {
              strategy: "Determining Importance",
              text: "Reflect on the strategy you just used twice: what is the most reliable way to choose between two meanings of the same word?",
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
        skill: "Stretch Vocabulary • Classical Roots, Shades of Meaning & Reference",
        text: "When astronomers examine distant galaxies and nebulae, they rely on precision instruments whose technical names quietly reveal their functions. Rather than memorizing every scientific term from scratch, skilled readers break long words into classical Greek and Latin building blocks. A telescope, for example, combines the Greek roots 'tele' (far) and 'scop' (look or see), literally describing a tool for seeing across vast distances.\n\nIn the same way, a chronometer pairs 'chron' (time) with 'meter' (measure) to name a clock accurate enough for navigating across open oceans or tracking orbital launches. Knowing just a handful of recurring roots lets readers decode brand-new compound inventions—even ones they have never encountered in a textbook before.\n\nWord choice also signals how deeply a scientist works. While an amateur stargazer might merely glance at a star chart for a few seconds, an astrophysicist scrutinizes faint spectral lines for hours, verifying tiny shifts in wavelength. Whenever an unfamiliar term appears in a research journal, checking a dictionary entry provides its pronunciation, exact definition, and classical etymology.",
        evidenceWords: ["astronomers", "telescope", "chronometer", "scrutinizes", "wavelength"],
        questions: [
          {
            stem: "Based on the Greek roots in the passage, what would a 'chronoscope' most likely be used for?",
            options: [
              "Observing or viewing very brief intervals of time",
              "Measuring the distance to faraway stars",
              "Recording faint light shifts across galaxies"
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
              "'Scrutinizes' means looking through a telescope, whereas 'glance' means using a chart",
              "'Scrutinizes' means guessing quickly, whereas 'glance' means verifying data"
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
            options: ["A dictionary entry", "A textbook glossary", "A thesaurus entry"],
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
        skill: "Stretch Vocabulary • Nuance, Connotation & Context Clues",
        text: "Two reporters can witness the exact same town-hall meeting and leave readers with completely opposite impressions simply by choosing different verbs. Saying that a city planner 'proposed' a new protected bike lane sounds calm, neutral, and thoughtful. Saying instead that she 'demanded' one suggests impatience, urgency, or heated conflict—even if the spoken words were identical.\n\nAdjectives carry the same invisible power through connotation—the emotional feeling or attitude a word suggests beyond its literal dictionary definition. Describing a century-old stone market as 'preserved' invites readers to admire its craftsmanship and history. Calling that exact same structure 'outdated,' however, nudges the audience toward believing it has outlived its usefulness and ought to be replaced.\n\nCritical readers learn to pause whenever a headline or opinion essay feels unusually dramatic. By asking whether a writer picked a neutral term or an emotionally loaded substitute, students can separate verifiable facts from subtle persuasion.",
        evidenceWords: ["proposed", "demanded", "preserved", "connotation", "outdated"],
        questions: [
          {
            stem: "Based on context clues, what does 'connotation' mean?",
            options: [
              "The emotional feeling or attitude a word suggests beyond its literal definition",
              "The exact technical meaning found first in a dictionary",
              "The way a reporter summarizes spoken quotes from a meeting"
            ],
            answer: 0,
            explanation: "The passage contrasts positive feelings ('preserved') with negative nudges ('outdated').",
            strategyHint: {
              strategy: "Monitoring Comprehension",
              text: "Look at the two examples paired around 'connotation'—how do 'preserved' and 'outdated' affect a reader's feelings?",
              textZh: "策略提示——理解监控：看看围绕“connotation”的两个例子——“preserved”和“outdated”分别如何影响读者的感受？"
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
              "To emphasize the historic craftsmanship of the stone market",
              "To report the age of the building in a neutral way"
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
            options: ["Kind and happy to share", "Careful with her backpack", "Hungry after class"],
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
            options: ["backpack (back + pack)", "apple", "generous"],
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
            options: ["He forgot his snack at home", "He already ate his apples", "He left his bag in the hallway"],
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
    approachingPassages: [
      {
        difficulty: 1,
        title: "Why School Gardens Are Great Classrooms",
        skill: "Approaching Informational • Main Idea & Supporting Details",
        text: "A school garden is much more than a pretty patch of green outside the playground. When students plant seeds and care for growing vegetables, they practice real science every week. Measuring how tall bean sprouts grow each morning even turns math class into a hands-on adventure.\n\nGardens also teach teamwork and healthy eating. Classes take turns watering the soil, pulling weeds, and sharing fresh cherry tomatoes at lunch. Every primary school should try starting a small garden box.",
        evidenceWords: ["garden", "science", "measuring", "teamwork", "healthy"],
        questions: [
          {
            stem: "What is the main idea of this passage?",
            options: [
              "School gardens help students learn science, math, teamwork, and healthy habits",
              "Bean sprouts grow taller when students measure them every morning",
              "School gardens are mainly used to make playgrounds look greener"
            ],
            answer: 0,
            explanation: "Both paragraphs explain the many learning and health benefits of a school garden.",
            strategyHint: {
              strategy: "Summarizing",
              text: "Pick the big umbrella sentence that covers both paragraphs instead of just one small detail.",
              textZh: "策略提示——总结：选一个能概括两段内容的大主旨，而不是只讲一个小细节。"
            }
          },
          {
            stem: "What is the author's main purpose for writing this passage?",
            options: [
              "To persuade schools to start a garden",
              "To explain step-by-step how to plant bean seeds",
              "To compare school lunches with home-packed snacks"
            ],
            answer: 0,
            explanation: "Listing benefits and ending with 'Every primary school should try...' shows persuasive purpose.",
            strategyHint: {
              strategy: "Determining Importance",
              text: "Look at the opinion word 'should' in the last sentence to spot what the author wants readers to do.",
              textZh: "策略提示——确定重点：留意最后一句中的观点词“should”，判断作者想说服读者做什么。"
            }
          },
          {
            stem: "Which detail shows how a garden connects to math class?",
            options: [
              "Measuring how tall bean sprouts grow each morning",
              "Taking turns watering the soil each week",
              "Sharing fresh cherry tomatoes at lunch"
            ],
            answer: 0,
            explanation: "Paragraph 1 says measuring bean sprouts turns math into a hands-on adventure.",
            strategyHint: {
              strategy: "Questioning",
              text: "Scan paragraph 1 for the word 'math' and read the action described right next to it.",
              textZh: "策略提示——提问：在第一段找到“math”这个词，读一读紧挨着它的活动。"
            }
          }
        ]
      },
      {
        difficulty: 2,
        title: "How Guide Dogs Help People Travel Safely",
        skill: "Approaching Informational • Main Idea & Key Details",
        text: "Guide dogs are specially trained helpers that assist people who are blind or have low vision. From the time they are young puppies, these smart dogs learn to stay calm in noisy streets, busy train stations, and crowded sidewalks. They wear a sturdy harness with a handle so their partner can feel every turn and stop.\n\nWhen approaching a street corner, a guide dog stops neatly at the curb and waits for a safe signal to cross. The dog also watches for low tree branches, puddles, or bicycles blocking the path and steers around them. Thanks to this careful teamwork, guide dogs help their partners travel with confidence.",
        evidenceWords: ["trained", "harness", "curb", "steers", "confidence"],
        questions: [
          {
            stem: "What is this passage mostly about?",
            options: [
              "How trained guide dogs help their partners navigate streets safely",
              "Why puppies need quiet places to practice walking",
              "How crowded sidewalks and train stations are designed"
            ],
            answer: 0,
            explanation: "Every sentence explains the training and teamwork guide dogs use to keep partners safe.",
            strategyHint: {
              strategy: "Summarizing",
              text: "Combine the title with the key actions in both paragraphs to state the main idea.",
              textZh: "策略提示——总结：把标题和两段中的关键行动结合起来，概括中心思想。"
            }
          },
          {
            stem: "What does a guide dog do when it reaches a street corner?",
            options: [
              "It stops at the curb and waits for a safe signal to cross",
              "It listens for bicycles before pulling forward quickly",
              "It leads its partner around the block to avoid traffic"
            ],
            answer: 0,
            explanation: "Paragraph 2 explains that the dog stops neatly at the curb and waits.",
            strategyHint: {
              strategy: "Questioning",
              text: "Ask 'What happens at a street corner?' and check the opening sentence of paragraph 2.",
              textZh: "策略提示——提问：问问自己“到了街角导盲犬会怎么做？”，查看第二段第一句。"
            }
          },
          {
            stem: "Why is the sturdy harness helpful to the dog's partner?",
            options: [
              "It lets the partner feel when the dog turns or stops",
              "It helps the dog stay calm in noisy train stations",
              "It signals to bicycles that the dog is crossing the road"
            ],
            answer: 0,
            explanation: "Paragraph 1 says the harness handle lets the partner feel every turn and stop.",
            strategyHint: {
              strategy: "Determining Importance",
              text: "Look for the word 'harness' in paragraph 1 and read the reason right after 'so'.",
              textZh: "策略提示——确定重点：在第一段找到“harness”，读一读“so”后面的原因。"
            }
          }
        ]
      }
    ],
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
            options: [
              "To persuade schools to plant rooftop gardens",
              "To explain how air-conditioning cools tall buildings",
              "To describe which herbs grow best in summer sunshine"
            ],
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
            options: [
              "Rooftop gardens cool buildings, help wildlife, and provide fresh food",
              "Concrete rooftops absorb summer sunshine throughout the day",
              "City schools should grow more vegetables for their cafeterias"
            ],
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
            options: [
              "They are wasted heat-trapping spaces that can be put to better use",
              "They are necessary for keeping city buildings sturdy",
              "They are too high above traffic for plants to survive"
            ],
            answer: 0,
            explanation: "The author contrasts heat-trapping gray concrete with thriving green gardens.",
            strategyHint: {
              strategy: "Making Inferences",
              text: "Look at the descriptive words the author chooses for concrete roofs versus gardens to infer how the author feels about them.",
              textZh: "策略提示——推论：对比作者描写水泥屋顶和屋顶花园时用的形容词，推断作者对它们的看法。"
            }
          }
        ]
      },
      {
        difficulty: 2,
        title: "How Sea Otters Stay Together While Sleeping",
        skill: "Informational • Main Idea & Supporting Details",
        text: "Sleeping in the open ocean is tricky because rolling waves and shifting tides can easily carry floating animals miles apart before morning. Unlike seals that haul out onto rocky beaches, sea otters spend almost their entire lives in the chilly coastal waters of the Pacific. To stay safe and keep their family group close, sea otters rely on two clever nighttime habits.\n\nFirst, before drifting off to sleep, an otter wraps itself in long, ribbon-like strands of giant kelp as if tucking into a leafy blanket. Because kelp is anchored to the rocky seabed, it holds the sleeping otter gently in place. Second, sea otters often hold paws with a partner while floating on their backs, forming a cozy raft that keeps the group together overnight.",
        evidenceWords: ["otters", "kelp", "blanket", "paws", "floating"],
        questions: [
          {
            stem: "What is the main idea of this paragraph?",
            options: [
              "Sea otters use clever habits to stay together while sleeping",
              "Giant kelp grows tightly anchored to the rocky ocean floor",
              "Sea otters live in colder Pacific waters than most seals"
            ],
            answer: 0,
            explanation: "Every sentence explains how otters keep from drifting apart while asleep.",
            strategyHint: {
              strategy: "Summarizing",
              text: "Ask: what single big topic do both the kelp habit and the paw-holding habit work together to explain?",
              textZh: "策略提示——总结：问问自己：裹海带和牵手这两个习惯，共同说明了什么核心主题？"
            }
          },
          {
            stem: "Why do sea otters wrap themselves in kelp?",
            options: [
              "To keep from drifting away in rolling waves and tides",
              "To stay warm in the chilly coastal waters overnight",
              "To stay hidden from predators swimming near the seabed"
            ],
            answer: 0,
            explanation: "Wrapping in kelp anchors the otters so waves do not carry them apart.",
            strategyHint: {
              strategy: "Questioning",
              text: "Ask 'What problem does wrapping in kelp solve?' and trace the signal word 'so' in that sentence.",
              textZh: "策略提示——提问：问问自己“裹海带解决了什么问题？”，顺着句中的“so”寻找原因和目的。"
            }
          },
          {
            stem: "Which detail supports the idea that otters work as a team?",
            options: [
              "They hold paws with a partner while floating on their backs",
              "They spend almost their entire lives in coastal Pacific waters",
              "They wrap themselves in long strands of giant kelp"
            ],
            answer: 0,
            explanation: "Holding paws with a partner shows cooperative teamwork.",
            strategyHint: {
              strategy: "Determining Importance",
              text: "Match the word 'team' to the specific detail where two otters help each other stay connected.",
              textZh: "策略提示——确定重点：把“团队合作（team）”与文中两只海獭互相帮助保持联系的具体细节对应起来。"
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
              "To show that city skylines depend on empty-office lights for safety",
              "To argue that tourism revenue should be weighed equally with conservation"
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
              "Migrating songbirds need brighter star patterns to navigate coastal cities",
              "Commercial buildings should turn off all interior lights throughout the year"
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
              "Turning off lights reduces bird collisions by up to eighty percent",
              "Peak migration lasts only a few weeks each spring and autumn"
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
      },
      {
        difficulty: 2,
        title: "The Hidden Value of Urban 'Pocket Forests'",
        skill: "Stretch Informational • Main Idea, Evidence & Author's Craft",
        text: "Most people assume a thriving forest requires hundreds of acres of untouched wilderness far outside city limits. Yet Japanese botanist Akira Miyawaki challenged that assumption by demonstrating that a dense 'pocket forest'—sometimes no larger than a single tennis court—can grow ten times faster and thirty times denser than a conventional planted city park.\n\nThe secret lies in mimicking how wild woodland regenerates naturally. Instead of spacing ornamental trees far apart across clipped grass, planters prepare deep, nutrient-rich soil and pack dozens of native saplings tightly together. Crowded side by side, the young trees compete upward for sunlight while their overlapping leaves shield the ground from harsh evaporation, locking in moisture during dry spells.\n\nWithin just two or three decades, these miniature ecosystems become largely self-sustaining, requiring no chemical fertilizers or constant mowing. City neighborhoods that replace even small strips of concrete or bare lawn with pocket forests enjoy cooler summer blocks, cleaner air, and up to thirty times more biodiversity for native birds and pollinators.",
        evidenceWords: ["botanist", "conventional", "saplings", "evaporation", "biodiversity"],
        questions: [
          {
            stem: "What is the main idea of this passage?",
            options: [
              "Compact, densely planted native 'pocket forests' grow quickly and deliver major urban benefits",
              "Traditional city parks require too much mowing and chemical fertilizer",
              "Native saplings grow faster when spaced widely across open lawns"
            ],
            answer: 0,
            explanation: "Every sentence explains how small, tightly planted native forests grow rapidly and enrich city environments.",
            strategyHint: {
              strategy: "Summarizing",
              text: "Identify the big idea that connects Miyawaki's planting method with the cooling and biodiversity results.",
              textZh: "策略提示——总结：找出能把宫胁造林法、降温效果和生物多样性串联起来的中心思想。"
            }
          },
          {
            stem: "Why does planting saplings tightly together actually speed up their growth?",
            options: [
              "They compete upward for sunlight while shading the soil to keep moisture in",
              "Their roots connect to nearby concrete strips to absorb rainwater",
              "Close spacing prevents birds and pollinators from disturbing young leaves"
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
              "To suggest replacing neighborhood sports courts with native woodland",
              "To prove that pocket forests are larger than most city parks"
            ],
            answer: 0,
            explanation: "A familiar everyday size reference makes the concept of a miniature forest immediately clear.",
            strategyHint: {
              strategy: "Visualizing",
              text: "Picture a tennis court in your mind—why does that familiar comparison work better than just giving square meters?",
              textZh: "策略提示——视觉化想象：在脑海中想象一个网球场的大小——为什么用这个熟悉的对比比直接写平方米更直观？"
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
            options: [
              "How and when to brush your teeth",
              "What to eat for breakfast every morning",
              "Why bedtime routines help you sleep"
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
            options: ["Two times (morning and night)", "One time before bed", "Three times after every meal"],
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
            options: ["Two minutes", "Five minutes", "Ten minutes"],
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
   3. KID'S DICTIONARY (LIVE DICTIONARY API + OFFLINE CACHE + COMPOUND SPLITTER)
   ===================================================================== */
const CHILDRENS_DICTIONARY = {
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
  microscopic: { pos: "adjective", def: "So tiny that it can only be seen clearly with a microscope or magnifying lens." },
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
  current: { pos: "noun", def: "A steady, continuous flow of water or air moving in one direction." },
  concrete: { pos: "noun", def: "A hard, strong building material made from cement, sand, gravel, and water." },
  kelp: { pos: "noun", def: "Large brown seaweed that grows in underwater ocean forests." },
  generous: { pos: "adjective", def: "Kind and happy to share what you have with others." },
  giant: { pos: "adjective", def: "Extremely large in size." },
  trunk: { pos: "noun", def: "An elephant's long, flexible nose used for breathing, drinking, and grabbing food." },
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
  biodiversity: { pos: "noun", def: "The rich variety of different plants, animals, and living things in one habitat.", prefix: { part: "bio-", meaning: "life or living things" }, roots: [{ part: "divers", meaning: "different or varied" }], suffix: { part: "-ity", meaning: "state or quality of" } }
};

const LIVE_DICT_CACHE = {};

const COMMON_ROOT_WORDS = {
  promise: "to give your word to do something", grip: "to hold tightly", scan: "to look across carefully", refuse: "to say no or decline",
  story: "a tale or account of events", book: "written pages bound together", sun: "the star that lights and warms Earth", light: "brightness that lets you see",
  rain: "water falling from clouds", drop: "a tiny round bit of liquid", bow: "a curved arc", back: "the rear side", pack: "a bag or bundle",
  side: "the edge next to something", walk: "to move on foot", cross: "to go from one side to the other", foot: "the bottom part of a leg",
  print: "a mark pressed onto a surface", water: "clear liquid needed by living things", fall: "to drop downward", snow: "soft white frozen flakes",
  storm: "strong wind and heavy rain or snow", sand: "tiny grains of rock on a beach", box: "a square container", guide: "to show the way",
  roof: "the top cover of a building", top: "the highest part", play: "to have fun or take part in a game", ground: "the solid surface of the earth",
  note: "a short written message", mark: "a sign or symbol", class: "a group of students learning together", room: "an enclosed space inside a building"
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

  const prefixes = [
    { p: "photo", m: "light" }, { p: "hydro", m: "water" }, { p: "micro", m: "very small" },
    { p: "chron", m: "time" }, { p: "trans", m: "across or through" }, { p: "inter", m: "between or among" },
    { p: "tele", m: "far away" }, { p: "auto", m: "self" }, { p: "anti", m: "against" },
    { p: "bio", m: "life or living things" }, { p: "geo", m: "earth" }, { p: "pre", m: "before" },
    { p: "dis", m: "not or apart" }, { p: "mis", m: "wrongly" }, { p: "non", m: "not" },
    { p: "sub", m: "under or below" }, { p: "un", m: "not or opposite of" }, { p: "re", m: "again or back" }
  ];
  const suffixes = [
    { s: "meter", m: "instrument that measures" }, { s: "scope", m: "instrument for seeing" },
    { s: "logy", m: "the study of" }, { s: "ation", m: "the act or process of" },
    { s: "tion", m: "the act or process of" }, { s: "sion", m: "the act or process of" },
    { s: "ment", m: "result or action of" }, { s: "ness", m: "state of being" },
    { s: "less", m: "without" }, { s: "able", m: "able to be" }, { s: "ible", m: "able to be" },
    { s: "ing", m: "action happening now" }, { s: "ful", m: "full of" },
    { s: "ist", m: "a person who specializes in" }, { s: "est", m: "the most" },
    { s: "ous", m: "full of or having" }, { s: "ed", m: "action in the past" },
    { s: "ly", m: "in a certain way" }, { s: "er", m: "more / a person who" },
    { s: "ry", m: "practice or state of" }, { s: "s", m: "more than one (plural)" }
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

  let displayRoot = dictMatch ? dictMatch.key : working;
  if (!dictMatch && foundSuffix) {
    if (CHILDRENS_DICTIONARY[working + "e"]) displayRoot = working + "e";
    else if (working.length >= 3 && working[working.length - 1] === working[working.length - 2]) {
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
    const baseMeaning =
      (dictMatch && dictMatch.entry.def) ||
      COMMON_ROOT_WORDS[displayRoot] ||
      "core base/root word";
    roots = [{ part: displayRoot, meaning: baseMeaning }];
  }

  if (dictMatch) {
    return {
      word: clean,
      verified: true,
      pendingLive: false,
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
    pos: "word",
    def: "Looking up dictionary definition...",
    prefix: foundPrefix,
    roots,
    suffix: foundSuffix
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
        let bestPos = "word";
        let bestDef = "";
        let fallbackPos = "word";
        let fallbackDef = "";

        for (const meaning of data[0].meanings) {
          const defs = Array.isArray(meaning.definitions) ? meaning.definitions : [];
          for (const d of defs) {
            const text = (d.definition || "").trim();
            if (!text) continue;
            if (!fallbackDef) {
              fallbackDef = text;
              fallbackPos = meaning.partOfSpeech || "word";
            }
            const wordCount = text.split(/\s+/).length;
            const isWeakSynonym = wordCount < 4 || /^(see|alternative|plural of|synonym)/i.test(text);
            if (!isWeakSynonym) {
              bestDef = text;
              bestPos = meaning.partOfSpeech || "word";
              break;
            }
          }
          if (bestDef) break;
        }

        if (bestDef || fallbackDef) {
          LIVE_DICT_CACHE[cand] = {
            pos: bestDef ? bestPos : fallbackPos,
            def: bestDef || fallbackDef
          };
          return true;
        }
      }
    } catch (e) {}
  }
  return false;
}

function renderDictionaryCard(info) {
  const box = document.getElementById("dict-result-box");
  if (!box || !info) return;

  const isCompound = info.roots && info.roots.length > 1;
  const rootLabel = isCompound ? `ROOT WORDS (${info.roots.length})` : "ROOT WORD";
  const rootContent = info.roots
    .map(
      (r, idx) => `
      <div style="${isCompound ? "padding:3px 6px; background:#ffffff; border-radius:6px; border:1px solid var(--border);" : ""}">
        <div style="font-weight:700; color:#334155; font-size:0.86rem;">${isCompound ? `Root ${idx + 1}: ` : ""}${r.part}</div>
        <div style="font-size:0.76rem; color:var(--muted); line-height:1.35;">${r.meaning}</div>
      </div>`
    )
    .join("");

  const badgeText = info.verified
    ? "Verified dictionary entry"
    : info.pendingLive
    ? "Searching dictionary..."
    : "Word-part breakdown";

  box.innerHTML = `
    <div style="border:1.5px solid var(--border); border-radius:14px; padding:14px; background:#ffffff;">
      <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap; margin-bottom:4px;">
        <strong style="font-size:1.35rem; color:#0f172a;">${info.word}</strong>
        <span class="pill blue" style="font-size:0.76rem; padding:4px 10px;">${info.pos}</span>
        <span class="pill ${info.verified ? "green" : "amber"}" style="font-size:0.74rem; padding:4px 10px;">${badgeText}</span>
      </div>

      <div class="dict-def-box">
        <div class="dict-def-label">📖 Kid's Dictionary Definition</div>
        <p class="dict-def-text">${info.def}</p>
      </div>

      <div class="morpheme-section-label">🧩 Word Parts (Prefix • Root • Suffix)</div>
      <div class="morpheme-grid">
        <div class="morpheme-tile">
          <div style="font-size:0.68rem; font-weight:700; color:var(--muted);">PREFIX</div>
          <div style="font-weight:700; color:#334155; font-size:0.86rem; margin-top:2px;">${info.prefix ? info.prefix.part : "None"}</div>
          <div style="font-size:0.76rem; color:var(--muted); line-height:1.35;">${info.prefix ? info.prefix.meaning : "No prefix"}</div>
        </div>

        <div class="morpheme-tile">
          <div style="font-size:0.68rem; font-weight:700; color:var(--muted);">${rootLabel}</div>
          <div class="root-parts-stack">${rootContent}</div>
        </div>

        <div class="morpheme-tile">
          <div style="font-size:0.68rem; font-weight:700; color:var(--muted);">SUFFIX</div>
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
    box.innerHTML = `<p style="color:var(--muted); font-size:0.88rem;">Tap any word in the passage to inspect its parts.</p>`;
    return;
  }

  renderDictionaryCard(info);

  if (info.pendingLive) {
    const foundLive = await fetchLiveDictionaryDefinition(info.word);
    const updated = analyzeWordMorphemes(info.word);
    if (updated) {
      if (!foundLive) {
        updated.pendingLive = false;
        updated.def = `A form of the base word "${updated.roots[0].part}" (offline mode — connect to Wi-Fi for full dictionary lookup).`;
      }
      renderDictionaryCard(updated);
    }
  }
}
