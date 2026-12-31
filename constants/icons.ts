// @/constants/icons.ts
// every icon image in the app. habit icons are the ones people can give a habit,
// SYSTEM_ICONS are the app's own (nav bar, buttons, actions).
// an image file that isn't listed here can't be used anywhere

/* ============================================================================
   HABIT ICONS
============================================================================ */

export interface HabitIcon {
  name: string;
  // the loaded image, from require()
  file: any;
}

// every habit icon, grouped by the icon picker's tabs. the image files are in matching
// folders under assets/icons/habits/. a habit saves the icon's name (the key), so renaming
// one breaks habits that already use it. moving it to another tab is fine
const HABIT_ICONS_BY_CATEGORY: Record<string, Record<string, any>> = {
  Daily: {
    // goals
    goal: require('@/assets/icons/habits/daily/goal.png'),
    target: require('@/assets/icons/habits/daily/target.png'),
    // morning & time
    sunrise: require('@/assets/icons/habits/daily/sunrise.png'),
    sun: require('@/assets/icons/habits/daily/sun.png'),
    alarmClock: require('@/assets/icons/habits/daily/alarm-clock.png'),
    'sleeping-in-bed': require('@/assets/icons/habits/daily/sleeping-in-bed.png'),
    night: require('@/assets/icons/habits/daily/night.png'),
    'moon-and-stars': require('@/assets/icons/habits/daily/moon-and-stars.png'),
    hourglass: require('@/assets/icons/habits/daily/hourglass.png'),
    'timeline-week': require('@/assets/icons/habits/daily/timeline-week.png'),
    // drinks
    'coffee-to-go': require('@/assets/icons/habits/daily/coffee-to-go.png'),
    'iced-coffee': require('@/assets/icons/habits/daily/iced-coffee.png'),
    'matcha-tea': require('@/assets/icons/habits/daily/matcha-tea.png'),
    cup: require('@/assets/icons/habits/daily/cup.png'),
    // hygiene
    shower: require('@/assets/icons/habits/daily/shower.png'),
    bathtub: require('@/assets/icons/habits/daily/bathtub.png'),
    soap: require('@/assets/icons/habits/daily/soap.png'),
    'soap-dispenser': require('@/assets/icons/habits/daily/soap-dispenser.png'),
    'electric-toothbrush': require('@/assets/icons/habits/daily/electric-toothbrush.png'),
    'dental-floss': require('@/assets/icons/habits/daily/dental-floss.png'),
    // beauty
    'spa-mask': require('@/assets/icons/habits/daily/spa-mask.png'),
    facemask: require('@/assets/icons/habits/daily/facemask.png'),
    'hair-brush': require('@/assets/icons/habits/daily/hair-brush.png'),
    mascara: require('@/assets/icons/habits/daily/mascara.png'),
    'makeup-brush': require('@/assets/icons/habits/daily/makeup-brush.png'),
    'face-powder': require('@/assets/icons/habits/daily/face-powder.png'),
    'nail-polish': require('@/assets/icons/habits/daily/nail-polish.png'),
    mirror: require('@/assets/icons/habits/daily/mirror.png'),
    // transport & misc
    car: require('@/assets/icons/habits/daily/car.png'),
    'gas-station': require('@/assets/icons/habits/daily/gas-station.png'),
    phone: require('@/assets/icons/habits/daily/phone.png'),
    address: require('@/assets/icons/habits/daily/address.png'),
  },

  'Work & Study': {
    // devices
    laptop: require('@/assets/icons/habits/work-study/laptop.png'),
    monitor: require('@/assets/icons/habits/work-study/monitor.png'),
    workstation: require('@/assets/icons/habits/work-study/workstation.png'),
    ipad: require('@/assets/icons/habits/work-study/ipad.png'),
    mousepad: require('@/assets/icons/habits/work-study/mousepad.png'),
    // coding
    code: require('@/assets/icons/habits/work-study/code.png'),
    'code-1': require('@/assets/icons/habits/work-study/code-1.png'),
    'visual-studio-code': require('@/assets/icons/habits/work-study/visual-studio-code.png'),
    'inspect-code': require('@/assets/icons/habits/work-study/inspect-code.png'),
    github: require('@/assets/icons/habits/work-study/github.png'),
    // office
    folder: require('@/assets/icons/habits/work-study/folder.png'),
    accounting: require('@/assets/icons/habits/work-study/accounting.png'),
    suitcase: require('@/assets/icons/habits/work-study/suitcase.png'),
    // reading & study
    books: require('@/assets/icons/habits/work-study/books.png'),
    kindle: require('@/assets/icons/habits/work-study/kindle.png'),
    study: require('@/assets/icons/habits/work-study/study.png'),
    bookmark: require('@/assets/icons/habits/work-study/bookmark.png'),
    goodnotes: require('@/assets/icons/habits/work-study/goodnotes.png'),
    'book-and-pencil': require('@/assets/icons/habits/work-study/book-and-pencil.png'),
    journal: require('@/assets/icons/habits/work-study/journal.png'),
    'art-book': require('@/assets/icons/habits/work-study/art-book.png'),
    'health-book': require('@/assets/icons/habits/work-study/health-book.png'),
    // school
    'graduation-cap': require('@/assets/icons/habits/work-study/graduation-cap.png'),
    classroom: require('@/assets/icons/habits/work-study/classroom.png'),
  },

  Food: {
    // cooking & kitchen
    'kitchen-room': require('@/assets/icons/habits/food/kitchen-room.png'),
    'kitchen-pot': require('@/assets/icons/habits/food/kitchen-pot.png'),
    cooker: require('@/assets/icons/habits/food/cooker.png'),
    cutlery: require('@/assets/icons/habits/food/cutlery.png'),
    ingredients: require('@/assets/icons/habits/food/ingredients.png'),
    // meals
    'sunny-side-up-eggs': require('@/assets/icons/habits/food/sunny-side-up-eggs.png'),
    'boiled-egg': require('@/assets/icons/habits/food/boiled-egg.png'),
    sandwich: require('@/assets/icons/habits/food/sandwich.png'),
    hamburger: require('@/assets/icons/habits/food/hamburger.png'),
    'rice-bowl': require('@/assets/icons/habits/food/rice-bowl.png'),
    noodles: require('@/assets/icons/habits/food/noodles.png'),
    sushi: require('@/assets/icons/habits/food/sushi.png'),
    tofu: require('@/assets/icons/habits/food/tofu.png'),
    // ingredients & produce
    avocado: require('@/assets/icons/habits/food/avocado.png'),
    banana: require('@/assets/icons/habits/food/banana.png'),
    lemon: require('@/assets/icons/habits/food/lemon.png'),
    'olive-oil': require('@/assets/icons/habits/food/olive-oil.png'),
    flour: require('@/assets/icons/habits/food/flour.png'),
    cinnamon: require('@/assets/icons/habits/food/cinnamon.png'),
    // treats & drinks
    popcorn: require('@/assets/icons/habits/food/popcorn.png'),
    cheesecake: require('@/assets/icons/habits/food/cheesecake.png'),
    pie: require('@/assets/icons/habits/food/pie.png'),
    macaroon: require('@/assets/icons/habits/food/macaroon.png'),
    'birthday-cake': require('@/assets/icons/habits/food/birthday-cake.png'),
    milkshake: require('@/assets/icons/habits/food/milkshake.png'),
    cafe: require('@/assets/icons/habits/food/cafe.png'),
    'food-and-wine': require('@/assets/icons/habits/food/food-and-wine.png'),
  },

  'Home & Shopping': {
    // cleaning
    housekeeping: require('@/assets/icons/habits/home-shopping/housekeeping.png'),
    'vacuum-cleaner': require('@/assets/icons/habits/home-shopping/vacuum-cleaner.png'),
    'washing-machine': require('@/assets/icons/habits/home-shopping/washing-machine.png'),
    broom: require('@/assets/icons/habits/home-shopping/broom.png'),
    rug: require('@/assets/icons/habits/home-shopping/rug.png'),
    recycling: require('@/assets/icons/habits/home-shopping/recycling.png'),
    trash: require('@/assets/icons/habits/home-shopping/trash.png'),
    'paint-roller': require('@/assets/icons/habits/home-shopping/paint-roller.png'),
    // appliances
    microwave: require('@/assets/icons/habits/home-shopping/microwave.png'),
    multicooker: require('@/assets/icons/habits/home-shopping/multicooker.png'),
    fridge: require('@/assets/icons/habits/home-shopping/fridge.png'),
    'coffee-maker': require('@/assets/icons/habits/home-shopping/coffee-maker.png'),
    // spaces
    home: require('@/assets/icons/habits/home-shopping/home.png'),
    apartment: require('@/assets/icons/habits/home-shopping/apartment.png'),
    'living-room': require('@/assets/icons/habits/home-shopping/living-room.png'),
    bed: require('@/assets/icons/habits/home-shopping/bed.png'),
    armchair: require('@/assets/icons/habits/home-shopping/armchair.png'),
    balcony: require('@/assets/icons/habits/home-shopping/balcony.png'),
    garage: require('@/assets/icons/habits/home-shopping/garage.png'),
    'home-address': require('@/assets/icons/habits/home-shopping/home-address.png'),
    'home-automation': require('@/assets/icons/habits/home-shopping/home-automation.png'),
    // shopping & finance
    shop: require('@/assets/icons/habits/home-shopping/shop.png'),
    'shopping-basket': require('@/assets/icons/habits/home-shopping/shopping-basket.png'),
    'target-logo': require('@/assets/icons/habits/home-shopping/target-logo.png'),
    amazon: require('@/assets/icons/habits/home-shopping/amazon.png'),
    'return-purchases': require('@/assets/icons/habits/home-shopping/return-purchases.png'),
    'measurement-tool': require('@/assets/icons/habits/home-shopping/measurement-tool.png'),
    budget: require('@/assets/icons/habits/home-shopping/budget.png'),
    'dollar-bag': require('@/assets/icons/habits/home-shopping/dollar-bag.png'),
    'money-transfer': require('@/assets/icons/habits/home-shopping/money-transfer.png'),
    'money-box': require('@/assets/icons/habits/home-shopping/money-box.png'),
  },

  Lifestyle: {
    // fitness
    running: require('@/assets/icons/habits/lifestyle/running.png'),
    'girl-running': require('@/assets/icons/habits/lifestyle/girl-running.png'),
    dumbbell: require('@/assets/icons/habits/lifestyle/dumbbell.png'),
    'yoga-mat': require('@/assets/icons/habits/lifestyle/yoga-mat.png'),
    kicking: require('@/assets/icons/habits/lifestyle/kicking.png'),
    'heart-with-pulse': require('@/assets/icons/habits/lifestyle/heart-with-pulse.png'),
    'doctors-bag': require('@/assets/icons/habits/lifestyle/doctors-bag.png'),
    // nature & outdoors
    nature: require('@/assets/icons/habits/lifestyle/nature.png'),
    forest: require('@/assets/icons/habits/lifestyle/forest.png'),
    field: require('@/assets/icons/habits/lifestyle/field.png'),
    valley: require('@/assets/icons/habits/lifestyle/valley.png'),
    'mountain-city': require('@/assets/icons/habits/lifestyle/mountain-city.png'),
    lake: require('@/assets/icons/habits/lifestyle/lake.png'),
    swamp: require('@/assets/icons/habits/lifestyle/swamp.png'),
    sky: require('@/assets/icons/habits/lifestyle/sky.png'),
    camper: require('@/assets/icons/habits/lifestyle/camper.png'),
    // music
    music: require('@/assets/icons/habits/lifestyle/music.png'),
    'apple-music': require('@/assets/icons/habits/lifestyle/apple-music.png'),
    headphones: require('@/assets/icons/habits/lifestyle/headphones.png'),
    earbuds: require('@/assets/icons/habits/lifestyle/earbuds.png'),
    piano: require('@/assets/icons/habits/lifestyle/piano.png'),
    violin: require('@/assets/icons/habits/lifestyle/violin.png'),
    'quarter-rest': require('@/assets/icons/habits/lifestyle/quarter-rest.png'),
    radio: require('@/assets/icons/habits/lifestyle/radio.png'),
    // media
    podcast: require('@/assets/icons/habits/lifestyle/podcast.png'),
    'retro-tv': require('@/assets/icons/habits/lifestyle/retro-tv.png'),
    'video-game': require('@/assets/icons/habits/lifestyle/video-game.png'),
    'nintendo-switch': require('@/assets/icons/habits/lifestyle/nintendo-switch.png'),
    youtube: require('@/assets/icons/habits/lifestyle/youtube.png'),
    instagram: require('@/assets/icons/habits/lifestyle/instagram.png'),
    news: require('@/assets/icons/habits/lifestyle/news.png'),
  },
};

// the icon picker's tabs, in order, each with its icons
export const ICON_CATEGORIES: Record<string, HabitIcon[]> = Object.fromEntries(
  Object.entries(HABIT_ICONS_BY_CATEGORY).map(([category, icons]) => [
    category,
    Object.entries(icons).map(([name, file]) => ({ name, file })),
  ]),
);

// every habit icon by name, for showing a habit's saved icon: HABIT_ICONS[habit.icon]
export const HABIT_ICONS: Record<string, any> = Object.assign({}, ...Object.values(HABIT_ICONS_BY_CATEGORY));

/* ============================================================================
   SYSTEM ICONS
============================================================================ */

// the app's own icons. these are used by their key in code, so they can be renamed freely
export const SYSTEM_ICONS = {
  // pages: the nav bar, the drawer and page headers
  habit: require('@/assets/icons/system/habit-icon.png'),
  path: require('@/assets/icons/system/path-icon.png'),
  assignment: require('@/assets/icons/system/assignment.png'),
  journal: require('@/assets/icons/system/journal-icon.png'),
  lists: require('@/assets/icons/system/lists.png'),
  grocery: require('@/assets/icons/system/grocery.png'),
  stopwatch: require('@/assets/icons/system/stopwatch.png'),
  reward: require('@/assets/icons/system/sparkle-fill.png'),
  stats: require('@/assets/icons/system/stats.png'),
  settings: require('@/assets/icons/system/settings-icon.png'),
  more: require('@/assets/icons/system/more-icon.png'),

  // habit actions
  snooze: require('@/assets/icons/system/snooze.png'),
  skip: require('@/assets/icons/system/skip.png'),
  undo: require('@/assets/icons/system/undo.png'),
  repeat: require('@/assets/icons/system/repeat.png'),
  fire: require('@/assets/icons/system/fire.png'),
  fireBlue: require('@/assets/icons/system/fire-blue.png'),
  star: require('@/assets/icons/system/star-icon.png'),
  archive: require('@/assets/icons/system/archive.png'),
  duplicate: require('@/assets/icons/system/duplicate.png'),
  pin: require('@/assets/icons/system/pin.png'),

  // the habit timer
  play: require('@/assets/icons/system/play.png'),
  pause: require('@/assets/icons/system/pause.png'),
  stop: require('@/assets/icons/system/stop.png'),

  // general buttons
  plus: require('@/assets/icons/system/plus.png'),
  write: require('@/assets/icons/system/write.png'),
  delete: require('@/assets/icons/system/delete.png'),
  trash: require('@/assets/icons/system/trash.png'),
  search: require('@/assets/icons/system/search.png'),
  list: require('@/assets/icons/system/list.png'),
  folder: require('@/assets/icons/system/folder.png'),
  tag: require('@/assets/icons/system/tag.png'),
  calendar: require('@/assets/icons/system/calendar.png'),
  location: require('@/assets/icons/system/location-icon.png'),
  lock: require('@/assets/icons/system/lock.png'),
  padlock: require('@/assets/icons/system/padlock.png'),
  show: require('@/assets/icons/system/show.png'),
  hide: require('@/assets/icons/system/hide.png'),
  feedback: require('@/assets/icons/system/feedback.png'),

  // sorting and trends
  sort: require('@/assets/icons/system/sort.png'),
  sortLeft: require('@/assets/icons/system/sort-left.png'),
  sortRight: require('@/assets/icons/system/sort-right.png'),
  trendUp: require('@/assets/icons/system/trend-up.png'),
  trendDown: require('@/assets/icons/system/trend-down.png'),

  // media, for the journal's song / book / show card
  headphones: require('@/assets/icons/system/headphones.png'),
  musicNote: require('@/assets/icons/system/music-note.png'),

  // rewards and meal plan
  gift: require('@/assets/icons/system/gift.png'),
  photo: require('@/assets/icons/system/photo.png'),
  link: require('@/assets/icons/system/link.png'),
  shoppingCart: require('@/assets/icons/system/shopping-cart.png'),
};
