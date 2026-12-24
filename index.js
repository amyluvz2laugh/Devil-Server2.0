const express = require('express');
const cors = require('cors');
const app = express();

// CORS first
app.use(cors({
  origin: '*',
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'x-requested-with'],
  credentials: false
}));

// Preflight handler
app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Content-Type, Authorization, x-requested-with');
  if (req.method === 'OPTIONS') {
    return res.sendStatus(200);
  }
  next();
});

app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));

// Wix API configuration
const WIX_API_KEY = process.env.WIX_API_KEY;
const WIX_ACCOUNT_ID = process.env.WIX_ACCOUNT_ID;
const WIX_SITE_ID = process.env.WIX_SITE_ID;

// Model configuration
const MUSE_MODEL      = "x-ai/grok-4.20-multi-agent"; // chaste model / world building okay / continuity A1
const LLAMA_MODEL     = "meta-llama/llama-4-scout"; // backup chaste model - might swap / world building okay / continuity A1
const GROK_MODEL      = "x-ai/grok-4.6"; // Feral model / gritty and unhinged / spice safe
const GROKCHAIN_MODEL      = "x-ai/grok-4.7"; // Feral model backup / gritty and unhinged / spice safe
const GEMINI_MODEL = "x-ai/grok-4.20-multi-agent"; // Tension model / world safe / continuity safe/ some spice 
const ARGON_MODEL = "google/gemini-4-neon"; // Tension backup model / world safe / continuity safe
const AION_MODEL = "aion-labs/aion-3.5"; // Obsession model /  spice safe / worldbuilding and continuity safe
const DEEPSV4_MODEL = "deepseek/deepseek-v4.1-flash-1017"; // Backup Obsession model / gritty and unhinged / spice safe
const GOOGLE_MODEL = "google/gemini-4-carbon";  // Surrender model / spice okay / filthy
const COMMAND_R_MODEL = "google/gemini-3.8-flash"; // Surrender model fallback / spice okay / filthy

// Beat Forge gets its own model, separate from Devil. Override in Railway Variables with BEATS_MODEL.
const BEATS_MODEL = process.env.BEATS_MODEL || 'x-ai/grok-4.20-multi-agent'; 
const BEATS_FALLBACK = 'openai/gpt-5.1';
const BEATS_CHAIN = [BEATS_MODEL, BEATS_FALLBACK];

// Heat 3+ (Burn / Inferno) goes to its own chain.
const BEATS_SPICE_THRESHOLD = 3;
const BEATS_SPICE_MODEL = process.env.BEATS_SPICE_MODEL || 'x-ai/grok-4.5';   // swap in your real slug
const BEATS_SPICE_FALLBACK = 'mistralai/mistral-large-4-0';    // swap in your real slug
const BEATS_SPICE_CHAIN = [BEATS_SPICE_MODEL, BEATS_SPICE_FALLBACK];

// Character Chat gets its own model. Override in Railway Variables with CHAT_MODEL.
const CHAT_MODEL = process.env.CHAT_MODEL || 'deepseek/deepseek-v3.2';
const CHAT_FALLBACK = 'deepseek/deepseek-v3.1-terminus';
const CHAT_CHAIN = [CHAT_MODEL, CHAT_FALLBACK];

// Author Chat (planning / worldbuilding): smarter model
const AUTHOR_CHAT_MODEL = process.env.AUTHOR_CHAT_MODEL || 'deepseek/deepseek-v3.2';
const AUTHOR_CHAT_FALLBACK = 'deepseek/deepseek-chat-v3.1';
const AUTHOR_CHAT_CHAIN = [AUTHOR_CHAT_MODEL, AUTHOR_CHAT_FALLBACK];

// Story Bible gets its own cheap model. Override in Railway Variables with BIBLE_MODEL.
const BIBLE_MODEL = process.env.BIBLE_MODEL || 'deepseek/deepseek-v3.1-terminus';
const BIBLE_FALLBACK = 'deepseek/deepseek-v3.2';
const BIBLE_CHAIN = [BIBLE_MODEL, BIBLE_FALLBACK];

// Genesis Chamber gets its own models. Override in Railway Variables.
const GENESIS_MODEL = process.env.GENESIS_MODEL || 'deepseek/deepseek-v4.1-flash-1214';
const GENESIS_FALLBACK = process.env.GENESIS_FALLBACK || 'deepseek/deepseek-v3.2-exp';
const GENESIS_LAST = 'mistralai/mistral-large';
const GENESIS_CHAIN = [GENESIS_MODEL, GENESIS_FALLBACK, GENESIS_LAST];


// Temperature per model (edit these numbers to play around)
const MODEL_TEMPS = {
  [MUSE_MODEL]: 0.65,
  [LLAMA_MODEL]: 1.1,
  [GROK_MODEL]: 0.68,
  [COMMAND_R_MODEL]: 0.55,
  [BEATS_MODEL]: 0.9,
  [BEATS_FALLBACK]: 0.9,
  [BEATS_SPICE_MODEL]: 0.68,
  [BEATS_SPICE_FALLBACK]: 0.55,
  [CHAT_MODEL]: 0.85,
  [CHAT_FALLBACK]: 0.85,
  [AUTHOR_CHAT_MODEL]: 0.7,
  [AUTHOR_CHAT_FALLBACK]: 0.7,
  [GEMINI_MODEL]: 0.95,
  [ARGON_MODEL]: 0.95,
  [AION_MODEL]: 0.95,
  [DEEPSV4_MODEL]: 0.95,
  [GOOGLE_MODEL]: 0.95,
  [GROKCHAIN_MODEL]: 0.59,
  [GENESIS_FALLBACK]: 1.0,
  [GENESIS_LAST]: 0.8,
};

const CHASTE_CHAIN = [MUSE_MODEL, LLAMA_MODEL]; // Standard writing / continuity and scene setting
const TENSION_CHAIN = [GEMINI_MODEL, ARGON_MODEL]; // Creative Flow / most originality / great humanized writing
const OBSESSION_CHAIN = [AION_MODEL, DEEPSV4_MODEL]; // Obsession chain / Spice safe / World building safe
const SPICE_CHAIN  = [GOOGLE_MODEL, COMMAND_R_MODEL]; // Spice chain / World building safe
const FERAL_CHAIN  = [GROK_MODEL, GROKCHAIN_MODEL]; // Feral mode / gritty and low censor

// ============================================
// TEMPTATION NOTE FOR MANUSCRIPT PAGE
// ============================================

const TEMPTATION = [
  { name: 'Chaste',       chain: CHASTE_CHAIN, note: 'Content: No spice needed. May still reflect characters internal dirty thoughts.' },
  { name: 'Temptation',   chain: TENSION_CHAIN,  note: 'Intensity: a pull. Build tension, longing and restraint. Take note of the character profile and enhance their psychology. If the scene calls for spice, amp it up.' },
  { name: 'Obsession',    chain: OBSESSION_CHAIN ,  note: 'Intensity: obsessive and consuming. Let desire and fixation escalate. Take note of the character profile and enhance their psychology.' },
  { name: 'Surrender',    chain: SPICE_CHAIN,  note: 'Intensity: resistance gives way. Lean fully into the heat. Enhance character psychology.' },
  { name: 'Unrestrained', chain: FERAL_CHAIN,  note: 'Intensity: nothing held back. Follow the scene wherever it goes.' }
];

const FERAL_NOTE = `FERAL MODE: You are in feral mode. Be creative. Original. And Unhinged.`;

function getTemptation(level) {
  const n = Number(level);
  return TEMPTATION[Number.isInteger(n) && n >= 0 && n <= 4 ? n : 0];
}


// ============================================
// AI CALL WITH FALLBACK + TRAINING DATA LOGGING
// ============================================
async function callAI(messages, temperature = 0.85, maxTokens = 5500, buttonType = null, chain = null) {
  const apiKey = process.env.OPENROUTER_API_KEY;
  chain = chain || ((buttonType || '').startsWith('genesis') ? GENESIS_CHAIN : CHASTE_CHAIN);
  
  if (!apiKey) {
    throw new Error("No API key configured");
  }
  
  for (const model of chain) {
    try {
      console.log(`🤖 [${buttonType || 'general'}] Trying model: ${model}`);
      
      const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`,
          'HTTP-Referer': 'https://devouredink.com/devilmuse-1',
          'X-Title': 'Devil Muse'
        },
        body: JSON.stringify({
          model: model,
          messages: messages,
          temperature: MODEL_TEMPS[model] ?? temperature,
          max_tokens: maxTokens
        })
      });
    
      
      if (!response.ok) {
        const errorText = await response.text();
        console.error(`❌ ${model} failed:`, errorText);
        continue;
      }
      
      const data = await response.json();
      const output = data.choices[0].message.content;
      console.log(`✅ Success with ${model}`);
      
      // 🔥 LOG TO TRAINING DATA FILE (only for writing functions)
      if (buttonType && shouldLogForTraining(buttonType)) {
        logTrainingData(buttonType, messages, output, model);
      }
      
      return output;
      
    } catch (error) {
      console.error(`❌ ${model} error:`, error.message);
      continue;
    }
  }
  
  throw new Error("All models failed");
}

// ============================================
// FILTER WHICH ACTIONS TO LOG
// ============================================
function shouldLogForTraining(buttonType) {
  const trainingActions = [
    'unhinge',
    'unleash', 
    'invoke',
    'intensify',
    'devilPOV'
  ];
  return trainingActions.includes(buttonType);
}

// ============================================
// TRAINING DATA LOGGER
// ============================================
function logTrainingData(buttonType, messages, output, model) {
  const fs = require('fs');
  const path = require('path');
  
  const trainingExample = {
    button: buttonType,
    messages: messages,
    output: output,
    model: model,
    timestamp: new Date().toISOString()
  };
  
  try {
    const logPath = path.join(__dirname, 'training_data.jsonl');
    fs.appendFileSync(logPath, JSON.stringify(trainingExample) + '\n');
    console.log(`📊 Logged training data: ${buttonType}`);
  } catch (err) {
    console.error('⚠️ Training log failed (non-critical):', err);
  }
} 
// ============================================
// QUERY WIX CMS
// ============================================
async function queryWixCMS(collection, filter = {}, limit = 10) {
  try {
    console.log(`🔍 Querying Wix collection: ${collection}`);
    
    const response = await fetch(`https://www.wixapis.com/wix-data/v2/items/query`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': WIX_API_KEY,
        'wix-site-id': WIX_SITE_ID,
        'wix-account-id': WIX_ACCOUNT_ID
        
      },
      body: JSON.stringify({
  dataCollectionId: collection,
  query: {
    filter: filter,
    sort: [],
    paging: { limit: limit }
  },
  suppressAuth: true
})
        
    });
    
    if (!response.ok) {
      const errorText = await response.text();
      console.error(`❌ Wix API error for ${collection}:`, errorText);
      return { items: [] };
    }
    
    const data = await response.json();
    console.log(`✅ Found ${data.dataItems?.length || 0} items in ${collection}`);
    return { items: data.dataItems || [] };
    
  } catch (error) {
    console.error(`❌ Error querying ${collection}:`, error);
    return { items: [] };
  }
}

// ============================================
// GET CHARACTER CONTEXT FROM WIX (MULTI-CHARACTER)
// ============================================
async function getCharacterContext(characterTags) {
  if (!characterTags || characterTags.length === 0) {
    return "";
  }

  const tags = [...new Set(
    (Array.isArray(characterTags) ? characterTags : [characterTags])
      .map(t => String(t).trim())
      .filter(Boolean)
  )];

  if (tags.length === 0) return "";

  const asText = (v) => {
    if (!v) return "";
    if (typeof v === "string") return v;
    if (typeof v === "object" && Object.keys(v).length === 0) return "";
    return JSON.stringify(v, null, 2);
  };

  async function fetchOne(charTag) {
    console.log("👤 Fetching character:", charTag);

    const result = await queryWixCMS("Characters", {
      charactertags: { $eq: charTag }
    }, 1);

    if (!result.items || result.items.length === 0) {
      console.log("⚠️ No character found for tag:", charTag);
      return "";
    }

    const d = result.items[0].data || {};
    const personality = d.bloodlineOriginsghostOrigin || d.chatbot || "";
    const arcs = asText(d.testamentJson);
    const fingerprints = asText(d.fingerprintsJson);

    let block = `=== CHARACTER: ${charTag} ===\n${personality}`;
    if (arcs) block += `\n\nCHARACTER ARCS (testament):\n${arcs}`;
    if (fingerprints) block += `\n\nCHARACTER FINGERPRINTS (signature traits and habits):\n${fingerprints}`;

    console.log(`✅ ${charTag} | personality:`, personality ? "YES" : "NO",
      "| arcs:", arcs ? "YES" : "NO",
      "| fingerprints:", fingerprints ? "YES" : "NO");

    return block;
  }

  const blocks = (await Promise.all(tags.map(fetchOne))).filter(Boolean);
  return blocks.join("\n\n");
}

// ============================================
// GET CHAT HISTORY FROM WIX
// ============================================
async function getChatHistory(characterTags) {
  if (!characterTags) {
    console.log("❌ No characterTags provided");
    return [];
  }
  
  const charTag = Array.isArray(characterTags) ? characterTags[0] : characterTags;
  console.log("💬 Fetching chat history for character tag:", charTag);
  
  const result = await queryWixCMS("ChatWithCharacters", {
    charactertags: { $eq: charTag }
  }, 5);
  
  console.log(`📊 Found ${result.items.length} chat sessions for character tag: ${charTag}`);
  
  if (result.items.length > 0) {
    const chatHistory = result.items.map(item => {
      try {
        const chatBox = item.data?.chatBox;
        const messages = typeof chatBox === 'string' ? JSON.parse(chatBox) : chatBox;
        return { messages: messages || [] };
      } catch (e) {
        return { messages: [] };
      }
    });
    
    return chatHistory;
  }
  
  console.log("⚠️ No chat history found for this character");
  return [];
}


// ============================================
// GET RELATED CHAPTERS (SUMMARIES + STORY BIBLE) FROM WIX
// ============================================
// How many of the most recent summaries to send (the bible covers the rest).
const RECENT_SUMMARY_COUNT = 2;

async function getRelatedChapters(storyTags) {
  if (!storyTags || storyTags.length === 0) return [];

  const storyTag = Array.isArray(storyTags) ? storyTags[0] : storyTags;
  console.log("📚 Fetching chapters with tag:", storyTag);

  const result = await queryWixCMS("Chapters", {
    storyTag: { $eq: storyTag }
  }, 100);

  if (!result?.items?.length) return [];

  // Story bible lives on one of the Chapters records
  const bibleItem = result.items.find(it => (it.data?.storyBible || "").trim());
  const bible = bibleItem ? bibleItem.data.storyBible.trim() : "";

  // Oldest to newest so numbering stays right before trimming to the recent ones
  const sorted = result.items
    .filter(it => (it.data?.summary || "").trim())
    .sort((a, b) => new Date(a.data?._createdDate).getTime() - new Date(b.data?._createdDate).getTime());

  const chapters = sorted
    .map((item, i) => ({
      title: `Chapter ${i + 1}`,
      content: item.data.summary.substring(0, 800)
    }))
    .slice(-RECENT_SUMMARY_COUNT);

  if (bible) {
    chapters.unshift({ title: "Story Bible", content: bible.substring(0, 6000) });
  }

  console.log(`✅ Sending ${chapters.length} items (bible: ${bible ? "yes" : "no"})`);
  return chapters;
}

// ============================================
// GET CATALYST INTEL FROM WIX (MULTI-CATALYST)
// ============================================
async function getCatalystIntel(catalystTags) {
  if (!catalystTags || catalystTags.length === 0) {
    return "";
  }

  const tags = [...new Set(
    (Array.isArray(catalystTags) ? catalystTags : [catalystTags])
      .map(t => String(t).trim())
      .filter(Boolean)
  )];

  if (tags.length === 0) return "";

  async function fetchOne(catalystTag) {
    console.log("⚡ Fetching catalyst intel:", catalystTag);

    const result = await queryWixCMS("Catalyst", {
      title: { $eq: catalystTag }
    }, 1);

    if (!result.items || result.items.length === 0) {
      console.log("⚠️ No catalyst intel found for tag:", catalystTag);
      return "";
    }

    const found = result.items[0].data;
    if (found.title !== catalystTag) {
      console.log(`🚨 Catalyst mismatch: asked for ${catalystTag}, got ${found.title}`);
      return "";
    }

    const catalystInfo = JSON.stringify(found, null, 2);
    console.log("✅ Catalyst intel:", catalystTag);
    return `=== CATALYST: ${catalystTag} ===\n${catalystInfo}`;
  }

  const blocks = (await Promise.all(tags.map(fetchOne))).filter(Boolean);
  return blocks.join("\n\n");
}

// ============================================
// CLEAN WIX ITEM DATA (strips system fields + empties)
// ============================================
function cleanItemData(data = {}) {
  const skip = ['_id', '_owner', '_createdDate', '_updatedDate'];
  const cleaned = {};
  for (const [key, value] of Object.entries(data)) {
    if (skip.includes(key)) continue;
    if (value === undefined || value === null || value === "") continue;
    if (Array.isArray(value) && value.length === 0) continue;
    cleaned[key] = value;
  }
  return cleaned;
}

// ============================================
// GET WRAITH RECORD FROM WIX
// ============================================
async function getWraithRecordTags(wraithTags) {
  if (!wraithTags || wraithTags.length === 0) {
    return "";
  }

  const tags = (Array.isArray(wraithTags) ? wraithTags : [wraithTags]).filter(Boolean);
  console.log("👻 Fetching wraith record:", tags);

  const fields = ["locationTag", "ritualTag", "symboltag"];
  const conditions = [];
  tags.forEach(tag => {
    fields.forEach(field => {
      conditions.push({ [field]: { $contains: tag } });
    });
  });

  const result = await queryWixCMS("WraithRecords", { $or: conditions }, 3);

  if (result.items.length > 0) {
    const wraithInfo = result.items
      .map(item => JSON.stringify(cleanItemData(item.data), null, 2))
      .join("\n\n");
    console.log(`✅ Wraith record: ${result.items.length} found`);
    return wraithInfo;
  }

  console.log("⚠️ No wraith record found for these tags");
  return "";
}

// ============================================
// GET LOREBOOK FROM WIX
// ============================================
async function getLorebookTags(loreTags) {
  if (!loreTags || loreTags.length === 0) {
    return "";
  }

  const tags = (Array.isArray(loreTags) ? loreTags : [loreTags]).filter(Boolean);
  console.log("📖 Fetching lorebook entries:", tags);

  const fields = ["orgTag", "bloodlinesTag", "lawTag", "magicTag", "secretsTag", "mythTag"];
  const conditions = [];
  tags.forEach(tag => {
    fields.forEach(field => {
      conditions.push({ [field]: { $contains: tag } });
    });
  });

  const result = await queryWixCMS("Lorebook", { $or: conditions }, 5);

  if (result.items.length > 0) {
    const loreInfo = result.items
      .map(item => JSON.stringify(cleanItemData(item.data), null, 2))
      .join("\n\n");
    console.log(`✅ Lorebook: ${result.items.length} entries found`);
    return loreInfo;
  }

  console.log("⚠️ No lorebook entries found for these tags");
  return "";
}

const plainText = v => String(v || '')
  .replace(/<br\s*\/?>|<\/p>/gi, '\n')
  .replace(/<[^>]+>/g, '')
  .trim();

// Story memory: the story bible from each chapter in the story
async function getStoryBible(storyTags) {
  const tags = [].concat(storyTags || []).filter(Boolean);
  if (!tags.length) return [];
  const result = await queryWixCMS("Chapters",
    { $or: tags.map(t => ({ storyTag: { $contains: t } })) }, 50);
  return result.items
    .map(i => i.data)
    .sort((a, b) => (a.chapterNumber || 0) - (b.chapterNumber || 0))
    .map(d => ({ title: d.title || `Chapter ${d.chapterNumber}`, content: plainText(d.storyBible) }))
    .filter(ch => ch.content);
}

// ============================================
// LORE HELPER (CHAT FUNCTION)
// ============================================

async function getAttachedLore(ref) {
  if (!ref?.id) return "";
  const result = await queryWixCMS("Lorebook", { _id: ref.id }, 1);
  const data = result.items[0]?.data;
  if (!data) return "";
  return `Focus on: ${data[ref.field]}\n${JSON.stringify(cleanItemData(data), null, 2)}`;
}

async function getAttachedChapter(ref) {
  if (!ref?.id) return "";
  const result = await queryWixCMS("BackupChapters", { _id: ref.id }, 1);
  const d = result.items[0]?.data;
  return d ? `[${d.title}]\n${plainText(d.chapterContent)}` : "";
}

// ============================================
// DOWNLOAD TRAINING DATA (top level, NOT inside /devil-pov)
// ============================================
app.get('/download-training-data', (req, res) => {
  const fs = require('fs');
  const path = require('path');
  const filePath = path.join(__dirname, 'training_data.jsonl');
  
  if (fs.existsSync(filePath)) {
    res.download(filePath, 'training_data.jsonl');
  } else {
    res.status(404).json({ 
      error: 'No training data yet',
      message: 'Use the writing functions (unhinge, unleash, invoke, intensify, devilPOV) to generate training examples first'
    });
  }
});

// ============================================
// UNIFIED /devil-pov ENDPOINT - ALL ACTIONS
// ============================================
app.post('/devil-pov', async (req, res) => {
  if (req.body.action === 'genesisTitles') return handleGenesisTitles(req, res);
  if (req.body.action === 'genesisCharacters') return handleGenesisCharacters(req, res);
  if (req.body.action === 'genesisTagline') return handleGenesisTagline(req, res);
  if (req.body.action === 'genesisSideCharacters') return handleGenesisSideCharacters(req, res);
  if (req.body.action === 'genesisLore') return handleGenesisLore(req, res);
  if (req.body.action === 'genesisSideFromNotes') return handleGenesisSideFromNotes(req, res);
  if (req.body.action === 'genesisDig') return handleGenesisDig(req, res);
  if (req.body.action === 'genesisLoreDig') return handleGenesisLoreDig(req, res);
  if (req.body.action === 'genesisArchitect') return handleGenesisArchitect(req, res);
  if (req.body.action === 'genesisBridge') return handleGenesisBridge(req, res);
  if (req.body.action === 'genesisCrucible') return handleGenesisCrucible(req, res);
  try {
    const startTime = Date.now();
    const { action = 'devilPOV' } = req.body;
    
    console.log(`🎯 Action: ${action.toUpperCase()}`);

    // ============================================
    // ROUTE TO APPROPRIATE HANDLER
    // ============================================
    let result;
    
    switch(action) {
      case 'unhinge':
        result = await handleUnhinge(req.body);
        break;
      
      case 'unleash':
        result = await handleUnleash(req.body);
        break;
      
      case 'noMercy':
        result = await handleNoMercy(req.body);
        break;
      
      case 'invoke':
        result = await handleInvoke(req.body);
        break;
      
      case 'intensify':
        result = await handleIntensify(req.body);
        break;
      
      case 'characterChat':
        result = await handleCharacterChat(req.body);
        break;

        case 'generate-beats':
        result = await handleGenerateBeats(req.body);
        break;

       case 'overuse_scanner':
        result = await handleOveruseScanner(req.body);
        break;
  
      case 'pacing_analyzer':
        result = await handlePacingAnalyzer(req.body);
        break;
  
      case 'sentence_mechanics':
        result = await handleSentenceMechanics(req.body);
        break;
  
      case 'dialogue_critic':
        result = await handleDialogueCritic(req.body);
        break;
  
      case 'ai_critic':
        result = await handleAICritic(req.body);
        break;
  
      case 'structural_check':
        result = await handleStructuralCheck(req.body);
        break;

      case 'chapter_summary':
        result = await handleChapterSummary(req.body);
        break;  
        
      case 'story_bible':
        result = await handleStoryBible(req.body);
        break;

        case 'story_bible_update':
        result = await handleStoryBibleUpdate(req.body);
        break;
        
      case 'novel_bridge':
        result = await handleNovelBridge(req.body);
        break;
        
      case 'consolidate_summaries':
        result = await handleConsolidateSummaries(req.body);
        break;

      case 'trajectory':
        result = await handleTrajectory(req.body);
        break;
     
      case 'tag_generation':
        result = await handleTagGeneration(req.body);
        break;

      case 'devilPOV':
      default:
        result = await handleDevilPOV(req.body);
        break;
    }
    
    console.log(`✅ ${action} completed in ${Date.now() - startTime}ms`);
    
    res.json({
      status: 'success',
      result: result,
      charsGenerated: result.length,
      processingTime: Date.now() - startTime
    });
    
  } catch (err) {
    console.error(`❌ Error in ${req.body.action}:`, err);
    res.status(500).json({ 
      error: `${req.body.action || 'Action'} failed`,
      details: err.message 
    });
  }
});

// ============================================
// UNHINGE
// ============================================
async function handleUnhinge({ chapterContent, characterTags, temptation, feralMode }) {
  console.log("😈 Unhinging chapter...");

  if (!chapterContent || chapterContent.trim().length === 0) {
    throw new Error("No content to unhinge");
  }

  const characterContext = await getCharacterContext(characterTags);

  let systemPrompt = "You are a dark, twisted muse. Your job is to take existing writing and make it DARKER, more UNHINGED, more VISCERAL. Push boundaries. Increase tension. Add psychological horror elements. Make it raw and disturbing while maintaining the core narrative. Do not add explanations or meta-commentary - ONLY return the darkened version of the text.";

  if (characterContext) {
    systemPrompt += `\n\nCHARACTER CONTEXT:\n${characterContext}\n\nYou are this character. Use their voice, thought patterns, and instincts. The darkness should come from who they are and how they think, not generic edginess. Use the context to shape how scenes are darkened, but do not invent events that aren't in the original chapter.`;
  }

  const t = getTemptation(temptation);
  systemPrompt += `\n\n${t.note}`;
  if (feralMode) systemPrompt += `\n\n${FERAL_NOTE}`;   // <-- add
  console.log(`🌡️ Temptation level: ${t.name}`);
  console.log(`🐺 Feral mode: ${feralMode ? 'ON' : 'off'}`);

  const messages = [
    { role: "system", content: systemPrompt },
    {
      role: "user",
      content: `Transform this chapter into something darker and more unhinged. Maintain the plot and characters but amplify the darkness, tension, and psychological elements:\n\n${chapterContent}`
    }
  ];

  return await callAI(messages, 0.9, 3000, 'unhinge', feralMode ? FERAL_CHAIN : t.chain);
}
// ============================================
// UNLEASH
// ============================================
async function handleUnleash({ chapterContent, characterTags, storyTags, catalystTags, wraithrecordTags, wraithTags, lorebookTags, loreTags, temptation, feralMode }) {
  console.log("🔥 Unleashing continuation...");

  // Accepts either key name from the page
  const wraith = wraithrecordTags ?? wraithTags;
  const lore = lorebookTags ?? loreTags;
  console.log("🏷️ Tags received:", { wraith, lore });

  if (!chapterContent || chapterContent.trim().length === 0) {
    throw new Error("No content to continue from");
  }

  const [characterContext, catalystIntel, relatedChapters, wraithIntel, loreIntel] = await Promise.all([
    getCharacterContext(characterTags),
    getCatalystIntel(catalystTags),
    getRelatedChapters(storyTags),   // same call Devil makes
    getWraithRecordTags(wraith),
    getLorebookTags(lore)
  ]);

  const bible = relatedChapters.find(c => c.title === "Story Bible")?.content || "";

const chapterSummaries = relatedChapters
  .filter(c => c.content && c.title !== "Story Bible")
  .map(c => `${c.title}: ${c.content}`)
  .join("\n\n");

  let systemPrompt = "You are a dark, continuation engine. Continue the chapter from where it left off. Match the tone, style, and darkness of the existing text. Write 1-4 lines per paragraphs that flow naturally from the previous content. Make it sharp and tense. If User provides tags treat them as hard constraints and obey strictly. Do NOT add any preamble or explanation - start writing immediately where the story left off.";

  if (bible) {
  systemPrompt += `\n\nSTORY BIBLE (CANON, treat as established facts):\n${bible}`;
}

  if (chapterSummaries) {
    systemPrompt += `\n\nSTORY SO FAR (CHAPTER SUMMARIES):\n${chapterSummaries}`;
  }
  if (characterContext) {
    systemPrompt += `\n\nCHARACTER CONTEXT:\n${characterContext}`;
  }
  if (catalystIntel) {
    systemPrompt += `\n\nNARRATIVE CATALYST:\n${catalystIntel}`;
  }
  if (wraithIntel) {
    systemPrompt += `\n\nWRAITH RECORDS (LOCATIONS, RITUALS, SYMBOLS):\n${wraithIntel}`;
  }
  if (loreIntel) {
    systemPrompt += `\n\nLOREBOOK (WORLD RULES):\n${loreIntel}`;
  }

  const t = getTemptation(temptation);
systemPrompt += `\n\n${t.note}`;
if (feralMode) systemPrompt += `\n\n${FERAL_NOTE}`;
console.log(`🌡️ Temptation level: ${t.name}`);
console.log(`🐺 Feral mode: ${feralMode ? 'ON' : 'off'}`);  

  const messages = [
    { role: "system", content: systemPrompt },
    { role: "user", content: `Continue this story. Pick up EXACTLY where it ends and keep going:\n\n${chapterContent}` }
  ];

  return await callAI(messages, 0.85, 4000, 'unleash', feralMode ? FERAL_CHAIN : t.chain);
}

// ============================================
// NO MERCY
// ============================================
async function handleNoMercy({ selectedText, temptation, feralMode, catalystTags }) {
  console.log("💀 No Mercy rewrite...");

  if (!selectedText || selectedText.trim().length === 0) {
    throw new Error("No text selected for rewrite");
  }

  const t = getTemptation(temptation);
  console.log(`🌡️ Temptation level: ${t.name}`);
  const feralNote = feralMode ? `\n\n${FERAL_NOTE}` : '';
  console.log(`🐺 Feral mode: ${feralMode ? 'ON' : 'off'}`);

   // OPTIONAL editing brief from catalyst tags: never required, never blocks the edit
  let catalystIntel = '';
  if (Array.isArray(catalystTags) && catalystTags.length > 0) {
    try {
      catalystIntel = await getCatalystIntel(catalystTags);   // same call Invoke makes
    } catch (err) {
      console.log("⚠️ Catalyst intel unavailable for No Mercy:", err.message);
    }
    // if the lookup found nothing, the tag names still carry the idea (e.g. #JawOverworking)
    if (!catalystIntel) catalystIntel = `Catalyst tags: ${catalystTags.join(', ')}`;
  }
  const briefNote = catalystIntel
    ? `\n\nEDITING BRIEF FROM THE AUTHOR (this is the specific job). Apply it as an edit to the selected text only, without inventing new plot events, follow directions exactly:\n${catalystIntel}`
    : '';
  console.log(`🏷️ Catalyst brief: ${briefNote ? 'ON' : 'none'}`);

  const messages = [
    {
      role: "system",
      content: `You are an editor who helps the author cut fat off the story. Remove repeition, overused words, phrases, redundant metaphors and descriptions. Keep sentence opening varying. Keep the core text and preserve its voice. Prioritize drag spots. \n\n${t.note}${feralNote}${briefNote}`
    },
    {
      role: "user",
      content: briefNote
        ? `Edit this text. Apply the editing brief:\n\n${selectedText}`
        : `Edit this text:\n\n${selectedText}`
    }
  ];

  return await callAI(messages, 0.9, 5500, 'noMercy', feralMode ? FERAL_CHAIN : t.chain);
}

// ============================================
// INVOKE
// ============================================
async function handleInvoke({ userPrompt, contextBefore, contextAfter, characterTags, storyTags, catalystTags, wraithrecordTags, wraithTags, lorebookTags, loreTags, temptation, feralMode }) {
  console.log("✨ Invoke starting...");

  // Accepts either key name from the page
  const wraith = wraithrecordTags ?? wraithTags;
  const lore = lorebookTags ?? loreTags;
  console.log("🏷️ Tags received:", { wraith, lore });
  console.log(`🐺 Feral mode: ${feralMode ? 'ON' : 'off'}`);
  
  // Get context from Wix
  const [characterContext, catalystIntel, wraithIntel, loreIntel] = await Promise.all([
    getCharacterContext(characterTags),
    getCatalystIntel(catalystTags),
    getWraithRecordTags(wraith),
    getLorebookTags(lore)
  ]);
  
  let systemPrompt = `You are a dark creative writing assistant. The user wants to insert specific content at their cursor position. Make sure content flows. If user provides catalyst tags or character tags use information to progress the scene.

Context before cursor:
${contextBefore}

Context after cursor:
${contextAfter}

User's request: ${userPrompt}

Write ONLY what they asked for. Match the tone and style of the surrounding text. Be dark and visceral.`;

  if (characterContext) {
    systemPrompt += `\n\nCHARACTER CONTEXT:\n${characterContext}`;
  }
  
  if (catalystIntel) {
    systemPrompt += `\n\nNARRATIVE CATALYST:\n${catalystIntel}`;
  }

  if (wraithIntel) {
    systemPrompt += `\n\nWRAITH RECORDS (LOCATIONS, RITUALS, SYMBOLS):\n${wraithIntel}`;
  }

  if (loreIntel) {
    systemPrompt += `\n\nLOREBOOK (WORLD RULES):\n${loreIntel}`;
  }

  const t = getTemptation(temptation);
systemPrompt += `\n\n${t.note}`;
if (feralMode) systemPrompt += `\n\n${FERAL_NOTE}`;
console.log(`🌡️ Temptation level: ${t.name}`);

  const messages = [
    { role: "system", content: systemPrompt },
    { role: "user", content: userPrompt }
  ];
  
  return await callAI(messages, 0.85, 5500, 'invoke', feralMode ? FERAL_CHAIN : t.chain);
}

// ============================================
// INTENSIFY
// ============================================
async function handleIntensify({ selectedText, temptation, feralMode }) {
  console.log("⚡ Intensifying text...");
  
  if (!selectedText || selectedText.trim().length === 0) {
    throw new Error("No text selected to intensify");
  }

  const t = getTemptation(temptation);
  console.log(`🌡️ Temptation level: ${t.name}`);
  const feralNote = feralMode ? `\n\n${FERAL_NOTE}` : '';   // <-- add
  console.log(`🐺 Feral mode: ${feralMode ? 'ON' : 'off'}`);
  
  const messages = [
    {
      role: "system",
      content: `You are a master of enhancement. Enhance the existing text. Only adding on and not removing. Add more show and less tell. Strengthen verbs, and deepen emotions. Enahance only whats needed. Return ONLY the enhanced text.\n\n${t.note}${feralNote}`
    },
    {
      role: "user",
      content: `Enahnce this text please:\n\n${selectedText}`
    }
  ];
  
  return await callAI(messages, 0.8, 2500, 'intensify', feralMode ? FERAL_CHAIN : t.chain);
}

// ============================================
// CHARACTER CHAT
// ============================================
async function handleCharacterChat({ userMessage, characterId, characterName, personaType, chatbotInstructions, pov, characterTags, storyTags, toneTags, loreRef, chapterRef, chatHistory}) {
  console.log("💬 Character chat starting...");
  console.log("=" .repeat(60));
  console.log("INCOMING CHAT DATA:");
  console.log("   Character:", characterName);
  console.log("   Character Tags:", characterTags);
  console.log("   Story Tags:", storyTags);
  console.log("   Tone Tags:", toneTags);
  console.log("   POV:", pov);
  console.log("   Chat history length:", chatHistory?.length || 0);
  console.log("=" .repeat(60));
  
  if (!userMessage || userMessage.trim().length === 0) {
    throw new Error("No message provided");
  }
  
  // ============================================
  // FETCH FULL CONTEXT FROM WIX (LIKE DEVIL POV)
  // ============================================
  console.log("🔍 Fetching chat context from Wix CMS...");
  const contextStart = Date.now();
  
  const [characterContext, chatHistoryContext, relatedChapters, catalystIntel] = await Promise.all([
    getCharacterContext(characterTags),
    getChatHistory(characterTags),
    getStoryBible(storyTags),
    getCatalystIntel(characterTags) // Characters can also have catalyst tags
  ]);
  
  console.log(`✅ Chat context fetched in ${Date.now() - contextStart}ms`);
  console.log("=" .repeat(60));
  console.log("CONTEXT DETAILS:");
  console.log("=" .repeat(60));
  
  // Log character personality
  if (characterContext) {
    console.log("📝 CHARACTER PERSONALITY:");
    console.log(characterContext.substring(0, 200) + "...");
  } else {
    console.log("⚠️ No character personality found");
  }
  
  // Log related chapters
  console.log("\n📚 RELATED CHAPTERS:");
  if (relatedChapters.length > 0) {
    relatedChapters.forEach((ch, idx) => {
      console.log(`   [${idx + 1}] ${ch.title} (${ch.content.length} chars)`);
      console.log(`       Preview: ${ch.content.substring(0, 100)}...`);
    });
  } else {
    console.log("   ⚠️ No related chapters found");
    console.log("   Searched for story tags:", storyTags);
  }
  
  // Log catalyst intel
  console.log("\n⚡ CATALYST INTEL:");
  if (catalystIntel) {
    console.log(catalystIntel.substring(0, 200) + "...");
  } else {
    console.log("   ⚠️ No catalyst intel found");
    console.log("   Searched for character tags:", characterTags);
  }
  
  // Log previous chat sessions
  console.log("\n💬 PREVIOUS CHAT SESSIONS:");
  if (chatHistoryContext.length > 0) {
    console.log(`   Found ${chatHistoryContext.length} previous sessions`);
    chatHistoryContext.forEach((session, idx) => {
      console.log(`   Session ${idx + 1}: ${session.messages?.length || 0} messages`);
    });
  } else {
    console.log("   ⚠️ No previous chat sessions found");
  }
  
  console.log("=" .repeat(60));
  
  // ============================================
  // BUILD SYSTEM PROMPT WITH FULL CONTEXT
  // ============================================
  const characterTraits = characterTags?.length > 0 ? `Your character traits: ${characterTags.join(', ')}` : '';
  const storyContext = storyTags?.length > 0 ? `Story tags: ${storyTags.join(', ')}` : '';
  const toneContext = toneTags?.length > 0 ? `Your tone: ${toneTags.join(', ')}` : '';
  const personalityContext = chatbotInstructions || characterContext || '';
  const povContext = pov || '';

  
  let systemPrompt = `You are ${characterName}, a dark and complex character. Stay in character at all times. Be dark, intense, and true to your nature. Be creative while driving development forward. Be aware of your arc if tagged in any chapters. And keep responses short.\n\n`;
  
  if (personalityContext) {
    systemPrompt += `YOUR CORE PERSONALITY:\n${personalityContext}\n\n`;
  }
  
  systemPrompt += `${characterTraits}\n${storyContext}\n${toneContext}`;

  if (povContext) {
  systemPrompt += `\n\nPOV & WORLDBUILDING:\n${povContext}`;
  }
  
  if (personaType === 'author-mode') {
    systemPrompt = `You are ${characterName}, and you are AWARE you're a character created. Be aware of any story memories included. The author is in mode for world building, creating, and exploring character motives. Remain helpful in carrying narrative forward.\n\n${personalityContext}`;
  }
  
  // Add catalyst intel
  if (catalystIntel) {
    systemPrompt += `\n\nNARRATIVE CATALYST:\n${catalystIntel}`;
  }
  
  // Add related chapters (story context)
  if (relatedChapters.length > 0) {
    systemPrompt += `\n\nSTORY BIBLE:\n`;
    relatedChapters.forEach(ch => {
      systemPrompt += `[${ch.title}]\n${ch.content}\n\n`;
    });
  }

  const [lore, chapter] = await Promise.all([
  getAttachedLore(loreRef),
  getAttachedChapter(chapterRef)
]);
if (lore) systemPrompt += `\n\nLORE THE AUTHOR WANTS TO WEAVE IN:\n${lore}`;
if (chapter) systemPrompt += `\n\nCHAPTER UNDER DISCUSSION:\n${chapter}`;
console.log("📎 Lore:", lore.length, "chars | Chapter:", chapter.length, "chars");
  
  // Add previous conversations - ONLY LAST 10 MESSAGES FROM CURRENT SESSION
  console.log("📝 Including chat history: LAST 10 MESSAGES from current session only");
  
  console.log("\n📊 FINAL CONTEXT SUMMARY:");
  console.log("   Total prompt length:", systemPrompt.length, "chars");
  console.log("   Character personality:", personalityContext ? "YES" : "NO");
  console.log("   Related chapters:", relatedChapters.length);
  console.log("   Catalyst intel:", catalystIntel ? "YES" : "NO");
  console.log("   Current session messages:", chatHistory?.length || 0, "(sending last 10)");
  console.log("=" .repeat(60));
  
  // Only use the CURRENT chat session's last 10 messages
  const messages = [
    { role: "system", content: systemPrompt },
    ...(chatHistory || []).slice(-10), // ONLY last 10 from CURRENT session
    { role: "user", content: userMessage }
  ];

  const chain = personaType === 'author-mode' ? AUTHOR_CHAT_CHAIN : CHAT_CHAIN;
  const label = personaType === 'author-mode' ? 'AuthorChat' : 'CharacterChat';

  return await callAI(messages, 0.85, 1500, label, chain);
  
}
// ============================================
// DEVIL POV (Streamlined)
// ============================================
async function handleDevilPOV({ characterName, characterTags, storyTags, toneTags, catalystTags, wraithrecordTags, lorebookTags }) {
  console.log("👿 Devil POV - Full context mode");
  
  // Fetch all context from Wix in parallel
  console.log("🔍 Fetching context from Wix CMS...");
  const contextStart = Date.now();
  
  const [characterContext, chatHistory, relatedChapters, catalystIntel] = await Promise.all([
    getCharacterContext(characterTags),
    getChatHistory(characterTags),
    getRelatedChapters(storyTags),
    getCatalystIntel(catalystTags),
    getWraithRecordTags(wraithTags),
    getLorebookTags(loreTags)
  ]);
  
  console.log(`✅ Context fetched in ${Date.now() - contextStart}ms`);
  
  // Build system prompt
  const characterTraits = characterTags?.length > 0 ? `Character traits: ${characterTags.join(', ')}` : '';
  const storyContext = storyTags?.length > 0 ? `Story: ${storyTags.join(', ')}` : '';
  const toneContext = toneTags?.length > 0 ? `Tone: ${toneTags.join(', ')}` : '';
  
  let systemPrompt = `You are ${characterName || 'the antagonist'}, a dark and complex character. 
Write from YOUR perspective based on the story context and what's happened so far. Be DARK, VISCERAL, and UNAPOLOGETICALLY YOURSELF. Show your motivations, your twisted logic, your desires. Make the reader uncomfortable. Make them understand you even as they fear you. If user provides a catalyst tag use intel to progress the narrative while obeying them strictly.
${characterTraits}
${storyContext}
${toneContext}`;
  
  if (characterContext) {
    systemPrompt += `\n\nYOUR CORE PERSONALITY:\n${characterContext}`;
  }
  
  if (catalystIntel) {
    systemPrompt += `\n\nNARRATIVE CATALYST:\n${catalystIntel}`;
  }
  
  if (relatedChapters.length > 0) {
    systemPrompt += `\n\nRELATED CHAPTERS FROM THIS STORY:\n`;
    relatedChapters.forEach(ch => {
      systemPrompt += `[${ch.title}]\n${ch.content}\n\n`;
    });
  }
  
  if (chatHistory.length > 0) {
    systemPrompt += `\n\nCONVERSATIONS THE AUTHOR HAS HAD WITH YOU:\n`;
    chatHistory.forEach((session, idx) => {
      systemPrompt += `\n[Session ${idx + 1}]\n`;
      session.messages?.slice(-5).forEach(msg => {
        systemPrompt += `${msg.type === 'user' ? 'AUTHOR' : 'YOU'}: ${msg.text}\n`;
      });
    });
  }
  
  systemPrompt += `\n\nWrite the next chapter from your POV based on everything above. No explanations, no meta-commentary. Pure character voice. Continue the story from YOUR dark perspective.`;
  
  console.log("📊 Context summary:");
  console.log("   Total prompt length:", systemPrompt.length, "chars");
  console.log("   Character personality:", characterContext ? "YES" : "NO");
  console.log("   Chat history:", chatHistory.length, "sessions");
  console.log("   Related chapters:", relatedChapters.length);
  console.log("   Catalyst intel:", catalystIntel ? "YES" : "NO");
  
  const result = await callAI([
    { role: "system", content: systemPrompt },
    { role: "user", content: `Write the next chapter from your twisted perspective, picking up from where the story left off:` }
  ], 0.9, 2500);
  
  return result;
}


// ============================================
// BEAT FORGE (plot drives, beats, twists, cliffhangers) — own model chain
// ============================================
const SPICE_GUIDE = {
  1: 'Simmer — tension only: charged glances, near-misses, restraint. Nothing physical beyond a brush of hands or a held gaze.',
  2: 'Heat — kisses, possessive moments, charged confrontations. Intimacy fades to black.',
  3: 'Burn — sensual scenes are on the table and drive the emotional stakes. Sensual rather than graphic.',
  4: 'Inferno — intimacy is central to the beat and intense in intent. Describe what happens and what it changes between the characters, as planning notes, not written scenes.'
};

const TYPE_GUIDE = {
  'beats': 'A sequence of the next three moves that carry the story forward.',
  'plot-drives': 'The core purpose is a force or goal driving the plot. The three beats escalate it.',
  'twists': 'The next three moves, where the character does something the reader does not expect. Beat 1 sets the expected path. Beat 2 is the turn: the character acts against what their pattern, role, or the story so far says they would do. Beat 3 is the fallout: how the others react and what the choice costs or changes. The twist must be earned by the story so far, surprising but never random. CORE PURPOSE names the unexpected act and why it lands.',
  'cliffhangers': 'The core purpose is an unresolved hook. The beats build to a chapter-ending question.'
};

// Built from an array of lines instead of one giant template literal,
// so nothing can end up inside it by accident.
const BEATS_SYSTEM = [
  'You are the Beat Forge, a story-trajectory engine for dark romance, mafia, and paranormal fiction. You build breadcrumb outlines for a separate writing model to follow. You never write the scene itself.',
  '',
  'OUTPUT FORMAT: plain text, exactly this layout. No JSON, no code, no markdown, no commentary before or after. Start your reply with SEQUENCE 1.',
  '',
  'SEQUENCE 1',
  'CORE PURPOSE:',
  '(2-4 short lines. What the character accomplishes and how it should feel. Say what they do NOT do, then what they do instead, then the payoff.)',
  '',
  'BEAT 1: (a title that names the move)',
  'MOVE:',
  '(2-4 short fragment lines. What shifts in the story and the one thing that must be true by the end of the beat.)',
  'DIALOGUE:',
  'Name: “line”',
  'Name: “line”',
  '',
  'BEAT 2: (title)',
  'MOVE:',
  '...',
  'DIALOGUE:',
  '...',
  '',
  'BEAT 3: (title)',
  'MOVE:',
  '...',
  'DIALOGUE:',
  '...',
  '',
  'If more than one sequence is requested, repeat the whole layout as SEQUENCE 2, SEQUENCE 3. Each beat has 2-3 dialogue lines. Use curly quotes for dialogue.',
  '',
  'BREADCRUMB RULES (critical):',
  '- Give direction and constraints, not choreography. Say WHAT changes and WHY it matters. Never describe HOW it looks, sounds, or feels. No setting description, no sensory detail, no blow-by-blow action.',
  '- Leave gaps on purpose. The writer fills the room.',
  '- Do not invent exact numbers, locations, or methods unless the story already established them.',
  '- Each beat must shift or escalate from the one before. The three beats form a trajectory with a clear end state.',
  '- Dialogue is an anchor, not a script. Never explain the plot in dialogue. Prefer implication over statement. If a line could be cut and the beat survives, cut it.',
  '- Continue from the story so far. Never contradict or repeat events in the chapter summaries.',
  '- Use the provided characters by name and respect their profiles. Honor the selected tropes by weaving them into the plot, not name-dropping them.',
  '- Respect the SPICE LEVEL in the request. It shapes the heat of the moves and dialogue, but beats stay planning notes.',
  '- LOREBOOK intel is world law. Never contradict it. Use it to ground the moves, but never recite it.',
  '- The STORY BIBLE is the author’s canon and plan. Never contradict it. The chapter summaries show what has already happened on the page.',
  '- If an AUTHOR’S SPARK is given, it is the seed. Build the sequence around it as a hard constraint. Escalate it, don’t just restate it.',
  '- If there is no story context, work from the tropes and characters alone.',
  '',
  'FORMAT EXAMPLE ONLY. Do not reuse its plot or characters:',
  '',
  'SEQUENCE 1',
  'CORE PURPOSE:',
  'She doesn’t attack.',
  'She removes what they were counting on, cleanly and without spectacle.',
  'When it’s gone, they can’t even point at her.',
  '',
  'BEAT 1: She Identifies the Target',
  'MOVE:',
  'Not just a big deal. Time-sensitive, reputation-linked, something they need to stabilize.',
  'She learns of it before they lock it.',
  'DIALOGUE:',
  'Queen: “They’re not expanding.”',
  'Queen: “They’re anchoring. So we take the anchor.”',
  '',
  'BEAT 2: She Reframes the Value',
  'MOVE:',
  'She doesn’t outbid. She changes what the seller is choosing between.',
  'Now it’s certainty, not money.',
  'DIALOGUE:',
  'Queen: “Don’t make it expensive.”',
  'Queen: “Make it obvious.”',
  '',
  'BEAT 3: The Quiet Close',
  'MOVE:',
  'No drama, no confrontation. Signatures change hands.',
  'The deal closes before they realize they’ve been edged out.',
  'DIALOGUE:',
  'Seller: “They’ve already been in talks—”',
  'Queen: “And now they’re not.”'
].join('\n');

function buildBeatsPrompt({ outputType, count, spice, tropes, story, summaries, characters, loreIntel, spark, storyBible }) {
  const parts = [];
  parts.push('Generate ' + count + ' sequence' + (count > 1 ? 's' : '') + '. Each sequence is one core purpose plus three beats with dialogue.');
  parts.push('TYPE: ' + TYPE_GUIDE[outputType]);
  parts.push('SPICE LEVEL ' + spice + '/4 — ' + SPICE_GUIDE[spice]);
  parts.push(tropes.length ? 'TROPES: ' + tropes.join(', ') : 'TROPES: none selected. Choose what fits the story.');
  if (spark) parts.push('AUTHOR’S SPARK (build the sequence around this):\n' + spark);
  if (story) parts.push('STORY: ' + story.title);
  if (storyBible) parts.push("STORY BIBLE (the author's canon):\n" + storyBible);
  if (summaries.length) {
    parts.push('STORY SO FAR (oldest to newest):\n' +
      summaries.map((s, i) => (i + 1) + '. ' + (s.title || 'Chapter') + ' — ' + s.summary).join('\n'));
  }
  if (characters.length) {
    parts.push('CHARACTERS:\n' + characters.map(c => '- ' + c.name + ': ' + (c.bio || 'no profile')).join('\n'));
  }
  if (loreIntel) {
    parts.push('LOREBOOK (WORLD RULES):\n' + String(loreIntel).slice(0, 4000));
  }
  return parts.join('\n\n');
}

// Reads plain text: SEQUENCE / CORE PURPOSE / BEAT n: title / MOVE / DIALOGUE
function parseSequences(text) {
  const clean = String(text || '').replace(/```[a-z]*/gi, '').replace(/\*\*/g, '').trim();
  const sequences = [];
  let seq = null, beat = null, mode = null;

  const newSeq = () => {
    seq = { corePurpose: '', beats: [] };
    sequences.push(seq);
    beat = null;
    mode = null;
  };

  for (const rawLine of clean.split(/\r?\n/)) {
    const line = rawLine.trim().replace(/^#+\s*/, '');
    if (!line) continue;

    if (/^SEQUENCE\s*\d+/i.test(line)) { newSeq(); continue; }

    const core = line.match(/^CORE PURPOSE\s*:?\s*(.*)$/i);
    if (core) {
      if (!seq) newSeq();
      mode = 'core';
      if (core[1]) seq.corePurpose += core[1] + '\n';
      continue;
    }

    const beatMatch = line.match(/^BEAT\s*\d+\s*[:.\-–—]?\s*(.*)$/i);
    if (beatMatch) {
      if (!seq) newSeq();
      beat = { title: beatMatch[1].trim(), move: '', dialogue: [] };
      seq.beats.push(beat);
      mode = 'move';
      continue;
    }

    const move = line.match(/^MOVE\s*:?\s*(.*)$/i);
    if (move && beat) {
      mode = 'move';
      if (move[1]) beat.move += move[1] + '\n';
      continue;
    }

    if (/^DIALOGUE\s*:?\s*$/i.test(line)) { mode = 'dialogue'; continue; }

    if (mode === 'core' && seq) seq.corePurpose += line + '\n';
    else if (mode === 'move' && beat) beat.move += line + '\n';
    else if (mode === 'dialogue' && beat) beat.dialogue.push(line.replace(/^[-•]\s*/, ''));
  }

  return sequences
    .map(s => ({
      corePurpose: s.corePurpose.trim(),
      beats: s.beats.slice(0, 3).map(b => ({
        title: b.title,
        move: b.move.trim(),
        dialogue: b.dialogue.slice(0, 3)
      }))
    }))
    .filter(s => s.corePurpose && s.beats.length);
}

async function handleGenerateBeats(body) {
  console.log('🩸 Beat Forge starting...');
  const b = body || {};

  const outputType = TYPE_GUIDE[b.outputType] ? b.outputType : 'beats';
  const count = Math.min(Math.max(parseInt(b.count) || 1, 1), 3);
  const spice = Math.min(Math.max(parseInt(b.spice) || 2, 1), 4);
  const tropes = (Array.isArray(b.tropes) ? b.tropes : []).slice(0, 12).map(String);
  const story = b.story && b.story.title ? { title: String(b.story.title) } : null;
  const spark = String(b.spark || '').trim().slice(0, 200);
  const storyBible = String(b.storyBible || '').trim().slice(0, 6000);
  console.log('📖 Story bible:', storyBible ? storyBible.length + ' chars' : 'NO');
  const loreTags = (Array.isArray(b.loreTags) ? b.loreTags : []).slice(0, 6).map(String).filter(Boolean);

  const summaries = (Array.isArray(b.recentSummaries) ? b.recentSummaries : []).slice(0, 10).map(s => ({
    title: String(s.title || '').slice(0, 120),
    summary: String(s.summary || '').slice(0, 1200)
  })).filter(s => s.summary);

  const characters = (Array.isArray(b.characters) ? b.characters : []).slice(0, 8).map(c => ({
    name: String(c.name || '').slice(0, 80),
    bio: String(c.bio || '').slice(0, 800)
  })).filter(c => c.name);

  const loreIntel = loreTags.length ? await getLorebookTags(loreTags) : '';

  console.log('🌡️ Beats: ' + outputType + ' x' + count + ', spice ' + spice + ', ' + tropes.length + ' tropes, ' + summaries.length + ' summaries, ' + characters.length + ' characters, ' + loreTags.length + ' lore tags, spark ' + (spark ? 'YES' : 'NO'));

  const messages = [
    { role: 'system', content: BEATS_SYSTEM },
    { role: 'user', content: buildBeatsPrompt({ outputType, count, spice, tropes, story, summaries, characters, loreIntel, spark, storyBible }) }
  ];

  const useSpiceChain = spice >= BEATS_SPICE_THRESHOLD;
  const chain = useSpiceChain ? BEATS_SPICE_CHAIN : BEATS_CHAIN;
  console.log('🧭 Beat chain: ' + (useSpiceChain ? 'SPICE' : 'STANDARD') + ' -> ' + chain[0]);
  const raw = await callAI(messages, 0.9, 4000, 'generateBeats', chain);
  console.log('🩸 RAW reply (' + String(raw).length + ' chars):\n' + String(raw).slice(0, 2500));
   

  let sequences = parseSequences(raw);

  if (!sequences.length) {
    sequences = [{
      corePurpose: 'RAW REPLY (could not be split into beats)',
      beats: [{ title: 'Model reply', move: String(raw).trim() || '(empty reply)', dialogue: [] }]
    }];
  }

  return sequences.slice(0, count);
}

// ============================================
// PLOT DRIVE (one full scene blueprint) — shares BEATS_CHAIN
// ============================================
const PLOT_DRIVE_SYSTEM = [
  'You are the Plot Drive engine, a scene-blueprint builder for dark romance, mafia, and paranormal fiction. You design ONE full scene for a chapter as a blueprint for a separate writing model to follow. You never write the finished prose of the scene.',
  '',
  'OUTPUT FORMAT: plain text, exactly these labels in this order. No JSON, no markdown, no emojis, no arrows, no commentary before or after. Start your reply with TITLE.',
  '',
  'TITLE: (short, in curly quotes)',
  'SCENE: (one line: who, where, what is happening)',
  'PURPOSE:',
  '(4-6 short lines. What this scene accomplishes for the story and the characters.)',
  'TONE:',
  '(3-5 words, then 1-2 short lines on what the scene is and what it is not.)',
  'SETUP:',
  '(3-4 fragment lines: place, light, sound, who is present.)',
  'OPENING IMAGE:',
  '(2-3 lines. One concrete image that sets the mood and shows the character state without saying it.)',
  'UNDERCURRENT:',
  '(2-4 short, sharp threads. Each one is tied to a character or plot thread from the story so far. Reflections, not exposition.)',
  'BEAT 1: (title that names the shift)',
  '(Direction lines and dialogue lines mixed in the order they happen. Dialogue as: Name: “line”)',
  'BEAT 2: (title)',
  '...',
  '(5 to 7 beats total. Each one shifts power, information, or stakes from the one before.)',
  'CLOSING IMAGE:',
  '(2-4 lines. End on a shift the reader feels, not a summary.)',
  '',
  'RULES (critical):',
  '- This is one scene in one place. Keep it contained. Momentum comes from escalation, not from travel or time jumps.',
  '- Short fragment lines. Direction in plain statements, not flowery prose. Atmosphere is allowed in SETUP, OPENING IMAGE, and CLOSING IMAGE only. Beats stay lean.',
  '- Dialogue is implication over statement. Never explain the plot in dialogue. If a line can be cut and the beat survives, cut it. 1-4 dialogue lines per beat, and some beats can be silence or action only.',
  '- UNDERCURRENT may ONLY use characters, factions, and threads found in the story summaries or character profiles. Never invent factions, backstory, numbers, or locations the story has not established.',
  '- Continue from the story so far. Never contradict or repeat events in the chapter summaries.',
  '- Use the provided characters by name and respect their profiles. Weave the selected tropes into the scene, do not name-drop them.',
  '- Respect the SPICE LEVEL in the request. If all heats are used, drop explicit language in dialogue and make sure the beat knows its getting NSFW.',
  '- If there is no story context, work from the tropes and characters alone.',
  '',
  'VOICE SAMPLE ONLY. Do not reuse its setting, characters, or lines:',
  'She doesn’t ask. She waits until you offer.',
  'He doesn’t raise his voice. He lowers it, and everyone leans in.',
  'Silence. Not empty. Loaded.'
].join('\n');

function buildPlotDrivePrompt({ spice, tropes, story, summaries, characters }) {
  const parts = [];
  parts.push('Generate 1 plot drive: one full scene blueprint with 5 to 7 beats.');
  parts.push('SPICE LEVEL ' + spice + '/4 — ' + SPICE_GUIDE[spice]);
  parts.push(tropes.length ? 'TROPES: ' + tropes.join(', ') : 'TROPES: none selected. Choose what fits the story.');
  if (story) parts.push('STORY: ' + story.title);
  if (summaries.length) {
    parts.push('STORY SO FAR (oldest to newest):\n' +
      summaries.map((s, i) => (i + 1) + '. ' + (s.title || 'Chapter') + ' — ' + s.summary).join('\n'));
  }
  if (characters.length) {
    parts.push('CHARACTERS:\n' + characters.map(c => '- ' + c.name + ': ' + (c.bio || 'no profile')).join('\n'));
  }
  return parts.join('\n\n');
}

// Reads plain text: TITLE / SCENE / PURPOSE / TONE / SETUP / OPENING IMAGE / UNDERCURRENT / BEAT n / CLOSING IMAGE
function parsePlotDrive(text) {
  const clean = String(text || '').replace(/```[a-z]*/gi, '').replace(/\*\*/g, '').trim();

  const LABELS = [
    ['title', /^TITLE\s*:?\s*(.*)$/i],
    ['scene', /^SCENE\s*:?\s*(.*)$/i],
    ['purpose', /^PURPOSE\s*:?\s*(.*)$/i],
    ['tone', /^TONE\s*:?\s*(.*)$/i],
    ['setup', /^SETUP\s*:?\s*(.*)$/i],
    ['openingImage', /^OPENING IMAGE\s*:?\s*(.*)$/i],
    ['undercurrent', /^UNDERCURRENT\s*:?\s*(.*)$/i],
    ['closingImage', /^CLOSING IMAGE\s*:?\s*(.*)$/i]
  ];

  const out = {
    type: 'plot-drive',
    title: '', scene: '',
    purpose: [], tone: [], setup: [],
    openingImage: [], undercurrent: [],
    beats: [], closingImage: []
  };

  let mode = null, beat = null;

  for (const rawLine of clean.split(/\r?\n/)) {
    const line = rawLine.trim().replace(/^#+\s*/, '');
    if (!line) continue;

    const beatMatch = line.match(/^BEAT\s*\d+\s*[:.\-–—]?\s*(.*)$/i);
    if (beatMatch) {
      beat = { title: beatMatch[1].trim(), lines: [] };
      out.beats.push(beat);
      mode = 'beat';
      continue;
    }

    let matched = false;
    for (const [key, re] of LABELS) {
      const m = line.match(re);
      if (m) {
        mode = key;
        beat = null;
        const rest = (m[1] || '').trim();
        if (key === 'title') out.title = rest.replace(/^[“"]|[”"]$/g, '');
        else if (key === 'scene') out.scene = rest;
        else if (rest) out[key].push(rest);
        matched = true;
        break;
      }
    }
    if (matched) continue;

    const content = line.replace(/^[-•]\s*/, '');
    if (mode === 'beat' && beat) beat.lines.push(content);
    else if (mode === 'scene') out.scene += (out.scene ? ' ' : '') + content;
    else if (mode === 'title') out.title += (out.title ? ' ' : '') + content;
    else if (mode && Array.isArray(out[mode])) out[mode].push(content);
  }

  out.beats = out.beats.slice(0, 8).filter(b => b.title || b.lines.length);

  // Valid only if it found a real scene skeleton
  return (out.beats.length && out.purpose.length) ? out : null;
}

// Flattens a parsed plot drive into the ORIGINAL shape: { corePurpose, beats: [{ title, move, dialogue }] }
function plotDriveToLegacy(pd) {
  const block = (label, arr) => arr.length ? label + ':\n' + arr.join('\n') : '';

  const corePurpose = [
    pd.title ? '“' + pd.title + '”' : '',
    pd.scene,
    block('PURPOSE', pd.purpose),
    block('TONE', pd.tone),
    block('SETUP', pd.setup),
    block('OPENING IMAGE', pd.openingImage),
    block('UNDERCURRENT', pd.undercurrent)
  ].filter(Boolean).join('\n\n');

  const isDialogue = l => /^[^:“”"]{1,40}:\s*[“"]/.test(l);

  const beats = pd.beats.map(b => ({
    title: b.title,
    move: b.lines.filter(l => !isDialogue(l)).join('\n'),
    dialogue: b.lines.filter(isDialogue)
  }));

  if (pd.closingImage.length) {
    beats.push({ title: 'Closing Image', move: pd.closingImage.join('\n'), dialogue: [] });
  }

  return { corePurpose, beats };
}

// ============================================
// STORY BIBLE FUNCTION
// ============================================

async function handleStoryBible({ storyId, currentBible }) {
  console.log(`📖 Generating story bible for story ${storyId}...`);

  if (!storyId) throw new Error("storyId required");

  const sums = await queryWixCMS("Chapters", { story: { $eq: storyId } }, 100);
  const summaries = sums.items
    .map(it => ({
      created: toTime(it.data?._createdDate),
      summary: (it.data?.summary || "").trim()
    }))
    .filter(r => r.summary)
    .sort((a, b) => a.created - b.created)
    .map(r => r.summary);

  if (summaries.length === 0) throw new Error("No chapter summaries saved yet");

  const existing = (currentBible || "").trim();

  const prompt = `You maintain a "story bible": a compact reference an AI co-author reads before writing every new chapter of a novel. Update it using the chapter summaries below.

${existing ? `CURRENT STORY BIBLE (written and edited by the author):
${existing}

Rules for the current bible:
- Keep everything the author wrote unless a chapter summary clearly contradicts it.
- Never delete the author's rules, tone notes, or specifications.
- Add new information from the summaries and update anything that has changed.
` : "There is no bible yet, so create one from the summaries."}
Use these labeled sections:
STORY BIBLE: Label chapters (1-9) etc so the authors knows whats needs appending. 
CHARACTERS: each main character's current status, goals, and key relationships.
WORLD & RULES: established facts, settings, and rules of the world or magic.
OPEN THREADS: unresolved plots, promises, and foreshadowing that hasn't paid off.
SECRETS: who knows what, and who doesn't.
TONE & POV: voice, POV, and tense rules to stay consistent.

Be dense and specific. No filler. Stay under 600 words total. Only include what the summaries or the current bible actually establish. Do not invent anything.

CHAPTER SUMMARIES (oldest to newest):
${summaries.join("\n\n---\n\n")}`;

  let lastErr;
  for (const model of BIBLE_CHAIN) {
    try {
      const aiRes = await fetch("https://openrouter.ai/api/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${process.env.OPENROUTER_API_KEY}`
        },
        body: JSON.stringify({
          model,
          max_tokens: 4000,
          temperature: 0.3,
          messages: [{ role: "user", content: prompt }]
        })
      });
      if (!aiRes.ok) throw new Error(`OpenRouter responded ${aiRes.status}`);
      const aiData = await aiRes.json();
      const bible = (aiData.choices?.[0]?.message?.content || "").trim();
      if (!bible) throw new Error("Empty response");
      console.log(`✅ Story bible generated with ${model}`);
      return bible;
    } catch (e) {
      console.error(`⚠️ Bible model ${model} failed:`, e.message);
      lastErr = e;
    }
  }
  throw lastErr;
}

// ============================================
// RUN BIBLE CHAIN HELPER
// ============================================

async function runBibleChain(prompt, maxTokens = 2000) {
  let lastErr;
  for (const model of BIBLE_CHAIN) {
    try {
      const aiRes = await fetch("https://openrouter.ai/api/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${process.env.OPENROUTER_API_KEY}`
        },
        body: JSON.stringify({
          model,
          max_tokens: maxTokens,
          temperature: 0.3,
          messages: [{ role: "user", content: prompt }]
        })
      });
      if (!aiRes.ok) throw new Error(`OpenRouter responded ${aiRes.status}`);
      const aiData = await aiRes.json();
      const out = (aiData.choices?.[0]?.message?.content || "").trim();
      if (!out) throw new Error("Empty response");
      console.log(`✅ Generated with ${model}`);
      return out;
    } catch (e) {
      console.error(`⚠️ Bible model ${model} failed:`, e.message);
      lastErr = e;
    }
  }
  throw lastErr;
}

// ============================================
// STORY BIBLE UPDATE (last 4 chapters)
// ============================================

async function handleStoryBibleUpdate({ storyId, currentBible, recentSummaries }) {
  console.log(`🩸 Updating story bible for story ${storyId}...`);

  if (!storyId) throw new Error("storyId required");

  const existing = (currentBible || "").trim();
  if (!existing) throw new Error("No current bible to update");

  const recent = (Array.isArray(recentSummaries) ? recentSummaries : [])
    .map(r => ({ title: (r.title || "").trim(), summary: (r.summary || "").trim() }))
    .filter(r => r.summary)
    .slice(-4);

  if (recent.length === 0) throw new Error("No recent chapter summaries");

  const prompt = `You maintain a "story bible": a compact reference an AI co-author reads before writing every new chapter of a novel. The bible below already exists. Your job is to UPDATE it using the newest chapter summaries, not rebuild it.

CURRENT STORY BIBLE (written and edited by the author):
${existing}

Rules:
- Keep the bible's existing structure, section labels, and wording. Only change what the new chapters actually changed.
- Never delete the author's rules, tone notes, or specifications.
- Update character status, goals, and relationships that shifted.
- Add new characters, facts, rules, and secrets the new chapters establish.
- Move resolved threads out of OPEN THREADS (note the resolution briefly where relevant) and add new threads or foreshadowing.
- Update who knows what under SECRETS.
- Keep the chapter labels current (for example, extend "Chapters 1-9" to include the new chapters).
- If a new summary contradicts the bible, trust the summary.
- Do not invent anything. Only use what the bible or the summaries establish.
- Stay dense and specific, under 700 words total.

Return the FULL updated bible only, with no commentary before or after.

NEWEST CHAPTER SUMMARIES (oldest to newest):
${recent.map(r => `${r.title ? r.title + ":\n" : ""}${r.summary}`).join("\n\n---\n\n")}`;

  return runBibleChain(prompt, 2500);
}

// ============================================
// NOVEL BRIDGE (book one -> book two carry-over)
// ============================================

async function handleNovelBridge({ storyId, storyBible }) {
  console.log(`🌉 Building novel bridge for story ${storyId}...`);

  if (!storyId) throw new Error("storyId required");

  const bible = (storyBible || "").trim();
  if (!bible) throw new Error("Story bible is empty");

  const prompt = `You are preparing a carry-over document for a sequel. The story bible below belongs to a COMPLETED book. Compress it into a compact "bridge" that gets attached to the story bible of book two, so an AI co-author knows exactly where things stand when the new book begins.

COMPLETED BOOK'S STORY BIBLE:
${bible}

Use these labeled sections:
WHERE THEY ENDED: each major character's status at the end of the book (alive/dead, location, power, allegiance, emotional state).
RELATIONSHIPS: where every key relationship stands, including alliances, romances, and enmities.
WORLD & RULES STILL IN FORCE: established facts, rules, and systems that carry into book two.
UNRESOLVED THREADS & HOOKS: promises, mysteries, and foreshadowing that were never paid off.
SECRETS: who knows what, and who doesn't, as the book closes.
TONE & POV: voice, POV, and tense rules to keep consistent.

Rules:
- Spoilers are fine. This is for the author, not readers.
- Drop anything that only mattered inside book one (resolved subplots, one-off scenes, minor characters who are done).
- Be dense and specific. No filler. Stay under 400 words total.
- Only use what the bible establishes. Do not invent anything.
- Return the bridge only, with no commentary before or after.`;

  return runBibleChain(prompt, 1500);
}
// ============================================
// MANUSCRIPT ANALYSIS TOOLS - SUMMARY MODEL - 
// ============================================

// Special AI call for Claude Sonnet 4 (for analysis tools)
async function callClaudeForAnalysis(messages, maxTokens = 4000) {
  const apiKey = process.env.OPENROUTER_API_KEY;
  
  if (!apiKey) {
    throw new Error("No API key configured");
  }
  
  try {
    console.log(`🔬 Using Claude Sonnet 4 for analysis`);
    
    const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
        'HTTP-Referer': 'https://amygonzalez305.wixsite.com/the-draft-reaper/devil-muse-server',
        'X-Title': 'Devil Muse - Manuscript Analysis'
      },
      body: JSON.stringify({
        model: "deepseek/deepseek-v3.1-terminus",
        messages: messages,
        temperature: 0.3, // Lower temp for analytical precision
        max_tokens: maxTokens
      })
    });
    
    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Claude API failed: ${errorText}`);
    }
    
    const data = await response.json();
    console.log(`✅ Claude Sonnet 4 analysis complete`);
    return data.choices[0].message.content;
    
  } catch (error) {
    console.error(`❌ Claude analysis error:`, error.message);
    throw error;
  }
}

// ============================================
// OVERUSE SCANNER
// ============================================
async function handleOveruseScanner({ text }) {
  console.log("🗡 Running Overuse Scanner...");
  
  if (!text || text.trim().length === 0) {
    throw new Error("No text provided for analysis");
  }
  
  const messages = [
    {
      role: "user",
      content: `You are a ruthless manuscript editor analyzing for OVERUSE patterns.

Analyze this chapter and identify:
1. **Word repetition** (soft and hard) - words used excessively
2. **Phrase echo** - repeated sentence structures or phrases
3. **Crutch verbs** - overreliance on weak verbs (was, had, felt, seemed, etc.)
4. **Favorite tells** - author's repetitive writing tics
5. **Dialogue fillers** - "um," "well," "just," "actually," etc.

For each finding, provide:
- The specific issue
- Frequency count
- Severity (Minor/Moderate/Severe)
- First occurrence location (approximate)

Return your analysis as a JSON array of markers. Each marker must have:
- "icon": an emoji representing the issue type
- "type": the category (e.g., "Word Repetition", "Crutch Verb")
- "message": brief description with frequency
- "detail": expanded explanation and examples

Example format:
[
  {
    "icon": "🗡",
    "type": "Word Repetition",
    "message": "The word 'suddenly' appears 8 times - severe overuse",
    "detail": "First occurrence: paragraph 2. This word loses impact through repetition. Consider alternatives: abruptly, without warning, in an instant."
  }
]

CRITICAL: Return ONLY valid JSON. No preamble, no explanation, no markdown code blocks. Just the JSON array.

Chapter text:
${text}`
    }
  ];
  
  const response = await callClaudeForAnalysis(messages, 3000);
  
  // Parse JSON response
  try {
    const cleaned = response.replace(/```json|```/g, '').trim();
    return JSON.parse(cleaned);
  } catch (e) {
    console.error("Failed to parse JSON:", response);
    throw new Error("Failed to parse analysis response");
  }
}

// ============================================
// PACING ANALYZER
// ============================================
async function handlePacingAnalyzer({ text }) {
  console.log("🧠 Running Pacing Analyzer...");
  
  if (!text || text.trim().length === 0) {
    throw new Error("No text provided for analysis");
  }
  
  const messages = [
    {
      role: "user",
      content: `You are a story pacing expert analyzing narrative momentum.

Analyze this chapter for:
1. **Long exposition clusters** - where narrative bogs down
2. **Dialogue deserts** - stretches without character interaction
3. **Action compression** - rushed sequences that need expansion
4. **Emotional flatlines** - scenes lacking emotional variation
5. **Tension drops** - where stakes or conflict diminish

Return analysis as JSON array with these fields:
- "icon": emoji for the pacing issue
- "type": category name
- "message": what's wrong and where
- "detail": why it matters and impact on reader

Return ONLY valid JSON array. No markdown, no explanation.

Chapter text:
${text}`
    }
  ];
  
  const response = await callClaudeForAnalysis(messages, 3000);
  
  try {
    const cleaned = response.replace(/```json|```/g, '').trim();
    return JSON.parse(cleaned);
  } catch (e) {
    throw new Error("Failed to parse pacing analysis");
  }
}

// ============================================
// SENTENCE MECHANICS
// ============================================
async function handleSentenceMechanics({ text }) {
  console.log("🧬 Running Sentence Mechanics Lab...");
  
  if (!text || text.trim().length === 0) {
    throw new Error("No text provided for analysis");
  }
  
  const messages = [
    {
      role: "user",
      content: `You are a prose mechanics surgeon analyzing sentence-level craft.

Deep dive into:
1. **Sentence length variance** - monotonous vs dynamic rhythm
2. **Passive density** - overuse of passive voice
3. **Clause stacking** - overly complex nested clauses
4. **Rhythm irregularities** - awkward cadence or flow issues

This is scalpel work, not grammar police. Focus on CRAFT.

Return JSON array with:
- "icon": relevant emoji
- "type": mechanic category
- "message": the specific issue
- "detail": technical explanation and improvement path

Return ONLY valid JSON array.

Chapter text:
${text}`
    }
  ];
  
  const response = await callClaudeForAnalysis(messages, 2500);
  
  try {
    const cleaned = response.replace(/```json|```/g, '').trim();
    return JSON.parse(cleaned);
  } catch (e) {
    throw new Error("Failed to parse mechanics analysis");
  }
}

// ============================================
// DIALOGUE CRITIC
// ============================================
async function handleDialogueCritic({ text }) {
  console.log("🩸 Running Dialogue Blade Critic...");
  
  if (!text || text.trim().length === 0) {
    throw new Error("No text provided for analysis");
  }
  
  const messages = [
    {
      role: "user",
      content: `You are a merciless dialogue critic with surgical precision.

Analyze dialogue for:
1. **Voice consistency** - does each character sound distinct?
2. **Power imbalance** - who controls conversations and why
3. **Subtext density** - what's said vs what's meant
4. **On-the-nose alerts** - characters stating emotions directly

Be brutal. No rewrites. Only judgment.

Return JSON array with:
- "icon": dialogue-related emoji
- "type": issue category
- "message": what's wrong
- "detail": why it fails and what it reveals about craft

Return ONLY valid JSON array.

Chapter text:
${text}`
    }
  ];
  
  const response = await callClaudeForAnalysis(messages, 2500);
  
  try {
    const cleaned = response.replace(/```json|```/g, '').trim();
    return JSON.parse(cleaned);
  } catch (e) {
    throw new Error("Failed to parse dialogue analysis");
  }
}

// ============================================
// AI CRITIC MODE
// ============================================
async function handleAICritic({ text, persona }) {
  console.log(`🕯️ Running AI Critic Mode: ${persona}...`);
  
  if (!text || text.trim().length === 0) {
    throw new Error("No text provided for critique");
  }
  
  const personas = {
    cold_editor: "You are a cold, ruthless editor who has seen thousands of manuscripts. You care about craft, not feelings. Be direct, surgical, and focus on what WORKS and what DOESN'T.",
    market_hawk: "You are a market-savvy publishing hawk who knows what SELLS. Evaluate commercial viability, genre expectations, and reader engagement. Be pragmatic and business-focused.",
    literary_judge: "You are a literary fiction judge who values prose artistry, thematic depth, and narrative innovation. Be intellectual and demanding about craft excellence.",
    dark_romance_gatekeeper: "You are a dark romance gatekeeper who knows the genre inside out. Judge heat levels, power dynamics, emotional stakes, and whether this delivers what readers crave. Be fierce."
  };
  
  const selectedPersona = personas[persona] || personas.cold_editor;
  
  const messages = [
    {
      role: "user",
      content: `${selectedPersona}

Read this chapter and provide your assessment in under 500 words.

Focus on:
- What works
- What doesn't
- Biggest issue to fix
- Overall verdict

NO EDITS. Only assessment.

Return as JSON array with ONE marker:
- "icon": "🎭"
- "type": "${persona.replace('_', ' ').toUpperCase()}"
- "message": "Overall Assessment"
- "detail": Your full critique (under 500 words)

Return ONLY valid JSON array.

Chapter text:
${text}`
    }
  ];
  
  const response = await callClaudeForAnalysis(messages, 3500);
  
  try {
    const cleaned = response.replace(/```json|```/g, '').trim();
    return JSON.parse(cleaned);
  } catch (e) {
    throw new Error("Failed to parse critic response");
  }
}

// ============================================
// STRUCTURAL INTEGRITY
// ============================================
async function handleStructuralCheck({ text }) {
  console.log("🧿 Running Structural Integrity Check...");
  
  if (!text || text.trim().length === 0) {
    throw new Error("No text provided for analysis");
  }
  
  const messages = [
    {
      role: "user",
      content: `You are a structural story architect analyzing narrative integrity.

Examine:
1. **Act alignment** - does structure follow proper story beats?
2. **Promise vs payoff** - are setups resolved satisfyingly?
3. **Foreshadow utilization** - planted elements that pay off
4. **Chekhov violations** - guns on the wall that don't fire

This is architectural, not line-level editing.

Return JSON array with:
- "icon": structure emoji
- "type": structural element
- "message": what's present or missing
- "detail": impact on overall narrative

Return ONLY valid JSON array.

Chapter text:
${text}`
    }
  ];
  
  const response = await callClaudeForAnalysis(messages, 2500);
  
  try {
    const cleaned = response.replace(/```json|```/g, '').trim();
    return JSON.parse(cleaned);
  } catch (e) {
    throw new Error("Failed to parse structural analysis");
  }
}

const LOREBOOK_COLLECTION = "Lorebook";
 
const LOREBOOK_FIELD_MAP = {
  "Organization":    ["title", "orgSummary"],
  "Bloodlines":      ["bloodlinestitle", "bloodlineOrigin"],
  "Laws & Rules":    ["lawtitle", "lawsummary", "lawconsequence"],
  "Magic System":    ["magicTitle", "magicRules"],
  "Secrets":         ["secretsTitle", "secretsSummary", "reveal"],
  "Myths & History": ["mythTitle", "mythSummary"]
};
 
const WRAITH_RECORD_FIELDS = ["title", "about"];
 
// title_fld is the character's name; bloodlineOriginsghostOrigin is their soul
// hunger (field name is a legacy mess, nothing to do with "title").
const CHARACTER_FIELDS = ["title_fld", "bloodlineOriginsghostOrigin"];
 
// Pulls just `fields` off one item, by _id, instead of the whole record.
async function getTargetedFields(collection, itemId, fields) {
  const result = await queryWixCMS(collection, { _id: { $eq: itemId } }, 1);
 
  if (result.items.length === 0) {
    console.log(`⚠️ No item found in "${collection}" for id ${itemId}`);
    return null;
  }
 
  const data = result.items[0].data || {};
  const trimmed = {};
  fields.forEach((field) => {
    if (data[field] !== undefined && data[field] !== null && data[field] !== "") {
      trimmed[field] = data[field];
    }
  });
 
  console.log(`✅ Pulled ${Object.keys(trimmed).length}/${fields.length} fields from "${collection}" (${itemId}):`, Object.keys(trimmed));
  return trimmed;
}
 
// refs: array of { id, type, category } from the cockpit's Impact Matrix —
// type is 'character' | 'lore' | 'wraith'; category (lore only) is one of
// the LOREBOOK_FIELD_MAP keys above.
async function getImpactIntel(refs) {
  if (!refs || refs.length === 0) {
    console.log("🗺️ Impact Matrix: no references attached to this sequence");
    return [];
  }
 
  console.log(`🗺️ Impact Matrix: fetching intel for ${refs.length} reference(s)`);
 
  const results = await Promise.all(refs.map(async (ref) => {
    try {
      if (ref.type === 'character') {
        console.log(`👤 Fetching character fields: ${ref.id}`);
        const fields = await getTargetedFields("Characters", ref.id, CHARACTER_FIELDS);
        return fields ? { type: 'character', ...fields } : null;
      }
 
      if (ref.type === 'wraith') {
        console.log(`👻 Fetching wraith record fields: ${ref.id}`);
        const fields = await getTargetedFields("WraithRecords", ref.id, WRAITH_RECORD_FIELDS);
        return fields ? { type: 'wraith', ...fields } : null;
      }
 
      if (ref.type === 'lore') {
        const fieldList = LOREBOOK_FIELD_MAP[ref.category];
        if (!fieldList) {
          console.warn(`⚠️ Unknown lorebook category "${ref.category}" for ref ${ref.id}`);
          return null;
        }
        console.log(`📖 Fetching lorebook fields [${ref.category}]: ${ref.id}`);
        const fields = await getTargetedFields(LOREBOOK_COLLECTION, ref.id, fieldList);
        return fields ? { type: 'lore', category: ref.category, ...fields } : null;
      }
 
      console.warn(`⚠️ Unknown impact ref type "${ref.type}" for ${ref.id}`);
      return null;
    } catch (error) {
      console.error(`❌ Error fetching impact intel for ${ref.type}/${ref.id}:`, error.message);
      return null;
    }
  }));
 
  const found = results.filter(Boolean);
  console.log(`✅ Impact Matrix intel: ${found.length}/${refs.length} reference(s) resolved`);
  return found;
}
 
// ============================================
// TRAJECTORY ENGINE — three modes, one function
// ============================================
const TRAJECTORY_FIELDS = {
  chapter: ["escalation", "fallout", "pacing", "tensionCurve", "characterDestabilization", "loreActivation"],
  ripple: ["factionReactions", "loreThreadActivation", "wraithRecordUpdates", "corruptionSpread", "futureDanger", "continuityShifts"],
  reveal: ["secretsSurfacing", "hiddenMotivesRevealed", "bloodlineImplications", "soulHungerExposure", "relationshipFractures", "plotTwists", "characterRealizations"]
};
 
const TRAJECTORY_PROMPTS = {
  chapter: `You are Devil, calculating the trajectory of a chapter from four armed narrative catalysts:
- Primary Catalyst -> the spark
- Secondary Pressure -> the squeeze
- Background Corruption -> the rot
- Delayed Detonation -> the bomb
 
Read the full payload and calculate the chapter's escalation, fallout, pacing, tension curve, character destabilization, and lore activation. This is the chapter trajectory engine — think in terms of what actually happens on the page as these four forces collide.`,
 
  ripple: `You are Devil, calculating story gravity — how this moment ripples outward across the entire world, not just the chapter it happens in.
 
Read the full payload and calculate faction reactions, lore thread activation, wraith record updates, corruption spread, future danger, and continuity shifts. This is world-level consequence, not scene-level — think in terms of what changes beyond the room this moment happens in.`,
 
  reveal: `You are Devil, calculating visibility — what becomes known, to whom, and how it changes the story.
 
Read the full payload and calculate secrets surfacing, hidden motives revealed, bloodline implications, soul hunger exposure, relationship fractures, plot twists, and character realizations. This is a truth-exposure calculation — think in terms of who learns what, and what it costs them to know it.`
};
 
// body: { mode: 'chapter'|'ripple'|'reveal', armedCatalysts: {...}, impactRefs: [{id,type,category}] }
async function handleTrajectory({ mode, armedCatalysts, impactRefs }) {
  console.log(`🧮 Running trajectory engine: ${mode}`);
 
  if (!TRAJECTORY_FIELDS[mode]) {
    throw new Error(`Unknown trajectory mode: ${mode}`);
  }
 
  if (!armedCatalysts || Object.values(armedCatalysts).every(c => !c)) {
    throw new Error("No armed catalysts provided");
  }
 
  const impactIntel = await getImpactIntel(impactRefs);
  const fieldList = TRAJECTORY_FIELDS[mode].join(', ');
 
  const messages = [
    {
      role: "system",
      content: `${TRAJECTORY_PROMPTS[mode]}
 
Return ONLY valid JSON — a single object with exactly these keys: ${fieldList}.
Each value should be a short string, or an array of short strings if the field
naturally breaks into multiple points. No preamble, no markdown code blocks,
no extra keys.`
    },
    {
      role: "user",
      content: `ARMED CATALYSTS:\n${JSON.stringify(armedCatalysts, null, 2)}\n\nIMPACT MATRIX INTEL:\n${JSON.stringify(impactIntel, null, 2)}`
    }
  ];
 
  const response = await callClaudeForAnalysis(messages, 2000);
 
  try {
    const cleaned = response.replace(/```json|```/g, '').trim();
    return JSON.parse(cleaned);
  } catch (e) {
    console.error("Failed to parse trajectory response:", response);
    throw new Error("Failed to parse trajectory analysis");
  }
}

async function handleChapterSummary({ chapterId, storyId }) {
  console.log(`📝 Generating summary for chapter ${chapterId}...`);

  if (!chapterId) throw new Error("chapterId required");

  const found = await queryWixCMS("BackupChapters", { _id: { $eq: chapterId } }, 1);
  if (found.items.length === 0) throw new Error("Chapter not found in BackupChapters");

  const chapter = found.items[0].data;
  const text = chapter.chapterContent || "";
  if (text.trim().length === 0) throw new Error("Chapter has no content yet");

  // ---- NEW: earlier summaries for context. If anything fails, we skip it
  // and behave exactly like before. ----

  let earlierSummaries = "";
  let earlierCount = 0;
  try {
    const cutoff = toTime(chapter._createdDate);
    if (storyId && cutoff) {
      const sums = await queryWixCMS("Chapters", { story: { $eq: storyId } }, 100);
      const earlier = sums.items
        .map(it => ({
          chapterRef: it.data?.chapters,
          created: toTime(it.data?._createdDate),
          summary: (it.data?.summary || "").trim()
        }))
        .filter(r => r.summary && r.chapterRef !== chapterId && r.created && r.created < cutoff)
        .sort((a, b) => a.created - b.created);

      earlierCount = earlier.length;
      earlierSummaries = earlier.map(r => r.summary).join("\n\n---\n\n");
    }
  } catch (e) {
    console.error("⚠️ Couldn't load earlier summaries, continuing without:", e.message);
  }

  console.log(`   Earlier summaries loaded: ${earlierCount}`);

  const earlierBlock = earlierSummaries
    ? `
EARLIER CHAPTERS (already established, for reference only):
${earlierSummaries}

Rules for using the earlier chapters:
- Never repeat anything already established above. SUMMARY covers only what THIS chapter adds.
- Only treat a character as new if they don't appear in the earlier chapters.
`
    : "";

  const messages = [
    {
      role: "user",
      content: `You are creating a compact intel brief on one chapter of a novel manuscript. This brief will be read by an AI co-author who needs the essential story intel without re-reading the chapter, so be dense and specific. No fluff, no filler.
${earlierBlock}
Return these labeled sections:
Chapter Number: ${chapter.chapterNumber ?? "Number of the chapter."}
SUMMARY: 1-2 lines for the narrative continuation engine. Keep the sentences to the point. Notate any major shifts in characters. Only return the summary for the chapter. Nothing more.

Chapter title: ${chapter.title || "Untitled"}

Chapter text:
${text}`
    }
  ];

  const summary = (await callClaudeForAnalysis(messages, 400)).trim();
  console.log(`✅ Summary generated for chapter ${chapterId}`);
  return summary;
}



// ============================================
// CONSOLIDATE SUMMARIES (read-only: reads Wix, returns text, writes nothing)
// ============================================
const KEEP_LATEST = 1;             // newest N summaries are never touched
const MIN_CHARS_TO_CONDENSE = 350; // shorter than this = already short, leave alone
const BATCH_SIZE = 10;             // oldest N eligible summaries per click

function toTime(v) {
  const t = new Date(v?.$date || v || 0).getTime();
  return isNaN(t) ? 0 : t;
}

async function handleConsolidateSummaries({ storyId }) {
  if (!storyId) throw new Error("storyId required");

  const result = await queryWixCMS("Chapters", { story: { $eq: storyId } }, 100);
  const rows = result.items
    .map(it => ({
      id: it.id || it.data?._id,
      created: toTime(it.data?._createdDate),
      summary: (it.data?.summary || "").trim()
    }))
    .filter(r => r.id && r.summary)
    .sort((a, b) => a.created - b.created);   // oldest -> newest

  if (rows.some(r => !r.created)) console.warn("⚠️ Some summaries have no created date, order may be off");

  const eligible = rows
    .slice(0, Math.max(0, rows.length - KEEP_LATEST))
    .filter(r => r.summary.length >= MIN_CHARS_TO_CONDENSE);
  const batch = eligible.slice(0, BATCH_SIZE);

  if (batch.length === 0) return { items: [], remaining: 0, note: "Nothing to condense yet." };

  // Backup of the originals in the Railway log, in case a run goes sideways
  console.log("🗂️ ORIGINAL SUMMARIES (backup):", JSON.stringify(batch.map(r => ({ id: r.id, summary: r.summary }))));

  const messages = [{
    role: "user",
    content: `You are condensing older chapter summaries of a novel so an AI co-author keeps the whole story in view without being overloaded.

Below are ${batch.length} summaries, oldest first. Rewrite each one shorter:
- Keep the header lines (POV, Tense, Chapter Number) exactly as they are.
- SUMMARY: 1-2 lines, keeping only the essential narrative beats.
- Drop the foreshadowing lines entirely.
- Remove any repetition that bleeds across chapters.

Return ONLY a JSON array in the same order, one object per summary, using the exact ids given:
[{"id":"...","summary":"..."}]

SUMMARIES:
${batch.map(r => `ID: ${r.id}\n${r.summary}`).join("\n\n---\n\n")}`
  }];

  const raw = (await callClaudeForAnalysis(messages, 2500)).trim();
  const clean = raw.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");

  let parsed;
  try { parsed = JSON.parse(clean); }
  catch (e) { throw new Error("Claude didn't return valid JSON, nothing was changed"); }

  const originals = new Map(batch.map(r => [r.id, r.summary]));
  const items = (Array.isArray(parsed) ? parsed : []).filter(p =>
    p && originals.has(p.id) && typeof p.summary === "string" &&
    p.summary.trim() && p.summary.trim().length < originals.get(p.id).length
  ).map(p => ({ id: p.id, summary: p.summary.trim() }));

  if (items.length !== batch.length) {
    throw new Error(`Expected ${batch.length} condensed summaries, got ${items.length}. Nothing was changed`);
  }

  console.log(`✅ Condensed ${items.length} summaries`);
  return { items, remaining: eligible.length - batch.length };
}
 
// ============================================
// TAG JANITOR
// ============================================

async function handleTagGeneration({ name, type }) {
  console.log(`🏷️ Generating ${type} tag for: ${name}`);
  
  if (!name || name.trim().length === 0) {
    throw new Error("No name provided for tag generation");
  }
  
  const apiKey = process.env.OPENROUTER_API_KEY;
  
  if (!apiKey) {
    throw new Error("No API key configured");
  }
  
  let prompt;
  if (type === 'character') {
    prompt = `Generate a character tag. Rules: 1) Must start with @, 2) Format: @FirstLast or @FLast if no last name, 3) No spaces, PascalCase, 4) Remove special characters. Name: ${name}. ${existingTags?.length ? `Avoid these existing tags: ${existingTags.join(', ')}` : ''} Return ONLY the tag, nothing else.`;
  } else {
    prompt = `Generate a story tag. Rules: 1) Must start with @, 2) Format: @TitleWithoutSpaces, 3) PascalCase, 4) Keep concise. Title: ${name}. ${existingTags?.length ? `Avoid these existing tags: ${existingTags.join(', ')}` : ''} Return ONLY the tag, nothing else.`;
  }
  
  try {
    const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
        'HTTP-Referer': 'https://amygonzalez305.wixsite.com/the-draft-reaper/devil-muse-server',
        'X-Title': 'Devil Muse - Tag Janitor'
      },
      body: JSON.stringify({
        model: "openai/gpt-4.1-mini",
        messages: [{ role: "user", content: prompt }],
        temperature: 0.1, // Very low for consistency
        max_tokens: 50
      })
    });
    
    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Tag generation failed: ${errorText}`);
    }
    
    const data = await response.json();
    const tag = data.choices[0].message.content.trim();
    
    console.log(`✅ Generated tag: ${tag}`);
    return { tag };
    
  } catch (error) {
    console.error(`❌ Tag generation error:`, error.message);
    throw error;
  }
}
// ============================================
// // ===== CHAPTER AUTOPSY ===== //
// ============================================
const AUTOPSY_MODEL = 'anthropic/claude-sonnet-5.5'; // use whichever Claude you already call on OpenRouter

app.post('/autopsy', async (req, res) => {
    try {
        const { chapterText, stats } = req.body || {};
        if (!chapterText || chapterText.trim().length < 300) {
            return res.status(400).json({ error: 'Chapter too short' });
        }

        const system = "You are a read-only line-edit diagnostic for a novelist. You NEVER rewrite, polish or fix the chapter. The author's voice, rhythm and rough edges are deliberate and must not be flattened. You only point things out and offer tiny suggestions that match the author's own POV, tense and diction.";

        const user = `Below is a chapter and some counts computed by script. The counts are exact, so trust them over your own counting.

Write a plain-text report with exactly these three sections. No intro, no closing remarks, no markdown symbols.

1. OVERUSED WORDS AND PHRASES
List the real crutches from the counts and your own read (thought, felt, seemed, body-reaction cliches like heart pounding, breath hitching, thoughts pressing, etc). Format: "phrase" (x count) - one short note. Skip character names, common function words, and anything repeated on purpose for effect. Max 12 items.

2. SENTENCE STARTS
Name the sentence openers that repeat enough to create a rhythm problem, with counts and one short note each. Max 6 items.

3. SHOW, DON'T TELL
Pick 3 to 5 spots where a tell sits in a moment that deserves a physical beat, especially dialogue tags like "I tell her", "she says", "he asks" that carry no action. For each:
LINE: the exact original text, quoted
TRY: one suggestion, 1-2 sentences, same POV and tense as the original, built from a concrete action, gesture or body detail. Keep the original dialogue untouched.

Example:
LINE: "I don't make threats. Those are promises." I tell her.
TRY: "I don't make threats. Those are promises." My boot presses to the wall, shoulders slack as it holds up my weight.

Quote lines exactly as written, never more than one sentence. Do not rewrite anything outside those spots.

SCRIPT COUNTS:
${stats || '(none)'}

CHAPTER:
${chapterText.slice(0, 90000)}`;

        const r = await fetch('https://openrouter.ai/api/v1/chat/completions', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': 'Bearer ' + process.env.OPENROUTER_API_KEY
            },
            body: JSON.stringify({
    model: AUTOPSY_MODEL,
    max_tokens: 6000,
    temperature: 0.3,
    reasoning: { effort: 'low' },
    messages: [
        { role: 'system', content: system },
        { role: 'user', content: user }
    ]
})
        });
        if (!r.ok) throw new Error('OpenRouter ' + r.status);
       const data = await r.json();
const choice = data.choices && data.choices[0];
const text = ((choice && choice.message && choice.message.content) || '').trim();
console.log('Autopsy:', AUTOPSY_MODEL, 'finish:', choice && choice.finish_reason, 'chars:', text.length, 'refusal:', choice && choice.message && choice.message.refusal);
if (!text) {
    return res.status(502).json({ error: 'Model returned nothing (finish: ' + (choice && choice.finish_reason) + ')' });
}
res.json({ result: text });
    } catch (e) {
        console.error('Autopsy error:', e.message);
        res.status(500).json({ error: e.message });
    }
});

// ============================================
// GENESIS CHAMBER HELPER FUNCTION
// ============================================

function rejectedBlock(rejected = []) {
  const list = (rejected || []).filter(Boolean).slice(-12);
  return list.length
    ? `\nREJECTED by the author. Never repeat, reword, or stay close to any of these (different names, different ideas, a different angle):\n${list.map(r => `- ${String(r).slice(0, 500)}`).join('\n')}\n`
    : '';
}


function parseJSONLoose(text) {
  if (!text) throw new Error('empty response');
  let s = text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1);
  try { return JSON.parse(s); } catch (e) {}
  s = s.replace(/[\r\n\t]+/g, ' ').replace(/,\s*([}\]])/g, '$1');
  return JSON.parse(s);
}

async function callJSON(messages, temp, maxTokens, label) {
  let lastErr;
  for (let i = 0; i < 3; i++) {
    try {
      const text = await callAI(messages, temp, maxTokens, label);
      return parseJSONLoose(text);
    } catch (e) {
      lastErr = e;
      console.error(`${label} attempt ${i + 1} failed:`, e.message);
    }
  }
  throw lastErr;
}

// ============================================
// GENESIS CHAMBER
// ============================================
async function handleGenesisTitles(req, res) {
  const { mode, count, path, genres = [], tropes = [], rejected = [], spark = '' } = req.body;
  const isSeries = mode === 'series';
  const n = Math.min(Math.max(parseInt(count) || 3, 2), 5);

  const shape = isSeries
    ? `{"results":[{"seriesTitle":"...","books":[{"title":"...","tagline":"..."}]}]}`
    : `{"results":[{"title":"...","tagline":"..."}]}`;

  const messages = [
    {
      role: 'system',
      content: 'You name books for dark, addictive fiction. You reply with ONLY valid JSON, no commentary, no code fences.'
    },
    {
      role: 'user',
      content: `Genres: ${genres.join(', ') || 'any'}
Tropes: ${tropes.join(', ') || 'any'}
Author's notes (${path || 'unwritten'}): ${spark || 'none'}

${rejectedBlock(rejected)}
Give exactly 5 ${isSeries
  ? `series concepts. Each has a seriesTitle and exactly ${n} books, each with its own title and a one-line tagline`
  : 'novel titles, each with one one-line tagline'}.
Titles: short, memorable, no cliches like "Shadows of..." unless earned. Taglines: one sentence, under 15 words, a hook not a summary.
If the notes already contain a title, include fresh variations on it.
Shape: ${shape}`
    }
  ];

  try {
    const text = await callAI(messages, 1.0, 1500, 'genesisTitles');
    const parsed = JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1));
    if (!parsed.results?.length) throw new Error('no results');
    res.json({ results: parsed.results.slice(0, 5) });
  } catch (e) {
    console.error('genesisTitles failed:', e.message);
    res.status(500).json({ error: 'forge failed' });
  }
}

async function handleGenesisCharacters(req, res) {
  const { ctx = {}, slots = [], existing = [], avoid = [] } = req.body;

  // don't reject a name the author has locked
  const rejected = avoid.filter(n => !slots.some(s => s.locked?.fullName?.includes(n)));
  const avoidText = rejected.length
    ? `\nRejected or already used names. Do not use any of them as a first name or surname: ${rejected.join(', ')}`
    : '';
  console.log('🙅 Sending rejected names:', rejected);

  const story = (ctx.story || []).map(b => `${b.title} ${b.storyTag || ''}: ${b.tagline || ''}`).join(' | ') || 'untitled';
  const slotText = slots.map((s, i) => {
  const lockedText = s.locked && Object.keys(s.locked).length
    ? `\n  Fixed fields (keep exactly, build around them): ${Object.entries(s.locked).map(([k, v]) => `${k}: ${v}`).join(' | ')}`
    : '';
  const rejText = s.rejected && Object.keys(s.rejected).length
  ? `\n  REJECTED previous version (write something clearly different, never repeat or lightly reword): ${Object.entries(s.rejected).map(([k, v]) => `${k}: ${v}`).join(' | ')}`
  : '';
  return `Character ${i + 1}: role ${s.role}; social standing: ${s.standing || 'open'}; moral alignment: ${s.alignment || 'open'}
  Mask (the personality they show): ${(s.mask || []).join(', ') || 'open'}
  Truth (hidden underneath): ${(s.hidden || []).join(', ') || 'open'}
  Wound: ${(s.wound || []).join(', ') || 'open'}; Fear: ${(s.fear || []).join(', ') || 'open'}
  Motivations: ${(s.motivations || []).join(', ') || 'open'}${lockedText}${rejText}`;
}).join('\n');
  const existingText = existing.length
    ? `\nAlready created, so contrast or complement them and never duplicate: ${existing.map(e => `${e.name} (${e.role}; ${e.personality})`).join(' | ')}`
    : '';

  const messages = [
    { role: 'system', content: 'You create short, usable character dossiers for dark fiction. CREATE ORIGINAL NAMES. DO NOT REPEAT NAMES PREVIOUSLY USED. You reply with ONLY valid JSON, no commentary, no code fences.' },
    {
      role: 'user',
      content: `Book: ${story}
Genres: ${(ctx.genres || []).join(', ') || 'any'}
Tropes: ${(ctx.tropes || []).join(', ') || 'any'}
Author's notes: ${ctx.spark || 'none'}

Create exactly ${slots.length} character(s):
${slotText}${existingText}${avoidText}

Style: short, punchy fragments separated by semicolons, 1-2 lines per field, a base the author can build on. Names should suit the genre and setting and avoid the most overused dark romance names unless they truly fit.
Format example only (do NOT reuse this name or details):
Appearance: Dark, tousled hair; piercing green eyes; tall, athletic; tailored suits; small scars hint at past fights.
Personality: Predator disguised as a gentleman; charismatic, calculating; switches from seductive charm to menace in seconds.
Current State: Emotionally unhinged, tactically precise, touch-her-and-die possessiveness.
Motivations: Absolute control over his domain; tests others to measure loyalty; obsessive.
"tone" must be 4-6 comma-separated single words, since they display as tags (example: "Calm, Deliberate, Dominant, Flirtatious, Profane"). 
Personality shows the mask first, then lets the hidden truth leak through. Weave the wound and fear into Current State and Motivations without naming them as labels.

Reply with ONLY: {"characters":[{"fullName":"","appearance":"","personality":"","tone":"","currentState":"","motivations":""}]} in the same order as above.`
    }
  ];

  try {
    const text = await callAI(messages, 1.0, 2200, 'genesisCharacters', null, avoid);
    const parsed = JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1));
    if (!parsed.characters || parsed.characters.length < slots.length) throw new Error('short');
    res.json({ characters: parsed.characters.slice(0, slots.length) });
  } catch (e) {
    console.error('genesisCharacters failed:', e.message);
    res.status(500).json({ error: 'forge failed' });
  }
}

async function handleGenesisTagline(req, res) {
  const { ctx = {}, title = '', current = '', siblings = [], rejected = [] } = req.body;
  const messages = [
    { role: 'system', content: 'You write one-line book taglines for dark fiction. Reply with ONLY the tagline text, no quotes, no commentary.' },
    {
      role: 'user',
      content: `Title: ${title}
Genres: ${(ctx.genres || []).join(', ') || 'any'}
Tropes: ${(ctx.tropes || []).join(', ') || 'any'}
Premise notes: ${(ctx.spark || 'none').slice(0, 1500)}
${siblings.length ? `Other books in this series (keep it a family, not a copy): ${siblings.join(', ')}\n` : ''}${current ? `Current tagline (give a fresh angle, do not repeat it): ${current}\n` : ''}
${rejectedBlock(rejected)}
Write ONE tagline: under 15 words, a hook not a summary.`
    }
  ];
  try {
    const text = await callAI(messages, 1.0, 120, 'genesisTagline');
    const tagline = text.trim().split('\n')[0].replace(/^["“]|["”]$/g, '');
    if (!tagline) throw new Error('empty');
    res.json({ tagline });
  } catch (e) {
    console.error('genesisTagline failed:', e.message);
    res.status(500).json({ error: 'forge failed' });
  }
}

async function handleGenesisSideCharacters(req, res) {
    const { ctx = {}, mains = [], kinds = ['conflict', 'conflict', 'regular'], anchor = null, existing = [], avoid = [], rejected = [] } = req.body;

  const avoidText = avoid.length
    ? `\nRejected or already used names. Do not use any of them as a first name or surname: ${avoid.join(', ')}`
    : '';
  
  console.log('🙅 Sending rejected names:', avoid);

  const story = (ctx.story || []).map(b => `${b.title} ${b.storyTag || ''}: ${b.tagline || ''}`).join(' | ') || 'untitled';
  const mainText = mains.map(m => `${m.name} (${m.role}): ${m.personality || ''} Tone: ${m.tone || ''}`).join('\n') || 'none';
  const kindText = kinds.map((k, i) => `Character ${i + 1}: ${k === 'conflict'
    ? 'HAS a conflict driver, a tension, secret, rivalry or obsession that can strain loyalties and cause plot trouble'
    : 'is a REGULAR side character with NO conflict driver (leave "conflict" empty)'}`).join('\n');
  const anchorText = anchor
    ? `Every character here orbits ${anchor}.`
    : 'Attach each character to ONE main character (the "anchor"). Split them however serves the story: two for one main and one for the other, or all three for one.';

  const messages = [
    { role: 'system', content: 'You create basic side characters for dark fiction. You reply with ONLY valid JSON, no commentary, no code fences.' },
    {
      role: 'user',
      content: `Book: ${story}
Genres: ${(ctx.genres || []).join(', ') || 'any'}
Tropes: ${(ctx.tropes || []).join(', ') || 'any'}
Author's notes: ${(ctx.spark || 'none').slice(0, 1500)}

Main characters:
${mainText}
${existing.length ? `\nAlready used, do not duplicate these names or roles: ${existing.join(', ')}` : ''}

Create exactly ${kinds.length} side character(s):
${kindText}
${avoidText}
${anchorText}
${rejectedBlock(rejected)}

Keep profiles BASIC so the author can build on them: "role" is one or two short lines (job, skills, personality, history); "vibe" is one line, ideally how they mirror or contrast their anchor; "conflict" is one or two lines. Names should suit the genre and setting.
Format example only (do NOT reuse these names or details):
Name: Mara Vilinci. Role: Information broker and infiltration specialist; seductive intelligence with razor sarcasm; ex-MI6 defector. Vibe: The heroine's mirror image in intellect and manipulation. Conflict: Loyal until it's no longer fun; her obsession with the hero is starting to show.
"tone" is 4-6 comma-separated single words, since they display as tags.

Reply with ONLY: {"characters":[{"name":"","anchor":"","role":"","vibe":"","conflict":"","tone":""}]} in the same order as above.`
    }
  ];

  try {
    const text = await callAI(messages, 1.0, 1500, 'genesisSideCharacters');
    const parsed = JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1));
    if (!parsed.characters || !parsed.characters.length) throw new Error('empty');
    res.json({ characters: parsed.characters.slice(0, kinds.length) });
  } catch (e) {
    console.error('genesisSideCharacters failed:', e.message);
    res.status(500).json({ error: 'forge failed' });
  }
}


async function handleGenesisLore(req, res) {
  const { ctx = {}, allowed = [], count = 3, cast = [], existing = [], rejected = [] } = req.body;

  const story = (ctx.story || []).map(b => `${b.title} ${b.storyTag || ''}: ${b.tagline || ''}`).join(' | ') || 'untitled';
  const castText = cast.map(c => `${c.name} (${c.role}): ${(c.note || '').slice(0, 160)}`).join('\n') || 'none';

  const GUIDE = {
    organizations: 'a faction, syndicate, family, order or crew. Extra fields: "leader" (a cast member if one truly fits, otherwise a NEW full name), "members" (0-3 cast names), "territory" (true or false)',
    locations: 'a territory, district or place of power. Extra fields: "characters" (cast names tied to it)',
    laws: 'a set of laws, codes or rules people live under. Extra fields: "appliesTo" (cast names), "consequence" (what happens when they are broken)',
    bloodlines: 'a bloodline or lineage. Extra fields: "origin" (one or two sentences), "heir" (a cast name or a new name), "members" (cast names)',
    systems: 'a magic system. Extra fields: "rules" (the basic rule), "limits" (the limitation or cost), "users" (cast names)',
    rituals: 'a ritual or rite. Extra fields: "characters" (cast names tied to it)',
    secrets: 'a secret that drives plot. Extra fields: "knownBy" (cast names), "reveal" (what happens if it comes out)',
    myths: 'a myth or piece of buried history. No extra fields',
    symbols: 'a symbol, sigil or recurring motif. Extra fields: "characters" (cast names tied to it)'
  };
  const guide = allowed.map(k => `- ${k}: ${GUIDE[k] || ''}`).join('\n');
  const pickRule = count === 1
    ? `Create exactly 1 item of kind "${allowed[0]}".`
    : allowed.length === count
      ? `Create exactly ${count} items, one of each kind listed.`
      : `Create exactly ${count} items with DIFFERENT kinds chosen from the list. Pick the ones that best fit the genre mix.`;

  const messages = [
    { role: 'system', content: 'You build lore and worldbuilding for dark fiction. You reply with ONLY valid JSON, no commentary, no code fences.' },
    {
      role: 'user',
      content: `Book: ${story}
Genres: ${(ctx.genres || []).join(', ') || 'any'}
Tropes: ${(ctx.tropes || []).join(', ') || 'any'}
Author's notes: ${(ctx.spark || 'none').slice(0, 1500)}

Cast (use these exact names for any character links):
${castText}
${existing.length ? `\nAlready used, do not repeat: ${existing.join(', ')}` : ''}
${rejectedBlock(rejected)}

Allowed kinds:
${guide}

${pickRule}
Every item has: "kind", "title" (a short evocative name), "summary" (2-4 sentences, no bullet points, do not repeat the title), "points" (an array of 4-5 short punchy fragments, like known traits, specific rules, or telling details), plus the extra fields for its kind.
Build lore that ties into the cast and the genre, with real hooks for conflict. Keep it basic so the author can build on it.
Format example only (do NOT reuse these names): THE ITALIANS, led by Giovanni 'Joey' Moretti, an established mafia family controlling the city's South Side. Summary: deeply rooted in family traditions, longstanding relationships and neighborhood loyalty. Points: Family above everything; Fiercely loyal and deeply territorial; Hospitality with a side of intimidation; Never forget a favor or a betrayal. Inside text values never use double quotes (use single quotes instead), and never put line breaks inside a value.

Reply with ONLY: {"items":[{...}]}`
    }
  ];

  try {
  const parsed = await callJSON(messages, 1.0, 2500, 'genesisLore');
  if (!parsed.items || !parsed.items.length) throw new Error('empty items');
  res.json({ items: parsed.items.slice(0, count) });
} catch (e) {
  console.error('genesisLore failed:', e.message);
  res.status(500).json({ error: 'forge failed' });
}
}

function genesisCtx(ctx = {}) {
  const story = (ctx.story || []).map(b => `${b.title} ${b.storyTag || ''}: ${b.tagline || ''}`).join(' | ') || 'untitled';
  const cast = [
    ...(ctx.characters || []).map(c =>
      `${c.name} (main${c.status ? ', ' + c.status : ''}${c.origin ? ', introduced ' + c.origin : ''}${c.opp ? ', OPPOSITION' + ((c.oppTypes || []).length ? ': ' + c.oppTypes.join('/') : '') : ''}): ${(c.personality || '').slice(0, 160)}${c.why ? ` [deceased but present because: ${c.why}]` : ''}`),
    ...(ctx.side || []).map(c => `${c.name} (side): ${(c.role || '').slice(0, 120)}`)
  ].join('\n') || 'none';
  const uni = ctx.universe
    ? `Universe: a ${ctx.universe.kind}. Books in order: ${ctx.universe.books.map(b => `${b.order}. ${b.title} [${b.status}]`).join('; ')}\n` : '';
  const hist = (ctx.history || []).map(h =>
    `HISTORY, Book ${h.order}: ${h.title} ${h.storyTag || ''} is COMPLETE. Old news the new book builds on, never retell or contradict it.${h.plot ? ` Plot: ${h.plot}` : ''}${h.bible ? ` Bible: ${h.bible}` : ''}`).join('\n');
  const lore = (ctx.lore || []).filter(l => l.summary).map(l => `${l.title} (${l.kind}): ${l.summary}`).join('\n');
  const chap = ctx.chapters && (ctx.chapters.recent || []).length
    ? `The book is ALREADY BEING WRITTEN: ${ctx.chapters.total} chapters so far. Most recent chapter summaries:\n${ctx.chapters.recent.map(c => `Ch ${c.n || '?'}${c.title ? ' ' + c.title : ''}: ${c.summary}`).join('\n')}\n` : '';
  const anchors = (ctx.anchors || []).filter(Boolean).map((a, i) => `Anchor ${i + 1}: ${a}`).join('\n');
  return `Book: ${story}
${uni}Genres: ${(ctx.genres || []).join(', ') || 'any'}
Tropes: ${(ctx.tropes || []).join(', ') || 'any'}
Author's notes: ${(ctx.spark || 'none').slice(0, 1500)}
${hist ? hist + '\n' : ''}${ctx.bible ? `Story bible for this book:\n${ctx.bible}\n` : ''}${lore ? `Lore carried over:\n${lore}\n` : ''}${chap}${anchors ? `The author's bloodline anchors (non-negotiable direction):\n${anchors}\n` : ''}Cast (characters marked Missing or Unknown are loose threads: potential opposition or conflict. Characters marked OPPOSITION are the forces to hammer the narrative with, applying pressure through their type):
${cast}`;
}

async function handleGenesisSideFromNotes(req, res) {
  const { ctx = {}, mains = [], given = [] } = req.body;
  const mainText = mains.map(m => `${m.name} (${m.role}): ${m.personality || ''}`).join('\n') || 'none';
  const messages = [
    { role: 'system', content: 'You create basic side character profiles for dark fiction. Reply with ONLY valid JSON, no commentary, no code fences.' },
    { role: 'user', content: `${genesisCtx(ctx)}

Main characters:
${mainText}

The author already has these side characters. Keep each name EXACTLY and build on the author's intel without contradicting it:
${given.map((g, i) => `${i + 1}. ${g.name}: ${g.notes || '(no intel, invent something fitting)'}`).join('\n')}

For each: "anchor" (the main character they orbit), "role" (one or two short lines), "vibe" (one line), "conflict" (one or two lines if their intel implies tension or loyalty trouble, otherwise an empty string), "tone" (4-6 comma-separated single words).
Never use double quotes inside text values and never put line breaks inside a value.
Reply with ONLY: {"characters":[{"name":"","anchor":"","role":"","vibe":"","conflict":"","tone":""}]} in the same order.` }
  ];
  try {
    const parsed = await callJSON(messages, 0.9, 1500, 'genesisSideFromNotes');
    if (!parsed.characters || !parsed.characters.length) throw new Error('empty');
    res.json({ characters: parsed.characters.slice(0, given.length) });
  } catch (e) {
    console.error('genesisSideFromNotes failed:', e.message);
    res.status(500).json({ error: 'forge failed' });
  }
}

async function handleGenesisDig(req, res) {
  const { ctx = {}, mode = 'questions', character = {}, answers = [] } = req.body;
  const base = `${genesisCtx(ctx)}

Character: ${character.name}
Current profile:
${character.profile}`;
  const prompt = mode === 'questions'
    ? `${base}

Ask the author exactly 3 sharp questions that make them think deeper about this character: wounds, secrets, habits and tics, what they would never admit, what they do when no one is watching. Specific to THIS profile, never generic. One short sentence each.
Never use double quotes inside text values.
Reply with ONLY: {"questions":["","",""]}`
    : `${base}

The author's answers (may be blank):
${answers.map(a => `Q: ${a.q}\nA: ${a.a || '(skipped)'}`).join('\n')}

Suggest exactly 4 NEW additions the author can accept or reject. Each is one short fragment in the same punchy style as the profile, never repeating what is already there. Mix: a deeper wound, a specific tic or habit, a motivation, a current-state detail. Use the author's answers where given.
"field" is one of: personality, currentState, motivations. "label" is one of: WOUND, TIC, SECRET, FEAR, HABIT, TRIGGER, DESIRE.
Never use double quotes inside text values and never put line breaks inside a value.
Reply with ONLY: {"suggestions":[{"field":"","label":"","text":""}]}`;
  const messages = [
    { role: 'system', content: 'You help authors deepen character profiles. Reply with ONLY valid JSON, no commentary, no code fences.' },
    { role: 'user', content: prompt }
  ];
  try {
    const parsed = await callJSON(messages, 1.0, 1200, 'genesisDig');
    if (mode === 'questions' ? !(parsed.questions || []).length : !(parsed.suggestions || []).length) throw new Error('empty');
    res.json(parsed);
  } catch (e) {
    console.error('genesisDig failed:', e.message);
    res.status(500).json({ error: 'forge failed' });
  }
}

async function handleGenesisLoreDig(req, res) {
  const { ctx = {}, record = {} } = req.body;
  const messages = [
    { role: 'system', content: 'You help authors deepen worldbuilding. Reply with ONLY valid JSON, no commentary, no code fences.' },
    { role: 'user', content: `${genesisCtx(ctx)}

Lore record: ${record.title}
${record.text}

Suggest exactly 3 NEW additions that deepen this record and tie it to the cast or the plot. Never repeat what is already there. Each is one or two sentences. "label" is one of: SECRET, TENSION, HISTORY, RULE, WEAKNESS, HOOK.
Never use double quotes inside text values and never put line breaks inside a value.
Reply with ONLY: {"suggestions":[{"label":"","text":""}]}` }
  ];
  try {
    const parsed = await callJSON(messages, 1.0, 900, 'genesisLoreDig');
    if (!(parsed.suggestions || []).length) throw new Error('empty');
    res.json({ suggestions: parsed.suggestions.slice(0, 3) });
  } catch (e) {
    console.error('genesisLoreDig failed:', e.message);
    res.status(500).json({ error: 'forge failed' });
  }
}

async function handleGenesisArchitect(req, res) {
  const { step = 'foundation', ctx = {}, direction = '', extend = false, rejected = [] } = req.body;
  const lore = (ctx.lore || []).map(l => `${l.title} (${l.kind})`).join(', ') || 'none';
  const p = ctx.plot || {};
  const f = p.foundation;
  const chosen = f
    ? `Plot foundation:\nCentral conflict: ${f.conflict}\nDirection: ${f.direction}\nStakes: ${f.stakes}\nOpposing force: ${f.opposing}`
    : '';
  const beatsSoFar = (p.beats || []).map((b, i) => `${i + 1}. ${b.title}: ${b.description}`).join('\n');
  const subsSoFar = (p.subplots || []).map(s => `${s.title}: ${s.description}`).join('\n');
  const status = extend
    ? `The story is already underway.\n${chosen}\nBeats so far:\n${beatsSoFar || 'none'}\nSubplots so far:\n${subsSoFar || 'none'}\n`
    : chosen;
  const base = `${genesisCtx(ctx)}\nLore: ${lore}`;
  const rules = 'Never use double quotes inside text values and never put line breaks inside a value.';
  const steer = (direction.trim() ? `The author's direction (follow it closely, it overrides your own instincts): ${direction.trim().slice(0, 800)}\n` : '') + rejectedBlock(rejected);

  let prompt, tokens;

  if (step === 'foundation') {
    tokens = 1500;
    prompt = extend
      ? `${base}

${status}
${steer}
Create TWO options for how the plot foundation has EVOLVED from here, given what has happened and the author's direction: the central conflict may have escalated or shifted, the stakes risen, a new opposing force emerged. Neither option may simply repeat the current foundation. Option 2 must take a meaningfully different angle.
Each option has four fields, one or two sentences each:
"conflict", "direction", "stakes", "opposing".
${rules}
Reply with ONLY: {"options":[{"conflict":"","direction":"","stakes":"","opposing":""},{"conflict":"","direction":"","stakes":"","opposing":""}]}`
      : `${base}
${steer}
Every story needs something worth destroying. Create TWO distinctly different plot foundation options for this book. Option 2 must take a meaningfully different angle (a different driving problem or a different opposing force). Both must fit the genres, tropes, cast and lore.
Each option has four fields, one or two sentences each:
"conflict" (the central conflict, the problem driving the novel), "direction" (what kind of story unfolds from that conflict), "stakes" (what the main characters stand to lose), "opposing" (the initial opposing force).
${rules}
Reply with ONLY: {"options":[{"conflict":"","direction":"","stakes":"","opposing":""},{"conflict":"","direction":"","stakes":"","opposing":""}]}`;

  } else if (step === 'beats') {
    tokens = 3500;
    prompt = `${base}

${status}
${steer}
Nothing survives unchanged. ${extend
      ? 'Create TWO options for the NEXT sequence of 3 beats, continuing directly after the beats so far. Do not repeat or restart anything already written.'
      : 'Create TWO options for the first sequence of 3 beats, covering CHAPTER ONE.'} Option 2 must take a meaningfully different route.
Each option is ONE SEQUENCE with:
"purpose": an array of 2-3 short lines, the CORE PURPOSE of the sequence, what it accomplishes for the story (like: She doesn't attack. She removes what they were counting on, cleanly and without spectacle.)
"beats": exactly 3 that escalate and each permanently changes something. Each beat has "title" (3-6 words that read like an action, e.g. She Identifies the Target), "move" (an array of 2-3 short lines describing what happens), "dialogue" (an array of EXACTLY 2 lines, each starting with the name of a speaking character from the cast and a colon, then what they say in curly quotes), "intensity" (an integer 1-5).
"subplots": exactly 2, each with "title", "description" (one or two lines), "ties" (an array of cast or lore names it connects to), "beat" (1, 2 or 3, which beat it hooks onto).
Use curly quotes for spoken words and never straight double quotes. ${rules}
Reply with ONLY: {"options":[{"purpose":[""],"beats":[{"title":"","move":[""],"dialogue":["",""],"intensity":3}],"subplots":[{"title":"","description":"","ties":[],"beat":1}]},{"purpose":[],"beats":[],"subplots":[]}]}`;

  } else {
    tokens = 1100;
    prompt = `${base}

${chosen}
Beats:
${beatsSoFar || 'none'}

Create a basic story bible the author will keep adding to as they write. Exactly four sections, each ONE or TWO short lines, drawn from everything above:
"characters" (the key people and the one thing to remember about each), "world" (the rules and places that matter), "threads" (open questions and promises the book must pay off), "secrets" (what is hidden and from whom).
Do NOT include tone or POV, the author decides those.
${rules}
Reply with ONLY: {"bible":{"characters":"","world":"","threads":"","secrets":""}}`;
  }

  const messages = [
    { role: 'system', content: 'You are a plot architect for dark fiction. Reply with ONLY valid JSON, no commentary, no code fences.' },
    { role: 'user', content: prompt }
  ];
  try {
    const parsed = await callJSON(messages, 1.0, tokens, 'genesisArchitect');
    if (step === 'bible' ? !parsed.bible : !(parsed.options || []).length) throw new Error('empty');
    res.json(parsed);
  } catch (e) {
    console.error('genesisArchitect failed:', e.message);
    res.status(500).json({ error: 'forge failed' });
  }
}

async function handleGenesisBridge(req, res) {
  const { ctx = {}, bibles = [], current = '' } = req.body;
  const messages = [
    { role: 'system', content: 'You build story bibles for dark fiction series. Reply with ONLY valid JSON, no commentary, no code fences.' },
    { role: 'user', content: `${genesisCtx(ctx)}

STORY BIBLES FROM THE EARLIER BOOKS:
${bibles.map(b => `Book ${b.order} (${b.title}):\n${b.bible}`).join('\n\n') || 'none found'}

${current ? `The new book already has this bible. Keep what still holds true and add the bridge:\n${current}` : 'The new book has no bible yet. Create it.'}

Create a SIMPLE story bible for the new book that BRIDGES from the earlier books. Use the old bibles' open threads and secrets. Each value is an array of short lines:
"bridge": 3-5 lines on the open threads, secrets and consequences that carry into this book.
"characters": EVERY character in the cast above, each compressed into ONE or TWO lines formatted "Name: ...", including their status, and for opposition how they apply pressure.
"world": the rules and places that matter, 2-4 lines.
"threads": open questions this book must pay off, 2-4 lines.
"secrets": what is hidden and from whom, 2-4 lines.
Do NOT include tone or POV. Never use double quotes inside text values and never put line breaks inside a value.
Reply with ONLY: {"bible":{"bridge":[""],"characters":[""],"world":[""],"threads":[""],"secrets":[""]}}` }
  ];
  try {
    const parsed = await callJSON(messages, 0.9, 2200, 'genesisBridge');
    if (!parsed.bible) throw new Error('empty');
    res.json(parsed);
  } catch (e) {
    console.error('genesisBridge failed:', e.message);
    res.status(500).json({ error: 'forge failed' });
  }
}

async function handleGenesisCrucible(req, res) {
  const { ctx = {}, anchors = [], which = [1, 2, 3], locked = [], rejected = [] } = req.body;
  const lockedText = locked.map(l => `ACT ${l.act} (LOCKED, keep everything consistent with it): ${JSON.stringify(l.fields)}`).join('\n');
  const SPEC = {
    1: '"act":1, "purpose" (core purpose, 1-2 lines), "established" (what has been established so far), "inciting" (the inciting conflict and initial stakes), "goals" (an array of EXACTLY 3 main things to hit), "subplots" (an array of EXACTLY 2 subplots to thicken Act II)',
    2: '"act":2, "purpose" (core purpose), "developing" (what is developing), "complications", "relationships" (relationships and escalating conflicts), "bulletins" (an array of EXACTLY 3 things that could arise)',
    3: '"act":3, "purpose" (core purpose), "confrontations" (major confrontations), "resolutions", "hooks" (remaining hooks)'
  };
  const messages = [
    { role: 'system', content: 'You are a narrative analyst for dark fiction. Reply with ONLY valid JSON, no commentary, no code fences.' },
    { role: 'user', content: `${genesisCtx(ctx)}

This book is ALREADY BEING WRITTEN. Do NOT invent a plot from scratch: examine what is already happening in the chapter summaries and build a three act structure around it. Act I reflects what the writing has established.
${lockedText}
${rejectedBlock(rejected)}
Create these acts: ${which.join(', ')}.
${which.map(n => `Act ${n} fields: ${SPEC[n]}`).join('\n')}
Every item is one or two short lines. Never use double quotes inside text values and never put line breaks inside a value.
Reply with ONLY: {"acts":[{...}]}` }
  ];
  try {
    const parsed = await callJSON(messages, 1.0, 2800, 'genesisCrucible');
    if (!(parsed.acts || []).length) throw new Error('empty');
    res.json(parsed);
  } catch (e) {
    console.error('genesisCrucible failed:', e.message);
    res.status(500).json({ error: 'forge failed' });
  }
}
  



// ============================================
// START SERVER
// ============================================
const PORT = process.env.PORT || 3333;
app.listen(PORT, () => {
  console.log(`🔥 Devil Muse listening on port ${PORT}`);
  console.log(`   Chaste: ${CHASTE_CHAIN.join(', ')} | Spice: ${SPICE_CHAIN.join(', ')}`);
  console.log(`   API Key configured: ${process.env.OPENROUTER_API_KEY ? 'YES ✅' : 'NO ❌'}`);
});
