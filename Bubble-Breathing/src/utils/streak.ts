/**
 * Streak computation (Bubble Breathing integration): the algorithm lives
 * in the hub (src/services/streak) as the single implementation for the
 * whole app — this shim re-exports it, like the zenAudioService and
 * BreathingSphere shims, so the streak shown here can never disagree
 * with the one the hub's computeStoreStreak uses to evaluate badges.
 */
export * from '../../../src/services/streak';
