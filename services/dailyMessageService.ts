// Daily Bible verses for the homepage banner
// Each verse rotates based on the day of the month (1-31)

export interface DailyMessage {
    title: string;
    description: string;
    cta: string;
}

const dailyMessages: DailyMessage[] = [
    {
        title: "Confie no Senhor",
        description: "Confia no Senhor de todo o teu coração e não te estribes no teu próprio entendimento. — Provérbios 3:5",
        cta: "Explorar Agora"
    },
    {
        title: "Força e Coragem",
        description: "Esforça-te e tem bom ânimo; não temas, nem te espantes, porque o Senhor, teu Deus, é contigo por onde quer que andares. — Josué 1:9",
        cta: "Descobrir Mais"
    },
    {
        title: "Paz de Deus",
        description: "E a paz de Deus, que excede todo o entendimento, guardará os vossos corações e os vossos sentimentos em Cristo Jesus. — Filipenses 4:7",
        cta: "Explorar Agora"
    },
    {
        title: "Amor Incondicional",
        description: "Porque Deus amou o mundo de tal maneira que deu o seu Filho unigênito, para que todo aquele que nele crê não pereça, mas tenha a vida eterna. — João 3:16",
        cta: "Ver Conteúdo"
    },
    {
        title: "Renovação Diária",
        description: "As misericórdias do Senhor são a causa de não sermos consumidos, porque as suas misericórdias não têm fim; renovam-se cada manhã. — Lamentações 3:22-23",
        cta: "Começar Hoje"
    },
    {
        title: "Tudo Posso",
        description: "Posso todas as coisas naquele que me fortalece. — Filipenses 4:13",
        cta: "Explorar Agora"
    },
    {
        title: "Descanso em Deus",
        description: "Vinde a mim, todos os que estais cansados e oprimidos, e eu vos aliviarei. — Mateus 11:28",
        cta: "Iniciar Jornada"
    },
    {
        title: "Luz do Mundo",
        description: "Lâmpada para os meus pés é a tua palavra e luz, para o meu caminho. — Salmos 119:105",
        cta: "Descobrir Mais"
    },
    {
        title: "Esperança Firme",
        description: "Porque eu bem sei os pensamentos que tenho a vosso respeito, diz o Senhor; pensamentos de paz e não de mal, para vos dar o fim que esperais. — Jeremias 29:11",
        cta: "Explorar Agora"
    },
    {
        title: "Alegria no Senhor",
        description: "A alegria do Senhor é a vossa força. — Neemias 8:10",
        cta: "Ver Conteúdo"
    },
    {
        title: "Amor Perfeito",
        description: "No amor não há temor; antes, o perfeito amor lança fora o temor. — 1 João 4:18",
        cta: "Explorar Agora"
    },
    {
        title: "Graça Suficiente",
        description: "A minha graça te basta, porque o meu poder se aperfeiçoa na fraqueza. — 2 Coríntios 12:9",
        cta: "Descobrir Mais"
    },
    {
        title: "Bom Pastor",
        description: "O Senhor é o meu pastor; nada me faltará. — Salmos 23:1",
        cta: "Explorar Agora"
    },
    {
        title: "Fé Inabalável",
        description: "Ora, a fé é o firme fundamento das coisas que se esperam e a prova das coisas que se não veem. — Hebreus 11:1",
        cta: "Iniciar Leitura"
    },
    {
        title: "Vida Abundante",
        description: "Eu vim para que tenham vida e a tenham com abundância. — João 10:10",
        cta: "Explorar Agora"
    },
    {
        title: "Refúgio Seguro",
        description: "Deus é o nosso refúgio e fortaleza, socorro bem presente na angústia. — Salmos 46:1",
        cta: "Ver Conteúdo"
    },
    {
        title: "Sabedoria Divina",
        description: "Se algum de vós tem falta de sabedoria, peça-a a Deus, que a todos dá liberalmente e não censura, e ser-lhe-á dada. — Tiago 1:5",
        cta: "Descobrir Mais"
    },
    {
        title: "Amor ao Próximo",
        description: "Amarás o teu próximo como a ti mesmo. — Mateus 22:39",
        cta: "Explorar Agora"
    },
    {
        title: "Perdão Abundante",
        description: "Se confessarmos os nossos pecados, ele é fiel e justo para nos perdoar os pecados e nos purificar de toda injustiça. — 1 João 1:9",
        cta: "Começar Agora"
    },
    {
        title: "Vitória em Cristo",
        description: "Mas graças a Deus, que nos dá a vitória por nosso Senhor Jesus Cristo. — 1 Coríntios 15:57",
        cta: "Explorar Agora"
    },
    {
        title: "Oração Poderosa",
        description: "Pedi, e dar-se-vos-á; buscai e achareis; batei, e abrir-se-vos-á. — Mateus 7:7",
        cta: "Ver Conteúdo"
    },
    {
        title: "Presença Constante",
        description: "Eis que estou convosco todos os dias, até à consumação dos séculos. — Mateus 28:20",
        cta: "Explorar Agora"
    },
    {
        title: "Novo em Cristo",
        description: "Assim que, se alguém está em Cristo, nova criatura é: as coisas velhas já passaram; eis que tudo se fez novo. — 2 Coríntios 5:17",
        cta: "Descobrir Mais"
    },
    {
        title: "Cuidado de Deus",
        description: "Lançando sobre ele toda a vossa ansiedade, porque ele tem cuidado de vós. — 1 Pedro 5:7",
        cta: "Explorar Agora"
    },
    {
        title: "Fruto do Espírito",
        description: "Mas o fruto do Espírito é: amor, gozo, paz, longanimidade, benignidade, bondade, fé, mansidão, temperança. — Gálatas 5:22-23",
        cta: "Iniciar Jornada"
    },
    {
        title: "Palavra Viva",
        description: "Porque a palavra de Deus é viva, e eficaz, e mais penetrante do que qualquer espada de dois gumes. — Hebreus 4:12",
        cta: "Explorar Agora"
    },
    {
        title: "Justiça e Paz",
        description: "Buscai primeiro o Reino de Deus, e a sua justiça, e todas essas coisas vos serão acrescentadas. — Mateus 6:33",
        cta: "Ver Conteúdo"
    },
    {
        title: "Amor de Cristo",
        description: "Quem nos separará do amor de Cristo? A tribulação, ou a angústia, ou a perseguição, ou a fome, ou a nudez, ou o perigo, ou a espada? — Romanos 8:35",
        cta: "Descobrir Mais"
    },
    {
        title: "Salvação Gratuita",
        description: "Porque pela graça sois salvos, por meio da fé; e isso não vem de vós; é dom de Deus. — Efésios 2:8",
        cta: "Explorar Agora"
    },
    {
        title: "Promessas Fiéis",
        description: "Fiel é o que vos chama, o qual também o fará. — 1 Tessalonicenses 5:24",
        cta: "Começar Hoje"
    },
    {
        title: "Caminho Verdadeiro",
        description: "Disse-lhe Jesus: Eu sou o caminho, e a verdade, e a vida. Ninguém vem ao Pai senão por mim. — João 14:6",
        cta: "Explorar Agora"
    }
];

/**
 * Get the daily message based on the current day of the month
 * @returns DailyMessage object with title, description, and CTA
 */
export const getDailyMessage = (): DailyMessage => {
    const today = new Date();
    const dayOfMonth = today.getDate(); // 1-31

    // Array is 0-indexed, so we subtract 1
    const messageIndex = dayOfMonth - 1;

    return dailyMessages[messageIndex];
};

/**
 * Get a specific message by day (useful for testing)
 * @param day - Day of the month (1-31)
 * @returns DailyMessage object
 */
export const getMessageByDay = (day: number): DailyMessage => {
    if (day < 1 || day > 31) {
        throw new Error('Day must be between 1 and 31');
    }
    return dailyMessages[day - 1];
};
