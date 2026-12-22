import type { KnowledgeEntry } from './types';

export const PRINCES_IN_TOWER: KnowledgeEntry = {
  id: 'princes-tower',
  title: 'The Princes in the Tower',
  aliases: ['princes in the tower', 'princes tower', 'edward v', 'edward the fifth', 'richard iii', 'richard the third', 'tower princes'],
  subtitle: 'Two boys entered the Tower of London. England never saw them again.',
  era: 'London, England · 1483',
  region: 'british-isles',
  logline: 'After the sudden death of Edward IV, his two young sons were lodged in the Tower of London. They disappeared during the reign of their uncle, Richard III.',
  accent: '#cfa24e',
  musicMood: 'somber',
  environment: 'catacomb',
  timeOfDay: 'night',
  map: {
    region: 'british-isles',
    title: 'England in 1483: Ludlow, London and the Tower',
    showGraticule: true,
    markers: [
      { id: 'ludlow', label: 'Ludlow', lat: 52.37, lng: -2.72, kind: 'origin', note: 'Edward V’s household in Wales' },
      { id: 'london', label: 'London', lat: 51.51, lng: -0.09, kind: 'event', note: 'The Tower of London' },
      { id: 'westminster', label: 'Westminster', lat: 51.5, lng: -0.13, kind: 'clue', note: 'Royal government and abbey' },
      { id: 'sheriffhutton', label: 'Sheriff Hutton', lat: 54.09, lng: -0.93, kind: 'clue', note: 'Yorkist stronghold in the north' },
    ],
    routes: [
      {
        label: 'Edward V’s journey to London',
        points: [
          [52.37, -2.72],
          [52.15, -1.9],
          [51.9, -0.85],
          [51.51, -0.09],
        ],
      },
      {
        label: 'Richard of York’s route to the Tower',
        points: [
          [54.09, -0.93],
          [53.2, -1.2],
          [52.3, -0.7],
          [51.51, -0.09],
        ],
      },
    ],
  },
  sources: [
    { id: 'src_pt_brit_edward', title: 'Edward V', publisher: 'Encyclopaedia Britannica', url: 'https://www.britannica.com/biography/Edward-V', type: 'encyclopedia', note: 'Biography of Edward V and his disappearance.' },
    { id: 'src_pt_brit_richard', title: 'Richard III', publisher: 'Encyclopaedia Britannica', url: 'https://www.britannica.com/biography/Richard-III-king-of-England', type: 'encyclopedia', note: 'Reign of Richard III and the fate of his nephews.' },
    { id: 'src_pt_wiki', title: 'Princes in the Tower', publisher: 'Wikipedia', url: 'https://en.wikipedia.org/wiki/Princes_in_the_Tower', type: 'encyclopedia', note: 'Summary of sources, theories and the 1933 examination (tertiary source).' },
  ],
  facts: [
    { id: 'f_pt_ages', text: 'Edward V was twelve years old and his brother Richard of Shrewsbury, Duke of York, was nine when they were placed in the Tower of London in 1483.', sourceIds: ['src_pt_brit_edward', 'src_pt_wiki'] },
    { id: 'f_pt_protector', text: 'After Edward IV’s sudden death, his brother Richard, Duke of Gloucester, was named Lord Protector.', sourceIds: ['src_pt_brit_richard', 'src_pt_wiki'] },
    { id: 'f_pt_crown', text: 'In June 1483, Parliament declared Edward IV’s marriage invalid and his sons illegitimate, and Richard III was offered the crown.', sourceIds: ['src_pt_brit_richard', 'src_pt_wiki'] },
    { id: 'f_pt_lastseen', text: 'The boys were seen less often during the summer of 1483 and then disappeared from the historical record.', sourceIds: ['src_pt_wiki', 'src_pt_brit_edward'] },
    { id: 'f_pt_tudor', text: 'After Richard III died at Bosworth in 1485, Henry VII became king. Pretenders later claimed to be the younger prince; Perkin Warbeck was executed in 1499.', sourceIds: ['src_pt_wiki'] },
    { id: 'f_pt_tyrrell', text: 'In 1502, Sir James Tyrrell was said to have confessed to arranging the boys’ deaths, but the confession was made under arrest and its details are disputed.', sourceIds: ['src_pt_wiki'] },
    { id: 'f_pt_bones', text: 'In 1674, workmen found two small skeletons beneath a staircase in the Tower. Charles II had the bones placed in Westminster Abbey.', sourceIds: ['src_pt_wiki'] },
    { id: 'f_pt_1933', text: 'The bones were examined in 1933 and judged consistent with the princes’ ages, but no DNA test has been conducted.', sourceIds: ['src_pt_wiki'] },
    { id: 'f_pt_debate', text: 'Historians disagree about Richard III’s responsibility; both his defenders and critics rely on incomplete and later sources.', sourceIds: ['src_pt_brit_richard', 'src_pt_wiki'] },
  ],
  beats: [
    {
      key: 'title', template: 'title', chapter: 'PROLOGUE', title: 'The Princes in the Tower', kicker: 'LONDON · 1483',
      narration: 'London, 1483. Two boys stand between their uncle and the English crown. They enter the Tower of London. They are never seen again.',
      onScreenText: 'A ChronoMyst Investigation', environment: 'catacomb', timeOfDay: 'night', camera: 'push-in', particles: 'dust', fog: 0.5, symbol: 'crown',
      characterIds: [], sfx: 'boom', transition: 'fade',
      check: { claim: 'Edward V and his brother Richard disappeared after entering the Tower of London in 1483.', verdict: 'supported', explanation: 'The two princes were lodged in the Tower in 1483 and vanished from reliable records soon after.', sourceIds: ['src_pt_brit_edward', 'src_pt_wiki'] },
    },
    {
      key: 'boys', template: 'narrative', chapter: 'CHAPTER I', title: 'Two Boys, One Crown', kicker: 'THE SUCCESSION · 1483',
      narration: 'Edward the Fifth was twelve. His brother Richard was nine. After their father’s sudden death, their uncle was named Protector. Parliament then declared the boys illegitimate and gave the crown to Richard.',
      environment: 'catacomb', timeOfDay: 'dusk', camera: 'pan-right', particles: 'dust', fog: 0.25, symbol: 'crown', characterIds: ['char_edward'], characterPose: 'stand', expression: 'worried', characterX: 0.72, preferredSide: 'left', sfx: 'whoosh', transition: 'fade',
      check: { claim: 'Edward V was twelve and his brother Richard was nine when their uncle became Protector and then took the crown.', verdict: 'supported', explanation: 'The ages and the 1483 succession crisis are well documented; Parliament declared the princes illegitimate.', sourceIds: ['src_pt_brit_edward', 'src_pt_brit_richard'] },
    },
    {
      key: 'map', template: 'map', chapter: 'CHAPTER II', title: 'The Road to the Tower', kicker: 'ENGLAND · 1483',
      narration: 'Edward was brought from Ludlow. The younger Richard joined him in London. They were seen playing in the Tower grounds, then they faded from view.',
      environment: 'catacomb', timeOfDay: 'night', camera: 'push-in', particles: 'dust', fog: 0.15, symbol: 'compass', characterIds: [], preferredSide: 'center', sfx: 'shimmer', transition: 'fade',
      check: { claim: 'Edward V travelled from Ludlow to London, and his brother Richard later joined him in the Tower.', verdict: 'supported', explanation: 'Edward was brought from his Welsh household at Ludlow; Richard joined him in London in June 1483.', sourceIds: ['src_pt_brit_edward', 'src_pt_wiki'] },
    },
    {
      key: 'richard', template: 'character', chapter: 'CHAPTER III', title: 'Richard III', kicker: 'KING OF ENGLAND · 1483–1485',
      narration: 'Richard the Third had sworn loyalty to his nephews. As king, he had the strongest motive to remove them. Whether he gave the order is one of history’s most disputed questions.',
      onScreenText: 'PROTECTOR, THEN KING · HIS ROLE REMAINS DISPUTED', environment: 'catacomb', timeOfDay: 'dusk', camera: 'push-in', particles: 'dust', fog: 0.2, characterIds: ['char_richard3'], characterPose: 'think', expression: 'stern', characterX: 0.7, preferredSide: 'left', sfx: 'chime', transition: 'fade',
      check: { claim: 'Richard III had a strong motive to remove his nephews, but whether he ordered their deaths is disputed.', verdict: 'supported', explanation: 'His accession removed the boys from the succession; historians still disagree on his personal responsibility.', sourceIds: ['src_pt_brit_richard', 'src_pt_wiki'] },
    },
    {
      key: 'bones', template: 'evidence', chapter: 'CHAPTER IV', title: 'The Bones Beneath the Stairs', kicker: 'THE PHYSICAL EVIDENCE',
      narration: 'In 1674, workmen found two small skeletons beneath a staircase in the Tower. Charles II had the bones placed in Westminster Abbey. In 1933, the bones were examined, but they have never been DNA-tested.',
      onScreenText: 'Found 1674 · Examined 1933 · Never DNA-tested', environment: 'catacomb', timeOfDay: 'night', camera: 'push-in', particles: 'dust', fog: 0.25, symbol: 'skull',
      characterIds: [], preferredSide: 'left', sourceLabel: 'Wikipedia · Encyclopaedia Britannica', sfx: 'page', transition: 'fade',
      check: { claim: 'Two small skeletons were found in the Tower in 1674, examined in 1933, and have not been DNA-tested.', verdict: 'supported', explanation: 'The bones were found in 1674, moved to Westminster Abbey, examined in 1933 and have not been re-examined with DNA.', sourceIds: ['src_pt_wiki'] },
    },
    {
      key: 'aftermath', template: 'narrative', chapter: 'CHAPTER V', title: 'Rivals and Rumours', kicker: 'THE TUDOR AFTERMATH',
      narration: 'In 1485, Richard died at Bosworth. Henry Tudor became king. Pretenders later claimed to be the younger prince. In 1502, Sir James Tyrrell allegedly confessed to the murders, but the record is uncertain.',
      environment: 'city', timeOfDay: 'dusk', camera: 'crane-up', particles: 'embers', fog: 0.3, symbol: 'letter', characterIds: [], preferredSide: 'left', sfx: 'pulse', transition: 'fade',
      check: { claim: 'After Richard III’s death at Bosworth, pretenders claimed to be the younger prince, and Sir James Tyrrell was allegedly said to have confessed in 1502.', verdict: 'partly-supported', explanation: 'The Tudor succession and pretenders are documented; Tyrrell’s confession comes through a later account and its reliability is debated.', sourceIds: ['src_pt_wiki', 'src_pt_brit_richard'] },
    },
    {
      key: 'finale', template: 'finale', chapter: 'EPILOGUE', title: 'History Has Secrets.', kicker: 'CHRONOMYST',
      narration: 'Two skeletons. One missing confession. Five centuries later, the question remains. Did Richard the Third order the murder of his nephews?',
      onScreenText: 'We uncover them.', environment: 'catacomb', timeOfDay: 'night', camera: 'pull-out', particles: 'dust', fog: 0.4, symbol: 'crown', characterIds: ['char_edward'], characterPose: 'stand', expression: 'sorrowful', characterX: 0.75, preferredSide: 'left', sfx: 'chime', transition: 'dip-to-black',
      check: { claim: 'The fate of the Princes in the Tower and Richard III’s role remain unresolved.', verdict: 'supported', explanation: 'No conclusive evidence or confession survives, and the bones have not been DNA-tested.', sourceIds: ['src_pt_wiki', 'src_pt_brit_edward'] },
    },
  ],
};
