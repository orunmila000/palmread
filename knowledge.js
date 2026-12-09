'use strict';
/*
 * Extended palmistry knowledge for PalmRead: line modifiers, special marks, fingers and phalanges,
 * Vedic (Hast Samudrik) notes and spiritual-reflection practices. All wording is original.
 * Entertainment and self-reflection only: no health diagnoses, no lifespan or death predictions.
 */

const BACKGROUND = 'Palmistry has two great streams. The Western stream runs from Greek and Roman hand lore through the medieval texts to the nineteenth- and twentieth-century palmists such as Cheiro and William Benham, who gave the lines, mounts and hand types the vocabulary used today. The Indian stream, Hast Samudrik Shastra, is part of the wider Samudrik tradition of reading the body, and names the same lines and mounts after the planets and Sanskrit terms. The two streams agree far more than they differ, and where a Vedic note helps, you will find one below.';

/* ---- line modifiers: depth, length, breaks ---- */
const LINE_MOD = {
  heart: {
    deep: 'Your heart line is deeply and cleanly etched. Palmists read depth as intensity: your feelings run strong and clear, and what you give your heart to, you give fully.',
    faint: 'Your heart line is light. Tradition reads a softer line as gentle or reserved emotional expression: the feeling is there, but you show it quietly and may take time to open up.',
    long: 'Your heart line is long and sweeps far across the palm, a sign of generosity of feeling and a wide circle of care.',
    short: 'Your heart line is on the short side, which palmists read as a love of independence and a practical attitude to emotion: you show care by doing more than by declaring.',
    broken: 'Your heart line shows breaks. In the tradition these mark emotional chapters: a change of heart, a loss healed, a fresh start. They suggest a heart that has had to begin again, and grown for it.',
  },
  head: {
    deep: 'Your head line is deep and clear, read as strong concentration and the ability to hold a thought until it is finished.',
    faint: 'Your head line is light, which palmists read as a flexible, easily distracted mind that thrives on variety and does best with a good system for follow-through.',
    long: 'Your head line is long, a sign of broad thinking, planning and a mind that likes to see the whole picture before it acts.',
    short: 'Your head line is short, read as speed and practicality: you decide quickly and prefer action to long analysis.',
    broken: 'Your head line is broken or chained in places, traditionally a sign of changes of mind and turning points in how you think, often after a significant experience.',
  },
  life: {
    deep: 'Your life line is deep and strong, read as a robust reserve of energy and zest (never a measure of how long you will live).',
    faint: 'Your life line is light, read as a sensitive energy that is shaped by surroundings, rest and company.',
    long: 'Your life line runs long, a sign of stamina and staying power in the things you pursue.',
    short: 'Your life line is short. Contrary to the old myths, this does not mean a short life: palmists read it as someone who leans on inner resources rather than outside support.',
    broken: 'Your life line has breaks, read as chapters of change: moves, new careers, reinventions.',
  },
  fate: {
    deep: 'Your fate line is deep, a sign of firm purpose and a career that carries real weight for you.',
    faint: 'Your fate line is light, read as a direction that is still forming and that you steer by experiment.',
    long: 'Your fate line runs a long way up the palm, read as a purpose that holds steady through many years.',
    short: 'Your fate line is short, read as an early direction followed by a self-defined path later on.',
    broken: 'Your fate line breaks or shifts, a classic sign of career changes, each one a chapter with its own lesson.',
  },
};

/* ---- special marks ---- */
const MARKS = {
  star: 'A star is one of the most striking marks. Traditionally it signals brilliance, sudden recognition or a burst of intense energy in the part of life where it sits. Palmists add a caution: stars bring pressure with the shine, so they ask for grounding.',
  cross: 'A small cross is read as a crossroads: a decision, a test of faith or an obstacle in that area of life. Palmists see it as a challenge that strengthens you once it is met.',
  triangle: 'A triangle marks talent and mental sharpness where it appears: a gift for strategy, mathematics, science, or timing. It is considered a mark of skill that rewards study.',
  square: 'A square is the palmist\'s symbol of protection. It encloses and steadies whatever it touches, suggesting that trouble in that area is cushioned and that you recover well.',
  island: 'An island, a small oval enclosed by a line, is read as a season of strain or diluted energy in that area. In the tradition it is temporary, a prompt for care and not a verdict.',
  grille: 'A grille, a patch of crossing lines, is traditionally read as scattered energy or over-sensitivity in that area, a signal to simplify and conserve.',
  mystic_cross: 'The mystic cross, a small cross between the head and heart lines, is an old emblem of a spiritual and intuitive bent: an interest in philosophy, dreams and the unseen, and a sense of being guided.',
  ring_of_solomon: 'The Ring of Solomon, a curve around the base of the index finger, is read as wisdom, insight into people and a natural gift for counselling and teaching.',
};
const MARK_NAMES = { star: 'Star', cross: 'Cross', triangle: 'Triangle', square: 'Square', island: 'Island', grille: 'Grille', mystic_cross: 'Mystic cross', ring_of_solomon: 'Ring of Solomon' };

/* ---- fingers, spacing and phalanges ---- */
const PHALANX = {
  top: { where: 'path', text: 'The top (nail) phalanges of your fingers look the longest. In the old system the top segment represents the spiritual and intellectual: ideas, ideals and inner life weigh heavily with you.' },
  middle: { where: 'career', text: 'The middle phalanges of your fingers look the most developed. This segment represents the practical and ambitious: you are likely to be good at turning ideas into results and at managing resources.' },
  base: { where: 'love', text: 'The base phalanges of your fingers look the fullest. This segment represents the material and sensual: you enjoy comfort, good food, touch and the pleasures of the physical world.' },
  balanced: { where: 'path', text: 'Your finger segments look evenly balanced. Palmists read this as a rounded character in which the spiritual, practical and sensual sides each get their turn.' },
};
const PINKY = {
  short: { where: 'love', text: 'Your little (Mercury) finger is short or set low. It is read as directness and a preference for showing over telling; opening up in words may take time and trust.' },
  long: { where: 'career', text: 'Your little (Mercury) finger is long, reaching the top joint of your ring finger. This is read as eloquence, persuasion and a flair for business and negotiation.' },
};
const SPACING = {
  wide: { where: 'path', text: 'Your fingers naturally spread apart. This is read as independence, openness and an easy relationship with freedom, someone who does not like to be boxed in.' },
  close: { where: 'path', text: 'Your fingers are held close together. This is read as caution, thrift and privacy: you prefer to keep your resources and your thoughts in reserve.' },
};

/* ---- Vedic / Hast Samudrik notes ---- */
const VEDIC = {
  shape: {
    earth: 'In the Indian elements, Earth is Prithvi: stability, patience and nourishment.',
    air: 'In the Indian elements, Air is Vayu: movement, speech and curiosity.',
    fire: 'In the Indian elements, Fire is Agni: transformation, willpower and warmth.',
    water: 'In the Indian elements, Water is Jala: flow, feeling and adaptability.',
  },
  love: 'In Hast Samudrik Shastra the heart line is the Hridaya Rekha and the pad beneath the thumb is Shukra Parvat, the Mount of Venus. Together they describe devotion, affection and the capacity for harmony. A clear Hridaya Rekha is read as a settled heart, and a full Shukra Parvat as a warm and artistic nature.',
  career: 'In Samudrik tradition the head line is the Mastishka Rekha, and the fate line is the Bhagya Rekha, "the line of fortune". The Sun mount, Surya Parvat, under the ring finger, speaks of reputation and creative success. Reading these together shows how thought, effort and recognition are expected to meet.',
  health: 'In the Vedic view the life line is the Jeevan Rekha (also called Pitru Rekha), and it reflects prana, the vital energy, rather than length of life. Traditional wellbeing advice that goes with it is simple: regular sleep, sunlight, breath practice and time in nature.',
  path: 'Bhagya in Sanskrit means fortune or destiny, and the Bhagya Rekha is read together with the effort you put in: Indian teachers often say that the line shows the field, and karma is the ploughing. The mounts take planetary names there: Guru (Jupiter), Shani (Saturn), Surya (Sun), Budh (Mercury), Shukra (Venus), Chandra (Moon) and Mangal (Mars).',
};

/* ---- spiritual reflection (affirmation + practice) ---- */
const SPIRIT = {
  overview: {
    earth: { affirm: 'I am steady, and I grow at the pace of living things.', practice: 'Spend ten minutes barefoot on soil or grass, and breathe slowly, noticing the weight of your feet.' },
    air: { affirm: 'My mind is clear, and my words carry kindness.', practice: 'Before sleep, write three lines on paper and let the thoughts go with the page. Follow with five slow breaths.' },
    fire: { affirm: 'My energy is a flame that warms, not one that burns.', practice: 'Light a candle, name one intention for the day and spend three minutes in silence before you act on it.' },
    water: { affirm: 'I honour my feelings, and I choose what I carry.', practice: 'Wash your hands slowly, imagining the day\'s tension leaving with the water, then drink a full glass mindfully.' },
  },
  love: {
    curved: { affirm: 'I give my love freely and I receive it just as freely.', practice: 'Write a short thank-you note to someone you love and say one thing you have not said before.' },
    straight: { affirm: 'My quiet love is real, and I am allowed to say it aloud.', practice: 'Once this week, tell someone close, in plain words, what they mean to you.' },
    jupiter: { affirm: 'Love is allowed to be imperfect and still be sacred.', practice: 'List three ordinary things your loved ones do that you quietly treasure, and thank them for one.' },
    forked: { affirm: 'I trust my heart to speak when my mind has listened.', practice: 'When torn, write both choices, sit quietly for five minutes, and note which one your body relaxes toward.' },
    chained: { affirm: 'My feelings are waves; I am the shore that stays.', practice: 'Name a feeling aloud before reacting to it, and breathe out for longer than you breathe in, three times.' },
  },
  career: {
    straight: { affirm: 'My plans serve a purpose bigger than the plan.', practice: 'Each morning pick one task that matters most and give it your first hour before any messages.' },
    sloping: { affirm: 'My imagination is a gift, and I give it form.', practice: 'Keep a notebook by your bed, and every week choose one idea from it and take one real step.' },
    short: { affirm: 'I act with speed and I pause with wisdom.', practice: 'Before any big decision this week, take a slow ten-breath pause and write down one thing you might be missing.' },
    forked: { affirm: 'I can hold two truths and walk between them.', practice: 'Choose one lane for the next thirty days and write down what you are saying yes and no to.' },
    separate: { affirm: 'My independence is strongest when it is also humble.', practice: 'Ask one trusted person for honest feedback on something you are working on, and listen without defending.' },
  },
  health: {
    wide: { affirm: 'I have energy to share, and I protect it.', practice: 'Schedule one full day of rest in the next two weeks and treat it like an appointment.' },
    narrow: { affirm: 'My careful energy is wise, not small.', practice: 'Take a gentle ten-minute walk daily and notice something new each time.' },
    faint: { affirm: 'I choose the places and people that restore me.', practice: 'Create a five-minute wind-down: dim lights, slow breathing and one calming song.' },
    broken: { affirm: 'Each new chapter finds me wiser than the last.', practice: 'Write a short letter to your past self about a hard chapter and what it taught you.' },
  },
  path: {
    none: { affirm: 'My path is written by my choices.', practice: 'Write down the five things you most want your life to include and circle the one you can start this week.' },
    deep: { affirm: 'My purpose is clear, and I walk it with joy.', practice: 'Mark one hour a week that is purely for play, as a reminder that purpose is also pleasure.' },
    faint: { affirm: 'My direction is unfolding at the right time.', practice: 'Each Sunday write what felt meaningful this week and look for the thread across months.' },
    fromlife: { affirm: 'I honour my roots and I choose my own branches.', practice: 'Call or write to a relative you admire, and ask for one story from their life.' },
  },
};

/* ---- mounts: Western + Vedic depth ---- */
const MOUNT_MORE = {
  venus: 'Western palmists (Cheiro among them) read a full Venus mount as vitality of heart and a love of life; a flat one as reserve. In Hast Samudrik it is Shukra Parvat, linked with love, art and harmony. Overdeveloped, it can tip toward indulgence, so balance it with a little discipline.',
  jupiter: 'In the Western tradition Jupiter is the mount of ambition, religion and leadership. In Hast Samudrik it is Guru Parvat, the mount of the teacher, associated with wisdom and guidance. Overdeveloped, it can tip toward pride; flat, toward a shy sense of purpose.',
  saturn: 'Western palmists associate Saturn with seriousness, solitude and responsibility; in Hast Samudrik it is Shani Parvat, linked with discipline and patient karma. Overdeveloped, it can tip toward gloom, so seek light and company on purpose.',
  apollo: 'In the West Apollo is the mount of art, charm and success; in Hast Samudrik it is Surya Parvat, linked with reputation and radiance. Overdeveloped, it can tip toward vanity; flat, toward a quiet life behind the scenes.',
  mercury: 'Western palmists tie Mercury to speech, science and commerce; in Hast Samudrik it is Budh Parvat, linked with intellect, trade and wit. Overdeveloped, it can tip toward glibness; flat, toward a love of quiet.',
  luna: 'In the West Luna is the mount of imagination, dreams and travel; in Hast Samudrik it is Chandra Parvat, linked with the mind, emotion and intuition. Overdeveloped, it can tip toward restlessness or fancy; keep a routine to anchor it.',
  mars: 'Western palmists divide Mars into upper (courage) and lower (resistance) mounts; in Hast Samudrik it is Mangal Parvat, linked with energy and valour. Overdeveloped, it can tip toward aggression; channel it into sport, craft or protecting others.',
};
module.exports = { BACKGROUND, LINE_MOD, MARKS, MARK_NAMES, PHALANX, PINKY, SPACING, VEDIC, SPIRIT, MOUNT_MORE };
