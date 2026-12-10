import 'dotenv/config';
import mongoose from 'mongoose';
import Product from './models/Product.js';

// Purchase date (UTC midnight) chosen so the warranty ends `days` from today
// (negative = already expired). Keeps the status mix stable whenever you seed.
const purchasedToExpireIn = (days, months) => {
  const date = new Date();
  date.setUTCHours(0, 0, 0, 0);
  date.setUTCDate(date.getUTCDate() + days);
  date.setUTCMonth(date.getUTCMonth() - months);
  return date;
};

const item = (name, category, warrantyMonths, expiresInDays, store, notes) => ({
  name,
  category,
  warrantyMonths,
  purchaseDate: purchasedToExpireIn(expiresInDays, warrantyMonths),
  store,
  notes,
});

const products = [
  // Active
  item('MacBook Air 13" (M3)', 'Electronics', 24, 610, 'Croma'),
  item('LG 8 kg Front Load Washing Machine', 'Appliances', 24, 430, 'Reliance Digital'),
  item('Daikin 1.5 Ton Split AC', 'Appliances', 60, 1400, 'Vijay Sales', 'Compressor covered for the full 5 years.'),
  item('Three-Seater Fabric Sofa', 'Furniture', 36, 900, 'IKEA'),
  item('Ather 450X Scooter', 'Vehicle', 36, 520, 'Ather Space', 'Battery has a separate 5-year warranty.'),
  // Expiring within 30 days
  item('iPhone 15', 'Electronics', 12, 17, 'Amazon'),
  item('Philips Air Fryer', 'Appliances', 24, 6, 'Flipkart'),
  // Expired
  item('Sony WH-1000XM5 Headphones', 'Electronics', 12, -122, 'Amazon'),
  item('Samsung Convection Microwave', 'Appliances', 12, -12, 'Croma'),
  item('Ergonomic Office Chair', 'Furniture', 24, -400, 'Pepperfry'),
];

try {
  await mongoose.connect(process.env.MONGO_URI);
  const { deletedCount } = await Product.deleteMany({});
  const inserted = await Product.insertMany(products);
  console.log(`Cleared ${deletedCount} products, inserted ${inserted.length}:`);
  for (const p of inserted) console.log(`  ${p.status.padEnd(8)} ${p.expiryDate.toISOString().slice(0, 10)}  ${p.name}`);
} catch (err) {
  console.error(err.message);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
