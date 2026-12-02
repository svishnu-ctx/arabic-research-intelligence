/**
 * Determines whether a chat follow-up prompt should replace the right panel
 * with a clean Chat Format view (e.g. "simplify", "summarize", "3 bullets")
 * or keep & update the Structured Format (e.g. "add 2 more objectives").
 */
export function shouldUseChatFormat(userPrompt: string): boolean {
  const text = (userPrompt || '').toLowerCase();

  // Explicit structured-add/update cues take priority if user says "add ... to objectives/structure"
  const wantsStructuredEdit =
    /\b(add|append|include|insert|more\s+objectives|more\s+questions|new\s+hypothesis|update\s+methodology|add\s+limitation|expand\s+section)\b/i.test(text) ||
    /(أضف|إضافة|وسع|تحديث الأهداف|فرضية جديدة)/.test(text);

  const wantsChatFormat =
    /\b(simplif|summar|short|bullet|explain|overview|tldr|plain|concise|brief|rephrase|easy\s+words|in\s+\d+\s+points)\b/i.test(text) ||
    /(لخص|بسط|اختصر|نقاط|اشرح ببساطة)/.test(text);

  if (wantsChatFormat && !wantsStructuredEdit) return true;
  if (wantsChatFormat && /\b(into\s+\d+|bullet|short|simplif|summar)\b/i.test(text)) return true;
  return false;
}
