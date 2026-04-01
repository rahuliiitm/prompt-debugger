import type { ProviderParser } from './types';

export const geminiParser: ProviderParser = {
  parseRequest(body: string) {
    const data = JSON.parse(body);
    const messages: Array<{ role: string; content: string }> = [];
    let systemPrompt: string | undefined;

    // Gemini uses `systemInstruction` at the top level
    if (data.systemInstruction) {
      const parts = data.systemInstruction.parts ?? [];
      systemPrompt = parts.map((p: { text?: string }) => p.text ?? '').join('\n');
      messages.push({ role: 'system', content: systemPrompt ?? '' });
    }

    for (const content of data.contents ?? []) {
      const role = content.role === 'model' ? 'assistant' : content.role ?? 'user';
      const text = (content.parts ?? [])
        .map((p: { text?: string }) => p.text ?? '')
        .join('\n');
      messages.push({ role, content: text });
    }

    // Gemini doesn't send model in the body (it's in the URL)
    return {
      model: data.model ?? 'gemini',
      messages,
      temperature: data.generationConfig?.temperature,
      maxTokens: data.generationConfig?.maxOutputTokens,
      systemPrompt,
    };
  },

  parseResponse(body: string) {
    const data = JSON.parse(body);
    const candidate = data.candidates?.[0];
    const parts = candidate?.content?.parts ?? [];
    const content = parts.map((p: { text?: string }) => p.text ?? '').join('\n');

    return {
      content,
      inputTokens: data.usageMetadata?.promptTokenCount ?? 0,
      outputTokens: data.usageMetadata?.candidatesTokenCount ?? 0,
    };
  },
};
