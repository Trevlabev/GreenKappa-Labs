(function () {
  "use strict";

  const CONFIG = window.GREENKAPPA_ARCANA_CONFIG || {};
  const KNOWLEDGE = window.TABLEARC_KNOWLEDGE || null;
  const ASSET_ROOT = "/assets/arcana/";
  const IS_RED_PAGE = Boolean(document.body && document.body.classList.contains("red-page"));


  // Studio portfolio is the public reference; legacy TableArc live AI remains explicitly scoped.
  let studioPortfolio = null;
  const studioReady = fetch("/data/products.json", {cache:"no-cache"})
    .then(function(response) { if (!response.ok) throw new Error("Portfolio unavailable"); return response.json(); })
    .then(function(data) { if (!Array.isArray(data.products)) throw new Error("Invalid portfolio"); studioPortfolio = {...data,products:data.products.filter(p=>p.visibility!=="unlisted")}; return studioPortfolio; })
    .catch(function() { return null; });
  const studioRoutes = {interactive:"/#interactive", games:"/card-games/", worlds:"/worlds/", tools:"/tools/"};
  function normalized(value) { return String(value || "").toLowerCase().replace(/[^a-z0-9]+/g," ").trim(); }
  function matchProducts(question) {
    if (!studioPortfolio) return [];
    const q = " " + normalized(question) + " ";
    const matches = studioPortfolio.products.map(function(p) {
      const score = p.aliases.reduce(function(best, alias) {
        const a = normalized(alias);
        return a && q.indexOf(" " + a + " ") >= 0 ? Math.max(best,a.length) : best;
      },0);
      return {p:p,score:score};
    }).filter(function(entry){return entry.score>0;}).sort(function(a,b){return b.score-a.score;});
    // Avoid treating the original as a second match when RED was explicitly named.
    if (matches.some(function(x){return x.p.id==="tablearc-red";}) && /table\s*arc red/.test(normalized(question)) && !/original|compare|difference|versus/.test(q)) return matches.filter(function(x){return x.p.id!=="tablearc";}).map(function(x){return x.p;});
    return matches.map(function(x){return x.p;});
  }
  function studioAnswer(question, priorHistory) {
    const q = normalized(question);
    if (!studioPortfolio) return {answer:"The public studio reference could not load. Explore GreenKappa Labs at https://greenkappalabs.art/ or email GreenkappaLabs@gmail.com.",products:[]};
    let products = matchProducts(question);
    if (!products.length && /^(what|how|can|is|does|where|when|why|and|tell|more|it|that)/.test(q) && /\b(it|that|this|they|more|its|them)\b/.test(q)) {
      const previous = (priorHistory || []).filter(function(m){return m.role==="user";}).slice(-1)[0];
      if(previous) products=matchProducts(previous.content);
    }
    if (products.length) {
      return {answer:products.slice(0,3).map(function(p){
        const targets = p.launchTargets ? Object.entries(p.launchTargets).map(function(x){return x[0]+": "+x[1];}).join("\n") : "";
        return p.name+" — "+p.status+".\n"+p.description+"\nAccess: "+p.access+". "+p.limits+(targets?"\n"+targets:"");
      }).join("\n\n"),products:products.slice(0,3)};
    }
    if (/\b(contact|email|youtube|channel|collaborat|founder|creator|builder)\b/.test(q)) return {answer:"GreenKappa Labs is an independent studio founded by Trevor Leininger. Contact: GreenkappaLabs@gmail.com. Studio YouTube: https://www.youtube.com/@GreenkappaLabs. See selected work and development notes on the website.",products:[]};
    if (/\b(play|playable|try|available|public|download|launch)\b/.test(q)) {
      const onlyGames = /\b(game|games|play)\b/.test(q) && !/\b(tools|software)\b/.test(q);
      const list=studioPortfolio.products.filter(function(p){return /public/i.test(p.access) && !/catalog/i.test(p.access) && p.division!=="media" && (!onlyGames || p.division==="games");});
      return {answer:"Available to explore: "+list.map(function(p){return p.name+" ("+p.status+")";}).join("; ")+". INKLITHLite requires authorized sign-in.",products:list};
    }
    const division = /\b(media|video|videos|essay|essays|watch)\b/.test(q)?"media":/\b(games|game|tabletop|card games)\b/.test(q)?"games":/\b(tools|software|utility|utilities)\b/.test(q)?"tools":/\b(worlds|sourcebooks|adventures)\b/.test(q)?"worlds":/\b(interactive|rpg)\b/.test(q)?"interactive":null;
    if (division) {
      const list=studioPortfolio.products.filter(function(p){return p.division===division;});
      return {answer:"GreenKappa "+division.charAt(0).toUpperCase()+division.slice(1)+": "+list.map(function(p){return p.name+" — "+p.status;}).join("; ")+".",products:list};
    }
    if (/\b(greenkappa|studio|projects|portfolio|products|who|help|hello|hi|about|what do you do)\b/.test(q)) return {answer:"I am Arcana, the GreenKappa Labs studio assistant. Strange ideas. Serious systems. The studio develops interactive RPG software, original games, tabletop worlds, creative technology, operational tools and video essays. Ask me about TableArc, INKLITH, AGENT/FAULT, KappaDex Live, other projects, access or development status.",products:[]};
    return {answer:"I don't have a verified public answer to that question. Ask about a named GreenKappa Labs project, what you can try, or how to contact the studio. I won't invent private details or unverified release claims.",products:[]};
  }
  function renderStudioSources(products) {
    const container = $("arcanaWidgetSources");
    if (!container) return;
    container.innerHTML = (products||[]).map(function(p){return '<a href="'+escapeHtml(p.route)+'">'+escapeHtml(p.name)+' · '+escapeHtml(p.status)+'</a>';}).join(" ");
    container.hidden = !(products||[]).length;
  }

  let history = [];
  let busy = false;
  let isOpen = false;
  let lastFocusedElement = null;

  function escapeHtml(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/\"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }

  function tokenize(text) {
    return String(text || "")
      .toLowerCase()
      .replace(/[^a-z0-9.+#/-]+/g, " ")
      .split(/\s+/)
      .filter(function (token) { return token.length > 2; });
  }

  function retrieve(question, limit) {
    if (!KNOWLEDGE || !Array.isArray(KNOWLEDGE.chunks)) return [];
    const terms = tokenize(question);

    return KNOWLEDGE.chunks
      .map(function (chunk) {
        const title = String(chunk.title || "").toLowerCase();
        const content = String(chunk.content || "").toLowerCase();
        const keywords = (chunk.keywords || []).join(" ").toLowerCase();
        let score = 0;

        terms.forEach(function (term) {
          if (title.indexOf(term) >= 0) score += 8;
          if (keywords.indexOf(term) >= 0) score += 6;
          score += Math.min(5, content.split(term).length - 1);
        });

        if (chunk.id === "product-thesis") score += 0.25;
        return { chunk: chunk, score: score };
      })
      .sort(function (a, b) { return b.score - a.score; })
      .slice(0, limit || 3)
      .map(function (entry) { return entry.chunk; });
  }

  function summarizeChunk(chunk) {
    const content = String(chunk.content || "").trim();
    const sentences = content.match(/[^.!?]+[.!?]+/g) || [content];
    const summary = sentences.slice(0, 2).join(" ").trim();
    return summary.length > 300 ? summary.slice(0, 297).trimEnd() + "…" : summary;
  }

  function recentUserContext(priorHistory) {
    return (Array.isArray(priorHistory) ? priorHistory : [])
      .filter(function (item) { return item && item.role === "user"; })
      .slice(-2)
      .map(function (item) { return String(item.content || ""); })
      .join(" ");
  }

  function intentText(question, priorHistory) {
    return (recentUserContext(priorHistory) + " " + String(question || "")).toLowerCase();
  }

  function sourceIds(ids) {
    const available = new Set(
      KNOWLEDGE && Array.isArray(KNOWLEDGE.chunks)
        ? KNOWLEDGE.chunks.map(function (chunk) { return chunk.id; })
        : []
    );
    return ids.filter(function (id) { return available.has(id); });
  }

  // The RED product is a separate application and must not inherit D&D claims
  // from the live TableArc guide until that backend has its own RED corpus.
  function redProjectAnswer(question) {
    const q = String(question || "").toLowerCase();
    if (/download|installer|release|available|install|buy|price|test|access/.test(q)) {
      return { answer: "TableArc RED v0.5.0 is an active development source prototype. A production-certified Windows installer and a public download are not offered on this site. Ask GreenKappa Labs for development-build access at GreenkappaLabs@gmail.com. A prior source test run reported 127 passing automated checks; installed-app and live provider acceptance remain unverified.", sources: [] };
    }
    if (/black ice|demon|vehicle|cyberware|martial|complete|finished|what.*missing|limitation/.test(q)) {
      return { answer: "TableArc RED does not yet automate the entire Cyberpunk RED ruleset. Full Black ICE/Demon operations, vehicles, many Role Abilities, cyberware and Humanity/therapy economics, and certain critical-injury effects still require GM judgment. Automated artwork is intentionally excluded for now.", sources: [] };
    }
    if (/openai|ollama|api|model|offline|provider/.test(q)) {
      return { answer: "The standalone source includes OpenAI and Ollama provider integrations. OpenAI requires the user's own API key; Ollama can serve a local or LAN model. Live production connectivity remains unverified, and the OpenAI key is intended to stay in session memory rather than being exported with campaigns.", sources: [] };
    }
    if (/difference|original|d&d|dungeon|separate|same app/.test(q)) {
      return { answer: "Original TableArc and TableArc RED are separate desktop projects. TableArc RED has its own Electron identity, profile and saves and is built specifically for the Cyberpunk RED tabletop RPG. It does not import the original D&D gameplay runtime.", sources: [] };
    }
    return { answer: "TableArc RED is GreenKappa Labs' independent, local-first Cyberpunk RED AI-GM desktop prototype. The v0.5.0 source contains free-form written GM narration, structured gigs, character and campaign records, tactical combat and medical helpers, local NET Architecture operations, 2-meter tactical maps, save/recovery features, and OpenAI/Ollama provider paths. The AI proposes state changes for review rather than silently editing the campaign. Some mechanics remain partial, and a public certified Windows installer is not yet available. For current development details, see this page or email GreenkappaLabs@gmail.com.", sources: [] };
  }

  function offlineAnswer(question, priorHistory) {
    if (IS_RED_PAGE) return redProjectAnswer(question);
    const context = intentText(question, priorHistory);

    if (/\b(fun|enjoy|enjoyable|entertaining|exciting|why play|thats fun|that's fun)\b/.test(context)) {
      return {
        answer:
          "Yes—but the fun is not the debugging or architecture. The fun is being able to try the kind of creative idea you would at a D&D table and having the game actually keep up. You can talk your way past a guard, investigate a clue, cast a spell, improvise a ridiculous plan, explore a map, or start a fight; TableArc tracks what changed so NPC reactions, resources, consequences, and later scenes follow from your choices. The goal is AI-DM freedom with the continuity and satisfying rules of a real campaign.",
        sources: sourceIds(["play-experience", "user-experience", "maps-combat", "modes"])
      };
    }

    if (/\b(what can|can you do|can i do|types of things|do with it|use cases|features|capabilities)\b/.test(context)) {
      return {
        answer:
          "You can create or import a character, generate and repair a playable adventure, run a solo or small-table session through normal language, roleplay with NPCs, investigate clues, use spells and abilities, explore spatial maps, resolve combat, save and resume the campaign, look up rules, generate recaps, and inspect the state or debug record when something goes wrong. A human DM can also use it as an assistant instead of handing over the whole table.",
        sources: sourceIds(["visitor-use-cases", "modes", "adventure-foundry", "mechanics", "maps-combat"])
      };
    }

    if (/\b(what is tablearc|what's tablearc|whats tablearc|plain english|explain tablearc)\b/.test(context)) {
      return {
        answer:
          "TableArc is a desktop AI-assisted D&D engine. You describe what your character does in normal language, while the app keeps track of the actual game—your character, the scene, NPCs, clues, maps, combat, resources, consequences, and saves. The AI supplies imagination and narration, but structured systems preserve what is true.",
        sources: sourceIds(["product-thesis", "user-experience"])
      };
    }

    if (/\b(how does|how it works|runtime|under the hood|architecture)\b/.test(context)) {
      return {
        answer:
          "You describe an action in plain language. TableArc interprets the intent, decides whether rules or a roll are needed, resolves the relevant character, scene, map, or combat systems, commits the result to canonical state, and only then asks the AI to narrate what happened. That order is what keeps a fluent answer from silently rewriting the game.",
        sources: sourceIds(["runtime-authority", "user-experience", "mechanics"])
      };
    }

    if (/\b(validated|working today|works today|implemented|finished|planned|roadmap|current state)\b/.test(context)) {
      return {
        answer:
          "[Validated] The latest supplied acceptance report proves a compact path from an empty profile through adventure generation, generated-character promotion, runtime commit, Live Play, state-derived actions, saving, and restart continuity. [Planned/active development] Longer campaigns, broader model coverage, accessibility, performance, presentation polish, and wider DM Assistant workflows still need continued hardening.",
        sources: sourceIds(["current-status", "roadmap", "adventure-foundry"])
      };
    }

    if (/\b(who built|who made|trevor|builder|developer|creator)\b/.test(context)) {
      return {
        answer:
          "TableArc is independently developed by Trevor Leininger through GreenKappa Labs. The project brings together product architecture, React/Vite/Electron development, OpenAI and Ollama integration, structured state, workflow design, testing, debugging, documentation, and interface design.",
        sources: sourceIds(["creator", "quality-method", "providers"])
      };
    }

    if (/\b(ollama|local model|offline|openai|provider|qwen)\b/.test(context)) {
      return {
        answer:
          "TableArc is designed around a generic provider layer rather than one hard-coded model. It can use hosted OpenAI models or local Ollama models, with the same provider contract serving live play, adventure generation, character repair, rules, recap, state, and debug workflows.",
        sources: sourceIds(["providers", "product-thesis"])
      };
    }

    if (/\b(d&d|dungeons|dungeon master|solo|campaign|play)\b/.test(context)) {
      return {
        answer:
          "The main experience is D&D-style solo or small-table play. You bring or create a character, enter a structured adventure, describe actions naturally, roleplay and investigate, use character abilities, move through scenes or maps, and resolve combat and consequences while the campaign remembers what happened.",
        sources: sourceIds(["play-experience", "modes", "mechanics", "maps-combat"])
      };
    }

    const query = recentUserContext(priorHistory) + " " + question;
    const top = retrieve(query, 3);
    if (!top.length) {
      return {
        answer: "I do not have enough packaged project information to answer that confidently.",
        sources: []
      };
    }

    const first = top[0];
    const second = top[1];
    return {
      answer: summarizeChunk(first) + (second ? "\n\nRelated: " + summarizeChunk(second) : ""),
      sources: top.map(function (chunk) { return chunk.id; })
    };
  }

  function markup() {
    return `
      <div id="arcanaAssistant" class="arcana-assistant" data-state="closed">
        <div id="arcanaNudge" class="arcana-assistant-nudge" role="status">
          <button id="arcanaNudgeClose" type="button" aria-label="Dismiss Ask Arcana suggestion">×</button>
          <strong>Questions about GreenKappa Labs?</strong>
          <span>Ask Arcana.</span>
        </div>

        <button id="arcanaAssistantLauncher" class="arcana-assistant-launcher" type="button"
          aria-haspopup="dialog" aria-expanded="false" aria-controls="arcanaAssistantPanel">
          <span class="arcana-launcher-avatar"><img src="${ASSET_ROOT}idle.gif" alt=""></span>
          <span class="arcana-launcher-copy"><b>Ask Arcana</b><small>GreenKappa Labs assistant</small></span>
          <i aria-hidden="true"></i>
        </button>

        <section id="arcanaAssistantPanel" class="arcana-assistant-panel" role="dialog"
          aria-modal="false" aria-labelledby="arcanaAssistantTitle" aria-hidden="true">
          <header class="arcana-assistant-header">
            <div class="arcana-assistant-identity">
              <span class="arcana-header-avatar"><img id="arcanaWidgetSprite" src="${ASSET_ROOT}idle.gif" alt=""></span>
              <span>
                <strong id="arcanaAssistantTitle">Ask Arcana</strong>
                <small id="arcanaWidgetStatus"><i></i><span>Starting guide</span></small>
              </span>
            </div>

            <label class="arcana-widget-mode">
              <span>Answer style</span>
              <select id="arcanaWidgetMode" aria-label="Arcana answer style">
                <option value="recruiter">Quick</option>
                <option value="technical">Technical</option>
              </select>
            </label>

            <button id="arcanaWidgetClear" class="arcana-widget-icon-button" type="button" title="Start a fresh conversation" aria-label="Start a fresh conversation">↻</button>
            <button id="arcanaWidgetClose" class="arcana-widget-icon-button" type="button" aria-label="Close Ask Arcana">×</button>
          </header>

          <div id="arcanaWidgetMessages" class="arcana-widget-messages" role="log" aria-live="polite" aria-relevant="additions">
            <article class="arcana-widget-message arcana">
              <div class="arcana-widget-message-avatar">A</div>
              <div class="arcana-widget-bubble">
                <strong>Arcana</strong>
                <p>Hi. I’m Arcana, the GreenKappa Labs assistant. Ask about our games, interactive worlds, creative software, operational tools, or what you can try today.</p>
              </div>
            </article>
          </div>

          <div id="arcanaWidgetPrompts" class="arcana-widget-prompts" aria-label="Suggested questions">
            <button type="button" data-arcana-widget-question="What does GreenKappa Labs make?">Explore the studio</button>
            <button type="button" data-arcana-widget-question="Which games can I play?">What can I play?</button>
            <button type="button" data-arcana-widget-question="What is INKLITH?">Explore INKLITH</button>
          </div>

          <div id="arcanaWidgetSources" class="arcana-widget-sources" hidden></div>

          <form id="arcanaWidgetForm" class="arcana-widget-form">
            <label for="arcanaWidgetInput">Ask about GreenKappa Labs</label>
            <div>
              <textarea id="arcanaWidgetInput" rows="2" maxlength="700" enterkeyhint="send"
                placeholder="Type a question…"></textarea>
              <button id="arcanaWidgetSend" type="submit" aria-label="Send question">→</button>
            </div>
            <small>Enter sends · Shift + Enter adds a line · Do not submit sensitive information</small>
          </form>
        </section>
      </div>`;
  }

  function $(id) {
    return document.getElementById(id);
  }

  function setStatus(text, state, detail) {
    const status = $("arcanaWidgetStatus");
    if (!status) return;
    status.className = state || "";
    status.title = detail || "";
    status.innerHTML = "<i></i><span>" + escapeHtml(text) + "</span>";
  }

  function setSprite(name) {
    const sprite = $("arcanaWidgetSprite");
    const launcher = document.querySelector(".arcana-launcher-avatar img");
    const source = ASSET_ROOT + name + ".gif";
    if (sprite) sprite.src = source;
    if (launcher && name !== "review") launcher.src = source;
  }

  function addMessage(role, text, pendingId) {
    const log = $("arcanaWidgetMessages");
    if (!log) return null;

    const article = document.createElement("article");
    article.className = "arcana-widget-message " + role + (pendingId ? " pending" : "");
    if (pendingId) article.id = pendingId;

    article.innerHTML =
      '<div class="arcana-widget-message-avatar">' + (role === "user" ? "You" : "A") + '</div>' +
      '<div class="arcana-widget-bubble">' +
        '<strong>' + (role === "user" ? "You" : "Arcana") + '</strong>' +
        '<p>' + escapeHtml(text) + '</p>' +
      '</div>';

    log.appendChild(article);
    log.scrollTop = log.scrollHeight;
    return article;
  }

  function updateMessage(id, text) {
    const article = $(id);
    if (!article) return;
    const paragraph = article.querySelector("p");
    if (paragraph) paragraph.textContent = text;
    article.classList.remove("pending");
    const log = $("arcanaWidgetMessages");
    if (log) log.scrollTop = log.scrollHeight;
  }

  function renderSources(ids) {
    const container = $("arcanaWidgetSources");
    if (!container) return;

    if (!ids || !ids.length || !KNOWLEDGE) {
      container.hidden = true;
      container.innerHTML = "";
      return;
    }

    const sourceMap = {};
    KNOWLEDGE.chunks.forEach(function (chunk) { sourceMap[chunk.id] = chunk; });
    container.innerHTML = ids
      .map(function (id) { return sourceMap[id]; })
      .filter(Boolean)
      .map(function (chunk) {
        return "<span>" + escapeHtml(chunk.status) + " · " + escapeHtml(chunk.title) + "</span>";
      })
      .join("");
    container.hidden = false;
  }

  function clearConversation() {
    history = [];
    const log = $("arcanaWidgetMessages");
    if (log) {
      log.innerHTML = `
        <article class="arcana-widget-message arcana">
          <div class="arcana-widget-message-avatar">A</div>
          <div class="arcana-widget-bubble">
            <strong>Arcana</strong>
            <p>Fresh conversation. Ask me about any GreenKappa Labs project, access, or public development status.</p>
          </div>
        </article>`;
    }
    renderSources([]);
    const prompts = $("arcanaWidgetPrompts");
    if (prompts) prompts.hidden = false;
    const input = $("arcanaWidgetInput");
    if (input) input.focus();
  }

  async function probeLiveGuide() {
    const endpoint = String(CONFIG.apiEndpoint || "");
    if (!endpoint || endpoint.indexOf("YOUR-ARCANA-SITE") >= 0) {
      setStatus("Live AI not connected", "offline", "Run CONNECT ASK ARCANA.cmd and publish the updated arcana-config.js file.");
      return false;
    }

    try {
      const response = await fetch(endpoint, { method: "GET", cache: "no-store" });
      const data = await response.json().catch(function () { return {}; });

      if (!response.ok) {
        setStatus("Guide endpoint needs update", "offline", data.message || ("Endpoint returned " + response.status));
        return false;
      }

      if (!data.configured) {
        setStatus("OpenAI key not configured", "offline", "The Netlify function is online, but OPENAI_API_KEY is missing from the production context.");
        return false;
      }

      setStatus("Live AI ready", "ready", "Netlify guide " + (data.version || "") + " · " + (data.model || "configured model"));
      return true;
    } catch (error) {
      setStatus("Guide endpoint unavailable", "offline", error.message || "The live guide could not be reached.");
      return false;
    }
  }

  async function postChat(payload) {
    const endpoint = String(CONFIG.apiEndpoint || "");
    if (!endpoint || endpoint.indexOf("YOUR-ARCANA-SITE") >= 0) {
      throw new Error("The live guide endpoint has not been connected yet.");
    }

    const response = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });

    const data = await response.json().catch(function () { return {}; });
    if (!response.ok) throw new Error(data.message || ("Request failed (" + response.status + ")"));
    return data;
  }

  async function ask(question) {
    if (busy) return;
    const clean = String(question || "").trim();
    const input = $("arcanaWidgetInput");
    if (!clean) {
      if (input) input.focus();
      return;
    }

    busy = true;
    const send = $("arcanaWidgetSend");
    const mode = $("arcanaWidgetMode");
    const prompts = $("arcanaWidgetPrompts");
    const priorHistory = history.slice(-6);

    if (input) input.value = "";
    if (send) send.disabled = true;
    if (prompts) prompts.hidden = true;

    addMessage("user", clean);
    history.push({ role: "user", content: clean });
    history = history.slice(-8);

    const pendingId = "arcana-widget-pending-" + Date.now();
    addMessage("arcana", "Checking the GreenKappa Labs project record…", pendingId);
    setStatus("Checking project record", "loading");
    setSprite("review");

    await studioReady;
    const matched = matchProducts(clean);
    // Only explicitly named original TableArc questions may use the legacy TableArc AI.
    // Do not transmit studio-wide history to that service.
    const originalOnly = matched.length === 1 && matched[0].id === "tablearc";
    if (!originalOnly || !CONFIG.apiEndpoint) {
      const local = studioAnswer(clean, priorHistory);
      updateMessage(pendingId, local.answer);
      renderStudioSources(local.products);
      history.push({role:"assistant",content:local.answer});
      history=history.slice(-8);
      setStatus("Studio reference", "offline", "Grounded in the public portfolio; not a live AI response.");
      setSprite("waving");
      busy=false;
      if(send) send.disabled=false;
      if(input) input.focus();
      window.setTimeout(function(){setSprite("idle");},2200);
      return;
    }
    try {
      const data = await postChat({
        question: clean,
        history: [],
        mode: mode ? mode.value : "recruiter"
      });

      const answer = String(data.answer || "I could not produce an answer.").trim();
      updateMessage(pendingId, answer);
      renderSources(data.sources || []);
      history.push({ role: "assistant", content: answer });
      history = history.slice(-8);
      setStatus("TableArc AI online", "ready", "Legacy TableArc-specific service.");
      setSprite("waving");
    } catch (error) {
      const fallback = studioAnswer(clean, priorHistory);
      updateMessage(pendingId, fallback.answer);
      renderStudioSources(fallback.products);
      history.push({ role: "assistant", content: fallback.answer });
      history = history.slice(-8);
      setStatus("Built-in guide active", "offline", error && error.message ? error.message : "The live AI request failed.");
      setSprite("failed");
    } finally {
      busy = false;
      if (send) send.disabled = false;
      if (input) input.focus();
      window.setTimeout(function () { setSprite("idle"); }, 2200);
    }
  }

  function updateBodyLock() {
    document.documentElement.classList.toggle("arcana-assistant-open", isOpen);
  }

  function openWidget(options) {
    const assistant = $("arcanaAssistant");
    const panel = $("arcanaAssistantPanel");
    const launcher = $("arcanaAssistantLauncher");
    const nudge = $("arcanaNudge");
    if (!assistant || !panel || !launcher) return;

    lastFocusedElement = document.activeElement;
    isOpen = true;
    assistant.dataset.state = "open";
    panel.setAttribute("aria-hidden", "false");
    launcher.setAttribute("aria-expanded", "true");
    if (nudge) nudge.hidden = true;
    sessionStorage.setItem("arcana-nudge-dismissed", "1");
    updateBodyLock();

    window.requestAnimationFrame(function () {
      const input = $("arcanaWidgetInput");
      if (!options || options.focus !== false) {
        if (input) input.focus();
      }
    });
  }

  function closeWidget() {
    const assistant = $("arcanaAssistant");
    const panel = $("arcanaAssistantPanel");
    const launcher = $("arcanaAssistantLauncher");
    if (!assistant || !panel || !launcher) return;

    isOpen = false;
    assistant.dataset.state = "closed";
    panel.setAttribute("aria-hidden", "true");
    launcher.setAttribute("aria-expanded", "false");
    updateBodyLock();

    if (lastFocusedElement && typeof lastFocusedElement.focus === "function") {
      lastFocusedElement.focus();
    } else {
      launcher.focus();
    }
  }

  function toggleWidget() {
    if (isOpen) closeWidget();
    else openWidget();
  }

  function bindTriggers() {
    document.querySelectorAll('a[href="#ask-arcana"], a[href$="/#ask-arcana"], [data-open-arcana]').forEach(function (trigger) {
      trigger.addEventListener("click", function (event) {
        event.preventDefault();
        openWidget();
        if (window.location.hash !== "#ask-arcana") {
          window.history.replaceState(null, "", window.location.pathname + window.location.search + "#ask-arcana");
        }
      });
    });
  }

  function initialize() {
    if (document.getElementById("arcanaAssistant")) return;
    document.body.insertAdjacentHTML("beforeend", markup());

    const launcher = $("arcanaAssistantLauncher");
    const close = $("arcanaWidgetClose");
    const clear = $("arcanaWidgetClear");
    const form = $("arcanaWidgetForm");
    const input = $("arcanaWidgetInput");
    const nudgeClose = $("arcanaNudgeClose");

    launcher.addEventListener("click", toggleWidget);
    close.addEventListener("click", closeWidget);
    clear.addEventListener("click", clearConversation);

    form.addEventListener("submit", function (event) {
      event.preventDefault();
      ask(input.value);
    });

    input.addEventListener("keydown", function (event) {
      if (event.key === "Enter" && !event.shiftKey && !event.isComposing) {
        event.preventDefault();
        ask(input.value);
      }
    });

    document.querySelectorAll("[data-arcana-widget-question]").forEach(function (button) {
      button.addEventListener("click", function () {
        ask(button.getAttribute("data-arcana-widget-question") || "");
      });
    });

    nudgeClose.addEventListener("click", function () {
      $("arcanaNudge").hidden = true;
      sessionStorage.setItem("arcana-nudge-dismissed", "1");
    });

    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && isOpen) closeWidget();
    });

    bindTriggers();

    setStatus("Loading studio reference", "loading");
    studioReady.then(function(data) {
      setStatus(data ? "Studio reference ready" : "Studio reference unavailable", "offline", "Public portfolio; live AI is currently scoped to original TableArc.");
    });

    if (sessionStorage.getItem("arcana-nudge-dismissed") === "1") {
      $("arcanaNudge").hidden = true;
    } else {
      window.setTimeout(function () {
        if (!isOpen && $("arcanaNudge")) $("arcanaNudge").classList.add("visible");
      }, 900);
    }

    if (window.location.hash === "#ask-arcana") {
      window.setTimeout(function () { openWidget({ focus: false }); }, 120);
    }

    window.addEventListener("hashchange", function () {
      if (window.location.hash === "#ask-arcana") openWidget();
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initialize, { once: true });
  } else {
    initialize();
  }
}());
