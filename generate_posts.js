const fs = require('fs');

const posts = [
    {
        day: '01/03',
        name: 'Ana',
        verse: 'O Senhor é o meu pastor; de nada terei falta. (Salmos 23:1)',
        prayer: 'Senhor, obrigado por cuidar de mim em cada detalhe. Confio em Ti.',
        image: 'Paisagem serena com ovelhas em um pasto verdejante, luz suave da manhã.'
    },
    {
        day: '02/03',
        name: 'Carlos',
        verse: 'Tudo posso naquele que me fortalece. (Filipenses 4:13)',
        prayer: 'Pai, dá-me forças para vencer os desafios de hoje. Creio na Tua força.',
        image: 'Alguém subindo uma montanha ao nascer do sol, simbolizando conquista.'
    },
    {
        day: '03/03',
        name: 'Beatriz',
        verse: 'Porque sou eu que conheço os planos que tenho para vocês... planos de fazê-los prosperar. (Jeremias 29:11)',
        prayer: 'Deus, entrego meu futuro em Tuas mãos. Guia meus passos.',
        image: 'Bússola antiga sobre um mapa, luz dourada iluminando o caminho.'
    },
    {
        day: '04/03',
        name: 'Daniel',
        verse: 'Entregue o seu caminho ao Senhor; confie nele, e ele agirá. (Salmos 37:5)',
        prayer: 'Senhor, descanso na certeza de que Tu estás no controle de tudo.',
        image: 'Mãos abertas soltando uma folha ao vento, simbolizando entrega.'
    },
    {
        day: '05/03',
        name: 'Eduarda',
        verse: 'O Senhor é a minha luz e a minha salvação; de quem terei medo? (Salmos 27:1)',
        prayer: 'Pai, afasta todo medo do meu coração. Tu és minha luz.',
        image: 'Farol iluminando um mar agitado à noite, transmitindo segurança.'
    },
    {
        day: '06/03',
        name: 'Felipe',
        verse: 'Mas os que esperam no Senhor renovarão as suas forças. (Isaías 40:31)',
        prayer: 'Senhor, renova minhas energias. Ensina-me a esperar em Ti.',
        image: 'Águia voando alto acima das nuvens, céu azul límpido.'
    },
    {
        day: '07/03',
        name: 'Gabriela',
        verse: 'Lancem sobre ele toda a sua ansiedade, porque ele tem cuidado de vocês. (1 Pedro 5:7)',
        prayer: 'Deus, tira do meu peito toda ansiedade e traz Tua paz.',
        image: 'Pessoa sentada à beira de um lago calmo, refletindo paz.'
    },
    {
        day: '08/03',
        name: 'Henrique',
        verse: 'Se Deus é por nós, quem será contra nós? (Romanos 8:31)',
        prayer: 'Pai, contigo sou mais que vencedor. Nada pode me parar.',
        image: 'Silhueta de um guerreiro ou leão com luz radiante ao fundo.'
    },
    {
        day: '09/03',
        name: 'Isabela',
        verse: 'Alegrem-se sempre no Senhor. Novamente direi: alegrem-se! (Filipenses 4:4)',
        prayer: 'Senhor, enche meu coração da Tua alegria verdadeira hoje.',
        image: 'Campo de girassóis vibrantes sob um sol brilhante.'
    },
    {
        day: '10/03',
        name: 'João',
        verse: 'Vinde a mim, todos os que estais cansados e oprimidos, e eu vos aliviarei. (Mateus 11:28)',
        prayer: 'Jesus, encontro em Ti o descanso para minha alma. Obrigado.',
        image: 'Banco de madeira vazio em um parque outonal, convidativo.'
    },
    {
        day: '11/03',
        name: 'Karina',
        verse: 'Elevo os meus olhos para os montes; de onde me vem o socorro? O meu socorro vem do Senhor. (Salmos 121:1-2)',
        prayer: 'Deus, meu socorro vem de Ti. Guarda minha vida.',
        image: 'Montanhas majestosas com picos nevados sob o céu azul.'
    },
    {
        day: '12/03',
        name: 'Lucas',
        verse: 'Mil cairão ao teu lado, e dez mil à tua direita, mas tu não serás atingido. (Salmos 91:7)',
        prayer: 'Senhor, obrigado pela Tua proteção constante sobre mim e minha casa.',
        image: 'Escudo antigo ou uma cúpula de luz protegendo uma casa.'
    },
    {
        day: '13/03',
        name: 'Mariana',
        verse: 'Sabemos que Deus age em todas as coisas para o bem daqueles que o amam. (Romanos 8:28)',
        prayer: 'Pai, confio que tudo coopera para o meu bem. Tu és fiel.',
        image: 'Quebra-cabeça sendo montado, peças se encaixando perfeitamente.'
    },
    {
        day: '14/03',
        name: 'Nícolas',
        verse: 'Não fui eu que ordenei a você? Seja forte e corajoso! (Josué 1:9)',
        prayer: 'Deus, ajuda-me a ter coragem para enfrentar os desafios de hoje.',
        image: 'Pessoa parada diante de um caminho desconhecido com postura confiante.'
    },
    {
        day: '15/03',
        name: 'Olívia',
        verse: 'O amor é paciente, o amor é bondoso. (1 Coríntios 13:4)',
        prayer: 'Senhor, ensina-me a amar como Tu amas. Dá-me paciência.',
        image: 'Mãos segurando um coração pulsante ou flores delicadas.'
    },
    {
        day: '16/03',
        name: 'Pedro',
        verse: 'Porque a palavra de Deus é viva e eficaz. (Hebreus 4:12)',
        prayer: 'Pai, que Tua palavra transforme meu coração a cada dia.',
        image: 'Bíblia aberta com luz emanando das páginas.'
    },
    {
        day: '17/03',
        name: 'Quintino',
        verse: 'Busquem, pois, em primeiro lugar o Reino de Deus e a sua justiça. (Mateus 6:33)',
        prayer: 'Senhor, que Tu sejas sempre a prioridade em minha vida.',
        image: 'Coroa dourada simples sobre uma mesa, simbolizando o Reino.'
    },
    {
        day: '18/03',
        name: 'Rafaela',
        verse: 'Deem graças em todas as circunstâncias, pois esta é a vontade de Deus. (1 Tessalonicenses 5:18)',
        prayer: 'Deus, te agradeço por tudo, pois sei que és bom o tempo todo.',
        image: 'Mãos levantadas em agradecimento em um campo de trigo.'
    },
    {
        day: '19/03',
        name: 'Samuel',
        verse: 'Clame a mim e eu responderei e lhe direi coisas grandiosas e insondáveis. (Jeremias 33:3)',
        prayer: 'Pai, eu clamo a Ti. Revela-me a Tua vontade.',
        image: 'Céu estrelado vasto e profundo, sugerindo mistério e grandeza.'
    },
    {
        day: '20/03',
        name: 'Tatiane',
        verse: 'O Senhor te abençoe e te guarde. (Números 6:24)',
        prayer: 'Senhor, abençoa meu dia e guarda minha família.',
        image: 'Raios de sol atravessando as nuvens e iluminando um caminho.'
    },
    {
        day: '21/03',
        name: 'Uriel',
        verse: 'Aquele que habita no abrigo do Altíssimo e descansa à sombra do Todo-poderoso... (Salmos 91:1)',
        prayer: 'Deus, escondo-me em Ti. Tu és meu refúgio seguro.',
        image: 'Tenda ou abrigo seguro em meio a uma tempestade distante.'
    },
    {
        day: '22/03',
        name: 'Valentina',
        verse: 'Espere no Senhor. Seja forte! Coragem! Espere no Senhor. (Salmos 27:14)',
        prayer: 'Pai, fortalece meu coração enquanto espero no Teu tempo.',
        image: 'Relógio de areia (ampulheta) com areia dourada.'
    },
    {
        day: '23/03',
        name: 'Wagner',
        verse: 'A paz de Deus, que excede todo o entendimento, guardará os seus corações. (Filipenses 4:7)',
        prayer: 'Senhor, inunda meu ser com a Tua paz que não tem fim.',
        image: 'Lago espelhado refletindo montanhas, quietude absoluta.'
    },
    {
        day: '24/03',
        name: 'Xavier',
        verse: 'Pois nada é impossível para Deus. (Lucas 1:37)',
        prayer: 'Deus, eu creio no impossível. Realiza o Teu milagre.',
        image: 'Mão tocando o céu, ou uma flor nascendo no deserto.'
    },
    {
        day: '25/03',
        name: 'Yara',
        verse: 'Lâmpada para os meus pés é a tua palavra e luz para o meu caminho. (Salmos 119:105)',
        prayer: 'Pai, guia meus passos com a Tua verdade.',
        image: 'Lanterna antiga iluminando um caminho de pedras à noite.'
    },
    {
        day: '26/03',
        name: 'Zélia',
        verse: 'O Senhor lutará por vocês; tão somente acalmem-se. (Êxodo 14:14)',
        prayer: 'Senhor, entrego minhas batalhas a Ti. Descanso em Tua vitória.',
        image: 'Espada descansando sobre uma rocha, significando vitória garantida.'
    },
    {
        day: '27/03',
        name: 'André',
        verse: 'Provai e vede que o Senhor é bom. (Salmos 34:8)',
        prayer: 'Deus, quero experimentar mais da Tua bondade hoje.',
        image: 'Mesa farta com frutas e pão, simbolizando bondade e provisão.'
    },
    {
        day: '28/03',
        name: 'Bianca',
        verse: 'Bem-aventurados os puros de coração, pois verão a Deus. (Mateus 5:8)',
        prayer: 'Pai, purifica meu coração para que eu possa Te ver.',
        image: 'Gota de água cristalina caindo em um espelho d\'água.'
    },
    {
        day: '29/03',
        name: 'César',
        verse: 'Busquei o Senhor, e ele me respondeu; livrou-me de todos os meus temores. (Salmos 34:4)',
        prayer: 'Senhor, obrigado por me ouvir e me libertar do medo.',
        image: 'Pessoa de braços abertos no topo de uma colina, livre.'
    },
    {
        day: '30/03',
        name: 'Diana',
        verse: 'Porque dele, e por ele, e para ele são todas as coisas. (Romanos 11:36)',
        prayer: 'Deus, minha vida é para Ti. Tudo é Teu.',
        image: 'Universo vasto, galáxias, mostrando a grandeza da criação.'
    },
    {
        day: '31/03',
        name: 'Elias',
        verse: 'Até aqui o Senhor nos ajudou. (1 Samuel 7:12)',
        prayer: 'Senhor, gratidão por mais um mês vencido. Tu és fiel!',
        image: 'Pedra memorial ou marco em um caminho, celebrando a jornada.'
    }
];

// Generate CSV content
const header = 'Data,Nome,Versículo,Oração,Descrição da Imagem\n';
const rows = posts.map(p => `"${p.day}","${p.name}","${p.verse}","${p.prayer}","${p.image}"`).join('\n');
const csvContent = header + rows;

fs.writeFileSync('conteudo_postagens_marco.csv', csvContent, 'utf8');
console.log('CSV file generated successfully.');
