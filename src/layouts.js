// The rooms, in the order of the menu. Each lives in its own folder, src/rooms/<id>: layout.js
// describes it as data, in metres, y up, and build.js makes how it looks.
// A room fits in the simulated 9.6 x 6 m; whatever is past x = 4 is the flooded passage behind the door.
// A bigger one says so with GRID, see config.js, and then its door is where the last 1.6 m begin.
import lab from './lab/layout.js';
import living from './rooms/living/layout.js';
import kitchen from './rooms/kitchen/layout.js';
import bathroom from './rooms/bathroom/layout.js';
import basement from './rooms/basement/layout.js';
import sewer from './rooms/sewer/layout.js';
import mine from './rooms/mine/layout.js';
import warehouse from './rooms/warehouse/layout.js';
import kids from './rooms/kids/layout.js';
import hangar from './rooms/hangar/layout.js';
import tower from './rooms/tower/layout.js';
import toystore from './rooms/toystore/layout.js';
import jail from './rooms/jail/layout.js';
import workshop from './rooms/workshop/layout.js';
import beerbar from './rooms/beerbar/layout.js';
import butcher from './rooms/butcher/layout.js';
import wheelhouse from './rooms/wheelhouse/layout.js';
import depot from './rooms/depot/layout.js';
import backrooms from './rooms/backrooms/layout.js';
import archway from './rooms/archway/layout.js';
import washroom from './rooms/washroom/layout.js';
import hold from './rooms/hold/layout.js';

export const LAYOUTS = {
  living,
  kitchen,
  bathroom,
  basement,
  sewer,
  mine,
  warehouse,
  kids,
  hangar,
  tower,
  toystore,
  jail,
  workshop,
  beerbar,
  butcher,
  wheelhouse,
  depot,
  backrooms,
  archway,
  washroom,
  hold,
};
// Any of them by its id, and the lab, which is no room to play in and so not in the list.
export const layoutOf = (id) => (id === 'lab' ? lab : Object.hasOwn(LAYOUTS, id ?? '') ? LAYOUTS[id] : null);
