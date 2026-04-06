export const simulateNetworkDelay = (ms = 600): Promise<void> =>
  new Promise((resolve) => setTimeout(resolve, ms));
