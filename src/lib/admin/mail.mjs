// A claim permits one provider call. Neither a claim nor an API response proves inbox delivery.
export const mailMessages = {
  accepted:
    'The email service accepted the code request. Delivery is unconfirmed. Check the account mailbox.',
  replay:
    'No new email was requested. The earlier attempt is unverified. Check the mailbox before using Send account code.',
  limited:
    'Too many requests. Wait ten minutes or until the email provider’s limit resets before using Send account code.',
  rejected:
    'The email service rejected the request. Ask the operator to check mail settings before using Send account code.',
  unknown:
    'The email request could not be confirmed. Check the mailbox and wait for the resend interval before using Send account code.',
  restricted: 'No email requested. Contact central support for recovery of a shared or restricted account.',
  denied: 'No email requested. Refresh the page and verify your workspace access.',
};

/**
 * @param {boolean} initial
 * @param {() => PromiseLike<{data: unknown, error: {code?:string} | null}>} claim
 * @param {(email:string) => Promise<{data:unknown, error:{status?:number} | null}>} send
 * @returns {Promise<keyof typeof mailMessages>}
 */
export async function requestCode(initial, claim, send) {
  try {
    const { data, error } = await claim();
    if (error?.code === 'FL005') return 'limited';
    if (error?.code === 'FL007') return 'restricted';
    if (error?.code === '42501') return 'denied';
    if (error !== null) return 'unknown';
    if (initial && data === null) return 'replay';
    if (typeof data !== 'string' || !data.trim()) return 'unknown';
    const result = await send(data);
    if (result.error === null && result.data != null) return 'accepted';
    const status = result.error?.status;
    if (status === 429) return 'limited';
    if (status && status >= 400 && status < 500 && status !== 408) return 'rejected';
  } catch {
    // A lost response may follow a committed claim or an accepted request. Never auto-resend.
  }
  return 'unknown';
}
