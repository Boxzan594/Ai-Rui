export const ToolsCall = [
    {
        type: "function",
        function: {
            name: "get_time",
            description: "Get current time",
            parameters: {
                type: "object",
                properties: {}
            }
        }
    },
    {
        type: "function",
        function: {
            name: "get_weather",
            description: "Get current weather for a city",
            parameters: {
                type: "object",
                properties: {
                    city: {
                        type: "string",
                        description: "City name in English (e.g. Bangkok, Tokyo, London)"
                    }
                },
                required: ["city"]
            }
        }
    }
];

const WEATHER_CODES = {
    0: "Clear sky",
    1: "Mainly clear",
    2: "Partly cloudy",
    3: "Overcast",
    45: "Fog",
    48: "Depositing rime fog",
    51: "Light drizzle",
    53: "Moderate drizzle",
    55: "Dense drizzle",
    61: "Slight rain",
    63: "Moderate rain",
    65: "Heavy rain",
    71: "Slight snow",
    73: "Moderate snow",
    75: "Heavy snow",
    80: "Slight rain showers",
    81: "Moderate rain showers",
    82: "Violent rain showers",
    95: "Thunderstorm",
    96: "Thunderstorm with slight hail",
    99: "Thunderstorm with heavy hail"
};

export const toolHandlers = {
    get_time: async () => {
        const now = new Date();
        return now.toISOString();
    },

    get_weather: async ({ city }) => {
        if (!city || typeof city !== "string") {
            return { error: "City name is required" };
        }

        const geoRes = await fetch(
            `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city.trim())}&count=1&format=json`
        );
        if (!geoRes.ok) {
            return { error: `Geocoding failed (${geoRes.status})` };
        }
        const geoData = await geoRes.json();
        const place = geoData.results?.[0];
        if (!place) {
            return { error: `City not found: ${city}` };
        }

        const weatherRes = await fetch(
            `https://api.open-meteo.com/v1/forecast?latitude=${place.latitude}&longitude=${place.longitude}&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m&timezone=auto`
        );
        if (!weatherRes.ok) {
            return { error: `Weather fetch failed (${weatherRes.status})` };
        }
        const weatherData = await weatherRes.json();
        const current = weatherData.current;

        return {
            location: `${place.name}${place.country ? `, ${place.country}` : ""}`,
            temperature_c: current.temperature_2m,
            feels_like_c: current.apparent_temperature,
            humidity_percent: current.relative_humidity_2m,
            wind_speed_kmh: current.wind_speed_10m,
            condition: WEATHER_CODES[current.weather_code] ?? `Code ${current.weather_code}`
        };
    }
};