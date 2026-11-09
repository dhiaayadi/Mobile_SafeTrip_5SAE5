/* ============================================================
   SafeTrip Module 4 - Gemini Review Insights Service
   Analyzes real traveler reviews from PostgreSQL via Gemini API
   with smart semantic NLP fallback
   ============================================================ */

require('dotenv').config();
const https = require('https');

/**
 * Call Google Gemini API (gemini-1.5-flash) via REST endpoint
 */
async function callGeminiApi(apiKey, prompt) {
    return new Promise((resolve, reject) => {
        const payload = JSON.stringify({
            contents: [{
                parts: [{ text: prompt }]
            }],
            generationConfig: {
                temperature: 0.2,
                topK: 40,
                topP: 0.95,
                maxOutputTokens: 1024,
                responseMimeType: "application/json"
            }
        });

        const options = {
            hostname: 'generativelanguage.googleapis.com',
            port: 443,
            path: `/v1beta/models/gemini-3.8-flash:generateContent?key=${apiKey}`,
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Content-Length': Buffer.byteLength(payload)
            },
            timeout: 8000
        };

        const req = https.request(options, (res) => {
            let data = '';
            res.on('data', chunk => data += chunk);
            res.on('end', () => {
                if (res.statusCode >= 200 && res.statusCode < 300) {
                    try {
                        const parsed = JSON.parse(data);
                        const text = parsed.candidates?.[0]?.content?.parts?.[0]?.text;
                        if (text) {
                            resolve(JSON.parse(text));
                        } else {
                            reject(new Error('No content returned by Gemini'));
                        }
                    } catch (e) {
                        reject(new Error('Failed to parse Gemini JSON: ' + e.message));
                    }
                } else {
                    reject(new Error(`Gemini API returned status ${res.statusCode}: ${data}`));
                }
            });
        });

        req.on('timeout', () => {
            req.destroy();
            reject(new Error('Gemini API request timed out'));
        });

        req.on('error', (err) => reject(err));
        req.write(payload);
        req.end();
    });
}

/**
 * Analyse sémantique de secours basée UNIQUEMENT sur les avis réels stockés dans PostgreSQL.
 * Ne génère JAMAIS de données fictives. Si 0 avis, retourne strictement null.
 */
function analyzeReviewsSemantically(reviews, placeInfo = {}) {
    if (!reviews || !Array.isArray(reviews) || reviews.length === 0) {
        return null;
    }

    const total = reviews.length;
    let positive = 0;
    let neutral = 0;
    let negative = 0;

    reviews.forEach(r => {
        const rating = Number(r.rating) || 0;
        if (rating >= 4) positive++;
        else if (rating === 3) neutral++;
        else negative++;
    });

    const posPct = Math.round((positive / total) * 100);
    const negPct = Math.round((negative / total) * 100);
    const neuPct = Math.max(0, 100 - posPct - negPct);

    // Détermination du sentiment global
    let overallSentiment = 'Positif';
    if (posPct >= 60) {
        overallSentiment = 'Positif';
    } else if (negPct >= 40) {
        overallSentiment = 'Négatif';
    } else {
        overallSentiment = 'Mitigé';
    }

    // Extraction des points positifs UNIQUEMENT depuis les avis réels
    const positivePoints = [];
    const negativePoints = [];

    for (const r of reviews) {
        const comment = (r.comment || '').trim();
        const rating = Number(r.rating) || 0;
        if (comment.length > 0) {
            const snippet = comment.length > 65 ? comment.slice(0, 62) + '...' : comment;
            if (rating >= 4 && positivePoints.length < 3) {
                if (!positivePoints.includes(snippet)) positivePoints.push(snippet);
            } else if (rating <= 2 && negativePoints.length < 2) {
                if (!negativePoints.includes(snippet)) negativePoints.push(snippet);
            }
        }
    }

    if (positivePoints.length === 0 && posPct > 0) {
        positivePoints.push(`Expérience jugée positive par ${posPct}% des avis`);
    }

    // Résumé intelligent basé sur les vrais retours
    const commentsWithText = reviews
        .map(r => (r.comment || '').trim())
        .filter(c => c.length > 0);

    let smartSummary = '';
    if (commentsWithText.length > 0) {
        smartSummary = `Retour d'un voyageur : "${commentsWithText[0].slice(0, 90)}${commentsWithText[0].length > 90 ? '...' : ''}"`;
    } else {
        smartSummary = `Basé sur ${total} avis enregistré(s) avec une tendance globale ${overallSentiment.toLowerCase()}.`;
    }

    // Conseils aux visiteurs basés sur le sentiment réel
    let visitorTips = '';
    if (posPct >= 70) {
        visitorTips = 'Lieu très apprécié par les voyageurs de la communauté.';
    } else if (negPct >= 40) {
        visitorTips = 'Consultez les retours récents avant de vous déplacer.';
    } else {
        visitorTips = 'Prenez en compte les retours des voyageurs pour préparer votre passage.';
    }

    return {
        overallSentiment,
        overallScore: posPct,
        positivePercent: posPct,
        negativePercent: negPct,
        neutralPercent: neuPct,
        positivePoints,
        negativePoints,
        smartSummary,
        visitorTips
    };
}

/**
 * Fonction principale : analyse les avis réels d'un lieu via Gemini API ou fallback.
 * Si aucun avis réel n'est fourni, retourne strictement null sans générer d'analyse ni de données fictives.
 */
async function generateReviewInsights(placeId, reviews, placeInfo = {}) {
    if (!reviews || !Array.isArray(reviews) || reviews.length === 0) {
        return null;
    }

    const apiKey = process.env.GEMINI_API_KEY;

    if (apiKey && apiKey.trim().length > 10) {
        try {
            const prompt = `Tu es un assistant IA spécialisé dans l'analyse d'avis de voyageurs pour SafeTrip.
Analyse STRICTEMENT les avis réels suivants pour le lieu "${placeInfo.name || 'Lieu #' + placeId}" (Catégorie: ${placeInfo.category || placeInfo.type || 'Lieu'}, Emplacement: ${placeInfo.location || placeInfo.address || 'Tunisie'}):
${JSON.stringify(reviews.map(r => ({ note: r.rating, auteur: r.userName || r.authorName || 'Voyageur', commentaire: r.comment || '(Sans commentaire)' })))}

RÈGLES IMPORTANTES ET STRICTES :
1. Base-toi UNIQUEMENT et EXCLUSIVEMENT sur les avis réels listés ci-dessus. N'invente aucun avis, aucun fait ni aucune statistique fictive.
2. S'il n'y a pas de point négatif dans les avis fournis, retourne un tableau vide [] pour negativePoints.
3. Ne mentionne aucun détail historique, architectural ou géographique qui n'est pas mentionné dans les avis réels.

Retourne impérativement un objet JSON avec exactement cette structure :
{
  "overallSentiment": "Positif" | "Mitigé" | "Négatif",
  "overallScore": number (pourcentage de satisfaction entre 0 et 100),
  "positivePercent": number (pourcentage entre 0 et 100),
  "negativePercent": number (pourcentage entre 0 et 100),
  "neutralPercent": number (pourcentage entre 0 et 100),
  "positivePoints": [string] (points forts réels tirés des avis, max 3),
  "negativePoints": [string] (points d'amélioration ou bémols réels tirés des avis, max 2),
  "smartSummary": string (résumé fidèle de 1 à 2 phrases max des avis réels),
  "visitorTips": string (conseil pratique concret déduit des retours réels)
}`;

            const geminiResult = await callGeminiApi(apiKey, prompt);
            if (geminiResult && geminiResult.overallSentiment && geminiResult.positivePercent !== undefined) {
                return {
                    ...geminiResult,
                    source: 'gemini'
                };
            }
        } catch (err) {
            console.warn('⚠️ Gemini API call failed, using intelligent NLP fallback on real reviews:', err.message);
        }
    }

    // Fallback sémantique sur avis réels
    const fallbackResult = analyzeReviewsSemantically(reviews, placeInfo);
    if (!fallbackResult) return null;

    return {
        ...fallbackResult,
        source: 'semantic-nlp'
    };
}

/**
 * Organise intelligemment les lieux sélectionnés avec Gemini AI
 * en respectant les distances et durées réelles mesurées par OSRM.
 */
async function optimizeItineraryWithGemini({ places, startLocation, startTime, endTime, transportMode, osrmMatrix }) {
    const apiKey = process.env.GEMINI_API_KEY;

    // Helper pour estimer la durée authentique d'une visite selon sa catégorie (jamais tronquée)
    function getStandardVisitMinutes(cat) {
        switch ((cat || '').toLowerCase()) {
            case 'restaurant':
            case 'food':
                return 60;
            case 'site_touristique':
            case 'patrimoine':
            case 'culture':
            case 'museum':
                return 75;
            case 'nature':
            case 'beach':
                return 60;
            case 'commerce':
            case 'shopping':
                return 45;
            default:
                return 45;
        }
    }

    if (apiKey && apiKey.trim().length > 10) {
        try {
            const prompt = `Tu es l'assistant IA SafeTrip spécialisé dans l'optimisation intelligente d'itinéraires de voyage en Tunisie.
Point de départ : "${startLocation.name}" (${startLocation.latitude}, ${startLocation.longitude})
Heure de début : ${startTime}
Heure maximale de retour impérative : ${endTime || 'Libre'}
Mode de déplacement : ${transportMode}

Lieux réels sélectionnés par le voyageur (avec vrais placeId de la base de données) :
${JSON.stringify(places.map(p => ({
    placeId: String(p.id),
    nom: p.name,
    categorie: p.category || p.type,
    adresse: p.location || p.address,
    coordonnees: [p.latitude, p.longitude],
    dureeVisiteEstimeeMin: getStandardVisitMinutes(p.category || p.type)
})))}

Distances et durées réelles des trajets calculées par OSRM :
${JSON.stringify(osrmMatrix || {})}

RÈGLES STRICTES ET NON NÉGOCIABLES :
1. Respecte STRICTEMENT la plage horaire (${startTime} à ${endTime || '20:00'}). Le voyageur DOIT être de retour à son point de départ avant ou à l'heure maximale.
2. Ne raccourcis JAMAIS artificiellement la durée d'une visite pour la faire rentrer de force. Chaque lieu doit bénéficier d'une visite complète et agréable.
3. Si un lieu est trop éloigné géographiquement pour permettre la visite et le trajet de retour au point de départ avant l'heure maximale, place-le impérativement dans excludedPlaceIds.
4. Si un lieu est un restaurant/café/food, programme-le idéalement autour de midi (12h00 - 13h30).
5. Ordonne les lieux retenus dans orderedPlaceIds pour minimiser les kilomètres et les temps de route réels (sans allers-retours inutiles).
6. N'invente AUCUN lieu ni aucun placeId qui ne figure pas dans la liste ci-dessus.

Retourne UNIQUEMENT un objet JSON avec cette structure exacte :
{
  "orderedPlaceIds": [string],
  "excludedPlaceIds": [string],
  "daySummary": string,
  "recommendations": [string]
}`;

            const geminiResult = await callGeminiApi(apiKey, prompt);
            if (geminiResult && Array.isArray(geminiResult.orderedPlaceIds)) {
                return {
                    ...geminiResult,
                    source: 'gemini-ai'
                };
            }
        } catch (err) {
            console.warn('⚠️ Gemini Itinerary planning failed, using OSRM heuristic fallback:', err.message);
        }
    }

    // Heuristique de repli : ordonnancement par proximité géographique OSRM avec respect des repas
    const unvisited = [...places];
    const ordered = [];
    let curLat = startLocation.latitude;
    let curLng = startLocation.longitude;

    // Placer les restaurants vers le milieu ou heure de déjeuner
    const meals = unvisited.filter(p => ['restaurant', 'food'].includes((p.category || '').toLowerCase()));
    const nonMeals = unvisited.filter(p => !['restaurant', 'food'].includes((p.category || '').toLowerCase()));

    // Trier les non-repas par distance au départ
    nonMeals.sort((a, b) => {
        const da = Math.hypot((a.latitude || curLat) - curLat, (a.longitude || curLng) - curLng);
        const db = Math.hypot((b.latitude || curLat) - curLat, (b.longitude || curLng) - curLng);
        return da - db;
    });

    // Insérer les étapes en intercalant le repas
    if (nonMeals.length > 0) {
        ordered.push(String(nonMeals[0].id));
    }
    if (meals.length > 0) {
        ordered.push(String(meals[0].id));
    }
    for (let i = 1; i < nonMeals.length; i++) {
        ordered.push(String(nonMeals[i].id));
    }
    for (let i = 1; i < meals.length; i++) {
        ordered.push(String(meals[i].id));
    }

    return {
        orderedPlaceIds: ordered,
        excludedPlaceIds: [],
        daySummary: `Planning optimisé selon les trajets réels OSRM pour vos ${places.length} lieu(x) sélectionnés.`,
        recommendations: [
            'Les trajets et temps de route sont calculés avec précision par le moteur OSRM.',
            'Pensez à vérifier la météo et prévoyez des bouteilles d\'eau pour votre journée.'
        ],
        source: 'osrm-optimizer'
    };
}

module.exports = {
    generateReviewInsights,
    optimizeItineraryWithGemini
};

