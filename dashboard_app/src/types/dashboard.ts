// Response interfaces mirroring the FEAT-001 dashboard Lambda handler outputs.
// The client always sends the Cognito ID token as `Authorization: Bearer <idToken>`.

export interface SourceTagItem {
  tag: string;
  createdAt: string;
}

export interface ListSourceTagsResponse {
  items: SourceTagItem[];
  cursor?: string;
  hasMore: boolean;
}

export interface CreateSourceTagResponse {
  tag: string;
  createdAt: string;
}

export interface TagKpisData {
  totalLeads: number;
  optInCount: number;
  optInRate: number;
  newInWindow: number;
}

export interface LeadsOverTimePoint {
  // epoch day (days since epoch) for the daily bucket
  bucket: number;
  count: number;
}

export interface OptInBreakdown {
  optIn: number;
  optOut: number;
}

export interface DddGeography {
  uf?: string;
  callingArea?: string;
  count: number;
}

export interface TagGeography {
  byState: Record<string, number>;
  byDdd: Record<string, DddGeography>;
  unknown: number;
}

export interface TagAnalyticsResponse {
  kpis: TagKpisData;
  leadsOverTime: LeadsOverTimePoint[];
  optInBreakdown: OptInBreakdown;
  geography: TagGeography;
  // set when the server-side page bound was hit and the aggregate is incomplete
  partial?: boolean;
}

export interface AnonymizedPhoneItem {
  maskedPhone: string;
  ddd?: string;
  uf?: string;
  callingArea?: string;
  optIn: boolean;
  updatedAt: string;
}

export interface TagPhonesResponse {
  items: AnonymizedPhoneItem[];
  cursor?: string;
  hasMore: boolean;
}
