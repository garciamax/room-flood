// Everything that can float, be carried or thrown. Each has a file of its own in src/props, which says:
//   mass, rel     kilograms, and density relative to water: above 1 it sinks
//   low           how far the weight sits below the middle, 0 to 1
//   shape, parts  what it collides as: 'ball', 'cylinder', or boxes [x, y, z, half sizes]. Otherwise one box
//   model         a folder in public/assets/models. pieces: only these parts of it. finish(model): last touches
//   make(K)       or it is built in code, from the kit
//   rail, moved   it rolls along x between two ends. moved(body): called after every step
//   rides         a car of the toy train, see train.js. It looks along +x and stands on wheels
//   loop          the place on it by which it hangs from a hook, see hooks.js
//   ends          the two places where the ropes are tied that it is slung by, see slings.js
import agave from './props/agave.js';
import anchor from './props/anchor.js';
import apple from './props/apple.js';
import ball from './props/ball.js';
import barrel from './props/barrel.js';
import barstool from './props/barstool.js';
import basket from './props/basket.js';
import beachball from './props/beachball.js';
import beam from './props/beam.js';
import beans from './props/beans.js';
import beerbottle from './props/beerbottle.js';
import beercrate from './props/beercrate.js';
import beermug from './props/beermug.js';
import bell from './props/bell.js';
import bigteddy from './props/bigteddy.js';
import binoculars from './props/binoculars.js';
import biplane from './props/biplane.js';
import bleach from './props/bleach.js';
import bluetowel from './props/bluetowel.js';
import board from './props/board.js';
import boardgame from './props/boardgame.js';
import book from './props/book.js';
import bottle from './props/bottle.js';
import box from './props/box.js';
import boxbot from './props/boxbot.js';
import brickblue from './props/brickblue.js';
import brickbox from './props/brickbox.js';
import brickgreen from './props/brickgreen.js';
import brickred from './props/brickred.js';
import brickyellow from './props/brickyellow.js';
import broom from './props/broom.js';
import bucket from './props/bucket.js';
import caboose from './props/caboose.js';
import callas from './props/callas.js';
import candlestick from './props/candlestick.js';
import captaincap from './props/captaincap.js';
import cart from './props/cart.js';
import casebook from './props/casebook.js';
import cement from './props/cement.js';
import chair from './props/chair.js';
import chalkboard from './props/chalkboard.js';
import chest from './props/chest.js';
import chopblock from './props/chopblock.js';
import cleaner from './props/cleaner.js';
import cleaver from './props/cleaver.js';
import coach from './props/coach.js';
import coal from './props/coal.js';
import coaster from './props/coaster.js';
import coffee from './props/coffee.js';
import commode from './props/commode.js';
import crabpot from './props/crabpot.js';
import crate from './props/crate.js';
import cubeblue from './props/cubeblue.js';
import cubegreen from './props/cubegreen.js';
import cubered from './props/cubered.js';
import cubewood from './props/cubewood.js';
import cubeyellow from './props/cubeyellow.js';
import cup from './props/cup.js';
import desk from './props/desk.js';
import dino from './props/dino.js';
import dollhouse from './props/dollhouse.js';
import doorbell from './props/doorbell.js';
import driedfish from './props/driedfish.js';
import drum from './props/drum.js';
import duck from './props/duck.js';
import dumpster from './props/dumpster.js';
import dumpstertruck from './props/dumpstertruck.js';
import dumptruck from './props/dumptruck.js';
import extinguisher from './props/extinguisher.js';
import firetruck from './props/firetruck.js';
import fridge from './props/fridge.js';
import gas from './props/gas.js';
import gondola from './props/gondola.js';
import greenchair from './props/greenchair.js';
import ham from './props/ham.js';
import hammer from './props/hammer.js';
import hammock from './props/hammock.js';
import hamper from './props/hamper.js';
import handplane from './props/handplane.js';
import handsaw from './props/handsaw.js';
import handtruck from './props/handtruck.js';
import hat from './props/hat.js';
import hawser from './props/hawser.js';
import helm from './props/helm.js';
import jackbox from './props/jackbox.js';
import jerrycan from './props/jerrycan.js';
import jug from './props/jug.js';
import keg from './props/keg.js';
import kickscooter from './props/kickscooter.js';
import kidchair from './props/kidchair.js';
import kidtable from './props/kidtable.js';
import ladder from './props/ladder.js';
import lantern from './props/lantern.js';
import ledger from './props/ledger.js';
import lemon from './props/lemon.js';
import lifebuoy from './props/lifebuoy.js';
import liner from './props/liner.js';
import loco from './props/loco.js';
import log from './props/log.js';
import mallet from './props/mallet.js';
import mat from './props/mat.js';
import maus from './props/maus.js';
import mealsack from './props/mealsack.js';
import milk from './props/milk.js';
import milkcrate from './props/milkcrate.js';
import mug from './props/mug.js';
import oar from './props/oar.js';
import oilcan from './props/oilcan.js';
import oildrum from './props/oildrum.js';
import pallet from './props/pallet.js';
import pan from './props/pan.js';
import penguin from './props/penguin.js';
import pick from './props/pick.js';
import pig from './props/pig.js';
import pillow from './props/pillow.js';
import pilsbottle from './props/pilsbottle.js';
import pizzatruck from './props/pizzatruck.js';
import plank from './props/plank.js';
import plant from './props/plant.js';
import plate from './props/plate.js';
import plunger from './props/plunger.js';
import plushbear from './props/plushbear.js';
import pot from './props/pot.js';
import pretzel from './props/pretzel.js';
import pubbench from './props/pubbench.js';
import pubtable from './props/pubtable.js';
import puzzle from './props/puzzle.js';
import racecar from './props/racecar.js';
import rings from './props/rings.js';
import robotbox from './props/robotbox.js';
import rocket from './props/rocket.js';
import rockinghorse from './props/rockinghorse.js';
import roll from './props/roll.js';
import rug from './props/rug.js';
import salami from './props/salami.js';
import sausages from './props/sausages.js';
import sawhorse from './props/sawhorse.js';
import scales from './props/scales.js';
import schoolbus from './props/schoolbus.js';
import sedan from './props/sedan.js';
import shopbasket from './props/shopbasket.js';
import skittle from './props/skittle.js';
import sledge from './props/sledge.js';
import soap from './props/soap.js';
import soappump from './props/soappump.js';
import spade from './props/spade.js';
import spintop from './props/spintop.js';
import sponge from './props/sponge.js';
import spoon from './props/spoon.js';
import spray from './props/spray.js';
import sprig from './props/sprig.js';
import spyglass from './props/spyglass.js';
import starball from './props/starball.js';
import steak from './props/steak.js';
import steamtrain from './props/steamtrain.js';
import stockfish from './props/stockfish.js';
import stool from './props/stool.js';
import storage from './props/storage.js';
import stormlamp from './props/stormlamp.js';
import strawsack from './props/strawsack.js';
import swimring from './props/swimring.js';
import table from './props/table.js';
import tap from './props/tap.js';
import tape from './props/tape.js';
import teapot from './props/teapot.js';
import teddy from './props/teddy.js';
import till from './props/till.js';
import tinrobot from './props/tinrobot.js';
import tomatoes from './props/tomatoes.js';
import toolbox from './props/toolbox.js';
import toolcaddy from './props/toolcaddy.js';
import torch from './props/torch.js';
import tote from './props/tote.js';
import towelroll from './props/towelroll.js';
import towels from './props/towels.js';
import toydrum from './props/toydrum.js';
import trafficcone from './props/trafficcone.js';
import trainbox from './props/trainbox.js';
import trashbag from './props/trashbag.js';
import tray from './props/tray.js';
import trike from './props/trike.js';
import tugboat from './props/tugboat.js';
import tyre from './props/tyre.js';
import ukulele from './props/ukulele.js';
import weavebox from './props/weavebox.js';
import wetsign from './props/wetsign.js';
import whitetowel from './props/whitetowel.js';
import wrench from './props/wrench.js';
import xylophone from './props/xylophone.js';
import yacht from './props/yacht.js';

export const PROPS = {
  agave, anchor, apple, ball, barrel, barstool, basket, beachball, beam, beans, beerbottle, beercrate, beermug, bell,
  bigteddy, binoculars, biplane, bleach, bluetowel, board, boardgame, book, bottle, box, boxbot, brickblue, brickbox, brickgreen,
  brickred, brickyellow, broom, bucket, caboose, callas, candlestick, captaincap, cart, casebook, cement, chair, chalkboard, chest,
  chopblock, cleaner, cleaver, coach, coal, coaster, coffee, commode, crabpot, crate, cubeblue, cubegreen, cubered,
  cubewood, cubeyellow, cup, desk, dino, dollhouse, doorbell, driedfish, drum, duck, dumpster, dumpstertruck, dumptruck,
  extinguisher, firetruck, fridge, gas, gondola, greenchair, ham, hammer, hammock, hamper, handplane, handsaw,
  handtruck, hat, hawser, helm, jackbox, jerrycan, jug, keg, kickscooter, kidchair, kidtable, ladder, lantern, ledger, lemon, lifebuoy,
  liner, loco, log, mallet, mat, maus, mealsack, milk, milkcrate, mug, oar, oilcan, oildrum, pallet, pan, penguin, pick, pig,
  pillow, pilsbottle, pizzatruck, plank, plant, plate, plunger, plushbear, pot, pretzel, pubbench, pubtable,
  puzzle, racecar, rings, robotbox, rocket, rockinghorse, roll, rug, salami, sausages, sawhorse, scales, schoolbus, sedan,
  shopbasket, skittle, sledge, soap, soappump, spade, spintop, sponge, spoon, spray, sprig, spyglass, starball, steak, steamtrain, stockfish, stool, storage,
  stormlamp, strawsack, swimring, table, tap, tape, teapot, teddy, till, tinrobot, tomatoes, toolbox, toolcaddy, torch, tote, towelroll,
  towels, toydrum, trafficcone, trainbox, trashbag, tray, trike, tugboat, tyre, ukulele, weavebox, wetsign, whitetowel, wrench, xylophone, yacht,
};
