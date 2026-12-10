// @/utils/commonPasswords.ts
// the words people build weak passwords out of. a password is turned down when,
// once you take off the numbers and symbols around it, all that's left is one
// of these (so "password1", "P@ssw0rd!" and "Summer2024" are all caught).
// this isn't trying to be complete, just to stop the first things anyone would guess

/* ============================================================================
   BASE WORDS
============================================================================ */

export const COMMON_PASSWORD_WORDS = new Set([
  // the classics
  'password', 'passwort', 'passw', 'pass', 'passcode', 'secret', 'changeme', 'default',
  'letmein', 'welcome', 'login', 'admin', 'administrator', 'root', 'user', 'guest',
  'test', 'testing', 'temp', 'whatever', 'nothing', 'trustno', 'iloveyou', 'loveyou',
  'love', 'lovely', 'lover', 'hello', 'hi', 'yes', 'no', 'ok', 'okay', 'access',
  'master', 'superman', 'batman', 'spiderman', 'ironman', 'starwars', 'freedom',
  'shadow', 'sunshine', 'princess', 'dragon', 'monkey', 'ninja', 'wizard', 'phoenix',
  'killer', 'hunter', 'ranger', 'matrix', 'diamond', 'silver', 'golden', 'gold',
  'money', 'blessed', 'jesus', 'god', 'heaven', 'angel', 'faith', 'forever',

  // keyboard and alphabet runs
  'qwerty', 'qwertyuiop', 'qwert', 'qwer', 'asdf', 'asdfgh', 'asdfghjkl', 'zxcvbn',
  'zxcvbnm', 'qazwsx', 'qwaszx', 'abc', 'abcd', 'abcde', 'abcdef', 'abcdefg', 'abcdefgh',

  // feelings, family, everyday words
  'baby', 'babygirl', 'babyboy', 'family', 'mother', 'father', 'mommy', 'daddy', 'mom',
  'dad', 'sister', 'brother', 'friend', 'friends', 'bestfriend', 'happy', 'smile',
  'sweet', 'sweetie', 'honey', 'cutie', 'flower', 'butterfly', 'rainbow', 'purple',
  'orange', 'banana', 'cheese', 'pizza', 'coffee', 'chicken', 'chocolate', 'cookie',
  'pepper', 'ginger', 'summer', 'winter', 'spring', 'autumn', 'fall',

  // months and days
  'january', 'february', 'march', 'april', 'may', 'june', 'july', 'august',
  'september', 'october', 'november', 'december', 'monday', 'tuesday', 'wednesday',
  'thursday', 'friday', 'saturday', 'sunday',

  // pets and animals
  'tiger', 'lion', 'bear', 'eagle', 'falcon', 'tigger', 'buster', 'buddy', 'max',
  'rocky', 'lucky', 'bailey', 'maggie', 'charlie', 'bandit', 'snoopy', 'mickey',
  'minnie', 'scooby', 'garfield', 'kitty', 'hellokitty', 'puppy', 'doggy',

  // popular first names
  'michael', 'jordan', 'jennifer', 'jessica', 'ashley', 'daniel', 'thomas', 'robert',
  'matthew', 'andrew', 'joshua', 'william', 'george', 'anthony', 'joseph', 'hannah',
  'nicole', 'michelle', 'amanda', 'sarah', 'samantha', 'taylor', 'austin', 'justin',
  'sophie', 'maverick',

  // sports, brands, games
  'football', 'baseball', 'basketball', 'soccer', 'hockey', 'yankees', 'cowboys',
  'eagles', 'lakers', 'liverpool', 'chelsea', 'arsenal', 'mustang', 'ferrari',
  'corvette', 'harley', 'google', 'facebook', 'instagram', 'apple', 'iphone',
  'samsung', 'computer', 'internet', 'pokemon', 'minecraft', 'fortnite', 'naruto',

  // this app
  'habitpath', 'habit', 'habits', 'journal',
])

/* ============================================================================
   WHOLE PASSWORDS
============================================================================ */

// common ones that are mostly numbers mixed in, so taking the ends off doesn't catch them
export const COMMON_WHOLE_PASSWORDS = new Set([
  '1q2w3e4r', '1q2w3e4r5t', 'q1w2e3r4', 'q1w2e3r4t5', '1qaz2wsx', 'zaq12wsx',
  'zaq1zaq1', 'a1b2c3d4', 'a1b2c3d4e5', '1a2b3c4d', 'aa123456', 'abc123abc',
  'qwe123qwe', 'asd123asd', 'password1password', 'p4ssw0rd',
])
