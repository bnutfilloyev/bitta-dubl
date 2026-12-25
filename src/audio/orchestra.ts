import { Air } from './air';
import { Drone } from './drone';
import { Dutar } from './dutar';
import { createMaster, type Mixer } from './mixer';
import { ProjectorRattle } from './projector-rattle';
import { createRoom } from './room';

/** The voices that play all through the film. */
export interface Orchestra {
  mixer: Mixer;
  projector: ProjectorRattle;
  air: Air;
  drone: Drone;
  dutar: Dutar;
}

/**
 * The long sounds are computed here, which holds up a slow phone for a third of a second. So the
 * work comes in parts, and the page can answer a touch at every `yield`.
 */
export function* buildOrchestra(isWanted: boolean): Generator<void, Orchestra> {
  const context = new AudioContext();
  // some browsers start it at once, and silence uses up the battery too
  if (!isWanted) void context.suspend();
  const master = createMaster(context);
  yield;
  const mixer = { context, master, room: createRoom(context, master) };
  yield;
  const projector = new ProjectorRattle(mixer);
  yield;
  return {
    mixer,
    projector,
    air: new Air(mixer),
    drone: new Drone(mixer),
    dutar: new Dutar(mixer),
  };
}
