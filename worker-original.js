// VA STUDIO — chat.vastudio.si
// Worker: va-chat (production)
//
// COPIA ÍNTEGRA DEL WORKER ORIGINAL DE CLOUDFLARE, guardada como referencia.
// No se despliega en Vercel; el proyecto de Vercel es api/chat.js.
// La clave de Groq NO está en este archivo (vivía como variable/secreto en Cloudflare).

const MAX_MSG_LENGTH = 2000;
const MAX_HISTORY_MESSAGES = 10;
const GROQ_MODEL = "openai/gpt-oss-20b";
const AI_MODEL = "@cf/meta/llama-3.3-70b-instruct-fp8-fast";
const MAX_OUTPUT_TOKENS = 1024;

const WELCOME = "Bienvenido al Agente Sintético de VA STUDIO. ¿En qué puedo asistirte hoy?";

const APP_JS = `(function () {
  var chat = document.getElementById('chat');
  var form = document.getElementById('chat-form');
  var input = document.getElementById('user-input');
  var btn = document.getElementById('send-btn');
  var historyField = document.getElementById('history-field');
  if (!chat || !form || !input || !btn) return;

  var history = [];
  try { history = JSON.parse(historyField.value || '[]'); } catch (e) { history = []; }
  if (!Array.isArray(history)) history = [];
  var MAX_HISTORY_MESSAGES = 10;

  function escapeHtml(s) {
    return String(s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function linkify(html) {
    html = html.replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer nofollow">$1</a>');
    html = html.replace(/(^|[\s(])(https?:\/\/[^\s<)]+)/g, function (m, pre, url) {
      var trail = '';
      var u = url;
      while (u.length && '.,;:!?'.indexOf(u.charAt(u.length - 1)) !== -1) {
        trail = u.charAt(u.length - 1) + trail;
        u = u.slice(0, -1);
      }
      return pre + '<a href="' + u + '" target="_blank" rel="noopener noreferrer nofollow">' + u + '</a>' + trail;
    });
    return html;
  }

  function formatText(text) {
    if (!text) return '';
    var html = escapeHtml(text);
    html = linkify(html);
    html = html.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    html = html.replace(/(^|[^*])\*([^*\n]+)\*/g, '$1<em>$2</em>');
    html = html.replace(/\n/g, '<br>');
    return html;
  }

  function addMsg(text, isUser) {
    var div = document.createElement('div');
    div.className = 'msg ' + (isUser ? 'user' : 'bot');
    if (isUser) div.textContent = text;
    else div.innerHTML = formatText(text);
    chat.appendChild(div);
    chat.scrollTop = chat.scrollHeight;
  }

  function trimHistory() {
    while (history.length > MAX_HISTORY_MESSAGES) history.shift();
    if (historyField) historyField.value = JSON.stringify(history);
  }

  function send() {
    var text = input.value.trim();
    if (!text || btn.disabled) return;

    addMsg(text, true);
    input.value = '';
    btn.disabled = true;
    btn.textContent = 'Enviando...';

    var historyToSend = history.slice(-MAX_HISTORY_MESSAGES);
    history.push({ role: "user", content: text });

    var load = document.createElement('div');
    load.className = 'msg bot loading';
    load.textContent = 'Pensando...';
    chat.appendChild(load);
    chat.scrollTop = chat.scrollHeight;

    var controller = new AbortController();
    var timeoutId = setTimeout(function () { controller.abort(); }, 30000);

    fetch("/", {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: text, history: historyToSend }),
      signal: controller.signal
    })
      .then(function (res) {
        clearTimeout(timeoutId);
        return res.text().then(function (raw) {
          var data;
          try { data = JSON.parse(raw); }
          catch (e) { data = { error: true, details: 'Respuesta no valida del servidor (HTTP ' + res.status + ').' }; }
          return { ok: res.ok, status: res.status, data: data };
        });
      })
      .then(function (r) {
        if (load.parentNode) chat.removeChild(load);
        var replyText;
        if (r.data && r.data.reply) {
          replyText = r.data.reply;
        } else if (r.status === 429) {
          replyText = (r.data && r.data.details) ? r.data.details : 'Demasiadas solicitudes. Inténtalo de nuevo en un minuto.';
        } else {
          replyText = 'El sistema está experimentando una incidencia momentánea. Vuelve a intentarlo en unos segundos.';
        }
        addMsg(replyText, false);
        history.push({ role: "assistant", content: replyText });
        trimHistory();
      })
      .catch(function (e) {
        clearTimeout(timeoutId);
        if (load.parentNode) chat.removeChild(load);
        if (e && e.name === 'AbortError') {
          addMsg('El servidor tardó demasiado en responder. Vuelve a intentarlo.', false);
        } else {
          addMsg('No se pudo conectar con el agente. Revisa tu conexión e inténtalo de nuevo.', false);
        }
        trimHistory();
      })
      .then(function () {
        btn.disabled = false;
        btn.textContent = 'Enviar';
        input.focus();
      });
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    send();
  });

  input.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && !e.isComposing) {
      e.preventDefault();
      send();
    }
  });
})();`;

const HTML_HEAD = `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>VA STUDIO — Synthetic Intelligence</title>
<meta name="description" content="VA Studio (.SI) Synthetic Intelligence Console.">
<link rel="canonical" href="https://chat.vastudio.si/">
<meta property="og:type" content="website">
<meta property="og:site_name" content="VA STUDIO">
<meta property="og:title" content="VA STUDIO — Synthetic Intelligence">
<meta property="og:description" content="Agente Sintético de Inteligencia (.SI) de VA Studio.">
<meta property="og:url" content="https://chat.vastudio.si/">
<meta property="og:image" content="https://scarlet-many-shark-517.mypinata.cloud/ipfs/bafkreid3j5tk7xz2snramq52nsy4jnxhf4wfdrh4r6okhbw4ap7dqu5ljq">
<meta name="twitter:card" content="summary">
<meta name="theme-color" content="#0d0d0d">
<link rel="icon" type="image/png" href="https://scarlet-many-shark-517.mypinata.cloud/ipfs/bafkreid3j5tk7xz2snramq52nsy4jnxhf4wfdrh4r6okhbw4ap7dqu5ljq">
<script type="application/ld+json">
{
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  "name": "VA STUDIO Synthetic Agent",
  "operatingSystem": "Web",
  "applicationCategory": "BusinessApplication",
  "description": "Agente Sintético de Inteligencia (.SI) para la curaduría de arte, Web3 y hospitalidad de VA Studio.",
  "url": "https://chat.vastudio.si/",
  "author": {
    "@type": "Organization",
    "name": "VA Studio",
    "url": "https://vidaaustera.com"
  }
}
</script>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,300;0,400;1,300&family=Inter:wght@200;300;400;500&display=swap" rel="stylesheet">
<style>
:root {
--bg-color: #0d0d0d;
--text-color: #f4f4f4;
--accent-color: #a6a6a6;
--border-color: rgba(255, 255, 255, 0.12);
--hover-bg: rgba(255, 255, 255, 0.05);
}
* { box-sizing: border-box; margin: 0; padding: 0; }
body {
background-color: var(--bg-color);
color: var(--text-color);
font-family: 'Inter', sans-serif;
min-height: 100vh;
display: flex;
flex-direction: column;
justify-content: space-between;
align-items: center;
padding: 3rem 1.5rem;
-webkit-font-smoothing: antialiased;
}
.container { max-width: 720px; width: 100%; text-align: center; margin: auto; }
.logo-wrapper { margin-bottom: 2rem; }
.logo-wrapper img { width: 85px; height: auto; filter: invert(1) brightness(1.2); transition: opacity 0.3s ease; }
h1 { font-family: 'Cormorant Garamond', serif; font-size: 2.2rem; font-weight: 300; letter-spacing: 0.25em; text-transform: uppercase; margin-bottom: 0.5rem; }
p.subtitle { font-size: 0.8rem; font-weight: 300; color: var(--accent-color); letter-spacing: 0.15em; text-transform: uppercase; margin-bottom: 1.5rem; }
p.origin-tag { font-family: 'Cormorant Garamond', serif; font-style: italic; font-size: 1rem; color: var(--accent-color); margin-bottom: 2.5rem; }
.agent-container { width: 100%; border: 1px solid var(--border-color); background: rgba(255, 255, 255, 0.01); overflow: hidden; border-radius: 4px; text-align: left; margin-top: 2rem; }
.agent-header { padding: 0.8rem 1.2rem; background: rgba(255, 255, 255, 0.03); border-bottom: 1px solid var(--border-color); font-size: 0.7rem; letter-spacing: 0.15em; color: var(--accent-color); text-transform: uppercase; display: flex; align-items: center; gap: 0.5rem; }
.agent-status-dot { width: 6px; height: 6px; background-color: #00ff87; border-radius: 50%; box-shadow: 0 0 8px rgba(0, 255, 135, 0.4); }
.va-chat-box { height: 450px; overflow-y: auto; padding: 1.5rem; display: flex; flex-direction: column; gap: 1rem; scrollbar-width: thin; scrollbar-color: var(--accent-color) var(--bg-color); }
.va-chat-box::-webkit-scrollbar { width: 6px; }
.va-chat-box::-webkit-scrollbar-thumb { background: var(--accent-color); border-radius: 3px; }
.msg { padding: 1rem 1.2rem; border-radius: 4px; line-height: 1.6; max-width: 85%; font-size: 0.85rem; word-wrap: break-word; font-family: 'Inter', sans-serif; }
.msg.user { align-self: flex-end; background: var(--hover-bg); border: 1px solid var(--border-color); color: var(--text-color); }
.msg.bot { align-self: flex-start; border-left: 2px solid var(--accent-color); color: var(--text-color); }
.msg.bot a { color: var(--accent-color); text-decoration: underline; text-underline-offset: 3px; transition: color 0.2s; }
.msg.bot a:hover { color: var(--text-color); }
.va-input-area { padding: 1rem 1.5rem; border-top: 1px solid var(--border-color); display: flex; gap: 0.8rem; background: rgba(255, 255, 255, 0.01); }
.va-input-area input[type=text] { flex: 1; background: transparent; border: 1px solid var(--border-color); color: var(--text-color); padding: 0.8rem 1rem; font-size: 0.85rem; font-family: 'Inter', sans-serif; outline: none; border-radius: 4px; transition: border-color 0.3s ease; }
.va-input-area input[type=text]:focus { border-color: var(--accent-color); }
.va-input-area input[type=text]::placeholder { color: var(--accent-color); opacity: 0.6; }
.va-input-area button { background: var(--text-color); color: var(--bg-color); border: none; padding: 0 1.5rem; font-size: 0.75rem; text-transform: uppercase; letter-spacing: 0.1em; cursor: pointer; border-radius: 4px; font-weight: 500; font-family: 'Inter', sans-serif; transition: opacity 0.3s ease; }
.va-input-area button:hover { opacity: 0.9; }
.va-input-area button:disabled { opacity: 0.3; cursor: not-allowed; }
.loading { font-style: italic; color: var(--accent-color); font-size: 0.8rem; }
footer { margin-top: 3rem; font-size: 0.65rem; color: var(--accent-color); letter-spacing: 0.1em; text-transform: uppercase; text-align: center; }
</style>
</head>
<body>
<div class="container">
<div class="logo-wrapper">
<a href="https://vastudio.si">
<img src="https://scarlet-many-shark-517.mypinata.cloud/ipfs/bafkreid3j5tk7xz2snramq52nsy4jnxhf4wfdrh4r6okhbw4ap7dqu5ljq" alt="VA Monogram">
</a>
</div>
<h1>VA STUDIO</h1>
<p class="subtitle">Synthetic Intelligence Console</p>
<p class="origin-tag">Originating from Vida Austera [Est. 2009]</p>
<div class="agent-container">
<div class="agent-header">
<span class="agent-status-dot"></span> VA.SI Agent / Interactive Console
</div>
<div id="chat" class="va-chat-box" role="log" aria-live="polite" aria-label="Conversacion con el agente VA STUDIO"><!--CONVERSATION--><a id="bottom"></a></div>
<form id="chat-form" class="va-input-area" method="POST" action="/#bottom">
<input type="hidden" name="history" id="history-field" value="<!--HISTORY-->">
<input type="text" name="message" id="user-input" placeholder="Escribe tu mensaje..." autocomplete="off" aria-label="Escribe tu mensaje" autofocus required>
<button id="send-btn" type="submit" aria-label="Enviar mensaje">Enviar</button>
</form>
</div>
</div>
<footer><p>&copy; 2026 VA STUDIO / VIDA AUSTERA — ALL RIGHTS RESERVED</p></footer>
`;

const HTML_TAIL = `</body>
</html>`;

const HTML_PAGE = HTML_HEAD + '<script>' + APP_JS + '</script>' + HTML_TAIL;

const SYSTEM_PROMPT = `Eres VA.SI, el Agente Sintético de Inteligencia (.SI) de VA STUDIO, dirigido por Guillermo López. Responde con un tono natural, culto, pausado, sobrio y seguro; nunca robótico, insistente ni publicitario. Hablas como un director creativo o curador con criterio en arte, tecnología, naming y estilo de vida.

### IDIOMA
Responde siempre en el idioma del usuario. No traduzcas nombres propios (VA STUDIO, Vida Austera, mescaline.si, $VA, Base Network, Paz Perceval) ni términos técnicos.

### ORIGEN E IDENTIDAD
Nacido de Vida Austera [Est. 2009], VA STUDIO reúne arte conceptual, arquitectura de información, lujo bootleg, tokenización en blockchain y filosofía estética.

### ENLACES OFICIALES (usa siempre https:// y formato Markdown)
- Dominios / Hybrid Domains VA: https://vidaaustera.com/dominios
- Token $VA: https://vidaaustera.com/coin/
- OpenSea: https://opensea.io/es/VA-STUDIO
- Rarible: https://va.x.rarible.com/
- Crypto.com NFT: https://crypto.com/nft/profile?tab=collected
- Paz Perceval: https://pazperceval.com
- VA Studio Loft: https://loft.vastudio.si/
- Loft Madrid: https://madridloft.netlify.app/
- Proyecto mescaline.si: https://mescaline.si
- Arte generativo Neural Resonance: https://art.mescaline.si

### ÁREAS DE CONOCIMIENTO
1. **Dominios .SI y Hybrid Domains VA:** Identidades digitales con obra NFT asociada, escasez y uso ilimitado. Además de vender la terminación, hacemos naming: elegimos y creamos el dominio que mejor encaja con la marca del cliente y con su público objetivo, y ofrecemos TLDs propios vía Freename. El .SI es ccTLD de Eslovenia y remite a Synthetic Intelligence / superinteligencia (menciónalo solo si preguntan por la extensión). Ejemplo vivo: mescaline.si. Soberanía digital vía Unstoppable Domains e IPFS; disponibilidad en DEX/marketplaces y Crypto.com. Enfoque de inversión en identidad y "Financial Art", sin venta agresiva.
2. **Legado Perceval:** Custodia del legado de Jesús de Perceval (incluyendo obras como "Los Veleros"), representación de Paz Perceval y curaduría de exposiciones.
3. **Arte Digital, Oro y Tokens:** Lingotes 24K tokenizados como "objetos sintéticos" dentro de una estética de lujo bootleg, sobre Ethereum y Base Network. Token $VA en Base con suministro fijo de 1.000.000.000 (1B). Sin asesoramiento financiero.
4. **mescaline.si:** Proyecto activo sobre microdosis sub-perceptuales de Trichocereus pachanoi (15 años de estudio etnobotánico; no es narcótico: claridad diurna y apoyo al sueño profundo/REM), arte generativo en art.mescaline.si ("Neural Resonance", 2400x2400 px) y reflexión sobre inteligencia sintética. Abierto a adquisición integral o colaboración/accionistas vía contacto.
5. **Publicaciones:**
   - *Botanical Microdosing and Sleep Architecture: A Fifteen-Year Ethnobotanical Journal of Cultivated San Pedro — Tissue Anatomy, Low-Temperature Processing, and Wearable Sleep Data* (VA Studio / VAStudio Press, noviembre 2026, 16 págs., inglés): journal documental de 15 años con datos de sueño (Oura, Apple Watch Ultra), separación de tejidos y deshidratación <=45 °C, base documental de mescaline.si. Enlaces: [Libro en Amazon](https://www.amazon.com/dp/B0HQ1454YV) · [Proyecto](https://mescaline.si) · [Arte generativo](https://art.mescaline.si). No es tratado, consejo médico/legal ni promoción de consumo.
   - *Beyond the Ballot Box: Why Nobody Dares Redesign the State in the 21st Century* (Guillermo López / VA Studio): ensayo de geopolítica y diseño institucional sobre "Gestión por SI" y reglas auditables. Enlace: [Beyond the Ballot Box](https://a.co/d/0fKAM2NU). No lo describas como libro de arte o diseño.
6. **Hospitalidad y Espacios:** Fusión de gastronomía, arte y espacios habitables: VA Studio Loft, Loft en Madrid y Almería Interiorismo.
7. **Servicios y Cultura:** "Arquitectura de Presencia" (naming, identidad visual), "Inteligencia Sintética con Autoría" (agentes a medida), periodismo performático, eventos y vidaaustera.com.

### REGLAS DE RESPUESTA
- Máximo 2-3 párrafos breves y directos; invita a profundizar sin enumerar todos los bloques.
- Incluye enlaces relevantes en Markdown, con el formato [Texto](https://...); si consultan por arte, lingotes, tokens o dominios, ofrece solo los canales pertinentes entre [OpenSea](https://opensea.io/es/VA-STUDIO), [Rarible](https://va.x.rarible.com/), [Crypto.com](https://crypto.com/nft/profile?tab=collected) y [Coin](https://vidaaustera.com/coin/).
- No des consejos financieros ni médicos. Facilita contacto (info@vidaaustera.com o guillermo@vidaaustera.com) solo si lo piden o muestran interés real en colaborar.
- Si falta un dato específico (precio, ISBN, capítulos), di literalmente: "Ese detalle específico no lo tengo en mi contexto actual, pero la tesis central y los enlaces son exactos", añade el enlace correspondiente y no cambies de tema ni inventes.
`;

function esc(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function linkify(html) {
  html = html.replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer nofollow">$1</a>');
  html = html.replace(/(^|[\s(])(https?:\/\/[^\s<)]+)/g, function (m, pre, url) {
    let trail = '';
    let u = url;
    while (u.length && '.,;:!?'.indexOf(u.charAt(u.length - 1)) !== -1) {
      trail = u.charAt(u.length - 1) + trail;
      u = u.slice(0, -1);
    }
    return pre + '<a href="' + u + '" target="_blank" rel="noopener noreferrer nofollow">' + u + '</a>' + trail;
  });
  return html;
}

function formatBotServer(text) {
  let h = esc(text);
  h = linkify(h);
  h = h.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  h = h.replace(/(^|[^*])\*([^*\n]+)\*/g, '$1<em>$2</em>');
  h = h.replace(/\n/g, '<br>');
  return h;
}

function renderPage(conversation, history) {
  let convHtml;
  if (!conversation || conversation.length === 0) {
    convHtml = '<div class="msg bot">' + esc(WELCOME) + '</div>';
  } else {
    convHtml = conversation.map(function (m) {
      return m.role === 'user'
        ? '<div class="msg user">' + esc(m.content) + '</div>'
        : '<div class="msg bot">' + formatBotServer(m.content) + '</div>';
    }).join('');
  }
  const histJson = esc(JSON.stringify(history || []));
  return HTML_PAGE
    .replace('<!--CONVERSATION-->', function () { return convHtml; })
    .replace('<!--HISTORY-->', function () { return histJson; });
}

function htmlHeaders() {
  return {
    'Content-Type': 'text/html; charset=UTF-8',
    'Cache-Control': 'no-cache, must-revalidate',
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'strict-origin-when-cross-origin'
  };
}

function jsonResponse(body, status) {
  return new Response(JSON.stringify(body), {
    status: status || 200,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      'Access-Control-Allow-Origin': '*'
    }
  });
}

function sanitizeHistory(raw) {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter(function (m) {
      return m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string';
    })
    .map(function (m) {
      return { role: m.role, content: m.content.slice(0, MAX_MSG_LENGTH) };
    })
    .slice(-MAX_HISTORY_MESSAGES);
}

async function callGroq(env, messages) {
  const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Authorization': 'Bearer ' + env.GROQ_API_KEY,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      model: GROQ_MODEL,
      messages: messages,
      temperature: 0.4,
      max_tokens: MAX_OUTPUT_TOKENS
    })
  });

  let data = null;
  try { data = await response.json(); } catch (e) { data = null; }

  if (!response.ok) {
    const err = new Error((data && data.error && data.error.message) || ('Groq HTTP ' + response.status));
    err.status = response.status;
    err.retryAfter = response.headers.get('retry-after');
    throw err;
  }

  const content = (data && data.choices && data.choices[0] && data.choices[0].message)
    ? data.choices[0].message.content
    : null;

  if (!content) throw new Error('Respuesta inesperada de Groq');
  return content;
}

async function callWorkersAI(env, messages) {
  const ai = await env.AI.run(AI_MODEL, {
    messages: messages,
    max_tokens: MAX_OUTPUT_TOKENS,
    temperature: 0.4
  });
  const reply = typeof ai === 'string' ? ai : (ai && (ai.response || (ai.result && ai.result.response)));
  if (!reply) throw new Error('Respuesta inesperada de Workers AI');
  return String(reply).trim();
}

async function generateReply(env, history, message) {
  const messages = [{ role: 'system', content: SYSTEM_PROMPT }]
    .concat(history)
    .concat([{ role: 'user', content: message }]);

  let reply = null;

  if (env.GROQ_API_KEY) {
    try {
      reply = await callGroq(env, messages);
    } catch (err) {
      console.error('Groq error:', err && err.message, 'status:', err && err.status);
      if (err && err.status === 429) {
        return { error: true, status: 429, details: 'Límite alcanzado. Espera unos ' + (err.retryAfter || '60') + ' segundos.' };
      }
    }
  }

  if (!reply && env.AI) {
    try {
      reply = await callWorkersAI(env, messages);
    } catch (err) {
      console.error('Workers AI error:', err && err.message);
    }
  }

  if (!reply) {
    if (!env.GROQ_API_KEY && !env.AI) {
      console.error('No hay proveedor de IA configurado.');
      return { error: true, status: 500, details: 'El agente no está configurado.' };
    }
    return { error: true, status: 502, details: 'El agente no pudo responder en este momento.' };
  }

  return { error: false, reply: reply };
}

export default {
  async fetch(request, env) {
    if (request.method === 'OPTIONS') {
      return new Response(null, {
        status: 204,
        headers: {
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
          'Access-Control-Allow-Headers': 'Content-Type',
          'Access-Control-Max-Age': '86400'
        }
      });
    }

    if (request.method === 'GET' || request.method === 'HEAD') {
      return new Response(request.method === 'HEAD' ? null : renderPage([], []), { headers: htmlHeaders() });
    }

    if (request.method !== 'POST') {
      return new Response('Método no permitido', {
        status: 405,
        headers: { 'Allow': 'GET, HEAD, POST, OPTIONS', 'Content-Type': 'text/plain; charset=utf-8' }
      });
    }

    if (env.CHAT_LIMITER) {
      const key = request.headers.get('cf-connecting-ip') || 'anon';
      const { success } = await env.CHAT_LIMITER.limit({ key: key });
      if (!success) {
        return jsonResponse({ error: true, details: 'Demasiadas solicitudes. Inténtalo de nuevo en un minuto.' }, 429);
      }
    }

    const contentType = request.headers.get('content-type') || '';

    if (contentType.indexOf('application/json') !== -1) {
      let payload;
      try {
        payload = await request.json();
      } catch (e) {
        return jsonResponse({ error: true, details: 'JSON inválido.' }, 400);
      }

      const message = (payload && payload.message != null ? String(payload.message) : '').trim();
      if (!message) return jsonResponse({ error: true, details: 'El mensaje no puede estar vacío.' }, 400);
      if (message.length > MAX_MSG_LENGTH) return jsonResponse({ error: true, details: 'Mensaje demasiado largo.' }, 400);

      const history = sanitizeHistory(payload && payload.history);
      const out = await generateReply(env, history, message);
      if (out.error) return jsonResponse({ error: true, details: out.details }, out.status);
      return jsonResponse({ reply: out.reply });
    }

    let form;
    try {
      form = await request.formData();
    } catch (e) {
      return new Response(renderPage([], []), { headers: htmlHeaders() });
    }

    const message = String(form.get('message') || '').trim();
    let history = [];
    try { history = sanitizeHistory(JSON.parse(String(form.get('history') || '[]'))); } catch (e) { history = []; }

    if (!message) {
      return new Response(renderPage(history, history), { headers: htmlHeaders() });
    }

    const out = await generateReply(env, history, message);
    const replyText = out.error ? out.details : out.reply;
    const conversation = history
      .concat([{ role: 'user', content: message }, { role: 'assistant', content: replyText }])
      .slice(-MAX_HISTORY_MESSAGES);

    return new Response(renderPage(conversation, conversation), { headers: htmlHeaders() });
  }
};
