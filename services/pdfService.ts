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
        padding: '60px 80px 30px 80px',
        zIndex: '-9999',
        visibility: 'visible',
        pointerEvents: 'none',
        boxSizing: 'border-box',
        fontFamily: "'Georgia', 'Times New Roman', serif",
        fontSize: '18px',
        lineHeight: '1.6'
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
    const pxPageLimit = 1110;
    const pages: HTMLElement[][] = [];
    let currentPage: HTMLElement[] = [];

    // Variáveis de limpeza para evitar estilos dark
    const cleanEl = (el: HTMLElement) => {
        el.className = el.className.split(' ').filter(c => !c.startsWith('dark:')).join(' ');
        el.style.color = '#000';
        el.style.backgroundColor = 'transparent';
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
        cleanEl(el);

        const isMainTitle = el.tagName === 'H1';
        const shouldForceBreak = isMainTitle && contentContainer.children.length > 0;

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
