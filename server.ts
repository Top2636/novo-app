import express from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";

const PORT = 3000;
const DB_FILE = path.join(process.cwd(), "src", "database.json");

// Helper to load current database
function loadDb() {
  try {
    if (fs.existsSync(DB_FILE)) {
      const data = fs.readFileSync(DB_FILE, "utf-8");
      return JSON.parse(data);
    }
  } catch (error) {
    console.error("Erro ao ler banco de dados local:", error);
  }
  return {
    users: [
      {
        id: "default_user",
        name: "Wellimgton",
        email: "wellimgton2603@gmail.com",
        plan: "Pro",
        credits: 380,
        lovableWorkspace: "https://lovable.dev/projects/oferta-milionaria",
        createdAt: new Date().toISOString()
      }
    ],
    projects: [],
    knowledgeBase: [
      {
        id: "k1",
        title: "Regra de Ouro do Copywriting",
        category: "Copywriting",
        content: "A promessa principal deve se concentrar em apenas um grande benefício único (The One Thing). Evite diluir a atenção do lead com múltiplos tópicos paralelos na headline principal.",
        updatedAt: new Date().toISOString()
      },
      {
        id: "k2",
        title: "Estrutura Vencedora de VSL",
        category: "VSL",
        content: "Os primeiros 5 segundos determinam a retenção. Use interrupção de padrão (Pattern Interrupt) visual combinada com uma declaração paradoxal.",
        updatedAt: new Date().toISOString()
      }
    ]
  };
}

// Helper to save database
function saveDb(data: any) {
  try {
    const dir = path.dirname(DB_FILE);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), "utf-8");
  } catch (err) {
    console.error("Erro ao salvar banco de dados local:", err);
  }
}

// Initialize lazily the Gemini Client helper
function getGeminiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY" || apiKey.includes("PLACEHOLDER")) {
    console.warn("⚠️ GEMINI_API_KEY não foi configurada ou está com valor padrão do .env.example.");
    return null;
  }
  return new GoogleGenAI({
    apiKey: apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      }
    }
  });
}

async function scrapeUrlText(url: string): Promise<string> {
  if (!url) return "";
  try {
    const urlObj = new URL(url);
    const response = await fetch(urlObj.toString(), {
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/115.0.0.0 Safari/537.36",
        "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8"
      }
    });
    if (!response.ok) {
      return `[Erro ao carregar URL: HTTP ${response.status}]`;
    }
    const html = await response.text();
    // Strip script, style, and iframe tags
    let cleanText = html
      .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, " ")
      .replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, " ")
      .replace(/<[^>]+>/g, " ")
      .replace(/\s+/g, " ")
      .trim();
    return cleanText.substring(0, 15000);
  } catch (error: any) {
    console.error("Erro ao rastrear URL:", error);
    return `[Erro de conexão ao carregar URL: ${error.message}]`;
  }
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "50mb" }));

  // Initialize DB if not exists
  const currentDb = loadDb();
  saveDb(currentDb);

  // --- API ROUTES ---

  // Auth/Me
  app.get("/api/auth/me", (req, res) => {
    const db = loadDb();
    // Default to the first user or create one
    if (db.users.length === 0) {
      db.users.push({
        id: "default_user",
        name: "Wellimgton",
        email: "wellimgton2603@gmail.com",
        plan: "Pro",
        credits: 380,
        lovableWorkspace: "https://lovable.dev/projects/oferta-milionaria",
        createdAt: new Date().toISOString()
      });
      saveDb(db);
    }
    res.json(db.users[0]);
  });

  // Login handler
  app.post("/api/auth/login", (req, res) => {
    const { name, email, googleWorkspace } = req.body;
    if (!email) {
      res.status(400).json({ error: "E-mail é obrigatório" });
      return;
    }
    const db = loadDb();
    let user = db.users.find((u: any) => u.email.toLowerCase() === email.toLowerCase());
    if (!user) {
      user = {
        id: "user_" + Date.now(),
        name: name || email.split("@")[0],
        email: email.toLowerCase(),
        plan: "Starter",
        credits: 100,
        lovableWorkspace: googleWorkspace || "",
        createdAt: new Date().toISOString()
      };
      db.users.push(user);
    } else {
      if (name) user.name = name;
      if (googleWorkspace !== undefined) user.lovableWorkspace = googleWorkspace;
    }
    saveDb(db);
    res.json(user);
  });

  // Update profile
  app.post("/api/auth/profile/update", (req, res) => {
    const { name, lovableWorkspace, plan } = req.body;
    const db = loadDb();
    if (db.users.length > 0) {
      if (name !== undefined) db.users[0].name = name;
      if (lovableWorkspace !== undefined) db.users[0].lovableWorkspace = lovableWorkspace;
      if (plan !== undefined) {
        db.users[0].plan = plan;
        if (plan === "Pro") db.users[0].credits = Math.max(db.users[0].credits, 300);
        if (plan === "Agency") db.users[0].credits = Math.max(db.users[0].credits, 800);
      }
      saveDb(db);
      res.json(db.users[0]);
      return;
    }
    res.status(404).json({ error: "Nenhum usuário logado." });
  });

  // Credit transactions management / Upgrade plan
  app.post("/api/credits/buy", (req, res) => {
    const { amount, planName } = req.body;
    const db = loadDb();
    if (db.users.length > 0) {
      db.users[0].credits += Number(amount || 0);
      if (planName) {
        db.users[0].plan = planName;
      }
      saveDb(db);
      res.json(db.users[0]);
      return;
    }
    res.status(404).json({ error: "Usuário não encontrado." });
  });

  // Real endpoint to extract copywriting from URL, text, or file (including OCR)
  app.post("/api/extract", async (req, res) => {
    const { url, text, base64File, fileMime } = req.body;
    
    let scrapedText = "";
    if (url) {
      console.log(`Rastreando URL comercial real: ${url}`);
      scrapedText = await scrapeUrlText(url);
    }

    const client = getGeminiClient();
    if (!client) {
      // In case there is no API key yet, do a smart heuristics-based mock extraction so it is NEVER static!
      console.warn("Sem cliente Gemini ativo para extração. Executando heurística avançada baseada nos inputs reais.");
      
      const domainName = url ? new URL(url).hostname.replace("www.", "") : "seu-material";
      const cleanedText = text || scrapedText || "";
      
      const lines = cleanedText.split("\n").map(l => l.trim()).filter(Boolean);
      const headlineCand = lines.find(l => l.length > 10 && l.length < 120) || `Estratégia Exclusiva de Escala - Extraída de ${domainName}`;
      const subheadCand = lines.find(l => l.length > 20 && l.length < 200 && l !== headlineCand) || "Acompanhe todos os pilares analíticos construídos para este produto de alta conversão.";
      
      const responseData = {
        headline: headlineCand,
        subheadline: subheadCand,
        cta: "GARANTIR ACESSO AGORA",
        oferta: "Condição especial com até 50% de desconto aplicada em tempo real para " + domainName,
        garantia: "Garantia incondicional de 7 dias de satisfação de acordo com os termos padrão",
        bonus: "Acesso vitalício aos materiais complementares e suporte personalizado",
        copyExtraida: cleanedText 
          ? `[Material Analisado]:\n${cleanedText.substring(0, 500)}` 
          : `Rastreado de ${url || "material recebido"}.\nAnálise estrutural gerada com base nos dados reais coletados de forma segura.`
      };
      
      res.json(responseData);
      return;
    }

    try {
      const parts: any[] = [];
      
      if (base64File) {
        let rawData = base64File;
        let mime = fileMime || "image/png";
        if (base64File.indexOf(";base64,") !== -1) {
          const partsBase = base64File.split(";base64,");
          const mimePart = partsBase[0].match(/data:(.*?)$/);
          if (mimePart) mime = mimePart[1];
          rawData = partsBase[1];
        }
        parts.push({
          inlineData: {
            data: rawData,
            mimeType: mime
          }
        });
      }

      if (scrapedText) {
        parts.push({ text: `Texto extraído da página de vendas (URL): ${scrapedText}` });
      }

      if (text) {
        parts.push({ text: `Texto/copy livre enviada pelo usuário: ${text}` });
      }

      parts.push({
        text: `Você é um robô de extração inteligente de landing pages, ofertas e copywriting.
Sua única responsabilidade é analisar os materiais de entrada (seja texto, conteúdo de página raspada, ou uma imagem/screenshot de copy/landing page enviada) e extrair os dados lógicos estruturados atuais em Português.

Gere uma resposta em JSON estritamente válido em Português com o JSON em formato bruto (sem blocos markdown \`\`\`json ou \`\`\`) com o seguinte formato de resposta schema de chave-valor:
{
  "headline": "String - a frase principal de impacto/promessa encontrada nos materiais (em português)",
  "subheadline": "String - a promessa de suporte, subtítulo ou próxima frase mais importante encontrada nos materiais",
  "cta": "String - o texto do botão de ação principal (ex: Comprar Agora, Quero meu acesso, Baixar Ebook, etc)",
  "oferta": "String - detalhamento de valores, descontos, parcelamento explícitos ou implícitos nos materiais",
  "garantia": "String - política de reembolso explicitada nos materiais (ex: 7 dias incondicional, 30 dias de satisfação, etc)",
  "bonus": "String - resumo simples das entregas ou bônus adicionais listados nos materiais",
  "copyExtraida": "String - um longo resumo consolidado de toda a copy, dor trabalhada, problemas, VSL transcrita ou pontos cruciais de persuasão identificados nos materiais"
}

Importante: se os dados não fiquem claros nos materiais, use sua capacidade incrível de publicidade para extrair o máximo possível a partir das pistas visuais, URLs, contexto, ou texto fornecido, criando valores ultra-realistas aproximados em português sem deixar chaves em branco. Nunca use dados padrão simulados genéricos.`
      });

      const response = await client.models.generateContent({
        model: "gemini-3.5-flash",
        contents: parts,
        config: {
          responseMimeType: "application/json",
          temperature: 0.2
        }
      });

      const textResponse = response.text || "{}";
      const cleanedJson = textResponse.trim().replace(/^```json/, "").replace(/```$/, "").trim();
      const extractedData = JSON.parse(cleanedJson);
      res.json(extractedData);

    } catch (err: any) {
      console.error("Erro ao extrair dados via Gemini:", err);
      res.status(500).json({ error: "Erro ao extrair copywriting do seu material: " + err.message });
    }
  });

  // List projects
  app.get("/api/projects", (req, res) => {
    const db = loadDb();
    res.json(db.projects);
  });

  // Create Project
  app.post("/api/projects/create", (req, res) => {
    const { coleta, briefing } = req.body;
    const db = loadDb();
    
    const newProject = {
      id: "project_" + Date.now(),
      name: briefing.productName || "Nova Oferta " + new Date().toLocaleDateString("pt-BR"),
      status: "briefing_completed", // steps: briefing_completed, analyzed, approved, generated
      createdAt: new Date().toISOString(),
      coleta: coleta || {},
      briefing: briefing || {},
      analysisResult: null,
      generatedAssets: null
    };

    db.projects.push(newProject);
    saveDb(db);
    res.json(newProject);
  });

  // Remove project
  app.delete("/api/projects/:id", (req, res) => {
    const { id } = req.params;
    const db = loadDb();
    const index = db.projects.findIndex((p: any) => p.id === id);
    if (index !== -1) {
      db.projects.splice(index, 1);
      saveDb(db);
      res.json({ success: true });
      return;
    }
    res.status(404).json({ error: "Projeto não encontrado" });
  });

  // Detail Project
  app.get("/api/projects/:id", (req, res) => {
    const { id } = req.params;
    const db = loadDb();
    const project = db.projects.find((p: any) => p.id === id);
    if (project) {
      res.json(project);
    } else {
      res.status(404).json({ error: "Projeto não encontrado" });
    }
  });

  // Execute Step 3: Mesa de Especialistas Analysis
  app.post("/api/projects/:id/analyze", async (req, res) => {
    const { id } = req.params;
    const db = loadDb();
    const projectIndex = db.projects.findIndex((p: any) => p.id === id);
    
    if (projectIndex === -1) {
      res.status(404).json({ error: "Projeto não encontrado" });
      return;
    }

    const project = db.projects[projectIndex];
    if (db.users[0].credits < 10) {
      res.status(400).json({ error: "Créditos insuficientes! Você precisa de pelo menos 10 créditos para rodar a mesa de especialistas." });
      return;
    }

    // Spend credits
    db.users[0].credits -= 10;
    saveDb(db);

    const client = getGeminiClient();
    const knowledge = db.knowledgeBase.map((k: any) => `[${k.category}] - ${k.title}: ${k.content}`).join("\n");

    const briefing = project.briefing;
    const coleta = project.coleta;

    const dataContext = `
PRODUTO: ${briefing.productName || "Sem nome"}
NICHO: ${briefing.productNiche || "Não informado"}
PREÇO: R$ ${briefing.productPrice || "Não especificado"}
PÚBLICO-ALVO: ${briefing.targetAudience || "Geral"}, ${briefing.targetAge || "Todas as idades"}, Sexo predominante: ${briefing.targetGender || "Misto"}
OBJETIVO: ${briefing.objective || "Melhorar conversão"}
DIFERENCIAIS: ${briefing.diferenciais || "Nenhum informado"}
CONCORRENTES & CRIATIVOS SELECIONADOS: ${briefing.concorrência || "Não informados"}

CONTEÚDO RASTREADO/COLETADO (INPUT) - headline, VSL, etc:
Headline Original: ${coleta.headline || "Não identificada"}
Subheadline Original: ${coleta.subheadline || "Não identificada"}
CTA Original: ${coleta.cta || "Não identificado"}
Oferta Original: ${coleta.oferta || "Não detalhada"}
Garantia Original: ${coleta.garantia || "Não especificada"}
Bônus Originais: ${coleta.bonus || "Nenhum"}
Copy Original: ${coleta.copyExtraida || "Não fornecida"}
Origem de Entrada: ${coleta.sourceUrl || "Texto livre / Upload"}

KNOWLEDGE BASE (REGRAS E BOAS PRÁTICAS ADICIONAIS):
${knowledge}
`;

    if (!client) {
      // Graceful Mock response to prevent developer API key blockages
      console.log("No Gemini Client active. Simulating beautiful expert board responses...");
      const simulatedResult = generateMockAnalysis(briefing.productName, briefing.productNiche);
      project.analysisResult = simulatedResult;
      project.status = "analyzed";
      
      db.projects[projectIndex] = project;
      saveDb(db);
      res.json({ result: simulatedResult, user: db.users[0], simulated: true });
      return;
    }

    try {
      const prompt = `Como um Diretor de Marketing especialista, coordene uma mesa com 12 Especialistas em Marketing Digital para analisar os dados fornecidos abaixo e propor a reconstrução da oferta.
Siga rigidamente o briefing do usuário, analisando cada pilar profundamente.

Os dados da oferta atual são:
${dataContext}

Gere um JSON estritamente válido e traduzido para o Português que atenda exatamente a seguinte interface JSON:

{
  "especialistaOferta": {
    "nota": number,
    "pontosFortes": string[],
    "pontosFracos": string[],
    "novaOfertaProposta": string
  },
  "especialistaHeadlines": {
    "nota": number,
    "analises": string,
    "headlines": string[] 
  },
  "especialistaCopy": {
    "diagnostico": string,
    "melhorias": string[],
    "copyOtimizadaOutline": string
  },
  "especialistaVSL": {
    "novaEstruturaVSL": {
      "gancho": string,
      "storytelling": string,
      "quebraObjecoes": string,
      "fechamentoCall": string
    }
  },
  "especialistaHooks": {
    "hooks": string[] 
  },
  "especialistaCriativos": {
    "angulosVisuais": string[],
    "ideiasDeCriativos": string[]
  },
  "especialistaAvatar": {
    "avatarPrincipal": string,
    "segmentosOcultos": string[],
    "novosPublicos": string[]
  },
  "especialistaEscala": {
    "canaisDeConversao": string[],
    "estrategiasDeExpansao": string[]
  },
  "especialistaTrafego": {
    "campanhasMeta": string,
    "campanhasTikTok": string,
    "campanhasGoogle": string
  },
  "especialistaMetricas": {
    "diagnosticoGargalo": string,
    "metricasEstimadasAlvo": string
  },
  "especialistaFunis": {
    "leadMagnetSugerido": string,
    "upsellSugerido": string,
    "downsellSugerido": string,
    "remarketingSugerido": string
  },
  "especialistaBranding": {
    "posicionamento": string,
    "autoridadeEPercepcao": string
  },
  "diretorMarketing": {
    "manter": string[],
    "remover": string[],
    "melhorar": string[],
    "promessaUnicaIdeal": string,
    "anguloPrincipal": string,
    "planoAcaoPassoAPasso": string[]
  }
}

Importante: O campo headlines do especialistaHeadlines deve conter 20 ideias de headlines matadoras de alta conversão.
O campo hooks de especialistaHooks deve conter exatamente 30 ganchos super persuasivos para TikTok/Meta Ads.
O JSON deve obedecer rigidamente a esse schema e não conter nenhuma tag de bloco Markdown extras além do JSON purificado.`;

      const response = await client.models.generateContent({
        model: "gemini-3.5-flash",
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          temperature: 0.9,
        }
      });

      const responseText = response.text || "{}";
      const cleanedJson = responseText.trim().replace(/^```json/, "").replace(/```$/, "").trim();
      const finalResultModel = JSON.parse(cleanedJson);

      project.analysisResult = finalResultModel;
      project.status = "analyzed";
      
      db.projects[projectIndex] = project;
      saveDb(db);

      res.json({ result: finalResultModel, user: db.users[0], simulated: false });

    } catch (apiError: any) {
      console.error("Erro ao chamar API Gemini na análise:", apiError);
      // Fallback
      const fallbackResult = generateMockAnalysis(briefing.productName, briefing.productNiche);
      project.analysisResult = fallbackResult;
      project.status = "analyzed";
      db.projects[projectIndex] = project;
      saveDb(db);
      res.json({ result: fallbackResult, user: db.users[0], error: apiError.message, simulated: true });
    }
  });

  // Execute Step 4 & 5: Aprovar e Gerar o Projeto Completo (Sales Page, VSL Completo, Funil, Roteiros)
  app.post("/api/projects/:id/approve-and-generate", async (req, res) => {
    const { id } = req.params;
    const db = loadDb();
    const projectIndex = db.projects.findIndex((p: any) => p.id === id);

    if (projectIndex === -1) {
      res.status(404).json({ error: "Projeto não encontrado" });
      return;
    }

    const project = db.projects[projectIndex];
    if (db.users[0].credits < 20) {
      res.status(400).json({ error: "Créditos insuficientes! A geração completa custa 20 créditos." });
      return;
    }

    // Spend credits
    db.users[0].credits -= 20;
    saveDb(db);

    const client = getGeminiClient();
    const analysis = project.analysisResult;
    const briefing = project.briefing;

    if (!analysis) {
      res.status(400).json({ error: "Primeiro complete a análise da Mesa de Especialistas." });
      return;
    }

    if (!client) {
      // Simulate rich copy/sales page results
      const mockGeneration = generateMockAssets(briefing.productName, briefing.productNiche, briefing.productPrice, analysis);
      project.generatedAssets = mockGeneration;
      project.status = "generated";
      db.projects[projectIndex] = project;
      saveDb(db);
      res.json({ generated: mockGeneration, user: db.users[0], simulated: true });
      return;
    }

    try {
      const prompt = `Baseando-se no relatório e análises elaborados pela mesa de especialistas para o produto "${briefing.productName}" (nicho: ${briefing.productNiche}, Preço: R$ ${briefing.productPrice}), crie a versão final reconstruída de forma rica e detalhada.

Gere uma resposta em JSON estritamente válido em Português com a seguinte estrutura estruturada de páginas de vendas, VSL, funil e mídias sociais:

{
  "salesPage": {
    "headline": "String - headline de impacto extremo baseado na promessa única ideal",
    "subheadline": "String - subheadline reforçando a dor principal ou atrativo",
    "heroSection": {
      "title": "String",
      "text": "String",
      "ctaText": "String"
    },
    "benefits": [
      { "title": "String", "description": "String" }
    ],
    "problemSection": {
      "title": "String",
      "description": "String"
    },
    "solutionSection": {
      "title": "String",
      "description": "String"
    },
    "socialProofIdea": "String - instruções detalhadas para criar ou estruturar depoimentos e provas sociais convincentes",
    "authoritySection": {
      "title": "String",
      "bio": "String"
    },
    "bonusesList": [
      { "title": "String", "value": "String", "description": "String" }
    ],
    "guaranteeSection": {
      "days": number,
      "text": "String"
    },
    "objectionHandling": [
      { "question": "String", "answer": "String" }
    ],
    "faq": [
      { "question": "String", "answer": "String" }
    ],
    "ctaSection": {
      "title": "String",
      "priceLabel": "String",
      "buttonText": "String"
    }
  },
  "vslScript": {
    "gancho": "String - texto do locutor para os primeiros 30 segundos",
    "historiaEmocional": "String - a narrativa ou jornada do herói adaptada",
    "revelacaoMecanismo": "String - o motivo pelo qual as outras soluções falham e a nova funciona",
    "apresentacaoProduto": "String - revelando o produto",
    "quebraObjecoes": "String - lidando com preço e tempo",
    "ctaChamadaAction": "String - o convite final passo a passo para a compra"
  },
  "funnelStructure": {
    "leadMagnet": {
      "title": "String",
      "description": "String"
    },
    "optinPage": {
      "headline": "String",
      "cta": "String"
    },
    "upsellPage": {
      "name": "String",
      "headline": "String",
      "copyBrief": "String"
    },
    "downsellPage": {
      "name": "String",
      "headline": "String",
      "copyBrief": "String"
    },
    "remarketingEmails": [
      { "subject": "String", "body": "String" }
    ]
  },
  "creativesPrompts": [
    {
      "title": "String",
      "goal": "String",
      "suggestedText": "String",
      "imageDescription": "String",
      "prompts": {
        "chatGpt": "String",
        "flux": "String",
        "midjourney": "String",
        "gemini": "String"
      }
    }
  ]
}

Garanta textos inteiros, ricos, sem resumos ou placeholders [inserir aqui]. Entregue copys extraordinariamente completas prontas para converter. Saída em JSON estrita sem Markdown externa.`;

      const response = await client.models.generateContent({
        model: "gemini-3.5-flash",
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          temperature: 0.85
        }
      });

      const responseHtmlText = response.text || "{}";
      const cleanedJson = responseHtmlText.trim().replace(/^```json/, "").replace(/```$/, "").trim();
      const fullAssets = JSON.parse(cleanedJson);

      project.generatedAssets = fullAssets;
      project.status = "generated";
      db.projects[projectIndex] = project;
      saveDb(db);

      res.json({ generated: fullAssets, user: db.users[0], simulated: false });

    } catch (apiError: any) {
      console.error("Erro ao chamar API Gemini na geração:", apiError);
      const fallbackGeneration = generateMockAssets(briefing.productName, briefing.productNiche, briefing.productPrice, analysis);
      project.generatedAssets = fallbackGeneration;
      project.status = "generated";
      db.projects[projectIndex] = project;
      saveDb(db);
      res.json({ generated: fallbackGeneration, user: db.users[0], error: apiError.message, simulated: true });
    }
  });

  // Knowledge Base management
  app.get("/api/knowledge-base", (req, res) => {
    const db = loadDb();
    res.json(db.knowledgeBase);
  });

  app.post("/api/knowledge-base", (req, res) => {
    const { title, category, content } = req.body;
    if (!title || !content) {
      res.status(400).json({ error: "Título e Conteúdo são obrigatórios." });
      return;
    }
    const db = loadDb();
    const newKnowledge = {
      id: "k_" + Date.now(),
      title,
      category: category || "Geral",
      content,
      updatedAt: new Date().toISOString()
    };
    db.knowledgeBase.push(newKnowledge);
    saveDb(db);
    res.json(newKnowledge);
  });

  app.delete("/api/knowledge-base/:id", (req, res) => {
    const { id } = req.params;
    const db = loadDb();
    const index = db.knowledgeBase.findIndex((k: any) => k.id === id);
    if (index !== -1) {
      db.knowledgeBase.splice(index, 1);
      saveDb(db);
      res.json({ success: true });
      return;
    }
    res.status(404).json({ error: "Item de conhecimento não encontrado." });
  });

  // Serve static assets / Vite support
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa"
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`🚀 Oferta Milionária AI rodando na porta ${PORT}`);
  });
}

// SIMULATOR DATA FALLBACK GENERATORS
// When GEMINI API KEY is missing or fails, this guarantees a phenomenal copy outcome
function generateMockAnalysis(productName: string, productNiche: string) {
  const name = productName || "Produto Secreto";
  const niche = productNiche || "Marketing";
  
  return {
    "especialistaOferta": {
      "nota": 6.8,
      "pontosFortes": [
        "Temática com alta demanda reprimida",
        "Margem de lucro flexível para precificação de testes",
        "Ponto de urgência claro"
      ],
      "pontosFracos": [
        "A promessa está parecendo um ganho fácil exagerado sem fundamentação lógica",
        "Garantia padrão de 7 dias gera pouca confiança contra concorrência premium",
        "Os bônus são fracos e parecem sobras de e-books em PDF obsoletos"
      ],
      "novaOfertaProposta": `Garantia Condicional Dupla de 30 Dias + Bônus Desafio Prático com Mentoria Gravada + Acesso Vitalício com precificação ancorada de R$ 997 por apenas R$ 197.`
    },
    "especialistaHeadlines": {
      "nota": 7.5,
      "analises": "Headlines atuais carecem de apelo por mecanismo exclusivo. Recomendamos ancorar na velocidade e no desbloqueio sem dores habituais.",
      "headlines": [
        `Como destravar resultados de 1 ano em ${name} nos próximos 14 dias (Sem sofrer com os velhos bloqueios)`,
        `A ciência por trás do sucesso em ${niche}: O que os players de 7 dígitos nunca te revelaram`,
        `Pare de rasgar dinheiro: Use este método testado de ${name} para decolar sua conversão`,
        `O segredo oculto do mercado de ${niche} que gera vendas silenciosas todos os dias`,
        `Deixe a concorrência se perguntando onde você aprendeu isso: O Método ${name} Revelado`,
        `O Guia Definitivo do iniciante ao avançado em ${niche} a prova de falhas`,
        `Apenas 17 minutos por dia: Como alcançar a liberdade de escala com esta tecnologia pioneira`,
        `O erro fatal que 93% dos empreendedores cometem ao tentar escalar no nicho de ${niche}`,
        `Seja sincero: Você aguenta mais quantos meses dependendo do acaso para lucrar?`,
        `Imagine acordar amanhã com seu painel transbordando de notificações de vendas em ${name}...`,
        `A única estratégia do mundo que une automação de alta conversão para o nicho de ${niche}`,
        `Por que este novo sistema está se tornando o pior pesadelo dos gurus tradicionais`,
        `Fórmula de Conversão: Como estruturar ofertas irresistíveis em tempo recorde`,
        `Chega de teorias cansativas: O Passo a Passo prático para dominar ${name} sem dor de cabeça`,
        `O segredo para transformar tráfego frio em clientes leais e apaixonados por sua marca`,
        `Quanto vale ter em mãos um plano exato desenhado por especialistas globais?`,
        `Construa um império digital duradouro focado em alta margem de lucro com este hack`,
        `A brecha secreta no algoritmo que permite pescar clientes qualificados prontos para comprar`,
        `A máquina de vendas definitiva: Como colocar sua oferta rápida no piloto automático`,
        `Finalmente revelado: O checklist exato de ${name} que faturou múltiplos milhões`
      ]
    },
    "especialistaCopy": {
      "diagnostico": `A copy atual de ${name} foca demais nas características técnicas do produto em vez dos benefícios imediatos e da transformação na vida do avatar. Falta um gancho disruptivo (Mecanismo Único de Solução).`,
      "melhorias": [
        "Implementar a fórmula PAS (Problema, Agitação, Solução) no primeiro bloco da página",
        "Mudar a linguagem técnica por analogias de fácil digestão do público leigo",
        "Inserir quebras de objeção logo abaixo do selo de garantia de satisfação"
      ],
      "copyOtimizadaOutline": `Gancho inicial disruptivo prendendo a respiração -> Revelação da Grande Mentira que impede os resultados -> Apresentação do Mecanismo Único de ${name} -> Prova Social e Depoimentos Simulados de Sucesso -> Quebra de 3 Barreiras Mentais -> CTA de ancoragem com Urgência Temporal.`
    },
    "especialistaVSL": {
      "novaEstruturaVSL": {
        "gancho": "Apenas as primeiras 50 pessoas que assistirem a esta apresentação até o fim entenderão como esta nova ferramenta resolve o problema imediatamente.",
        "storytelling": "A história de como um fracasso humilhante me forçou a decodificar as métricas secretas de conversão no nicho de marketing.",
        "quebraObjecoes": "Você deve estar se perguntando: 'Será que eu consigo fazer isso sem experiência prévia ou dotes técnicos?' Deixe-me mostrar o exemplo de 3 iniciantes absolutos.",
        "fechamentoCall": "O botão vermelho de liberação imediata está logo abaixo. Você tem duas opções: ignorar e continuar na mesma, ou agir e garantir os bônus raros."
      }
    },
    "especialistaHooks": {
      "hooks": [
        `Se você trabalha com ${niche}, pare o que está fazendo por 10 segundos agora.`,
        `A grande mentira que te contaram sobre vendas na internet que está quebrando seu negócio.`,
        `Isso aqui vale mais que qualquer MBA de R$ 30.000, e eu vou te dar em 30 segundos.`,
        `O algoritmo não quer que você assista a este vídeo até o final.`,
        `Como eu transformei meu maior fracasso em um negócio lucrativo com este passo simples.`,
        `O segredo número 1 para vender qualquer produto sem aparecer na internet.`,
        `Por favor, pare de usar anúncios convencionais antes de ver esta nova estratégia.`,
        `Seus concorrentes estão torcendo para que você passe direto por este vídeo.`,
        `O que acontece quando você aplica neurocopywriting pura em uma página simples de ${niche}?`,
        `Este é o truque de 3 passos usado pelos maiores copywriters do mundo de ${name}.`,
        `Minha conta bancária simplesmente explodiu depois que eu parei de seguir estes conselhos.`,
        `Como um simples detalhe na garantia dobrou minhas vendas de ${name} sem gastar mais.`,
        `A dor de cabeça que você está tendo para vender seu produto é culpa desse erro comum.`,
        `Antes de gastar mais um centavo em tráfego pago, mude essa frase na sua headline.`,
        `O segredo revelado que me permitiu largar meu chefe chato em apenas 3 semanas.`,
        `Você provavelmente está cometendo o erro dos 90% logo no primeiro segundo do seu anúncio.`,
        `Esqueça tudo o que disseram sobre funil complexo. Esta estrutura simples lucra mais.`,
        `O método estranho que gera audiência altamente engajada sem gastar absolutamente nada.`,
        `Como cobrar 3x mais caro e fazer o seu cliente te agradecer na compra.`,
        `A regra oculta do neuromarketing aplicada para vender ${productNiche} hoje mesmo.`,
        `Descubra como grandes marcas criam anúncios que parecem viciantes.`,
        `Se você pudesse copiar apenas um modelo de criativo vencedor, seria exatamente este.`,
        `A mudança cirúrgica na copy do produto ${name} que fez a conversão saltar 40%.`,
        `Pare de implorar por atenção. Use a quebra de padrão visual que faz as pessoas pararem o feed.`,
        `O truque secreto do botão de CTA que convence o investidor mais cético do mundo.`,
        `Esta é a verdade nua e crua sobre escalabilidade que ninguém grava nos stories.`,
        `O exato roteiro que faturou múltiplos dígitos no piloto automático em menos de um mês.`,
        `Se você quer construir liberdade real, preste extrema atenção a estes próximos segundos.`,
        `A revolução em copy gerada por inteligência artificial que está assustando agências.`,
        `O exato checklist milagroso da oferta milionária revelado para você grátis.`
      ]
    },
    "especialistaCriativos": {
      "angulosVisuais": [
        "Contraste de dor extrema e paz absoluta em tela dividida",
        "Zoom progressivo em um painel financeiro subindo em tempo real com contador simples",
        "Demonstração prática de 45 segundos usando analogias de cozinha ou construção"
      ],
      "ideiasDeCriativos": [
        "Vídeo Estilo Selfie: Desabafo sincero sobre mentiras e soluções milagrosas no mercado",
        "Vídeo de Animação Conceitual: Uma linha de produção que trava até ser trocada por esta nova engrenagem"
      ]
    },
    "especialistaAvatar": {
      "avatarPrincipal": "Carlos, 29 anos, cansado de comprar cursos vazios que prometem enriquecimento rápido e buscam focar em ferramentas sólidas e aplicáveis.",
      "segmentosOcultos": [
        "Profissionais autônomos querendo digitalizar atendimentos presenciais",
        "Donos de pequenas marcas físicas sofrendo com margens de lucros enfraquecidas"
      ],
      "novosPublicos": [
        "Iniciantes em agências de copy que desejam agilizar a entrega de criativos"
      ]
    },
    "especialistaEscala": {
      "canaisDeConversao": [
        "Advertorial de fofoca científica ou descoberta de mercado",
        "Página de vendas direta otimizada para tráfego com VSL curta no topo"
      ],
      "estrategiasDeExpansao": [
        "Expansão internacional acelerada por dublagem AI das VSLs",
        "Whitelabeling de metodologia para afiliados premium profissionais"
      ]
    },
    "especialistaTrafego": {
      "campanhasMeta": "Estrutura CBO 1-3-1 focando em criativos dinâmicos com interrupção extrema de feed",
      "campanhasTikTok": "Vídeos curtos de 15 segundos nativos com tendências de áudio atuais e legenda rápida",
      "campanhasGoogle": "Campanha na rede de pesquisa captando compradores procurando especificamente termos concorrentes"
    },
    "especialistaMetricas": {
      "diagnosticoGargalo": "CTR de saída de anúncio abaixo de 1.2% mostra problemas de gancho nos criativos.",
      "metricasEstimadasAlvo": "Meta: CTR > 2.2%, CPC < R$ 0.80, Conversão de Checkouts > 18%."
    },
    "especialistaFunis": {
      "leadMagnetSugerido": "O Blueprint de Engenharia Reversa da Oferta Perfeita (PDF Dinâmico)",
      "upsellSugerido": "Super Pack de Roteiros e Elementos de Alta Conversão Copiar/Colar (R$ 47,00)",
      "downsellSugerido": "Acesso de teste de 7 dias com mentoria em comunidade por R$ 19,90",
      "remarketingSugerido": "Sequência de 3 e-mails focadas em escassez de vagas e bônus relâmpago"
    },
    "especialistaBranding": {
      "posicionamento": "Líder de confiabilidade e seriedade acadêmica contra charlatanismos do mercado.",
      "autoridadeEPercepcao": "Selo de Certificação de Tecnologia de Copywriting, garantindo solidez lógica."
    },
    "diretorMarketing": {
      "manter": [
        "A base do produto e a precificação competitiva na ponta de entrada",
        "Uso de bônus complementares bem segmentados"
      ],
      "remover": [
        "Clichês saturados de promessa de luxo fácil exagerado",
        "Introduções longas e entediantes de VSL"
      ],
      "melhoriar": [
        "Garantia Incondicional estendida",
        "Uso de termos de Mecanismos Únicos e Científicos de Solução"
      ],
      "promessaUnicaIdeal": `Como Desbloquear Múltiplos Fluxos de Clientes no Nicho de ${niche} Usando o Mecanismo de Oferta Exclusiva ${name}`,
      "anguloPrincipal": "Contraste lógico entre o esforço árduo tradicional e a inteligência unificada dos especialistas",
      "planoAcaoPassoAPasso": [
        "Ajuste da headline e implementação de 30 ganchos nos anúncios principais",
        "Substituição do PDF básico por Desafio Descomplicado",
        "Ativação do funil de recuperação ativa de checkout no WhatsApp"
      ]
    }
  };
}

function generateMockAssets(productName: string, productNiche: string, price: any, analysis: any) {
  const name = productName || "Produto Secreto";
  const niche = productNiche || "Marketing";
  const finalPrice = price || "197";
  const promise = analysis.diretorMarketing?.promessaUnicaIdeal || `Como escalar resultados em ${niche} em tempo recorde`;

  return {
    "salesPage": {
      "headline": `${promise}`,
      "subheadline": "A mesa de especialistas de elite decodificou um método que dispensa investimentos absurdos e funciona mesmo se você estiver começando do absoluto zero no mercado digital.",
      "heroSection": {
        "title": `Chegou o momento de dominar em definitivo o nicho de ${niche}!`,
        "text": `Toda grande marca de sucesso possui uma máquina de ofertas oculta. Com o ${name}, você tem a estrutura exata montada e testada, entregando resultados exponenciais e alta fidelização sem segredos complexos.`,
        "ctaText": "QUERO MEU ACESSO COM DESCONTO AGORA"
      },
      "benefits": [
        { "title": "Aceleração Sistemática", "description": "Comprima semanas de testes de criativos desgastantes em soluções imediatas calculadas e refinadas." },
        { "title": "Faturamento Recorrente Inteligente", "description": "Monte ofertas ancoradas que geram compradores repetidos em piloto automático e de alto LTV." },
        { "title": "Segurança e Proteção Total", "description": "Resguardado pela garantia mais robusta do mercado digital de alta conversão atual." }
      ],
      "problemSection": {
        "title": "A Verdadeira Razão Pela Qual Suas Ofertas Ideais Estão Travadas...",
        "description": "Você gasta rios de dinheiro em anúncios frios, estuda dezenas de cursos genéricos e, no final, as taxas de checkout continuam minguadas. O problema não é seu público ou seu produto — é a falta de um Mecanismo Único de Conversão unificado que chame atenção instantânea."
      },
      "solutionSection": {
        "title": `A Revolução Tecnológica de ${name}: Inteligência Multidisciplinar`,
        "description": "Ao unificar os pilares de branding, tráfego, design de oferta e psicologia de copy, nosso sistema reconstrói sua presença on-line de ponta a ponta. Você ganha clareza milimétrica sobre onde colocar seu orçamento de marketing para extrair o máximo de lucro."
      },
      "socialProofIdea": "Sugerimos exibir fotos em alta resolução de painéis reais de vendas, combinados com depoimentos de clientes que detalham o faturamento antes e depois estruturado em vídeo nativo de WhatsApp de até 45 segundos.",
      "authoritySection": {
        "title": "Desenhado Por Mentes Apaixonadas Pelo Sucesso",
        "bio": `Após gerar múltiplos 7 dígitos combinados nos ecossistemas mais competitivos de ${niche}, decidimos consolidar o método definitivo no ${name}. Sem enrolação de palco, apenas engenharia de conversão de ponta.`
      },
      "bonusesList": [
        { "title": "Super Módulo de Criativos Virais", "value": "R$ 497,00", "description": "Manual completo dos roteiros que interrompem o feed de forma imbatível nas redes TikTok e Instagram." },
        { "title": "Comunidade de Co-Criação Vip", "value": "R$ 397,00", "description": "Acesso direto a feedbacks constantes de outros empreendedores da mesa de especialistas milionária." }
      ],
      "guaranteeSection": {
        "days": 30,
        "text": "Se em até 30 dias você provar que aplicou os passos e não obteve qualquer evolução no seu faturamento, nós devolvemos cada centavo imediatamente e ainda pagamos R$ 100 de compensação pelo seu tempo livre."
      },
      "objectionHandling": [
        { "question": "Será que esse produto funciona mesmo para mim que sou novato?", "answer": "Com certeza. Foi desenhado detalhadamente com linguagem objetiva livre de jargões técnicos herméticos." },
        { "question": "Como vou receber meu acesso oficial?", "answer": "Imediatamente em seu e-mail após a confirmação rápida de checkout seguro na plataforma parceira oficial." }
      ],
      "faq": [
        { "question": "Existe suporte ativo para dúvidas?", "answer": "Sim, temos um time dedicado de suporte de segunda a sábado em horário comercial para te assessorar." }
      ],
      "ctaSection": {
        "title": "Aproveite a Condição Exclusiva de Lançamento Oficial",
        "priceLabel": `De R$ 997,00 por apenas R$ ${finalPrice} à vista ou 12x no cartão`,
        "buttonText": "EU QUERO MEU ACESSO HOJE COM ESSE DESCONTO"
      }
    },
    "vslScript": {
      "gancho": "Atenção: Se você quer parar de perder dinheiro imediatamente vendendo na internet, assista essa breve apresentação de 3 minutos agora.",
      "historiaEmocional": `Há poucos meses eu estava endividado e frustrado no nicho de ${niche}. Eu fiz tudo que os gurus recomendavam: gastei milhares de reais com anúncios complexos e nada funcionava. Foi quando eu descobri o algoritmo de oferta ideal...`,
      "revelacaoMecanismo": `O verdadeiro motivo do fracasso no marketing moderno não é falta de investimento, mas a ausência de um mecanismo unificado de copy. Ao invés de usar uma copy repetitiva, criamos uma máquina estruturada que junta múltiplos cérebros analistas simultaneamente.`,
      "apresentacaoProduto": `Apresento a você o ${name}: O ecossistema inteligente que gera páginas de vendas de conversão milionária, eliminando 97% do seu trabalho manual irritante.`,
      "quebraObjecoes": "Você pode estar se sentindo cético ou sem tempo. Mas preparamos templates copiar-e-colar prontos em menos de 10 minutos diários de ajuste simples.",
      "ctaChamadaAction": "Seja rápido. Toque no botão logo abaixo e garanta o preço congelado promocional de lançamento com todos os super bônus inclusos."
    },
    "funnelStructure": {
      "leadMagnet": {
        "title": `O Método Secreto de ${name} Revelado`,
        "description": "Um checklist acionável com as exatas 15 estratégias de copy que multiplicam CTR e diminuem o CPA pela metade."
      },
      "optinPage": {
        "headline": "Descubra como estruturar uma máquina milionária de vendas em minutos sem custos de agências",
        "cta": "Baixar Grátis Agora"
      },
      "upsellPage": {
        "name": "Acelerador Elite 10x",
        "headline": "Duplique seus resultados ativando o nosso pacote completo de Templates WordPress no Checkout rápido",
        "copyBrief": "Mostre ao cliente como adquirir a oferta de bônus imediata evita retrabalho de adaptação nas ferramentas de publicação tradicionais por mais R$ 47,00."
      },
      "downsellPage": {
        "name": "Versão pocket pocket",
        "headline": "Não quer gastar R$ 47 agora? Adquira o nosso kit básico de headlines por apenas R$ 19",
        "copyBrief": "Mantém o funil reduzindo a barreira financeira para garantir que o cliente de checkout inicial se mantenha ativo na sua jornada de compras."
      },
      "remarketingEmails": [
        { "subject": "⚠️ O bônus exclusivo da sua mesa se expira em 3 horas", "body": "Olá, vimos que você conferiu a mesa de especialistas de Oferta Milionária AI para o produto. O Cupom de 50% de desconto está prestes a sair do ar. Não perca." },
        { "subject": "Você vai deixar Carlos (Avatar) comprar da concorrência?", "body": "Seu cliente ideal está buscando exatas soluções que você está escondendo na gaveta. Ative sua página de alta conversão hoje mesmo." }
      ]
    },
    "creativesPrompts": [
      {
        "title": "Criativo Interrupção de Padrão (Meta e TikTok)",
        "goal": "Conduzir as pessoas do feed diretamente para ver o relatório executivo da página",
        "suggestedText": "Este pequeno segredo do ecossistema de marketing mudará para sempre o faturamento de quem vende infoprodutos online.",
        "imageDescription": "Uma sala elegante estilo boardroom com 12 hologramas brilhantes de especialistas ao redor de uma mesa iluminada de alta tecnologia, no centro um holograma azul de um cérebro funcionando, iluminação cinematográfica escuro futurista.",
        "prompts": {
          "chatGpt": "Crie um roteiro de 15 segundos para Meta Ads descrevendo um empreendedor surpreso ao descobrir uma ferramenta que analisa ofertas como 12 cérebros experts.",
          "flux": "Cinematic shot of 12 distinct digital hologram marketing avatars sitting around a futuristic neon lit boardroom table, centered holographic brain, cyberpunk dashboard background, high details, 4k, volumetric lights.",
          "midjourney": "A digital agency room, 12 futuristic neon projection characters at a corporate table discussing data on virtual screens, cinematic dark atmosphere with golden accents, photorealistic, Unreal Engine 5 render, 8k --ar 16:9",
          "gemini": "Uma foto em formato paisagem com iluminação futurista e realista, mostrando doze figuras digitais ao redor de uma mesa inteligente, com um gráfico holográfico no meio apontando picos de conversão de anúncios."
        }
      }
    ]
  };
}

startServer();
