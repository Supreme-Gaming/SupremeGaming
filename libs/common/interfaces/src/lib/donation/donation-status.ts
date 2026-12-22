export interface IDonationStatusSummary {
  transactionDate: string;
  transactionStatus: string;
  payerName: string;
  payerEmail: string;
  totalAmount: string;
  totalPoints: number;
}

export interface IDonationStatus {
  added: number | null;
  timeProcessed: number | null;
  ppId: string | null;
  clientId: string | null;
  total: string | null;
  processed: string | null;
  game: string | null;
  characterName: string | null;
  playerGuid: string | null;
  tribeName: string | null;
  tribeGuid: string | null;
  map: string | null;
  summary?: IDonationStatusSummary;
}
