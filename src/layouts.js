// The rooms, in the order of the menu. Each lives in its own folder, src/rooms/<id>: layout.js
// describes it as data, in metres, y up, and build.js makes how it looks.
// A room fits in the simulated 9.6 x 6 m; whatever is past x = 4 is the flooded passage behind the door.
import living from './rooms/living/layout.js';
import kitchen from './rooms/kitchen/layout.js';
import bathroom from './rooms/bathroom/layout.js';
import basement from './rooms/basement/layout.js';
import sewer from './rooms/sewer/layout.js';
import mine from './rooms/mine/layout.js';

export const LAYOUTS = {
  living,
  kitchen,
  bathroom,
  basement,
  sewer,
  mine,
};
