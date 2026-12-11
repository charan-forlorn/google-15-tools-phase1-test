// Phase 2: Firebase Studio Spark Free Tier Client Adapter (Zero Billing Mode)
export function createOrderPayload(userId, items, totalThb) {
  if (!userId) throw new Error('Authenticated Firebase uid is required');
  if (!Array.isArray(items) || items.length === 0) throw new Error('Order items cannot be empty');
  return {
    userId,
    items,
    totalThb,
    tier: 'spark-free',
    createdAt: new Date().toISOString()
  };
}
