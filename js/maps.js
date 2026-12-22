// The world. Each room is 20 x 11 tiles.
//   . grass/floor   , flowers   " tall grass   : path   = planks   s sand   ~ water
//   T tree   # cliff/wall   b bush (cut)   B bramble (burn)   p pot   P push block   x floor plate
//   i brazier   ^ spikes   L locked door   G great door (needs the great key)   S shutter
// Room objects are [kind, tileX, tileY, extra...].
const AREAS = {
  over: { name: 'The Saltwick coast', w: 4, h: 3, song: 'field', rooms: {
    '0,0': { name: 'High Moor', biome: 'moor', m: [
      '####################','#####......##....###','###....,....#.""..##','##..b.......B..".,##','##....##....########','#....###............','#.....##............','##..,........b....##','###.....,.......####','#####.........######','TTTTTTTTT..TTTTTTTTT'],
      e: [['husk',8,3],['husk',11,7],['wisp',14,6],['chest',15,1,'candle'],['lamp',4,8]] },
    '1,0': { name: 'The Old Hollow', biome: 'forest', m: [
      'TTTTTTTTTTTTTTTTTTTT','TTTTT..........TTTTT','TTT..............TTT','TT..,............,TT','TT.""..........""..T','...................T','...................T','TT..b....,.....b..TT','TTT...""......"..TTT','TTTTT....""...TTTTTT','TTTTTTTTTTTTTTTTTTTT'],
      e: [['struct','hollow',7,1,6,4,[[9,4],[10,4]],'d2'],['wisp',15,8],['flit',5,8],['flit',12,8],['lamp',6,7],['sign',12,6,'Moss covers most of the carving: ROOTS REMEMBER FROST.']] },
    '2,0': { name: 'Stillwater', biome: 'moor', m: [
      '####################','##~~~~~~~~~~~~~~~~##','#~~~~~~~~~~~~~~~~~~#','#~~~~~~~....~~~~~~~#','#~~~~~~~....~~~~~~~#','#~~~~~~~~~~~~~~~~~~#','#..~~~~~~~~~~~~~~..#','#....~~~~~~~~~~....#','##..,....::...""..##','###..b...::...b..###','TTTTTTTTT::TTTTTTTTT'],
      e: [['chest',9,3,'glass'],['flit',4,7],['flit',15,7],['husk',13,8],['lamp',12,8]] },
    '3,0': { name: 'Lighthouse Rock', biome: 'moor', m: [
      '~~~~~~~~~~~~~~~~~~~~','~~~~~~........~~~~~~','~~~~............~~~~','~~~..............~~~','~~~...,......,...~~~','~~................~~','~~....b......b....~~','~~~......::......~~~','~~~~.....::.....~~~~','~~~~~....::....~~~~~','########....########'],
      e: [['struct','lighthouse',8,1,4,7,[[9,7],[10,7]],'lh'],['wisp',4,5],['wisp',15,5]] },
    '0,1': { name: 'Hushwood', biome: 'forest', m: [
      'TTTTTTTTT..TTTTTTTTT','TT....TT..."""..TTTT','T..""......""..TT.TT','T.TT..TTT.....TT...T','T..T..TT...TT...TT.T','T.....,...TTT.......','TT..TT..........,...','T...TTT..T...TT..TTT','T.""...TT...TT...TTT','TTT"".......T..TTTTT','TTTTTTTTT..TTTTTTTTT'],
      e: [['murk',5,5],['murk',14,6],['spit',10,3],['spit',5,8],['flit',12,2],['lamp',12,3]] },
    '1,1': { name: 'Lantern Meadow', biome: 'meadow', m: [
      'TTTTTTTTTTTTTTTTTTTT','TTT..""".....,..TTTT','TT..""""..b.....,.TT','TTT,"""......""...,T','T.B......::..""....T','..B:::::::::::::::::','..B:::::::::::::::::','T.B..,...::.....b..T','TTB...b..::..""""..T','TTTT..,..::..""".TTT','TTTTTTTTT::TTTTTTTTT'],
      e: [['murk',6,3],['murk',14,8],['murk',15,3],['flit',5,8],['lamp',8,4],['sign',11,7,'NORTHWEST: Hushwood, past the brambles. EAST: the crossroads. SOUTH: Saltwick harbour.']] },
    '2,1': { name: 'The Crossroads', biome: 'meadow', m: [
      'TTTTTTTTT::TTTTTTTTT','TT..,....::....b..TT','T........::.."""...T','T.~~~~...::.."""...T','T.~~~~~..::........T','::::::::::::::::::::','::::::::::::::::::::','T..b.....::..~~~~..T','T.,......::.~~..~~.T','TT...""..::..~~~~.TT','TTTTTTTTT::TTTTTT###'],
      e: [['murk',4,2],['murk',13,4],['spit',15,3],['chest',14,8,'candle'],['lamp',8,7],['sign',11,4,'NORTH: Stillwater. EAST: Lighthouse Strait. SOUTH: the beach. WEST: home.']] },
    '3,1': { name: 'Lighthouse Strait', biome: 'shore', m: [
      '########....########','#######......#######','~~~~~~~~~~~~~~~~~~~~','~~~~~~~~~~~~~~~~~~~~','~~~sssssssssssss~~~~',':::sssssssssssssss##','::::::ssssssssssss##','T..........,.....###','TT..b..""......b####','TTT.....""...#######','####################'],
      e: [['spit',13,7],['murk',6,7],['crab',10,5],['lamp',9,7],['sign',7,5,'FERRY SUSPENDED. The water here is only ever still when it is ice.']] },
    '0,2': { name: 'Sallow Marsh', biome: 'marsh', m: [
      'TTTTTTTTT..TTTTTTTTT','TT..~~.....~~~..TTTT','T..~~~~...~~~~~..TTT','T...~~..."..~~...TTT','T.,......""......B.T','T~~..~~.......~..B..','T~~~~~~~..""..~~.B..','T..~~~~..,.....~.B.T','TT..~~........""TTTT','TTT......b....TTTTTT','TTTTTTTTTTTTTTTTTTTT'],
      e: [['npc',8,4,'fenn'],['drowned',12,7],['drowned',7,8],['wisp',15,3],['chest',2,3,'shells40'],['lamp',11,7]] },
    '1,2': { name: 'Saltwick', biome: 'shore', song: 'town', m: [
      'TTTTTTTTT::TTTTTTTTT','T........::........T','T........::........T','T,.......::.......,T','T....,...::........T','::::::::::::::::::::','::::::::::::::::::::','T..,.....::.....,..T','TT.......::.......TT','Tsssssss.::.ssssssss','~~~~~~~~~==~~~~~~~~~'],
      e: [['struct','house:coral',2,1,4,3],['struct','house:teal',13,1,4,3],['struct','stall',13,8,3,1],['npc',6,4,'oda'],['npc',12,7,'pim'],['npc',12,4,'bette'],['npc',16,8,'pelican'],['lamp',8,7],['sign',11,2,'SALTWICK. Population: hopeful. Please wipe your boots.']] },
    '2,2': { name: 'Rakewater Beach', biome: 'shore', m: [
      'TTTTTTTTT::TTTTTT###','TT....,..::.....b###','T..b.....::..,....##','T........::...ssss##','T...,...ssssssssssss',':::::sssssssssssssss','::::ssssssssssssssss','Tsssssssssssssssssss','Tsssssss~~~~~sssssss','sssss~~~~~~~~~~~~sss','~~~~~~~~~~~~~~~~~~~~'],
      e: [['crab',12,5],['crab',15,7],['crab',5,7],['lamp',8,3]] },
    '3,2': { name: 'Wreck Cove', biome: 'shore', m: [
      '####################','####################','###...sssssssss..###','##..sssssssssssss.##','ssssssssssssssssss##','sssssssssssssssssss#','sssssssssssssssssss#','sssssssssssssssssss#','ssssssssssssssss~~~~','sssssssss~~~~~~~~~~~','~~~~~~~~~~~~~~~~~~~~'],
      e: [['struct','wreck',8,2,6,3,[[10,4],[11,4]],'d1'],['crab',5,7],['crab',14,6],['lamp',16,5],['sign',7,5,'The nameplate reads: THE PATIENT MARIGOLD. Something is scratching inside.']] }
  } },
  d1: { name: 'The Patient Marigold', w: 3, h: 3, song: 'deep', entry: '1,2', out: [3,2,10.5,5.2], rooms: {
    '1,2': { name: 'Lower Hold', m: ['#########..#########','#########LL#########','#..................#','#.p..............p.#','#....~~......~~....#','.....~~......~~.....','#....~~......~~....#','#..................#','#.p..............p.#','#..................#','#########..#########'], e: [['murk',9,4],['crab',4,8]] },
    '0,2': { name: 'Rope Locker', solve: 'clear', m: ['####################','####################','#..................#','#..p............p..#','#..~~..........~~..#','#..~~..........~~..S','#..~~..........~~..#','#..................#','#..p............p..#','#..................#','####################'], e: [['murk',7,4],['murk',11,7],['murk',8,8],['chest',9,5,'key','solved']] },
    '2,2': { name: 'Ballast Room', solve: 'plates', m: ['####################','####################','#..................#','#.....x...P........#','#..................#','.....^^.....^^.....#','#........P...^^....#','#..................#','#.....x............#','#..p............pp.#','####################'], e: [['chest',16,4,'shells25','solved'],['sign',3,3,'Stencilled on the boards: KEEP HER LEVEL. BALLAST ON BOTH PLATES.']] },
    '1,1': { name: 'Midship', m: ['#########..#########','#########GG#########','#..................#','#...~~~~....~~~~...#','#...~..~....~..~...#','....~..~....~..~....','#...~..~....~..~...#','#...~~~~....~~~~...#','#..................#','#.p..............p.#','#########..#########'], e: [['crab',9,5],['drowned',10,8]] },
    '0,1': { name: "Lampman's Berth", solve: 'clear', m: ['####################','####################','#..................#','#..i............i..#','#..................#','#.....pp....pp.....S','#..................#','#..................#','#..i............i..#','#..................#','####################'], e: [['drowned',6,3],['murk',12,8],['flit',4,6],['chest',9,3,'ember','solved']] },
    '2,1': { name: 'Dark Galley', solve: 'fire', dark: 1, m: ['#########..#########','#########SS#########','#..................#','#..i............i..#','#......~~~~~~......#','.......~~~~~~......#','#......~~~~~~......#','#..................#','#.........i........#','#p................p#','####################'], e: [['flit',14,7],['murk',15,5]] },
    '2,0': { name: 'Purser\'s Store', m: ['####################','####################','#..................#','#...^^........^^...#','#...^^........^^...#','#.......^^^^.......#','#...^^..^..^..^^...#','#...^^........^^...#','#.p..............p.#','#..................#','#########..#########'], e: [['chest',9,3,'bigkey'],['crab',4,2],['crab',14,9]] },
    '1,0': { name: 'The Bilge', solve: 'boss', boss: 'clamber', m: ['####################','####################','#..................#','#p................p#','#..................#','#..................#','#..................#','#..................#','#p................p#','#..................#','#########SS#########'], e: [] }
  } },
  d2: { name: 'The Old Hollow', w: 3, h: 3, song: 'deep', entry: '1,2', out: [1,0,10,5.2], rooms: {
    '1,2': { name: 'Taproot', m: ['#########..#########','#########BB#########','#..................#','#.i..............i.#','#.....~~....~~.....#','......~~....~~......','#.....~~....~~.....#','#..p............p..#','#..................#','#..................#','#########..#########'], e: [['murk',4,3],['murk',14,7],['flit',9,4]] },
    '0,2': { name: 'Thornbed', solve: 'clear', m: ['####################','####################','#..................#','#..................#','#....##......##....#','#..................S','#....##......##....#','#..................#','#p................p#','#pp..............pp#','####################'], e: [['spit',3,3],['spit',3,7],['husk',9,5],['flit',12,3],['chest',9,3,'key','solved']] },
    '2,2': { name: 'The Three Wicks', solve: 'fire', timed: 480, m: ['####################','####################','#..................#','#..i............i..#','#....^^......^^....#','.....^^......^^....#','#....^^......^^....#','#..................#','#.........i........#','#p................p#','####################'], e: [['chest',10,4,'candle','solved'],['sign',3,7,'Burnt into the root: THREE AT ONCE, AND QUICKLY.']] },
    '1,1': { name: 'Heartwood', m: ['#########..#########','#########GG#########','#..................#','#..##..........##..#','#..................#','...................L','#..................#','#..##..........##..#','#..................#','#.p..............p.#','#########..#########'], e: [['husk',9,4],['wisp',14,5]] },
    '2,1': { name: 'Frostroot Chamber', solve: 'clear', m: ['####################','####################','#..................#','#....p........p....#','#..................#','S..................#','#..................#','#....p........p....#','#..................#','#..................#','####################'], e: [['husk',12,3],['husk',12,7],['drowned',15,5],['chest',10,5,'chime','solved']] },
    '0,1': { name: 'Underbrook', m: ['####################','####################','#....~~~~~.........#','#....~~~~~.........#','#....~~~~~.........#','#....~~~~~..........','#....~~~~~.........#','#....~~~~~.........#','#p...~~~~~........p#','#pp..~~~~~.......pp#','####################'], e: [['chest',2,5,'bigkey'],['flit',7,4],['flit',12,7],['murk',14,3]] },
    '1,0': { name: 'The Root Throne', solve: 'boss', boss: 'grumble', m: ['####################','####################','#..................#','#p................p#','#..................#','#..................#','#..................#','#..................#','#p................p#','#..................#','#########SS#########'], e: [] }
  } },
  lh: { name: 'The Great Lamp', w: 1, h: 4, song: 'deep', entry: '0,3', out: [3,0,10,8.2], rooms: {
    '0,3': { name: 'Flooded Foyer', solve: 'fire', m: ['#########..#########','#########SS#########','#..................#','#..i............i..#','#..................#','#~~~~~~~~~~~~~~~~~~#','#~~~~~~~~~~~~~~~~~~#','#..................#','#.p..............p.#','#..................#','#########..#########'], e: [['wisp',6,3],['spit',13,3]] },
    '0,2': { name: 'The Winding Stair', solve: 'clear', m: ['#########..#########','#########SS#########','#..................#','#...##........##...#','#..................#','#........pp........#','#..................#','#...##........##...#','#..................#','#..................#','#########..#########'], e: [['drowned',5,5],['drowned',14,5],['husk',9,3],['flit',3,3],['flit',16,3]] },
    '0,1': { name: "Keeper's Watch", solve: 'plates', m: ['#########..#########','#########SS#########','#..................#','#..................#','#...^^^^....^^^^...#','#..................#','#.......P..P.......#','#..................#','#...x..........x...#','#pp..............pp#','#########..#########'], e: [['chest',3,3,'tonic'],['wisp',10,3]] },
    '0,0': { name: 'The Lamp Room', solve: 'boss', boss: 'moth', m: ['####################','####################','#..................#','#...i..........i...#','#..................#','#..................#','#..................#','#..................#','#...i..........i...#','#..................#','#########SS#########'], e: [] }
  } }
};

const NAMES = { oda: 'Oda, lampkeeper', pim: 'Pim', bette: 'Bette', fenn: 'Fenn of the marsh', pelican: 'Mr. Gullet' };
function talkTo(id, S) {
  const L = S.lens, has = k => S.f[k];
  if (id === 'oda') {
    if (has('won')) return ['Look at that. Forty years I climbed those stairs, and it never burned so bright.', 'You keep the coat. You keep the job, too, if you want it.'];
    if (!has('met')) { S.f.met = 1; return ["You're up, Tamsin. Good. The Great Lamp went out last night, and the Gloam came in with the tide.", 'Its lens is broken in three. One piece fell on the old wreck, east along the beach. One went into the Hollow, up past Hushwood.', "The third... something in the lamp room is sitting on it. I heard wings.", 'Take the lamp-pole. Tap to swing it. Hold, then let go, and it flares. And light every lamp you pass, would you?']; }
    if (L === 0) return ['The wreck first. East along the beach, then on to the cove.', 'If you run short of flame, cut the tall grass. Embers hide in it.'];
    if (L === 1) return ["One piece home. The Hollow is next: west from the meadow, then north.", 'Those brambles never liked fire.'];
    return ['Two pieces! The lighthouse door has two sockets. It will know you now.', "The strait's too deep to wade. But you've a bit of winter in your pocket, haven't you?"];
  }
  if (id === 'pim') {
    const n = lampCount(S);
    if (has('coat')) return ['Eleven lamps! I can see my own feet! I can see EVERYTHING!'];
    if (n >= 11) return { lines: ['All eleven! You did it! I waxed your coat while you were out. Four coats of wax. A coat of coats.'], loot: 'coat' };
    if (n) return [`I counted ${n} of 11 lamps lit along the coast. Do the rest and I'll make you something good.`];
    return ["There are eleven lamps along the coast and every one is out. I'm not scared. I'm just counting.", "If you find a way to carry fire, light them all. I'll make you something good."];
  }
  if (id === 'bette') return L < 1 ? ['A crab in a borrowed shell? Hard as iron. But anyone will come out if the house gets hot enough.'] : L < 2 ? ['Beetles in the moor carry their shield up front. Go round, or give them a chill.', 'And if something spits at you, swing. It hates its own medicine.'] : has('won') ? ['First morning in a week. I hung out ALL the washing.'] : ['Moths, now. You never chase a moth. You put a light on and wait.'];
  if (id === 'fenn') return L < 2 ? ['Sap is slow. Sap is patient. But sap goes brittle in the cold.', 'No, I will not explain. I live in a marsh. Being cryptic is most of my day.'] : ['She only lands where a flame is burning. Light one, then be standing next to it.'];
}
const SHOP = [
  { id: 'tonic', name: 'Ember tonic', text: 'Rekindles you once when your last flame goes out.', cost: 30 },
  { id: 'candle', name: 'Spare candle', text: 'One more flame, for good.', cost: 50 },
  { id: 'cap', name: 'Brass pole cap', text: 'Your pole hits twice as hard.', cost: 60 }
];
const LOOT = {
  key: ['key', 'A brass key', 'It opens one locked door in this place.'],
  bigkey: ['bigkey', 'The great key', 'It fits the great door, and only the great door.'],
  shells25: ['shell', '25 shells', 'Mr. Gullet in Saltwick takes these as money.'],
  shells40: ['shell', '40 shells', 'Mr. Gullet in Saltwick takes these as money.'],
  candle: ['candle', 'A spare candle', 'You can carry one more flame.'],
  ember: ['ember', 'The Ember Lantern', 'Throw fire with the item button. It lights lamps and braziers, burns brambles, and heats up anything hiding in a shell.'],
  chime: ['chime', 'The Frost Chime', 'Ring it with the item button. Water near you freezes for a few seconds, and so do most creatures. Swap items to go back to the lantern.'],
  glass: ['glass', 'A silvered mirror', 'It feeds your lantern. You hold half as much glow again.'],
  tonic: ['tonic', 'An ember tonic', 'It rekindles you once when your last flame goes out.'],
  coat: ['coat', 'The waxed coat', 'You now take half damage from everything.'],
  cap: ['cap', 'A brass pole cap', 'Your pole hits twice as hard.'],
  lens: ['shard', 'A piece of the lens', '']
};
const lampCount = S => Object.keys(S.f).filter(k => k.startsWith('lamp:')).length;
