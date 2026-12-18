// Tree species. The index is the tree kind in course.json (set by pipeline/v2/bake.py). Each tree's position and height
// are measured from the lidar; pine or hardwood is estimated from the 2025 photo and the survey; the species within
// each is estimated from height and place (magnolias along Magnolia Lane).
// Shared by the physics (trunk and crown that a ball can hit) and by src/trees.js (what is drawn), so a ball hits
// what the player sees. All sizes are fractions of the tree's height.
//   base: where the crown starts   r: widest crown radius   trunk: trunk radius at the ground
//   leaf: foliage cell in the tree atlas   bark: 0 pine plates, 1 grey hardwood
export const SPECIES = [
  { n: 'pine, tall clean stem', pine: 1, base: .58, r: .115, trunk: .011, leaf: 0, bark: 0, seed: 11, nb: 30, gap: .25, lean: .010, flat: .5, up: .30 },
  { n: 'pine, full crown', pine: 1, base: .50, r: .135, trunk: .012, leaf: 0, bark: 0, seed: 23, nb: 36, gap: .12, lean: .006, flat: .2, up: .22 },
  { n: 'pine, flat top', pine: 1, base: .62, r: .125, trunk: .011, leaf: 1, bark: 0, seed: 37, nb: 28, gap: .22, lean: .014, flat: .9, up: .12 },
  { n: 'pine, open and clumpy', pine: 1, base: .55, r: .130, trunk: .011, leaf: 1, bark: 0, seed: 41, nb: 24, gap: .35, lean: .018, flat: .4, up: .28 },
  { n: 'pine, narrow', pine: 1, base: .56, r: .095, trunk: .010, leaf: 0, bark: 0, seed: 53, nb: 30, gap: .18, lean: .008, flat: .3, up: .35 },
  { n: 'pine, leaning', pine: 1, base: .52, r: .125, trunk: .012, leaf: 1, bark: 0, seed: 67, nb: 32, gap: .20, lean: .040, flat: .6, up: .20 },
  { n: 'young pine', pine: 1, base: .14, r: .20, trunk: .020, leaf: 3, bark: 0, seed: 71, nb: 26, gap: .08, lean: .010, flat: 0, up: .15 },
  { n: 'spreading hardwood (oak)', pine: 0, base: .26, r: .24, trunk: .020, leaf: 4, bark: 1, seed: 83, nb: 4, cards: 230 },
  { n: 'upright hardwood', pine: 0, base: .30, r: .17, trunk: .017, leaf: 5, bark: 1, seed: 97, nb: 3, cards: 200 },
  { n: 'southern magnolia', pine: 0, base: .08, r: .22, trunk: .020, leaf: 6, bark: 1, seed: 101, nb: 3, cards: 260 },
  { n: 'flowering dogwood', pine: 0, base: .30, r: .28, trunk: .024, leaf: 7, bark: 1, seed: 113, nb: 5, cards: 170 },
];
export const NS = SPECIES.length;
// crown radius at fraction y of the height: what the physics tests and what the generator fills
export function crownAt(s, y) {
  if (y < s.base || y > 1) return 0; const t = (y - s.base) / (1 - s.base);
  if (s.pine && s.base < .3) return s.r * (1 - t) * Math.min(1, t * 6 + .35);   // young pine: a cone
  return s.r * Math.pow(Math.sin(Math.PI * Math.min(1, t * .92 + .08)), s.pine ? .55 : .7);
}
