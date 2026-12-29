// Six handmade levels. Rows run 0 (top) to 13 (bottom); ground() tops default to row 11, so Wick stands on row 10.
import { level, type LevelData } from './level';

export const LEVELS: LevelData[] = [
  level('Lantern Path', 'Hop the gaps, grab embers, and light the paper lanterns.', 60, 96, b => {
    b.ground(0, 15).begin(2, 10).embersRow(5, 11, 9, 2);
    b.night(9, 10, 8).night(12, 13, 5).flower(13, 3);
    b.ground(18, 31).plat(22, 25, 8).embersRow(22, 25, 7);
    b.ground(33, 45, 9).lantern(35, 8).embersRow(38, 44, 8, 2);
    b.embersArc(45, 7, 5);
    b.ground(49, 60).embersRow(51, 59, 10, 2).moth(57, 10);
    b.ground(61, 62, 10).ground(63, 70, 8).embersRow(64, 70, 7, 2);
    b.ground(74, 95).lantern(76, 10).embersRow(78, 86, 10, 2).end(92, 10);
  }),

  level('Shadow Steps', 'Shade blocks only become solid when your light touches them.', 75, 110, b => {
    b.ground(0, 12).begin(2, 10).embersRow(5, 11, 9, 2);
    b.ground(13, 20);
    b.shade(21, 28, 11).embersRow(22, 27, 9);
    b.ground(29, 40).lantern(31, 10).embersRow(34, 39, 10, 2);
    b.shade(42, 44, 9).ember(43, 7);
    b.shade(47, 49, 7).ember(48, 5);
    b.shade(52, 54, 7).ember(53, 5);
    b.shade(57, 59, 9).ember(58, 7);
    b.ground(61, 72).lantern(63, 10).moth(68, 10);
    b.ground(76, 90).plat(80, 84, 8).embersRow(80, 84, 7).embersRow(86, 89, 10);
    b.night(86, 87, 6).shade(89, 90, 4).flower(90, 2);
    b.shade(91, 95, 11).embersRow(92, 94, 9);
    b.shade(98, 102, 11).embersRow(99, 101, 9);
    b.ground(103, 109).end(106, 10);
  }),

  level('Thorn Hollow', 'Thorns sting. Branches you can jump up through give you a way over.', 85, 118, b => {
    b.ground(0, 15).begin(2, 10).thorns(8, 9, 10).embersRow(7, 10, 8);
    b.ground(16, 30).thorns(20, 22, 10).plat(19, 23, 7).embersRow(19, 23, 6).moth(27, 10);
    b.ground(34, 50).lantern(36, 10).thorns(40, 41, 10).thorns(45, 46, 10).moth(48, 10).embersRow(39, 47, 8, 2);
    b.ground(51, 52);
    b.ground(53, 66, 13).thorns(53, 66, 12);
    b.plat(54, 56, 10).ember(55, 9).plat(59, 61, 9).ember(60, 8).plat(64, 66, 10).ember(65, 9);
    b.ground(67, 80).lantern(69, 10).moth(75, 10).embersRow(72, 79, 10, 2);
    b.night(73, 74, 8).shade(76, 77, 6).night(79, 80, 4).flower(80, 2);
    b.ground(82, 84, 9).ground(86, 88, 7).plat(90, 93, 5).embersRow(90, 93, 4);
    b.ground(95, 117).thorns(98, 100, 10).moth(104, 10).thorns(108, 109, 10).embersRow(97, 101, 8).embersRow(107, 110, 8).end(114, 10);
  }),

  level('Lily Pond', 'Ride the drifting lily pads. Wick does not like water.', 95, 120, b => {
    b.ground(0, 12).begin(2, 10).embersRow(5, 11, 9, 2);
    b.water(13, 22).lily(14, 11, 6, 2).embersRow(15, 21, 8, 2);
    b.ground(23, 34).lantern(25, 10).moth(31, 10);
    b.water(35, 50).lily(36, 11, 4, 2.2).lily(43, 10, 4, 2.6).embersRow(37, 48, 7, 2);
    b.ground(51, 62).plat(54, 58, 8).embersRow(54, 58, 7);
    b.night(60, 61, 6).shade(57, 58, 4).night(51, 52, 3).flower(51, 1);
    b.water(63, 76).shade(64, 67, 11).lily(69, 11, 3, 2.4).shade(75, 76, 11).embersRow(64, 67, 9).embersRow(70, 73, 8);
    b.ground(77, 92).lantern(79, 10).moth(86, 10).thorns(89, 90, 10).embersRow(88, 91, 8);
    b.water(93, 108).lily(94, 11, 5, 2.8).plat(102, 104, 9).shade(106, 108, 11).embersRow(95, 100, 8).embersRow(102, 104, 8);
    b.ground(109, 119).end(116, 10);
  }),

  level('Moth Grove', 'Moths flutter through the grove. Bop them from above.', 100, 124, b => {
    b.ground(0, 14).begin(2, 10).flier(10, 7).embersRow(5, 13, 9, 2);
    b.ground(15, 28).block(20, 21, 9, 10).flier(25, 7).embersRow(19, 22, 7);
    b.ground(32, 46).lantern(34, 10).moth(40, 10).flier(44, 8).embersRow(37, 45, 10, 2);
    b.shade(47, 49, 11).shade(51, 53, 10).shade(55, 57, 9).flier(56, 6).shade(59, 61, 10).shade(63, 65, 11);
    b.ember(48, 9).ember(52, 8).ember(56, 7).ember(60, 8).ember(64, 9);
    b.ground(67, 80).lantern(69, 10).plat(72, 76, 8).embersRow(72, 76, 7).moth(78, 10);
    b.shade(78, 79, 6).night(75, 76, 4).shade(71, 72, 3).flower(71, 1);
    b.ground(81, 83, 9).ground(85, 87, 7).plat(89, 92, 6).embersRow(89, 92, 5);
    b.ground(94, 123).flier(100, 8).thorns(105, 106, 10).flier(110, 8).moth(115, 10).embersRow(97, 103, 10, 2).embersRow(108, 118, 10, 2).end(120, 10);
  }),

  level('Moon Gate', 'Everything you have learned, all the way to the moon gate.', 130, 140, b => {
    b.ground(0, 12).begin(2, 10).thorns(7, 8, 10).embersRow(6, 9, 8);
    b.ground(16, 26).moth(22, 10).embersRow(18, 25, 10, 2);
    b.water(27, 38).lily(28, 11, 6, 2.6).embersRow(29, 37, 8, 2);
    b.ground(39, 50).lantern(41, 10).flier(46, 7).embersRow(43, 49, 10, 2);
    b.shade(51, 53, 10).shade(55, 57, 8).shade(59, 61, 6).shade(63, 65, 8).shade(67, 69, 10).flier(60, 3);
    b.ember(52, 8).ember(56, 6).ember(60, 4).ember(64, 6).ember(68, 8);
    b.ground(71, 86).lantern(73, 10).thorns(77, 79, 10).plat(76, 80, 7).embersRow(76, 80, 6).moth(84, 10);
    b.night(81, 82, 8).shade(84, 85, 6).night(87, 88, 4).flower(88, 2);
    b.ground(87, 88);
    b.ground(89, 100, 13).thorns(89, 100, 12);
    b.plat(90, 92, 10).plat(95, 97, 9).plat(100, 102, 10).flier(96, 6).ember(91, 9).ember(96, 8).ember(101, 9);
    b.ground(103, 112).embersRow(105, 111, 10, 2);
    b.water(113, 124).lily(114, 11, 4, 2.4).shade(120, 124, 11).embersRow(115, 119, 8).embersRow(121, 123, 9);
    b.ground(125, 139).lantern(127, 10).moth(132, 10).embersRow(129, 135, 10, 2).end(137, 10);
  }),
];
