# VA STUDIO — chat.vastudio.si (Vercel)

Chatbot de VA Studio que explica el ecosistema (dominios .SI, $VA, Perceval,
mescaline.si, Neural Resonance, publicaciones y hospitalidad). Es la migración
del Cloudflare Worker **va-chat** a Vercel, para salir de las IPs compartidas
de Cloudflare, que en España se bloquean durante los partidos de fútbol por
las resoluciones contra la piratería.

## Qué hay en este proyecto

| Archivo | Qué es |
|---|---|
| `api/chat.js` | Función serverless de Vercel (Node, sin dependencias). Sirve la página del chat en `GET /` y responde los mensajes en `POST /` llamando a Groq. Es el mismo código del Worker adaptado a Vercel. |
| `vercel.json` | Reescribe `/` a `/api/chat`, para que la URL pública siga siendo `https://chat.vastudio.si/` con el chat y el POST en la raíz. |
| `package.json` | Mínimo: sin dependencias (usa el `fetch` nativo de Node 18+). |
| `worker-original.js` | Copia íntegra del Worker original de Cloudflare, guardada como referencia. No se despliega. |

## Qué cambió respecto al Worker

- **Groq es el único proveedor.** El Worker tenía un fallback a Workers AI
  (`env.AI`, modelo `@cf/meta/llama-3.3-70b-instruct-fp8-fast`); en Vercel
  no existe, así que se eliminó. Si Groq falla con 429, se devuelve el 429
  con el tiempo de espera; si falla de otra forma, 502 con
  «El agente no pudo responder en este momento.».
- **Rate limit en memoria por IP** (10 peticiones POST por minuto por IP),
  en lugar del Rate Limiter de Cloudflare (`env.CHAT_LIMITER`). Es aproximado
  por instancia de función, no global. Si hace falta un límite global, se
  puede añadir Upstash Redis más adelante.
- **La clave de Groq** se lee de `process.env.GROQ_API_KEY`, nunca hardcodeada.
- Todo lo demás es idéntico: la misma página HTML, los mismos estilos, el
  mismo JS del frontend, el mismo `SYSTEM_PROMPT`, los mismos límites
  (2000 caracteres por mensaje, historial de 10 mensajes) y los mismos
  mensajes de error.

## Despliegue

### 1. Subir el proyecto a Vercel

Opción A — desde Git (recomendado):

```bash
cd va-chat-vercel
git init
git add .
git commit -m "Migrar va-chat de Cloudflare Worker a Vercel"
# crea un repositorio en GitHub (p. ej. vidaaustera/va-chat) y:
git remote add origin https://github.com/vidaaustera/va-chat.git
git push -u origin main
```

Después en [vercel.com](https://vercel.com) → **Add New → Project** →
**Import** el repositorio `va-chat` → **Deploy** (no hace falta cambiar
nada: sin framework, sin build, sin variables todavía).

Opción B — desde la CLI de Vercel:

```bash
npm i -g vercel
cd va-chat-vercel
vercel
```

Sigue el asistente (acepta los valores por defecto) y luego `vercel --prod`.

### 2. Añadir la clave de Groq

En Vercel → el proyecto → **Settings → Environment Variables**:

- **Name:** `GROQ_API_KEY`
- **Value:** la misma clave de Groq que está en el Worker de Cloudflare
  (en Cloudflare: Workers y Pages → va-chat → Settings → Variables).
  No la inventes: si no la tienes a mano, cópiala desde allí.
- Marca **Production** (y Preview si quieres probar antes).

Después **vuelve a desplegar** (Deployments → ⋯ → Redeploy), porque las
variables de entorno solo se aplican en el despliegue siguiente.

### 3. Probar

Abre la URL temporal que da Vercel (algo como
`https://va-chat-xxx.vercel.app`) y escribe un mensaje. Si responde, Groq
funciona. Sin la clave, el chat carga pero responde
«El agente no está configurado.».

### 4. Apuntar el dominio chat.vastudio.si

En Vercel → el proyecto → **Settings → Domains** → añade
`chat.vastudio.si` y sigue las instrucciones (Vercel te dará el valor del
registro).

En Cloudflare (DNS de vastudio.si):

1. Crea un registro **CNAME**:
   - **Name:** `chat`
   - **Target:** `cname.vercel-dns.com`
   - **TTL:** Auto
   - **Proxy:** **APAGADO (DNS only, nube gris)**. Esto es importante: si
     dejas el proxy encendido, el tráfico sigue pasando por IPs de
     Cloudflare y el problema de los bloqueos vuelve.
2. Espera unos minutos a que propague y abre `https://chat.vastudio.si/`.
   Vercel emite el certificado HTTPS automáticamente.

### 5. Apagar el Worker va-chat (cuando el dominio ya funcione en Vercel)

En Cloudflare → Workers y Pages → **va-chat** → Settings → **Delete**,
o quita la ruta/triggers que lo enlazan a `chat.vastudio.si`. Hazlo solo
después de comprobar que `https://chat.vastudio.si/` responde desde Vercel,
para no dejar el chat caído en el cambio.

## Límites del plan gratuito de Vercel (Hobby)

- 100 GB de ancho de banda al mes y 100 horas de ejecución de funciones.
- Las funciones duran como máximo 10 segundos por defecto en Hobby: el
  modelo de Groq (`openai/gpt-oss-20b`, 1024 tokens) suele responder en
  pocos segundos, así que debería bastar. El frontend aborta a los 30 s.
- Si el chat crece mucho, el plan Pro (20 $/mes) sube el límite de duración
  a 60 s y el ancho de banda a 1 TB.

## Alternativa si Vercel no convence

Render (plan gratis) también sirve para este chatbot: un **Web Service**
con Node que sirva este mismo `api/chat.js` como servidor, o un servicio
estático + función. Render duerme el servicio gratis tras 15 minutos sin
tráfico (la primera visita tarda ~30-60 s en despertar), mientras que
Vercel no duerme. Por eso se eligió Vercel: el chat debe responder siempre
rápido.
