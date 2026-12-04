export interface IApiResponse<T> {
  success: boolean;
  message: string;
  data?: T | null;
  error?: unknown;
}
