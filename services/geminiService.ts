import { CarouselData } from '../types';
import { getApiKeys, getGeminiModel } from './configService';
import { supabase } from './supabaseClient';

// ==============================================================================
// CONFIGURAÇÃO GEMINI - LAYOUT DIVINO (CORRIGIDO E SEGURO)
// ==============================================================================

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

  // 1. Chaves de API (Agora via PROXY no Supabase para segurança e rotação)
  try {
    const model = await getGeminiModel();
    console.log(`[Gemini] Chamando Proxy para: ${theme} (${mode}) | Modelo: ${model}`);

    const { data: proxyData, error: proxyError } = await supabase.functions.invoke('gemini-proxy', {
      body: {
        prompt: prompt,
        model: model
      }
    });

    if (proxyError) {
      console.error('[Gemini Proxy Error]:', proxyError);
      throw new Error(`Erro no Proxy: ${proxyError.message || 'Falha na comunicação'}`);
    }

    if (!proxyData || !proxyData.text) {
      throw new Error('Resposta vazia do Proxy');
    }

    let contentStr = proxyData.text;
    contentStr = contentStr.replace(/```json/g, '').replace(/```/g, '').trim();

    const content = JSON.parse(contentStr);
    content.themeColor = '#10B981';
    content.format = format;
    if (content.slides) {
      content.slides = content.slides.map((slide: any) => ({ ...slide, themeColor: '#10B981' }));
    }

    return content;

  } catch (err: any) {
    console.error(`[Gemini] Erro no fluxo do Proxy:`, err.message);
    throw err;
  }
};

// ==============================================================================
// STUBS E REDIRECIONAMENTOS
// ==============================================================================

export const generateDailyMessage = async (mode: 'general' | 'personalized' = 'general', postType: string = 'default_carousel', isStory: boolean = false) => {
  return await generateCarouselPost("Mensagem do Dia", "Inspirador", isStory ? 'story' : 'feed', postType, mode);
};

export const improvePrompt = async (theme: string, style: string, audience: string, currentPrompt: string): Promise<string> => {
  const prompt = `Você é um mentor de escrita cristã e especialista em engenharia de prompts.
AJUDE O USUÁRIO A MELHORAR O PROMPT dele para gerar um e-book mais profundo e impactante.

DADOS ATUAIS:
Tema: ${theme}
Estilo: ${style}
Público: ${audience}
Prompt Atual: ${currentPrompt || 'Nenhum'}

SUA MISSÃO:
Escreva um prompt detalhado e otimizado (em português) que o usuário possa usar para obter os melhores resultados da IA.
O prompt deve incluir estrutura sugerida, tom de voz, e pontos teológicos importantes.

RESPONDA APENAS O TEXTO DO PROMPT MELHORADO, sem comentários adicionais.`;

  try {
    const model = await getGeminiModel();
    const { data, error } = await supabase.functions.invoke('gemini-proxy', {
      body: { prompt, model }
    });

    if (error) throw error;
    return data?.text || currentPrompt;
  } catch (err) {
    console.error('Erro ao melhorar prompt:', err);
    return currentPrompt;
  }
};

export const generateFullEbook = async (theme: string, style: string, audience: string, customPrompt: string): Promise<{ content: string; cover: string }> => {
  const prompt = `Você é um autor cristão best-seller e mentor espiritual.
SUA MISSÃO: Escrever o conteúdo COMPLETO de um e-book cristão profundo e transformador.

TEMA: ${theme}
ESTILO: ${style}
PÚBLICO: ${audience}
INSTRUÇÕES ADICIONAIS: ${customPrompt}

ESTRUTURA DESEJADA (RETORNE EM HTML):
1. Título e Subtítulo impactantes.
2. Introdução calorosa.
3. 3 a 5 Capítulos bem desenvolvidos, cada um com:
   - Título do Capítulo (H2)
   - Texto profundo e envolvente (mínimo 500 palavras por capítulo)
   - Versículos bíblicos aplicados
   - Uma oração prática ao final.
4. Conclusão e convite à ação.

REGRAS DE FORMATAÇÃO:
- Use tags HTML semânticas (<h1>, <h2>, <p>, <blockquote> para versículos, <em>).
- NÃO use blocos de código markdown.
- NÃO invente versículos, use referências reais.
- O texto deve ser formatado para leitura premium.

ALÉM DO CONTEÚDO, gere também um código SVG para uma capa minimalista e elegante do livro.

RESPOSTA ESPERADA (JSON):
{
  "content": "Conteúdo HTML aqui...",
  "cover": "<svg>...</svg>"
}
`;

  try {
    const model = await getGeminiModel();
    const { data, error } = await supabase.functions.invoke('gemini-proxy', {
      body: { prompt, model }
    });

    if (error) throw error;

    let text = data.text;
    text = text.replace(/```json/g, '').replace(/```/g, '').trim();

    const parsed = JSON.parse(text);
    return {
      content: parsed.content,
      cover: parsed.cover
    };
  } catch (err) {
    console.error('Erro ao gerar e-book:', err);
    throw err;
  }
};

export const generateBookCover = async (theme: string): Promise<string> => {
  const prompt = `Gere um código SVG para uma capa de livro cristão minimalista e moderna.
Tema: ${theme}
A capa deve ter:
- Fundo elegante (gradiente suave)
- Título legível
- Um ícone ou elemento gráfico sutil relacionado ao tema.
- Dimensões 400x600.
Retorne APENAS o código SVG.`;

  try {
    const model = await getGeminiModel();
    const { data, error } = await supabase.functions.invoke('gemini-proxy', {
      body: { prompt, model }
    });

    if (error) throw error;
    return data?.text || '';
  } catch (err) {
    console.error('Erro ao gerar capa:', err);
    return '';
  }
};

export const generateSocialPost = async (bookTitle: string) => {
  const prompt = `Você é um gestor de mídias sociais especializado em conteúdo cristão.
Gere conteúdo promocional para o livro "${bookTitle}".
Retorne APENAS um JSON válido com a seguinte estrutura:
{
  "instagramCaption": "Legenda envolvente para o feed...",
  "storyPhrase": "Frase curta de impacto para os stories...",
  "hashtags": ["#tag1", "#tag2"]
}`;

  try {
    const model = await getGeminiModel();
    const { data, error } = await supabase.functions.invoke('gemini-proxy', {
      body: { prompt, model }
    });

    if (error) throw error;

    let text = data?.text || '{}';
    text = text.replace(/```json/g, '').replace(/```/g, '').trim();

    return JSON.parse(text);
  } catch (err) {
    console.error('Erro ao gerar post social:', err);
    throw err;
  }
};
export const generatePostCaption = async (mode: 'general' | 'personalized' = 'general', postType: string = 'default_carousel') => {
  const result = await generateCarouselPost("Mensagem do Dia", "Inspirador", 'feed', postType, mode);
  return {
    caption: result.caption,
    hashtags: result.hashtags,
    date: result.date
  };
};
export const searchAIBooks = async () => '';
