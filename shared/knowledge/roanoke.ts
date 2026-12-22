import type { KnowledgeEntry } from './types';

export const ROANOKE: KnowledgeEntry = {
  id: 'roanoke',
  title: 'The Lost Colony of Roanoke',
  aliases: ['roanoke', 'lost colony', 'roanoke colony', 'roanoke island', 'virginia dare', 'croatoan'],
  subtitle: '115 English settlers vanished from an island, leaving one carved word',
  era: 'Roanoke Island · 1587–1590',
  region: 'americas',
  logline: 'England’s first lasting attempt to plant a colony in North America ended in silence. When Governor John White returned in 1590, every settler was gone.',
  accent: '#c9964a',
  musicMood: 'mystery',
  environment: 'forest',
  timeOfDay: 'dusk',
  map: {
    region: 'americas',
    title: 'The Atlantic crossing and Roanoke Island, 1587–1590',
    showGraticule: true,
    markers: [
      { id: 'plymouth', label: 'Plymouth, England', lat: 50.37, lng: -4.14, kind: 'origin', note: 'White sailed for supplies in late 1587' },
      { id: 'roanoke', label: 'Roanoke Island', lat: 35.92, lng: -75.67, kind: 'event', note: 'Settlement site in present-day North Carolina' },
      { id: 'croatoan', label: 'Croatoan Island', lat: 35.25, lng: -75.55, kind: 'clue', note: 'Name carved on a post; home of English allies' },
    ],
    routes: [
      {
        label: 'The return voyage, 1590',
        points: [
          [50.37, -4.14],
          [49.2, -20.0],
          [44.0, -45.0],
          [38.5, -65.0],
          [35.92, -75.67],
        ],
      },
    ],
  },
  sources: [
    { id: 'src_roa_brit', title: 'Roanoke Colony', publisher: 'Encyclopaedia Britannica', url: 'https://www.britannica.com/place/Roanoke-Colony', type: 'encyclopedia', note: 'Overview of the colony and its disappearance.' },
    { id: 'src_roa_wiki', title: 'Roanoke Colony', publisher: 'Wikipedia', url: 'https://en.wikipedia.org/wiki/Roanoke_Colony', type: 'encyclopedia', note: 'Detailed narrative of the voyages and evidence (tertiary source).' },
    { id: 'src_roa_nps', title: 'Roanoke Colony', publisher: 'U.S. National Park Service', url: 'https://www.nps.gov/fora/learn/historyculture/roanoke-colony.htm', type: 'archive', note: 'National Park Service history of the Lost Colony.' },
  ],
  facts: [
    { id: 'f_roa_1587', text: 'In 1587, about 115 English settlers arrived on Roanoke Island, in present-day North Carolina, with John White as governor.', sourceIds: ['src_roa_brit', 'src_roa_wiki'] },
    { id: 'f_roa_dare', text: 'Virginia Dare, John White’s granddaughter, was born on Roanoke Island on 18 August 1587 and was the first English child born in the Americas.', sourceIds: ['src_roa_wiki', 'src_roa_nps'] },
    { id: 'f_roa_return', text: 'White sailed to England for supplies in late 1587. War with Spain delayed his return until August 1590.', sourceIds: ['src_roa_brit', 'src_roa_wiki'] },
    { id: 'f_roa_empty', text: 'White found the settlement dismantled and deserted. There was no sign of a struggle.', sourceIds: ['src_roa_brit', 'src_roa_wiki'] },
    { id: 'f_roa_croatoan', text: 'The word CROATOAN was carved on a post, and CRO on a tree. The settlers had agreed to carve a cross if they were forced away.', sourceIds: ['src_roa_wiki', 'src_roa_nps'] },
    { id: 'f_roa_storm', text: 'Bad weather prevented White’s expedition from sailing south to search Croatoan Island, and he returned to England.', sourceIds: ['src_roa_brit', 'src_roa_wiki'] },
    { id: 'f_roa_theories', text: 'Possible explanations include assimilation with local Algonquian peoples, drought, conflict, or Spanish attack. None has been proven.', sourceIds: ['src_roa_wiki', 'src_roa_nps'] },
    { id: 'f_roa_archaeology', text: 'Archaeology on Roanoke Island and nearby Croatoan (Hatteras) has found European objects, but no inscription or grave has settled the colonists’ fate.', sourceIds: ['src_roa_wiki', 'src_roa_nps'] },
    { id: 'f_roa_first', text: 'An earlier, abandoned English garrison had occupied Roanoke from 1585 to 1586, before the 1587 colony arrived.', sourceIds: ['src_roa_brit', 'src_roa_wiki'] },
  ],
  beats: [
    {
      key: 'title', template: 'title', chapter: 'PROLOGUE', title: 'The Lost Colony of Roanoke', kicker: 'ROANOKE ISLAND · 1590',
      narration: 'Roanoke Island, North America, 1590. An English governor returns after three years. His colony has vanished.',
      onScreenText: 'A ChronoMyst Investigation', environment: 'forest', timeOfDay: 'dusk', camera: 'push-in', particles: 'mist', fog: 0.5,
      characterIds: [], sfx: 'boom', transition: 'fade',
      check: { claim: 'When John White returned to Roanoke in 1590, the colony had disappeared.', verdict: 'supported', explanation: 'White returned on 18 August 1590 and found the settlement abandoned.', sourceIds: ['src_roa_brit', 'src_roa_wiki'] },
    },
    {
      key: 'settlement', template: 'narrative', chapter: 'CHAPTER I', title: 'A Colony on the Edge', kicker: 'THE ARRIVAL · 1587',
      narration: n: 'In 1587, about one hundred and fifteen English settlers arrived on Roanoke Island. John White was their governor. Weeks later, he sailed back to England for supplies.',
      environment: 'forest', timeOfDay: 'day', camera: 'pan-right', particles: 'mist', fog: 0.2, characterIds: ['char_white'], characterPose: 'point', expression: 'stern', characterX: 0.72, preferredSide: 'left', sfx: 'whoosh', transition: 'fade',
      check: { claim: 'About 115 English settlers landed on Roanoke Island in 1587 under Governor John White.', verdict: 'supported', explanation: 'The 1587 expedition established a colony of roughly 115 people with White as governor.', sourceIds: ['src_roa_brit', 'src_roa_wiki'] },
    },
    {
      key: 'virginia', template: 'character', chapter: 'CHAPTER II', title: 'John White', kicker: 'GOVERNOR –ARTIST – 1587–1590',
      narration: 'On August eighteenth, 1587, John White’s granddaughter Virginia Dare was born. She was the first English child born in the Americas. White would never see her again.',
      onScreenText: 'GRANDFATHER OF VIRGINIA DARE, THE FIRST ENGLISH CHILD BORN IN THE AMERICAS', environment: 'forest', timeOfDay: 'dusk', camera: 'push-in', particles: 'mist', fog: 0.2, characterIds: ['char_white'], characterPose: 'think', expression: 'sorrowful', characterX: 0.7, [preferredSide: 'left', sfx: 'chime', transition: 'fade',
      check: { claim: 'Virginia Dare, John White¡s' granddaughter, was born on Roanoke Island on 18 August 1587.', verdict: 'supported', explanation: 'Virginia Dare is recorded as the first English child born in the Americas; White never saw her again after leaving for England.', sourceIds: ['src_roa_wiki', 'src_roa_nps'] },
    },
    {
       key: 'map', template: 'map', chapter: 'CHAPTER III', title: 'The Return', kicker: 'THREE YEARS LATER',
      narration: 'War with Spain delayed White’s return until August 1590. He found the settlement dismantled, the houses taken down, and no sign of struggle.',
      environment: 'forest', timeOfDay: 'dusk', camera: 'push-in', particles: 'mist', fog: 0.15, symbol: 'compass', characterIds: [], preferredSide: 'center', sfx: 'shimmer', transition: 'fade',
      check: { claim: 'John White returned to Roanoke in August 1590 and found the settlement dismantled and abandoned.', verdict: 'supported', explanation: 'White reached Roanoke on 18 August 1590; the site was deserted and the buildings had been taken down.', sourceIds: ['src_roa_brit', 'src_roa_wiki'] },
    },
    {
      key: 'evidence', template: 'evidence', chapter: 'CHAPTER IV', title: 'One Carved Word', kicker: 'WHAT WAS LEFT BEHIND',
      narration: 'The colonists had agreed to carve a cross if they were forced to leave. No cross was found. Instead, the word Croatoan was carved on a post, and Cro on a tree.',
      onScreenText: 'CROATOAN', environment: 'forest', timeOfDay: 'dusk', camera: 'push-in', particles: 'mist', fog: 0.25, symbol: 'letter',
      characterIds: [], preferredSide: 'left', sourceLabel: 'National Park Service · Britannica', sfx: 'page', transition: 'fade',
      check: { claim: 'CROATOAN was carved on a post and CRO on a tree, with no cross carved as a distress signal.', verdict: 'supported', explanation: 'White’s account records the carved words and the agreed cross signal; no cross was found.', sourceIds: ['src_roa_wiki', 'src_roa_nps'] },
    },
    {
      key: 'theories', template: 'narrative', chapter: 'CHAPTER V', title: 'What Happened?', kicker: 'THE OPEN FILE',
      narration: 'Croatoan was an island to the south, home to allies of the English. Had the colonists moved there? Storms stopped White from searching. Assimilation, drought, and attack remain possible, but the evidence is inconclusive.',
      environment: 'catacomb', timeOfDay: 'night', camera: 'crane-up', particles: 'dust', fog: 0.3, symbol: 'letter', characterIds: [], preferredSide: 'left', sfx: 'pulse', transition: 'fade',
      check: { claim: 'The Roanoke colonists may have moved to Croatoan Island, but no explanation has been proven.', verdict: 'partly-supported', explanation: 'The carved word points toward Croatoan, but storms prevented a search and archaeology has not resolved the colonists’ fate.', sourceIds: ['src_roa_wiki', 'src_roa_nps'] },
    },
    {
      key: 'finale', template: 'finale', chapter: 'EPILOGUE', title: 'History Has Secrets.', kicker: 'CHRONOMYST',
      narration: 'One hundred and fifteen people stepped out of the record. The Lost Colony remains one of history’s most haunting disappearances.',
      onScreenText: 'We uncover them.', environment: 'forest', timeOfDay: 'night', camera: 'pull-out', particles: 'stars', fog: 0.35, characterIds: ['char_white'], characterPose: 'stand', expression: 'sorrowful', characterX: 0.75, preferredSide: 'left', sfx: 'chime', transition: 'dip-to-black',
      check: { claim: 'The fate of the Roanoke colonists remains unknown.', verdict: 'supported', explanation: 'No definitive evidence establishes what happened to the colonists after 1587.', sourceIds: ['src_roa_brit', 'src_roa_wiki'] },
    },
  ],
};
