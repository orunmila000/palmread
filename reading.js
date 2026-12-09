'use strict';
const K = require('./knowledge');
/*
 * PalmRead interpretation engine.
 * A rules-based palmistry database: each trait the visitor identifies on their own palm maps to
 * original interpretation text, and the reading is composed deterministically from the answers.
 * No image analysis happens here (or anywhere) - the visitor identifies their own lines.
 */

const OPTIONS = {
  hand: ['left', 'right'],
  shape: ['earth', 'air', 'fire', 'water'],
  heart: ['curved', 'straight', 'jupiter', 'forked', 'chained'],
  head: ['straight', 'sloping', 'short', 'forked', 'separate'],
  life: ['wide', 'narrow', 'faint', 'broken'],
  fate: ['none', 'deep', 'faint', 'fromlife'],
  ratio: ['index', 'equal', 'ring'],
  thumb: ['flexible', 'firm'],
  extras: ['sun', 'mercury', 'marriage', 'travel', 'intuition', 'girdle', 'simian'],
  marks: Object.keys(K.MARKS),
  phalanx: ['balanced', 'top', 'middle', 'base'],
  pinky: ['normal', 'short', 'long'],
  spacing: ['normal', 'wide', 'close'],
  mounts: ['venus', 'jupiter', 'saturn', 'apollo', 'mercury', 'luna', 'mars'],
};

function normalize(a) {
  a = a || {};
  const one = (k) => (OPTIONS[k].includes(a[k]) ? a[k] : OPTIONS[k][0]);
  const many = (k, max) => [...new Set(Array.isArray(a[k]) ? a[k] : [])].filter((v) => OPTIONS[k].includes(v)).slice(0, max);
  const lm = (a.mods && typeof a.mods === 'object') ? a.mods : {};
  const mods = {};
  for (const ln of ['heart', 'head', 'life', 'fate']) {
    const m = [...new Set(Array.isArray(lm[ln]) ? lm[ln] : [])].filter((v) => K.LINE_MOD[ln][v]).slice(0, 2);
    if (m.length) mods[ln] = m;
  }
  const observation = String(a.observation || '').replace(/[\u0000-\u001f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 700);
  const name = String(a.name || '').replace(/[^\p{L}\p{M}' -]/gu, '').trim().slice(0, 24);
  return {
    name, hand: one('hand'), shape: one('shape'), heart: one('heart'), head: one('head'), life: one('life'),
    fate: one('fate'), ratio: one('ratio'), thumb: one('thumb'),
    extras: many('extras', 7), mounts: many('mounts', 2), marks: many('marks', 4),
    phalanx: one('phalanx'), pinky: one('pinky'), spacing: one('spacing'), mods, observation, ai: a.ai === true,
  };
}

function hash(a) {
  const s = JSON.stringify([a.hand, a.shape, a.heart, a.head, a.life, a.fate, a.ratio, a.thumb, a.extras, a.mounts, a.marks, a.phalanx, a.pinky, a.spacing, a.mods]);
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
  return h;
}

/* ------------------------------------------------------------------ hand shape / elements */
const SHAPE = {
  earth: {
    title: 'The Grounded Builder', element: 'Earth', colour: 'forest green and warm brown', direction: 'North',
    summary: 'Your hand follows the Earth pattern: a broad, square palm with fingers on the shorter side. Traditional palmistry links this build with steadiness, patience and a gift for making things real. You are the person others lean on when plans have to survive contact with the world. You value what can be touched, measured and relied upon, and you tend to earn trust slowly and keep it for good.',
    love: 'In love you show care through action: the repaired shelf, the remembered appointment, the meal that appears when you are tired. Words of affection may come harder than acts of devotion, so a partner may need to learn your language, and you theirs.',
    career: 'Hands-on, long-horizon work suits you: building, farming, finance, craft, healthcare, logistics, anything where patience compounds. You tend to outlast flashier competitors simply because you keep showing up.',
    health: 'Earth hands are traditionally tied to a sturdy constitution and a need for routine. Regular sleep, time outdoors and some physical work keep your steadiness from tipping into stagnation.',
    strength: 'Reliability, endurance and practical judgement that people can build on',
    challenge: 'A pull toward routine can make change feel like a threat, and stress may be carried quietly until it shows up as stubbornness or tension',
    prompts: ['Which part of my routine is genuinely nourishing, and which part is only familiar?', 'What is one small change I could try this month, just to prove I can bend without breaking?'],
  },
  air: {
    title: 'The Curious Communicator', element: 'Air', colour: 'sky blue and silver', direction: 'East',
    summary: 'Your hand follows the Air pattern: a square palm with long, expressive fingers. Palmists describe this as the hand of the thinker and the talker, a mind that is always collecting, connecting and sharing. You learn by asking questions, you enjoy a good idea more than most possessions, and you are happiest when there is something new to understand.',
    love: 'You fall for minds first. Conversation is your courtship, and you need a partner who keeps you curious and gives you room to think out loud. Silence that feels like distance, rather than comfort, is what unsettles you most.',
    career: 'Writing, teaching, technology, law, sales, media, research and any role built on ideas and people will use your gifts. You tend to do best where there is variety and where you are allowed to explain, persuade or invent.',
    health: 'Air hands are traditionally linked with a busy nervous system. Breathing practice, walks without a screen and regular wind-down time protect the energy that a restless mind spends so freely.',
    strength: 'Quick thinking, articulate communication and an appetite for learning',
    challenge: 'Overthinking and scattered focus can leave good ideas half-finished, and worry can spin faster than action',
    prompts: ['Which idea have I been circling that deserves a deadline?', 'When did I last say something simply and directly, without over-explaining it?'],
  },
  fire: {
    title: 'The Bold Initiator', element: 'Fire', colour: 'ember red and gold', direction: 'South',
    summary: 'Your hand follows the Fire pattern: a longer palm with shorter fingers. In the old tradition this is the hand of action, instinct and warmth, someone who decides quickly and carries others along. You have the kind of energy that starts things, and a presence that makes a room feel more awake when you walk in.',
    love: 'You love with enthusiasm and generosity, and you like a partner who matches your pace and your appetite for life. The risk is moving faster than the other person is ready for, so patience in the early chapters pays off later.',
    career: 'Entrepreneurship, leadership, performance, sport, sales, emergency and frontline roles let you use your drive. You tend to be at your best launching, rescuing or leading, and less at your best in long stretches of quiet maintenance.',
    health: 'Fire hands are traditionally associated with strong vitality and a tendency to burn the candle at both ends. Deliberate rest, hydration and physical outlets turn intensity into stamina.',
    strength: 'Courage, momentum and natural charisma',
    challenge: 'Impatience and a short fuse can burn bridges, and you may start more than you finish',
    prompts: ['What am I rushing that would be better for a slower start?', 'Who around me could use my encouragement, rather than my speed, this week?'],
  },
  water: {
    title: 'The Intuitive Dreamer', element: 'Water', colour: 'deep sea blue and pearl', direction: 'West',
    summary: 'Your hand follows the Water pattern: a longer palm with long, graceful fingers. Palmistry reads this as a sensitive, imaginative and perceptive nature, someone who senses the mood of a room before a word is spoken. You feel deeply, notice what others miss, and often carry a rich inner world that you share only with people you trust.',
    love: 'You love deeply and intuitively, and you want emotional honesty more than grand gestures. You can sense when something is off long before it is named, so a partner who is open and gentle with you will see the best of your devotion.',
    career: 'Creative, healing and caring work calls to you: art, music, counselling, design, writing, teaching, hospitality, research into people and culture. You thrive where empathy and imagination count as real skills.',
    health: 'Water hands are traditionally linked with absorbing the feelings around them. Quiet time, creative expression and clear emotional boundaries keep your sensitivity from becoming exhaustion.',
    strength: 'Empathy, imagination and a strong intuitive sense of people',
    challenge: 'Absorbing other people\'s moods can blur where your feelings end and theirs begin, and you may retreat when things get harsh',
    prompts: ['Which feeling am I carrying that actually belongs to someone else?', 'What would I create this week if nobody were going to judge it?'],
  },
};

/* ------------------------------------------------------------------ heart line */
const HEART = {
  curved: {
    teaser: 'Your heart line sweeps upward between the index and middle fingers, a classic sign of an open, expressive and warm-hearted way of loving.',
    love: 'A heart line that curves up toward the fingers is read as the mark of someone who shows what they feel. You are affectionate, demonstrative and generous with attention, and the people close to you rarely have to wonder where they stand. You tend to fall in love with your whole self, and you give relationships room to be playful as well as serious. Your openness is a gift, and the right partner will meet it with the same candour.',
    strength: 'Warmth and emotional openness that makes others feel welcome',
    challenge: 'Giving freely can leave you hurt when affection is not returned in kind; check that your generosity is met, not just received',
  },
  straight: {
    teaser: 'Your heart line runs fairly straight across the palm, which palmists read as a measured, private and loyal approach to love.',
    love: 'A straighter heart line suggests that you keep your feelings close and judge a relationship by how it holds up over time. You are not drawn to drama or performance. Trust is built through consistency, and once you commit, you do it quietly and thoroughly. Others may mistake your calm for distance, so telling the people you love, in plain words, what they mean to you will matter more than you think.',
    strength: 'Steady loyalty and clear-eyed honesty about what you want',
    challenge: 'Keeping feelings private can look like coldness; practise saying the warm thing out loud',
  },
  jupiter: {
    teaser: 'Your heart line rises to the mount beneath the index finger, the old sign of high ideals, loyalty and a heart that wants something meaningful.',
    love: 'When the heart line reaches the Jupiter mount, tradition reads idealism and devotion: you want love that has purpose, respect and growth in it. You are protective of the people you care about and you hold your relationships to a high standard, starting with yourself. Admiration matters to you, and you are most fulfilled by a partner you can look up to and build a life with.',
    strength: 'Devoted, principled love with a long view',
    challenge: 'Ideals this high can turn into expectations that no real person can meet; leave room for ordinary, imperfect tenderness',
  },
  forked: {
    teaser: 'Your heart line ends in a fork, which palmists read as a talent for balancing feeling and reason in matters of the heart.',
    love: 'A forked ending is traditionally a sign of emotional balance: you can feel deeply and still see both sides of a situation. In relationships you are diplomatic and forgiving, good at calming a quarrel and finding the fair path. Friends often bring you their dilemmas. The same gift can make it hard to choose when two good options pull at you, and you may need to trust your first feeling a little more.',
    strength: 'Fairness, diplomacy and emotional balance',
    challenge: 'Seeing every side can slow your decisions; allow yourself to choose and let the feeling follow',
  },
  chained: {
    teaser: 'Your heart line has a wavy or chained quality, read in palmistry as a sign of intense feeling and a heart that experiences love in seasons.',
    love: 'A wavy or chained heart line is traditionally linked with deep sensitivity: you feel everything strongly, your attachments are real, and your emotional life may come in waves instead of straight lines. This is not a flaw. It is why you can love so vividly and why you are moved by things others walk past. What helps most is a steady partner, steady habits and the habit of naming your feelings before they name you.',
    strength: 'A vivid, sincere emotional life and the capacity for deep attachment',
    challenge: 'Strong swings of feeling can make you reactive; give yourself a pause before big conversations',
  },
};

/* ------------------------------------------------------------------ head line */
const HEAD = {
  straight: {
    mind: 'Your head line runs straight across the palm, the mark of a clear, logical and practical mind.',
    career: 'A straight head line is read as a thinker who likes facts, structure and a plan. You are good at breaking problems into steps, spotting what does not add up and seeing a project through. Roles in management, engineering, finance, law, operations and analysis suit this kind of mind, as does any work where precision is rewarded.',
    strength: 'Clear reasoning and a gift for planning',
    challenge: 'A strong preference for logic can make you slow to trust hunches; leave room for what cannot be measured yet',
  },
  sloping: {
    mind: 'Your head line slopes gently downward, the traditional mark of imagination, intuition and creative thinking.',
    career: 'A sloping head line is read as a mind that thinks in images, stories and possibilities. You come up with ideas that others would not, and you do your best work when you can use imagination: writing, design, music, brand and product work, counselling, film and teaching. Give yourself a structure to catch the ideas, and they become real.',
    strength: 'Imagination and original thinking',
    challenge: 'Daydreaming can drift away from deadlines; pair your ideas with one concrete next step',
  },
  short: {
    mind: 'Your head line is on the shorter side, which palmists read as a direct, decisive and focused mind.',
    career: 'A shorter head line does not mean less intelligence. Tradition reads it as someone who gets to the point, decides fast and prefers action to long deliberation. You do well in fast-moving roles: sales, trades, emergency work, entrepreneurship, sport and any job where speed and clarity are valued.',
    strength: 'Decisiveness and the ability to focus on what matters',
    challenge: 'Quick decisions can skip details; a short checklist before big choices saves you later',
  },
  forked: {
    mind: 'Your head line ends in a fork, sometimes called the writer\'s fork, a sign of versatile thinking that can see an issue from two angles.',
    career: 'A forked head line is traditionally read as the mark of a mind that combines practical and imaginative thinking. You can build a business and tell its story, run the numbers and sense the market. Versatile careers suit you, such as entrepreneurship, communication, consulting, creative direction and anything that bridges two worlds.',
    strength: 'Versatility: the ability to blend logic with imagination',
    challenge: 'Having many options can make focus hard; choose a lane for a season instead of waiting for certainty',
  },
  separate: {
    mind: 'Your head line starts apart from the life line, which palmists read as an independent, adventurous and self-directed mind.',
    career: 'When the head line begins on its own, tradition reads a person who thinks for themselves and does not wait for permission. You are comfortable with risk, open to unconventional routes and happy to learn by doing. Founders, freelancers, explorers and innovators often have this pattern in the old books, and it suits any path where independence is valued.',
    strength: 'Independence and the confidence to try new things',
    challenge: 'Going it alone can mean missing useful advice; keep one or two trusted people close for honest feedback',
  },
};

/* ------------------------------------------------------------------ life line */
const LIFE = {
  wide: {
    vitality: 'Your life line sweeps in a wide, generous arc around the base of the thumb. Palmists read this as strong vitality, an enthusiastic appetite for life and the energy to recover quickly. (Traditionally the life line is about energy and zest, never about how long you will live.) You are likely to bounce back after hard seasons and to enjoy movement, company and new places.',
    path: 'A wide life line is read as a person who lives outwardly and engages with the world, whose path tends to feature travel, community and a lot of different experiences.',
    challenge: 'Plenty of energy can tempt you to overcommit; schedule rest the way you schedule everything else',
  },
  narrow: {
    vitality: 'Your life line curves close around the thumb. Palmists read this as a thoughtful relationship with energy: you conserve it, you prefer calm settings and you recognise sooner than most when you need rest. This is not weakness. It is a careful, steady kind of strength, and it often goes with discipline and good sense about limits.',
    path: 'A close-hugging life line is read as a life lived with care and deliberate choices, with a preference for home, familiar people and projects you can give your full attention to.',
    challenge: 'Caution can slide into avoidance; take small, regular steps outside your comfort zone',
  },
  faint: {
    vitality: 'Your life line is light or shallow. Palmists read a fainter line as a sensitive energy system: your vitality may rise and fall with your surroundings, your sleep and your mood. Remember that line depth says nothing about your health. It describes a temperament that does best with rhythm, good rest and companions who recharge you.',
    path: 'A lighter life line is read as a person whose path is shaped by environment and relationships, who flourishes when surrounded by supportive people and fitting surroundings.',
    challenge: 'Your energy responds strongly to your surroundings, so choose places and people that restore you',
  },
  broken: {
    vitality: 'Your life line shows breaks or chains. In palmistry, breaks are not warnings. They mark chapters: periods when life changes direction, moves house, switches career or reinvents itself. People with this pattern often become adaptable and resilient because they have had to start fresh more than once.',
    path: 'A broken or chained life line is read as a path of transitions. You are likely to live several different lives in one lifetime, each with its own lessons, and you tend to come out of each chapter with more self-knowledge.',
    challenge: 'Frequent change can leave you feeling unrooted; build one or two habits that travel with you everywhere',
  },
};

/* ------------------------------------------------------------------ fate line */
const FATE = {
  none: {
    career: 'You do not see a distinct fate line, which is very common. Palmists read its absence as a life without a single fixed track: your path is self-authored, flexible and open to reinvention. You are unlikely to follow one career in a straight line, and you may be happiest building your own mix of work and interests.',
    path: 'No fate line means no script. Your direction comes from your own choices and not from circumstance, which is a freedom and a responsibility at once.',
    challenge: 'Without an obvious track you may feel unsure where to commit; try choosing a direction for a season and judge it by experience',
  },
  deep: {
    career: 'Your fate line is clear and runs strongly up the palm. Traditionally this is the mark of a person with a strong sense of purpose and a defined career path. You tend to know what you are working toward, take responsibility seriously and attract roles with real duty attached.',
    path: 'A deep fate line is read as a life with a clear spine: early direction, steady progress and the sense that your work matters to you.',
    challenge: 'A strong sense of duty can overload your calendar and shrink your play time; guard space for joy',
  },
  faint: {
    career: 'Your fate line is faint or partial. Palmists read this as a direction that emerges gradually: you try things, you learn what suits you and your purpose sharpens as you grow. Many people with this pattern find their real calling after a few experiments, and it tends to be all the more their own.',
    path: 'A partial fate line is read as a path that clarifies with time, one in which later chapters tend to feel more purposeful than earlier ones.',
    challenge: 'Slow clarity can feel like falling behind, but your timetable is your own; measure yourself by growth, not by comparison',
  },
  fromlife: {
    career: 'Your fate line begins at the life line. In traditional palmistry this is read as a career and direction built by your own effort, often after the influence of family or early circumstances. You become self-reliant, and your sense of purpose tends to strengthen once you start acting on your own priorities.',
    path: 'A fate line that rises from the life line is read as a path where family, roots and background shape the start, and where self-reliance shapes everything after.',
    challenge: 'Family expectations can carry weight; honour where you come from, and still choose what is truly yours',
  },
};

/* ------------------------------------------------------------------ minor lines (extras) */
const EXTRAS = {
  sun: { where: 'career', text: 'You noted a sun (Apollo) line, a vertical crease toward the ring finger. In palmistry it is a mark of recognition, creativity and a talent for being appreciated for what you do. It suggests that visibility, whether through craft, performance or leadership, is likely to be rewarding for you.' },
  mercury: { where: 'health', text: 'You noted a Mercury line, running toward the little finger. Palmists link it with communication, business sense and an awareness of how your body responds to stress. It is no diagnosis, but a prompt to listen to your body\'s signals and to keep a good routine.' },
  marriage: { where: 'love', text: 'You noted one or more marriage (relationship) lines on the edge of the palm under the little finger. Tradition reads these as the marks of significant partnerships: the clearer the line, the more weight a bond carries. They describe commitment and attachment, and are not fixed predictions of when or whether you marry.' },
  travel: { where: 'path', text: 'You noted travel lines on the outer edge of the palm. They are read as a pull toward journeys, whether across the world or across an inner frontier. Expect moves, trips or study abroad to play a meaningful role in your story.' },
  girdle: { where: 'love', text: 'You noted a Girdle of Venus, an arc above the heart line. Palmists read it as refined sensitivity, passion and a love of beauty and intensity, with a reminder to keep healthy emotional boundaries.' },
  simian: { where: 'path', text: 'You noted a simian line, where the head and heart lines run together as one. It is a rare pattern that palmists read as intensity and single-minded focus: when you commit, you commit entirely, and thought and feeling move together. It asks for balance, so that devotion does not become obsession.' },
  intuition: { where: 'path', text: 'You noted an intuition line, a rare curve on the outer palm. Palmists read it as a heightened inner voice: strong gut feeling, vivid dreams and a talent for sensing what is unspoken. Learning to trust it, while checking it against facts, becomes a lifelong skill.' },
};

/* ------------------------------------------------------------------ finger ratio */
const RATIO = {
  index: {
    career: 'Your index (Jupiter) finger is longer than your ring (Apollo) finger. Palmists associate this with confidence, ambition and a natural lean toward leadership: you are comfortable taking charge and setting direction.',
    love: 'In love, this ratio is read as a preference for partners who respect your independence and your ambition, and for relationships built on shared goals.',
    strength: 'Natural authority and goal-setting',
  },
  equal: {
    career: 'Your index and ring fingers are about the same length. Palmists read this as balance between ambition and creativity: you can lead and you can collaborate, and you do well in teams as well as on your own.',
    love: 'In love, this is read as a flexible, even-handed temperament that makes compromise feel natural.',
    strength: 'Balance between ambition and creativity',
  },
  ring: {
    career: 'Your ring (Apollo) finger is longer than your index finger. Palmists associate this with creativity, a taste for risk and a love of recognition: you are drawn to ventures that let you express yourself and to chances that others would hesitate on.',
    love: 'In love, this is read as a spirited, romantic temperament with a taste for passion and adventure.',
    strength: 'Creative daring and a willingness to take chances',
  },
};

/* ------------------------------------------------------------------ mounts */
const MOUNTS = {
  venus: { name: 'Mount of Venus', planet: 'Venus', where: 'love', day: 'Friday', gem: 'rose quartz', colour: 'rose pink', num: 6,
    text: 'A prominent Mount of Venus, the pad at the base of the thumb, is read as warmth, sensuality and a love of beauty, family and good company. You gather people, you cherish home comforts and you enjoy the arts of living well.',
    strength: 'Warmth, affection and appreciation of beauty', challenge: 'Strong attachment to comfort and approval can make saying no hard' },
  jupiter: { name: 'Mount of Jupiter', planet: 'Jupiter', where: 'career', day: 'Thursday', gem: 'topaz', colour: 'royal purple', num: 3,
    text: 'A prominent Mount of Jupiter, beneath the index finger, is read as ambition, leadership and a sense of purpose. You want to grow, to teach, to lead, and you carry yourself with natural authority.',
    strength: 'Leadership and ambition with a generous spirit', challenge: 'Pride and a need to be right can crowd out other voices' },
  saturn: { name: 'Mount of Saturn', planet: 'Saturn', where: 'path', day: 'Saturday', gem: 'onyx', colour: 'midnight blue', num: 8,
    text: 'A prominent Mount of Saturn, beneath the middle finger, is read as seriousness, discipline and depth. You are reflective, responsible and drawn to understanding how things last, which gives you wisdom beyond your years.',
    strength: 'Discipline, wisdom and perseverance', challenge: 'Too much seriousness can dim your sense of play; schedule lightness on purpose' },
  apollo: { name: 'Mount of Apollo', planet: 'the Sun (Apollo)', where: 'career', day: 'Sunday', gem: 'amber', colour: 'sunrise gold', num: 1,
    text: 'A prominent Mount of Apollo, beneath the ring finger, is read as creativity, charm and a joyful way of being seen. You are drawn to beauty, performance and ideas that shine, and you tend to lift the mood of whatever room you enter.',
    strength: 'Creativity and a bright, magnetic presence', challenge: 'A need for applause can distract you from slower, unseen work' },
  mercury: { name: 'Mount of Mercury', planet: 'Mercury', where: 'career', day: 'Wednesday', gem: 'emerald', colour: 'fresh green', num: 5,
    text: 'A prominent Mount of Mercury, beneath the little finger, is read as wit, adaptability and commercial instinct. You communicate well, think on your feet and often find a clever route where others see a wall.',
    strength: 'Wit, adaptability and a talent for communication', challenge: 'Cleverness can tempt you to talk your way around things instead of through them' },
  luna: { name: 'Mount of Luna', planet: 'the Moon (Luna)', where: 'path', day: 'Monday', gem: 'moonstone', colour: 'pearl white', num: 2,
    text: 'A prominent Mount of Luna, on the outer palm toward the wrist, is read as imagination, intuition and a rich inner life. You are drawn to stories, dreams, water and anything that stirs the imagination.',
    strength: 'Imagination and intuitive depth', challenge: 'A vivid inner world can pull you away from practical matters; keep one foot on the ground' },
  mars: { name: 'Mount of Mars', planet: 'Mars', where: 'career', day: 'Tuesday', gem: 'carnelian', colour: 'crimson', num: 9,
    text: 'A prominent Mars mount, on the outer palm below the little finger, is read as courage, resilience and the will to defend what matters. You do not give up easily, and you carry a quiet strength through hard moments.',
    strength: 'Courage and resilience under pressure', challenge: 'Fighting spirit can turn into defensiveness; save your fire for what truly matters' },
};

/* ------------------------------------------------------------------ thumb, dominant hand */
const THUMB = {
  flexible: { path: 'Your thumb bends back easily, which palmists read as adaptability, generosity and an easygoing approach to change. You adapt to people and circumstances without much strain.', strength: 'Adaptability and generosity', challenge: 'Flexibility can drift into people-pleasing; keep a few things you will not bend on' },
  firm: { path: 'Your thumb is firm and straight, which palmists read as strong will, persistence and self-discipline. When you decide something, you tend to stick to it.', strength: 'Willpower and persistence', challenge: 'Firmness can look like stubbornness; invite opposing views before you decide' },
};
const HAND = {
  right: 'You identified your right hand as dominant. Most palmists read the dominant hand as the life you are actively shaping, and the other hand as your inborn potential. Comparing the two over time is one of the most revealing parts of the tradition.',
  left: 'You identified your left hand as dominant. Most palmists read the dominant hand as the life you are actively shaping, and the other hand as your inborn potential. Comparing the two over time is one of the most revealing parts of the tradition.',
};

/* ------------------------------------------------------------------ cross-reading rules */
const CROSS = [
  { when: (a) => ['curved', 'chained'].includes(a.heart) && ['straight', 'short'].includes(a.head), where: 'love',
    text: 'Your expressive heart line sits with a practical head line, a combination palmists describe as warmth with common sense. You love generously, and you make sensible plans for the life you want to build with the people you love.' },
  { when: (a) => a.heart === 'straight' && ['sloping', 'forked'].includes(a.head), where: 'love',
    text: 'A reserved heart line alongside an imaginative head line suggests that you may express love best creatively: a letter, a playlist, a gift with a story behind it. Your feelings often arrive in the language of imagination.' },
  { when: (a) => a.shape === 'water' && a.heart === 'chained', where: 'love',
    text: 'A Water hand and a wavy heart line together call for gentle boundaries. Your sensitivity is a strength, and it is easiest to enjoy when you are clear about what you can and cannot carry for other people.' },
  { when: (a) => a.mounts.includes('venus') && a.heart === 'curved', where: 'love',
    text: 'A strong Venus mount with an upward-curving heart line is a traditional picture of a wholehearted, affectionate lover. Warmth is not something you do, it is something you are.' },
  { when: (a) => a.fate === 'none' && ['sloping', 'forked'].includes(a.head), where: 'career',
    text: 'No single fate line, together with a creative head line, points toward a portfolio kind of working life: several skills, several projects and a career that you design rather than inherit.' },
  { when: (a) => a.shape === 'fire' && a.thumb === 'firm', where: 'career',
    text: 'A Fire hand with a firm thumb is a classic pairing for leadership: energy to start things and willpower to carry them through. People tend to follow you because you do what you say.' },
  { when: (a) => a.shape === 'earth' && a.fate === 'deep', where: 'career',
    text: 'An Earth hand with a strong fate line is read as a master builder: someone who commits to one craft or enterprise and gets steadily better at it for decades.' },
  { when: (a) => a.life === 'wide' && a.fate === 'deep', where: 'path',
    text: 'A wide life line with a strong fate line is a powerful pairing in the old books: a strong engine and a clear track. You are likely to cover a lot of ground when you are pointed at something you believe in.' },
  { when: (a) => ['faint', 'broken'].includes(a.life) && ['faint', 'fromlife'].includes(a.fate), where: 'path',
    text: 'A changing life line and a gradually emerging fate line together read as a late-bloomer pattern: your most purposeful chapters are likely still ahead of you, and the earlier ones are the groundwork.' },
  { when: (a) => a.head === 'separate' && a.extras.includes('travel'), where: 'path',
    text: 'An independent head line with travel lines is an adventurer\'s combination. A part of your story is likely to be written far from where it began.' },
];

/* ------------------------------------------------------------------ lucky details */
const SHAPE_NUM = { earth: 4, air: 7, fire: 9, water: 2 };
const SHAPE_GEM = { earth: 'jade', air: 'aquamarine', fire: 'garnet', water: 'pearl' };
const SHAPE_DAY = { earth: 'Saturday', air: 'Wednesday', fire: 'Tuesday', water: 'Monday' };

const OPEN = [
  'Here is what your palm says, read line by line and then woven together.',
  'Palmistry looks at the lines one at a time, and then at how they speak to each other. Here is your story.',
  'Every hand is a map. This is how the lines and shapes you chose combine on yours.',
];
const CLOSE = [
  'Let this be a mirror, not a verdict: take what rings true and leave the rest.',
  'Your palm describes tendencies. What you do with them is entirely yours.',
  'Use these words as a prompt for reflection, and notice which parts feel most like you.',
];

function pick(arr, h, salt) { return arr[(h + salt * 2654435761 >>> 0) % arr.length]; }
function uniq(list, n) { return [...new Set(list)].slice(0, n); }

/* ------------------------------------------------------------------ builders */
function previewReading(raw) {
  const a = normalize(raw);
  const h = hash(a);
  const who = a.name ? a.name + ', ' : '';
  const s = SHAPE[a.shape];
  return {
    title: s.title,
    element: s.element,
    greeting: a.name ? `${a.name}, here is the first glimpse of your palm.` : 'Here is the first glimpse of your palm.',
    observation: a.observation || '',
    ai: a.ai,
    teasers: [
      (a.name ? `${who}${s.summary[0].toLowerCase()}${s.summary.slice(1)}` : s.summary).split('. ').slice(0, 2).join('. ') + '.',
      HEART[a.heart].teaser,
      HEAD[a.head].mind,
    ],
    locked: [
      { id: 'love', title: 'Love & Relationships', icon: 'heart' },
      { id: 'career', title: 'Career & Money', icon: 'compass' },
      { id: 'health', title: 'Health & Vitality', icon: 'leaf' },
      { id: 'path', title: 'Life Path & Timing', icon: 'path' },
      { id: 'strengths', title: 'Strengths & Challenges', icon: 'star' },
      ...(a.marks.length ? [{ id: 'marks', title: 'Special Marks & Rare Signs', icon: 'sparkle' }] : []),
      { id: 'lucky', title: 'Lucky Elements & Reflection', icon: 'moon' },
    ],
    seed: h % 1000,
  };
}

function fullReading(raw) {
  const a = normalize(raw);
  const h = hash(a);
  const s = SHAPE[a.shape];
  const mounts = a.mounts.map((m) => MOUNTS[m]);
  const crossFor = (w) => CROSS.filter((r) => r.when(a) && r.where === w).map((r) => r.text);
  const extrasFor = (w) => a.extras.filter((e) => EXTRAS[e].where === w).map((e) => EXTRAS[e].text);
  const mountsFor = (w) => mounts.filter((m) => m.where === w).map((m) => `${m.name}. ${m.text}`);
  const other = mounts.filter((m) => !['love', 'career', 'path'].includes(m.where)).map((m) => m.text);


  const modsFor = (ln) => (a.mods[ln] || []).map((m) => K.LINE_MOD[ln][m]);
  const fingerBits = [K.PHALANX[a.phalanx], a.pinky !== 'normal' && K.PINKY[a.pinky], a.spacing !== 'normal' && K.SPACING[a.spacing]].filter(Boolean);
  const fingersFor = (w) => fingerBits.filter((f) => f.where === w).map((f) => f.text);
  const moreMounts = a.mounts.map((m) => K.MOUNT_MORE[m]);
  const spirit = (sec, key) => (K.SPIRIT[sec] || {})[key];
  const sections = [];
  sections.push({
    id: 'overview', icon: 'hand', title: `Your Palm at a Glance: ${s.title}`,
    paras: [
      (a.name ? `${a.name}, ` : '') + pick(OPEN, h, 1).replace(/^./, (c) => (a.name ? c.toLowerCase() : c)),
      ...(a.observation ? [`What we see in your palm: ${a.observation}`] : []),
      s.summary,
      K.VEDIC.shape[a.shape],
      HAND[a.hand],
      HEAD[a.head].mind + ' ' + HEART[a.heart].teaser,
      K.BACKGROUND,
    ],
    spirit: spirit('overview', a.shape),
  });
  sections.push({
    id: 'love', icon: 'heart', title: 'Love & Relationships',
    paras: [HEART[a.heart].love, ...modsFor('heart'), s.love, RATIO[a.ratio].love, ...extrasFor('love'), ...fingersFor('love'), ...mountsFor('love'), ...crossFor('love')],
    vedic: K.VEDIC.love, spirit: spirit('love', a.heart),
  });
  sections.push({
    id: 'career', icon: 'compass', title: 'Career & Money',
    paras: [HEAD[a.head].career, ...modsFor('head'), FATE[a.fate].career, ...modsFor('fate'), s.career, RATIO[a.ratio].career, ...fingersFor('career'), ...extrasFor('career'), ...mountsFor('career'), ...crossFor('career'), THUMB[a.thumb].path],
    vedic: K.VEDIC.career, spirit: spirit('career', a.head),
  });
  sections.push({
    id: 'health', icon: 'leaf', title: 'Health & Vitality',
    paras: [LIFE[a.life].vitality, ...modsFor('life'), s.health, ...extrasFor('health'), ...other,
      'Palmistry describes temperament and energy, not medical fact. If something about your health worries you, please speak to a qualified professional.'],
    vedic: K.VEDIC.health, spirit: spirit('health', a.life),
  });
  sections.push({
    id: 'path', icon: 'path', title: 'Life Path & Timing',
    paras: [LIFE[a.life].path, FATE[a.fate].path, ...extrasFor('path'), ...fingersFor('path'), ...mountsFor('path'), ...moreMounts, ...crossFor('path'),
      'A note on timing: palmists traditionally read the lines like a timeline, with early life near the thumb and wrist and later chapters higher on the palm. Treat any sense of "when" as symbolic. The point is to notice which chapter you are in now and what it asks of you.'],
    vedic: K.VEDIC.path, spirit: spirit('path', a.fate),
  });

  if (a.marks.length) {
    sections.push({
      id: 'marks', icon: 'sparkle', title: 'Special Marks & Rare Signs',
      paras: ['Small marks on the lines and mounts add detail to a reading. Each carries a traditional meaning, which is read with the line or mount it sits on.',
        ...a.marks.map((m) => `${K.MARK_NAMES[m]}. ${K.MARKS[m]}`),
        'Marks are the most open to interpretation of all palm features, and the most easily misread in a photo. Treat them as invitations to reflect, not as predictions.'],
    });
  }

  const strengths = uniq([
    s.strength, HEART[a.heart].strength, HEAD[a.head].strength, THUMB[a.thumb].strength, RATIO[a.ratio].strength,
    ...mounts.map((m) => m.strength),
  ], 6);
  const challenges = uniq([
    s.challenge, HEART[a.heart].challenge, HEAD[a.head].challenge, LIFE[a.life].challenge, FATE[a.fate].challenge,
    THUMB[a.thumb].challenge, ...mounts.map((m) => m.challenge),
  ], 6);
  sections.push({
    id: 'strengths', icon: 'star', title: 'Strengths & Challenges',
    paras: ['Your gifts, as your palm suggests them:'], bullets: strengths,
    paras2: ['And the places where growth is waiting, each with something to practise:'], bullets2: challenges,
  });

  const lead = mounts[0];
  const lucky = {
    element: s.element,
    colour: lead ? lead.colour : s.colour,
    day: lead ? lead.day : SHAPE_DAY[a.shape],
    numbers: uniq([lead ? lead.num : SHAPE_NUM[a.shape], SHAPE_NUM[a.shape], (h % 9) + 1], 3),
    gem: lead ? lead.gem : SHAPE_GEM[a.shape],
    direction: s.direction,
  };
  const prompts = uniq([
    ...s.prompts,
    'What is my heart asking for right now that my head keeps postponing?',
    'Which of my strengths am I underusing?',
    'If this next year had a single theme, what would I want it to be?',
  ], 5);
  sections.push({
    id: 'lucky', icon: 'moon', title: 'Lucky Elements & Reflection',
    paras: [`In the symbolic language of palmistry, your ${s.element} hand${lead ? ` and your ${lead.name}` : ''} point to the following touchstones. They are meant to be enjoyed as rituals and reminders, not guarantees.`],
    lucky, prompts, closing: pick(CLOSE, h, 7),
  });

  return {
    title: s.title, element: s.element, name: a.name, hand: a.hand,
    summary: { shape: a.shape, heart: a.heart, head: a.head, life: a.life, fate: a.fate },
    sections,
  };
}

module.exports = { normalize, previewReading, fullReading, OPTIONS, hash };
