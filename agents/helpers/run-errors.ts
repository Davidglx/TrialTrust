export class AgentError extends Error {
  constructor(
    readonly code: string,
    message: string,
  ) {
    super(message);
  }
}
export abstract class RunErrorHelpers {
  public static publicRunError(error: unknown): {
    code: string;
    message: string;
  } {
    if (error instanceof AgentError)
      return { code: error.code, message: error.message };
    return {
      code: 'RUN_FAILED',
      message:
        'The run could not be completed. No eligibility decision was made.',
    };
  }
}
