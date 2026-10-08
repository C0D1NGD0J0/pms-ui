export type GlobalSearchResultType =
  | "property"
  | "tenant"
  | "lease"
  | "serviceRequest";

export interface IGlobalSearchResult {
  type: GlobalSearchResultType;
  id: string;
  title: string;
  subtitle?: string;
  status?: string;
}

export interface IGlobalSearchResponse {
  results: IGlobalSearchResult[];
}
