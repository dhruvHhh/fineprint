import mongoose from 'mongoose';

export const CATEGORIES = ['Electronics', 'Appliances', 'Furniture', 'Vehicle', 'Other'];
export const STATUSES = ['active', 'expiring', 'expired'];

const DAY_MS = 24 * 60 * 60 * 1000;

const productSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Product name is required'],
      trim: true,
      maxlength: [100, 'Product name cannot be longer than 100 characters'],
    },
    category: {
      type: String,
      enum: {
        values: CATEGORIES,
        message: `Category must be one of: ${CATEGORIES.join(', ')}`,
      },
      default: 'Other',
    },
    purchaseDate: {
      type: Date,
      required: [true, 'Purchase date is required'],
      validate: {
        validator: (value) => {
          const now = new Date();
          // A date-only input is parsed as UTC midnight, so a user in a positive
          // offset zone submits a UTC instant up to a day ahead of UTC "now".
          // Allow through the start of tomorrow UTC (max real offset is UTC+14).
          const latest = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1);
          return value.getTime() <= latest;
        },
        message: 'Purchase date cannot be in the future',
      },
    },
    warrantyMonths: {
      type: Number,
      required: [true, 'Warranty length in months is required'],
      min: [1, 'Warranty must be at least 1 month'],
      max: [120, 'Warranty cannot be longer than 120 months'],
      validate: {
        validator: Number.isInteger,
        message: 'Warranty months must be a whole number',
      },
    },
    store: {
      type: String,
      trim: true,
      maxlength: [100, 'Store name cannot be longer than 100 characters'],
    },
    notes: {
      type: String,
      trim: true,
      maxlength: [500, 'Notes cannot be longer than 500 characters'],
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
  }
);

productSchema.virtual('expiryDate').get(function () {
  if (!this.purchaseDate || !this.warrantyMonths) return null;

  const purchased = this.purchaseDate;
  const expiry = new Date(
    Date.UTC(
      purchased.getUTCFullYear(),
      purchased.getUTCMonth() + this.warrantyMonths,
      1,
      purchased.getUTCHours(),
      purchased.getUTCMinutes(),
      purchased.getUTCSeconds(),
      purchased.getUTCMilliseconds()
    )
  );

  // Clamp to the last day of the target month so Jan 31 + 1 month is Feb 28/29.
  const lastDayOfMonth = new Date(
    Date.UTC(expiry.getUTCFullYear(), expiry.getUTCMonth() + 1, 0)
  ).getUTCDate();
  expiry.setUTCDate(Math.min(purchased.getUTCDate(), lastDayOfMonth));

  return expiry;
});

productSchema.virtual('status').get(function () {
  const expiry = this.expiryDate;
  if (!expiry) return null;

  const msLeft = expiry.getTime() - Date.now();
  if (msLeft < 0) return 'expired';
  if (msLeft <= 30 * DAY_MS) return 'expiring';
  return 'active';
});

export default mongoose.model('Product', productSchema);
