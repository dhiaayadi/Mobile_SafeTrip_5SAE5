/**
 * chatCopilotService.ts
 * Module 4 — Suivi en Direct & Communication
 * Copilot IA temps réel propulsé par Google Gemini (gemini-3.8-flash)
 * avec protection RGPD, cache de tokens et moteur de fallback heuristique.
 */

export interface ChatCopilotSummary {
  statusHeadline: string;
  keyPoints: string[];
  actionRequired: string;
  urgencyLevel: 'FAIBLE' | 'MOYENNE' | 'ELEVEE' | 'URGENTE';
}

export interface ChatSentimentAnalysis {
  climat: 'SEREIN' | 'ATTENTIF' | 'TENSION' | 'URGENCE';
  score: number; // 0 (très tendu) à 100 (très serein)
  label: string;
  color: string;
  icon: string;
  mediationAdvice: string;
}

export interface ChatCopilotResult {
  summary: ChatCopilotSummary;
  sentiment: ChatSentimentAnalysis;
  smartReplies: string[];
  modelUsed: string;
  latencyMs: number;
}

// ── Clé API Gemini (Google AI Studio) & Endpoint ─────────────────────────────
const GEMINI_API_KEY = "AQ.Ab8RN6JyoKmOhzGHisdFr9Z6VNiAAHiyS2xKChtfb29iCUC36w";
const GEMINI_MODEL = "gemini-3.8-flash";
const GEMINI_ENDPOINT = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${GEMINI_API_KEY}`;

// ── Cache mémoire pour optimiser la consommation de tokens et la latence ───
const cache = new Map<string, { data: ChatCopilotResult; expiresAt: number }>();
const CACHE_TTL_MS = 60 * 1000; // 1 minute de validité

/**
 * RGPD / Privacy : Masque les données sensibles avant l'envoi au LLM
 */
function sanitizeConversation(text: string): string {
  return text
    .replace(/[\w\.-]+@[\w\.-]+\.\w+/g, '[EMAIL]')
    .replace(/(?:\+?\d{1,3}[- ]?)?\(?\d{2,4}\)?[- ]?\d{2,4}[- ]?\d{2,4}/g, '[TEL]')
    .trim();
}

/**
 * Moteur Heuristique Local (Fallback robuste en cas de coupure API)
 */
function localFallbackAnalysis(
  rawMessages: Array<{ senderName?: string; senderRole?: string; content: string }>,
  userRole: 'client' | 'prestataire'
): ChatCopilotResult {
  const lastMsg = rawMessages[rawMessages.length - 1]?.content.toLowerCase() || "";
  const fullText = rawMessages.map(m => m.content).join(" ").toLowerCase();

  // 1. Analyse de sentiment / tension
  const urgentWords = ["urgent", "vite", "catastrophe", "fuite", "inondation", "panne", "danger", "bloqué"];
  const tensionWords = ["retard", "attends", "longtemps", "énervé", "remboursement", "inadmissible", "déçu", "problème"];
  const positiveWords = ["merci", "parfait", "super", "bien reçu", "arrive", "d'accord", "ok", "superbe"];

  const hasUrgent = urgentWords.some(w => fullText.includes(w));
  const hasTension = tensionWords.some(w => fullText.includes(w));
  const hasPositive = positiveWords.some(w => fullText.includes(w));

  let sentiment: ChatSentimentAnalysis;
  if (hasUrgent) {
    sentiment = {
      climat: 'URGENCE',
      score: 30,
      label: 'Situation urgente signalée',
      color: '#EF4444',
      icon: '🚨',
      mediationAdvice: 'Le client exprime une urgence technique. Informez-le de votre heure d\'arrivée exacte pour le rassurer.',
    };
  } else if (hasTension) {
    sentiment = {
      climat: 'TENSION',
      score: 45,
      label: 'Légère impatience détectée',
      color: '#F59E0B',
      icon: '⚠️',
      mediationAdvice: 'Restez poli et factuel. Confirmez que vous prenez en charge le dossier rapidement.',
    };
  } else if (hasPositive) {
    sentiment = {
      climat: 'SEREIN',
      score: 90,
      label: 'Échange constructif et serein',
      color: '#10B981',
      icon: '✅',
      mediationAdvice: 'Communication fluide. Continuez à tenir l\'autre partie informée.',
    };
  } else {
    sentiment = {
      climat: 'ATTENTIF',
      score: 75,
      label: 'Échange professionnel neutre',
      color: '#3B82F6',
      icon: 'ℹ️',
      mediationAdvice: 'Clarifiez les derniers détails pratiques (code d\'entrée, stationnement, etc.).',
    };
  }

  // 2. Suggestions de réponses rapides contextualisées
  let smartReplies: string[] = [];
  if (userRole === 'prestataire') {
    if (lastMsg.includes("quand") || lastMsg.includes("heure") || lastMsg.includes("arrivez")) {
      smartReplies = [
        "J'arrive dans environ 10 minutes 🚗",
        "Je suis en route, circulation normale !",
        "Je suis déjà garé devant chez vous 📍",
      ];
    } else if (lastMsg.includes("code") || lastMsg.includes("porte") || lastMsg.includes("étage")) {
      smartReplies = [
        "Bien noté pour le code, merci !",
        "Je sonne dès que je suis devant l'interphone.",
        "C'est bien au 2ème étage à droite ?",
      ];
    } else {
      smartReplies = [
        "Bien reçu, je m'en occupe tout de suite 👍",
        "Pouvez-vous me donner le code d'entrée s'il vous plaît ?",
        "Je suis en route vers votre domicile 🚗",
      ];
    }
  } else {
    if (lastMsg.includes("route") || lastMsg.includes("arrive")) {
      smartReplies = [
        "Parfait, je vous attends à l'appartement !",
        "Le code de la porte est : 4521B 🔑",
        "Sonnez au nom 'Client' à l'interphone.",
      ];
    } else if (lastMsg.includes("retard") || lastMsg.includes("bouchon")) {
      smartReplies = [
        "Pas de problème, prévenez-moi quand vous êtes là.",
        "D'accord, prenez votre temps !",
        "Merci d'avoir prévenu 👍",
      ];
    } else {
      smartReplies = [
        "Bonjour, tout est prêt pour votre venue.",
        "Voici le code d'entrée : 2849A",
        "Merci beaucoup pour votre rapidité !",
      ];
    }
  }

  // 3. Résumé Express
  const summary: ChatCopilotSummary = {
    statusHeadline: `Échange en cours (${rawMessages.length} messages échangés)`,
    keyPoints: [
      rawMessages[0] ? `Demande initiale : "${rawMessages[0].content.slice(0, 60)}..."` : "Début de la prise de contact",
      lastMsg ? `Dernier message : "${rawMessages[rawMessages.length - 1].content.slice(0, 70)}"` : "Aucun détail complémentaire",
      sentiment.label,
    ],
    actionRequired: userRole === 'prestataire' ? 'Confirmer l\'heure d\'arrivée et l\'accès' : 'Attendre l\'arrivée de l\'artisan',
    urgencyLevel: hasUrgent ? 'URGENTE' : hasTension ? 'ELEVEE' : 'FAIBLE',
  };

  return {
    summary,
    sentiment,
    smartReplies,
    modelUsed: 'HomeCare Smart NLP Fallback (Local Engine)',
    latencyMs: 12,
  };
}

export interface AnalyzeChatOptions {
  messages: Array<{ senderName?: string; senderRole?: string; content: string }>;
  userRole?: 'client' | 'prestataire' | 'CLIENT' | 'PRESTATAIRE';
  userName?: string;
  counterpartName?: string;
  serviceCategory?: string;
  address?: string;
  interventionId?: number | string;
  forceRefresh?: boolean;
}

/**
 * Analyse complète Copilot par Google Gemini (gemini-3.8-flash)
 */
export async function analyzeChatWithGemini(
  optionsOrMessages: AnalyzeChatOptions | Array<{ senderName?: string; senderRole?: string; content: string }>,
  userRoleArg?: 'client' | 'prestataire' | 'CLIENT' | 'PRESTATAIRE',
  interventionContext?: { serviceCategory?: string; clientName?: string; address?: string }
): Promise<ChatCopilotResult> {
  const startTime = Date.now();

  let messages: Array<{ senderName?: string; senderRole?: string; content: string }> = [];
  let userRole: 'client' | 'prestataire' = 'client';
  let serviceCat = interventionContext?.serviceCategory;
  let clientAddr = interventionContext?.address;
  let forceRefresh = false;

  if (optionsOrMessages && !Array.isArray(optionsOrMessages) && typeof optionsOrMessages === 'object' && 'messages' in optionsOrMessages) {
    const opts = optionsOrMessages as AnalyzeChatOptions;
    messages = opts.messages || [];
    userRole = String(opts.userRole || 'client').toLowerCase() === 'prestataire' ? 'prestataire' : 'client';
    serviceCat = opts.serviceCategory || serviceCat;
    clientAddr = opts.address || clientAddr;
    forceRefresh = !!opts.forceRefresh;
  } else if (Array.isArray(optionsOrMessages)) {
    messages = optionsOrMessages;
    userRole = String(userRoleArg || 'client').toLowerCase() === 'prestataire' ? 'prestataire' : 'client';
  }

  // Si pas de message, fournir un état initial propre
  if (!messages || messages.length === 0) {
    return {
      summary: {
        statusHeadline: 'Nouvelle conversation',
        keyPoints: ['Aucun message échangé pour le moment.'],
        actionRequired: userRole === 'client' ? 'Envoyez un message pour guider l\'artisan' : 'Saluez le client et précisez votre heure d\'arrivée',
        urgencyLevel: 'FAIBLE',
      },
      sentiment: {
        climat: 'SEREIN',
        score: 100,
        label: 'Conversation prête',
        color: '#10B981',
        icon: '💬',
        mediationAdvice: 'Envoyez les consignes d\'accès (étage, digicode, parking) dès le premier message.',
      },
      smartReplies: userRole === 'prestataire'
        ? ["Bonjour ! Je prends la route vers votre domicile 🚗", "Bonjour, avez-vous des consignes particulières pour l'accès ?"]
        : ["Bonjour, je serai chez moi à l'heure convenue !", "Le code de l'immeuble est : 1234"],
      modelUsed: 'Système initial',
      latencyMs: 1,
    };
  }

  // Vérification du cache pour optimiser les tokens
  const conversationFingerprint = messages.map(m => `${m.senderRole}:${m.content}`).join('|');
  const cacheKey = `${conversationFingerprint}__${userRole}`;
  if (!forceRefresh) {
    const cached = cache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) {
      return cached.data;
    }
  }

  // Formater la conversation pour le prompt
  const conversationFormatted = messages.map(m => {
    const roleTag = m.senderRole === 'client' ? '[CLIENT]' : '[PRESTATAIRE]';
    return `${roleTag} ${m.senderName}: ${sanitizeConversation(m.content)}`;
  }).join('\n');

  const systemPrompt = `Tu es l'assistant IA Copilot intégré à la messagerie temps réel de HomeCare (services et dépannage à domicile).
Contexte de la mission :
- Prestation : ${interventionContext?.serviceCategory || 'Dépannage à domicile'}
- Adresse : ${interventionContext?.address || 'Non spécifiée'}
- Rôle de l'utilisateur qui consulte le Copilot : ${userRole.toUpperCase()}

Analyse la conversation ci-dessous et retourne UNIQUEMENT un objet JSON valide respectant scrupuleusement ce schéma :
{
  "summary": {
    "statusHeadline": "Court titre de synthèse (ex: Prestataire en route vers la Marsa)",
    "keyPoints": ["Point clé 1 (ex: Problème de fuite sous évier)", "Point clé 2 (ex: Digicode transmis: 4521B)", "Point clé 3"],
    "actionRequired": "La prochaine action concrète recommandée pour ${userRole}",
    "urgencyLevel": "FAIBLE" | "MOYENNE" | "ELEVEE" | "URGENTE"
  },
  "sentiment": {
    "climat": "SEREIN" | "ATTENTIF" | "TENSION" | "URGENCE",
    "score": nombre entier de 0 (conflit/danger) à 100 (parfaite entente),
    "label": "Libellé court du climat relationnel (ex: Échange courtois, Impatience détectée)",
    "mediationAdvice": "Court conseil de communication bienveillant pour ${userRole}"
  },
  "smartReplies": [
    "Suggestion de réponse rapide 1 courte et naturelle (avec emoji si opportun)",
    "Suggestion de réponse rapide 2",
    "Suggestion de réponse rapide 3"
  ]
}

Conversation :
${conversationFormatted}`;

  try {
    const payload = {
      contents: [
        {
          parts: [{ text: systemPrompt }]
        }
      ],
      generationConfig: {
        responseMimeType: "application/json",
        temperature: 0.3, // Température basse pour une analyse stable et rapide
      }
    };

    const response = await fetch(GEMINI_ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      console.warn(`[Gemini API Copilot] HTTP ${response.status}, bascule sur le moteur NLP local.`);
      return localFallbackAnalysis(messages, userRole);
    }

    const data = await response.json();
    const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawText) {
      return localFallbackAnalysis(messages, userRole);
    }

    const parsed = JSON.parse(rawText);

    // Déterminer la couleur et l'icône selon le climat renvoyé
    const climat = parsed.sentiment?.climat || 'SEREIN';
    const colorMap: Record<string, string> = {
      SEREIN: '#10B981',
      ATTENTIF: '#3B82F6',
      TENSION: '#F59E0B',
      URGENCE: '#EF4444',
    };
    const iconMap: Record<string, string> = {
      SEREIN: '✅',
      ATTENTIF: 'ℹ️',
      TENSION: '⚠️',
      URGENCE: '🚨',
    };

    const result: ChatCopilotResult = {
      summary: {
        statusHeadline: parsed.summary?.statusHeadline || 'Point sur la mission',
        keyPoints: Array.isArray(parsed.summary?.keyPoints) ? parsed.summary.keyPoints : ['Échange d\'informations en cours'],
        actionRequired: parsed.summary?.actionRequired || 'Continuer l\'échange',
        urgencyLevel: parsed.summary?.urgencyLevel || 'FAIBLE',
      },
      sentiment: {
        climat,
        score: typeof parsed.sentiment?.score === 'number' ? parsed.sentiment.score : 80,
        label: parsed.sentiment?.label || 'Climat d\'échange normal',
        color: colorMap[climat] || '#10B981',
        icon: iconMap[climat] || '💬',
        mediationAdvice: parsed.sentiment?.mediationAdvice || 'Maintenez une communication transparente.',
      },
      smartReplies: Array.isArray(parsed.smartReplies) && parsed.smartReplies.length > 0
        ? parsed.smartReplies.slice(0, 3)
        : ["D'accord, bien noté !", "Je suis en route 🚗", "Merci pour les précisions !"],
      modelUsed: `Google Gemini 3.8 Flash (${GEMINI_MODEL})`,
      latencyMs: Date.now() - startTime,
    };

    // Mise en cache
    cache.set(cacheKey, { data: result, expiresAt: Date.now() + CACHE_TTL_MS });

    return result;
  } catch (err) {
    console.warn('[Gemini Copilot Error] Exception:', err);
    return localFallbackAnalysis(messages, userRole);
  }
}
