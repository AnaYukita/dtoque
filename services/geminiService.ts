import { CarouselData } from '../types';

// ==============================================================================
// CONFIGURAÇÃO GEMINI - LAYOUT DIVINO (CORRIGIDO)
// ==============================================================================

// 1. Chaves de API (Rotação)
const API_KEYS = [
  "AIzaSyBTThQVHDxATo8dpDQqsEtT7Dhw6v46Chk"
];

export const generateCarouselPost = async (
  theme: string,
  style: string,
  format: 'feed' | 'story' = 'feed',
  postType: string = 'default_carousel',
  mode: 'general' | 'personalized' = 'general'
): Promise<CarouselData> => {

  const isStory = format === 'story';
  let specificInstruction = '';
  let slideCount = 5;

  // Gerenciamento de Nome (Personalizado)
  let nameInstruction = "";
  if (mode === 'personalized') {
    const femaleNames = [
      "Maria", "Ana", "Juliana", "Fernanda", "Camila", "Letícia", "Larissa", "Beatriz",
      "Vitória", "Mariana", "Gabriela", "Rafaela", "Patrícia", "Aline", "Isabela",
      "Clara", "Helena", "Alice", "Sophia", "Manuela", "Valentina", "Laura", "Heloísa"
    ];
    const randomName = femaleNames[Math.floor(Math.random() * femaleNames.length)];
    nameInstruction = `DIRIJA-SE DIRETAMENTE PELO NOME: "${randomName}". O texto DEVE obrigatoriamente começar com "Oi ${randomName}," ou "${randomName},".`;
  }

  // Configuração baseada no Dropdown
  switch (postType) {
    case 'story_msg_verse':
      specificInstruction = "Crie ESTRITAMENTE 1 (UM) único slide. Estrutura obrigatória:\n- Title: Uma frase curta de impacto (ex: 'Para Hoje').\n- Content: Primeiro um versículo bíblico (com referência), pule uma linha, e depois uma mensagem breve de conforto.";
      slideCount = 1;
      break;
    case 'story_prayer':
      specificInstruction = "Crie ESTRITAMENTE 1 (UM) único slide. Estrutura obrigatória:\n- Title: 'Oração do Dia'.\n- Content: Uma oração curta e poderosa em primeira pessoa.";
      slideCount = 1;
      break;
    case 'story_name_msg_verse':
      specificInstruction = "Crie ESTRITAMENTE 1 (UM) único slide. Estrutura obrigatória:\n- Title: 'Recado de Deus'.\n- Content: Escreva uma mensagem divina de amor, pule uma linha, e termine com um versículo.";
      slideCount = 1;
      break;
    case 'story_name_prayer':
      specificInstruction = "Crie ESTRITAMENTE 1 (UM) único slide. Estrutura obrigatória:\n- Title: 'Sua Oração'.\n- Content: Escreva uma oração de entrega e gratidão.";
      slideCount = 1;
      break;
    case 'story_name_verse':
      specificInstruction = "Crie ESTRITAMENTE 1 (UM) único slide. Estrutura obrigatória:\n- Title: 'Promessa'.\n- Content: Entregue apenas uma promessa bíblica curta.";
      slideCount = 1;
      break;
    default:
      specificInstruction = "Crie um CARROSSEL DE 5 SLIDES sobre um tema cristão encorajador. Slide 1: Título Impactante. Slides 2-4: Desenvolvimento. Slide 5: Conclusão/Oração.";
      slideCount = 5;
      break;
  }

  // Prompt Reforçado
  const prompt = `Você é um assistente criativo cristão.
Sua missão é gerar conteúdo JSON para ${slideCount} slide(s) EXATAMENTE como pedido.

CONFIGURAÇÃO:
TIPO: ${postType}
INSTRUÇÃO: ${specificInstruction}
${nameInstruction}

REGRAS RÍGIDAS:
1. Se pedi 1 slide, NÃO gere array com mais de 1 item.
2. Não use markdown no JSON.
3. Se houver instrução de nome, o texto deve ser íntimo e acolhedor direcionado àquela pessoa.

RESPOSTA ESPERADA (JSON VÁLIDO):
{
  "slides": [
    { "type": "content", "title": "TÍTULO AQUI", "content": "TEXTO DO CONTEÚDO AQUI" }
    ${slideCount > 1 ? ', ... (mais slides)' : ''}
  ],
  "caption": "Legenda curta para Instagram...",
  "hashtags": ["#fé", "#deus"],
  "date": "${new Date().toLocaleDateString('pt-BR')}"
}
`;

  // ... (rest of the retry logic remains the same)
  // [Truncated for brevity in replacement call, but as specified by tool rules I must include relevant lines]
  // ...
  let lastError;

  for (const key of API_KEYS) {
    try {
      console.log(`[Gemini] Tentando com chave final ...${key.slice(-4)}`);

      const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-flash-latest:generateContent?key=${key}`;

      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { response_mime_type: "application/json" }
        })
      });

      if (!response.ok) {
        const errorBody = await response.json().catch(() => ({}));
        throw new Error(errorBody.error?.message || 'Falha na comunicação');
      }

      const result = await response.json();

      if (!result.candidates?.[0]?.content?.parts?.[0]?.text) {
        throw new Error('Formato inesperado da API');
      }

      let contentStr = result.candidates[0].content.parts[0].text;
      contentStr = contentStr.replace(/```json/g, '').replace(/```/g, '').trim();

      const content = JSON.parse(contentStr);
      content.themeColor = '#10B981';
      content.format = format;
      if (content.slides) {
        content.slides = content.slides.map((slide: any) => ({ ...slide, themeColor: '#10B981' }));
      }

      return content;

    } catch (err: any) {
      console.error(`[Gemini] Erro com a chave ${key.slice(-4)}:`, err.message);
      lastError = err;
      const msg = err.message.toLowerCase();
      if (msg.includes('expired') || msg.includes('quota') || msg.includes('429') || msg.includes('overloaded')) {
        continue;
      }
      throw err;
    }
  }

  throw lastError || new Error('Todas as chaves falharam.');
};

// ==============================================================================
// STUBS E REDIRECIONAMENTOS
// ==============================================================================

export const generateDailyMessage = async (mode: 'general' | 'personalized' = 'general', postType: string = 'default_carousel', isStory: boolean = false) => {
  return await generateCarouselPost("Mensagem do Dia", "Inspirador", isStory ? 'story' : 'feed', postType, mode);
};

export const generateEbookChapter = async () => '';
export const generateEbookOutline = async () => ({ title: '', chapters: [] });
export const generateChapterContent = async () => '';
export const generateFullEbook = async () => { throw new Error("Teste em andamento."); };
export const improvePrompt = async () => '';
export const generateBookCover = async () => '';
export const improveCoverPrompt = async () => '';
export const generateSocialPost = async () => { throw new Error("Teste em andamento."); };
export const generatePostCaption = async (mode?: string, postType?: string) => {
  // Reutiliza a lógica do carrossel mas só pega a legenda, se necessário
  // Mas aqui é melhor retornar um stub ou chamar o main
  return { caption: 'Legenda gerada.', hashtags: ['#Fé'], date: new Date().toLocaleDateString('pt-BR') };
};
export const searchAIBooks = async () => '';
