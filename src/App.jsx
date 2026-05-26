import React, { useState, useEffect, useCallback } from 'react';

// Base de données des prix moyens au m² par ville
const MARKET_PRICES = {
  paris: 10000,
  bordeaux: 4500,
  lyon: 5000,
  marseille: 3500,
  lille: 3800,
  nantes: 4200,
};

// Mots-clés suspects pour l'analyse locale
const SUSPICIOUS_KEYWORDS = [
  { pattern: /western\s*union/gi, weight: 25, description: "Mention de Western Union (paiement non traçable)" },
  { pattern: /mandat\s*(cash|postal)?/gi, weight: 20, description: "Demande de mandat cash" },
  { pattern: /virement\s*(avant|urgente?|immédiat)/gi, weight: 25, description: "Demande de virement avant visite" },
  { pattern: /caution\s*(avant|sans)\s*visite/gi, weight: 30, description: "Caution demandée avant visite" },
  { pattern: /urgent(e)?|rapidement|vite/gi, weight: 10, description: "Ton d'urgence suspect" },
  { pattern: /étranger|à\s*l'étranger|hors\s*(de\s*)?france/gi, weight: 15, description: "Propriétaire à l'étranger" },
  { pattern: /clés?\s*(par)?\s*(la\s*)?poste|envoi\s*(des\s*)?clés?/gi, weight: 25, description: "Envoi des clés par courrier" },
  { pattern: /pas\s*(de\s*)?visite|sans\s*visite|visite\s*impossible/gi, weight: 20, description: "Visite impossible ou refusée" },
  { pattern: /trop\s*beau|occasion\s*(unique|rare|exceptionnelle)/gi, weight: 10, description: "Langage marketing excessif" },
  { pattern: /airbnb|booking/gi, weight: 15, description: "Plateforme de location courte durée mentionnée" },
  { pattern: /veuve?|décès|héritage|succession/gi, weight: 15, description: "Histoire personnelle larmoyante" },
  { pattern: /mission(naire)?|humanitaire|ong/gi, weight: 15, description: "Prétexte de mission humanitaire" },
  { pattern: /confiance|faire\s*confiance|honnête/gi, weight: 10, description: "Insistance sur la confiance" },
  { pattern: /ne\s*(pas\s*)?répondre?\s*(au)?\s*(téléphone|appel)/gi, weight: 20, description: "Refus de communication téléphonique" },
  { pattern: /mail\s*(uniquement|seulement)|que?\s*par\s*mail/gi, weight: 15, description: "Communication uniquement par email" },
  { pattern: /frais\s*(de\s*)?(dossier|agence|réservation)/gi, weight: 15, description: "Frais suspects demandés" },
  { pattern: /première?\s*mois\s*(de\s*)?loyer\s*(d'avance|avant)/gi, weight: 10, description: "Premier mois demandé avant visite" },
  { pattern: /copies?\s*(de\s*)?(pièce|carte)\s*(d'identité)?/gi, weight: 10, description: "Demande de documents sensibles" },
];

// Icônes SVG intégrées
const Icons = {
  Shield: () => (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-6 h-6">
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
    </svg>
  ),
  Search: () => (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-6 h-6">
      <circle cx="11" cy="11" r="8" />
      <path d="m21 21-4.35-4.35" />
    </svg>
  ),
  History: () => (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5">
      <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
      <path d="M3 3v5h5" />
      <path d="M12 7v5l4 2" />
    </svg>
  ),
  AlertTriangle: () => (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5">
      <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" />
      <path d="M12 9v4" />
      <path d="M12 17h.01" />
    </svg>
  ),
  CheckCircle: () => (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5">
      <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
      <path d="m9 11 3 3L22 4" />
    </svg>
  ),
  XCircle: () => (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5">
      <circle cx="12" cy="12" r="10" />
      <path d="m15 9-6 6" />
      <path d="m9 9 6 6" />
    </svg>
  ),
  ArrowLeft: () => (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5">
      <path d="m12 19-7-7 7-7" />
      <path d="M19 12H5" />
    </svg>
  ),
  Settings: () => (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5">
      <path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  ),
  Trash: () => (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4">
      <path d="M3 6h18" />
      <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />
      <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
    </svg>
  ),
  Eye: () => (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4">
      <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  ),
  Home: () => (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5">
      <path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
      <polyline points="9 22 9 12 15 12 15 22" />
    </svg>
  ),
  Euro: () => (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5">
      <path d="M4 10h12" />
      <path d="M4 14h9" />
      <path d="M19 6a7.7 7.7 0 0 0-5.2-2A7.9 7.9 0 0 0 6 12c0 4.4 3.5 8 7.8 8 2 0 3.8-.8 5.2-2" />
    </svg>
  ),
  Ruler: () => (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5">
      <path d="M21.3 15.3a2.4 2.4 0 0 1 0 3.4l-2.6 2.6a2.4 2.4 0 0 1-3.4 0L2.7 8.7a2.41 2.41 0 0 1 0-3.4l2.6-2.6a2.41 2.41 0 0 1 3.4 0Z" />
      <path d="m14.5 12.5 2-2" />
      <path d="m11.5 9.5 2-2" />
      <path d="m8.5 6.5 2-2" />
      <path d="m17.5 15.5 2-2" />
    </svg>
  ),
  MapPin: () => (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5">
      <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
      <circle cx="12" cy="10" r="3" />
    </svg>
  ),
  FileText: () => (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5">
      <path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z" />
      <polyline points="14 2 14 8 20 8" />
      <line x1="16" x2="8" y1="13" y2="13" />
      <line x1="16" x2="8" y1="17" y2="17" />
      <line x1="10" x2="8" y1="9" y2="9" />
    </svg>
  ),
  Loader: () => (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-6 h-6 animate-spin">
      <path d="M21 12a9 9 0 1 1-6.219-8.56" />
    </svg>
  ),
  Info: () => (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5">
      <circle cx="12" cy="12" r="10" />
      <path d="M12 16v-4" />
      <path d="M12 8h.01" />
    </svg>
  ),
};

// Fonction d'analyse locale par regex
function analyzeTextLocally(text) {
  const normalizedText = text.toLowerCase();
  let totalWeight = 0;
  const suspiciousPhrases = [];

  for (const keyword of SUSPICIOUS_KEYWORDS) {
    const matches = normalizedText.match(keyword.pattern);
    if (matches && matches.length > 0) {
      totalWeight += keyword.weight * matches.length;
      suspiciousPhrases.push(keyword.description);
    }
  }

  const textScore = Math.max(0, Math.min(100, 100 - totalWeight));

  return {
    textScore,
    suspiciousPhrases: [...new Set(suspiciousPhrases)],
  };
}

// Fonction d'appel à l'API OpenAI
async function analyzeTextWithAI(text, apiKey) {
  const systemPrompt = `Tu es un expert en détection d'arnaques immobilières. Analyse le texte d'annonce immobilière fourni et détecte tous les indices de scam potentiel.

Indices typiques d'arnaques :
- Demande de paiement via Western Union, mandat cash, ou virement avant visite
- Propriétaire prétendument à l'étranger (mission humanitaire, travail, etc.)
- Refus de visite ou envoi des clés par courrier
- Prix anormalement bas pour le marché
- Urgence excessive dans le ton
- Demande de documents personnels avant visite
- Histoire personnelle larmoyante (veuvage, décès, héritage)
- Communication uniquement par email, refus des appels
- Frais de dossier ou de réservation demandés avant visite
- Fautes d'orthographe ou de grammaire suspectes
- Ton trop insistant sur la confiance ou l'honnêteté

Tu devez répondre UNIQUEMENT avec un objet JSON valide (pas de markdown, pas de texte avant ou après) au format suivant :
{
  "textScore": <nombre entre 0 et 100, où 100 = annonce sûre, 0 = arnaque certaine>,
  "suspiciousPhrases": ["<phrase ou indice suspect 1>", "<phrase ou indice suspect 2>", ...]
}

Si l'annonce semble légitime, renvoie un score élevé (80-100) et une liste vide ou avec peu d'éléments.
Si l'annonce présente des signaux d'alerte, baisse le score pourportionnellement et liste tous les indices détectés.`;

  try {
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: `Analyse cette annonce immobilière :\n\n${text}` },
        ],
        temperature: 0.3,
        max_tokens: 1000,
      }),
    });

    if (!response.ok) {
      throw new Error(`API Error: ${response.status}`);
    }

    const data = await response.json();
    const content = data.choices[0]?.message?.content;

    if (!content) {
      throw new Error('Empty response from API');
    }

    const parsed = JSON.parse(content);
    
    return {
      textScore: typeof parsed.textScore === 'number' ? Math.max(0, Math.min(100, parsed.textScore)) : 50,
      suspiciousPhrases: Array.isArray(parsed.suspiciousPhrases) ? parsed.suspiciousPhrases : [],
    };
  } catch (error) {
    console.error('AI Analysis error:', error);
    return analyzeTextLocally(text);
  }
}

// Fonction pour calculer l'écart de prix
function calculatePriceDifference(city, price, surface) {
  const marketPrice = MARKET_PRICES[city.toLowerCase()] || 5000;
  const pricePerSqm = surface > 0 ? price / surface : 0;
  const differencePercent = marketPrice > 0 ? ((pricePerSqm - marketPrice) / marketPrice) * 100 : 0;
  
  return {
    pricePerSqm: Math.round(pricePerSqm),
    marketPrice,
    differencePercent: Math.round(differencePercent * 10) / 10,
  };
}

// Fonction pour calculer le score de prix (40% du score final)
function calculatePriceScore(differencePercent) {
  if (differencePercent <= -30) {
    return 0;
  } else if (differencePercent <= -20) {
    return 30;
  } else if (differencePercent <= -10) {
    return 60;
  } else if (differencePercent <= 10) {
    return 100;
  } else if (differencePercent <= 20) {
    return 90;
  } else {
    return 80;
  }
}

// Fonction pour déterminer le niveau de risque
function getRiskLevel(score) {
  if (score >= 70) return 'safe';
  if (score >= 40) return 'warning';
  return 'danger';
}

// Génération d'ID unique
function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).substr(2);
}

// Composant Jauge de risque
function RiskGauge({ score, riskLevel }) {
  const colors = {
    safe: { bg: 'bg-emerald-500', text: 'text-emerald-500', label: 'Sûr' },
    warning: { bg: 'bg-amber-500', text: 'text-amber-500', label: 'Vigilance' },
    danger: { bg: 'bg-red-500', text: 'text-red-500', label: 'Danger' },
  };

  const color = colors[riskLevel];
  const rotation = (score / 100) * 180 - 90;

  return (
    <div className="flex flex-col items-center">
      <div className="relative w-48 h-24 overflow-hidden">
        <div className="absolute inset-0 rounded-t-full bg-gradient-to-r from-red-500 via-amber-500 to-emerald-500 opacity-20" />
        
        <svg className="absolute inset-0 w-48 h-48" viewBox="0 0 100 50">
          <defs>
            <linearGradient id="gaugeGradient" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#ef4444" />
              <stop offset="50%" stopColor="#f59e0b" />
              <stop offset="100%" stopColor="#10b981" />
            </linearGradient>
          </defs>
          <path
            d="M 10 50 A 40 40 0 0 1 90 50"
            fill="none"
            stroke="url(#gaugeGradient)"
            strokeWidth="8"
            strokeLinecap="round"
          />
        </svg>
        
        <div
          className="absolute bottom-0 left-1/2 w-1 h-20 bg-gray-800 rounded-full origin-bottom transition-transform duration-1000 ease-out"
          style={{ transform: `translateX(-50%) rotate(${rotation}deg)` }}
        >
          <div className="absolute -top-1 left-1/2 w-3 h-3 -translate-x-1/2 rounded-full bg-gray-800" />
        </div>
        
        <div className="absolute bottom-0 left-1/2 w-4 h-4 -translate-x-1/2 translate-y-1/2 rounded-full bg-gray-700 border-2 border-white" />
      </div>
      
      <div className="mt-4 text-center">
        <div className={`text-5xl font-bold ${color.text}`}>{score}</div>
        <div className="text-gray-500 text-sm">sur 100</div>
        <div className={`mt-2 px-4 py-1 rounded-full text-white text-sm font-medium ${color.bg}`}>
          {color.label}
        </div>
      </div>
    </div>
  );
}

// Composant Dashboard
function Dashboard({
  onStartScan,
  history,
  onViewResult,
  onDeleteResult,
  onClearHistory,
}) {
  const getRiskColor = (level) => {
    switch (level) {
      case 'safe': return 'bg-emerald-100 text-emerald-700 border-emerald-200';
      case 'warning': return 'bg-amber-100 text-amber-700 border-amber-200';
      case 'danger': return 'bg-red-100 text-red-700 border-red-200';
    }
  };

  const getRiskIcon = (level) => {
    switch (level) {
      case 'safe': return <Icons.CheckCircle />;
      case 'warning': return <Icons.AlertTriangle />;
      case 'danger': return <Icons.XCircle />;
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50">
      <header className="bg-white/80 backdrop-blur-sm border-b border-slate-200 sticky top-0 z-10">
        <div className="max-w-4xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-600 rounded-xl text-white">
              <Icons.Shield />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-800">SafeImmo</h1>
              <p className="text-xs text-slate-500">Détecteur d'arnaques immobilières</p>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-8">
        <div className="bg-white rounded-2xl shadow-lg shadow-blue-100 border border-slate-200 p-8 text-center mb-8">
          <div className="w-20 h-20 mx-auto mb-6 bg-blue-100 rounded-full flex items-center justify-center">
            <div className="text-blue-600 w-10 h-10">
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-10 h-10">
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                <path d="m9 12 2 2 4-4" />
              </svg>
            </div>
          </div>
          <h2 className="text-2xl font-bold text-slate-800 mb-2">Protégez-vous des arnaques</h2>
          <p className="text-slate-600 mb-6 max-w-md mx-auto">
            Analysez une annonce immobilière en quelques secondes pour détecter les signaux d'alerte.
          </p>
          <button
            onClick={onStartScan}
            className="inline-flex items-center gap-3 px-8 py-4 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-xl shadow-lg shadow-blue-200 transition-all hover:scale-105 active:scale-100"
          >
            <Icons.Search />
            Scanner une annonce
          </button>
        </div>

        <div className="bg-white rounded-2xl shadow-lg shadow-slate-100 border border-slate-200 overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
            <div className="flex items-center gap-2 text-slate-700">
              <Icons.History />
              <h3 className="font-semibold">Historique des scans</h3>
              <span className="px-2 py-0.5 bg-slate-100 rounded-full text-xs text-slate-500">
                {history.length}
              </span>
            </div>
            {history.length > 0 && (
              <button
                onClick={onClearHistory}
                className="text-sm text-red-500 hover:text-red-600 flex items-center gap-1"
              >
                <Icons.Trash />
                Tout effacer
              </button>
            )}
          </div>

          {history.length === 0 ? (
            <div className="px-6 py-12 text-center">
              <div className="w-16 h-16 mx-auto mb-4 bg-slate-100 rounded-full flex items-center justify-center text-slate-400">
                <Icons.FileText />
              </div>
              <p className="text-slate-500">Aucun scan effectué</p>
              <p className="text-sm text-slate-400 mt-1">Vos analyses apparaîtront ici</p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {history.map((result) => (
                <div
                  key={result.id}
                  className="px-6 py-4 hover:bg-slate-50 transition-colors"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-3 mb-1">
                        <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border ${getRiskColor(result.riskLevel)}`}>
                          {getRiskIcon(result.riskLevel)}
                          {result.finalScore}/100
                        </span>
                        <span className="text-sm font-medium text-slate-700 capitalize">
                          {result.city}
                        </span>
                      </div>
                      <div className="flex items-center gap-4 text-sm text-slate-500">
                        <span>{result.price.toLocaleString('fr-FR')} €</span>
                        <span>{result.surface} m²</span>
                        <span>{new Date(result.date).toLocaleDateString('fr-FR')}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 ml-4">
                      <button
                        onClick={() => onViewResult(result)}
                        className="p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                        title="Voir le détail"
                      >
                        <Icons.Eye />
                      </button>
                      <button
                        onClick={() => onDeleteResult(result.id)}
                        className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                        title="Supprimer"
                      >
                        <Icons.Trash />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="mt-6 p-4 bg-blue-50 rounded-xl border border-blue-100 flex items-start gap-3">
          <div className="text-blue-500 mt-0.5">
            <Icons.Info />
          </div>
          <div className="text-sm text-blue-700">
            <p className="font-medium">Mode démo disponible</p>
            <p className="text-blue-600 mt-1">
              Sans clé API OpenAI, l'analyse fonctionne avec un algorithme local basé sur des mots-clés.
              Pour une analyse plus poussée par IA, configurez votre clé API dans le formulaire de scan.
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}

// Composant Formulaire de Scan
function ScanForm({
  onBack,
  onSubmit,
  apiKey,
  onApiKeyChange,
  isLoading,
}) {
  const [city, setCity] = useState('');
  const [price, setPrice] = useState('');
  const [surface, setSurface] = useState('');
  const [adText, setAdText] = useState('');
  const [showApiConfig, setShowApiConfig] = useState(false);
  const [errors, setErrors] = useState({});

  const cities = [
    { value: 'paris', label: 'Paris' },
    { value: 'bordeaux', label: 'Bordeaux' },
    { value: 'lyon', label: 'Lyon' },
    { value: 'marseille', label: 'Marseille' },
    { value: 'lille', label: 'Lille' },
    { value: 'nantes', label: 'Nantes' },
  ];

  const validate = () => {
    const newErrors = {};
    
    if (!city) newErrors.city = 'Sélectionnez une ville';
    if (!price || parseFloat(price) <= 0) newErrors.price = 'Entrez un prix valide';
    if (!surface || parseFloat(surface) <= 0) newErrors.surface = 'Entrez une surface valide';
    if (!adText.trim() || adText.trim().length < 20) newErrors.adText = 'Collez le texte de l\'annonce (minimum 20 caractères)';
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (validate() && !isLoading) {
      onSubmit({
        city,
        price: parseFloat(price),
        surface: parseFloat(surface),
        adText: adText.trim(),
      });
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50">
      <header className="bg-white/80 backdrop-blur-sm border-b border-slate-200 sticky top-0 z-10">
        <div className="max-w-2xl mx-auto px-4 py-4 flex items-center gap-4">
          <button
            onClick={onBack}
            className="p-2 hover:bg-slate-100 rounded-lg transition-colors text-slate-600"
            disabled={isLoading}
          >
            <Icons.ArrowLeft />
          </button>
          <div>
            <h1 className="text-lg font-bold text-slate-800">Scanner une annonce</h1>
            <p className="text-xs text-slate-500">Remplissez les informations de l'annonce</p>
          </div>
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-4 py-6">
        <div className="mb-6">
          <button
            type="button"
            onClick={() => setShowApiConfig(!showApiConfig)}
            className="flex items-center gap-2 text-sm text-slate-500 hover:text-slate-700 transition-colors"
          >
            <Icons.Settings />
            Configuration API OpenAI
            <svg
              className={`w-4 h-4 transition-transform ${showApiConfig ? 'rotate-180' : ''}`}
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
            </svg>
          </button>
          
          {showApiConfig && (
            <div className="mt-3 p-4 bg-white rounded-xl border border-slate-200">
              <label className="block text-sm font-medium text-slate-700 mb-2">
                Clé API OpenAI (optionnelle)
              </label>
              <input
                type="password"
                value={apiKey}
                onChange={(e) => onApiKeyChange(e.target.value)}
                placeholder="sk-..."
                className="w-full px-4 py-2.5 rounded-lg border border-slate-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 outline-none transition-all text-sm"
              />
              <p className="mt-2 text-xs text-slate-500">
                {apiKey ? '✓ Clé configurée - Analyse IA activée' : 'Sans clé, l\'analyse locale par mots-clés sera utilisée'}
              </p>
            </div>
          )}
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="bg-white rounded-xl border border-slate-200 p-4">
            <label className="flex items-center gap-2 text-sm font-medium text-slate-700 mb-3">
              <span className="p-1.5 bg-blue-100 rounded-lg text-blue-600">
                <Icons.MapPin />
              </span>
              Ville
            </label>
            <select
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className={`w-full px-4 py-3 rounded-lg border ${errors.city ? 'border-red-300 bg-red-50' : 'border-slate-200'} focus:border-blue-500 focus:ring-2 focus:ring-blue-200 outline-none transition-all`}
              disabled={isLoading}
            >
              <option value="">Sélectionnez une ville</option>
              {cities.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label} - Prix moyen: {MARKET_PRICES[c.value].toLocaleString('fr-FR')} €/m²
                </option>
              ))}
            </select>
            {errors.city && <p className="mt-2 text-sm text-red-500">{errors.city}</p>}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="bg-white rounded-xl border border-slate-200 p-4">
              <label className="flex items-center gap-2 text-sm font-medium text-slate-700 mb-3">
                <span className="p-1.5 bg-emerald-100 rounded-lg text-emerald-600">
                  <Icons.Euro />
                </span>
                Prix (€)
              </label>
              <input
                type="number"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                placeholder="Ex: 850"
                min="0"
                step="1"
                className={`w-full px-4 py-3 rounded-lg border ${errors.price ? 'border-red-300 bg-red-50' : 'border-slate-200'} focus:border-blue-500 focus:ring-2 focus:ring-blue-200 outline-none transition-all`}
                disabled={isLoading}
              />
              {errors.price && <p className="mt-2 text-sm text-red-500">{errors.price}</p>}
            </div>

            <div className="bg-white rounded-xl border border-slate-200 p-4">
              <label className="flex items-center gap-2 text-sm font-medium text-slate-700 mb-3">
                <span className="p-1.5 bg-purple-100 rounded-lg text-purple-600">
                  <Icons.Ruler />
                </span>
                Surface (m²)
              </label>
              <input
                type="number"
                value={surface}
                onChange={(e) => setSurface(e.target.value)}
                placeholder="Ex: 25"
                min="0"
                step="0.1"
                className={`w-full px-4 py-3 rounded-lg border ${errors.surface ? 'border-red-300 bg-red-50' : 'border-slate-200'} focus:border-blue-500 focus:ring-2 focus:ring-blue-200 outline-none transition-all`}
                disabled={isLoading}
              />
              {errors.surface && <p className="mt-2 text-sm text-red-500">{errors.surface}</p>}
            </div>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-4">
            <label className="flex items-center gap-2 text-sm font-medium text-slate-700 mb-3">
              <span className="p-1.5 bg-amber-100 rounded-lg text-amber-600">
                <Icons.FileText />
              </span>
              Texte de l'annonce
            </label>
            <textarea
              value={adText}
              onChange={(e) => setAdText(e.target.value)}
              placeholder="Copiez-collez ici le texte complet de l'annonce immobilière..."
              rows={8}
              className={`w-full px-4 py-3 rounded-lg border ${errors.adText ? 'border-red-300 bg-red-50' : 'border-slate-200'} focus:border-blue-500 focus:ring-2 focus:ring-blue-200 outline-none transition-all resize-none`}
              disabled={isLoading}
            />
            <div className="flex justify-between mt-2">
              {errors.adText && <p className="text-sm text-red-500">{errors.adText}</p>}
              <p className="text-xs text-slate-400 ml-auto">{adText.length} caractères</p>
            </div>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full py-4 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white font-semibold rounded-xl shadow-lg shadow-blue-200 transition-all flex items-center justify-center gap-3"
          >
            {isLoading ? (
              <>
                <Icons.Loader />
                Analyse en cours...
              </>
            ) : (
              <>
                <Icons.Search />
                Lancer l'analyse
              </>
            )}
          </button>
        </form>

        <div className="mt-6 p-4 bg-amber-50 rounded-xl border border-amber-100 flex items-start gap-3">
          <div className="text-amber-500 mt-0.5">
            <Icons.AlertTriangle />
          </div>
          <div className="text-sm text-amber-700">
            <p className="font-medium">Conseil de sécurité</p>
            <p className="text-amber-600 mt-1">
              Ne versez jamais d'argent avant d'avoir visité le logement et rencontré le propriétaire ou son représentant légal.
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}

// Composant Page Résultat
function ResultPage({ result, onBack, onNewScan }) {
  const priceAnalysis = {
    isSuspicious: result.priceDifferencePercent <= -30,
    isLow: result.priceDifferencePercent < -10,
    message: result.priceDifferencePercent <= -30
      ? `Prix dangereusement bas : ${Math.abs(result.priceDifferencePercent)}% sous le marché !`
      : result.priceDifferencePercent < -10
      ? `Prix attractif mais suspect : ${Math.abs(result.priceDifferencePercent)}% sous le marché`
      : result.priceDifferencePercent > 10
      ? `Prix ${result.priceDifferencePercent}% au-dessus du marché (normal)`
      : 'Prix cohérent avec le marché',
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50">
      <header className="bg-white/80 backdrop-blur-sm border-b border-slate-200 sticky top-0 z-10">
        <div className="max-w-2xl mx-auto px-4 py-4 flex items-center gap-4">
          <button
            onClick={onBack}
            className="p-2 hover:bg-slate-100 rounded-lg transition-colors text-slate-600"
          >
            <Icons.ArrowLeft />
          </button>
          <div>
            <h1 className="text-lg font-bold text-slate-800">Résultat de l'analyse</h1>
            <p className="text-xs text-slate-500">
              {result.city.charAt(0).toUpperCase() + result.city.slice(1)} • {result.price.toLocaleString('fr-FR')} € • {result.surface} m²
            </p>
          </div>
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-4 py-6 space-y-6">
        <div className="bg-white rounded-2xl shadow-lg border border-slate-200 p-6">
          <RiskGauge score={result.finalScore} riskLevel={result.riskLevel} />
        </div>

        <div className={`rounded-xl p-4 flex items-center gap-3 ${
          result.riskLevel === 'danger' ? 'bg-red-100 border border-red-200' :
          result.riskLevel === 'warning' ? 'bg-amber-100 border border-amber-200' :
          'bg-emerald-100 border border-emerald-200'
        }`}>
          {result.riskLevel === 'danger' ? (
            <div className="text-red-600"><Icons.XCircle /></div>
          ) : result.riskLevel === 'warning' ? (
            <div className="text-amber-600"><Icons.AlertTriangle /></div>
          ) : (
            <div className="text-emerald-600"><Icons.CheckCircle /></div>
          )}
          <p className={`font-medium ${
            result.riskLevel === 'danger' ? 'text-red-700' :
            result.riskLevel === 'warning' ? 'text-amber-700' :
            'text-emerald-700'
          }`}>
            {result.riskLevel === 'danger'
              ? 'Cette annonce présente de nombreux signaux d\'arnaque !'
              : result.riskLevel === 'warning'
              ? 'Cette annonce mérite une vigilance accrue.'
              : 'Cette annonce semble légitime.'}
          </p>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center gap-2">
            <span className="p-1.5 bg-blue-100 rounded-lg text-blue-600">
              <Icons.Euro />
            </span>
            <h3 className="font-semibold text-slate-800">Analyse du prix</h3>
          </div>
          <div className="p-5">
            <div className="grid grid-cols-3 gap-4 mb-4">
              <div className="text-center p-3 bg-slate-50 rounded-lg">
                <p className="text-xs text-slate-500 mb-1">Prix annoncé</p>
                <p className="text-lg font-bold text-slate-800">{result.pricePerSqm.toLocaleString('fr-FR')} €/m²</p>
              </div>
              <div className="text-center p-3 bg-slate-50 rounded-lg">
                <p className="text-xs text-slate-500 mb-1">Prix marché</p>
                <p className="text-lg font-bold text-slate-800">{result.marketPricePerSqm.toLocaleString('fr-FR')} €/m²</p>
              </div>
              <div className="text-center p-3 bg-slate-50 rounded-lg">
                <p className="text-xs text-slate-500 mb-1">Écart</p>
                <p className={`text-lg font-bold ${
                  result.priceDifferencePercent <= -30 ? 'text-red-600' :
                  result.priceDifferencePercent < -10 ? 'text-amber-600' :
                  'text-slate-800'
                }`}>
                  {result.priceDifferencePercent > 0 ? '+' : ''}{result.priceDifferencePercent}%
                </p>
              </div>
            </div>
            
            <div className={`p-3 rounded-lg ${
              priceAnalysis.isSuspicious ? 'bg-red-50 border border-red-200' :
              priceAnalysis.isLow ? 'bg-amber-50 border border-amber-200' :
              'bg-emerald-50 border border-emerald-200'
            }`}>
              <p className={`text-sm font-medium ${
                priceAnalysis.isSuspicious ? 'text-red-700' :
                priceAnalysis.isLow ? 'text-amber-700' :
                'text-emerald-700'
              }`}>
                {priceAnalysis.message}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="p-1.5 bg-purple-100 rounded-lg text-purple-600">
                <Icons.FileText />
              </span>
              <h3 className="font-semibold text-slate-800">Analyse du texte</h3>
            </div>
            <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${
              result.textScore >= 70 ? 'bg-emerald-100 text-emerald-700' :
              result.textScore >= 40 ? 'bg-amber-100 text-amber-700' :
              'bg-red-100 text-red-700'
            }`}>
              Score: {result.textScore}/100
            </span>
          </div>
          <div className="p-5">
            {result.suspiciousPhrases.length === 0 ? (
              <div className="text-center py-4">
                <div className="w-12 h-12 mx-auto mb-3 bg-emerald-100 rounded-full flex items-center justify-center text-emerald-600">
                  <Icons.CheckCircle />
                </div>
                <p className="text-emerald-700 font-medium">Aucun signal d'alerte détecté dans le texte</p>
              </div>
            ) : (
              <div className="space-y-2">
                <p className="text-sm text-slate-600 mb-3">
                  {result.suspiciousPhrases.length} signal{result.suspiciousPhrases.length > 1 ? 'x' : ''} d'alerte détecté{result.suspiciousPhrases.length > 1 ? 's' : ''} :
                </p>
                {result.suspiciousPhrases.map((phrase, index) => (
                  <div
                    key={index}
                    className="flex items-start gap-2 p-3 bg-red-50 rounded-lg border border-red-100"
                  >
                    <div className="text-red-500 mt-0.5">
                      <Icons.AlertTriangle />
                    </div>
                    <p className="text-sm text-red-700">{phrase}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center gap-2">
            <span className="p-1.5 bg-slate-100 rounded-lg text-slate-600">
              <Icons.Info />
            </span>
            <h3 className="font-semibold text-slate-800">Détail du score</h3>
          </div>
          <div className="p-5">
            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-slate-600">Score prix (40%)</span>
                <span className="font-medium text-slate-800">
                  {Math.round(calculatePriceScore(result.priceDifferencePercent) * 0.4)} / 40
                </span>
              </div>
              <div className="w-full bg-slate-100 rounded-full h-2">
                <div
                  className="bg-blue-500 h-2 rounded-full transition-all"
                  style={{ width: `${calculatePriceScore(result.priceDifferencePercent)}%` }}
                />
              </div>
              
              <div className="flex justify-between items-center mt-4">
                <span className="text-slate-600">Score texte (60%)</span>
                <span className="font-medium text-slate-800">
                  {Math.round(result.textScore * 0.6)} / 60
                </span>
              </div>
              <div className="w-full bg-slate-100 rounded-full h-2">
                <div
                  className="bg-purple-500 h-2 rounded-full transition-all"
                  style={{ width: `${result.textScore}%` }}
                />
              </div>

              <div className="pt-4 mt-4 border-t border-slate-200 flex justify-between items-center">
                <span className="font-semibold text-slate-800">Score final</span>
                <span className={`text-xl font-bold ${
                  result.finalScore >= 70 ? 'text-emerald-600' :
                  result.finalScore >= 40 ? 'text-amber-600' :
                  'text-red-600'
                }`}>
                  {result.finalScore} / 100
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-blue-50 rounded-xl border border-blue-100 p-5">
          <h4 className="font-semibold text-blue-800 mb-3">Conseils de sécurité</h4>
          <ul className="space-y-2 text-sm text-blue-700">
            <li className="flex items-start gap-2">
              <span className="text-blue-500 mt-0.5">•</span>
              Visitez toujours le logement avant de verser de l'argent
            </li>
            <li className="flex items-start gap-2">
              <span className="text-blue-500 mt-0.5">•</span>
              Vérifiez l'identité du propriétaire (pièce d'identité, titre de propriété)
            </li>
            <li className="flex items-start gap-2">
              <span className="text-blue-500 mt-0.5">•</span>
              Méfiez-vous des prix trop attractifs par rapport au marché
            </li>
            <li className="flex items-start gap-2">
              <span className="text-blue-500 mt-0.5">•</span>
              Privilégiez les paiements traçables (virement, chèque)
            </li>
            <li className="flex items-start gap-2">
              <span className="text-blue-500 mt-0.5">•</span>
              En cas de doute, contactez une association de consommateurs
            </li>
          </ul>
        </div>

        <div className="flex gap-4">
          <button
            onClick={onBack}
            className="flex-1 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium rounded-xl transition-colors flex items-center justify-center gap-2"
          >
            <Icons.Home />
            Retour à l'accueil
          </button>
          <button
            onClick={onNewScan}
            className="flex-1 py-3 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-xl transition-colors flex items-center justify-center gap-2"
          >
            <Icons.Search />
            Nouveau scan
          </button>
        </div>
      </main>
    </div>
  );
}

// Application principale
export default function SafeImmo() {
  const [view, setView] = useState('dashboard');
  const [history, setHistory] = useState([]);
  const [currentResult, setCurrentResult] = useState(null);
  const [apiKey, setApiKey] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    const savedHistory = localStorage.getItem('safeimmo_history');
    if (savedHistory) {
      try {
        setHistory(JSON.parse(savedHistory));
      } catch (e) {
        console.error('Error loading history:', e);
      }
    }

    const savedApiKey = localStorage.getItem('safeimmo_apikey');
    if (savedApiKey) {
      setApiKey(savedApiKey);
    }
  }, []);

  useEffect(() => {
    localStorage.setItem('safeimmo_history', JSON.stringify(history));
  }, [history]);

  useEffect(() => {
    if (apiKey) {
      localStorage.setItem('safeimmo_apikey', apiKey);
    }
  }, [apiKey]);

  const handleScan = useCallback(async (data) => {
    setIsLoading(true);

    try {
      const priceData = calculatePriceDifference(data.city, data.price, data.surface);
      
      let textAnalysis;
      if (apiKey && apiKey.startsWith('sk-')) {
        textAnalysis = await analyzeTextWithAI(data.adText, apiKey);
      } else {
        textAnalysis = analyzeTextLocally(data.adText);
      }

      const priceScore = calculatePriceScore(priceData.differencePercent);
      const finalScore = Math.round(priceScore * 0.4 + textAnalysis.textScore * 0.6);
      const riskLevel = getRiskLevel(finalScore);

      const result = {
        id: generateId(),
        date: new Date().toISOString(),
        city: data.city,
        price: data.price,
        surface: data.surface,
        pricePerSqm: priceData.pricePerSqm,
        marketPricePerSqm: priceData.marketPrice,
        priceDifferencePercent: priceData.differencePercent,
        textScore: textAnalysis.textScore,
        suspiciousPhrases: textAnalysis.suspiciousPhrases,
        finalScore,
        riskLevel,
        adText: data.adText,
      };

      setCurrentResult(result);
      setHistory((prev) => [result, ...prev].slice(0, 50));
      setView('result');
    } catch (error) {
      console.error('Scan error:', error);
      alert('Une erreur est survenue lors de l\'analyse. Veuillez réessayer.');
    } finally {
      setIsLoading(false);
    }
  }, [apiKey]);

  const handleViewResult = (result) => {
    setCurrentResult(result);
    setView('result');
  };

  const handleDeleteResult = (id) => {
    setHistory((prev) => prev.filter((r) => r.id !== id));
  };

  const handleClearHistory = () => {
    if (confirm('Êtes-vous sûr de vouloir supprimer tout l\'historique ?')) {
      setHistory([]);
    }
  };

  if (view === 'scan') {
    return (
      <ScanForm
        onBack={() => setView('dashboard')}
        onSubmit={handleScan}
        apiKey={apiKey}
        onApiKeyChange={setApiKey}
        isLoading={isLoading}
      />
    );
  }

  if (view === 'result' && currentResult) {
    return (
      <ResultPage
        result={currentResult}
        onBack={() => setView('dashboard')}
        onNewScan={() => setView('scan')}
      />
    );
  }

  return (
    <Dashboard
      onStartScan={() => setView('scan')}
      history={history}
      onViewResult={handleViewResult}
      onDeleteResult={handleDeleteResult}
      onClearHistory={handleClearHistory}
    />
  );
}