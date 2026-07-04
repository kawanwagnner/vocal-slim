# Vocal Slim — Afinômetro (Front-end Web)

MVP **web** de treino vocal/afinação. O usuário escolhe uma nota, canta, e recebe
**feedback simples em tempo real**: _afinou_, _sobe um pouco_, _desce um pouco_,
_dentro / fora do tom_ — sem jargão técnico.

> Iniciantes em canto não percebem quando desafinam. Apps existentes são técnicos
> demais (Hz, cents, C4, espectrogramas). Aqui o foco é: **"Acertei? Preciso subir?
> Preciso descer? Estou dentro do tom?"**

Stack: **Vite + React + TypeScript + Tailwind CSS**. 100% navegador, sem mobile nativo.

---

## Como rodar

### Pré-requisitos
- Node.js 18+ (testado com 22)
- Um navegador com suporte a microfone (Chrome, Edge, Firefox, Safari)

### Instalar e rodar
```bash
npm install
cp .env.example .env     # opcional (ver abaixo)
npm run dev
```
Abra o endereço mostrado (padrão `http://localhost:5173`), clique em **Começar treino**,
permita o microfone e cante.

> **Microfone exige contexto seguro.** `localhost` funciona normalmente. Se for servir
> em rede/produção, use **HTTPS** — navegadores bloqueiam o microfone em HTTP.

### Outros comandos
```bash
npm run build     # type-check + build de produção (gera dist/)
npm run preview   # serve o build
npm test          # testes unitários dos utilitários musicais (Vitest)
```

---

## Configurar `.env`

```bash
VITE_API_URL=http://localhost:3000/api
```

- **Com `VITE_API_URL`**: ao finalizar uma sessão, o app envia as medições para o
  back-end (`POST /sessions/start` → `/measurements` → `/finish`).
- **Sem `VITE_API_URL`** (vazio/ausente): o app funciona **100% offline** — detecção de
  pitch e resumo acontecem inteiramente no navegador.

A integração é **best-effort**: se a API estiver fora do ar, o treino continua normal e
o resumo local é exibido do mesmo jeito.

---

## Abordagem de detecção de pitch

- **Web Audio API** captura o microfone (`getUserMedia` → `AnalyserNode`).
- **[pitchfinder](https://github.com/peterkhayes/pitchfinder)** com o algoritmo **YIN**
  estima a frequência fundamental a cada frame (`requestAnimationFrame`).
- Pós-processamento simples: _gate_ de silêncio por volume (RMS), faixa vocal
  (70–1100 Hz), suavização por **mediana** das últimas leituras e detecção de
  **instabilidade** via desvio-padrão (em cents) da janela recente.
- A frequência vira nota/oitava/cents com funções puras em `src/utils/music`.

**Por que YIN/pitchfinder e não CREPE/Essentia?** Para o MVP a prioridade é _funcionar
no navegador, ser simples e rodar em tempo real sem back-end_. YIN é leve, preciso o
suficiente para voz monofônica e não exige WASM/modelos pesados. CREPE/Essentia ficam
documentados como evolução futura para maior precisão.

### Privacidade
- O microfone é usado **apenas** para estimar frequência/nota em tempo real.
- **Nenhum áudio bruto é gravado**, salvo ou enviado a servidor.
- Ao back-end vão somente **medições numéricas** (frequência, nota, cents, status).
- Se o usuário negar o microfone, uma mensagem amigável é exibida com opção de tentar de novo.

---

## Lógica de afinação (funções puras)

Em `src/utils/music/` (cobertas por testes em `pitch.test.ts`):

| Função | O que faz |
| --- | --- |
| `noteToFrequency(note, octave)` | nota → Hz (A4 = 440) |
| `frequencyToNote(hz)` | Hz → nota/oitava/cents mais próximos |
| `calculateCentsDeviation(hz, alvoHz)` | desvio em cents (100 = 1 semitom) |
| `isNoteInScale(note, root, type)` | nota pertence à tonalidade? |
| `getFeedbackStatus(...)` | `IN_TUNE` / `TOO_LOW` / `TOO_HIGH` / `SILENCE` / `UNSTABLE` |

Regras de status:
- `|cents| ≤ tolerância` → **IN_TUNE**
- `cents < -tolerância` → **TOO_LOW** (precisa subir ↑)
- `cents > tolerância` → **TOO_HIGH** (precisa descer ↓)
- sem frequência válida → **SILENCE**
- leitura oscilando demais → **UNSTABLE**

Tolerâncias: **Fácil 50** · **Normal 35** · **Preciso 25** cents.
Tonalidade do MVP: **Dó maior (C major)** — "dentro do tom" = nota detectada pertence à escala.

---

## Arquitetura

```
src/
  components/    PitchCircle, FeedbackText, NoteSelector, OctaveSelector,
                 ToleranceSelector, ToneIndicator, SessionSummary
  pages/         HomePage, SelectPage, TrainPage
  hooks/         usePitchDetection (mic + YIN), useVocalSession (cronômetro, resumo, API)
  services/      api (fetch base), sessionApi (start/measurements/finish best-effort)
  utils/music/   notes (constantes/escalas), pitch (funções puras) + testes
  types/         tipos compartilhados
```

Navegação entre telas é um simples _state machine_ no `App.tsx` (sem router) para manter
o MVP enxuto. Telas: **Início → Seleção → Treino → Resumo**.

---

## Como conectar com o back-end

O back-end (NestJS) deste projeto expõe:
- `POST /sessions/start` — inicia a sessão (recebe nota alvo, tonalidade, tolerância)
- `POST /sessions/:id/measurements` — recebe lote de medições
- `POST /sessions/:id/finish` — finaliza e calcula o resultado

Basta apontar `VITE_API_URL` para a API (ex.: `http://localhost:3000/api`). O
`src/services/sessionApi.ts` já faz o mapeamento das leituras locais para o formato do
back-end e envia em lotes ao finalizar a sessão.

---

## Limitações conhecidas (MVP)

- Detecção monofônica (uma voz/nota por vez); não funciona com música/instrumental junto.
- Precisão depende do microfone e do ruído ambiente.
- Notas muito graves/agudas fora de 70–1100 Hz são ignoradas.
- Tonalidade fixa em C maior; sem detecção automática de tom.
- Sessão fica **em memória** (não persiste no navegador).
- Requer interação do usuário + contexto seguro (localhost/HTTPS) para o microfone.

---

## Roadmap futuro (apenas planejado)

Login · histórico de evolução · gamificação/XP · streak diário · exercícios guiados ·
escalas variadas · modo karaokê · treino com louvores/músicas · upload de áudio ·
IA com feedback textual · comparação com melodia esperada · detecção de pitch mais
precisa (CREPE/Essentia.js) · assinatura SaaS.

---

## Licença
MIT.
