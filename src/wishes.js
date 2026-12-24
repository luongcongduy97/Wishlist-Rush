// The letters and the story. *word* = highlighted, ~word~ = crossed out. The whole plot is in STORY.md (spoilers!).
// clue: 'icons' shows pictures of the parts, 'words' only highlights them, 'riddle' leaves it to the reader.
// mark: the postmark, [day and month, year]. then: what the grown-ups say once the parcel is gone.
// hush: the music drops for those lines, and they are said even if the toy was late.
export const WISHES = [
  { act: 0, name: 'Lily', age: 5, clue: 'icons', parts: ['teddy', 'wheels'], speed: 0.85, time: 0,
    text: 'I was good all year. Please bring a *teddy* on *wheels*. He is always late.', yes: 'He is on time now!',
    mark: ['24 · XII', '2005'], then: [['Santa', 'That one stays on top.']] },
  { act: 0, name: 'Omar', age: 6, clue: 'icons', parts: ['dino', 'crown'], speed: 0.95, time: 30,
    text: 'One *dinosaur* with a *crown*. He does not take orders.', yes: 'All hail King Stompy.',
    mark: ['24 · XII', '1998'], then: [['Santa', 'Good lad. Brings me sweets now. Nasty ones.']] },
  { act: 0, name: 'Mia', age: 7, clue: 'icons', parts: ['pony', 'spring'], speed: 1.05, time: 28,
    text: 'Mom said no pony. She did NOT say no *pony* on a *spring*.', yes: 'Technically allowed!',
    mark: ['23 · XII', '1975'], then: [['Mrs. Claus', 'And I meant it.']] },
  { act: 0, name: 'Theo', age: 6, clue: 'icons', parts: ['duck', 'moustache', 'tophat'], speed: 1.15, time: 28,
    text: 'A *duck* with a *moustache* and a *top hat*. His name is Kevin.', yes: 'Kevin has a job interview on Monday.',
    mark: ['22 · XII', '1991'], then: [['Santa', 'His dad got that job, you know.']] },

  { act: 1, name: 'Ines', age: 8, clue: 'words', parts: ['potato', 'wings'], speed: 1.25, time: 25,
    text: 'I want a ~robot~ ~fish~ *potato* with *wings*. I have thought about this a lot.', yes: 'Fly, my starchy son.',
    mark: ['20 · XII', '1987'], then: [['Santa', 'She flies planes now.']] },
  { act: 1, name: 'Noah', age: 5, clue: 'words', parts: ['cactus', 'shades', 'wheels'], speed: 1.35, time: 25,
    text: 'A *cactus* in *sunglasses*. Add *wheels* so he can leave when the hug gets weird.', yes: 'He left. I respect that.',
    mark: ['24 · XII', '1979'], then: [['Santa', "Some folk want a hug and can't hold still for it."]] },
  { act: 1, name: 'Ruth', age: 84, clue: 'words', parts: ['robot', 'moustache', 'cape'], speed: 1.45, time: 24,
    text: 'A *robot* with a *moustache* and a *cape*. My husband Harold has retired from being Harold.', yes: 'Harold 2 does the dishes.',
    mark: ['9 · VI', '2026'], hush: true, then: [['Santa', 'Poor woman. I hope somebody finds her Harold.'], ['Mrs. Claus', '...So do I.', 2.3]] },
  { act: 1, name: 'Pip', age: 4, clue: 'words', parts: ['fish', 'rocket', 'crown'], speed: 1.55, time: 23,
    text: 'A *fish* with a *crown* on a ~sled~ *rocket*. The bath has a new boss.', yes: 'The bath is now in orbit.',
    mark: ['21 · XII', '2001'], then: [['Mrs. Claus', 'Speaking of baths...'], ['Santa', 'No.']] },

  { act: 2, name: 'Zoe', age: 9, clue: 'riddle', parts: ['dino', 'rocket'], speed: 1.65, time: 22,
    text: 'An animal that went extinct, on something that leaves the planet. Just in case it happens again.', yes: 'Take THAT, asteroid.',
    mark: ['19 · XII', '1983'], then: [['Santa', "Don't promise her it won't happen again."]] },
  { act: 2, name: 'Max', age: 7, clue: 'riddle', parts: ['toaster', 'wings', 'crown'], speed: 1.75, time: 21,
    text: 'The thing that makes breakfast. It should flap over to my bed. Also, it is the king.', yes: 'His Crispness has landed.',
    mark: ['24 · XII', '1994'], then: [['Santa', "TOASTER. That's the word. Thank you, elf."]] },
  { act: 2, name: 'Biscuit', age: 3, who: 'a dog', voice: 'dog', clue: 'riddle', parts: ['duck', 'spring', 'shades'], speed: 1.85, time: 21,
    text: 'Woof (quack). Woof woof (boing). Woof (way too cool for eye contact).', yes: 'Woof. (10/10, would chase again.)',
    mark: ['24 · XII', '2012'], then: [['Santa', 'Biscuit! Here, boy! ...Biscuit?'], ['Mrs. Claus', "He's sleeping, love."]] },
  { act: 2, name: 'Gary', age: 11, who: 'a cat', voice: 'cat', clue: 'riddle', parts: ['cactus', 'tentacles', 'tophat'], speed: 1.95, time: 20,
    text: 'The pointy plant. With eight arms, to pet me properly. And a tall hat, so I can knock it off.', yes: 'Knocked it off. Perfect gift.',
    mark: ['24 · XII', '2022'], then: [['Santa', 'That cat still knows who I am.']] },
];

export const ACTS = [
  { title: '8 PM', sub: 'The easy letters', bpm: 112, key: 0,
    open: [['Mrs. Claus', "He's been asking for you all evening."]] },
  { title: '10 PM', sub: 'No more pictures. Read closely!', bpm: 132, key: 2,
    open: [['Santa', "The pictures fell off. I'll read them to you."], ['Santa', 'Nobody writes what they really want.']] },
  { title: '11:45 PM', sub: 'Nobody proofread these', bpm: 156, key: 4,
    open: [['Santa', 'I had the words. They were just here.']] },
];

// What the kid says when this part turns up instead of the one they asked for.
export const WRONG = {
  teddy: ['He has seen things. Send him back.', 'Cute. Not what I wrote.'],
  dino: ['It ate my letter.', 'Wrong! Also, it bit the dog.'],
  robot: ['It asked for my password.', 'It says I am the toy now.'],
  duck: ['It quacked at me. Rudely.', 'That duck knows what it did.'],
  pony: ['It is in the kitchen. HELP.', 'Who is going to clean that up?'],
  cactus: ['I hugged it. I regret everything.', 'Ow. Ow. OW.'],
  toaster: ['I wanted a present, not toast.', 'It burned my letter. Both sides.'],
  potato: ['That is a vegetable. I am telling everyone.', 'Is this... dinner?'],
  fish: ['It will not stop staring.', 'It is judging my room.'],
  wheels: ['It rolled away. So did my trust.', 'That is half a skateboard.'],
  rocket: ['We no longer have a roof.', 'The neighbours have questions.'],
  spring: ['It hit the ceiling. Twice.', 'Boing is not a present.'],
  tentacles: ['Why is it HOLDING me?', 'It shook all my hands at once.'],
  wings: ['It flew out the window. Bye, I guess.', 'I asked Santa, not a chicken.'],
  cape: ['Nobody asked for a hero.', 'It jumped off the couch. It cannot fly.'],
  crown: ['It thinks it is better than me.', 'Now I have to bow?'],
  tophat: ['It asked for the wine list.', 'Too fancy. I eat glue.'],
  moustache: ['Now it looks like my uncle.', 'It tickles. I hate it.'],
  shades: ['It is too cool to play with me.', 'It will not take them off indoors.'],
  socks: ['SOCKS?! I said I was GOOD.', 'Socks. My oldest enemy.', 'I would rather have coal.', 'Every year. EVERY YEAR.'],
};
export const LATE = ['Too late. I grew up.', 'I waited so long I like taxes now.', 'Santa? ...Hello? ...Anyone?', 'I asked the Tooth Fairy instead.'];

export const SANTA = {
  text: 'I have read this kind of letter for 1,700 years. I never wrote one before.',
  from: '~Har~ S. Claus, age 1,756',
  mark: ['13 · VI', '2026'],
  item: 'Someone to ask what I want',
  ask: 'What do you want, Santa?',
  asked: ['...Oh.', 'Nobody has ever asked me that.'],
  after: 'Hmm. Surprise me. There are no wrong parts this time.',
  gifts: ['cocoa', 'socks', 'pillow', 'hug'],
  yes: {
    cocoa: 'Two mugs? ...Two! You are staying!',
    socks: 'SOCKS! Warm ones! Do you know how cold it is up there?',
    pillow: 'A day off! I will have to look up how those work.',
    hug: 'Oh. That is... no, I am fine. I have snow in my eye.',
  },
  end: {
    cocoa: 'They talked until sunrise. He told every story twice, and she let him.',
    socks: 'He wore them all night. Every kid was wrong about socks.',
    pillow: 'He slept until noon. The letters waited. Nobody minded.',
    hug: 'It lasted eleven minutes. Then Ruth joined in.',
  },
};

// After the last present: who the elf is, what day it is, and what happens every night.
export const STORY = {
  wall: [['Santa', 'That one.'], ['Santa', 'He was always late.'], ['Santa', '...No.', 2.1], ['Santa', 'I was.', 2.5]],
  name: ['Santa', '...Lily?', 1.8],
  here: "I'm here, Grandpa.",
  photo: { title: 'Lily, 5. Christmas 2005.', text: 'Harold got home at six in the morning. She had waited up.', from: 'Ruth' },
  found: ['Santa', 'There you are.'],
  snow: ['Santa', 'Is it still snowing?'],
  noSnow: ['Mrs. Claus', "It hasn't snowed since February, love."],
  day: { month: 'June', date: '14', week: 'Sunday', note: 'Christmas Eves so far: 96' },
  // from here on they go by their own names
  june: [['Ruth', 'Forty-one years at the post office. He answered every letter to Santa.'], ['Ruth', "It's the last thing he has kept."],
    ['Ruth', "He's had Christmas Eve every night since March."]],
  gift: {
    cocoa: [['Ruth', 'He lost your name in April. Never the marshmallows, though. Three.']],
    socks: [['Ruth', 'His feet have been cold since March. I never thought to ask.']],
    pillow: [['Ruth', "He hasn't slept a night through since March."]],
    hug: [['Ruth', "There's no snow, you old fool."], ['Harold', 'I know, Ruthie.', 2.4]],
  },
  thanks: [['Ruth', "I couldn't make out what he was asking for anymore. You could."], ['Ruth', "Your train's at nine."]],
  evening: { title: 'That evening', sub: "The nine o'clock train left without you", mark: ['14 · VI', '2026'] },
  again: [['Harold', 'An elf! Good.'], ['Harold', "It's Christmas Eve, you know. We're terribly behind."]],
  ask: 'What do you want, Grandpa?',
  asked: [['Harold', '...Oh.'], ['Harold', 'Nobody has ever asked me that.'], ['Ruth', 'I ask him every night.', 2.4]],
  promise: "Then we'll ask every night.",
};

// Shown on the last screen, by cookies left.
export const RANKS = ['', 'Elf on Thin Ice', 'Trainee Elf', 'Perfectly Fine Elf', 'Head Elf', 'Elf of the Century'];
