// @/constants/iconKeywords.ts
// words that pick a habit's icon from its name on the new habit page, so "read 20 pages"
// gets the books icon without opening the picker. checked top to bottom and the first match
// wins, so the more specific ones come first ("water plants" before "water", floss before
// teeth). words match whole words only, plus a plural s or es, and a phrase matches its
// words in a row. every icon name here has to be a key in HABIT_ICONS (constants/icons.ts)

export const ICON_KEYWORDS: [icon: string, words: string[]][] = [
  // phrases and specific words first
  ['nature', ['water plants', 'water the plants', 'plant', 'plants', 'garden', 'gardening']],
  ['bed', ['make bed', 'make my bed', 'make the bed']],
  ['iced-coffee', ['iced coffee', 'cold brew']],
  ['dental-floss', ['floss', 'flossing']],
  ['electric-toothbrush', ['teeth', 'toothbrush', 'brush teeth']],
  ['spa-mask', ['skincare', 'skin care', 'face mask', 'sheet mask', 'skin']],
  ['makeup-brush', ['makeup']],
  ['mascara', ['mascara', 'lashes']],
  ['nail-polish', ['nail', 'nails', 'manicure']],
  ['hair-brush', ['hair']],
  ['washing-machine', ['laundry', 'wash clothes']],
  ['vacuum-cleaner', ['vacuum', 'clean', 'cleaning', 'tidy', 'declutter']],
  ['broom', ['sweep', 'mop']],
  ['trash', ['trash', 'garbage']],
  ['recycling', ['recycle', 'recycling']],
  ['dumbbell', ['gym', 'workout', 'work out', 'lift', 'lifting', 'weights', 'exercise', 'strength', 'pushup', 'pushups', 'squat', 'squats', 'abs']],
  ['running', ['run', 'running', 'jog', 'jogging', 'cardio', 'marathon', 'steps']],
  ['yoga-mat', ['yoga', 'stretch', 'stretching', 'meditate', 'meditation', 'pilates', 'breathe', 'breathing']],
  ['forest', ['hike', 'hiking', 'walk', 'walking']],
  ['kicking', ['soccer', 'karate', 'kickboxing']],
  ['doctors-bag', ['doctor', 'medicine', 'meds', 'vitamin', 'vitamins', 'pill', 'pills', 'supplement', 'supplements']],
  ['heart-with-pulse', ['heart', 'health', 'self care']],

  // sleep and time of day
  ['sleeping-in-bed', ['sleep', 'nap', 'bedtime', 'asleep']],
  ['alarmClock', ['wake', 'wake up', 'alarm', 'early']],
  ['sunrise', ['sunrise', 'morning']],
  ['night', ['night', 'evening', 'wind down']],
  ['sun', ['sun', 'sunlight', 'outside', 'outdoors']],

  // drinks
  ['matcha-tea', ['matcha', 'tea']],
  ['coffee-to-go', ['coffee', 'caffeine']],
  ['cup', ['water', 'drink', 'hydrate', 'hydration']],

  // getting ready
  ['shower', ['shower']],
  ['bathtub', ['bath']],
  ['soap', ['soap', 'wash hands']],
  ['mirror', ['mirror', 'affirmation', 'affirmations']],

  // school and work
  ['study', ['study', 'studying', 'homework', 'exam', 'test', 'quiz', 'flashcards']],
  ['graduation-cap', ['class', 'school', 'college', 'lecture', 'university']],
  ['classroom', ['teach', 'teaching', 'tutor', 'tutoring']],
  ['book-and-pencil', ['notes', 'assignment', 'essay']],
  ['code', ['code', 'coding', 'program', 'programming', 'leetcode']],
  ['github', ['github', 'commit']],
  ['laptop', ['laptop', 'computer', 'email', 'emails']],
  ['accounting', ['taxes', 'accounting', 'bills']],
  ['suitcase', ['work', 'job', 'interview', 'travel', 'pack']],
  ['kindle', ['kindle', 'ebook']],
  ['journal', ['journal', 'journaling', 'write', 'writing', 'diary']],
  ['books', ['read', 'reading', 'book', 'books', 'pages', 'chapter', 'bible', 'quran']],

  // food
  ['sunny-side-up-eggs', ['breakfast', 'egg', 'eggs']],
  ['sandwich', ['lunch', 'sandwich']],
  ['kitchen-pot', ['cook', 'cooking', 'meal', 'meal prep', 'dinner', 'recipe']],
  ['avocado', ['veggies', 'vegetables', 'salad', 'avocado', 'protein']],
  ['banana', ['fruit', 'banana']],
  ['cutlery', ['eat', 'eating', 'food']],
  ['birthday-cake', ['birthday', 'cake', 'bake', 'baking']],

  // home and money
  ['shopping-basket', ['grocery', 'groceries', 'shopping', 'errands']],
  ['budget', ['budget', 'money', 'save', 'saving', 'savings', 'spending', 'spend']],
  ['money-box', ['invest', 'investing', 'piggy bank']],
  ['paint-roller', ['paint', 'painting']],
  ['car', ['drive', 'driving', 'car']],
  ['home', ['home', 'house', 'chores', 'chore']],

  // fun and media
  ['podcast', ['podcast']],
  ['headphones', ['listen', 'audiobook']],
  ['piano', ['piano']],
  ['violin', ['violin', 'guitar', 'instrument']],
  ['music', ['music', 'sing', 'singing', 'song', 'songs']],
  ['retro-tv', ['tv', 'show', 'shows', 'episode', 'movie', 'movies']],
  ['video-game', ['game', 'games', 'gaming']],
  ['youtube', ['youtube', 'video', 'videos']],
  ['instagram', ['instagram', 'social media', 'post']],
  ['news', ['news']],
  ['phone', ['call', 'text', 'phone', 'screen time', 'mom', 'dad', 'family', 'friend', 'friends']],
  ['camper', ['camping', 'trip', 'road trip']],
  ['target', ['goal', 'goals']],
];

// "running", "Running!" and "running." all count as the word running
const toWords = (text: string): string[] =>
  text.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter(Boolean);

const sameWord = (word: string, keyword: string) =>
  word === keyword || word === `${keyword}s` || word === `${keyword}es`;

// the icon for a habit name, or null when no word in it matches
export function iconForHabitName(name: string): string | null {
  const words = toWords(name);
  if (words.length === 0) return null;

  for (const [icon, keywords] of ICON_KEYWORDS) {
    for (const keyword of keywords) {
      const parts = keyword.split(' ');
      for (let i = 0; i + parts.length <= words.length; i++) {
        if (parts.every((part, j) => sameWord(words[i + j], part))) return icon;
      }
    }
  }
  return null;
}
