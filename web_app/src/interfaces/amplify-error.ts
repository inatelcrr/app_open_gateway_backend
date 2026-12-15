interface ErrorResponse {
  message: string;
}


export interface AmplifyError extends Error {
  response?: {
    statusCode: number;
    headers?: Record<string, string>;
    body: {
      json(): Promise<ErrorResponse>;
    };
  };
}