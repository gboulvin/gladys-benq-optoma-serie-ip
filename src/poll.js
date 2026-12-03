// Single entry point to read the projector, shared by Gladys' poll, the
// `refresh_status` scene action and the widget.
import { projector } from './devices/projector.js';

export const pollNow = (gladys, config) => projector.onPoll(gladys, config);
