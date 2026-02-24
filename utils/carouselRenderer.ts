import { CarouselSlide } from '../types';

export const wrapText = (text: any, x: number, y: number, fontSize: number, lineHeight: number, maxWidth: number, align: 'start' | 'middle' = 'middle', color: string = '#064E3B', fontWeight: string = '500') => {
    if (typeof text !== 'string' || !text) return { html: '', height: 0 };

    // Temporariamente remove markers para cálculo de largura preciso
    const cleanText = text.replace(/\*\*/g, '');
    const wordsWithMarkers = text.split(' ');
    const wordsClean = cleanText.split(' ');

    let lines: string[] = [];
    let currentLine = '';
    let currentLineClean = '';

    const getWidth = (str: string) => {
        const factor = fontWeight === '900' || fontWeight === 'black' ? 0.8 : 0.65;
        return str.length * fontSize * factor;
    };

    wordsWithMarkers.forEach((word, i) => {
        const wordClean = wordsClean[i];
        const testLineClean = currentLineClean + (currentLineClean ? ' ' : '') + wordClean;

        if (getWidth(testLineClean) > maxWidth && currentLineClean) {
            lines.push(currentLine);
            currentLine = word;
            currentLineClean = wordClean;
        } else {
            currentLine = currentLine + (currentLine ? ' ' : '') + word;
            currentLineClean = testLineClean;
        }
    });
    if (currentLine) lines.push(currentLine);

    const html = lines.map((line, i) => {
        // Converte **texto** em <tspan font-weight="900">texto</tspan>
        const formattedLine = line.replace(/\*\*(.*?)\*\*/g, `<tspan font-weight="900">$1</tspan>`);
        return `<text x="${x}" y="${y + i * lineHeight}" font-family="'Times New Roman', serif" font-size="${fontSize}" fill="${color}" text-anchor="${align}" font-weight="${fontWeight}">${formattedLine}</text>`;
    }).join('\n');

    return { html, height: lines.length * lineHeight };
};

export const generateSVG = (dateStr: string, slide: CarouselSlide, index: number, total: number, format: 'feed' | 'story' = 'feed', signature: string = '@dtoque.cristao', heroImage?: string) => {
    if (!slide) return '';
    let title = slide.title || '';
    let content = slide.content || '';
    const isStory = format === 'story';

    // --- DETECÇÃO DE NOME ---
    // Procura por "Oi Nome," ou "Nome," no início do texto
    const nameMatch = content.match(/^(?:Oi\s+|Ola\s+)?([A-ZÀ-Ú][a-zà-ú]+),\s*/i);
    if (nameMatch) {
        const fullNameMatch = nameMatch[0];
        const name = nameMatch[1];

        // Título vira apenas o nome
        title = name.toUpperCase();

        // Remove o prefixo (Ex: "Oi Juliana, ") do conteúdo
        content = content.replace(fullNameMatch, '');
    }

    // Configurações Globais
    const bgColor = '#FFFFFF';
    const textColor = '#333333';
    const accentColor = '#1E3A8A'; // Azul da Marca
    const fontFamily = "'Times New Roman', serif";

    // Dimensões
    const width = 1080;
    const height = isStory ? 1920 : 1080;
    const centerX = width / 2;

    // --- POSICIONAMENTO DO LAYOUT REFINADO (MAXIMIZANDO ESPAÇO) ---

    // 1. Título (Topo)
    const titleY = isStory ? 130 : 80;
    const titleSize = isStory ? 56 : 46;

    // 2. Imagem (Reduzida para dar espaço ao texto)
    const imageSize = isStory ? 600 : 450;
    const imageY = isStory ? 200 : 140;

    // 3. Conteúdo (Abaixo da Imagem, Compacto)
    const contentStartY = imageY + imageSize + (isStory ? 50 : 40);
    const contentWidth = isStory ? 900 : 960;
    const contentSize = isStory ? 38 : 32; // Fonte ainda menor
    const contentLeading = contentSize * 1.35;

    // Helper de Imagem (Borda fina e clara)
    const imageElement = heroImage ? `
        <defs>
            <clipPath id="centerImageMask">
                 <rect x="${centerX - imageSize / 2}" y="${imageY}" width="${imageSize}" height="${imageSize}" rx="20" />
            </clipPath>
        </defs>
        
        <image 
            href="${heroImage}" 
            x="${centerX - imageSize / 2}" 
            y="${imageY}" 
            width="${imageSize}" 
            height="${imageSize}" 
            preserveAspectRatio="xMidYMid slice"
            clip-path="url(#centerImageMask)"
        />
        
        <!-- Borda Fina e Clara -->
        <rect x="${centerX - imageSize / 2}" y="${imageY}" width="${imageSize}" height="${imageSize}" rx="20" fill="none" stroke="#EEEEEE" stroke-width="1" />
    ` : '';

    // Renderiza Título
    const titleRes = wrapText(title.toUpperCase(), centerX, titleY, titleSize, titleSize * 1.1, width - 100, 'middle', accentColor, 'bold');

    // Renderiza Conteúdo
    const contentRes = wrapText(content, centerX, contentStartY, contentSize, contentLeading, contentWidth, 'middle', textColor, 'normal');

    return `<svg viewBox="0 0 ${width} ${height}" xmlns="http://www.w3.org/2000/svg">
        <rect width="100%" height="100%" fill="${bgColor}" />
        
        <g color="${accentColor}">
            ${titleRes.html}
        </g>
        ${imageElement}
        ${contentRes.html}

        <!-- Assinatura (Rodapé seguro) -->
        <text x="${centerX}" y="${height - 35}" font-family="${fontFamily}" font-size="18" fill="#AAA" text-anchor="middle" font-weight="normal">${signature}</text>
    </svg>`;
};
