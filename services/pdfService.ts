import { jsPDF } from 'jspdf';
import html2canvas from 'html2canvas';

export interface PDFData {
    title: string;
    content: string;
    author?: string;
    category?: string;
    onProgress?: (current: number, total: number) => void;
}

export const generateEbookPDF = async (data: PDFData) => {
    const { title, content, author, category, onProgress } = data;

    // 1. Aguarda fontes carregarem
    await document.fonts.ready;

    // 2. Cria o Stage de Renderização
    const stage = document.createElement('div');
    stage.id = 'lumina-pdf-export-stage';
    Object.assign(stage.style, {
        position: 'fixed',
        top: '-10000px', // Fora da vista, mas "visível" para o renderizador
        left: '0',
        width: '800px',
        height: 'auto',
        background: '#ffffff',
        color: '#000000',
        padding: '114px 76px 76px 114px', // ABNT: Superior 3cm, Direita 2cm, Inferior 2cm, Esquerda 3cm
        zIndex: '-9999',
        visibility: 'visible',
        pointerEvents: 'none',
        boxSizing: 'border-box',
        fontFamily: "'Roboto', sans-serif",
        fontSize: '18px',
        lineHeight: '1.5'
    });
    document.body.appendChild(stage);

    const contentContainer = document.createElement('div');
    contentContainer.className = 'ebook-premium max-w-none pdf-export-mode';
    stage.appendChild(contentContainer);

    // 3. Processamento Inicial (Element Flattening)
    const tempDiv = document.createElement('div');
    tempDiv.innerHTML = content;

    const flattenElements = (node: Node): HTMLElement[] => {
        let result: HTMLElement[] = [];
        const blockTags = ['P', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'IMG', 'UL', 'OL', 'LI', 'BLOCKQUOTE', 'HR', 'TABLE'];
        node.childNodes.forEach(child => {
            if (child.nodeType === Node.ELEMENT_NODE) {
                const el = child as HTMLElement;
                const hasElementChildren = Array.from(el.childNodes).some(c => c.nodeType === Node.ELEMENT_NODE);
                if (blockTags.includes(el.tagName) || !hasElementChildren) {
                    result.push(el);
                } else {
                    result = result.concat(flattenElements(el));
                }
            }
        });
        return result;
    };

    let elements = flattenElements(tempDiv);

    // 4. Fase 1: Paginação Rápida (Calcula as páginas sem gerar PDF ainda)
    // A4 total height at 800px width is ~1131px. 
    // Content limit = 1131 - 76 (bottom padding of 2cm target) = 1055px.
    const pxPageLimit = 1055;
    const pages: HTMLElement[][] = [];
    let currentPage: HTMLElement[] = [];
    let isInsideSumario = false;

    // Variáveis de limpeza para evitar estilos dark, mas mantendo o tema claro premium
    const cleanEl = (el: HTMLElement) => {
        el.className = el.className.split(' ').filter(c => !c.startsWith('dark:')).join(' ');

        // Se não for um elemento com estilo específico (como blockquote), garantimos o contraste
        if (!el.style.color && el.tagName !== 'BLOCKQUOTE' && !el.closest('blockquote')) {
            el.style.color = '#333';
        }

        el.style.backgroundColor = 'transparent';
        if (!el.style.textAlign) el.style.textAlign = 'justify';
        if (!el.style.lineHeight) el.style.lineHeight = '1.5';
        if (!el.style.fontSize) el.style.fontSize = '18px';

        // Estilos para Títulos Premium
        if (['H1', 'H2', 'H3'].includes(el.tagName)) {
            el.style.fontFamily = "'Playfair Display', serif";
            el.style.color = '#4A7FB8'; // var(--primary-dark)
            el.style.textAlign = 'center';
            el.style.textIndent = '0';
            el.style.marginTop = '2.5rem';
            el.style.marginBottom = '1.5rem';
        }

        if (el.tagName === 'H1') {
            el.style.fontSize = '2.5rem';
            el.style.borderBottom = '2px solid #DAA520'; // var(--accent-gold)
            el.style.paddingBottom = '1rem';
            el.style.textTransform = 'uppercase';
            el.style.fontWeight = 'bold';
            el.style.marginTop = '0';
        }

        // Estilos para Citações (Blockquote)
        if (el.tagName === 'BLOCKQUOTE') {
            el.style.borderLeft = '4px solid #DAA520';
            el.style.backgroundColor = '#fffdf5';
            el.style.padding = '1.5rem';
            el.style.margin = '2rem 0';
            el.style.fontStyle = 'italic';
            el.style.borderRadius = '0 1rem 1rem 0';
            el.style.textIndent = '0';
            el.style.color = '#555';
        }

        // Margens para parágrafos
        if (el.tagName === 'P') {
            if (!el.style.marginBottom) el.style.marginBottom = '16px';
            const text = el.innerText.trim();
            const isListItem = /^\d+[\.\s]/.test(text) || isInsideSumario;

            if (isListItem) {
                el.style.textIndent = '0';
            } else {
                el.style.textIndent = '1.25cm';
            }
        }
        if (el.tagName === 'IMG' || el.tagName === 'SVG') {
            el.style.maxWidth = '100%';
            el.style.height = 'auto';
            el.style.display = 'block';
            el.style.margin = '20px auto';
        }
        Array.from(el.children).forEach(c => {
            if (c instanceof HTMLElement) cleanEl(c);
        });
    };

    contentContainer.innerHTML = '';
    for (let i = 0; i < elements.length; i++) {
        const el = elements[i].cloneNode(true) as HTMLElement;
        const text = el.innerText.toUpperCase();

        // Detecta se estamos entrando ou saindo do Sumário
        if (text.includes('SUMÁRIO')) isInsideSumario = true;
        else if (el.tagName === 'H1' && isInsideSumario) isInsideSumario = false;

        cleanEl(el);

        const isMainTitle = el.tagName === 'H1';
        const isSumarioTitle = text.includes('SUMÁRIO');

        // Só força a quebra de página se:
        // 1. For o título do Sumário (independente da altura)
        // 2. For um H1 normal e a página já tiver conteúdo significativo
        const currentContentHeight = stage.offsetHeight;
        const shouldForceBreak = (isSumarioTitle && i > 0) || (isMainTitle && currentContentHeight > 800);

        if (shouldForceBreak) {
            pages.push([...currentPage]);
            contentContainer.innerHTML = '';
            currentPage = [];
        }

        contentContainer.appendChild(el);
        currentPage.push(el);

        if (stage.offsetHeight > pxPageLimit && contentContainer.children.length > 1) {
            contentContainer.removeChild(el);
            currentPage.pop();
            pages.push([...currentPage]);
            contentContainer.innerHTML = '';
            contentContainer.appendChild(el);
            currentPage = [el];
        }
    }
    if (currentPage.length > 0) pages.push(currentPage);

    // 5. Fase 2: Renderização com Feedback
    const doc = new jsPDF('p', 'mm', 'a4');
    const pageWidth = doc.internal.pageSize.getWidth();
    const totalPages = pages.length;

    for (let i = 0; i < totalPages; i++) {
        if (onProgress) onProgress(i + 1, totalPages);

        // Renderiza conteúdo da página
        contentContainer.innerHTML = '';
        pages[i].forEach(el => contentContainer.appendChild(el));

        // Adiciona Rodapé com Paginação
        const footer = document.createElement('div');
        footer.id = 'pdf-footer-pagination';
        Object.assign(footer.style, {
            position: 'absolute',
            bottom: '30px',
            left: '0',
            width: '100%',
            textAlign: 'center',
            fontSize: '10pt',
            fontFamily: "'Times New Roman', Times, serif",
            color: '#666',
            borderTop: '0.5px solid #eee',
            paddingTop: '10px'
        });
        footer.innerText = `Página ${i + 1} de ${totalPages}`;
        stage.appendChild(footer);

        // Aguarda micro-tempo para o navegador processar o DOM
        await new Promise(r => setTimeout(r, 30));

        stage.style.height = '1131px'; // Força altura A4 fixo para print
        const canvas = await html2canvas(stage, {
            scale: 1.5,
            useCORS: true,
            backgroundColor: '#ffffff',
            logging: false,
            windowWidth: 800
        });
        stage.style.height = 'auto';
        stage.removeChild(footer); // Remove para a próxima página

        const imgData = canvas.toDataURL('image/jpeg', 0.82);
        if (i > 0) doc.addPage();
        doc.addImage(imgData, 'JPEG', 0, 0, pageWidth, (canvas.height * pageWidth) / canvas.width);

        // Libera memória do canvas
        canvas.width = 0;
        canvas.height = 0;
    }

    // Metadados e Salvo
    doc.setProperties({
        title: title,
        author: author || 'Lumina AI',
        subject: category || 'E-book'
    });

    const fileName = title.replace(/[/\\?%*:|"<>]/g, '-').trim();
    doc.save(`${fileName}.pdf`);

    // Cleanup Final
    document.body.removeChild(stage);
};
