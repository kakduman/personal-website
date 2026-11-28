// The attribute table. Written once, offline; the game only ever compares these numbers.
// Each axis: items are [name, value]. `scale` says how distance between two values is
// measured ('log' = ratio, 'linear' = difference, 'logK' = ratio of absolute temperature).
// gapStart/gapEnd: how far apart (in scale units) a dealt card must be from every card
// already on the line, for the first and the last card of a run.

const MIN = 60, H = 3600, D = 86400, Y = 31557600;

export const AXES = [
  {
    id: 'weight', less: 'lighter', more: 'heavier', name: 'Weight', low: 'Lightest', high: 'Heaviest', fmt: 'kg',
    scale: 'log', gapStart: 0.9, gapEnd: 0.12,
    items: [
      ['Paperclip', 0.001], ['Penny', 0.0025], ['AA battery', 0.023], ['Golf ball', 0.046],
      ['Tennis ball', 0.058], ['Baseball', 0.145], ['Smartphone', 0.19], ['Can of soda', 0.39],
      ['Basketball', 0.62], ['Litre of milk', 1.03], ['Brick', 2.3], ['House cat', 4.5],
      ['Bowling ball', 6.5], ['Watermelon', 9], ['Gold bar', 12.4], ['Microwave oven', 14],
      ['Golden retriever', 30], ['Washing machine', 75], ['Giant panda', 100], ['Lion', 190],
      ['Upright piano', 230], ['Polar bear', 450], ['Dairy cow', 700], ['Giraffe', 1200],
      ['Hippopotamus', 1500], ['Pickup truck', 2500], ['African elephant', 6000],
      ['School bus', 11000], ['Humpback whale', 30000], ['Battle tank', 62000],
      ['Blue whale', 150000], ['Statue of Liberty', 204000], ['Jumbo jet, fully loaded', 400000],
      ['Space Shuttle at launch', 2000000], ['Eiffel Tower', 10100000], ['Titanic', 52000000],
      ['Empire State Building', 331000000], ['Great Pyramid of Giza', 6000000000],
    ],
  },
  {
    id: 'speed', less: 'slower', more: 'faster', name: 'Top speed', low: 'Slowest', high: 'Fastest', fmt: 'kmh',
    scale: 'log', gapStart: 0.9, gapEnd: 0.12,
    items: [
      ['Garden snail', 0.05], ['Mars rover', 0.14], ['Sloth', 0.27], ['Greenland shark', 2.6],
      ['Person walking', 5], ['Olympic swimmer', 8.6], ['Chicken', 14], ['Marathon record pace', 21],
      ['Golf cart', 24], ['Falling raindrop', 32], ['African elephant', 40], ['Usain Bolt', 44],
      ['Grizzly bear', 56], ['Racehorse', 70], ['Cheetah', 110], ['Fastest baseball pitch', 170],
      ['Skydiver in freefall', 200], ['Fastest tennis serve', 263], ['Bullet train', 320],
      ['Formula 1 car', 370], ['Peregrine falcon dive', 390], ['Jumbo jet', 990],
      ['Speed of sound', 1235], ['Concorde', 2180], ['Rifle bullet', 3300],
      ['International Space Station', 27600], ['Apollo capsule on re-entry', 39900],
      ['Voyager 1', 61000], ['Earth around the Sun', 107000], ['Parker Solar Probe', 690000],
      ['Light', 1080000000],
    ],
  },
  {
    id: 'lifespan', less: 'shorter-lived', more: 'longer-lived', name: 'Lifespan', low: 'Shortest-lived', high: 'Longest-lived', fmt: 'years',
    scale: 'log', gapStart: 0.8, gapEnd: 0.12,
    items: [
      ['Adult mayfly', 0.003], ['Housefly', 0.077], ['Worker honeybee', 0.12], ['Common octopus', 1.5],
      ['House mouse', 2], ['Hummingbird', 4], ['Guinea pig', 6], ['Chicken', 8], ['Rabbit', 9],
      ['Dog', 12], ['House cat', 15], ['Periodical cicada', 17], ['Bald eagle', 20],
      ['Queen termite', 25], ['Horse', 28], ['Gorilla', 38], ['Macaw', 50],
      ['African elephant', 65], ['Human', 73], ['Blue whale', 85], ['Giant tortoise', 150],
      ['Bowhead whale', 200], ['Greenland shark', 300], ['Ocean quahog clam', 400],
      ['Giant sequoia', 3000], ['Bristlecone pine', 4800],
    ],
  },
  {
    id: 'count', less: 'fewer', more: 'more', name: 'How many exist on Earth', low: 'Fewest', high: 'Most', fmt: 'count',
    scale: 'log', gapStart: 1.2, gapEnd: 0.35,
    items: [
      ['Mona Lisas', 1], ['Northern white rhinos', 2], ['Vaquita porpoises', 10],
      ['Aircraft carriers', 47], ['Countries', 195], ['Kakapo parrots', 250],
      ['Nuclear power reactors', 440], ['Stradivarius instruments', 650],
      ['Mountain gorillas', 1060], ['Wild giant pandas', 1860], ['Billionaires', 2780],
      ['Wild tigers', 5000], ['Living languages', 7100], ['Nuclear warheads', 12100],
      ['Blue whales', 15000], ['Lions', 23000], ['Commercial airliners', 28000],
      ["McDonald's restaurants", 42000], ['Giraffes', 117000], ['Chimpanzees', 250000],
      ['African elephants', 415000], ['Kangaroos', 40000000], ['Horses', 60000000],
      ['Pet cats', 600000000], ['Dogs', 900000000], ['Cattle', 1500000000],
      ['Humans', 8100000000], ['Chickens', 26000000000], ['Trees', 3e12],
      ['Ants', 2e16], ['Insects', 1e19], ['Bacteria', 5e30],
    ],
  },
  {
    id: 'height', less: 'shorter', more: 'taller', name: 'Height', low: 'Shortest', high: 'Tallest', fmt: 'm',
    scale: 'log', gapStart: 0.8, gapEnd: 0.1,
    items: [
      ['Lego minifigure', 0.04], ['Soda can', 0.122], ['Pencil', 0.19], ['Wine bottle', 0.3],
      ['Bowling pin', 0.38], ['Traffic cone', 0.71], ['Emperor penguin', 1.1], ['Refrigerator', 1.75],
      ['Basketball hoop', 3.05], ['Giraffe', 5.5], ['Telephone pole', 12], ['Great Sphinx', 20],
      ['Christ the Redeemer', 30], ['Niagara Falls', 51], ['Taj Mahal', 73],
      ['Statue of Liberty', 93], ['Saturn V rocket', 111], ['Great Pyramid of Giza', 139],
      ['Washington Monument', 169], ['Golden Gate Bridge towers', 227], ['Eiffel Tower', 330],
      ['Empire State Building', 443], ['CN Tower', 553], ['Burj Khalifa', 828],
      ['Grand Canyon, rim to river', 1829], ['Mount Fuji', 3776], ['Kilimanjaro', 5895],
      ['Mount Everest', 8849], ['Olympus Mons on Mars', 21900], ['Edge of space', 100000],
      ['Space Station orbit', 408000],
    ],
  },
  {
    // Anything with a well-established date, mixed so gut feeling is often wrong
    // (Oxford is older than the Aztec capital; the fax machine is older than the telephone).
    id: 'year', less: 'earlier', more: 'later', name: 'Which came first', low: 'Earliest', high: 'Latest', fmt: 'year',
    scale: 'linear', gapStart: 150, gapEnd: 4,
    items: [
      ['The wheel', -3500], ['Great Pyramid of Giza', -2560], ['Last woolly mammoths die out', -2000],
      ['First Olympic Games', -776], ['Rome founded', -753], ['First coins', -600], ['Cleopatra born', -69],
      ['First vending machine', 50], ['Paper', 105], ['Chess', 600], ['Vikings raid Lindisfarne', 793],
      ['Gunpowder', 850], ['University of Bologna', 1088], ['Oxford University', 1096],
      ['Leaning Tower of Pisa begun', 1173], ['Magna Carta', 1215], ['Eyeglasses', 1286],
      ['Aztecs found Tenochtitlan', 1325], ['Black Death reaches Europe', 1347], ['Printing press', 1440],
      ['Machu Picchu built', 1450], ['Columbus reaches the Americas', 1492], ['Bristle toothbrush', 1498],
      ['Mona Lisa begun', 1503], ['Pencil', 1564], ['Flush toilet', 1596], ['Telescope', 1608],
      ['Harvard University', 1636], ['Isaac Newton born', 1643], ['Piano', 1700],
      ['US Declaration of Independence', 1776], ['Hot air balloon flight', 1783], ['Guillotine', 1792],
      ['Battery', 1800], ['Bicycle', 1817], ['Photograph', 1826], ['Telegraph', 1837], ['Fax machine', 1843],
      ['Safety pin', 1849], ['Toilet paper sold in packs', 1857], ['London Underground opens', 1863],
      ['Dynamite', 1867], ['Traffic light', 1868], ['Blue jeans', 1873], ['Telephone', 1876],
      ['Light bulb', 1879], ['Coca-Cola', 1886], ['Eiffel Tower', 1889], ['Nintendo founded', 1889],
      ['Basketball', 1891], ['Airplane', 1903], ['Titanic sinks', 1912], ['Zipper', 1913],
      ['Crossword puzzle', 1913], ['Band-Aid', 1920], ['Sliced bread', 1928], ['Mickey Mouse', 1928],
      ['Penicillin', 1928], ['Pluto discovered', 1930], ['Last Tasmanian tiger dies', 1936],
      ['Ballpoint pen', 1938], ['Microwave oven', 1945], ['Credit card', 1950], ['Frisbee', 1957],
      ['Lego brick', 1958], ['Barbie', 1959], ['ATM', 1967], ['Moon landing', 1969], ['Email', 1971],
      ['Pong', 1972], ["Rubik's Cube", 1974], ['Walkman', 1979], ['Tetris', 1984], ['World Wide Web', 1989],
      ['DVD', 1996], ['Google', 1998], ['Wikipedia', 2001], ['Facebook', 2004], ['YouTube', 2005],
      ['iPhone', 2007], ['Bitcoin', 2009], ['Instagram', 2010], ['ChatGPT', 2022],
    ],
  },
  {
    id: 'duration', less: 'quicker', more: 'longer', name: 'How long it takes', low: 'Quickest', high: 'Longest', fmt: 'seconds',
    scale: 'log', gapStart: 1.0, gapEnd: 0.15,
    items: [
      ['Camera flash', 0.001], ['Hummingbird wingbeat', 0.0125], ['Blink of an eye', 0.3],
      ['Light from the Moon to Earth', 1.28], ['100 m world record', 9.58],
      ['Kentucky Derby', 120], ['Pop song', 200], ['Light from the Sun to Earth', 499],
      ['Sitcom episode', 22 * MIN], ['Soccer match', 90 * MIN], ['Marathon world record', 7235],
      ['The film Titanic', 194 * MIN], ['Flight, New York to London', 7 * H],
      ["Lindbergh's Atlantic flight", 33.5 * H], ['Apollo 11 mission', 8.1 * D],
      ['Tour de France', 23 * D], ['Moon orbiting Earth', 27.3 * D], ['Mayflower voyage', 66 * D],
      ['Human pregnancy', 280 * D], ['Elephant pregnancy', 645 * D],
      ["Magellan's voyage round the world", 1082 * D], ['World War II', 6 * Y],
      ['Jupiter orbiting the Sun', 11.86 * Y], ['Saturn orbiting the Sun', 29.46 * Y],
      ["Halley's Comet orbit", 76 * Y], ['Building Notre-Dame', 182 * Y],
      ['Half-life of carbon-14', 5730 * Y], ['Sun orbiting the galaxy', 230e6 * Y],
      ['Age of the universe', 13.8e9 * Y],
    ],
  },
  {
    id: 'temp', less: 'colder', more: 'hotter', name: 'Temperature', low: 'Coldest', high: 'Hottest', fmt: 'celsius',
    scale: 'logK', gapStart: 0.45, gapEnd: 0.03,
    items: [
      ['Liquid helium', -269], ['Surface of Pluto', -230], ['Liquid nitrogen', -196],
      ['Coldest day ever recorded', -89], ['Dry ice', -78.5], ['Home freezer', -18],
      ['Refrigerator', 4], ['Human body', 37], ['Hottest day ever recorded', 56.7],
      ['Boiling water', 100], ['Baking oven', 180], ['Paper catching fire', 233],
      ['Melting lead', 327], ['Surface of Venus', 464], ['Melting aluminium', 660],
      ['Melting gold', 1064], ['Melting iron', 1538], ['Melting tungsten', 3422],
      ['Surface of the Sun', 5500], ['Lightning bolt', 27700], ['Core of the Sun', 15000000],
    ],
  },
];

const WORDS = [[1e30, 'nonillion'], [1e18, 'quintillion'], [1e15, 'quadrillion'], [1e12, 'trillion'], [1e9, 'billion'], [1e6, 'million']];

function num(v) {
  const a = Math.abs(v);
  for (const [n, w] of WORDS) if (a >= n) return `${+(v / n).toPrecision(3)} ${w}`;
  if (a >= 100) return Math.round(v).toLocaleString('en-US');
  return String(+v.toPrecision(a >= 10 ? 3 : 2));
}

export function formatValue(fmt, v) {
  switch (fmt) {
    case 'kg':
      if (v < 1) return `${num(v * 1000)} g`;
      if (v < 1000) return `${num(v)} kg`;
      return `${num(v / 1000)} tonnes`;
    case 'kmh': return `${num(v)} km/h`;
    case 'years':
      if (v < 0.05) return `${num(v * 365)} day${Math.round(v * 365) === 1 ? '' : 's'}`;
      if (v < 1) return `${num(v * 52)} weeks`;
      return `${num(v)} years`;
    case 'count': return num(v);
    case 'm':
      if (v < 1) return `${num(v * 100)} cm`;
      if (v < 10000) return `${num(v)} m`;
      return `${num(v / 1000)} km`;
    case 'year': return v < 0 ? `${-v} BC` : String(v);
    case 'seconds':
      if (v < 0.1) return `${num(v * 1000)} ms`;
      if (v < 100) return `${num(v)} s`;
      if (v < 2 * H) return `${num(v / MIN)} min`;
      if (v < 2 * D) return `${num(v / H)} hours`;
      if (v < Y) return `${num(v / D)} days`;
      return `${num(v / Y)} years`;
    case 'celsius': return `${num(v)} °C`;
  }
  return String(v);
}
