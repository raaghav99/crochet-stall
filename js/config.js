// Everything the owner is likely to change first. The name, pieces and prices are placeholders until she sends the real ones.
export const SHOP = { name: 'Gola', currency: '₹' };

export const PIECES = [
  { id: 'tulip', name: 'Tulip that never wilts', short: 'Tulip', price: 250, about: 'A single stem with two leaves. It stands in any narrow vase.', colours: [['Raspberry', '#D12A63'], ['Marigold', '#F2A20C'], ['Lilac', '#9A78D0']] },
  { id: 'octopus', name: 'Pocket octopus', short: 'Octopus', price: 450, about: 'Fits in one hand, with six curly arms to hold on to.', colours: [['Sea blue', '#2F8FC4'], ['Coral', '#EE6A5B'], ['Leaf', '#4C9A5B']] },
  { id: 'strawberry', name: 'Strawberry keyring', short: 'Strawberry', price: 180, about: 'Stuffed, light, and hard to lose at the bottom of a bag.', colours: [['Red', '#D8263A'], ['Pink', '#EE7FA4'], ['Butter', '#F3C544']] },
  { id: 'bunny', name: 'Bunny with a scarf', short: 'Bunny', price: 750, about: 'A soft toy about as tall as a water bottle, ears included.', colours: [['Oat', '#E3CDB0'], ['Grey', '#A9AEBB'], ['Pink', '#EFA9BC']] },
  { id: 'coasters', name: 'Coasters, set of four', short: 'Coasters', price: 400, about: 'Thick cotton rounds that take a hot cup and a machine wash.', colours: [['Marigold', '#F2A20C'], ['Leaf', '#3F8F57'], ['Raspberry', '#D12A63']] },
  { id: 'tote', name: 'Granny square tote', short: 'Tote bag', price: 1200, about: 'Nine squares joined into a bag that carries a full grocery run.', colours: [['Plum', '#4B2354'], ['Leaf', '#2C6E47'], ['Sea blue', '#1F5F94']] },
];
export const pieceById = (id) => PIECES.find((p) => p.id === id);
export const money = (n) => SHOP.currency + n.toLocaleString('en-IN');
