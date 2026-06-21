import React, { useState } from "react";
import { 
  Check, 
  Copy, 
  Download, 
  Sparkles, 
  FileText, 
  Monitor, 
  Video, 
  Layers, 
  Image, 
  ExternalLink,
  ChevronDown,
  HelpCircle,
  FileCode2,
  BookmarkCheck,
  CheckCircle2,
  CornerDownRight
} from "lucide-react";
import { Project, UserProfile, ProjectGeneratedAssets } from "../types";

interface RelatorioFinalProps {
  project: Project;
  user: UserProfile | null;
  onGenerateFull: () => Promise<void>;
  loading: boolean;
}

export default function RelatorioFinal({ 
  project, 
  user, 
  onGenerateFull, 
  loading 
}: RelatorioFinalProps) {
  const [activeSubTab, setActiveSubTab] = useState<"sales" | "vsl" | "funnel" | "creatives" | "export">("sales");
  const [faqOpenState, setFaqOpenState] = useState<Record<number, boolean>>({});
  const [copiedStates, setCopiedStates] = useState<Record<string, boolean>>({});

  const triggerCopyNotification = (key: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedStates((prev) => ({ ...prev, [key]: true }));
    setTimeout(() => {
      setCopiedStates((prev) => ({ ...prev, [key]: false }));
    }, 2000);
  };

  const assets: ProjectGeneratedAssets | null = project.generatedAssets;

  // Simulate HTML Export
  const downloadHtmlLP = () => {
    if (!assets) return;
    const htmlContent = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${assets.salesPage?.headline || 'Página de Vendas'}</title>
    <script src="https://cdn.tailwindcss.com"></script>
    <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;600;700;800&display=swap" rel="stylesheet">
    <style>body { font-family: 'Plus Jakarta Sans', sans-serif; }</style>
</head>
<body class="bg-slate-950 text-slate-100 antialiased selection:bg-amber-500 selection:text-slate-950">
    <header class="py-12 border-b border-slate-900 bg-slate-950/80 text-center">
        <span class="text-xs uppercase tracking-widest text-amber-500 font-mono font-bold">Lançamento Exclusivo</span>
        <h1 class="text-4xl md:text-5xl font-black text-slate-100 tracking-tight max-w-4xl mx-auto mt-3 px-6 leading-tight">${assets.salesPage?.headline}</h1>
        <p class="text-slate-400 text-base md:text-lg max-w-2xl mx-auto mt-4 px-6">${assets.salesPage?.subheadline}</p>
    </header>

    <main class="max-w-4xl mx-auto px-6 py-16 space-y-16">
        <section class="text-center p-8 rounded-3xl bg-slate-900/60 border border-slate-800">
            <h2 class="text-2xl font-bold text-slate-100">${assets.salesPage?.heroSection?.title}</h2>
            <p class="text-slate-350 text-sm mt-4 leading-relaxed">${assets.salesPage?.heroSection?.text}</p>
            <a href="#cta" class="inline-block mt-8 bg-amber-500 hover:bg-amber-600 text-slate-950 font-extrabold px-8 py-4 rounded-xl text-sm transition-all shadow-lg shadow-amber-500/10">${assets.salesPage?.heroSection?.ctaText}</a>
        </section>

        <section class="space-y-6">
            <h3 class="text-xl font-bold text-slate-200">${assets.salesPage?.problemSection?.title}</h3>
            <p class="text-slate-400 text-sm leading-relaxed">${assets.salesPage?.problemSection?.description}</p>
        </section>

        <section class="space-y-6">
            <h3 class="text-xl font-bold text-slate-200">${assets.salesPage?.solutionSection?.title}</h3>
            <p class="text-slate-400 text-sm leading-relaxed">${assets.salesPage?.solutionSection?.description}</p>
        </section>

        <section id="cta" class="p-8 rounded-3xl border-2 border-amber-500/30 bg-slate-950 text-center space-y-4">
            <h3 class="text-2xl font-bold text-slate-100">${assets.salesPage?.ctaSection?.title}</h3>
            <span class="text-amber-400 text-3xl font-mono font-black block">${assets.salesPage?.ctaSection?.priceLabel}</span>
            <p class="text-xs text-slate-400">Parcelamento facilitado. Garantia de reembolso de ${assets.salesPage?.guaranteeSection?.days} dias.</p>
            <button class="bg-amber-500 hover:bg-amber-600 text-slate-950 font-extrabold px-8 py-4 rounded-xl text-sm transition shadow-lg shadow-amber-500/20">${assets.salesPage?.ctaSection?.buttonText}</button>
        </section>
    </main>
</body>
</html>`;

    const blob = new Blob([htmlContent], { type: "text/html" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `pagina-de-vendas-${project.name.toLowerCase().replace(/\s+/g, "-")}.html`;
    link.click();
  };

  if (loading) {
    return (
      <div className="p-12 text-center space-y-4 max-w-2xl mx-auto">
        <div className="relative w-16 h-16 mx-auto">
          <div className="absolute inset-0 rounded-full border-4 border-amber-500/20 animate-pulse" />
          <div className="absolute inset-x-0 top-0 h-16 w-16 rounded-full border-4 border-transparent border-t-amber-500 animate-spin" />
        </div>
        <h4 className="text-lg font-display font-semibold text-slate-100">Compilando Oferta Milionária...</h4>
        <p className="text-xs text-slate-400 leading-relaxed max-w-sm mx-auto">
          Nosso cérebro Diretor está estruturando a página de vendas, os scripts de vídeo, sequências de e-mails de remarketing e prompts de criativos baseando-se nas conclusões da mesa de especialistas.
        </p>
      </div>
    );
  }

  // ETAPA 4: APROVAÇÃO (Draft Checklist before full Generation)
  if (!assets) {
    return (
      <div className="max-w-3xl mx-auto space-y-6 py-2">
        <div className="p-6 rounded-2xl border border-white/5 bg-zinc-950/40 backdrop-blur-md boardroom-grid space-y-4 relative overflow-hidden shadow-xl shadow-amber-500/2">
          <div className="flex items-center gap-3">
            <BookmarkCheck className="w-6 h-6 text-amber-500 animate-bounce" />
            <div>
              <h3 className="font-display font-medium text-lg text-white">Etapa 4 — Aprovação & Sincronização Estratégica</h3>
              <p className="text-neutral-400 text-xs">
                Revise os planos eleitos pela mesa de especialistas para autorizar a geração completa dos materiais.
              </p>
            </div>
          </div>

          <div className="p-4 rounded-xl border border-white/5 bg-black/45 text-xs space-y-3 font-sans leading-relaxed">
            <p className="text-neutral-300 leading-relaxed font-semibold">Os seguintes ativos de marketing serão construídos e otimizados pelo Diretor IA:</p>
            
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-neutral-300">
                <Check className="w-4 h-4 text-emerald-400" />
                <span>Nova Headline da Oferta: <strong className="text-white">({project.analysisResult?.diretorMarketing?.promessaUnicaIdeal || "Calculada pelo Diretor"})</strong></span>
              </div>
              <div className="flex items-center gap-2 text-neutral-300">
                <Check className="w-4 h-4 text-emerald-400" />
                <span>Roteiro de VSL (Vídeo de Vendas) baseado no ângulo da Mesa</span>
              </div>
              <div className="flex items-center gap-2 text-neutral-300">
                <Check className="w-4 h-4 text-emerald-400" />
                <span>Ideias e Prompts de Criativos Infalíveis para Facebook, Midjourney e Flux</span>
              </div>
              <div className="flex items-center gap-2 text-neutral-300">
                <Check className="w-4 h-4 text-emerald-400" />
                <span>Estrutura de Funil de Remarketing ativa com Upsell / Downsell</span>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between pt-4 border-t border-white/5">
            <span className="text-[11px] font-mono text-neutral-500">Custo: 20 créditos</span>
            <button
              onClick={onGenerateFull}
              className="bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-600 hover:to-yellow-600 text-black font-bold px-6 py-2.5 rounded-xl text-xs flex items-center gap-2 transition cursor-pointer shadow-lg shadow-amber-500/10"
            >
              <Sparkles className="w-4 h-4 fill-current animate-spin" />
              <span>APROVAR E GERAR ESTRUTURA COMPLETA</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ETAPA 5: GERAÇÃO TOTAL - MENU DETALHADO DOS DELIVERABLES
  return (
    <div className="space-y-6 max-w-6xl mx-auto py-2">
      {/* Tab Navigation header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between border-b border-white/5 pb-4 gap-4">
        <div className="space-y-0.5">
          <span className="text-[10px] font-mono text-emerald-400 uppercase font-semibold block flex items-center gap-1">
            <CheckCircle2 className="w-3 h-3 text-emerald-400" /> PROPRIEDADE INTELECTUAL CONSTRUÍDA
          </span>
          <h2 className="font-display font-light text-2xl text-white">{project.name}</h2>
        </div>

        <div className="flex justify-end gap-2 text-xs font-sans">
          <button
            onClick={downloadHtmlLP}
            className="p-2 border border-white/10 bg-zinc-900/60 hover:bg-zinc-900 rounded-xl text-neutral-300 font-semibold flex items-center gap-1.5 transition cursor-pointer"
          >
            <Download className="w-4 h-4 text-amber-500" />
            <span>Exportar HTML</span>
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-1 bg-black p-1 rounded-xl border border-white/5 text-xs font-sans">
        {[
          { id: "sales", label: "Página de Vendas", icon: Monitor },
          { id: "vsl", label: "Roteiro VSL", icon: Video },
          { id: "funnel", label: "Funil de Vendas", icon: Layers },
          { id: "creatives", label: "Criativos Prompts", icon: Image },
          { id: "export", label: "Builders Export (Lovable)", icon: FileCode2 },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeSubTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveSubTab(tab.id as any)}
              className={`flex items-center gap-2 px-3.5 py-2.5 rounded-xl font-medium transition-all cursor-pointer ${
                isActive
                  ? "bg-zinc-900 border border-white/5 text-amber-500 shadow-sm"
                  : "text-neutral-400 hover:bg-zinc-900/40 hover:text-neutral-200"
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* RENDER ACTIVE DOCUMENT INTERFACE */}
      <div className="grid grid-cols-1 gap-6">
        
        {/* TAB 1: PÁGINA DE VENDAS COMPLETA */}
        {activeSubTab === "sales" && (
          <div className="p-6 rounded-2xl border border-white/5 bg-zinc-950/45 backdrop-blur-md space-y-8 font-sans">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center bg-black/40 p-4 rounded-xl border border-white/5 gap-2">
              <span className="text-xs text-neutral-400 font-mono">Página totalmente otimizada prontas para Hotmart, Kiwify ou Shopify.</span>
              <button
                onClick={() => triggerCopyNotification("salesCopy", JSON.stringify(assets.salesPage, null, 2))}
                className="text-xs text-amber-500 flex items-center gap-1 hover:underline cursor-pointer"
              >
                {copiedStates["salesCopy"] ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>Copiar Objeto JSON</span>
              </button>
            </div>

            {/* Headline Section */}
            <div className="space-y-2 border-l-2 border-amber-500 pl-4 py-1">
              <span className="text-[10px] font-mono font-bold text-amber-500 uppercase block tracking-wider">HEADLINE PRINCIPAL</span>
              <h3 className="text-2xl font-bold text-white tracking-tight font-display">{assets.salesPage?.headline}</h3>
              <p className="text-sm text-neutral-400 leading-relaxed">{assets.salesPage?.subheadline}</p>
            </div>

            {/* Hero Section */}
            <div className="p-4 rounded-xl bg-black/40 border border-white/5 space-y-2">
              <span className="text-[10px] font-mono font-bold text-neutral-500 uppercase block">HERO SECTION COPY</span>
              <h4 className="text-base font-semibold text-white">{assets.salesPage?.heroSection?.title}</h4>
              <p className="text-xs text-neutral-350 leading-relaxed">{assets.salesPage?.heroSection?.text}</p>
              <span className="inline-block mt-2 bg-zinc-900/60 border border-white/5 text-[11px] font-mono px-3 py-1 text-amber-400 rounded-lg">
                Botão CTA: {assets.salesPage?.heroSection?.ctaText}
              </span>
            </div>

            {/* Problem Section */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
              <div className="p-4 rounded-xl bg-red-500/5 border border-red-500/10 space-y-2">
                <span className="text-[10px] font-mono font-bold text-red-400 uppercase block">SEÇÃO DE PROBLEMA</span>
                <h4 className="text-sm font-semibold text-neutral-200">{assets.salesPage?.problemSection?.title}</h4>
                <p className="text-xs text-neutral-350 leading-relaxed">{assets.salesPage?.problemSection?.description}</p>
              </div>

              {/* Solution Section */}
              <div className="p-4 rounded-xl bg-emerald-500/5 border border-emerald-500/10 space-y-2">
                <span className="text-[10px] font-mono font-bold text-emerald-400 uppercase block">SEÇÃO DE SOLUÇÃO</span>
                <h4 className="text-sm font-semibold text-neutral-200">{assets.salesPage?.solutionSection?.title}</h4>
                <p className="text-xs text-neutral-350 leading-relaxed">{assets.salesPage?.solutionSection?.description}</p>
              </div>
            </div>

            {/* Benefits Bento */}
            <div className="space-y-3">
              <span className="text-[10px] font-mono font-bold text-neutral-500 uppercase block">BENEFÍCIOS PRINCIPAIS</span>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {assets.salesPage?.benefits?.map((benefit, idx) => (
                  <div key={idx} className="p-4 rounded-xl bg-black/40 border border-white/5 space-y-1.5 hover:border-white/10 transition duration-200">
                    <span className="text-xs font-mono text-amber-500">0{idx+1}.</span>
                    <h5 className="font-semibold text-white text-xs">{benefit.title}</h5>
                    <p className="text-[11px] text-neutral-400 leading-relaxed">{benefit.description}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Authority Section */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-2">
              <div className="md:col-span-2 p-5 rounded-xl border border-white/5 bg-black/40 space-y-2">
                <span className="text-[10px] font-mono font-bold text-neutral-500 uppercase block">BIO DA AUTORIDADE</span>
                <h4 className="text-sm font-semibold text-neutral-200">{assets.salesPage?.authoritySection?.title}</h4>
                <p className="text-xs text-neutral-300 leading-relaxed">{assets.salesPage?.authoritySection?.bio}</p>
              </div>
              <div className="p-5 rounded-xl border border-white/5 bg-black/40 space-y-2">
                <span className="text-[10px] font-mono font-bold text-neutral-500 uppercase block">PROVAS SOCIAIS INSTRUÇÕES</span>
                <p className="text-xs text-neutral-400 leading-relaxed">{assets.salesPage?.socialProofIdea}</p>
              </div>
            </div>

            {/* Bonus Section */}
            <div className="space-y-3">
              <span className="text-[10px] font-mono font-bold text-neutral-500 uppercase block">BÔNUS EXCLUSIVOS</span>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {assets.salesPage?.bonusesList?.map((bonus, idx) => (
                  <div key={idx} className="p-4 rounded-xl bg-black/40 border border-white/5 flex justify-between items-start gap-3">
                    <div className="space-y-1">
                      <span className="text-[9px] bg-zinc-900 border border-white/5 text-amber-400 px-2.5 py-0.5 rounded-lg font-mono">BÔNUS 0{idx+1}</span>
                      <h5 className="font-semibold text-white text-xs mt-1.5">{bonus.title}</h5>
                      <p className="text-[11px] text-neutral-400 leading-relaxed">{bonus.description}</p>
                    </div>
                    <span className="text-xs font-mono font-bold text-emerald-400 bg-emerald-500/10 px-2.5 py-1 rounded-lg border border-emerald-500/20 shrink-0">
                      VFR: {bonus.value}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Guarantee / Objection Accordions */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
              <div className="p-5 rounded-xl border border-amber-500/10 bg-amber-500/5 space-y-2 text-center flex flex-col justify-center">
                <span className="text-[10px] font-mono font-bold text-amber-500 uppercase block">GARANTIA INCONDICIONAL</span>
                <h4 className="text-2xl font-bold text-white font-display">{assets.salesPage?.guaranteeSection?.days} Dias de Segurança</h4>
                <p className="text-xs text-neutral-300 leading-relaxed px-4">{assets.salesPage?.guaranteeSection?.text}</p>
              </div>

              {/* Objeções Frequentes */}
              <div className="p-5 rounded-xl border border-white/5 bg-black/40 space-y-2">
                <span className="text-[10px] font-mono font-bold text-neutral-500 uppercase block">QUEBRA DE OBJEÇÃO FUNDAMENTAL DE CHECKOUT</span>
                <div className="space-y-3 pt-1">
                  {assets.salesPage?.objectionHandling?.map((obj, idx) => (
                    <div key={idx} className="space-y-1 text-xs text-neutral-350 leading-relaxed">
                      <span className="font-semibold text-white block">✦ {obj.question}</span>
                      <p className="text-[11px] text-neutral-400 pl-4">{obj.answer}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* FAQ Accordion */}
            <div className="p-5 rounded-xl border border-white/5 bg-black/40 space-y-4">
              <span className="text-[10px] font-mono font-bold text-neutral-500 uppercase block">PERGUNTAS FREQUENTES (FAQ)</span>
              
              <div className="space-y-2 text-xs">
                {assets.salesPage?.faq?.map((item, idx) => {
                  const isOpen = !!faqOpenState[idx];
                  return (
                    <div key={idx} className="border-b border-white/5 pb-2">
                      <button
                        onClick={() => setFaqOpenState((prev) => ({ ...prev, [idx]: !isOpen }))}
                        className="w-full flex items-center justify-between text-left text-neutral-200 font-semibold py-1 hover:text-amber-400 transition cursor-pointer"
                      >
                        <span>{item.question}</span>
                        <ChevronDown className={`w-4 h-4 text-neutral-500 transform transition ${isOpen ? "rotate-180" : ""}`} />
                      </button>
                      {isOpen && (
                        <p className="text-neutral-400 text-[11px] leading-relaxed pt-1.5 pl-2 fn-sans">
                          {item.answer}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Final Offer Section */}
            <div className="p-6 rounded-3xl border border-amber-500/20 bg-zinc-950 text-center space-y-4">
              <span className="text-[10px] uppercase font-mono tracking-widest text-amber-500 font-bold block">FECHAMENTO DA OFERTA</span>
              <h3 className="text-2xl font-bold text-white font-display">{assets.salesPage?.ctaSection?.title}</h3>
              <p className="text-amber-400 text-3xl font-mono font-black">{assets.salesPage?.ctaSection?.priceLabel}</p>
              <button className="bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-600 hover:to-yellow-600 font-bold text-black px-8 py-4 rounded-xl text-xs transition shadow-lg shadow-amber-500/20 cursor-pointer">
                {assets.salesPage?.ctaSection?.buttonText}
              </button>
            </div>
          </div>
        )}

        {/* TAB 2: ROTEIRO VSL COMPLETO */}
        {activeSubTab === "vsl" && (
          <div className="p-6 rounded-2xl border border-white/5 bg-zinc-950/45 backdrop-blur-md space-y-5 font-sans">
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between border-b border-white/5 pb-3 gap-2">
              <span className="text-xs text-neutral-400 font-mono">Estrutura de Vídeo de Vendas (VSL). Copie os blocos do Locutor.</span>
              <button
                onClick={() => triggerCopyNotification("vslScript", Object.entries(assets.vslScript).map(([k, v]) => `[${k.toUpperCase()}]: ${v}`).join('\n\n'))}
                className="text-xs text-amber-400 flex items-center gap-1 hover:underline cursor-pointer"
              >
                {copiedStates["vslScript"] ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>Copiar Script Inteiro</span>
              </button>
            </div>

            <div className="space-y-4 font-mono text-xs text-neutral-300">
              {[
                { label: "GANCHO DO VÍDEO (Primeiros 30s de Retenção)", value: assets.vslScript?.gancho, color: "border-red-550 border-red-500" },
                { label: "NARRATIVA E JORNADA DO HERÓI (Storytelling)", value: assets.vslScript?.historiaEmocional, color: "border-orange-550 border-orange-550 border-orange-500" },
                { label: "REVELAÇÃO DO MECANISMO ÚNICO DE SOLUÇÃO", value: assets.vslScript?.revelacaoMecanismo, color: "border-amber-550 border-amber-500" },
                { label: "APRESENTAÇÃO EXCLUSIVA DO SEU PRODUTO", value: assets.vslScript?.apresentacaoProduto, color: "border-emerald-555 border-emerald-500" },
                { label: "QUEBRA DE OBJEÇÕES DE COMPRA", value: assets.vslScript?.quebraObjecoes, color: "border-blue-555 border-blue-500" },
                { label: "FECHAMENTO COMPACTO & CHAMADA PARA AÇÃO (CTA)", value: assets.vslScript?.ctaChamadaAction, color: "border-pink-555 border-pink-500" }
              ].map((vslBlock, i) => (
                <div key={i} className={`p-4 rounded-xl border border-white/5 bg-black/45 space-y-1.5 border-l-4 ${vslBlock.color} leading-relaxed`}>
                  <span className="text-[10px] font-bold text-neutral-500 block uppercase tracking-wider">{vslBlock.label}</span>
                  <p className="leading-relaxed whitespace-pre-wrap">{vslBlock.value}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 3: FUNIL DE VENDAS COMPLETO */}
        {activeSubTab === "funnel" && (
          <div className="p-6 rounded-2xl border border-white/5 bg-zinc-950/45 backdrop-blur-md space-y-6 font-sans">
            <span className="text-xs text-neutral-400 font-mono block">Fluxos de Ativos, Páginas de Upgrade, e Sequências de Recuperação de Checkout.</span>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 text-xs text-neutral-300">
              <div className="p-4 rounded-xl border border-white/5 bg-black/45 space-y-3">
                <span className="text-[10px] font-mono text-amber-500 font-bold block uppercase">LEAD MAGNET (ÍMÃ DE ENTRADA)</span>
                <div>
                  <h4 className="font-semibold text-white">{assets.funnelStructure?.leadMagnet?.title}</h4>
                  <p className="text-[11px] text-neutral-400 mt-1 leading-relaxed">{assets.funnelStructure?.leadMagnet?.description}</p>
                </div>
                <div className="pt-2 border-t border-white/5">
                  <span className="font-mono text-[9px] text-neutral-500">HEADLINE DE CAPTURA:</span>
                  <p className="font-medium text-neutral-300 italic mt-0.5">&quot;{assets.funnelStructure?.optinPage?.headline}&quot;</p>
                  <span className="text-[9px] bg-zinc-900 text-amber-400 px-1.5 py-0.5 rounded border border-white/5 mt-1.5 inline-block">Botão: {assets.funnelStructure?.optinPage?.cta}</span>
                </div>
              </div>

              <div className="space-y-3">
                <div className="p-4 rounded-xl border border-white/5 bg-black/45">
                  <span className="text-[10px] font-mono text-purple-400 font-bold block uppercase">PÁGINA DE UPSELL SESSÃO</span>
                  <h4 className="font-semibold text-white mt-1.5">{assets.funnelStructure?.upsellPage?.name}: {assets.funnelStructure?.upsellPage?.headline}</h4>
                  <p className="text-[11px] text-neutral-400 mt-1 leading-relaxed">{assets.funnelStructure?.upsellPage?.copyBrief}</p>
                </div>

                <div className="p-4 rounded-xl border border-white/5 bg-black/45">
                  <span className="text-[10px] font-mono text-pink-400 font-bold block uppercase">PÁGINA DE DOWNSELL SESSÃO</span>
                  <h4 className="font-semibold text-white mt-1.5">{assets.funnelStructure?.downsellPage?.name}: {assets.funnelStructure?.downsellPage?.headline}</h4>
                  <p className="text-[11px] text-neutral-400 mt-1 leading-relaxed">{assets.funnelStructure?.downsellPage?.copyBrief}</p>
                </div>
              </div>
            </div>

            {/* Email Autoresponders Sequence */}
            <div className="p-5 rounded-xl border border-white/5 bg-black/45 space-y-4">
              <span className="text-[10px] font-mono text-neutral-500 font-bold block uppercase">SEQUÊNCIA DE E-MAILS DE REMARKETING (RECUPERAÇÃO ATIVA)</span>

              <div className="space-y-3.5 text-xs">
                {assets.funnelStructure?.remarketingEmails?.map((email, i) => (
                  <div key={i} className="p-3.5 rounded-xl border border-white/5 bg-zinc-900/10 space-y-2">
                    <div className="flex gap-2 font-mono text-[11px] items-center">
                      <span className="text-amber-550 text-amber-550 text-amber-500 font-bold shrink-0">E-MAIL #0{i+1} ASSUNTO:</span>
                      <span className="text-white font-medium">{email.subject}</span>
                    </div>
                    <div className="pt-2 border-t border-white/5 text-neutral-300 text-[11px] leading-relaxed whitespace-pre-wrap font-mono select-all p-2.5 bg-black rounded-lg">
                      {email.body}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: AD CREATIVES PROMPTS */}
        {activeSubTab === "creatives" && (
          <div className="p-6 rounded-2xl border border-white/5 bg-zinc-950/45 backdrop-blur-md space-y-6 font-sans">
            <span className="text-xs text-neutral-400 font-mono block">Diretrizes de geração visual para mídias pagos Midjourney, Flux, ChatGPT e Gemini. NOTA: O sistema não gera arquivos de imagem reais — ele planeja a estrutura, texto e de prompts refinados de alto contraste.</span>

            <div className="space-y-6">
              {assets.creativesPrompts?.map((creative, index) => (
                <div key={index} className="p-5 rounded-2xl border border-white/5 bg-black/40 space-y-4">
                  <div className="border-b border-white/5 pb-2.5">
                    <h4 className="text-sm font-bold text-neutral-200">{creative.title}</h4>
                    <span className="text-[10px] font-mono text-amber-500">Objetivo: {creative.goal}</span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs font-sans">
                    <div className="space-y-2">
                      <span className="text-[10px] font-mono text-neutral-500 font-bold block uppercase">TEXTO SUGERIDO (GRAVAÇÃO/COPY ANÚNCIO)</span>
                      <p className="p-3.5 rounded-xl bg-black/50 text-neutral-250 text-neutral-305 leading-relaxed font-mono italic">
                        &quot;{creative.suggestedText}&quot;
                      </p>
                    </div>

                    <div className="space-y-2">
                      <span className="text-[10px] font-mono text-neutral-500 font-bold block uppercase">COMPOSIÇÃO VISUAL (TEXT-TO-IMAGE GUIDE)</span>
                      <p className="p-3.5 rounded-xl bg-black/50 text-neutral-300 leading-relaxed text-[11px]">
                        {creative.imageDescription}
                      </p>
                    </div>
                  </div>

                  {/* Specific Engine Prompts */}
                  <div className="pt-2 border-t border-white/5 space-y-3">
                    <span className="text-[10px] font-mono text-neutral-500 font-bold block uppercase">PROMPTS EXCLUSIVOS COPIAR/COLAR EM OUTRAS IAS:</span>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-[10px] font-mono">
                      {[
                        { label: "Prompt ChatGPT", key: "chatGpt", val: creative.prompts?.chatGpt },
                        { label: "Prompt Flux Engine", key: "flux", val: creative.prompts?.flux },
                        { label: "Prompt Midjourney v6", key: "midjourney", val: creative.prompts?.midjourney },
                        { label: "Prompt Gemini Advanced", key: "gemini", val: creative.prompts?.gemini }
                      ].map((item, id) => (
                        <div key={id} className="p-2.5 bg-black border border-white/5 rounded-xl relative group">
                          <div className="flex justify-between items-center text-neutral-500 mb-1 font-bold">
                            <span>{item.label}</span>
                            <button
                              onClick={() => triggerCopyNotification(item.key + index, item.val)}
                              className="text-amber-500 hover:text-amber-400 font-semibold cursor-pointer"
                            >
                              {copiedStates[item.key + index] ? "Copiado!" : "Copiar"}
                            </button>
                          </div>
                          <p className="text-neutral-300 leading-relaxed truncate group-hover:whitespace-normal select-all font-mono">
                            {item.val}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 5: BUILDER EXPORT */}
        {activeSubTab === "export" && (
          <div className="p-6 rounded-2xl border border-white/5 bg-zinc-950/45 backdrop-blur-md space-y-6 font-sans">
            <div className="space-y-1">
              <h3 className="font-display font-medium text-lg text-white">Exportadores e Prompt-Builder da Lovable</h3>
              <p className="text-neutral-400 text-sm leading-relaxed">
                Utilize o formato ideal para colocar essa estrutura em instantes para renderizar aplicativos ou landing pages visualmente!
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="p-4 rounded-xl border border-amber-500/10 bg-black/45 space-y-3 text-center flex flex-col justify-between">
                <div className="space-y-1">
                  <span className="text-[10px] font-mono text-amber-500 uppercase font-bold">RECOMENDADO</span>
                  <h4 className="text-xs font-bold text-neutral-200">Lovable Prompt Sincronizado</h4>
                  <p className="text-[11px] text-neutral-450 leading-relaxed">Gera a diretriz ideal de múltiplos blocos para colar no comando Lovable.</p>
                </div>
                <button
                  onClick={() => triggerCopyNotification("lovablePrompt", `Crie uma Landing Page Premium de Marketing usando Tailwind no estilo bento-grid moderna com fundo escuro. Use a seguinte copy estruturada e ancorada:

Headline de Conversão Extrema:
"${assets.salesPage?.headline}"
Subheadline Auxiliar:
"${assets.salesPage?.subheadline}"

CTA da Seção Principal (Hero Text):
"${assets.salesPage?.heroSection?.title}"
"${assets.salesPage?.heroSection?.text}"
Texto no Botão CTA: "${assets.salesPage?.heroSection?.ctaText}"

Adicione Seção de Dor (Problema):
"${assets.salesPage?.problemSection?.title}"
"${assets.salesPage?.problemSection?.description}"

Seção de Mecanismo de Solução de Alta Conversão:
"${assets.salesPage?.solutionSection?.title}"
"${assets.salesPage?.solutionSection?.description}"

Benefícios Bento (Inclua 3 cartões fluidos):
${assets.salesPage?.benefits?.map((b, i) => `${i+1}. ${b.title}: ${b.description}`).join('\n')}

Módulo de Bônus:
${assets.salesPage?.bonusesList?.map((b, i) => `Bônus ${i+1}: ${b.title} (${b.value}) - ${b.description}`).join('\n')}

Polida Seção de Garantia de Satisfação Estendida de ${assets.salesPage?.guaranteeSection?.days} Dias com o seguinte texto:
"${assets.salesPage?.guaranteeSection?.text}"

Adicione abaixo seção de CTA de Checkout Único:
"${assets.salesPage?.ctaSection?.title}"
Preço: "${assets.salesPage?.ctaSection?.priceLabel}"
Texto do Botão: "${assets.salesPage?.ctaSection?.buttonText}"`)}
                  className="w-full bg-amber-500 hover:bg-amber-600 text-black font-semibold text-[11px] py-2 rounded-lg transition cursor-pointer"
                >
                  {copiedStates["lovablePrompt"] ? "Copiado com Sucesso!" : "Gerar & Copiar Prompt Lovable"}
                </button>
              </div>

              <div className="p-4 rounded-xl border border-white/5 bg-black/45 space-y-3 text-center flex flex-col justify-between">
                <div className="space-y-1">
                  <span className="text-[10px] font-mono text-neutral-500 uppercase font-bold">EXP COMPLETA</span>
                  <h4 className="text-xs font-bold text-white">Roteiro WordPress / Shopify Code</h4>
                  <p className="text-[11px] text-neutral-450 leading-relaxed">Copia o esqueleto de blocos clássicos prontos para arrastar em builders tradicionais.</p>
                </div>
                <button
                  onClick={() => triggerCopyNotification("wordpressTags", `[SEÇÃO DE TOPO - HERO]
Headline: "${assets.salesPage?.headline}"
Subheadline: "${assets.salesPage?.subheadline}"
CTA Texto Botão: "${assets.salesPage?.heroSection?.ctaText}"

[SEÇÃO DE DOR]
Título: "${assets.salesPage?.problemSection?.title}"
História: "${assets.salesPage?.problemSection?.description}"

[SEÇÃO DE SOLUÇÃO E MECANISMO]
Título: "${assets.salesPage?.solutionSection?.title}"
Texto: "${assets.salesPage?.solutionSection?.description}"

[BÔNUS VALORIZADOS]
${assets.salesPage?.bonusesList?.map((b, i) => `[Bônus ${i+1}] ${b.title} (${b.value}) - ${b.description}`).join('\n')}`)}
                  className="w-full bg-neutral-900 border border-white/10 hover:bg-neutral-850 text-neutral-300 font-semibold text-[11px] py-2 rounded-lg transition cursor-pointer"
                >
                  {copiedStates["wordpressTags"] ? "Copiado WordPress!" : "Copiar WordPress Structure"}
                </button>
              </div>

              <div className="p-4 rounded-xl border border-white/5 bg-black/45 space-y-3 text-center flex flex-col justify-between">
                <div className="space-y-1">
                  <span className="text-[10px] font-mono text-neutral-500 uppercase font-bold">DEV CODE</span>
                  <h4 className="text-xs font-bold text-white">Landing Page HTML/Tailwind</h4>
                  <p className="text-[11px] text-neutral-450 leading-relaxed">Baixe a raiz index.html pronta com biblioteca CDN Tailwind já configurada.</p>
                </div>
                <button
                  onClick={downloadHtmlLP}
                  className="w-full bg-neutral-900 border border-white/10 hover:bg-neutral-850 text-neutral-300 font-semibold text-[11px] py-2 rounded-lg transition cursor-pointer"
                >
                  Baixar Rascunho HTML
                </button>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-black border border-white/5 space-y-3 text-xs leading-relaxed text-neutral-400">
              <span className="font-mono text-[10px] text-amber-500 font-bold block uppercase animate-pulse">OBSERVAÇÕES DOS DESENVOLVEDORES CO COPYMESTRE:</span>
              <p>
                O exportador Lovable Prompt foi concebido especificamente para traduzir a arquitetura lógica gerada pela nossa mesa de especialistas direto para o editor da Lovable. Este fluxo permite criar o código visual final sem onerar suas faturas em IAs pesadas de design. Apenas copie o prompt refinado e insira-o no campo de comando da Lovable!
              </p>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
