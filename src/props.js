// Everything that can float, be carried or thrown. Each has a file of its own in src/props, which says:
//   mass, rel     kilograms, and density relative to water: above 1 it sinks
//   low           how far the weight sits below the middle, 0 to 1
//   shape, parts  what it collides as: 'ball', 'cylinder', or boxes [x, y, z, half sizes]. Otherwise one box
//   model         a folder in public/assets/models. pieces: only these parts of it. finish(model): last touches
//   make(K)       or it is built in code, from the kit
//   rail, moved   it rolls along x between two ends. moved(body): called after every step
//   rides         a car of the toy train, see train.js. It looks along +x and stands on wheels
import apple from './props/apple.js';
import ball from './props/ball.js';
import barrel from './props/barrel.js';
import barstool from './props/barstool.js';
import basket from './props/basket.js';
import beans from './props/beans.js';
import bell from './props/bell.js';
import bleach from './props/bleach.js';
import board from './props/board.js';
import book from './props/book.js';
import bottle from './props/bottle.js';
import box from './props/box.js';
import bucket from './props/bucket.js';
import caboose from './props/caboose.js';
import cart from './props/cart.js';
import cement from './props/cement.js';
import chair from './props/chair.js';
import cleaner from './props/cleaner.js';
import coach from './props/coach.js';
import coal from './props/coal.js';
import coffee from './props/coffee.js';
import commode from './props/commode.js';
import crate from './props/crate.js';
import cubeblue from './props/cubeblue.js';
import cubegreen from './props/cubegreen.js';
import cubered from './props/cubered.js';
import cubewood from './props/cubewood.js';
import cubeyellow from './props/cubeyellow.js';
import cup from './props/cup.js';
import drum from './props/drum.js';
import duck from './props/duck.js';
import dumpstertruck from './props/dumpstertruck.js';
import dumptruck from './props/dumptruck.js';
import extinguisher from './props/extinguisher.js';
import fridge from './props/fridge.js';
import gas from './props/gas.js';
import gondola from './props/gondola.js';
import hamper from './props/hamper.js';
import handtruck from './props/handtruck.js';
import jerrycan from './props/jerrycan.js';
import jug from './props/jug.js';
import kidchair from './props/kidchair.js';
import kidtable from './props/kidtable.js';
import ladder from './props/ladder.js';
import lantern from './props/lantern.js';
import lemon from './props/lemon.js';
import lifebuoy from './props/lifebuoy.js';
import liner from './props/liner.js';
import loco from './props/loco.js';
import log from './props/log.js';
import mat from './props/mat.js';
import maus from './props/maus.js';
import milk from './props/milk.js';
import milkcrate from './props/milkcrate.js';
import mug from './props/mug.js';
import oildrum from './props/oildrum.js';
import pallet from './props/pallet.js';
import pan from './props/pan.js';
import pick from './props/pick.js';
import pillow from './props/pillow.js';
import pizzatruck from './props/pizzatruck.js';
import plant from './props/plant.js';
import plate from './props/plate.js';
import plunger from './props/plunger.js';
import pot from './props/pot.js';
import rings from './props/rings.js';
import roll from './props/roll.js';
import schoolbus from './props/schoolbus.js';
import soap from './props/soap.js';
import spade from './props/spade.js';
import sponge from './props/sponge.js';
import spoon from './props/spoon.js';
import spray from './props/spray.js';
import sprig from './props/sprig.js';
import starball from './props/starball.js';
import stool from './props/stool.js';
import storage from './props/storage.js';
import table from './props/table.js';
import tap from './props/tap.js';
import teapot from './props/teapot.js';
import teddy from './props/teddy.js';
import tomatoes from './props/tomatoes.js';
import toolbox from './props/toolbox.js';
import tote from './props/tote.js';
import towelroll from './props/towelroll.js';
import towels from './props/towels.js';
import trashbag from './props/trashbag.js';
import tyre from './props/tyre.js';
import ukulele from './props/ukulele.js';
import wetsign from './props/wetsign.js';
import yacht from './props/yacht.js';

export const PROPS = {
  apple, ball, barrel, barstool, basket, beans, bell, bleach, board, book, bottle, box, bucket, caboose,
  cart, cement, chair, cleaner, coach, coal, coffee, commode, crate, cubeblue, cubegreen, cubered,
  cubewood, cubeyellow, cup, drum, duck, dumpstertruck, dumptruck, extinguisher, fridge, gas,
  gondola, hamper, handtruck, jerrycan, jug, kidchair, kidtable, ladder, lantern, lemon, lifebuoy,
  liner, loco, log, mat, maus, milk, milkcrate, mug, oildrum, pallet, pan, pick, pillow, pizzatruck,
  plant, plate, plunger, pot, rings, roll, schoolbus, soap, spade, sponge, spoon, spray, sprig, starball, stool,
  storage, table, tap, teapot, teddy, tomatoes, toolbox, tote, towelroll, towels, trashbag, tyre,
  ukulele, wetsign, yacht,
};
