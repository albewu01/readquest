// ... existing code ...
const LIVE_DICT_CACHE = {};
const LIVE_MORPHEME_CACHE = {};

const CONTEXT_STOP_WORDS = new Set([
  "the", "and", "for", "that", "this", "with", "from", "have", "has", "had",
  "was", "were", "are", "is", "be", "been", "being", "you", "your", "she",
  "her", "his", "him", "they", "them", "their", "our", "but", "not", "into",
  "over", "under", "about", "after", "before", "when", "then", "than", "also",
  "very", "just", "some", "more", "most", "such", "what", "which", "who",
  "does", "did", "doing", "done", "will", "would", "could", "should", "can"
]);

function extractContextKeywords(sentence, targetWord) {
  if (!sentence) return [];
  const target = (targetWord || "").toLowerCase();
  return [...new Set(
    String(sentence)
      .toLowerCase()
      .replace(/[^a-z\s]/g, " ")
      .split(/\s+/)
      .filter((w) => w.length >= 3 && w !== target && !CONTEXT_STOP_WORDS.has(w))
  )];
}

function guessContextPos(sentence, targetWord) {
  if (!sentence || !targetWord) return null;
  const tokens = String(sentence).toLowerCase().replace(/[^a-z\s'-]/g, " ").split(/\s+/).filter(Boolean);
  const idx = tokens.findIndex((t) => t === targetWord.toLowerCase() || t.startsWith(targetWord.toLowerCase()));
  if (idx <= 0) return null;
  const prev = tokens[idx - 1];
  const next = tokens[idx + 1] || "";

  if (["to", "will", "would", "can", "could", "should", "must", "did", "does", "do"].includes(prev)) return "verb";
  if (["a", "an", "the", "this", "that", "these", "those", "my", "your", "his", "her", "our", "their", "some", "many"].includes(prev)) {
    if (["is", "was", "are", "were", "and", "or", "in", "on", "of", "to", "for", "with", ""].includes(next)) {
      return "noun";
    }
    return "adjective";
  }
  if (["very", "so", "too", "quite", "really", "is", "was", "are", "were", "feels", "felt", "looks", "looked", "seems"].includes(prev)) {
    return "adjective";
  }
  return null;
}

function findSentenceInActivePassage(word) {
  if (typeof state === "undefined" || !state.activeQuest || !state.activeQuest.passage || !state.activeQuest.passage.text) {
    return "";
  }
  const sentences = state.activeQuest.passage.text.match(/[^.!?]+[.!?]+/g) || [state.activeQuest.passage.text];
  const regex = new RegExp(`\\b${String(word).replace(/[^a-z]/gi, "")}\\b`, "i");
  const found = sentences.find((s) => regex.test(s));
  return found ? found.trim() : "";
}
// ... existing code ...
async function fetchLiveDictionaryDefinition(cleanWord, contextSentence = "") {
  const candidates = generateBaseCandidates(cleanWord);
  const resolvedContext = contextSentence || findSentenceInActivePassage(cleanWord);
  const contextKeywords = extractContextKeywords(resolvedContext, cleanWord);
  const guessedPos = guessContextPos(resolvedContext, cleanWord);

  for (const cand of candidates) {
    const cacheKey = resolvedContext ? `${cand}::${contextKeywords.slice(0, 4).join("_")}` : cand;
    if (LIVE_DICT_CACHE[cacheKey]) return cacheKey;
    if (CHILDRENS_DICTIONARY[cand]) return cand;

    try {
      const res = await fetch(`https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(cand)}`);
      if (!res.ok) continue;
      const data = await res.json();
      if (Array.isArray(data) && data[0] && Array.isArray(data[0].meanings)) {
        let bestChoice = null;
        let bestScore = -999;

        for (const meaning of data[0].meanings) {
          const pos = (meaning.partOfSpeech || "word").toLowerCase();
          const meaningSyns = Array.isArray(meaning.synonyms) ? meaning.synonyms : [];
          const defs = Array.isArray(meaning.definitions) ? meaning.definitions : [];

          for (let dIdx = 0; dIdx < defs.length; dIdx++) {
            const d = defs[dIdx];
            const cleanDef = (d.definition || "").trim();
            if (!cleanDef || /^(see|alternative|plural of|synonym)/i.test(cleanDef)) continue;

            const defSyns = Array.isArray(d.synonyms) ? d.synonyms : [];
            const mergedSyns = [...new Set([...defSyns, ...meaningSyns])]
              .map((s) => String(s || "").trim().toLowerCase())
              .filter((s) => s && s !== cand && /^[a-z -]{2,20}$/.test(s))
              .slice(0, 5);

            // Score this definition against the surrounding sentence
            let score = 0;
            if (dIdx === 0) score += 2; // Slight preference for primary sense on ties
            if (guessedPos && pos === guessedPos) score += 5;

            const defBag = `${cleanDef} ${d.example || ""} ${mergedSyns.join(" ")}`.toLowerCase();
            for (const kw of contextKeywords) {
              if (kw.length >= 4 && defBag.includes(kw)) score += 6;
              else if (defBag.includes(` ${kw} `)) score += 4;
            }

            // Penalize archaic / obscure wording
            if (/\b(archaic|obsolete|rare|dialect|dated|historical|heraldry)\b/i.test(cleanDef)) score -= 12;

            if (score > bestScore) {
              bestScore = score;
              bestChoice = {
                pos,
                def: cleanDef,
                synonyms: mergedSyns,
                contextMatched: bestScore >= 6
              };
            }
          }
        }
        if (bestChoice) {
          LIVE_DICT_CACHE[cacheKey] = bestChoice;
          if (!LIVE_DICT_CACHE[cand]) LIVE_DICT_CACHE[cand] = bestChoice;
          return cacheKey;
        }
      }
    } catch (e) {}
  }
  return null;
}
// ... existing code ...
async function lookupDictionaryWord(rawWord, contextSentence = "") {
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
    const [cacheKey] = await Promise.all([
      fetchLiveDictionaryDefinition(info.word, contextSentence),
      fetchWiktionaryMorphemes(info.word)
    ]);
    const updated = analyzeWordMorphemes(info.word);
    if (updated) {
      if (cacheKey && LIVE_DICT_CACHE[cacheKey]) {
        updated.def = LIVE_DICT_CACHE[cacheKey].def;
        updated.pos = LIVE_DICT_CACHE[cacheKey].pos;
        updated.synonyms = LIVE_DICT_CACHE[cacheKey].synonyms || [];
        updated.pendingLive = false;
      } else if (updated.pendingLive) {
        updated.pendingLive = false;
        updated.def = `A form of the base word "${updated.roots[0].part}" (connect to Wi-Fi for full dictionary lookup).`;
      }
      renderDictionaryCard(updated);
    }
  }
}
