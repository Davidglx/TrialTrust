const failures: Record<string, string> = {
  AI_INCOMPLETE: 'Screening ended before all findings were returned. No report was issued.',
  AI_INVALID_OUTPUT: 'The screening result could not be validated. No report was issued.',
  AI_NOT_CONFIGURED: 'Screening is currently unavailable. Contact your workspace administrator.',
  AI_AUTHENTICATION_FAILED:
    'Screening is currently unavailable. Contact your workspace administrator.',
  AI_RATE_LIMITED: 'Screening is busy. Please try again later.',
  AI_REQUEST_FAILED: 'The screening service could not complete this request. Please try again.',
};
export function agentMessage(message: string, code?: string): string {
  if (code && failures[code]) return failures[code];
  return message.replace(/Claude|Anthropic|OpenAI|Gemini/gi, 'the screening service');
}
