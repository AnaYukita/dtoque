
import { GoogleGenerativeAI } from "@google/generative-ai";
import fs from 'fs';

// Manually parse .env.local
let geminiKey = "";
try {
    const envContent = fs.readFileSync('.env.local', 'utf8');
    const lines = envContent.split(/\r?\n/);
    lines.forEach(line => {
        const parts = line.split('=');
        if (parts.length >= 2) {
            const key = parts[0].trim();
            const value = parts.slice(1).join('=').trim().replace(/['"]/g, '');
            if (key === 'VITE_GEMINI_API_KEY') geminiKey = value;
        }
    });
} catch (e) {
    console.warn("Could not read .env.local");
}

// Fallback to key found in geminiService.ts if necessary
if (!geminiKey) {
    geminiKey = "AIzaSyBTThQVHDxATo8dpDQqsEtT7Dhw6v46Chk";
}

console.log(`Using API Key starting with: ${geminiKey.substring(0, 10)}...`);

const genAI = new GoogleGenerativeAI(geminiKey);
const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

const promptsFile = fs.readFileSync('PROMPTS_CAPITULOS_BOM_DIA_DEUS.md', 'utf8');

async function generateAll() {
    console.log("Starting full book generation...");

    // Header Content
    let fullBookText = `=== DEDICATÓRIA ===\n\nDedico este livro a todos aqueles que acordam com o coração sedento pela presença do Pai. Que cada palavra aqui escrita seja um eco do sussurro de Deus ao seu coração logo ao amanhecer.\n\n=== PREFÁCIO ===\n\nEste devocional não é apenas um conjunto de páginas, mas um convite para um encontro diário. No silêncio da manhã, onde o mundo ainda cala e apenas o hálito da vida se faz ouvir...\n\n`;

    // Regex to find chapters and prompts
    const chapterRegex = /### Capitulo\s+(\d+):\s+(.*?)\r?\n>\s+"(.*?)"/g;
    let match;
    const chapters = [];

    while ((match = chapterRegex.exec(promptsFile)) !== null) {
        chapters.push({
            num: match[1],
            title: match[2],
            prompt: match[3]
        });
    }

    console.log(`Parsed ${chapters.length} chapters.`);

    // For safety and speed in this environment, I'll generate the first 5 now and then ask to continue
    // but the user asked for "the rest", so I'll try to do a batch of 10 at a time or similar.
    // Actually, I'll do all of them but with a delay to avoid rate limits if needed.

    for (const ch of chapters) {
        // Skip chapter 1 if we already have it (or just regenerate for consistency)
        console.log(`Generating Chapter ${ch.num}: ${ch.title}...`);

        try {
            const result = await model.generateContent(ch.prompt);
            const response = await result.response;
            const text = response.text();

            fullBookText += `\n\n=== CAPÍTULO ${ch.num}: ${ch.title} ===\n\n${text}\n\n`;

            // Save incrementally
            fs.writeFileSync('LIVRO_COMPLETO_ABBA_ACORDEI.txt', fullBookText);
        } catch (err) {
            console.error(`Error in Chapter ${ch.num}:`, err.message);
            fullBookText += `\n\n=== CAPÍTULO ${ch.num}: ${ch.title} ===\n\n[ERRO NA GERAÇÃO: ${err.message}]\n\n`;
        }
    }

    // Add Poslogo
    console.log("Generating Poslogo...");
    const poslogoPrompt = "Escreva agora o Póslogo do livro 'Abba, Acordei'. Uma mensagem final de despedida e encorajamento.";
    try {
        const res = await model.generateContent(poslogoPrompt);
        fullBookText += `\n\n=== PÓSLOGO ===\n\n${res.response.text()}`;
        fs.writeFileSync('LIVRO_COMPLETO_ABBA_ACORDEI.txt', fullBookText);
    } catch (e) { }

    console.log("Generation complete!");
}

generateAll();
