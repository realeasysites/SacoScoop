// Starting data for the flavor board. Taken from The Saco Scoop's own menu page
// (thesacoscoop.com/flavors, Dec 2026). Once the site is live, Melissa manages
// all of this from /admin — this file is only used to fill an empty database.
//
// tags: gf = gluten free, nuts = contains nuts, df = dairy free / vegan
// color: the tub color shown on the board (roughly the color of the ice cream)

const flavors = [
  { name: "Agren's Maple Walnut", desc: 'Maple ice cream with walnut pieces', tags: ['gf', 'nuts'], sponsor: 'Agren Appliance', color: '#d9a865' },
  { name: 'Brownie Explosion', desc: 'Chocolate ice cream, brownies and a fudge swirl', tags: [], sponsor: 'Good Days Barber Shop', color: '#6b4430' },
  { name: 'Coconut Almond Chip', desc: 'Coconut ice cream, almonds and chocolate chips', tags: ['gf', 'nuts'], sponsor: '', color: '#f4efe2' },
  { name: "Reese's Overload", desc: "Vanilla ice cream, Reese's Pieces and peanut butter cups", tags: ['gf', 'nuts'], sponsor: '', color: '#f2b04a' },
  { name: 'Hakuna Matata', desc: 'Chocolate ice cream, caramel swirl and chocolate chips', tags: [], sponsor: '', color: '#8a5a3c' },
  { name: 'Maine Tracks', desc: 'Vanilla ice cream, fudge swirl and peanut butter cups', tags: ['gf', 'nuts'], sponsor: '', color: '#f1e3c4' },
  { name: 'Blueberry', desc: '', tags: ['gf'], sponsor: '', color: '#8e86c4' },
  { name: 'Maple Walnut', desc: '', tags: ['gf', 'nuts'], sponsor: '', color: '#e0b878' },
  { name: 'Mint Chocolate Chip', desc: '', tags: ['gf'], sponsor: '', color: '#a8dcc2' },
  { name: "What's Up Doc", desc: 'Sea salted caramel', tags: ['gf'], sponsor: 'Maine Optometry', color: '#d4955a' },
  { name: 'Black Raspberry', desc: '', tags: ['gf'], sponsor: 'Shoreline Medical Billing', color: '#9b4a8a' },
  { name: 'Butter Pecan', desc: '', tags: ['gf', 'nuts'], sponsor: '', color: '#ead3a2' },
  { name: 'Cake Batter', desc: '', tags: [], sponsor: '', color: '#f6e7b0' },
  { name: 'Planet Earth', desc: 'Blue vanilla, chocolate cookies and marshmallow', tags: [], sponsor: '', color: '#6fb6e8' },
  { name: 'Play Dough', desc: 'Yellow vanilla with red and blue sugar cookie pieces', tags: [], sponsor: '', color: '#f6dc5a' },
  { name: 'Peanut Butter Paradise', desc: '', tags: ['nuts'], sponsor: '', color: '#c98d52' },
  { name: 'Bubblegum', desc: '', tags: [], sponsor: '', color: '#f39ac4' },
  { name: 'Strawberry', desc: '', tags: ['gf'], sponsor: '', color: '#f4a3b0' },
  { name: "Captain Joe's Cookie Dough", desc: '', tags: [], sponsor: "Captain Joe's Cruises", color: '#efe0bd' },
  { name: 'MainStream Mint Chip', desc: 'Mint chocolate chip', tags: [], sponsor: 'MainStream Realty', color: '#b6e3cc' },
  { name: 'Chocolate', desc: '', tags: ['gf'], sponsor: '', color: '#5d3a28' },
  { name: 'Chocolate Chip', desc: '', tags: ['gf'], sponsor: '', color: '#f3ead6' },
  { name: 'Coffee', desc: '', tags: ['gf'], sponsor: '', color: '#b48a63' },
  { name: 'Coffee & Cookies', desc: '', tags: [], sponsor: '', color: '#a57f5c' },
  { name: 'Strawberry Cheesecake', desc: '', tags: ['gf'], sponsor: '', color: '#f6c2c4' },
  { name: 'Vanilla', desc: '', tags: ['gf'], sponsor: '', color: '#fbf3dc' },
  { name: 'Watermelon Sherbet', desc: '', tags: ['gf'], sponsor: '', color: '#f58c8c' },
  { name: 'Graham Central', desc: 'Graham cracker ice cream, graham swirl and chocolate-covered crunchies', tags: [], sponsor: '', color: '#d8b07c' },
  { name: 'Cookies & Cream', desc: '', tags: [], sponsor: '', color: '#e8e4dc' },
  { name: 'Cotton Candy', desc: '', tags: [], sponsor: '', color: '#9fd3f2' },
  { name: 'Espresso Crunch', desc: '', tags: ['gf'], sponsor: '', color: '#7c553b' },
  // Dairy-free / vegan sorbets (pre-packed 8 oz, sometimes scoopable)
  { name: 'Raspberry Sorbet', desc: 'Dairy free · vegan', tags: ['df', 'gf'], sponsor: '', color: '#e0516e' },
  { name: 'Lemon Sorbet', desc: 'Dairy free · vegan', tags: ['df', 'gf'], sponsor: '', color: '#f7ec84' },
  { name: 'Orange Sorbet', desc: 'Dairy free · vegan', tags: ['df', 'gf'], sponsor: '', color: '#f7a64f' },
  { name: 'Blueberry Sorbet', desc: 'Dairy free · vegan', tags: ['df', 'gf'], sponsor: '', color: '#6c6fc2' },
  { name: 'Coffee Sorbet', desc: 'Dairy free · vegan', tags: ['df', 'gf'], sponsor: '', color: '#8a6143' },
  { name: 'Choco-Mint Sorbet', desc: 'Dairy free · vegan', tags: ['df', 'gf'], sponsor: '', color: '#4f6f52' },
  { name: 'Black Raspberry Sorbet', desc: 'Dairy free · vegan', tags: ['df', 'gf'], sponsor: '', color: '#7b2f62' }
];

const settings = {
  closed_today: '0',
  status_note: '',
  hours_text: 'Open 7 days a week',
  hours_detail: 'Hours change with the seasons. Call or check Facebook for today’s hours.',
  banner: '',
  market_note: ''
};

module.exports = { flavors, settings };
