import 'dotenv/config';
import mongoose from 'mongoose';
import app from './app.js';

const PORT = process.env.PORT || 5000;

try {
  await mongoose.connect(process.env.MONGO_URI);
  console.log('MongoDB connected');
} catch (err) {
  console.error(err.message);
  process.exit(1);
}

app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
