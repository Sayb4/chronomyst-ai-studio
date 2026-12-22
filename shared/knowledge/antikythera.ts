import type { KnowledgeEntry } from './types';

export const ANTIKYTHERA: KnowledgeEntry = {
  id: 'antikythera',
  title: 'The Antikythera Mechanism',
  aliases: ['antikythera', 'antikythera mechanism', 'antikythera device', 'ancient computer', 'greek computer', 'sponge diver'],
  subtitle: 'A bronze machine from the deep sea that mapped the heavens',
  era: 'Antikythera, Greece · c. 2nd century BCE',
  region: 'mediterranean',
  logline: 'Divers recovered a corroded bronze device from a Roman-era shipwreck in 1901. It turned out to be a geared astronomical computer, far more complex than anything else known from antiquity.',
  accent: '#d4a44e',
  musicMood: 'wonder',
  environment: 'sea',
  timeOfDay: 'day',
  map: {
    region: 'mediterranean',
    title: 'The Aegean world and the Antikythera shipwreck',
    showGraticule: true,
    markers: [
      { id: 'symi', label: 'Symi', lat: 36.6, lng: 27.84, kind: 'origin', note: 'Home of the sponge divers' },
      { id: 'antikythera', label: 'Antikythera', lat: 35.86, lng: 23.31, kind: 'event', note: 'Wreck discovered in 1900' },
      { id: 'athens', label: 'Athens', lat: 37.98, lng: 23.73, kind: 'clue', note: 'National Archaeological Museum' },
      { id: 'rome', label: 'Rome', lat: 41.9, lng: 12.5, kind: 'destination', note: 'Likely destination of the cargo' },
    ],
    routes: [
      {
        label: 'Voyage of the wrecked ship',
        points: [
          [36.6, 27.84],
          [36.1, 25.5],
          [35.86, 23.31],
          [36.6, 19.0],
          [38.2, 14.5],
          [41.2, 12.6],
          [41.9, 12.5],
        ],
      },
    ],
  },
  sources: [
    { id: 'src_ant_brit', title: 'Antikythera mechanism', publisher: 'Encyclopaedia Britannica', url: 'https://www.britannica.com/topic/Antikythera-mechanism', type: 'encyclopedia', note: 'Overview of the device, its discovery and purpose.' },
    { id: 'src_ant_wiki', title: 'Antikythera mechanism', publisher: 'Wikipedia', url: 'https://en.wikipedia.org/wiki/Antikythera_mechanism', type: 'encyclopedia', note: 'Detailed summary of research and scholarship (tertiary source).' },
    { id: 'src_ant_nature', title: 'A Model of the Cosmos in the ancient Greek Antikythera Mechanism', publisher: 'Scientific Reports (Nature Portfolio)', year: '2021', url: 'https://www.nature.com/articles/s41598-021-84310-w', type: 'journal', note: 'Peer-reviewed reconstruction of the front display.' },
  ],
  facts: [
    { id: 'f_ant_discovery', text: 'Sponge divers from Symi found the shipwreck off Antikythera in 1900. The corroded mechanism was retrieved in 1901.', sourceIds: ['src_ant_wiki', 'src_ant_brit'] },
    { id: 'f_ant_date', text: 'The wreck and its cargo are usually dated to around the first century BCE; the mechanism itself is generally dated to the 2nd century BCE.', sourceIds: ['src_ant_nature', 'src_ant_wiki'] },
    { id: 'f_ant_gears', text: 'At least 30 bronze gear wheels survive in the fragments, a level of geared complexity otherwise unknown from the ancient Greek world.', sourceIds: ['src_ant_wiki', 'src_ant_brit'] },
    { id: 'f_ant_calendars', text: 'The mechanism\u2019s dials tracked the Metonic 19-year calendar and the 76-year Callippic cycle.', sourceIds: ['src_ant_wiki', 'src_ant_brit'] },
    { id: 'f_ant_eclipse', text: 'A Saros dial was used to predict lunar and solar eclipses.', sourceIds: ['src_ant_wiki', 'src_ant_nature'] },
    { id: 'f_ant_games', text: 'The back dials include an Olympiad display counting the four-year cycle of Greek athletic games.', sourceIds: ['src_ant_wiki', 'src_ant_brit'] },
    { id: 'f_ant_cosmos', text: 'A 2021 peer-reviewed reconstruction proposed that the front display showed the Sun, Moon and planets moving through a ring-based model of the cosmos.', sourceIds: ['src_ant_nature', 'src_ant_wiki'] },
    { id: 'f_ant_archimedes', text: 'Some scholars link the machine\u2019s design to the Syracusan tradition associated with Archimedes, but its maker is unknown.', sourceIds: ['src_ant_wiki', 'src_ant_brit'] },
    { id: 'f_ant_ship', text: 'The wreck yielded bronze and marble statues, glassware, coins and other luxury cargo, suggesting a ship carrying goods westward, possibly to Rome.', sourceIds: ['src_ant_wiki', 'src_ant_brit'] },
  ],
  beats: [
    {
      key: 'title', template: 'title', chapter: 'PROLOGUE', title: 'The Antikythera Mechanism', kicker: 'AEGEAN SEA \u00b7 1901',
      narration: 'In 1901, sponge divers raised a corroded lump of bronze from a Roman-era shipwreck near the Greek island of Antikythera.',
      onScreenText: 'A ChronoMyst Investigation', environment: 'sea', timeOfDay: 'day', camera: 'push-in', particles: 'mist', fog: 0.4, weather: 'wind', symbol: 'astrolabe',
      characterIds: [], sfx: 'boom', transition: 'fade',
      check: { claim: 'The Antikythera mechanism was retrieved from a shipwreck near Antikythera in 1901.', verdict: 'supported', explanation: 'Greek sponge divers found the wreck in 1900 and recovered the mechanism among its cargo in 1901.', sourceIds: ['src_ant_wiki', 'src_ant_brit'] },
    },
  ],
};
