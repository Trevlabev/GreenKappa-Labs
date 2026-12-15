(function () {
  "use strict";

  const CONFIG = window.GREENKAPPA_ARCANA_CONFIG || {};
  const KNOWLEDGE = window.TABLEARC_KNOWLEDGE || null;
  const ASSET_ROOT = "/assets/arcana/";
  const IS_RED_PAGE = Boolean(document.body && document.body.classList.contains("red-page"));


  // Local, public studio reference. No automatic AI requests.
  let studioPortfolio = null;
  const studioReady = fetch("/data/products.json", {cache:"no-cache",signal:AbortSignal.timeout(8000)})
    .then(response => {if(!response.ok)throw new Error("Portfolio unavailable");return response.json();})
    .then(data => {if(!Array.isArray(data.products))throw new Error("Invalid portfolio");studioPortfolio={...data,products:data.products.filter(p=>p.visibility==="listed")};return studioPortfolio;})
    .catch(()=>null);
  const studioRoutes={interactive:"/interactive/",games:"/card-games/",worlds:"/worlds/",tools:"/tools/",media:"/media/"};
  const divisionLabels={interactive:"Interactive",games:"Games",worlds:"Worlds",tools:"Tools",media:"Media"};
  function normalized(value){return String(value||"").toLowerCase().replace(/[^a-z0-9]+/g," ").trim()}
  function matchProducts(question){
    if(!studioPortfolio)return [];
    const q=" "+normalized(question)+" ";
    const matches=studioPortfolio.products.map(p=>({p,score:[p.name,...p.aliases].reduce((best,a)=>{const v=normalized(a);return v&&q.includes(" "+v+" ")?Math.max(best,v.length):best},0)})).filter(x=>x.score>0).sort((a,b)=>b.score-a.score);
    const compare=/\b(compare|difference|versus|vs|original|both|editions)\b/.test(q);
    return matches.filter(x=>compare||!(x.p.id==="tablearc"&&matches.some(y=>["tablearc-lite","tablearc-red"].includes(y.p.id)))&&!(x.p.id==="inklith"&&matches.some(y=>["inklith-lite","inklith-motion"].includes(y.p.id)))).map(x=>x.p);
  }
  function ranked(products){return [...products].sort((a,b)=>(a.featuredRank||99)-(b.featuredRank||99))}
  function nav(label,url){return {label,url}}
  function studioAnswer(question,priorHistory,technical=false){
    const q=normalized(question);
    if(!studioPortfolio)return {answer:"The studio reference is temporarily unavailable. You can still explore the project directory or contact the studio.",products:[],links:[nav("Project directory","/discover/"),nav("Contact","/#contact")]};
    const all=studioPortfolio.products;
    let products=matchProducts(question);
    const comparison=/\b(compare|difference|versus|editions|both)\b/.test(q);
    if(comparison&&/\btable\s*arc\b/.test(q))products=all.filter(p=>["tablearc","tablearc-lite","tablearc-red"].includes(p.id));
    if(comparison&&/\binklith\b/.test(q))products=all.filter(p=>["inklith","inklith-lite","inklith-motion"].includes(p.id));
    if(!products.length&&/^(what|how|can|is|does|where|when|why|and|tell|more|it|that)/.test(q)&&/\b(it|that|this|they|more|its|them)\b/.test(q)){
      const previous=(priorHistory||[]).filter(m=>m.role==="user").slice(-1)[0];
      if(previous)products=matchProducts(previous.content);
    }
    if(products.length){
      const list=products.slice(0,3);
      return {answer:list.map(p=>p.name+" — "+p.status+".\n"+p.description+"\nAccess: "+p.access+".\n"+(technical||comparison?"Limitations: "+p.limits:"Current limitation: "+p.limits)).join("\n\n"),products:list,links:[]};
    }
    if(/\b(contact|email|collaborat\w*|founder|creator of|builder)\b/.test(q))return {answer:"GreenKappa Labs is an independent creative-technology studio founded by Trevor Leininger. Contact: "+studioPortfolio.studio.contact+".",products:[],links:[nav("Contact","/#contact"),nav("Engineering portfolio","/work/")]};
    if(/\b(engineering|case stud\w*|technical portfolio|professional portfolio|selected work)\b/.test(q))return {answer:"Explore the studio's documented engineering work, including TableArc, INKLITH and AGENT/FAULT. The case studies distinguish implementation evidence from development goals.",products:[],links:[nav("Work portfolio","/work/"),nav("TableArc","/work/tablearc/"),nav("INKLITH","/work/inklith/"),nav("AGENT/FAULT product website","https://agentfault.site/")]};
    if(/\b(connections|relationship map|studio atlas|connected ideas|project relationships)\b/.test(q))return {answer:"The Studio Atlas maps editorial themes across selected games, software, worlds and essays. Connections are interpretations, not technical dependencies.",products:[],links:[nav("Studio Atlas","/discover/connections/")]};
    if(/\b(lab notes|journal|changelog|release notes|development journal)\b/.test(q))return {answer:"Lab Notes is the studio's development journal. Consult the individual product pages for current access and limitations.",products:[],links:[nav("Lab Notes","/journal/")]};
    if(/\b(featured|flagship|strongest|working projects|recommended|recommend|start here|best projects)\b/.test(q)){
      const list=ranked(all.filter(p=>p.featuredRank));
      return {answer:"Start with our selected working projects, in studio priority order:\n"+list.map(p=>p.name+" — "+p.status+"; "+p.access).join("\n")+".",products:list,links:[nav("Project directory","/discover/")]};
    }
    if(/\b(play|playable|try|available|public|download|launch|working software)\b/.test(q)&&!/\b(essay|essays|watch|video|videos)\b/.test(q)){
      const games=/\b(game|games|play|playable)\b/.test(q)&&!/\b(software|tools)\b/.test(q);
      const list=ranked(all.filter(p=>p.featuredRank&&(games?p.experience==="play":["play","try"].includes(p.experience))));
      return {answer:(games?"For public play, start with AGENT/FAULT.":"These are the selected interactive experiences. Access varies:") +"\n"+list.map(p=>p.name+" — "+p.access+".").join("\n")+(games?"\nOther games are listed in the Games catalog.":""),products:list,links:[nav(games?"Games catalog":"Project directory",games?"/card-games/":"/discover/")]};
    }
    const division=/\b(media|video|videos|essay|essays|watch|youtube|channel)\b/.test(q)?"media":/\b(games|game|tabletop)\b/.test(q)?"games":/\b(tools|software|utilities)\b/.test(q)?"tools":/\b(worlds|sourcebooks|adventures)\b/.test(q)?"worlds":/\b(interactive|rpg)\b/.test(q)?"interactive":null;
    if(division){
      const list=ranked(all.filter(p=>p.division===division&&p.id!=="bi-panic"));
      return {answer:"GreenKappa "+divisionLabels[division]+":\n"+list.map(p=>p.name+" — "+p.status).join("\n")+".",products:list,links:[nav(divisionLabels[division]+" catalog",studioRoutes[division]),...(division==="media"?[nav("Studio YouTube",studioPortfolio.studio.youtube)]:[])]};
    }
    if(/\b(greenkappa|studio|projects|portfolio|products|who|help|hello|hi|about|what do you do)\b/.test(q))return {answer:"I'm Arcana, the GreenKappa Labs studio navigator. "+studioPortfolio.studio.tagline+" Explore original games, interactive experiences, creative software, illustrated worlds and video essays. I use the public studio registry and distinguish previews, private alphas and released material.",products:ranked(all.filter(p=>p.featuredRank)),links:[nav("Explore studio","/discover/"),nav("Work","/work/")]};
    return {answer:"I don't have a verified public answer to that question. Try a project name, a division, what you can play, or the engineering portfolio.",products:[],links:[nav("Project directory","/discover/")]};
  }
  function safeLink(url){try{const u=new URL(url,location.origin);return u.protocol==="https:"||u.origin===location.origin?u.href:null}catch{return null}}
  function renderStudioSources(products,links=[]){
    const container=$("arcanaWidgetSources");if(!container)return;
    const destinations=[];
    for(const p of products||[]){
      destinations.push(nav(p.name,p.route));
      if(p.actionUrl&&p.actionUrl!==p.route)destinations.push(nav(p.actionLabel||"Open "+p.name,p.actionUrl));
      if(p.id==="agent-fault"&&p.launchTargets?.cascade)destinations.push(nav("Play Cascade",p.launchTargets.cascade));
    }
    destinations.push(...links);
    container.replaceChildren();
    const seen=new Set();
    for(const d of destinations){
      const url=safeLink(d.url);if(!url||seen.has(url))continue;seen.add(url);
      const link=document.createElement("a");link.href=url;link.textContent=d.label;container.appendChild(link);
    }
    container.hidden=!seen.size;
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
          aria-label="Open Arcana studio navigator" aria-haspopup="dialog" aria-expanded="false" aria-controls="arcanaAssistantPanel">
          <span class="arcana-launcher-avatar"><img src="/assets/arcana/studio-navigator.svg" alt=""></span>
          <span class="arcana-launcher-copy"><b>Ask Arcana</b><small>GreenKappa Labs assistant</small></span>
          <i aria-hidden="true"></i>
        </button>

        <section id="arcanaAssistantPanel" class="arcana-assistant-panel" role="dialog"
          aria-modal="false" aria-labelledby="arcanaAssistantTitle" aria-hidden="true" inert>
          <header class="arcana-assistant-header">
            <div class="arcana-assistant-identity">
              <span class="arcana-header-avatar"><img id="arcanaWidgetSprite" src="/assets/arcana/studio-navigator.svg" alt=""></span>
              <span>
                <strong id="arcanaAssistantTitle">Arcana</strong>
                <small id="arcanaWidgetStatus"><i></i><span>Starting guide</span></small>
              </span>
            </div>

            <label class="arcana-widget-mode">
              <span>Answer style</span>
              <select id="arcanaWidgetMode" aria-label="Arcana answer style">
                <option value="recruiter">Quick</option>
                <option value="technical">Technical</option><option value="tablearc-ai">TableArc AI (online)</option>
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
                <p>Explore the studio with me. I use the public project registry, without calling an AI service by default.</p>
              </div>
            </article>
          </div>

          <div id="arcanaWidgetPrompts" class="arcana-widget-prompts" aria-label="Suggested questions">
            <button type="button" data-arcana-widget-question="What does GreenKappa Labs make?">Explore the studio</button>
            <button type="button" data-arcana-widget-question="Which games can I play?">What can I play?</button>
            <button type="button" data-arcana-widget-question="Which working projects do you recommend?">Selected projects</button><button type="button" data-arcana-widget-question="Show me the engineering portfolio">Engineering work</button><button type="button" data-arcana-widget-question="Which essays can I watch?">Watch essays</button><button type="button" data-arcana-widget-question="Explore fictional worlds">Worlds</button>
          </div>

          <div id="arcanaWidgetSources" class="arcana-widget-sources" hidden></div>

          <form id="arcanaWidgetForm" class="arcana-widget-form">
            <label for="arcanaWidgetInput">Ask about GreenKappa Labs</label>
            <div>
              <textarea id="arcanaWidgetInput" rows="2" maxlength="700" enterkeyhint="send"
                placeholder="Type a question…"></textarea>
              <button id="arcanaWidgetSend" type="submit" aria-label="Send question">→</button>
            </div>
            <small>Local studio reference by default. TableArc AI mode sends a named TableArc question to the existing online service. Do not submit sensitive information.</small>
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
    const assistant=$("arcanaAssistant");if(assistant)assistant.dataset.activity=name;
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
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(15000)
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
    const originalOnly = matched.length === 1 && matched[0].id === "tablearc" && mode?.value === "tablearc-ai";
    if (!originalOnly || !CONFIG.apiEndpoint) {
      const local = studioAnswer(clean, priorHistory, mode?.value==="technical");
      updateMessage(pendingId, local.answer);
      renderStudioSources(local.products, local.links);
      history.push({role:"assistant",content:local.answer});
      history=history.slice(-8);
      setStatus("Studio reference", "ready", "Grounded in the public portfolio; no AI request.");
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
        mode: "technical"
      });

      const answer = String(data.answer || "I could not produce an answer.").trim();
      updateMessage(pendingId, answer);
      renderSources(data.sources || []);
      history.push({ role: "assistant", content: answer });
      history = history.slice(-8);
      setStatus("TableArc AI online", "ready", "Legacy TableArc-specific service.");
      setSprite("waving");
    } catch (error) {
      const fallback = studioAnswer(clean, priorHistory, mode?.value==="technical");
      updateMessage(pendingId, fallback.answer);
      renderStudioSources(fallback.products, fallback.links);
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
    panel.inert=false;
    panel.setAttribute("aria-hidden", "false");
    launcher.inert=true;
    launcher.setAttribute("aria-expanded", "true");
    if (nudge) nudge.hidden = true;
    try {sessionStorage.setItem("arcana-nudge-dismissed", "1");} catch {}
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
    panel.inert=true;
    panel.setAttribute("aria-hidden", "true");
    launcher.inert=false;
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
      try {sessionStorage.setItem("arcana-nudge-dismissed", "1");} catch {}
    });

    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && isOpen) closeWidget();
    });

    bindTriggers();

    setStatus("Loading studio reference", "loading");
    studioReady.then(function(data) {
      setStatus(data ? "Studio reference ready" : "Studio reference unavailable", data?"ready":"offline", "Local public portfolio. Original TableArc AI is opt-in.");
    });

    // Avoid an unsolicited floating overlay; the launcher is sufficient.
    $("arcanaNudge").hidden=true;
    const currentPath=location.pathname;
    const contextQuestions=[["/tablearc/lite/","What is TableArc Lite?"],["/tablearc-red/","What is TableArc RED?"],["/tablearc/","Compare TableArc editions"],["/tools/inklith/","Compare INKLITH editions"],["/card-games/agent-fault/","What is AGENT/FAULT?"],["/media/","Which essays can I watch?"]]; 
    const contextual=contextQuestions.find(([prefix])=>currentPath.startsWith(prefix));
    if(contextual){
      const prompts=$("arcanaWidgetPrompts"),button=document.createElement("button");
      button.type="button";button.textContent="About this page";button.addEventListener("click",()=>ask(contextual[1]));prompts.prepend(button);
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
