/* ============================================================
   SafeTrip Module 4 - OSRM Routing Service
   Calcul des distances, durées réelles et géométries routières
   ============================================================ */

const http = require('http');

/**
 * Calcule la distance Haversine en km (secours)
 */
function calculateHaversineKm(lat1, lon1, lat2, lon2) {
    if (lat1 === null || lon1 === null || lat2 === null || lon2 === null ||
        isNaN(lat1) || isNaN(lon1) || isNaN(lat2) || isNaN(lon2)) {
        return 3.0;
    }
    const R = 6371;
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
              Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
              Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return Math.round(R * c * 10) / 10;
}

/**
 * Estimation de la durée en minutes (secours si OSRM inaccessible)
 */
function estimateTravelMinutes(distKm, mode = 'car') {
    if (distKm <= 0.05) return 0;
    switch ((mode || 'car').toLowerCase()) {
        case 'walk':
            return Math.max(5, Math.round((distKm / 4.5) * 60));
        case 'transit':
            return Math.max(10, Math.round((distKm / 20.0) * 60) + 5);
        case 'car':
        default:
            return Math.max(4, Math.round((distKm / 35.0) * 60) + 3);
    }
}

/**
 * Calcule un itinéraire routier multi-étapes via l'API réelle OSRM (Open Source Routing Machine).
 * Retourne les distances, durées précises par segment et la géométrie GeoJSON (tracé routier).
 * @param {Array<{latitude: number, longitude: number}>} points
 * @param {string} transportMode 'car' | 'walk' | 'transit'
 */
async function calculateOsrmRoute(points, transportMode = 'car') {
    if (!points || !Array.isArray(points) || points.length < 2) {
        return null;
    }

    // Filtrer et valider les coordonnées
    const validPoints = points.filter(p =>
        p && typeof p.latitude === 'number' && typeof p.longitude === 'number' &&
        !isNaN(p.latitude) && !isNaN(p.longitude)
    );

    if (validPoints.length < 2) return null;

    const coordsStr = validPoints.map(p => `${p.longitude},${p.latitude}`).join(';');
    const url = `http://router.project-osrm.org/route/v1/driving/${coordsStr}?overview=full&geometries=geojson`;

    return new Promise((resolve) => {
        const req = http.get(url, {
            headers: {
                'User-Agent': 'SafeTrip-Mobile-App/2.0 (Contact: fatma@safetrip.tn)'
            },
            timeout: 10000
        }, (res) => {
            let data = '';
            res.on('data', chunk => data += chunk);
            res.on('end', () => {
                if (res.statusCode === 200) {
                    try {
                        const parsed = JSON.parse(data);
                        if (parsed.code === 'Ok' && parsed.routes && parsed.routes.length > 0) {
                            const route = parsed.routes[0];
                            const isWalking = (transportMode || '').toLowerCase() === 'walk';

                            const legs = (route.legs || []).map(leg => {
                                const distKm = Math.round((leg.distance / 1000) * 10) / 10;
                                let durationMins = Math.max(1, Math.round(leg.duration / 60));
                                if (isWalking) {
                                    durationMins = Math.max(5, Math.round((distKm / 4.5) * 60));
                                }
                                return {
                                    distanceKm: distKm,
                                    durationMinutes: durationMins
                                };
                            });

                            let totalTravelTime = legs.reduce((acc, l) => acc + l.durationMinutes, 0);
                            const totalDistance = Math.round((route.distance / 1000) * 10) / 10;

                            // Conversion des coordonnées GeoJSON [lng, lat] en [lat, lng] pour flutter_map
                            const polyline = (route.geometry?.coordinates || []).map(c => [c[1], c[0]]);

                            return resolve({
                                source: 'osrm-api',
                                totalDistanceKm: totalDistance,
                                totalTravelMinutes: totalTravelTime,
                                legs,
                                polyline
                            });
                        }
                    } catch (_) {}
                }
                resolve(null);
            });
        });

        req.on('error', () => resolve(null));
        req.on('timeout', () => {
            req.destroy();
            resolve(null);
        });
    });
}

/**
 * Calcule une matrice de distances/durées OSRM entre chaque paire de points
 */
async function calculateOsrmMatrix(points) {
    if (!points || points.length < 2) return null;
    const coordsStr = points.map(p => `${p.longitude},${p.latitude}`).join(';');
    const url = `http://router.project-osrm.org/table/v1/driving/${coordsStr}?annotations=distance,duration`;

    return new Promise((resolve) => {
        const req = http.get(url, {
            headers: {
                'User-Agent': 'SafeTrip-Mobile-App/2.0 (Contact: fatma@safetrip.tn)'
            },
            timeout: 10000
        }, (res) => {
            let data = '';
            res.on('data', chunk => data += chunk);
            res.on('end', () => {
                if (res.statusCode === 200) {
                    try {
                        const parsed = JSON.parse(data);
                        if (parsed.code === 'Ok') {
                            return resolve({
                                durations: parsed.durations || [],
                                distances: parsed.distances || []
                            });
                        }
                    } catch (_) {}
                }
                resolve(null);
            });
        });

        req.on('error', () => resolve(null));
        req.on('timeout', () => {
            req.destroy();
            resolve(null);
        });
    });
}

module.exports = {
    calculateOsrmRoute,
    calculateOsrmMatrix,
    calculateHaversineKm,
    estimateTravelMinutes
};

