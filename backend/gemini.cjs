class ApiError extends Error {
    constructor(status, message) {
        super(message);
        this.status = status;
    }
}

async function generateText(parts, generationConfig = {}) {
    const key = process.env.GOOGLE_GEMINI_API_KEY?.trim();
    if (!key) throw new ApiError(503, 'The AI service is missing its server configuration.');

    const model = process.env.GEMINI_MODEL?.trim() || 'gemini-3.5-flash-lite';
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
    const signal = AbortSignal.timeout(25000);
    let response;
    let result;
    try {
        response = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
            body: JSON.stringify({
                contents: [{ role: 'user', parts }],
                generationConfig: { maxOutputTokens: 2048, ...generationConfig },
            }),
            signal,
            redirect: 'error',
        });
        if (response.ok) result = await response.json();
    } catch (error) {
        if (signal.aborted) throw new ApiError(504, 'The AI service timed out. Please try again.');
        console.error('Gemini request failed', error.cause?.code ?? error.name);
        throw new ApiError(502, 'The AI service could not be reached. Please try again.');
    }

    if (!response.ok) {
        console.error('Gemini returned HTTP', response.status, 'for model', model);
        if (response.status === 429) throw new ApiError(429, 'The AI service has reached its request limit. Try again later.');
        if ([401, 403, 404].includes(response.status)) {
            throw new ApiError(503, 'The AI service is unavailable. Check the server API key and model settings.');
        }
        throw new ApiError(502, 'The AI service returned an error. Please try again.');
    }

    const candidate = result?.candidates?.[0];
    if (result?.promptFeedback?.blockReason || candidate?.finishReason === 'SAFETY') {
        throw new ApiError(422, 'The AI service couldn’t process this input. Try a different photo or wording.');
    }
    const text = candidate?.content?.parts?.filter(part => !part.thought && typeof part.text === 'string')
        .map(part => part.text).join('').trim();
    if (!text || candidate.finishReason === 'MAX_TOKENS') {
        throw new ApiError(502, 'The AI service returned an incomplete answer. Please try again.');
    }
    return text;
}

async function generateJson(parts, stringFields, numberFields) {
    const responseJsonSchema = {
        type: 'object',
        properties: Object.fromEntries([
            ...stringFields.map(field => [field, { type: 'string' }]),
            ...numberFields.map(field => [field, { type: 'number', minimum: 0 }]),
        ]),
        required: [...stringFields, ...numberFields],
    };
    const text = await generateText(parts, { responseMimeType: 'application/json', responseJsonSchema });
    try {
        const data = JSON.parse(text);
        if (stringFields.every(field => typeof data?.[field] === 'string')
            && numberFields.every(field => Number.isFinite(data[field]) && data[field] >= 0)) return data;
    } catch {
        // An invalid AI response uses the same error message as an incomplete response.
    }
    throw new ApiError(502, 'The AI service returned invalid nutrition data. Please try again.');
}

module.exports = { ApiError, generateJson, generateText };
