import { IDonationStatus } from '@supremegaming/common/interfaces';

export interface DonationSummarySource {
  added: number | null;
  timeProcessed: number | null;
  ppId: string | null;
  clientId: string | null;
  orderDetails: unknown;
  payer: unknown;
  total: string | null;
  processed: string | null;
  game: string | null;
  characterName: string | null;
  playerGuid: string | null;
  tribeName: string | null;
  tribeGuid: string | null;
  map: string | null;
}

interface PayPalOrderDetails {
  update_time: string;
  status: string;
  items: Array<{ name: string }>;
}

interface PayPalPayer {
  givenName: string;
  surname: string;
  emailAddress: string;
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function readOrderDetails(orderDetails: unknown): PayPalOrderDetails {
  if (!isObject(orderDetails)) {
    throw new Error('Donation orderDetails is missing or not an object');
  }

  const purchaseUnits = orderDetails.purchase_units;

  if (!Array.isArray(purchaseUnits) || !isObject(purchaseUnits[0]) || !Array.isArray(purchaseUnits[0].items)) {
    throw new Error('Donation orderDetails is missing purchase unit items');
  }

  if (typeof orderDetails.update_time !== 'string' || typeof orderDetails.status !== 'string') {
    throw new Error('Donation orderDetails is missing update_time or status');
  }

  const items = purchaseUnits[0].items.map((item) => {
    if (!isObject(item) || typeof item.name !== 'string') {
      throw new Error('Donation orderDetails has an invalid item');
    }

    return { name: item.name };
  });

  return {
    update_time: orderDetails.update_time,
    status: orderDetails.status,
    items,
  };
}

function readPayer(payer: unknown): PayPalPayer {
  if (!isObject(payer)) {
    throw new Error('Donation payer is missing or not an object');
  }

  if (!isObject(payer.name) || typeof payer.name.given_name !== 'string' || typeof payer.name.surname !== 'string') {
    throw new Error('Donation payer is missing a name');
  }

  if (typeof payer.email_address !== 'string') {
    throw new Error('Donation payer is missing an email address');
  }

  return {
    givenName: payer.name.given_name,
    surname: payer.name.surname,
    emailAddress: payer.email_address,
  };
}

/** Summarize a camelCase donation for the status response and drop PayPal payloads. */
export function summarizeDonation(donation: DonationSummarySource): IDonationStatus {
  const orderDetails = readOrderDetails(donation.orderDetails);
  const payer = readPayer(donation.payer);
  const sku = orderDetails.items.find((item) => item.name.includes('Total Points'));

  if (!sku) {
    throw new Error('Donation order is missing a Total Points item');
  }

  const totalPoints = parseInt(sku.name.split(':')[1]);

  return {
    added: donation.added,
    timeProcessed: donation.timeProcessed,
    ppId: donation.ppId,
    clientId: donation.clientId,
    total: donation.total,
    processed: donation.processed,
    game: donation.game,
    characterName: donation.characterName,
    playerGuid: donation.playerGuid,
    tribeName: donation.tribeName,
    tribeGuid: donation.tribeGuid,
    map: donation.map,
    summary: {
      transactionDate: orderDetails.update_time,
      transactionStatus: orderDetails.status,
      payerName: payer.givenName + ' ' + payer.surname,
      payerEmail: payer.emailAddress,
      totalAmount: donation.total,
      totalPoints,
    },
  };
}
