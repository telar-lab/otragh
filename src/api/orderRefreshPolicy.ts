/**
 * A full-history scan may only replace the visible order collection if no
 * local order-affecting mutation occurred after that scan began.
 */
export function isOrderHistorySnapshotCurrent(
  mutationVersionAtStart: number,
  currentMutationVersion: number,
): boolean {
  return mutationVersionAtStart === currentMutationVersion;
}
