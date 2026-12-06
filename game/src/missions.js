// ASTRA SURVEYOR — missions.js
// One job: the expedition checklist — which missions are done, which is
// current, and the rewards that land when one completes.

import { MISSIONS } from './config.js';

// A mission is done when its check function says so against the game state.
export function missionStatus(game) {
  return MISSIONS.map((m) => ({ ...m, done: m.check(game) }));
}

export function currentMission(game) {
  return MISSIONS.find((m) => !m.check(game)) || null;
}

export function missionsDone(game) {
  return MISSIONS.filter((m) => m.check(game)).length;
}

// Mission completion pays a bonus that grows down the list.
export function missionReward(index) {
  return 30 + index * 15;
}
